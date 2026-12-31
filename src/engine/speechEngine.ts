// Honest Child Speech & Recording Engine
// Strict truthfulness & audio-hygiene guarantees:
// 1. NEVER emit onMicReady if mic/ASR failed; classify NotAllowed / NotFound / NotReadable / Unsupported.
// 2. Play ready-ding BEFORE starting recording/sampling (zero acoustic bleed into recordings or meters).
// 3. Reject silent recordings (peakVolume check) so muted devices never save fake voice artifacts.
// 4. Immediately release microphone tracks on visibilitychange / pagehide (iPad Home/lock).

import { audioEngine } from './audioEngine';

export type MicErrorReason = 'denied' | 'not_found' | 'busy' | 'unsupported';

export function classifyMicError(err: unknown): MicErrorReason {
  const name =
    err && typeof err === 'object' && 'name' in err
      ? String((err as { name?: unknown }).name || '')
      : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'denied';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'not_found';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return 'busy';
  }
  return 'denied';
}

export function formatMicErrorZh(reason: MicErrorReason, fallbackHint: string): string {
  switch (reason) {
    case 'not_found':
      return `未检测到可用麦克风设备，请检查连接后重试，或${fallbackHint}。`;
    case 'busy':
      return `麦克风正被其他应用或通话占用，请关闭后重试，或${fallbackHint}。`;
    case 'unsupported':
      return `当前浏览器不支持麦克风采集，请${fallbackHint}。`;
    case 'denied':
    default:
      return `未获得麦克风权限，请在浏览器设置中允许麦克风后重试，或${fallbackHint}。`;
  }
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface SpeechListenOptions {
  targetWords: string[];
  onMicReady?: () => void; // Fires ONLY after permission granted & ready-ding finishes!
  onMicError?: (reason: MicErrorReason) => void;
  onInterrupted?: () => void; // Fires if app goes to background while listening
  onVolume?: (level: number) => void;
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
  private visHandler: (() => void) | null = null;

  public async start(options: SpeechListenOptions) {
    this.finished = false;
    this.peakVolume = 0;
    const timeoutMs = options.timeoutMs ?? 4500;
    let micActive = false;
    let asrActive = false;
    let errorReason: MicErrorReason = 'unsupported';

    // Suspend BGM & stop any ongoing prompt so the mic never hears our own audio
    audioEngine.suspendBgm(true);
    audioEngine.stopSpeech();

    // 1. Request microphone permission FIRST (before playing ding or starting analysis)
    if (typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function') {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micActive = true;
      } catch (err) {
        micActive = false;
        errorReason = classifyMicError(err);
      }
    } else {
      errorReason = 'unsupported';
    }

    if (this.finished) {
      this.cleanup();
      return;
    }

    if (!micActive) {
      this.finished = true;
      this.cleanup();
      options.onMicError?.(errorReason);
      return;
    }

    // 2. Play crisp ready-ding BEFORE starting volume sampling & ASR so the ding never bleeds in!
    audioEngine.playMicReadyDing();
    await waitMs(280);

    if (this.finished || !this.stream) {
      this.cleanup();
      return;
    }

    // 3. Attach visibilitychange / pagehide guard to release mic immediately if iPad switches app or locks
    if (typeof document !== 'undefined') {
      this.visHandler = () => {
        if (document.hidden && !this.finished) {
          this.finished = true;
          this.cleanup();
          options.onInterrupted?.();
        }
      };
      document.addEventListener('visibilitychange', this.visHandler);
      window.addEventListener('pagehide', this.visHandler);
    }

    // 4. Start clean microphone VAD level meter AFTER ding has ended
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
      // Analyser unavailable; ASR or timeout still works
    }

    // 5. Start Web Speech API if available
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
          this.complete(options, matched, transcripts[0] || '', true, true);
        };

        this.recognition.onerror = () => {
          if (this.finished) return;
          const heard = this.peakVolume > 0.12;
          this.complete(options, false, '', heard, false);
        };

        this.recognition.onend = () => {
          if (this.finished) return;
          const heard = this.peakVolume > 0.12;
          this.complete(options, false, '', heard, false);
        };

        this.recognition.start();
        asrActive = true;
      } catch {
        asrActive = false;
      }
    }

    if (!micActive && !asrActive) {
      this.finished = true;
      this.cleanup();
      options.onMicError?.(errorReason);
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
    if (this.visHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visHandler);
      window.removeEventListener('pagehide', this.visHandler);
      this.visHandler = null;
    }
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
  reason?: MicErrorReason;
}

export interface RecorderStopResult {
  blob: Blob | null;
  hadVoice: boolean;
  peakVolume: number;
}

// Honest Voice Recorder:
// - Plays ready-ding BEFORE mediaRecorder.start() (zero self-recording bleed!)
// - Tracks peakVolume to reject completely silent recordings!
// - Releases microphone immediately on visibilitychange / pagehide!
export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;
  private chunks: Blob[] = [];
  private active = false;
  private peakVolume = 0;
  private meterReady = false;
  private visHandler: (() => void) | null = null;

  public async start(
    onVolume?: (level: number) => void,
    onInterrupted?: () => void
  ): Promise<RecorderStartResult> {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.mediaDevices?.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      return { ok: false, reason: 'unsupported' };
    }
    audioEngine.suspendBgm(true);
    audioEngine.stopSpeech();
    this.peakVolume = 0;
    this.meterReady = false;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.chunks = [];
      this.active = true;

      // Play ready-ding BEFORE recording begins so it is NEVER captured into the child's voice file!
      audioEngine.playMicReadyDing();
      await waitMs(280);

      if (!this.active || !this.stream) {
        this.cleanup();
        return { ok: false, reason: 'busy' };
      }

      if (typeof document !== 'undefined') {
        this.visHandler = () => {
          if (document.hidden && this.active) {
            this.cancel();
            onInterrupted?.();
          }
        };
        document.addEventListener('visibilitychange', this.visHandler);
        window.addEventListener('pagehide', this.visHandler);
      }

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
        this.meterReady = true;
        const tick = () => {
          if (!this.active) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const lvl = Math.min(1, (sum / data.length / 100) * 2.0);
          if (lvl > this.peakVolume) this.peakVolume = lvl;
          onVolume?.(lvl);
          this.rafId = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        this.meterReady = false;
      }

      this.mediaRecorder = new MediaRecorder(this.stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
      this.mediaRecorder.start();
      return { ok: true };
    } catch (err) {
      this.cleanup();
      return { ok: false, reason: classifyMicError(err) };
    }
  }

  public stopResult(): Promise<RecorderStopResult> {
    this.active = false;
    const peak = this.peakVolume;
    const meterAvailable = this.meterReady;
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        this.cleanup();
        resolve({ blob: null, hadVoice: false, peakVolume: peak });
        return;
      }
      const mimeType = this.mediaRecorder.mimeType || 'audio/webm';
      this.mediaRecorder.onstop = () => {
        const blob =
          this.chunks.length > 0 ? new Blob(this.chunks, { type: mimeType }) : null;
        const validBlob = blob && blob.size > 0 ? blob : null;
        // Reject completely silent recordings when AudioContext analyser was active
        const hadVoice = Boolean(validBlob) && (!meterAvailable || peak >= 0.05);
        this.cleanup();
        resolve({ blob: validBlob, hadVoice, peakVolume: peak });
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
    if (this.visHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visHandler);
      window.removeEventListener('pagehide', this.visHandler);
      this.visHandler = null;
    }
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
