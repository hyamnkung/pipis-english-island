import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Mic, Volume2 } from 'lucide-react';
import { CurriculumUnit } from '../../data/curriculum';
import { getVolumeGameConfig } from '../../data/volumeGames';
import { audioEngine } from '../../engine/audioEngine';
import { PipiMascot } from '../PipiMascot';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';

interface VoiceVolumeGameProps {
  unit: CurriculumUnit;
  onWordSpoken: (word: string) => void;
  onComplete: () => void;
}

// Template 7: Theme-Bound Voice Volume Playground (4 distinct visual mechanics across 24 units!)
// 1. blanket: Tuck in & Wake up jump
// 2. balloon: Gentle floating bubble & Giant inflating/popping balloon
// 3. grow: Gentle magic sparkle sprinkle & Giant growing prize
// 4. race: Quiet bridge tiptoe & Loud rainbow speed zoom
export const VoiceVolumeGame: React.FC<VoiceVolumeGameProps> = ({
  unit,
  onWordSpoken,
  onComplete,
}) => {
  const cfg = useMemo(() => getVolumeGameConfig(unit), [unit]);
  const [round, setRound] = useState<'quiet' | 'loud'>('quiet');
  const [listening, setListening] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [volume, setVolume] = useState(0);
  const [progress, setProgress] = useState(0);
  const [tooLoudWarn, setTooLoudWarn] = useState(false);
  const [solved, setSolved] = useState(false);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);

  const activeWord = round === 'quiet' ? cfg.softWord : cfg.loudWord;
  const activePrompt = round === 'quiet' ? cfg.softPrompt : cfg.loudPrompt;
  const activeGoal = round === 'quiet' ? cfg.softGoalLabel : cfg.loudGoalLabel;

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
    audioEngine.speak(activePrompt);
    return () => {
      stopMic();
      audioEngine.stopSpeech();
    };
  }, [round, activePrompt]);

  const handleSuccess = () => {
    stopMic();
    setProgress(100);
    setSolved(true);
    spawnBurst(55, 45);
    if (cfg.variant === 'balloon' && round === 'loud') {
      audioEngine.playPop();
    }
    audioEngine.playMagicSparkle();
    onWordSpoken(activeWord.word);

    if (round === 'quiet') {
      audioEngine.speak(cfg.softPraise, {
        onEnd: () => setTimeout(() => setRound('loud'), 950),
      });
    } else {
      audioEngine.playFanfare();
      audioEngine.speak(cfg.loudPraise, {
        onEnd: () => setTimeout(() => onComplete(), 900),
      });
    }
  };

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
    if (micDenied || listening) {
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
            setTooLoudWarn(true);
          } else {
            setTooLoudWarn(false);
            if (lvl >= 0.03) {
              progressRef.current = Math.min(100, progressRef.current + 2.4);
              setProgress(Math.round(progressRef.current));
            }
          }
        } else {
          setTooLoudWarn(false);
          if (lvl >= 0.28) {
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

  // Render the unique interactive visual stage for each of the 4 variants!
  const renderStage = () => {
    if (cfg.variant === 'balloon') {
      return (
        <div className="relative flex h-64 w-80 flex-col items-center justify-end overflow-hidden rounded-[2.8rem] border-6 border-white bg-gradient-to-b from-[#E1F5FE]/95 to-[#FFFDF7]/95 p-4 shadow-2xl">
          {round === 'quiet' ? (
            /* Gentle Soap Bubble Rising Smoothly */
            <div
              className="relative flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-white/90 via-[#B3E5FC]/70 to-[#FCE4EC]/70 shadow-xl transition-transform duration-150"
              style={{ transform: `translateY(${-((progress / 100) * 85)}px)` }}
            >
              <div className="pointer-events-none absolute top-3 left-5 h-5 w-8 -rotate-25 rounded-full bg-white/85" />
              <span className="text-6xl">{activeWord.emoji}</span>
            </div>
          ) : (
            /* Giant Balloon Inflating until POP! */
            <div className="flex flex-col items-center justify-center pb-2">
              {solved ? (
                <div className="flex flex-col items-center animate-pop-in">
                  <span className="text-7xl">🎉{activeWord.emoji}🎉</span>
                  <span className="mt-2 rounded-full bg-[#FFD54F] px-4 py-1 text-lg font-black text-[#3E3A35]">
                    POP! {activeWord.word}!
                  </span>
                </div>
              ) : (
                <>
                  <div
                    className="flex items-center justify-center rounded-full border-6 border-white shadow-2xl transition-all duration-100"
                    style={{
                      width: `${96 + (progress / 100) * 95}px`,
                      height: `${104 + (progress / 100) * 95}px`,
                      backgroundColor: activeWord.color,
                    }}
                  >
                    <span className="text-5xl drop-shadow">{activeWord.emoji}</span>
                  </div>
                  <div className="h-8 w-1 rounded-full bg-[#BCAAA4]" />
                </>
              )}
            </div>
          )}
        </div>
      );
    }

    if (cfg.variant === 'grow') {
      return (
        <div className="relative flex h-64 w-80 flex-col items-center justify-end overflow-hidden rounded-[2.8rem] border-6 border-white bg-gradient-to-b from-[#E8F5E9]/95 via-[#FFFDF7]/95 to-[#C5E1A5]/95 p-4 shadow-2xl">
          {/* Falling Sparkles in Soft Round */}
          {round === 'quiet' && (listening || progress > 0) && (
            <div className="pointer-events-none absolute top-4 inset-x-0 flex justify-around text-3xl animate-bounce">
              <span>✨</span>
              <span>💧</span>
              <span>✨</span>
            </div>
          )}

          {/* Growing Object: tiny sprout -> SUPER GIANT! */}
          <div
            className="mb-3 transition-transform duration-150"
            style={{
              transform:
                round === 'quiet'
                  ? `scale(${0.8 + (progress / 100) * 0.45})`
                  : `scale(${0.65 + (progress / 100) * 1.15})`,
            }}
          >
            <span className="text-7xl drop-shadow-xl">{activeWord.emoji}</span>
          </div>

          {/* Cozy Wooden Garden Pot / Soil */}
          <div className="flex h-12 w-44 items-center justify-center rounded-b-3xl rounded-t-xl border-4 border-white bg-[#8D6E63] text-sm font-black text-white shadow">
            {round === 'quiet' ? '🌱 Magic Sparkles' : '🌟 Super Giant!'}
          </div>
        </div>
      );
    }

    if (cfg.variant === 'race') {
      return (
        <div className="relative flex h-64 w-96 flex-col justify-between overflow-hidden rounded-[2.8rem] border-6 border-white bg-gradient-to-b from-[#E1F5FE]/95 via-[#FFF8E1]/95 to-[#DCEDC8]/95 p-5 shadow-2xl">
          <div className="flex items-center justify-between text-2xl">
            <span>{round === 'quiet' ? '🌉 Quiet Bridge' : '🌈 Speed Track'}</span>
            <span className="text-3xl">🏁</span>
          </div>

          {/* Moving Character/Object from Left (8%) to Finish Flag (84%) */}
          <div className="relative my-auto h-24 w-full">
            {/* Track / Bridge line */}
            <div
              className="absolute right-4 bottom-2 left-4 h-5 rounded-full border-2 border-white shadow-inner"
              style={{
                background:
                  round === 'quiet'
                    ? '#D7CCC8'
                    : 'linear-gradient(90deg, #FF8A65, #FFD54F, #81C784, #4FC3F7)',
              }}
            />
            {/* Racer */}
            <div
              className={`absolute bottom-5 -translate-x-1/2 text-6xl drop-shadow-lg transition-all duration-100 ${
                round === 'loud' && progress > 10 ? 'scale-115' : ''
              }`}
              style={{ left: `${12 + (progress / 100) * 76}%` }}
            >
              {round === 'loud' && progress > 15 && (
                <span className="mr-1 text-3xl">💨</span>
              )}
              {activeWord.emoji}
            </div>
          </div>

          <div className="text-center text-sm font-black text-[#6E655B]">
            {activeWord.word.toUpperCase()} {solved ? '🏆' : '➜ 🏁'}
          </div>
        </div>
      );
    }

    // Default Variant: 'blanket' (Tuck in unit item & Pipi -> Wake up jump!)
    return (
      <div className="relative flex h-64 w-80 flex-col items-center justify-end overflow-hidden rounded-[2.8rem] border-6 border-white bg-white/90 shadow-2xl">
        {round === 'loud' && (
          <div
            className="pointer-events-none absolute inset-0 bg-[#FFD54F] transition-opacity duration-150"
            style={{ opacity: Math.min(0.55, (progress / 100) * 0.55) }}
          />
        )}

        <div
          className={`relative z-10 flex items-center gap-2 transition-transform duration-300 ${
            round === 'loud' && solved
              ? '-translate-y-10 scale-110'
              : round === 'loud' && progress > 15
              ? 'animate-shake'
              : ''
          }`}
        >
          <PipiMascot
            mood={round === 'quiet' ? 'sleepy' : solved ? 'cheering' : 'sleepy'}
            size={145}
          />
          <span className="text-6xl drop-shadow">{activeWord.emoji}</span>
        </div>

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
    );
  };

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      <SceneBackdrop zone={cfg.variant === 'blanket' && round === 'quiet' ? 'cosmos' : unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Unit-Specific Visual Goal Banner */}
      <div className="relative z-10 flex items-center gap-3 rounded-full border-4 border-white bg-white/95 px-6 py-2 shadow-lg">
        <span className="text-3xl">{activeWord.emoji}</span>
        <span className="text-xl font-black text-[#3E3A35]">{activeGoal}</span>
        <button
          type="button"
          onClick={() => audioEngine.speak(activePrompt)}
          className="jelly-btn ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-[#3E3A35]"
          aria-label="Replay instruction"
        >
          <Volume2 className="h-5 w-5" />
        </button>
      </div>

      {/* Main Stage: Volume Meter with Target Zone + Variant-Specific Interactive Stage */}
      <div className="relative z-10 flex w-full max-w-4xl flex-1 items-center justify-center gap-12">
        {/* Left: Live Volume Meter with Highlighted Target Zone */}
        <div className="flex flex-col items-center gap-2">
          <span className="rounded-full bg-white/90 px-3 py-0.5 text-xs font-black text-[#5C544B] shadow">
            {round === 'quiet' ? 'Soft Zone 🪶' : 'Loud Zone 📣'}
          </span>
          <div className="relative flex h-56 w-14 flex-col justify-end overflow-hidden rounded-full border-4 border-white bg-white/45 shadow-xl">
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

        {/* Center: Dynamic Variant Stage + Progress Bar */}
        <div className="flex flex-col items-center">
          {renderStage()}
          <div className="mt-3 h-4 w-72 overflow-hidden rounded-full border-2 border-white bg-white/60 shadow-inner">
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

      {/* Bottom: ONE Clear Primary Action Button */}
      <div className="relative z-10 flex flex-col items-center gap-2 pb-2">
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
                  ? `Tap Softly “${activeWord.word}”`
                  : `Tap Loudly “${activeWord.word}!”`
                : listening
                ? round === 'quiet'
                  ? `Whisper “${activeWord.word}”...`
                  : `Shout “${activeWord.word}!”`
                : round === 'quiet'
                ? `Tap & Whisper “${activeWord.word}”`
                : `Tap & Shout “${activeWord.word}!”`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
