import React, { useState, useEffect, useRef } from 'react';
import { Mic, Volume2, Sparkles } from 'lucide-react';
import { CurriculumUnit, getApplySentence } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { ChildSpeechSession } from '../../engine/speechEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SingingBluebird } from '../SingingBluebird';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { MagicMachineVisual } from '../MagicMachineVisual';

interface SpeakGameProps {
  unit: CurriculumUnit;
  onWordSpoken: (word: string) => void;
  onComplete: () => void;
}

export const SpeakGame: React.FC<SpeakGameProps> = ({
  unit,
  onWordSpoken,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'magic' | 'rhythm'>('magic');
  const [wordIdx, setWordIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [volume, setVolume] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [machineTriggered, setMachineTriggered] = useState(false);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [rhythmBeats, setRhythmBeats] = useState(0);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  const sessionRef = useRef<ChildSpeechSession | null>(null);
  const currentWord = unit.words[wordIdx];

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    if (phase === 'magic' && currentWord) {
      setMachineTriggered(false);
      setAttempts(0);
      setPipiMood('talking');
      audioEngine.speak(`Magic time! Say "${currentWord.word}"!`, {
        onEnd: () => setPipiMood('happy'),
      });
    } else if (phase === 'rhythm') {
      setRhythmBeats(0);
      setPipiMood('cheering');
      audioEngine.speak('Tap the drums three times and chant with me!', {
        onEnd: () => setPipiMood('happy'),
      });
    }

    return () => {
      sessionRef.current?.stop();
      audioEngine.stopSpeech();
    };
  }, [phase, wordIdx, currentWord]);

  const triggerSuccess = () => {
    setMachineTriggered(true);
    setListening(false);
    setVolume(0);
    setPipiMood('cheering');
    audioEngine.playMagicSparkle();
    spawnBurst(50, 46);
    onWordSpoken(currentWord.word);

    const sentence = getApplySentence(unit, currentWord);
    audioEngine.speak(`Wow! ${currentWord.word}! ${sentence}`, {
      onEnd: () => {
        setTimeout(() => {
          if (wordIdx + 1 >= Math.min(3, unit.words.length)) {
            setPhase('rhythm');
          } else {
            setWordIdx((i) => i + 1);
          }
        }, 650);
      },
    });
  };

  const handleStartListening = () => {
    if (listening || machineTriggered) return;
    audioEngine.unlock();
    audioEngine.stopSpeech();
    audioEngine.playClick();
    setListening(true);
    setPipiMood('curious');

    const session = new ChildSpeechSession();
    sessionRef.current = session;
    session.start({
      targetWords: [currentWord.word, ...currentWord.word.split(' ')],
      timeoutMs: 3600,
      onVolume: (lvl) => setVolume(lvl),
      onResult: (matched, _transcript, heardVoice) => {
        setListening(false);
        setVolume(0);

        if (matched || attempts >= 1) {
          triggerSuccess();
        } else {
          setAttempts((a) => a + 1);
          setPipiMood('talking');
          audioEngine.playGentleBoing();
          audioEngine.speak(
            heardVoice
              ? `Nice try! Listen: ${currentWord.word}! Say it one more time!`
              : `Tap the mic and say "${currentWord.word}" loud!`,
            { onEnd: () => setPipiMood('happy') }
          );
        }
      },
    });
  };

  const handleDrumTap = (drumIndex: number) => {
    if (drumIndex !== rhythmBeats) return;
    audioEngine.unlock();
    const next = rhythmBeats + 1;
    setRhythmBeats(next);
    audioEngine.playDrumBeat(next === 3);
    spawnBurst(28 + drumIndex * 22, 65);
    setPipiMood('cheering');

    const beatWord = unit.words[drumIndex % unit.words.length];
    onWordSpoken(beatWord.word);
    audioEngine.speak(`${beatWord.word}!`, {
      onEnd: () => {
        if (next >= 3) {
          audioEngine.playFanfare();
          setTimeout(() => onComplete(), 650);
        }
      },
    });
  };

  // ==================== PHASE 2: 3 GLOWING LEFT-TO-RIGHT WOODLAND DRUMS ====================
  if (phase === 'rhythm') {
    const drumColors = ['#FF8A65', '#FFD54F', '#4FC3F7'];
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 py-4">
        <SceneBackdrop zone={unit.zone} />
        <ParticleBurst bursts={bursts} />

        {/* Top 3 musical stars */}
        <div className="relative z-10 flex items-center gap-3 pt-1">
          {[1, 2, 3].map((b) => (
            <div
              key={b}
              className={`flex h-12 w-12 items-center justify-center rounded-full border-4 text-2xl transition-all ${
                rhythmBeats >= b
                  ? 'scale-115 border-white bg-[#FFD54F] shadow-lg'
                  : 'border-white/75 bg-white/50'
              }`}
            >
              {rhythmBeats >= b ? '⭐' : '🎵'}
            </div>
          ))}
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8">
          <div className="flex items-end gap-5">
            <SingingBluebird singing={rhythmBeats > 0} size={120} />
            <PipiMascot mood={pipiMood} size={145} />
          </div>

          {/* 3 Sequential Glowing Drums (1 -> 2 -> 3) */}
          <div className="flex items-center gap-8">
            {[0, 1, 2].map((idx) => {
              const isDone = rhythmBeats > idx;
              const isActive = rhythmBeats === idx;
              const word = unit.words[idx % unit.words.length];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleDrumTap(idx)}
                  style={{ backgroundColor: isDone ? '#81C784' : drumColors[idx] }}
                  className={`jelly-btn relative flex h-40 w-40 flex-col items-center justify-center rounded-full border-8 border-white text-white shadow-2xl transition-all ${
                    isActive
                      ? 'scale-115 animate-wiggle-hint'
                      : isDone
                      ? 'scale-95 opacity-90'
                      : 'opacity-55'
                  }`}
                >
                  <span className="text-6xl">{isDone ? '⭐' : '🥁'}</span>
                  <span className="mt-1 text-2xl">{word.emoji}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-6" />
      </div>
    );
  }

  // ==================== PHASE 1: LIVE VOICE-DRIVEN MAGIC MACHINE ====================
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 py-4">
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Progress */}
      <div className="relative z-10 flex items-center gap-3 pt-1">
        {unit.words.slice(0, 3).map((w, i) => (
          <div
            key={w.id}
            className={`flex h-12 w-12 items-center justify-center rounded-full border-4 text-2xl transition-all ${
              i < wordIdx
                ? 'border-white bg-[#FFD54F] shadow-lg'
                : i === wordIdx
                ? 'scale-120 border-[#FF8A65] bg-white shadow-lg'
                : 'border-white/75 bg-white/45 opacity-65'
            }`}
          >
            {i < wordIdx ? '⭐' : w.emoji}
          </div>
        ))}
      </div>

      {/* Main Living Stage */}
      <div className="relative z-10 flex w-full max-w-5xl flex-1 items-center justify-around gap-4">
        {/* Left: Pipi holding up the target item + Replay Speaker */}
        <div className="flex flex-col items-center">
          <PipiMascot
            mood={pipiMood}
            size={145}
            holdingEmoji={currentWord.emoji}
            onClick={() => audioEngine.speak(currentWord.word)}
          />
          <button
            type="button"
            onClick={() => audioEngine.speak(currentWord.word)}
            className="jelly-btn -mt-2 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-xl"
            aria-label="Replay word"
          >
            <Volume2 className="h-7 w-7" />
          </button>
        </div>

        {/* Center: HUGE Live Animated Magic Machine */}
        <MagicMachineVisual
          type={unit.magicMachine}
          itemEmoji={currentWord.emoji}
          itemColor={currentWord.color}
          volume={volume}
          listening={listening}
          triggered={machineTriggered}
        />

        {/* Right: Big Zero-Text Pulsing Mic Orb + Shy-Kid Magic Wand Helper */}
        <div className="flex flex-col items-center gap-5">
          <div className="relative flex items-center justify-center">
            {listening && (
              <>
                <div className="pointer-events-none absolute h-40 w-40 rounded-full bg-[#4FC3F7]/45 animate-ripple" />
                <div
                  className="pointer-events-none absolute rounded-full bg-[#FFD54F]/45 transition-transform duration-75"
                  style={{
                    width: `${136 + volume * 90}px`,
                    height: `${136 + volume * 90}px`,
                  }}
                />
              </>
            )}
            <button
              type="button"
              onClick={handleStartListening}
              disabled={machineTriggered}
              className={`jelly-btn relative z-10 flex h-34 w-34 items-center justify-center rounded-full border-8 border-white text-white shadow-2xl ${
                listening ? 'bg-[#4FC3F7] scale-110' : 'bg-[#FF8A65] animate-breathe'
              }`}
              aria-label="Speak"
            >
              <Mic className="h-16 w-16" />
            </button>
          </div>

          {/* Cute zero-text Magic Wand button if child is shy or device lacks mic */}
          <button
            type="button"
            onClick={triggerSuccess}
            disabled={machineTriggered}
            className="jelly-btn flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-white/90 text-[#FFB74D] shadow-lg"
            title="Magic helper"
            aria-label="Say with Pipi"
          >
            <Sparkles className="h-7 w-7" />
          </button>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
};
