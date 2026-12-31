import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Volume2 } from 'lucide-react';
import {
  CurriculumUnit,
  VocabItem,
  PlayModeType,
  getUnitReviewRound,
} from '../../data/curriculum';
import { audioEngine, CharacterSpeaker } from '../../engine/audioEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { HungryBear, BearState } from '../HungryBear';
import { GoofyRobot, RobotMood } from '../GoofyRobot';
import { SingingBluebird } from '../SingingBluebird';
import { VocabVisual } from '../VocabVisual';
import { StoryStageCanvas } from '../StoryStageCanvas';
import { getUnitStoryMission } from '../../data/storyMissions';
import { LearningEvent, LearningEventKind } from '../../store/useAppStore';
import { useSafeAdvance } from '../../hooks/useSafeAdvance';

interface PlayGameProps {
  unit: CurriculumUnit;
  wordMastery?: Record<string, number>;
  learningEvents?: LearningEvent[];
  onLogEvent: (word: string, kind: LearningEventKind) => void;
  onComplete: () => void;
}

interface PlayRoundSpec {
  target: VocabItem;
  options: VocabItem[];
  prompt: string;
  praise: string;
  mode: PlayModeType;
  isReview?: boolean;
  isTransfer?: boolean; // Scene/character/visual transfer verification (Stages 2-4)!
}

// Alternate visual icons for Scene Transfer rounds (verifies child understands the spoken English, not a single sticker!)
const TRANSFER_ALT_EMOJI: Record<string, string> = {
  apple: '🍏',
  hat: '🎩',
  car: '🚙',
  dog: '🐕',
  fish: '🐟',
  flower: '🌻',
  tree: '🌳',
  cake: '🧁',
  book: '📚',
  shoe: '👞',
  shoes: '🥾🥾',
  train: '🚆',
  boat: '🚤',
  plane: '🛩️',
  bird: '🐦',
};

const BUBBLE_POSITIONS = [
  { left: '42%', top: '34%', delay: '0s' },
  { left: '72%', top: '28%', delay: '-1.3s' },
  { left: '54%', top: '66%', delay: '-2.6s' },
  { left: '82%', top: '62%', delay: '-0.8s' },
];

function shuffleItems(items: VocabItem[]): VocabItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getSemanticPraise(mode: PlayModeType, word: string): string {
  switch (mode) {
    case 'feed':
      return `Mmmm! Yummy ${word}! Thank you!`;
    case 'dress':
      return `Yay! You put on the ${word}!`;
    case 'care':
      return `Thank you! Teddy feels all better!`;
    case 'give':
      return `Thank you! What a nice ${word}!`;
    case 'sort':
      return `Great! You put the ${word} in!`;
    default:
      return `Yay! ${word}! Good job!`;
  }
}

