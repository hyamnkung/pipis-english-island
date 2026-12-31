// Honest Child Speech & Recording Engine
// Strict truthfulness rule: NEVER emit onMicReady if mic/ASR failed; NEVER fake a recording!

import { audioEngine } from './audioEngine';

export interface SpeechListenOptions {
  targetWords: string[];
  onMicReady?: () => void; // Fires ONLY when real mic capture or SpeechRecognition is active!
  onMicError?: (reason: 'denied' | 'unsupported') => void;
  onVolume?: (level: number) => void; // 0..1 normalized volume
  onResult: (matched: boolean, transcript: string, heardVoice: boolean, usedAsr: boolean) => void;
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
    let micActive = false;
    let asrActive = false;

    // Suspend BGM so the microphone never picks up our own background music
    audioEngine.suspendBgm(true);

    // 1. Start microphone VAD level meter (for live visual waveform & offline energy check)
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micActive = true;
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
        micActive = false;
      }
    }

    if (this.finished) {
      this.cleanup();
      return;
    }

    // 2. Start Web Speech API ONLY if browser supports it and we are online (or on-device)
    const Ctor = getSpeechRecognitionCtor();
    if (Ctor && micActive) {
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
          this.complete(options, matched, transcripts[0] || '', true, true);
        };

        this.recognition.onerror = () => {
          if (this.finished) return;
          // ASR unavailable (e.g. offline); report honest VAD voice-attempt state (matched=false!)
          const heard = this.peakVolume > 0.14;
          this.complete(options, false, '', heard, false);
        };

        this.recognition.onend = () => {
          if (this.finished) return;
          const heard = this.peakVolume > 0.14;
          this.complete(options, false, '', heard, false);
        };

        this.recognition.start();
        asrActive = true;
      } catch {
        asrActive = false;
      }
    }

    // HONESTY CHECK: If microphone failed to open, NEVER fire onMicReady! Report explicit error.
    if (!micActive && !asrActive) {
      this.finished = true;
      this.cleanup();
      const reason = typeof navigator.mediaDevices?.getUserMedia === 'function' ? 'denied' : 'unsupported';
      options.onMicError?.(reason);
      return;
    }

    options.onMicReady?.();

    this.timeoutId = window.setTimeout(() => {
      if (!this.finished) {
        const heard = this.peakVolume > 0.12;
        this.complete(options, false, '', heard, false);
      }
    }, timeoutMs);
  }

  private complete(
    options: SpeechListenOptions,
    matched: boolean,
    transcript: string,
    heardVoice: boolean,
    usedAsr: boolean
  ) {
    if (this.finished) return;
    this.finished = true;
    this.cleanup();
    options.onResult(matched, transcript, heardVoice, usedAsr);
  }

  public stop() {
    this.finished = true;
    this.cleanup();
  }

  private cleanup() {
    audioEngine.suspendBgm(false);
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

export interface RecorderStartResult {
  ok: boolean;
  reason?: 'denied' | 'unsupported';
}

// Honest Voice Recorder returning binary Blob for IndexedDB storage (never fakes a recording!)
export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;
  private chunks: Blob[] = [];
  private active = false;

  public async start(onVolume?: (level: number) => void): Promise<RecorderStartResult> {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return { ok: false, reason: 'unsupported' };
    }
    audioEngine.suspendBgm(true);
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
      return { ok: true };
    } catch {
      this.cleanup();
      return { ok: false, reason: 'denied' };
    }
  }

  public stopBlob(): Promise<Blob | null> {
    this.active = false;
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        this.cleanup();
        resolve(null);
        return;
      }
      const mimeType = this.mediaRecorder.mimeType || 'audio/webm';
      this.mediaRecorder.onstop = () => {
        const blob =
          this.chunks.length > 0 ? new Blob(this.chunks, { type: mimeType }) : null;
        this.cleanup();
        resolve(blob && blob.size > 0 ? blob : null);
      };
      this.mediaRecorder.stop();
    });
  }

  public cancel() {
    this.active = false;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.onstop = null;
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    this.cleanup();
  }

  private cleanup() {
    this.active = false;
    audioEngine.suspendBgm(false);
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
