import React, { useState, useEffect, useRef } from 'react';
import { Mic, Volume2 } from 'lucide-react';
import { CurriculumUnit } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { PipiMascot } from '../PipiMascot';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';

interface VoiceVolumeGameProps {
  unit: CurriculumUnit;
  onWordSpoken: (word: string) => void;
  onComplete: () => void;
}

// Template 7: Voice Volume Play — Crystal-clear visual cause & effect!
// Round 1 (Quiet): Whisper "Sleep" -> Starry blanket visibly pulls up over Pipi!
// Round 2 (Loud): Shout "Wake up!" -> Sun charges up and Pipi jumps out of bed!
export const VoiceVolumeGame: React.FC<VoiceVolumeGameProps> = ({
  unit,
  onWordSpoken,
  onComplete,
}) => {
  const [round, setRound] = useState<'quiet' | 'loud'>('quiet');
  const [listening, setListening] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [volume, setVolume] = useState(0); // 0..1
  const [progress, setProgress] = useState(0); // 0..100 visual completion!
  const [tooLoudWarn, setTooLoudWarn] = useState(false);
  const [solved, setSolved] = useState(false);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  const stopMic = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setListening(false);
    setVolume(0);
    setTooLoudWarn(false);
  };

  useEffect(() => {
    setSolved(false);
    setProgress(0);
    progressRef.current = 0;
    setTooLoudWarn(false);
    const prompt =
      round === 'quiet'
        ? 'Shhh! Be quiet! Say sleep softly!'
        : 'Now be loud! Shout wake up!';
    audioEngine.speak(prompt);
    return () => {
      stopMic();
      audioEngine.stopSpeech();
    };
  }, [round]);

  const handleSuccess = () => {
    stopMic();
    setProgress(100);
    setSolved(true);
    spawnBurst(50, 45);
    audioEngine.playMagicSparkle();
    onWordSpoken(round === 'quiet' ? 'quiet' : 'loud');

    if (round === 'quiet') {
      audioEngine.speak('Shhh! Good night, Pipi!', {
        onEnd: () => setTimeout(() => setRound('loud'), 1000),
      });
    } else {
      audioEngine.playFanfare();
      audioEngine.speak('Yay! Wake up and jump!', {
        onEnd: () => setTimeout(() => onComplete(), 900),
      });
    }
  };

  // Fallback tap-to-charge if device has no mic or permission is denied
  const handleFallbackTap = () => {
    audioEngine.unlock();
    audioEngine.playPop();
    const next = Math.min(100, progressRef.current + 36);
    progressRef.current = next;
    setProgress(next);
    setVolume(round === 'quiet' ? 0.22 : 0.78);
    setTimeout(() => setVolume(0), 260);
    if (next >= 100) {
      handleSuccess();
    }
  };

  const handleMicAction = async () => {
    if (solved) return;
    if (micDenied) {
      handleFallbackTap();
      return;
    }
    if (listening) {
      // Tapping again while listening gives a gentle boost so nobody ever gets stuck!
      handleFallbackTap();
      return;
    }

    audioEngine.unlock();
    audioEngine.stopSpeech();
    audioEngine.playClick();

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicDenied(true);
      handleFallbackTap();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setListening(true);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const lvl = Math.min(1, (sum / data.length / 95) * 2.1);
        setVolume(lvl);

        if (round === 'quiet') {
          if (lvl >= 0.52) {
            // Too loud! Gently show Shhh!
            setTooLoudWarn(true);
          } else {
            setTooLoudWarn(false);
            if (lvl >= 0.03) {
              // Soft whisper fills the sleepy blanket smoothly (~1.5s)
              progressRef.current = Math.min(100, progressRef.current + 2.4);
              setProgress(Math.round(progressRef.current));
            }
          }
        } else {
          setTooLoudWarn(false);
          if (lvl >= 0.28) {
            // Loud shout charges the wake-up sun rapidly (~0.8s)
            progressRef.current = Math.min(100, progressRef.current + 4.8);
            setProgress(Math.round(progressRef.current));
          }
        }

        if (progressRef.current >= 100) {
          handleSuccess();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setMicDenied(true);
      handleFallbackTap();
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 py-4">
      <SceneBackdrop zone={round === 'quiet' ? 'cosmos' : unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Clear Visual Goal Banner */}
      <div className="relative z-10 flex items-center gap-3 rounded-full border-4 border-white bg-white/95 px-6 py-2 shadow-lg">
        <span className="text-3xl">{round === 'quiet' ? '🤫' : '📣'}</span>
        <span className="text-xl font-black text-[#3E3A35]">
          {round === 'quiet' ? 'Whisper “Sleep!”' : 'Shout “Wake up!”'}
        </span>
        <button
          type="button"
          onClick={() =>
            audioEngine.speak(
              round === 'quiet'
                ? 'Shhh! Be quiet! Say sleep softly!'
                : 'Now be loud! Shout wake up!'
            )
          }
          className="jelly-btn ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-[#3E3A35]"
          aria-label="Replay instruction"
        >
          <Volume2 className="h-5 w-5" />
        </button>
      </div>

      {/* Main Stage: Volume Meter with Target Zone + Interactive Bed/Pipi Scene */}
      <div className="relative z-10 flex w-full max-w-4xl flex-1 items-center justify-center gap-12">
        {/* Left: Live Volume Meter with Explicit Highlighted Target Zone */}
        <div className="flex flex-col items-center gap-2">
          <span className="rounded-full bg-white/90 px-3 py-0.5 text-xs font-black text-[#5C544B] shadow">
            {round === 'quiet' ? 'Soft Zone 🪶' : 'Loud Zone 📣'}
          </span>
          <div className="relative flex h-56 w-14 flex-col justify-end overflow-hidden rounded-full border-4 border-white bg-white/45 shadow-xl">
            {/* Highlighted Target Zone Band */}
            {round === 'quiet' ? (
              <div
                className="pointer-events-none absolute right-0 left-0 border-y-2 border-dashed border-[#4FC3F7] bg-[#81D4FA]/35"
                style={{ bottom: '6%', height: '42%' }}
              />
            ) : (
              <div
                className="pointer-events-none absolute right-0 left-0 border-b-2 border-dashed border-[#FF7043] bg-[#FFAB91]/40"
                style={{ top: '0%', height: '65%' }}
              />
            )}

            {/* Live Mic Level Fill */}
            <div
              className="relative z-10 w-full rounded-full transition-all duration-75"
              style={{
                height: `${Math.max(6, Math.round(volume * 100))}%`,
                backgroundColor: tooLoudWarn
                  ? '#EF5350'
                  : round === 'quiet'
                  ? '#4FC3F7'
                  : '#FF7043',
              }}
            />
          </div>
          {tooLoudWarn && (
            <span className="rounded-full bg-[#EF5350] px-3 py-0.5 text-xs font-black text-white animate-bounce">
              🤫 Shhh! Softer!
            </span>
          )}
        </div>

        {/* Center: Pipi in Cozy Bed with Rising Starry Blanket (Quiet) or Waking Jump (Loud) */}
        <div className="relative flex flex-col items-center">
          <div className="relative flex h-60 w-68 flex-col items-center justify-end overflow-hidden rounded-[2.8rem] border-6 border-white bg-white/85 shadow-2xl">
            {/* Sunburst glow when waking up in Loud round */}
            {round === 'loud' && (
              <div
                className="pointer-events-none absolute inset-0 bg-[#FFD54F] transition-opacity duration-150"
                style={{ opacity: Math.min(0.55, (progress / 100) * 0.55) }}
              />
            )}

            {/* Pipi */}
            <div
              className={`relative z-10 transition-transform duration-300 ${
                round === 'loud' && solved
                  ? '-translate-y-10 scale-110'
                  : round === 'loud' && progress > 15
                  ? 'animate-shake'
                  : ''
              }`}
            >
              <PipiMascot
                mood={round === 'quiet' ? 'sleepy' : solved ? 'cheering' : 'sleepy'}
                size={165}
              />
            </div>

            {/* Starry Blanket: Rises smoothly as child whispers in Quiet round; drops away when woken in Loud round! */}
            <div
              className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 flex items-center justify-center border-t-4 border-[#FFE082] bg-gradient-to-t from-[#5C6BC0] to-[#7986CB] text-2xl transition-all duration-150"
              style={{
                height:
                  round === 'quiet'
                    ? `${Math.round(14 + (progress / 100) * 44)}%`
                    : `${Math.round(Math.max(0, 56 - (progress / 100) * 56))}%`,
              }}
            >
              {(round === 'quiet' ? progress > 20 : progress < 75) && <span>🌙 ⭐ ✨</span>}
            </div>
          </div>

          {/* Clear Horizontal Progress Bar right under the bed */}
          <div className="mt-3 h-4 w-64 overflow-hidden rounded-full border-2 border-white bg-white/60 shadow-inner">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${progress}%`,
                backgroundColor: round === 'quiet' ? '#4FC3F7' : '#FF8A65',
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom: ONE Clear, Unmistakable Primary Action Button */}
      <div className="relative z-10 flex flex-col items-center gap-2 pb-3">
        <div className="relative flex items-center justify-center">
          {listening && (
            <div className="pointer-events-none absolute h-28 w-28 rounded-full bg-[#4FC3F7]/45 animate-ripple" />
          )}
          <button
            type="button"
            onClick={handleMicAction}
            disabled={solved}
            className={`jelly-btn relative z-10 flex h-20 items-center gap-3 rounded-full border-6 border-white px-9 text-xl font-black text-white shadow-2xl ${
              listening
                ? 'bg-[#4FC3F7] scale-105'
                : round === 'quiet'
                ? 'bg-[#7986CB] animate-breathe'
                : 'bg-[#FF7043] animate-breathe'
            }`}
          >
            <Mic className="h-8 w-8" />
            <span>
              {micDenied
                ? round === 'quiet'
                  ? 'Tap Softly 🪶'
                  : 'Tap Loudly 📣'
                : listening
                ? round === 'quiet'
                  ? 'Whisper “Sleep”...'
                  : 'Shout “Wake up!”'
                : round === 'quiet'
                ? 'Tap & Whisper'
                : 'Tap & Shout'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
