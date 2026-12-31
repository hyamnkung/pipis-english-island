// 3-Layer Audio Engine: Voice (TTS) > SFX > BGM with Automatic Ducking
// Hardened for Windows Chrome/Edge, iPad Safari, and React StrictMode

export type BgmScene = 'island' | 'treehouse' | 'quiet';
export type CharacterSpeaker = 'pipi' | 'bear' | 'bluebird' | 'robot';

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  speaker?: CharacterSpeaker;
  onEnd?: () => void;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmReverbSend: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmEnabled = true;
  private bgmSuspended = false; // Completely pauses BGM during mic capture or chants/songs
  private sfxEnabled = true;
  private bgmScene: BgmScene = 'island';
  private trackIndex = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private isSpeaking = false;
  private bgmStep = 0;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private fallbackLocalVoice: SpeechSynthesisVoice | null = null;
  private voiceStyle: 'child' | 'teacher' = 'child';
  private preferredVoiceName = 'auto';
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private speakTimer: number | null = null;
  private unlocked = false;
  private audioManifest: Record<string, string> | null = null;
  private manifestPromise: Promise<Record<string, string>> | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private speakToken = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadAudioManifest();
      if ('speechSynthesis' in window) {
        this.loadVoices();
        window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
      // Unlock Web Audio automatically on the very first user gesture anywhere
      const onFirstGesture = () => {
        this.unlock();
        if (this.bgmEnabled && this.bgmTimer === null) {
          this.startBgm();
        }
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
        window.removeEventListener('touchstart', onFirstGesture);
      };
      window.addEventListener('pointerdown', onFirstGesture, { passive: true });
      window.addEventListener('keydown', onFirstGesture, { passive: true });
      window.addEventListener('touchstart', onFirstGesture, { passive: true });
    }
  }

  private isNativeChildVoice(voice: SpeechSynthesisVoice | null): boolean {
    if (!voice) return false;
    return /\bAna\b|Child|Kid|Junior|Girl|Boy/i.test(voice.name);
  }

  private scoreUsVoice(v: SpeechSynthesisVoice): number {
    const lang = v.lang.toLowerCase();
    const name = v.name;
    let score = 0;

    // Strictly prioritize standard American English (en-US)
    if (lang === 'en-us' || lang === 'en_us') score += 100;
    else if (lang.startsWith('en')) score += 20;
    else return -1000;

    // Tier 1: Authentic American English neural child voice (Microsoft Ana)
    if (/\bAna\b/i.test(name)) score += 300;
    if (/Child|Kid|Junior/i.test(name)) score += 250;

    // Tier 2: Warm, expressive, friendly US female voices (great for playful child-pitch tuning)
    if (/Jenny|Aria|Michelle|Emma|Ava|Zoe|Nicky|Samantha|Allison/i.test(name)) score += 140;
    if (/Natural|Online|Enhanced|Premium/i.test(name)) score += 45;
    if (/Google US English/i.test(name)) score += 120;
    if (/Zira/i.test(name)) score += 85;

    // Deprioritize deep adult male voices for a 4-5yo mascot
    if (/David|Mark|Guy|Christopher|Eric|Steffan|Roger|Alex|Fred|Daniel|George/i.test(name)) {
      score -= 120;
    }

    return score;
  }

  private loadVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    const enVoices = voices
      .filter((v) => v.lang.toLowerCase().startsWith('en'))
      .sort((a, b) => this.scoreUsVoice(b) - this.scoreUsVoice(a));

    if (this.preferredVoiceName !== 'auto') {
      const manual = enVoices.find((v) => v.name === this.preferredVoiceName);
      if (manual) {
        this.preferredVoice = manual;
      } else {
        this.preferredVoice = enVoices[0] || null;
      }
    } else {
      this.preferredVoice = enVoices[0] || null;
    }

    // Keep the best local en-US voice as an instant offline fallback
    const localEn = enVoices.filter((v) => v.localService);
    this.fallbackLocalVoice = localEn[0] || enVoices[0] || null;
  }

  public setVoiceConfig(style: 'child' | 'teacher', voiceName: string) {
    this.voiceStyle = style;
    this.preferredVoiceName = voiceName || 'auto';
    this.loadVoices();
  }

  public getAvailableUsVoices(): { name: string; lang: string; local: boolean; isChild: boolean }[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices();
    return voices
      .filter((v) => v.lang.toLowerCase().startsWith('en'))
      .sort((a, b) => this.scoreUsVoice(b) - this.scoreUsVoice(a))
      .map((v) => ({
        name: v.name,
        lang: v.lang,
        local: v.localService,
        isChild: this.isNativeChildVoice(v),
      }));
  }

  private normalizeKey(text: string): string {
    return text.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private loadAudioManifest(): Promise<Record<string, string>> {
    if (this.audioManifest) return Promise.resolve(this.audioManifest);
    if (!this.manifestPromise) {
      this.manifestPromise = fetch('./audio/manifest.json')
        .then((res) => (res.ok ? res.json() : {}))
        .then((data: Record<string, string>) => {
          this.audioManifest = data;
          return data;
        })
        .catch(() => {
          this.audioManifest = {};
          return {};
        });
    }
    return this.manifestPromise;
  }

  public getActiveVoiceInfo(): { name: string; isNativeChild: boolean } {
    if (this.voiceStyle === 'child' && this.preferredVoiceName === 'auto' && this.audioManifest && Object.keys(this.audioManifest).length > 0) {
      return {
        name: 'Pipi Studio Child Voice (en-US-AnaNeural MP3)',
        isNativeChild: true,
      };
    }
    if (!this.preferredVoice) this.loadVoices();
    return {
      name: this.preferredVoice?.name || 'System en-US Default',
      isNativeChild: this.isNativeChildVoice(this.preferredVoice),
    };
  }

  public unlock() {
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.24;

        // Warm Storybook Room Reverb/Echo Bus (softens oscillators into lush acoustic feel)
        const masterLp = this.ctx.createBiquadFilter();
        masterLp.type = 'lowpass';
        masterLp.frequency.value = 4200;

        const delay = this.ctx.createDelay(0.5);
        delay.delayTime.value = 0.19;
        const fb = this.ctx.createGain();
        fb.gain.value = 0.24;
        const wet = this.ctx.createGain();
        wet.gain.value = 0.28;

        this.bgmGain.connect(masterLp);
        masterLp.connect(this.ctx.destination);

        this.bgmReverbSend = this.ctx.createGain();
        this.bgmReverbSend.gain.value = 0.45;
        this.bgmGain.connect(this.bgmReverbSend);
        this.bgmReverbSend.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        delay.connect(wet);
        wet.connect(masterLp);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if ('speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBgm();
    } else if (this.unlocked) {
      // Only start BGM once the user has interacted so AudioContext isn't created suspended
      this.startBgm();
    }
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  // Completely pause BGM during mic listening/recording, songs, or quiet learning stages
  public suspendBgm(suspended: boolean) {
    this.bgmSuspended = suspended;
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const baseGain = this.bgmScene === 'quiet' ? 0.0001 : this.bgmScene === 'treehouse' ? 0.15 : 0.18;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(suspended ? 0.0001 : this.isSpeaking ? 0.04 : baseGain, now, 0.06);
  }

  private duckBgm(duck: boolean) {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const baseGain = this.bgmScene === 'quiet' ? 0.0001 : this.bgmScene === 'treehouse' ? 0.15 : 0.18;
    const target = this.bgmSuspended || this.bgmScene === 'quiet' ? 0.0001 : duck ? 0.04 : baseGain;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(target, now, 0.12);
  }

  public setBgmScene(scene: BgmScene) {
    if (this.bgmScene === scene) return;
    this.bgmScene = scene;
    if (scene === 'treehouse') {
      this.trackIndex = 3; // Starry Treehouse Waltz
    } else if (scene === 'island' && this.trackIndex === 3) {
      this.trackIndex = 0;
    }
    this.bgmStep = 0;
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      const target =
        this.bgmSuspended || scene === 'quiet'
          ? 0.0001
          : this.isSpeaking
          ? 0.04
          : scene === 'treehouse'
          ? 0.15
          : 0.18;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(target, now, 0.16);
    }
  }

  public nextBgmTrack(): string {
    this.trackIndex = (this.trackIndex + 1) % 4;
    this.bgmStep = 0;
    this.playMagicSparkle();
    const names = ['Sunny Island Hop', 'Picnic Bounce', 'Rainbow Parade', 'Starry Treehouse'];
    return names[this.trackIndex];
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  // Warm wooden marimba / toy xylophone note (fundamental + woody overtone)
  private playMarimbaNote(ctx: AudioContext, dest: AudioNode, freq: number, vol = 0.34, dur = 0.32, delay = 0) {
    const now = ctx.currentTime + delay;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();
    const ovGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    ovGain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc1.connect(env);
    osc2.connect(ovGain);
    ovGain.connect(env);
    env.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  // Sparkling Celesta / Toy Bell note for Chorus & Bridge
  private playBellNote(ctx: AudioContext, dest: AudioNode, freq: number, vol = 0.16, dur = 0.55) {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3, now);
    const g2 = ctx.createGain();
    g2.gain.value = 0.12;

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(dest);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.03);
    osc2.stop(now + dur + 0.03);
  }

  // Playful Storybook Flute / Whistle counter-melody with gentle vibrato
  private playFluteNote(ctx: AudioContext, dest: AudioNode, freq: number, vol = 0.16, dur = 0.42) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    lfo.frequency.value = 5.5;
    lfoGain.gain.value = 4.5;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.06);
    env.gain.setValueAtTime(vol * 0.85, now + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);
  }

  // Cheerful ukulele / harp chord strum
  private playUkuleleChord(ctx: AudioContext, dest: AudioNode, freqs: number[], vol = 0.13) {
    freqs.forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.024;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(vol, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  // Soft bouncy pizzicato bass + warm soft kick
  private playBassNote(ctx: AudioContext, dest: AudioNode, freq: number, vol = 0.24) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playSoftKick(ctx: AudioContext, dest: AudioNode, vol = 0.22) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Light shaker + cute woodblock/bongo percussion
  private playShaker(ctx: AudioContext, dest: AudioNode, vol = 0.065) {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, now);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(filter);
    filter.connect(env);
    env.connect(dest);
    src.start(now);
    src.stop(now + 0.06);
  }

  private playWoodblock(ctx: AudioContext, dest: AudioNode, high = false, vol = 0.12) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 880 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 720 : 490, now + 0.055);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  // 4-Song Rotating Storybook Jukebox (Each song is 128 steps = ~31s with A -> A' -> B Chorus -> C Bridge!)
  public startBgm() {
    if (!this.bgmEnabled || this.bgmTimer !== null) return;
    this.unlock();

    // Scale helpers: semitone offset from C4 (261.63 Hz)
    const hz = (semi: number) => 261.63 * Math.pow(2, semi / 12);

    interface TrackDef {
      rootOffset: number; // 0=C, 5=F, 7=G, 2=D
      chordSemis: number[][]; // 4 bars per 32-step section
      bassSemis: number[];
      sectionA: (number | null)[]; // 32 steps (semitones above root)
      sectionB: (number | null)[]; // 32 steps (higher playful chorus!)
      sectionC: (number | null)[]; // 32 steps (sparkly bridge!)
      cozy?: boolean;
    }

    const TRACKS: TrackDef[] = [
      // Track 0: Sunny Island Hop (C Major)
      {
        rootOffset: 0,
        chordSemis: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]],
        bassSemis: [-12, -15, -7, -5],
        sectionA: [
          16, null, 19, 16, 12, null, 14, 16,
          21, null, 19, 16, 14, null, null, null,
          17, null, 21, 19, 17, 16, 14, 12,
          14, null, 19, null, 16, null, 12, null,
        ],
        sectionB: [
          24, null, 21, 19, 24, null, 21, 19,
          16, 19, 21, null, 19, null, 16, null,
          17, 21, 24, null, 21, 19, 17, 16,
          19, null, 21, 19, 24, null, null, null,
        ],
        sectionC: [
          12, 16, 19, 24, null, 19, 16, null,
          14, 17, 21, 24, null, 21, 17, null,
          16, 19, 24, 21, 19, 16, 14, 12,
          14, null, 16, null, 19, null, null, null,
        ],
      },
      // Track 1: Picnic Bounce (F Major)
      {
        rootOffset: 5,
        chordSemis: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]],
        bassSemis: [-12, -7, -5, -12],
        sectionA: [
          12, 16, 19, null, 21, 19, 16, null,
          17, 21, 24, null, 21, null, 17, null,
          19, 17, 16, 14, 16, 19, 21, 19,
          16, null, 14, null, 12, null, null, null,
        ],
        sectionB: [
          24, 21, 19, 16, 19, 21, 24, null,
          21, 24, 26, null, 24, 21, 19, null,
          19, 21, 24, 21, 19, 16, 14, 16,
          19, null, 16, null, 12, null, null, null,
        ],
        sectionC: [
          16, null, 19, null, 24, null, 21, 19,
          17, null, 21, null, 24, null, 19, null,
          14, 16, 17, 19, 21, 19, 17, 14,
          16, null, 19, null, 24, null, null, null,
        ],
      },
      // Track 2: Rainbow Parade (G Major)
      {
        rootOffset: 7,
        chordSemis: [[0, 4, 7], [2, 5, 9], [7, 11, 14], [0, 4, 7]],
        bassSemis: [-12, -10, -5, -12],
        sectionA: [
          12, null, 12, 14, 16, null, 19, null,
          21, 19, 17, 16, 14, null, null, null,
          19, null, 19, 21, 24, null, 19, null,
          16, 14, 12, 14, 12, null, null, null,
        ],
        sectionB: [
          24, null, 24, 21, 19, null, 16, null,
          17, 19, 21, 24, 21, null, 19, null,
          24, 21, 19, 16, 19, 21, 24, null,
          19, null, 21, null, 24, null, null, null,
        ],
        sectionC: [
          19, 16, 19, 24, null, 21, 19, null,
          17, 14, 17, 21, null, 19, 17, null,
          16, 19, 21, 24, 21, 19, 16, 14,
          12, null, 16, null, 19, null, null, null,
        ],
      },
      // Track 3: Starry Treehouse (D Major — Cozy Music Box & Flute)
      {
        rootOffset: 2,
        chordSemis: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]],
        bassSemis: [-12, -15, -7, -5],
        sectionA: [
          16, null, null, 19, 24, null, 19, null,
          21, null, 16, null, 19, null, null, null,
          17, null, 21, null, 19, null, 16, null,
          14, null, 19, null, 12, null, null, null,
        ],
        sectionB: [
          24, null, 21, null, 19, null, 16, null,
          21, null, 24, null, 19, null, null, null,
          17, null, 19, null, 21, null, 24, null,
          19, null, 16, null, 12, null, null, null,
        ],
        sectionC: [
          12, 16, 19, null, 24, null, 19, null,
          14, 17, 21, null, 24, null, 21, null,
          16, 19, 24, null, 21, 19, 16, null,
          14, null, 19, null, 24, null, null, null,
        ],
        cozy: true,
      },
    ];

    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || this.bgmSuspended || this.bgmScene === 'quiet' || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
        return;
      }

      const ctx = this.ctx;
      const dest = this.bgmGain;
      const track = TRACKS[this.trackIndex % TRACKS.length];

      // 128-step song form: 0..31 (A), 32..63 (B Chorus), 64..95 (C Bridge), 96..127 (A' Finale)
      const songPos = this.bgmStep % 128;
      const section = Math.floor(songPos / 32); // 0=A, 1=B, 2=C, 3=A'
      const step = songPos % 32;
      const bar = Math.floor(step / 8); // 0..3
      const beatInBar = step % 8; // 0..7
      this.bgmStep++;

      // Auto-rotate to the NEXT song after each 128-step song finishes so it NEVER gets stale!
      if (this.bgmStep > 0 && this.bgmStep % 128 === 0 && this.bgmScene !== 'treehouse') {
        this.trackIndex = (this.trackIndex + 1) % 3; // Rotate across the 3 upbeat songs
      }

      const melodyArr =
        section === 1 ? track.sectionB : section === 2 ? track.sectionC : track.sectionA;
      const semi = melodyArr[step];

      // 1. Lead Instrument (Marimba in A, Flute + Bells in B Chorus, Sparkling Celesta in C Bridge!)
      if (semi !== null) {
        const freq = hz(track.rootOffset + semi);
        if (track.cozy || section === 2) {
          this.playBellNote(ctx, dest, freq, 0.22, 0.52);
          if (section === 2 && beatInBar % 4 === 0) {
            this.playFluteNote(ctx, dest, freq * 0.5, 0.14, 0.48);
          }
        } else if (section === 1) {
          this.playMarimbaNote(ctx, dest, freq, 0.28, 0.3);
          this.playFluteNote(ctx, dest, freq, 0.14, 0.38);
        } else {
          this.playMarimbaNote(ctx, dest, freq, 0.32, 0.3);
          if (section === 3 && beatInBar === 0) {
            this.playBellNote(ctx, dest, freq * 2, 0.1, 0.45); // Finale sparkle!
          }
        }
      }

      // 2. Ukulele / Harp Chords (Syncopated happy strums)
      const chordFreqs = track.chordSemis[bar].map((s) => hz(track.rootOffset + s));
      if (beatInBar === 2 || beatInBar === 6 || (section === 1 && beatInBar === 4)) {
        this.playUkuleleChord(ctx, dest, chordFreqs, track.cozy ? 0.1 : 0.13);
      }

      // 3. Bouncy Bass + Soft Kick Drum
      const bassRoot = hz(track.rootOffset + track.bassSemis[bar]);
      if (beatInBar === 0) {
        this.playBassNote(ctx, dest, bassRoot, 0.24);
        if (!track.cozy) this.playSoftKick(ctx, dest, 0.2);
      } else if (beatInBar === 4) {
        this.playBassNote(ctx, dest, bassRoot * 1.5, 0.19);
        if (!track.cozy && section === 1) this.playSoftKick(ctx, dest, 0.15);
      }

      // 4. Playful Light Percussion + Occasional Storybook Ear-Candy
      if (!track.cozy) {
        if (beatInBar % 2 === 1) {
          this.playShaker(ctx, dest, section === 1 ? 0.075 : 0.055);
        }
        if (beatInBar === 4) {
          this.playWoodblock(ctx, dest, true, 0.11);
        } else if (beatInBar === 7 && section === 1) {
          this.playWoodblock(ctx, dest, false, 0.09);
        }
      }

      // Subtle meadow bird ambiance once every 64 steps on Island exploration!
      if (this.bgmScene === 'island' && songPos === 63) {
        this.playTone(1380, 0.07, 'sine', 0.07, 0, 1760);
        this.playTone(1520, 0.09, 'sine', 0.06, 0.09, 1980);
      }

      // Cute subtle fairy chime on section transitions to keep young ears delighted!
      if (step === 31 && (section === 0 || section === 1)) {
        this.playBellNote(ctx, dest, hz(track.rootOffset + 24), 0.12, 0.6);
      }
    }, 240);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number,
    endFreq?: number
  ) {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.36,
    delay = 0,
    endFreq?: number
  ) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => this.scheduleTone(ctx, freq, duration, type, volume, delay, endFreq))
        .catch(() => {});
    } else {
      this.scheduleTone(ctx, freq, duration, type, volume, delay, endFreq);
    }
  }

  public playPop() {
    this.playTone(300, 0.13, 'sine', 0.36, 0, 820);
    this.playTone(1046, 0.08, 'triangle', 0.18, 0.05, 1318);
  }

  public playClick() {
    this.playTone(580, 0.07, 'triangle', 0.28, 0, 720);
  }

  public playCrunch() {
    // Crisp apple-bite crunch: 2 short filtered noise bursts + playful chew thump
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const ctx = this.ctx;
    [0, 0.11].forEach((offset) => {
      const now = ctx.currentTime + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.Q.setValueAtTime(1.4, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(0.32, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      src.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.085);
    });
    this.playTone(240, 0.08, 'triangle', 0.24, 0, 140);
  }

  public playGentleBoing() {
    // Cute cartoon spring boing
    this.playTone(240, 0.14, 'sine', 0.3, 0, 380);
    this.playTone(380, 0.16, 'sine', 0.24, 0.11, 220);
    this.playTone(220, 0.14, 'sine', 0.18, 0.22, 310);
  }

  public playSuccess() {
    // Cheerful glockenspiel arpeggio
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.34, i * 0.075);
    });
  }

  public playMagicSparkle() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this.playTone(f, 0.24, 'sine', 0.24, i * 0.055);
    });
  }

  public playFanfare() {
    const notes = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.45, t: 0.36 },
      { f: 1318.5, d: 0.42, t: 0.38 },
      { f: 1567.98, d: 0.38, t: 0.42 },
    ];
    notes.forEach((n) => this.playTone(n.f, n.d, 'triangle', 0.32, n.t));
  }

  public playDrumBeat(accent = false) {
    this.playTone(accent ? 190 : 140, 0.12, 'sine', accent ? 0.46 : 0.34, 0, 58);
    if (accent) {
      this.playTone(880, 0.06, 'triangle', 0.22, 0);
    }
  }

  // Dedicated IP character sound effects
  public playPipiGiggle() {
    [680, 880, 760, 1020].forEach((f, i) => {
      this.playTone(f, 0.09, 'sine', 0.26, i * 0.075, f * 1.15);
    });
  }

  public playBearTummyRumble() {
    this.playTone(135, 0.22, 'sawtooth', 0.12, 0, 92);
    this.playTone(110, 0.24, 'triangle', 0.16, 0.16, 78);
  }

  public playBirdChirp() {
    this.playTone(1150, 0.09, 'sine', 0.22, 0, 1680);
    this.playTone(1320, 0.11, 'sine', 0.24, 0.11, 1920);
  }

  public playRobotBoop() {
    this.playTone(420, 0.09, 'square', 0.14, 0, 260);
    this.playTone(260, 0.12, 'square', 0.14, 0.1, 520);
  }

  // Crisp, unmistakable "DING!" cue the exact moment the microphone is live and ready for speech
  public playMicReadyDing() {
    this.playTone(880, 0.12, 'sine', 0.34, 0);
    this.playTone(1318.5, 0.22, 'sine', 0.36, 0.09);
  }

  public playMicStopChime() {
    this.playTone(987.77, 0.1, 'sine', 0.26, 0);
    this.playTone(659.25, 0.16, 'sine', 0.26, 0.08);
  }

  // ==================== STORY TRANSITION STINGERS ====================
  public playStoryEnterStinger() {
    // Warm 4-note ascending marimba+bell opening motif (~0.6s)
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.24, i * 0.085);
    });
  }

  public playSceneToComicStinger() {
    // Dreamy celesta/harp transition glissando (~0.7s)
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
      this.playTone(f, 0.24, 'sine', 0.18, i * 0.075);
    });
  }

  // ==================== ACTION-SPECIFIC SHORT SFX ====================
  public playPaintSplash() {
    // Cheerful brush swoosh + bright color pop
    this.playTone(360, 0.16, 'sine', 0.26, 0, 940);
    this.playTone(1174.66, 0.14, 'triangle', 0.2, 0.08, 1396.91);
  }

  public playWaterSplash() {
    // Filtered bubbly water splash for washing Bear clean
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.18);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.24, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.22);
    this.playTone(440, 0.09, 'sine', 0.22, 0.05, 880);
    this.playTone(620, 0.1, 'sine', 0.2, 0.13, 1120);
  }

  public playCandleLight() {
    // Warm delicate celesta sparkle when lighting a birthday candle
    this.playTone(1046.5, 0.28, 'sine', 0.22, 0);
    this.playTone(1567.98, 0.32, 'sine', 0.18, 0.07);
  }

  public playScenePlace() {
    // Satisfying soft wooden marimba placement click-pop
    this.playTone(440, 0.11, 'triangle', 0.28, 0, 659.25);
    this.playTone(880, 0.12, 'sine', 0.18, 0.05);
  }

  private stopVoiceAudio() {
    if (this.voiceAudio) {
      this.voiceAudio.onended = null;
      this.voiceAudio.onerror = null;
      this.voiceAudio.pause();
      this.voiceAudio.currentTime = 0;
    }
  }

  // Play multiple verified phrases in sequence (supports per-character speaker voices!)
  public speakSequence(
    texts: string[],
    options?: SpeakOptions & { gapMs?: number }
  ) {
    const clean = texts.filter((t) => t && t.trim().length > 0);
    if (clean.length === 0) {
      options?.onEnd?.();
      return;
    }
    const seqToken = ++this.speakToken;
    const gap = options?.gapMs ?? 180;

    const runStep = (idx: number) => {
      if (idx >= clean.length) {
        options?.onEnd?.();
        return;
      }
      this.speakInternal(clean[idx], seqToken, {
        rate: options?.rate,
        pitch: options?.pitch,
        speaker: options?.speaker,
        onEnd: () => {
          if (this.speakToken !== seqToken) return;
          if (idx + 1 >= clean.length) {
            options?.onEnd?.();
          } else {
            this.speakTimer = window.setTimeout(() => {
              this.speakTimer = null;
              if (this.speakToken !== seqToken) return;
              runStep(idx + 1);
            }, gap);
          }
        },
      });
    };
    runStep(0);
  }

  public speak(text: string, options?: SpeakOptions) {
    const token = ++this.speakToken;
    this.speakInternal(text, token, options);
  }

  private speakInternal(
    text: string,
    token: number,
    options?: SpeakOptions
  ) {
    this.unlock();

    if (this.speakTimer !== null) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    this.stopVoiceAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (typeof window === 'undefined') {
      options?.onEnd?.();
      return;
    }

    // 1. Prefer pre-generated studio multi-character en-US MP3 (Pipi / Bear / Bluebird / Robot!)
    const useStudioChildMp3 = this.voiceStyle === 'child' && this.preferredVoiceName === 'auto';
    if (useStudioChildMp3) {
      const key = this.normalizeKey(text);
      const speaker = options?.speaker || 'pipi';
      const tryPlayMp3 = (manifest: Record<string, string>) => {
        if (token !== this.speakToken) return;

        // Character-scoped voice lookup first (e.g. "bear:what fruit do you like?"), fallback to default Pipi key
        const filename =
          (speaker !== 'pipi' ? manifest[`${speaker}:${key}`] : undefined) || manifest[key];
        if (!filename) {
          this.speakViaBrowserTts(text, token, options);
          return;
        }

        if (!this.voiceAudio) {
          this.voiceAudio = new Audio();
        }
        const audio = this.voiceAudio;
        audio.src = `./audio/${filename}`;
        audio.volume = 1.0;

        this.isSpeaking = true;
        this.duckBgm(true);

        let finished = false;
        const done = () => {
          if (finished || token !== this.speakToken) return;
          finished = true;
          this.isSpeaking = false;
          this.duckBgm(false);
          options?.onEnd?.();
        };

        audio.onended = done;
        audio.onerror = () => {
          if (finished || token !== this.speakToken) return;
          finished = true;
          this.isSpeaking = false;
          this.duckBgm(false);
          this.speakViaBrowserTts(text, token, options);
        };

        audio.play().catch((err: unknown) => {
          // Ignore AbortError caused by stopSpeech() or a newer speak() interrupting playback
          if (finished || token !== this.speakToken) return;
          if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'AbortError') {
            return;
          }
          finished = true;
          this.isSpeaking = false;
          this.duckBgm(false);
          this.speakViaBrowserTts(text, token, options);
        });
      };

      if (this.audioManifest) {
        tryPlayMp3(this.audioManifest);
      } else {
        this.loadAudioManifest().then(tryPlayMp3);
      }
      return;
    }

    this.speakViaBrowserTts(text, token, options);
  }

  private speakViaBrowserTts(
    text: string,
    token: number,
    options?: { rate?: number; pitch?: number; onEnd?: () => void }
  ) {
    if (token !== this.speakToken) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options?.onEnd?.();
      return;
    }

    if (!this.preferredVoice) {
      this.loadVoices();
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const speakWithVoice = (voice: SpeechSynthesisVoice | null, allowFallback: boolean) => {
      if (token !== this.speakToken) return;
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.volume = 1.0;

      // Calibrate pitch & pace for playful child-like American English without distorting vowels
      const nativeChild = this.isNativeChildVoice(voice);
      const baseRate = options?.rate ?? (this.voiceStyle === 'child' ? 0.88 : 0.85);
      const calibratedPitch = nativeChild
        ? 1.06
        : this.voiceStyle === 'child'
        ? Math.max(options?.pitch ?? 1.38, 1.36)
        : 1.06;

      utterance.rate = baseRate;
      utterance.pitch = Math.min(1.55, calibratedPitch);
      if (voice) {
        utterance.voice = voice;
      }

      // Hold strong reference so Chromium GC never drops the utterance mid-sentence
      this.currentUtterance = utterance;
      this.isSpeaking = true;
      this.duckBgm(true);

      let finished = false;
      const done = () => {
        if (finished || token !== this.speakToken) return;
        finished = true;
        clearTimeout(safetyTimer);
        if (this.currentUtterance === utterance) {
          this.currentUtterance = null;
        }
        this.isSpeaking = false;
        this.duckBgm(false);
        options?.onEnd?.();
      };

      // Safety fallback in case a browser/OS lacks TTS voices and never fires onend
      const estimatedMs = Math.max(2500, text.length * 145);
      const safetyTimer = window.setTimeout(done, estimatedMs);

      utterance.onend = done;
      utterance.onerror = () => {
        if (token !== this.speakToken) {
          clearTimeout(safetyTimer);
          return;
        }
        // If an online neural voice failed (e.g. offline/proxy), seamlessly retry with local en-US voice
        if (
          allowFallback &&
          voice &&
          !voice.localService &&
          this.fallbackLocalVoice &&
          this.fallbackLocalVoice.name !== voice.name
        ) {
          clearTimeout(safetyTimer);
          finished = true;
          speakWithVoice(this.fallbackLocalVoice, false);
          return;
        }
        done();
      };

      synth.speak(utterance);
    };

    // Small delay (60ms) avoids the notorious Chrome/Edge cancel()+speak() silent-drop bug
    // and cleanly survives React StrictMode mount -> cleanup -> mount cycles
    this.speakTimer = window.setTimeout(() => {
      this.speakTimer = null;
      if (token !== this.speakToken) return;
      speakWithVoice(this.preferredVoice, true);
    }, 60);
  }

  public stopSpeech() {
    this.speakToken++;
    if (this.speakTimer !== null) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    this.stopVoiceAudio();
    this.currentUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
    this.duckBgm(false);
  }

  public getIsSpeaking() {
    return this.isSpeaking;
  }
}

export const audioEngine = new AudioEngine();
