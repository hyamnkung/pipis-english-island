import React, { useState, useEffect, useMemo } from 'react';
import { Volume2 } from 'lucide-react';
import { CurriculumUnit } from '../../data/curriculum';
import { getUnitRhymeRounds } from '../../data/rhymeData';
import { LearningEventKind } from '../../store/useAppStore';
import { audioEngine } from '../../engine/audioEngine';
import { SingingBluebird } from '../SingingBluebird';
import { GoofyRobot } from '../GoofyRobot';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { useIdleHint } from '../../hooks/useIdleHint';
import { useSafeAdvance } from '../../hooks/useSafeAdvance';

interface RhymeGameProps {
  unit: CurriculumUnit;
  onLogEvent: (word: string, kind: LearningEventKind) => void;
  onComplete: () => void;
}

// Auditory Rhyme Awareness Game (L3 & L4 Core Language-Sense Activity)
// Singing Bluebird sings an anchor word; when child picks the rhyming twin, BOTH cards perform an identical synced dance!
export const RhymeGame: React.FC<RhymeGameProps> = ({
  unit,
  onLogEvent,
  onComplete,
}) => {
  const rounds = useMemo(() => getUnitRhymeRounds(unit), [unit]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [matched, setMatched] = useState(false);
  const [wrongTry, setWrongTry] = useState(false);
  const [singing, setSinging] = useState(false);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);
  const { advancingRef, beginAdvance, reset: resetAdvance } = useSafeAdvance();

  const current = rounds[roundIdx];
  const showHandDemo = useIdleHint(!matched && !singing, `${roundIdx}-${wrongTry}`, 6500);

  // Randomize left/right order per round so child listens rather than memorizing side
  const choices = useMemo(() => {
    if (!current) return [];
    const list = [
      { word: current.matchWord, emoji: current.matchEmoji, isMatch: true },
      { word: current.distractorWord, emoji: current.distractorEmoji, isMatch: false },
    ];
    return Math.random() > 0.5 ? list : [list[1], list[0]];
  }, [current]);

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  const playRoundIntro = () => {
    if (!current || matched || advancingRef.current) return;
    setSinging(true);
    audioEngine.playBirdChirp();
    audioEngine.speakSequence(
      [
        `Listen! Which word rhymes with ${current.anchorWord}?`,
        `${current.anchorWord}!`,
      ],
      {
        speaker: 'bluebird',
        gapMs: 260,
        onEnd: () => setSinging(false),
      }
    );
  };

  useEffect(() => {
    resetAdvance();
    audioEngine.suspendBgm(true);
    setMatched(false);
    setWrongTry(false);
    playRoundIntro();
    return () => {
      resetAdvance();
      audioEngine.suspendBgm(false);
      audioEngine.stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx, current]);

  if (!current) return null;

  const handlePick = (choice: { word: string; emoji: string; isMatch: boolean }) => {
    if (matched || advancingRef.current) return;
    audioEngine.unlock();

    if (choice.isMatch) {
      setMatched(true);
      setWrongTry(false);
      setSinging(true);
      audioEngine.playDrumBeat(true);
      audioEngine.playMagicSparkle();
      spawnBurst(38, 52);
      spawnBurst(64, 52);
      onLogEvent(`${current.anchorWord}-${current.matchWord}`, 'rhyme_matched');

      const { onSpeechEnd } = beginAdvance(
        () => {
          setSinging(false);
          if (roundIdx + 1 >= rounds.length) {
            audioEngine.suspendBgm(false);
            audioEngine.playFanfare();
            onComplete();
          } else {
            setRoundIdx((r) => r + 1);
          }
        },
        { delayAfterSpeechMs: 550, failsafeMs: 6500 }
      );

      audioEngine.speak(`Yay! ${current.anchorWord} and ${current.matchWord} rhyme!`, {
        speaker: 'bluebird',
        onEnd: () => {
          setSinging(false);
          onSpeechEnd();
        },
      });
    } else {
      audioEngine.playRobotBoop();
      setWrongTry(true);
      setTimeout(() => setWrongTry(false), 1800);
      audioEngine.speak('Oops! Try again!', {
        speaker: 'robot',
        onEnd: () => {
          if (advancingRef.current) return;
          audioEngine.speakSequence(
            [`${choice.word}!`, `Which word rhymes with ${current.anchorWord}?`],
            { speaker: 'bluebird', gapMs: 220 }
          );
        },
      });
    }
  };

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Rhyme Progress Notes */}
      <div className="relative z-10 flex items-center gap-3 pt-1">
        {rounds.map((r, i) => (
          <div
            key={r.anchorWord}
            className={`flex h-11 w-11 items-center justify-center rounded-full border-4 text-xl transition-all ${
              i < roundIdx
                ? 'border-white bg-[#FFD54F] shadow-lg'
                : i === roundIdx
                ? 'scale-120 border-[#4FC3F7] bg-white shadow-lg'
                : 'border-white/75 bg-white/45 opacity-65'
            }`}
          >
            {i < roundIdx ? '⭐' : '🎶'}
          </div>
        ))}
      </div>

      {/* Main Auditory Rhyme Stage */}
      <div className="relative z-10 flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-7">
        {/* Top Row: Singing Bluebird + Anchor Rhyme Card (jumps identically with match!) */}
        <div className="flex items-center gap-6">
          <SingingBluebird singing={singing} size={130} onClick={playRoundIntro} />

          <button
            type="button"
            onClick={() => {
              if (matched || advancingRef.current) return;
              audioEngine.playDrumBeat(true);
              audioEngine.speak(`${current.anchorWord}!`, { speaker: 'bluebird' });
            }}
            className={`jelly-btn flex h-36 w-56 items-center justify-center gap-4 rounded-[2.6rem] border-8 border-white bg-[#FFF8E1] shadow-2xl transition-all ${
              matched ? '-translate-y-5 scale-110 ring-6 ring-[#FFD54F] animate-bounce' : ''
            }`}
          >
            <span className="text-7xl drop-shadow">{current.anchorEmoji}</span>
            <div className="flex flex-col items-start">
              <span className="text-3xl font-black text-[#3E3A35]">{current.anchorWord}</span>
              <span className="rounded-full bg-[#FFD54F] px-3 py-0.5 text-xs font-black text-[#3E3A35]">
                {current.rhymeFamily}
              </span>
            </div>
          </button>

          <button
            type="button"
            disabled={matched}
            onClick={playRoundIntro}
            className="jelly-btn flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-xl disabled:opacity-50"
            aria-label="Replay rhyme prompt"
          >
            <Volume2 className="h-7 w-7" />
          </button>
        </div>

        {/* Bottom Row: 2 Big Auditory Choice Cards (Each has a speaker preview + tap to match!) */}
        <div className="flex items-center justify-center gap-10">
          {choices.map((c) => {
            const isDancingMatch = matched && c.isMatch;
            return (
              <div key={c.word} className="relative flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePick(c)}
                  className={`jelly-btn flex h-44 w-56 flex-col items-center justify-center rounded-[2.8rem] border-8 shadow-2xl transition-all ${
                    isDancingMatch
                      ? '-translate-y-5 scale-110 border-[#66BB6A] bg-[#E8F5E9] ring-6 ring-[#81C784] animate-bounce'
                      : 'border-white bg-white/95 hover:border-[#4FC3F7]'
                  }`}
                >
                  <span className="text-7xl drop-shadow">{c.emoji}</span>
                  <span className="mt-2 text-2xl font-black text-[#3E3A35]">{c.word}</span>
                  {showHandDemo && c.isMatch && (
                    <span className="pointer-events-none absolute -right-3 -bottom-4 z-20 text-5xl animate-bounce">
                      👆
                    </span>
                  )}
                </button>

                {/* Preview sound button so child can listen before choosing! */}
                <button
                  type="button"
                  disabled={matched}
                  onClick={() => {
                    if (matched || advancingRef.current) return;
                    audioEngine.playClick();
                    audioEngine.speak(`${c.word}!`, { speaker: 'bluebird' });
                  }}
                  className="jelly-btn flex h-11 items-center gap-1.5 rounded-full border-3 border-white bg-white/90 px-4 text-sm font-black text-[#4FC3F7] shadow disabled:opacity-50"
                  aria-label={`Listen to ${c.word}`}
                >
                  <Volume2 className="h-4 w-4" />
                  <span>听一听</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Goofy Robot gentle cameo on wrong pick */}
      {wrongTry && (
        <div className="pointer-events-none absolute right-6 bottom-6 z-30 animate-pop-in">
          <GoofyRobot mood="silly" size={112} />
        </div>
      )}

      <div className="h-3" />
    </div>
  );
};
