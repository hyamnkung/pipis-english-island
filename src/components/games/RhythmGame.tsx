import React, { useState, useEffect } from 'react';
import { Volume2 } from 'lucide-react';
import { CurriculumUnit, getWordSyllables } from '../../data/curriculum';
import { LearningEventKind } from '../../store/useAppStore';
import { audioEngine } from '../../engine/audioEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SingingBluebird } from '../SingingBluebird';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { VocabVisual } from '../VocabVisual';
import { useIdleHint } from '../../hooks/useIdleHint';
import { useSafeAdvance } from '../../hooks/useSafeAdvance';

interface RhythmGameProps {
  unit: CurriculumUnit;
  onLogEvent: (word: string, kind: LearningEventKind) => void;
  onComplete: () => void;
}

// Standalone Zero-Mic Syllable & Stress Rhythm Game (Core Stage 1 L1 Main-Line Activity!)
// Builds pure auditory rhythm & English stress awareness with zero speaking anxiety.
export const RhythmGame: React.FC<RhythmGameProps> = ({
  unit,
  onLogEvent,
  onComplete,
}) => {
  const words = unit.words;
  const [wordIdx, setWordIdx] = useState(0);
  const [syllableBeat, setSyllableBeat] = useState(0);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [jumping, setJumping] = useState(false);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);
  const { advancingRef, beginAdvance, reset: resetAdvance } = useSafeAdvance();

  const currentWord = words[wordIdx] || words[0];
  const syllables = getWordSyllables(currentWord);
  const showHandDemo = useIdleHint(syllableBeat < syllables.length, `${wordIdx}-${syllableBeat}`, 5500);

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    resetAdvance();
    audioEngine.suspendBgm(true);
    setSyllableBeat(0);
    setPipiMood('talking');
    if (wordIdx === 0) {
      audioEngine.speakSequence(
        ['Tap the drums and clap the rhythm with me!', `${currentWord.word}!`],
        {
          gapMs: 250,
          onEnd: () => setPipiMood('happy'),
        }
      );
    } else {
      audioEngine.speak(`${currentWord.word}!`, {
        onEnd: () => setPipiMood('happy'),
      });
    }
    return () => {
      resetAdvance();
      audioEngine.suspendBgm(false);
      audioEngine.stopSpeech();
    };
  }, [wordIdx, currentWord, resetAdvance]);

  const handleDrumTap = (idx: number) => {
    if (idx !== syllableBeat || advancingRef.current) return;
    audioEngine.unlock();
    const next = syllableBeat + 1;
    setSyllableBeat(next);

    // Accent first syllable (primary stress) & final beat for clear English stress rhythm!
    const isStressed = idx === 0 || next >= syllables.length;
    audioEngine.playDrumBeat(isStressed);
    spawnBurst(30 + idx * 18, 64);

    if (isStressed) {
      setJumping(true);
      setTimeout(() => setJumping(false), 320);
    }
    setPipiMood('cheering');

    if (next >= syllables.length) {
      onLogEvent(currentWord.word, 'rhythm_clap');
      const { onSpeechEnd } = beginAdvance(
        () => {
          if (wordIdx + 1 >= words.length) {
            audioEngine.suspendBgm(false);
            audioEngine.playFanfare();
            onComplete();
          } else {
            setWordIdx((i) => i + 1);
          }
        },
        { delayAfterSpeechMs: 480, failsafeMs: 6500 }
      );
      audioEngine.speak(currentWord.phrase, {
        onEnd: onSpeechEnd,
      });
    }
  };

  const drumColors = ['#FF8A65', '#FFD54F', '#4FC3F7', '#81C784'];

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Progress + Active Word Syllable Banner */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="flex items-center gap-3 rounded-full border-4 border-white bg-white/95 px-6 py-1.5 shadow-lg">
          <VocabVisual item={currentWord} className="text-3xl" />
          <span className="text-xl font-black text-[#3E3A35]">{syllables.join(' · ')}</span>
          <button
            type="button"
            disabled={syllableBeat >= syllables.length}
            onClick={() => {
              if (advancingRef.current || syllableBeat >= syllables.length) return;
              audioEngine.speak(`${currentWord.word}!`);
            }}
            className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-[#3E3A35] disabled:opacity-50"
            aria-label="Replay word"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {words.map((w, i) => (
            <div
              key={w.id}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-3 text-base transition-all ${
                i < wordIdx
                  ? 'border-white bg-[#FFD54F] shadow'
                  : i === wordIdx
                  ? 'scale-115 border-[#FF8A65] bg-white shadow'
                  : 'border-white/75 bg-white/45 opacity-65'
              }`}
            >
              {i < wordIdx ? '⭐' : <VocabVisual item={w} className="text-lg" />}
            </div>
          ))}
        </div>
      </div>

      {/* Center Stage: Jumping Characters on Stressed Beats + Syllable Drums */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8">
        <div
          className={`flex items-end gap-6 transition-transform duration-200 ${
            jumping ? '-translate-y-6 scale-110' : ''
          }`}
        >
          <SingingBluebird singing={syllableBeat > 0} size={120} />
          <PipiMascot mood={pipiMood} size={145} holdingEmoji={currentWord.emoji} />
        </div>

        <div className="flex items-center gap-7">
          {syllables.map((syl, idx) => {
            const isDone = syllableBeat > idx;
            const isActive = syllableBeat === idx;
            const isPrimaryStress = idx === 0;
            return (
              <button
                key={`${currentWord.id}-${idx}`}
                type="button"
                onClick={() => handleDrumTap(idx)}
                style={{ backgroundColor: isDone ? '#81C784' : drumColors[idx % drumColors.length] }}
                className={`jelly-btn relative flex flex-col items-center justify-center rounded-full border-8 border-white text-white shadow-2xl transition-all ${
                  isPrimaryStress ? 'h-42 w-42' : 'h-36 w-36'
                } ${
                  isActive
                    ? 'scale-115 animate-wiggle-hint'
                    : isDone
                    ? 'scale-95 opacity-90'
                    : 'opacity-55'
                }`}
              >
                <span className="text-5xl">{isDone ? '⭐' : '🥁'}</span>
                <span className="mt-1 text-2xl font-black drop-shadow">{syl}</span>
                {isActive && showHandDemo && (
                  <span className="pointer-events-none absolute -right-4 -bottom-4 z-20 text-5xl animate-bounce">
                    👆
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-3" />
    </div>
  );
};
