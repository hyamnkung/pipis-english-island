import React, { useState, useEffect, useRef } from 'react';
import { Volume2, ArrowRight, RotateCcw } from 'lucide-react';
import { CurriculumUnit, VocabItem } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SingingBluebird } from '../SingingBluebird';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { VocabVisual } from '../VocabVisual';
import { useSafeAdvance } from '../../hooks/useSafeAdvance';

interface ImmerseGameProps {
  unit: CurriculumUnit;
  onWordExposure: (word: string) => void;
  onComplete: () => void;
}

// 4 organic storybook hiding spots placed naturally in the living scene
const HIDING_SPOTS = [
  { id: 'bush', emoji: '🌿', bg: '#A5D6A7', left: '22%', top: '62%' },
  { id: 'basket', emoji: '🧺', bg: '#FFCC80', left: '44%', top: '72%' },
  { id: 'stump', emoji: '🪵', bg: '#BCAAA4', left: '68%', top: '64%' },
  { id: 'cloud', emoji: '☁️', bg: '#B3E5FC', left: '84%', top: '34%' },
];

export const ImmerseGame: React.FC<ImmerseGameProps> = ({
  unit,
  onWordExposure,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'peekaboo' | 'concert'>('peekaboo');
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [spotlightItem, setSpotlightItem] = useState<VocabItem | null>(null);
  const [spotlightBounce, setSpotlightBounce] = useState(false);
  const [showHandHint, setShowHandHint] = useState(false);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [chantLineIdx, setChantLineIdx] = useState<number>(-1);
  const [stressBeat, setStressBeat] = useState<number>(-1); // 0, 1, 2 timed stress jumps during each chant line!
  const [chantDone, setChantDone] = useState(false);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);
  const chantCancelRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);
  const beatTimersRef = useRef<number[]>([]);
  const { advancingRef, beginAdvance, reset: resetAdvance } = useSafeAdvance();

  // Guided next unrevealed word (step 1 -> 2 -> 3 -> 4)
  const nextTarget = unit.words.find((w) => !revealedIds.includes(w.id)) || null;

  const scheduleHandHint = () => {
    if (hintTimerRef.current !== null) clearTimeout(hintTimerRef.current);
    setShowHandHint(false);
    hintTimerRef.current = window.setTimeout(() => {
      setShowHandHint(true);
    }, 5500);
  };

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    setPipiMood('talking');
    const firstWord = unit.words[0];
    audioEngine.speak(unit.storyIntro, {
      onEnd: () => {
        if (firstWord) {
          audioEngine.speak(`Now find ${firstWord.word}!`, {
            onEnd: () => {
              setPipiMood('happy');
              scheduleHandHint();
            },
          });
        } else {
          setPipiMood('happy');
        }
      },
    });
    return () => {
      chantCancelRef.current = true;
      resetAdvance();
      if (hintTimerRef.current !== null) clearTimeout(hintTimerRef.current);
      beatTimersRef.current.forEach((t) => clearTimeout(t));
      beatTimersRef.current = [];
      audioEngine.suspendBgm(false);
      audioEngine.stopSpeech();
    };
  }, [unit]);

  const handleRevealSpot = (item: VocabItem, spotIdx: number) => {
    if (advancingRef.current) return;
    audioEngine.unlock();
    if (hintTimerRef.current !== null) clearTimeout(hintTimerRef.current);
    setShowHandHint(false);

    if (item.sfx === 'crunch') audioEngine.playCrunch();
    else if (item.sfx === 'sparkle') audioEngine.playMagicSparkle();
    else audioEngine.playPop();

    const spot = HIDING_SPOTS[spotIdx % HIDING_SPOTS.length];
    spawnBurst(parseInt(spot.left, 10), parseInt(spot.top, 10));

    setSpotlightItem(item);
    setSpotlightBounce(true);
    setTimeout(() => setSpotlightBounce(false), 450);

    setPipiMood('cheering');
    onWordExposure(item.word);

    const nextRevealed = revealedIds.includes(item.id) ? revealedIds : [...revealedIds, item.id];
    setRevealedIds(nextRevealed);
    const upcoming = unit.words.find((w) => !nextRevealed.includes(w.id)) || null;

    if (!upcoming && phase === 'peekaboo') {
      // Lock rapid replay taps while transitioning into the chant stage, with failsafe timer!
      const { onSpeechEnd } = beginAdvance(
        () => {
          setSpotlightItem(null);
          setPhase('concert');
          playConcert();
        },
        { delayAfterSpeechMs: 350, failsafeMs: 7000 }
      );
      audioEngine.speak(item.phrase, {
        onEnd: () => {
          setPipiMood('cheering');
          audioEngine.playSceneToComicStinger();
          audioEngine.speak("Hooray! Let's sing!", {
            onEnd: onSpeechEnd,
          });
        },
      });
    } else if (upcoming && phase === 'peekaboo') {
      audioEngine.speak(item.phrase, {
        onEnd: () => {
          setPipiMood('talking');
          setTimeout(() => {
            if (advancingRef.current) return;
            audioEngine.speak(`Now find ${upcoming.word}!`, {
              onEnd: () => {
                setPipiMood('happy');
                scheduleHandHint();
              },
            });
          }, 350);
        },
      });
    } else {
      audioEngine.speak(item.phrase, {
        onEnd: () => setPipiMood('happy'),
      });
    }
  };

  const handleSpotlightTap = () => {
    if (!spotlightItem || advancingRef.current) return;
    audioEngine.unlock();
    if (spotlightItem.sfx === 'crunch') audioEngine.playCrunch();
    else audioEngine.playMagicSparkle();
    spawnBurst(50, 44);
    setSpotlightBounce(true);
    setTimeout(() => setSpotlightBounce(false), 400);
    audioEngine.speak(spotlightItem.word);
  };

  const replayPeekabooPrompt = () => {
    if (advancingRef.current) return;
    audioEngine.speak(nextTarget ? `Now find ${nextTarget.word}!` : unit.storyIntro);
  };

  const playConcert = () => {
    chantCancelRef.current = false;
    beatTimersRef.current.forEach((t) => clearTimeout(t));
    beatTimersRef.current = [];
    setChantDone(false);
    setPipiMood('cheering');
    // Pause BGM completely during the chant so rhythm and pronunciation are crystal clear
    audioEngine.suspendBgm(true);

    const speakLine = (idx: number) => {
      if (chantCancelRef.current) return;
      beatTimersRef.current.forEach((t) => clearTimeout(t));
      beatTimersRef.current = [];

      if (idx >= unit.chant.length) {
        setChantLineIdx(-1);
        setStressBeat(-1);
        setChantDone(true);
        audioEngine.suspendBgm(false);
        audioEngine.playFanfare();
        spawnBurst(50, 45);
        return;
      }
      setChantLineIdx(idx);

      // Schedule 3 stressed-beat visual jumps + soft drum accents synced with each chant line!
      const beatOffsets = [0, 560, 1120];
      beatOffsets.forEach((ms, bIdx) => {
        const tid = window.setTimeout(() => {
          if (chantCancelRef.current) return;
          setStressBeat(bIdx);
          audioEngine.playDrumBeat(bIdx === 0 || bIdx === 2);
        }, ms);
        beatTimersRef.current.push(tid);
      });

      spawnBurst(25 + idx * 17, 42);
      audioEngine.speak(unit.chant[idx], {
        rate: 0.9,
        pitch: 1.18,
        speaker: 'bluebird',
        onEnd: () => {
          if (!chantCancelRef.current) {
            setStressBeat(-1);
            setTimeout(() => speakLine(idx + 1), 260);
          }
        },
      });
    };
    speakLine(0);
  };

  // ==================== PHASE 2: ZERO-TEXT STAGE CONCERT ====================
  if (phase === 'concert') {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 py-4">
        <SceneBackdrop zone={unit.zone} />
        <ParticleBurst bursts={bursts} />

        {/* Musical Note Banner (Zero Text!) */}
        <div className="relative z-10 flex items-center gap-3 pt-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`flex h-12 w-12 items-center justify-center rounded-full border-4 border-white text-2xl shadow transition-all ${
                chantLineIdx === i
                  ? 'scale-125 bg-[#FFD54F]'
                  : chantLineIdx > i || chantDone
                  ? 'bg-[#81C784]'
                  : 'bg-white/75'
              }`}
            >
              🎵
            </div>
          ))}
        </div>

        {/* Center Concert Stage: Stress-Synced Jumping Bluebird + Pipi + 4 Dancing Pedestal Characters */}
        <div className="relative z-10 flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-5">
          {/* Stressed Rhythm Beat Indicators (Strong - Weak - Strong) */}
          <div className="flex items-center gap-3">
            {[0, 1, 2].map((b) => (
              <span
                key={b}
                className={`rounded-full border-2 border-white transition-all duration-150 ${
                  b === 1 ? 'h-4 w-4' : 'h-6 w-6'
                } ${
                  stressBeat === b
                    ? 'scale-135 bg-[#FFD54F] shadow-lg'
                    : 'bg-white/60'
                }`}
              />
            ))}
          </div>

          <div
            className={`flex items-end gap-6 transition-transform duration-150 ${
              stressBeat === 0 || stressBeat === 2 ? '-translate-y-5 scale-106' : ''
            }`}
          >
            <SingingBluebird singing={chantLineIdx >= 0} size={135} onClick={() => playConcert()} />
            <PipiMascot
              mood={chantLineIdx >= 0 ? 'cheering' : 'happy'}
              size={150}
              onClick={() => playConcert()}
            />
          </div>

          <div className="flex items-end justify-center gap-6">
            {unit.words.map((w, idx) => {
              const dancing = chantLineIdx === idx;
              const stressJump = dancing && (stressBeat === 0 || stressBeat === 2);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playDrumBeat(true);
                    spawnBurst(25 + idx * 17, 55);
                    audioEngine.speak(w.word);
                  }}
                  className={`jelly-btn flex flex-col items-center transition-all duration-150 ${
                    stressJump ? '-translate-y-10 scale-125' : dancing ? '-translate-y-4 scale-110' : ''
                  }`}
                >
                  <div
                    className={`flex h-28 w-28 items-center justify-center rounded-full border-6 border-white shadow-xl ${
                      dancing ? 'bg-[#FFF9C4] ring-6 ring-[#FFD54F]' : 'bg-white/95'
                    }`}
                  >
                    <VocabVisual item={w} className="text-6xl" />
                  </div>
                  <div
                    className="mt-2 h-4 w-20 rounded-full opacity-40"
                    style={{ backgroundColor: w.color }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Zero-Text Action Controls: Replay + Interactive Jam Drum + Big Green Next Arrow */}
        <div className="relative z-10 flex items-center gap-6 pb-5">
          <button
            type="button"
            onClick={() => playConcert()}
            className="jelly-btn flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-white text-[#FF8A65] shadow-xl"
            aria-label="Sing Again"
          >
            <RotateCcw className="h-9 w-9" />
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playDrumBeat(true);
              audioEngine.playMagicSparkle();
              spawnBurst(50, 72);
            }}
            className="jelly-btn flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-4xl shadow-xl"
            aria-label="Play Drum"
          >
            🥁
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSuccess();
              onComplete();
            }}
            className={`jelly-btn flex h-20 w-28 items-center justify-center rounded-full border-6 border-white text-white shadow-2xl ${
              chantDone ? 'bg-[#66BB6A] animate-breathe' : 'bg-[#FF8A65]'
            }`}
            aria-label="Next Game"
          >
            <ArrowRight className="h-11 w-11 stroke-[3]" />
          </button>
        </div>
      </div>
    );
  }

  // ==================== PHASE 1: REAL-SCENE PEEK-A-BOO ====================
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden px-6 py-4">
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Illustrated Discovery Progress (Highlights current guided step!) */}
      <div className="relative z-20 flex items-center justify-center gap-3 pt-1">
        {unit.words.map((w) => {
          const found = revealedIds.includes(w.id);
          const isNext = nextTarget?.id === w.id;
          return (
            <div
              key={w.id}
              className={`flex h-13 w-13 items-center justify-center rounded-full border-4 transition-all ${
                found
                  ? 'scale-105 border-white bg-[#81C784] text-2xl shadow-lg'
                  : isNext
                  ? 'scale-120 border-[#FFD54F] bg-white text-2xl shadow-xl ring-4 ring-[#FFD54F]/50'
                  : 'border-white/80 bg-white/55 text-lg opacity-65'
              }`}
            >
              {found ? w.emoji : isNext ? '🔍' : '✨'}
            </div>
          );
        })}
      </div>

      {/* Pipi Guide in Bottom-Left Meadow (holding picnic basket + current step prompt!) */}
      <div className="absolute bottom-6 left-6 z-20 flex flex-col items-center">
        <PipiMascot
          mood={pipiMood}
          size={135}
          holdingEmoji="🧺"
          speechText={nextTarget ? `Find "${nextTarget.word}"!` : undefined}
          onClick={replayPeekabooPrompt}
        />
        <button
          type="button"
          onClick={replayPeekabooPrompt}
          className="jelly-btn -mt-2 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-lg"
          aria-label="Listen"
        >
          <Volume2 className="h-6 w-6" />
        </button>
      </div>

      {/* Huge Center Spotlight when an item is discovered (Tap again to interact!) */}
      {spotlightItem && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center">
          <button
            type="button"
            onClick={handleSpotlightTap}
            className={`pointer-events-auto jelly-btn flex flex-col items-center rounded-[3rem] border-8 border-white bg-white/95 px-10 py-5 shadow-2xl animate-pop-in ${
              spotlightBounce ? 'scale-115' : ''
            }`}
          >
            <VocabVisual item={spotlightItem} className="text-[5.5rem]" />
            <span
              className="mt-2 rounded-full px-5 py-1 text-2xl font-black tracking-wide"
              style={{ color: spotlightItem.color, backgroundColor: `${spotlightItem.color}20` }}
            >
              {spotlightItem.word}
            </span>
          </button>
        </div>
      )}

      {/* 4 Organic Living Hiding Spots across the Scene */}
      <div className="relative z-10 flex-1">
        {unit.words.map((item, idx) => {
          const spot = HIDING_SPOTS[idx % HIDING_SPOTS.length];
          const isRevealed = revealedIds.includes(item.id);
          const isGuidedNext = nextTarget?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleRevealSpot(item, idx)}
              style={{ left: spot.left, top: spot.top }}
              className="jelly-btn absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
            >
              <div
                className={`relative flex h-32 w-36 flex-col items-center justify-center rounded-[2.5rem] border-6 border-white shadow-xl transition-all ${
                  isRevealed
                    ? 'bg-white/95 scale-100'
                    : isGuidedNext
                    ? 'animate-wiggle-hint scale-110'
                    : 'opacity-85'
                }`}
                style={{ backgroundColor: isRevealed ? '#FFFFFF' : spot.bg }}
              >
                {isRevealed ? (
                  <span className="animate-pop-in">
                    <VocabVisual item={item} className="text-6xl" />
                  </span>
                ) : (
                  <>
                    {/* Peeking corner clue of the hidden object behind the bush/basket! */}
                    <span className="pointer-events-none absolute -top-4 left-3 rotate-[-18deg] opacity-90">
                      <VocabVisual item={item} className="text-4xl" />
                    </span>
                    <span className="relative z-10 text-6xl drop-shadow">{spot.emoji}</span>
                    {isGuidedNext && (
                      <span className="absolute -top-2 -right-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-lg shadow">
                        ✨
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Guided bouncing finger hint on the current target after 5.5s idle */}
              {isGuidedNext && showHandHint && (
                <span className="pointer-events-none absolute -right-4 -bottom-5 z-30 text-5xl animate-bounce">
                  👆
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
