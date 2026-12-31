// Child-Friendly Speech Recognition (ASR + Microphone Volume VAD Fallback + Real Voice Recording)

export interface SpeechListenOptions {
  targetWords: string[];
  onMicReady?: () => void; // Fires the exact moment the microphone is open and listening!
  onVolume?: (level: number) => void; // 0..1 normalized volume
  onResult: (matched: boolean, transcript: string, heardVoice: boolean) => void;
  timeoutMs?: number;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function fuzzyMatchChildSpeech(transcript: string, targets: string[]): boolean {
  const clean = transcript.toLowerCase().replace(/[^a-z\s]/g, '').trim();
  if (!clean) return false;
  return targets.some((t) => {
    const target = t.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    if (!target) return false;
    if (clean.includes(target) || target.includes(clean)) return true;
    // Match first 3 characters for young children's partial pronunciation (e.g. "app" for "apple")
    const prefix = target.slice(0, Math.min(3, target.length));
    return prefix.length >= 2 && clean.split(/\s+/).some((w) => w.startsWith(prefix));
  });
}

export class ChildSpeechSession {
  private recognition: BrowserSpeechRecognition | null = null;
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private finished = false;
  private peakVolume = 0;

  public async start(options: SpeechListenOptions) {
    this.finished = false;
    this.peakVolume = 0;
    const timeoutMs = options.timeoutMs ?? 4500;

    // 1. Start microphone VAD level meter (for live visual waveform & fallback)
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.audioCtx = new AudioCtx();
        const source = this.audioCtx.createMediaStreamSource(this.stream);
        const analyser = this.audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (this.finished) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length / 128;
          const level = Math.min(1, avg * 1.8);
          if (level > this.peakVolume) this.peakVolume = level;
          options.onVolume?.(level);
          this.rafId = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // Mic permission denied or unavailable; fallback timer will still work smoothly
      }
    }

    if (this.finished) return;
    // Notify UI that the microphone is now LIVE and user can speak!
    options.onMicReady?.();

    // 2. Start Web Speech API if available
    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      try {
        this.recognition = new Ctor();
        this.recognition.lang = 'en-US';
        this.recognition.interimResults = false;
        this.recognition.maxAlternatives = 3;
        this.recognition.continuous = false;

        this.recognition.onresult = (ev) => {
          if (this.finished) return;
          const transcripts: string[] = [];
          for (let i = 0; i < ev.results.length; i++) {
            const altList = ev.results[i];
            for (let j = 0; j < altList.length; j++) {
              transcripts.push(altList[j].transcript);
            }
          }
          const combined = transcripts.join(' ');
          const matched = fuzzyMatchChildSpeech(combined, options.targetWords);
          this.complete(options, matched, transcripts[0] || '', true);
        };

        this.recognition.onerror = () => {
          if (this.finished) return;
          // Fallback to VAD energy detection
          const heard = this.peakVolume > 0.14;
          this.complete(options, heard, '', heard);
        };

        this.recognition.onend = () => {
          if (this.finished) return;
          const heard = this.peakVolume > 0.14;
          this.complete(options, heard, '', heard);
        };

        this.recognition.start();
      } catch {
        // Fallback to timeout + VAD
      }
    }

    this.timeoutId = window.setTimeout(() => {
      if (!this.finished) {
        const heard = this.peakVolume > 0.12;
        this.complete(options, heard, '', heard);
      }
    }, timeoutMs);
  }

  private complete(options: SpeechListenOptions, matched: boolean, transcript: string, heardVoice: boolean) {
    if (this.finished) return;
    this.finished = true;
    this.cleanup();
    options.onResult(matched, transcript, heardVoice);
  }

  public stop() {
    this.finished = true;
    this.cleanup();
  }

  private cleanup() {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    try {
      this.recognition?.stop();
    } catch {
      // ignore
    }
    this.recognition = null;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}

// Simple Voice Recorder for "Baby Voice Gallery / 宝贝原声馆" with live volume waveform!
export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;
  private chunks: Blob[] = [];
  private active = false;

  public async start(onVolume?: (level: number) => void): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return false;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.chunks = [];
      this.active = true;

      if (onVolume) {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          this.audioCtx = new AudioCtx();
          const source = this.audioCtx.createMediaStreamSource(this.stream);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!this.active) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) sum += data[i];
            const lvl = Math.min(1, (sum / data.length / 100) * 2.0);
            onVolume(lvl);
            this.rafId = requestAnimationFrame(tick);
          };
          tick();
        } catch {
          // ignore meter errors
        }
      }

      this.mediaRecorder = new MediaRecorder(this.stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
      this.mediaRecorder.start();
      return true;
    } catch {
      this.cleanup();
      return false;
    }
  }

  public stop(): Promise<string | null> {
    this.active = false;
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        this.cleanup();
        resolve(null);
        return;
      }
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.mediaRecorder?.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          this.cleanup();
          resolve(typeof reader.result === 'string' ? reader.result : null);
        };
        reader.readAsDataURL(blob);
      };
      this.mediaRecorder.stop();
    });
  }

  private cleanup() {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}
