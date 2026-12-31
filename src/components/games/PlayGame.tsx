import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Volume2 } from 'lucide-react';
import { CurriculumUnit, VocabItem, getSpiralReviewWords } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { HungryBear, BearState } from '../HungryBear';
import { GoofyRobot, RobotMood } from '../GoofyRobot';

interface PlayGameProps {
  unit: CurriculumUnit;
  onWordExposure: (word: string) => void;
  onComplete: () => void;
}

const BUBBLE_POSITIONS = [
  { left: '42%', top: '34%', delay: '0s' },
  { left: '72%', top: '28%', delay: '-1.3s' },
  { left: '54%', top: '66%', delay: '-2.6s' },
  { left: '82%', top: '62%', delay: '-0.8s' },
];

export const PlayGame: React.FC<PlayGameProps> = ({
  unit,
  onWordExposure,
  onComplete,
}) => {
  const rounds = useMemo(() => {
    const review = getSpiralReviewWords(unit.unitNumber, 1);
    return [...unit.words, ...review];
  }, [unit]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [robotMood, setRobotMood] = useState<RobotMood>('asking');
  const [showSillyRobot, setShowSillyRobot] = useState(false);
  const [idleLevel, setIdleLevel] = useState<0 | 1 | 2 | 3>(0);
  const [bouncedId, setBouncedId] = useState<string | null>(null);
  const [celebratingItem, setCelebratingItem] = useState<VocabItem | null>(null);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  // True iPad & Desktop Pointer-Event Drag State
  const [dragState, setDragState] = useState<{
    item: VocabItem;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
    nearBear: boolean;
  } | null>(null);

  const bearRef = useRef<HTMLDivElement | null>(null);
  const idleTimersRef = useRef<number[]>([]);
  const target = rounds[roundIdx];

  const options = useMemo(() => {
    const pool = [...unit.words, ...getSpiralReviewWords(unit.unitNumber, 2)];
    const unique: VocabItem[] = [target];
    for (const item of pool) {
      if (unique.length >= 4) break;
      if (!unique.some((u) => u.id === item.id)) unique.push(item);
    }
    return unique.sort(
      (a, b) => ((a.word.charCodeAt(0) + roundIdx * 7) % 11) - ((b.word.charCodeAt(0) + roundIdx * 7) % 11)
    );
  }, [target, unit, roundIdx]);

  const COLOR_COMBO: Record<string, string> = {
    apple: 'red apple',
    banana: 'yellow banana',
    orange: 'juicy orange',
    strawberry: 'red strawberry',
  };

  // Escalate difficulty on later rounds with color+item combinations when available
  const getPrompt = (item: VocabItem) => {
    const label = roundIdx >= 3 && COLOR_COMBO[item.word] ? COLOR_COMBO[item.word] : item.word;
    return unit.playPromptTemplate.replace('{word}', label);
  };

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  const clearIdleTimers = () => {
    idleTimersRef.current.forEach((t) => clearTimeout(t));
    idleTimersRef.current = [];
  };

  const startIdleHints = (item: VocabItem) => {
    clearIdleTimers();
    setIdleLevel(0);
    idleTimersRef.current.push(
      window.setTimeout(() => {
        setIdleLevel(1);
        audioEngine.speak(getPrompt(item));
      }, 5000)
    );
    idleTimersRef.current.push(window.setTimeout(() => setIdleLevel(2), 10000));
    idleTimersRef.current.push(window.setTimeout(() => setIdleLevel(3), 15000));
  };

  useEffect(() => {
    if (!target) return;
    setCelebratingItem(null);
    setDragState(null);
    setShowSillyRobot(false);
    setRobotMood('asking');
    setPipiMood('talking');
    if (unit.playMode === 'feed' && roundIdx === 0) {
      audioEngine.playBearTummyRumble();
    }
    audioEngine.speak(getPrompt(target), {
      onEnd: () => setPipiMood('happy'),
    });
    startIdleHints(target);

    return () => {
      clearIdleTimers();
      audioEngine.stopSpeech();
    };
  }, [roundIdx, target]);

  const handleChoose = (item: VocabItem, burstX = 50, burstY = 50) => {
    if (celebratingItem) return;
    audioEngine.unlock();

    if (item.id === target.id) {
      clearIdleTimers();
      setIdleLevel(0);
      setCelebratingItem(item);
      setPipiMood('cheering');
      onWordExposure(item.word);
      spawnBurst(burstX, burstY);

      if (unit.playMode === 'feed') audioEngine.playCrunch();
      else audioEngine.playPop();
      audioEngine.playSuccess();

      const praise =
        unit.playMode === 'feed'
          ? `Mmmm! Yummy ${item.word}! Thank you!`
          : `Yay! ${item.word}! Good job!`;

      audioEngine.speak(praise, {
        onEnd: () => {
          setTimeout(() => {
            if (roundIdx + 1 >= rounds.length) {
              audioEngine.playFanfare();
              onComplete();
            } else {
              setRoundIdx((r) => r + 1);
            }
          }, 420);
        },
      });
    } else {
      // Goofy Robot pops up with silly dizzy eyes + boop sound for hilarious zero-punishment feedback!
      audioEngine.playRobotBoop();
      setBouncedId(item.id);
      setPipiMood('curious');
      setRobotMood('silly');
      setShowSillyRobot(true);
      setTimeout(() => setBouncedId(null), 500);
      setTimeout(() => {
        setShowSillyRobot(false);
        setRobotMood('asking');
      }, 2400);
      audioEngine.speak(`Oops! That is ${item.word}. Where is ${target.word}?`, {
        onEnd: () => setPipiMood('happy'),
      });
      startIdleHints(target);
    }
  };

  const checkNearBear = (clientX: number, clientY: number): boolean => {
    if (!bearRef.current) return false;
    const rect = bearRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.hypot(clientX - cx, clientY - cy);
    return dist < 175;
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
      nearBear: false,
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
            nearBear: checkNearBear(e.clientX, e.clientY),
          }
        : null
    );
  };

  const handlePointerUpItem = (e: React.PointerEvent) => {
    if (!dragState) return;
    const { item, moved, nearBear } = dragState;
    setDragState(null);
    // Feed if dragged to Bear OR simply tapped (friendly for younger 4yo motor skills!)
    if (!moved || nearBear) {
      handleChoose(item, 28, 52);
    } else {
      audioEngine.playGentleBoing();
    }
  };

  const bearState: BearState = celebratingItem
    ? 'happy'
    : dragState?.nearBear
    ? 'eager'
    : 'idle';

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden px-6 py-4">
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Golden Star Progress Bar (Zero Text) */}
      <div className="relative z-20 flex items-center justify-center gap-3 pt-1">
        {rounds.map((r, i) => (
          <div
            key={`${r.id}-${i}`}
            className={`flex h-11 w-11 items-center justify-center rounded-full border-4 text-xl transition-all ${
              i < roundIdx
                ? 'border-white bg-[#FFD54F] shadow-lg'
                : i === roundIdx
                ? 'scale-120 border-[#FF8A65] bg-white shadow-lg'
                : 'border-white/75 bg-white/45 opacity-65'
            }`}
          >
            {i < roundIdx ? '⭐' : i === roundIdx ? '🎯' : ''}
          </div>
        ))}
      </div>

      {/* Goofy Robot funny cameo overlay when child picks wrong item in Feed/Bubble mode */}
      {showSillyRobot && unit.playMode !== 'sort' && (
        <div className="pointer-events-none absolute right-6 bottom-6 z-30 animate-pop-in">
          <GoofyRobot mood="silly" size={118} />
        </div>
      )}

      {/* ==================== FEED OR SORT MODE (TRUE TOUCH DRAG + BEAR / ROBOT BASKET) ==================== */}
      {unit.playMode === 'feed' || unit.playMode === 'sort' ? (
        <div className="relative z-10 flex w-full max-w-5xl flex-1 items-center justify-around gap-6 self-center">
          {/* Left: Living Hungry Bear (Feed) OR Goofy Robot + Sorting Basket (Sort) */}
          <div ref={bearRef} className="relative flex flex-col items-center">
            {unit.playMode === 'feed' ? (
              <HungryBear
                state={bearState}
                thoughtEmoji={target.emoji}
                showThoughtHint={idleLevel >= 2}
                onClick={() => audioEngine.speak(getPrompt(target))}
              />
            ) : (
              <div className="flex flex-col items-center">
                <GoofyRobot
                  mood={celebratingItem ? 'happy' : robotMood}
                  size={135}
                  onClick={() => audioEngine.speak(getPrompt(target))}
                />
                <div
                  className={`-mt-2 flex h-32 w-44 flex-col items-center justify-center rounded-[2.2rem] border-6 border-white bg-[#FFF3E0]/95 shadow-2xl transition-transform ${
                    dragState?.nearBear ? 'scale-115 ring-6 ring-[#FFD54F]' : ''
                  }`}
                >
                  <span className="text-6xl">{unit.id === 'u19-market' ? '🛒' : '📦'}</span>
                  {celebratingItem && (
                    <span className="text-2xl animate-bounce">{celebratingItem.emoji}</span>
                  )}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => audioEngine.speak(getPrompt(target))}
              className="jelly-btn mt-2 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-xl"
              aria-label="Replay voice"
            >
              <Volume2 className="h-7 w-7" />
            </button>
          </div>

          {/* Right: Storybook Picnic Blanket Tray with Finger-Draggable Items */}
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
                      <span className="pointer-events-none text-7xl drop-shadow">{item.emoji}</span>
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

          {/* Floating Dragged Item tracking child's finger in real time! */}
          {dragState?.moved && (
            <div
              className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 text-8xl drop-shadow-2xl transition-transform"
              style={{
                left: dragState.x,
                top: dragState.y,
                transform: `translate(-50%, -50%) scale(${dragState.nearBear ? 1.35 : 1.18})`,
              }}
            >
              {dragState.item.emoji}
            </div>
          )}
        </div>
      ) : (
        /* ==================== BUBBLE MODE (FLOATING IRIDESCENT SKY BUBBLES) ==================== */
        <div className="relative z-10 flex-1">
          {/* Bottom-Left Pipi + Big Replay Speaker */}
          <div className="absolute bottom-4 left-6 z-20 flex flex-col items-center">
            <PipiMascot
              mood={pipiMood}
              size={145}
              onClick={() => audioEngine.speak(getPrompt(target))}
            />
            <button
              type="button"
              onClick={() => audioEngine.speak(getPrompt(target))}
              className="jelly-btn -mt-2 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-[#3E3A35] shadow-xl"
              aria-label="Replay voice"
            >
              <Volume2 className="h-7 w-7" />
            </button>
          </div>

          {/* Floating Soap Bubbles scattered organically across the sky */}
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
                  className={`jelly-btn relative flex h-40 w-40 items-center justify-center rounded-full border-6 border-white/90 bg-gradient-to-br from-white/90 via-[#E1F5FE]/75 to-[#FCE4EC]/75 shadow-2xl backdrop-blur-xs transition-all ${
                    showGlowHint ? 'animate-wiggle-hint' : ''
                  } ${isBounced ? 'scale-90 opacity-75' : ''} ${
                    isSolved ? 'scale-125 opacity-0 duration-300' : ''
                  }`}
                >
                  {/* Soap bubble specular highlight */}
                  <div className="pointer-events-none absolute top-4 left-6 h-7 w-11 -rotate-25 rounded-full bg-white/85" />
                  <span className="text-7xl drop-shadow">{item.emoji}</span>
                </button>

                {showHandGuide && (
                  <div
                    className="pointer-events-none absolute -right-4 -bottom-4 z-20 text-5xl animate-bounce"
                  >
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