export const PlayGame: React.FC<PlayGameProps> = ({
  unit,
  wordMastery,
  learningEvents,
  onLogEvent,
  onComplete,
}) => {
  // Build core unit rounds + adaptive spaced-repetition review round + Scene Transfer round (for Stages 2-4!)
  const rounds = useMemo<PlayRoundSpec[]>(() => {
    const core: PlayRoundSpec[] = unit.words.map((target) => ({
      target,
      options: shuffleItems(unit.words),
      prompt: unit.playPromptTemplate.replace('{word}', target.word),
      praise: getSemanticPraise(unit.playMode, target.word),
      mode: unit.playMode,
    }));

    const review = getUnitReviewRound(unit, wordMastery, learningEvents);
    if (review) {
      const reviewMode: PlayModeType = review.isColorCombo
        ? unit.playMode
        : unit.id === 'u19-market'
        ? 'sort'
        : 'bubble';
      core.push({
        target: review.target,
        options: shuffleItems([review.target, ...review.distractors.slice(0, 3)]),
        prompt: review.prompt,
        praise: review.praise,
        mode: reviewMode,
        isReview: true,
      });
    }

    // Scene Transfer Verification (Stages 2-4): different host character + new visual style & alt icons!
    if (unit.stage >= 2) {
      const transferBase = unit.words[unit.unitNumber % unit.words.length];
      const withAlt = (w: VocabItem): VocabItem =>
        TRANSFER_ALT_EMOJI[w.id] ? { ...w, emoji: TRANSFER_ALT_EMOJI[w.id] } : w;
      const transferTarget = withAlt(transferBase);
      core.push({
        target: transferTarget,
        options: shuffleItems(unit.words.map(withAlt)),
        prompt: `Find the ${transferTarget.word}!`,
        praise: `Yay! ${transferTarget.word}! Good job!`,
        mode: 'bubble',
        isTransfer: true,
      });
    }

    return core;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [robotMood, setRobotMood] = useState<RobotMood>('asking');
  const [showSillyRobot, setShowSillyRobot] = useState(false);
  const [idleLevel, setIdleLevel] = useState<0 | 1 | 2 | 3>(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [bouncedId, setBouncedId] = useState<string | null>(null);
  const [celebratingItem, setCelebratingItem] = useState<VocabItem | null>(null);
  const [solvedItems, setSolvedItems] = useState<VocabItem[]>([]);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  const [dragState, setDragState] = useState<{
    item: VocabItem;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
    nearTarget: boolean;
  } | null>(null);

  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const idleTimersRef = useRef<number[]>([]);
  const { advancingRef, beginAdvance, reset: resetAdvance } = useSafeAdvance();
  const mission = useMemo(() => getUnitStoryMission(unit), [unit]);
  const activeRound = rounds[roundIdx];
  const target = activeRound?.target;
  const options = activeRound?.options || [];
  const activeMode = activeRound?.mode || unit.playMode;
  const roundSpeaker: CharacterSpeaker = activeRound?.isTransfer
    ? 'bluebird'
    : activeMode === 'feed'
    ? 'bear'
    : activeMode === 'sort'
    ? 'robot'
    : 'pipi';
  // Every single unit's core rounds use its dedicated StoryStageCanvas (zero generic bubble monotony!).
  // Only Transfer Rounds & cross-unit Review Rounds use the distinct Singing Bluebird floating stage.
  const useStoryStage =
    !activeRound?.isTransfer &&
    (!activeRound?.isReview || activeRound.mode !== 'bubble');

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  const clearIdleTimers = () => {
    idleTimersRef.current.forEach((t) => clearTimeout(t));
    idleTimersRef.current = [];
  };

  const startIdleHints = (prompt: string, speaker: CharacterSpeaker) => {
    clearIdleTimers();
    setIdleLevel(0);
    idleTimersRef.current.push(
      window.setTimeout(() => {
        if (advancingRef.current) return;
        setIdleLevel(1);
        audioEngine.speak(prompt, { speaker });
      }, 5500)
    );
    idleTimersRef.current.push(window.setTimeout(() => setIdleLevel(2), 10500));
    idleTimersRef.current.push(window.setTimeout(() => setIdleLevel(3), 15500));
  };

  const replayRoundPrompt = () => {
    if (!activeRound || celebratingItem || advancingRef.current) return;
    audioEngine.speak(activeRound.prompt, { speaker: roundSpeaker });
  };

  useEffect(() => {
    if (!activeRound) return;
    resetAdvance();
    setCelebratingItem(null);
    setDragState(null);
    setWrongAttempts(0);
    setShowSillyRobot(false);
    setRobotMood('asking');
    setPipiMood('talking');
    if (activeRound.mode === 'feed' && roundIdx === 0) {
      audioEngine.playBearTummyRumble();
    }
    audioEngine.speak(activeRound.prompt, {
      speaker: roundSpeaker,
      onEnd: () => setPipiMood('happy'),
    });
    startIdleHints(activeRound.prompt, roundSpeaker);

    return () => {
      resetAdvance();
      clearIdleTimers();
      audioEngine.stopSpeech();
    };
  }, [roundIdx, activeRound]);

  const handleChoose = (item: VocabItem, burstX = 50, burstY = 50) => {
    if (!activeRound || !target || celebratingItem) return;
    audioEngine.unlock();

    if (item.id === target.id) {
      clearIdleTimers();
      const independent = idleLevel < 2 && wrongAttempts === 0;
      setIdleLevel(0);
      setCelebratingItem(item);
      setPipiMood('cheering');
      if (!activeRound.isTransfer && !activeRound.isReview) {
        setSolvedItems((prev) => (prev.some((w) => w.id === item.id) ? prev : [...prev, item]));
      }
      onLogEvent(item.word, independent ? 'identified_independent' : 'identified_with_hint');
      // Log direct competency evidence for TPR Directives and Cross-Scene Transfer!
      if (activeMode !== 'bubble' || activeRound.isReview) {
        onLogEvent(item.word, 'directive_completed');
      }
      if (activeRound.isTransfer) {
        onLogEvent(item.word, 'transfer_passed');
      }
      spawnBurst(burstX, burstY);

      // Action-specific short SFX matched to each Story Mission Stage!
      if (mission.stageKind === 'paint') audioEngine.playPaintSplash();
      else if (mission.stageKind === 'clean') audioEngine.playWaterSplash();
      else if (mission.stageKind === 'candles') audioEngine.playCandleLight();
      else if (
        mission.stageKind === 'habitat' ||
        mission.stageKind === 'album' ||
        mission.stageKind === 'weather' ||
        mission.stageKind === 'dress'
      ) {
        audioEngine.playScenePlace();
      } else if (activeMode === 'feed') audioEngine.playCrunch();
      else if (activeMode === 'care' || activeMode === 'give') audioEngine.playMagicSparkle();
      else audioEngine.playPop();
      audioEngine.playSuccess();

      const { onSpeechEnd } = beginAdvance(
        () => {
          if (roundIdx + 1 >= rounds.length) {
            audioEngine.playFanfare();
            onComplete();
          } else {
            setRoundIdx((r) => r + 1);
          }
        },
        { delayAfterSpeechMs: 420, failsafeMs: 6500 }
      );

      audioEngine.speak(activeRound.praise, {
        speaker: roundSpeaker,
        onEnd: onSpeechEnd,
      });
    } else {
      // Gentle zero-punishment feedback using Goofy Robot voice + active speaker replay!
      audioEngine.playRobotBoop();
      setWrongAttempts((w) => w + 1);
      setBouncedId(item.id);
      setPipiMood('curious');
      setRobotMood('silly');
      setShowSillyRobot(true);
      setTimeout(() => setBouncedId(null), 500);
      setTimeout(() => {
        setShowSillyRobot(false);
        setRobotMood('asking');
      }, 2400);
      audioEngine.speak('Oops! Try again!', {
        speaker: 'robot',
        onEnd: () => {
          if (advancingRef.current) return;
          audioEngine.speakSequence([item.word, activeRound.prompt], {
            speaker: roundSpeaker,
            gapMs: 220,
            onEnd: () => setPipiMood('happy'),
          });
        },
      });
      startIdleHints(activeRound.prompt, roundSpeaker);
    }
  };

  const checkNearDropZone = (clientX: number, clientY: number): boolean => {
    if (!dropZoneRef.current) return false;
    const rect = dropZoneRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.hypot(clientX - cx, clientY - cy) < 175;
  };

  const handlePointerDownItem = (e: React.PointerEvent, item: VocabItem) => {
    if (celebratingItem) return;
    audioEngine.unlock();
    audioEngine.playClick();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragState({
      item,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      nearTarget: false,
    });
  };

  const handlePointerMoveItem = (e: React.PointerEvent) => {
    if (!dragState) return;
    const distMoved = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    setDragState((prev) =>
      prev
        ? {
            ...prev,
            x: e.clientX,
            y: e.clientY,
            moved: prev.moved || distMoved > 14,
            nearTarget: checkNearDropZone(e.clientX, e.clientY),
          }
        : null
    );
  };

  const handlePointerUpItem = () => {
    if (!dragState) return;
    const { item, moved, nearTarget } = dragState;
    setDragState(null);
    if (!moved || nearTarget) {
      handleChoose(item, 28, 52);
    } else {
      audioEngine.playGentleBoing();
    }
  };

  const bearState: BearState = celebratingItem
    ? 'happy'
    : dragState?.nearTarget
    ? 'eager'
    : 'idle';

  const handleDirectBodyPartTap = (wordId: string) => {
    const match = options.find((o) => o.id === wordId);
    if (match) handleChoose(match, 32, 50);
  };

  if (!activeRound || !target) return null;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Golden Star Progress Bar */}
      <div className="relative z-20 flex items-center justify-center gap-3 pt-1">
        {rounds.map((r, i) => (
          <div
            key={`${r.target.id}-${i}`}
            className={`flex h-11 w-11 items-center justify-center rounded-full border-4 text-xl transition-all ${
              i < roundIdx
                ? 'border-white bg-[#FFD54F] shadow-lg'
                : i === roundIdx
                ? 'scale-120 border-[#FF8A65] bg-white shadow-lg'
                : 'border-white/75 bg-white/45 opacity-65'
            }`}
          >
            {i < roundIdx ? '⭐' : i === roundIdx ? (r.isTransfer ? '🌍' : r.isReview ? '🔁' : '🎯') : ''}
          </div>
        ))}
      </div>

      {/* Goofy Robot funny cameo overlay when child picks wrong item */}
      {showSillyRobot && mission.stageKind !== 'sort' && (
        <div className="pointer-events-none absolute right-6 bottom-6 z-30 animate-pop-in">
          <GoofyRobot mood="silly" size={118} />
        </div>
      )}

      {/* ==================== STORY MISSION STAGE (ALL 24 UNITS — UNIFIED TAP OR DRAG!) ==================== */}
      {useStoryStage ? (
        <div className="relative z-10 flex w-full max-w-5xl flex-1 items-center justify-around gap-6 self-center">
          <div ref={dropZoneRef} className="relative flex flex-col items-center">
            <StoryStageCanvas
              unit={unit}
              mission={mission}
              target={target}
              solvedItems={solvedItems}
              celebratingItem={celebratingItem}
              nearDrop={Boolean(dragState?.nearTarget)}
              idleLevel={idleLevel}
              pipiMood={pipiMood}
              bearState={bearState}
              robotMood={robotMood}
              onReplayPrompt={replayRoundPrompt}
              onDirectBodyPartTap={handleDirectBodyPartTap}
            />
            <button
              type="button"
              onClick={replayRoundPrompt}
              disabled={Boolean(celebratingItem)}
              className="jelly-btn mt-3 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-xl disabled:opacity-50"
              aria-label="Replay voice"
            >
              <Volume2 className="h-7 w-7" />
            </button>
          </div>

          <div className="relative rounded-[3rem] border-8 border-white bg-[#FFF3E0]/92 p-7 shadow-2xl">
            <div className="grid grid-cols-2 gap-6">
              {options.map((item) => {
                const isTarget = item.id === target.id;
                const isBeingDragged = dragState?.item.id === item.id && dragState.moved;
                const showGlowHint = isTarget && idleLevel >= 2;
                const showHandGuide = isTarget && idleLevel >= 3;
                const isBounced = bouncedId === item.id;
                const isSolved = celebratingItem?.id === item.id;

                return (
                  <div key={item.id} className="relative">
                    <div
                      onPointerDown={(e) => handlePointerDownItem(e, item)}
                      onPointerMove={handlePointerMoveItem}
                      onPointerUp={handlePointerUpItem}
                      style={{ touchAction: 'none' }}
                      className={`jelly-btn flex h-36 w-36 cursor-grab items-center justify-center rounded-full border-6 border-white bg-white shadow-lg transition-all active:cursor-grabbing ${
                        showGlowHint ? 'animate-wiggle-hint' : ''
                      } ${isBounced ? 'translate-x-2 opacity-70' : ''} ${
                        isSolved ? 'scale-115 bg-[#E8F5E9] ring-6 ring-[#66BB6A]' : ''
                      } ${isBeingDragged ? 'opacity-25 scale-90' : ''}`}
                    >
                      <span className="pointer-events-none drop-shadow">
                        <VocabVisual item={item} className="text-6xl" />
                      </span>
                    </div>

                    {showHandGuide && (
                      <div
                        className="pointer-events-none absolute -right-2 -bottom-2 z-20 text-5xl animate-hand-guide"
                        style={{ '--dx': '-240px', '--dy': '-20px' } as React.CSSProperties}
                      >
                        👆
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {dragState?.moved && (
            <div
              className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl transition-transform"
              style={{
                left: dragState.x,
                top: dragState.y,
                transform: `translate(-50%, -50%) scale(${dragState.nearTarget ? 1.35 : 1.18})`,
              }}
            >
              <VocabVisual item={dragState.item} className="text-7xl" />
            </div>
          )}
        </div>
      ) : (
        /* ==================== BUBBLE MODE (AND SCENE TRANSFER MODE) ==================== */
        <div className="relative z-10 flex-1">
          <div className="absolute bottom-4 left-6 z-20 flex flex-col items-center">
            {activeRound.isTransfer ? (
              <SingingBluebird
                singing={pipiMood === 'talking' || pipiMood === 'cheering'}
                size={138}
                onClick={replayRoundPrompt}
              />
            ) : (
              <PipiMascot
                mood={pipiMood}
                size={145}
                onClick={replayRoundPrompt}
              />
            )}
            <button
              type="button"
              onClick={replayRoundPrompt}
              disabled={Boolean(celebratingItem)}
              className="jelly-btn -mt-2 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-xl disabled:opacity-50"
              aria-label="Replay voice"
            >
              <Volume2 className="h-7 w-7" />
            </button>
          </div>

          {options.map((item, idx) => {
            const pos = BUBBLE_POSITIONS[idx % BUBBLE_POSITIONS.length];
            const isTarget = item.id === target.id;
            const showGlowHint = isTarget && idleLevel >= 2;
            const showHandGuide = isTarget && idleLevel >= 3;
            const isBounced = bouncedId === item.id;
            const isSolved = celebratingItem?.id === item.id;

            return (
              <div
                key={item.id}
                style={{ left: pos.left, top: pos.top, animationDelay: pos.delay }}
                className="absolute -translate-x-1/2 -translate-y-1/2 animate-bubble"
              >
                <button
                  type="button"
                  onClick={() => handleChoose(item, parseInt(pos.left, 10), parseInt(pos.top, 10))}
                  className={`jelly-btn relative flex h-40 w-40 items-center justify-center border-6 shadow-2xl transition-all ${
                    activeRound.isTransfer
                      ? 'rounded-[2rem] border-[#CE93D8] bg-[#FFFDF7]/95'
                      : 'rounded-full border-white/90 bg-gradient-to-br from-white/90 via-[#E1F5FE]/75 to-[#FCE4EC]/75 backdrop-blur-xs'
                  } ${showGlowHint ? 'animate-wiggle-hint' : ''} ${
                    isBounced ? 'scale-90 opacity-75' : ''
                  } ${isSolved ? 'scale-125 opacity-0 duration-300' : ''}`}
                >
                  {!activeRound.isTransfer && (
                    <div className="pointer-events-none absolute top-4 left-6 h-7 w-11 -rotate-25 rounded-full bg-white/85" />
                  )}
                  <VocabVisual item={item} className="text-6xl drop-shadow" />
                </button>

                {showHandGuide && (
                  <div className="pointer-events-none absolute -right-4 -bottom-4 z-20 text-5xl animate-bounce">
                    👆
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
