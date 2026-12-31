import React from 'react';
import { CurriculumUnit, VocabItem } from '../data/curriculum';
import { UnitStoryMission } from '../data/storyMissions';
import { PipiMascot, PipiMood } from './PipiMascot';
import { HungryBear, BearState } from './HungryBear';
import { GoofyRobot, RobotMood } from './GoofyRobot';
import { VocabVisual } from './VocabVisual';

interface StoryStageCanvasProps {
  unit: CurriculumUnit;
  mission: UnitStoryMission;
  target: VocabItem;
  solvedItems: VocabItem[];
  celebratingItem: VocabItem | null;
  nearDrop: boolean;
  idleLevel: 0 | 1 | 2 | 3;
  pipiMood: PipiMood;
  bearState: BearState;
  robotMood: RobotMood;
  onReplayPrompt: () => void;
  onDirectBodyPartTap?: (wordId: string) => void;
}

const WEATHER_GEAR: Record<string, { gear: string; skyBg: string; fx: string }> = {
  sunny: { gear: '🕶️', skyBg: 'from-[#81D4FA] to-[#FFF59D]', fx: '☀️ ✨ ☀️' },
  rainy: { gear: '☂️', skyBg: 'from-[#78909C] to-[#B0BEC5]', fx: '💧 🌧️ 💧' },
  windy: { gear: '🪁', skyBg: 'from-[#80DEEA] to-[#E0F7FA]', fx: '💨 🍃 💨' },
  snowy: { gear: '🧣', skyBg: 'from-[#90CAF9] to-[#E3F2FD]', fx: '❄️ ⛄ ❄️' },
};

const FEELING_CLUES: Record<string, { clue: string; mood: PipiMood; fx: string }> = {
  happy: { clue: '🎁 🎂', mood: 'cheering', fx: '✨😊✨' },
  sleepy: { clue: '🌙 🛏️', mood: 'sleepy', fx: '💤🌙💤' },
  surprised: { clue: '📦 🎉', mood: 'curious', fx: '😮✨' },
  silly: { clue: '🎈 🤪', mood: 'waving', fx: '😜🎉' },
};

const HABITAT_STYLES: Record<string, { bg: string; decor: React.ReactNode }> = {
  farm: {
    bg: 'from-[#BEE6FA] via-[#E8F5E9] to-[#AED581]',
    decor: (
      <>
        <div className="pointer-events-none absolute right-0 bottom-14 left-0 h-3 bg-[#A1887F]/70" />
        <div className="pointer-events-none absolute top-3 left-4 text-3xl">🏡</div>
        <div className="pointer-events-none absolute top-3 right-4 text-3xl">☀️</div>
      </>
    ),
  },
  zoo: {
    bg: 'from-[#B3E5FC] via-[#DCEDC8] to-[#81C784]',
    decor: (
      <>
        <div className="pointer-events-none absolute top-2 left-3 text-4xl">🌴</div>
        <div className="pointer-events-none absolute top-2 right-3 text-4xl">🌳</div>
      </>
    ),
  },
  vehicles: {
    bg: 'from-[#B3E5FC] to-[#E1F5FE]',
    decor: (
      <>
        {/* 4 Authentic Zones: Sky -> Rails/Road -> Deep Blue Sea */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-[#B3E5FC] to-[#E1F5FE]" />
        <div className="pointer-events-none absolute inset-x-0 top-[34%] h-[32%] border-y-2 border-dashed border-white/80 bg-[#CFD8DC]/85" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b from-[#4FC3F7] to-[#0288D1]" />
      </>
    ),
  },
  room: {
    bg: 'from-[#FFF8E1] via-[#FAF0E1] to-[#D7CCC8]',
    decor: (
      <>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-[#BCAAA4]/45" />
        <div className="pointer-events-none absolute top-3 left-4 text-3xl">🪟</div>
      </>
    ),
  },
  nature: {
    bg: 'from-[#E1F5FE] via-[#E8F5E9] to-[#A5D6A7]',
    decor: <div className="pointer-events-none absolute top-2 right-4 text-3xl">🌈</div>,
  },
  park: {
    bg: 'from-[#BEE6FA] via-[#F1F8E9] to-[#9CCC65]',
    decor: <div className="pointer-events-none absolute top-2 left-4 text-3xl">☀️</div>,
  },
  ocean: {
    bg: 'from-[#4FC3F7] via-[#039BE5] to-[#01579B]',
    decor: (
      <>
        <div className="pointer-events-none absolute bottom-1 left-4 text-3xl">🪸</div>
        <div className="pointer-events-none absolute bottom-1 right-4 text-3xl">🌿</div>
      </>
    ),
  },
  space: {
    bg: 'from-[#1A237E] via-[#4527A0] to-[#7E57C2]',
    decor: (
      <>
        <div className="pointer-events-none absolute top-3 left-5 text-xl">✨</div>
        <div className="pointer-events-none absolute bottom-4 right-6 text-xl">⭐</div>
      </>
    ),
  },
  carnival: {
    bg: 'from-[#311B92] via-[#7B1FA2] to-[#FF8A65]',
    decor: <div className="pointer-events-none absolute bottom-1 inset-x-0 text-center text-3xl">🎪</div>,
  },
};

export const StoryStageCanvas: React.FC<StoryStageCanvasProps> = ({
  unit,
  mission,
  target,
  solvedItems,
  celebratingItem,
  nearDrop,
  idleLevel,
  pipiMood,
  bearState,
  robotMood,
  onReplayPrompt,
  onDirectBodyPartTap,
}) => {
  const solvedIds = new Set(solvedItems.map((s) => s.id));
  const dropHighlight = nearDrop ? 'scale-105 ring-6 ring-[#FFD54F]' : '';

  // 1. FEED (Fruits & Breakfast)
  if (mission.stageKind === 'feed') {
    return (
      <div className="flex flex-col items-center">
        <HungryBear
          state={bearState}
          thoughtEmoji={target.emoji}
          showThoughtHint={idleLevel >= 2}
          onClick={onReplayPrompt}
        />
        {solvedItems.length > 0 && (
          <div className="-mt-2 flex items-center gap-1.5 rounded-full border-2 border-white bg-white/90 px-3 py-1 shadow">
            {solvedItems.map((s, i) => (
              <span key={`${s.id}-${i}`} className="text-xl">
                {s.emoji}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 2. PAINT BALLOONS (U2 Colors — 4 white balloons visibly get painted & float up!)
  if (mission.stageKind === 'paint') {
    return (
      <div
        className={`relative flex h-68 w-[24rem] flex-col justify-between overflow-hidden rounded-[2.8rem] border-8 border-white bg-gradient-to-b from-[#D7EFFA] via-[#EEF8FD] to-[#C8E6C9] p-5 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="text-center text-sm font-black text-[#0277BD]">{mission.missionBadge}</div>
        <div className="flex flex-1 items-end justify-around pb-2">
          {unit.words.map((w) => {
            const painted = solvedIds.has(w.id);
            const isJustPainted = celebratingItem?.id === w.id;
            return (
              <div
                key={w.id}
                className={`flex flex-col items-center transition-all duration-500 ${
                  painted ? '-translate-y-8' : 'translate-y-0'
                }`}
              >
                <div
                  className={`flex h-20 w-16 items-center justify-center rounded-full border-4 border-white shadow-lg transition-all ${
                    isJustPainted ? 'scale-120 animate-bounce' : ''
                  }`}
                  style={{
                    backgroundColor: painted ? w.color : '#FFFFFF',
                    opacity: painted ? 1 : 0.85,
                  }}
                >
                  {!painted && <span className="text-lg text-[#B0BEC5]">?</span>}
                  {painted && <span className="text-xl">✨</span>}
                </div>
                <div className="h-10 w-0.5 bg-[#90A4AE]" />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. INTERACTIVE BODY FACE (U5 My Body — Touch Pipi's eyes, nose, mouth, ears directly!)
  if (mission.stageKind === 'body') {
    const justTouched = celebratingItem?.id;
    const isHint = (id: string) => idleLevel >= 2 && target.id === id;
    return (
      <div
        className={`relative flex h-68 w-[22rem] flex-col items-center justify-center rounded-[2.8rem] border-8 border-white bg-[#FFFDF7] p-4 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="mb-1 text-xs font-black text-[#FF8A65]">{mission.missionBadge}</div>
        <div className="relative h-52 w-60">
          {/* Interactive Big Pipi Head */}
          <svg viewBox="0 0 240 210" className="h-full w-full drop-shadow">
            {/* Ears */}
            <g
              onClick={() => onDirectBodyPartTap?.('ears')}
              className={`cursor-pointer ${isHint('ears') ? 'animate-pulse' : ''}`}
            >
              <path d="M40 34 L82 70 L32 92 Z" fill={solvedIds.has('ears') ? '#FFD54F' : '#FF8A65'} stroke="#FFFFFF" strokeWidth="4" />
              <path d="M200 34 L158 70 L208 92 Z" fill={solvedIds.has('ears') ? '#FFD54F' : '#FF8A65'} stroke="#FFFFFF" strokeWidth="4" />
            </g>
            {/* Head */}
            <ellipse cx="120" cy="112" rx="74" ry="62" fill="#FF8A65" />
            <ellipse cx="120" cy="130" rx="52" ry="38" fill="#FFF8EE" />
            {/* Eyes */}
            <g onClick={() => onDirectBodyPartTap?.('eyes')} className="cursor-pointer">
              {justTouched === 'eyes' ? (
                <>
                  <path d="M76 104 Q90 88 104 104" fill="none" stroke="#3E3A35" strokeWidth="6" strokeLinecap="round" />
                  <path d="M136 104 Q150 88 164 104" fill="none" stroke="#3E3A35" strokeWidth="6" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="90" cy="100" r={isHint('eyes') ? 14 : 11} fill="#3E3A35" />
                  <circle cx="150" cy="100" r={isHint('eyes') ? 14 : 11} fill="#3E3A35" />
                  <circle cx="94" cy="96" r="4" fill="#FFFFFF" />
                  <circle cx="154" cy="96" r="4" fill="#FFFFFF" />
                </>
              )}
            </g>
            {/* Rosy Cheeks */}
            <ellipse cx="68" cy="122" rx="12" ry="6.5" fill="#F06292" opacity={justTouched === 'nose' ? 0.85 : 0.4} />
            <ellipse cx="172" cy="122" rx="12" ry="6.5" fill="#F06292" opacity={justTouched === 'nose' ? 0.85 : 0.4} />
            {/* Nose */}
            <ellipse
              cx="120"
              cy="120"
              rx={justTouched === 'nose' || isHint('nose') ? 14 : 10}
              ry={justTouched === 'nose' || isHint('nose') ? 10 : 7}
              fill={justTouched === 'nose' ? '#F06292' : '#3E3A35'}
              onClick={() => onDirectBodyPartTap?.('nose')}
              className="cursor-pointer"
            />
            {/* Mouth */}
            <g onClick={() => onDirectBodyPartTap?.('mouth')} className="cursor-pointer">
              {justTouched === 'mouth' ? (
                <path d="M96 136 Q120 164 144 136 Z" fill="#FF8A65" stroke="#3E3A35" strokeWidth="4.5" />
              ) : (
                <path d="M100 138 Q120 156 140 138" fill="none" stroke="#3E3A35" strokeWidth="5.5" strokeLinecap="round" />
              )}
            </g>
          </svg>
          {justTouched === 'ears' && <span className="absolute top-0 right-2 text-3xl animate-bounce">🎵</span>}
          {justTouched === 'eyes' && <span className="absolute top-8 left-1/2 -translate-x-1/2 text-2xl animate-bounce">✨👀✨</span>}
          {justTouched === 'nose' && <span className="absolute top-1/2 left-1/2 -translate-x-1/2 text-2xl animate-bounce">Boop!</span>}
        </div>
      </div>
    );
  }

  // 4. BIRTHDAY CANDLES (U6 Numbers — 1, 2, 3, 4 glowing candles light up on the cake!)
  if (mission.stageKind === 'candles') {
    const litCount = solvedItems.length;
    return (
      <div
        className={`relative flex h-68 w-[23rem] flex-col items-center justify-between rounded-[2.8rem] border-8 border-white bg-gradient-to-b from-[#FFF8E1] to-[#FFE0B2] p-5 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="text-sm font-black text-[#E65100]">{mission.missionBadge}</div>
        <div className="flex flex-col items-center">
          {/* 4 Candles */}
          <div className="mb-1 flex items-end gap-5">
            {[1, 2, 3, 4].map((num) => {
              const lit = num <= litCount;
              return (
                <div key={num} className="flex flex-col items-center">
                  <span className={`text-2xl transition-all ${lit ? 'scale-125 animate-bounce' : 'opacity-20'}`}>
                    🔥
                  </span>
                  <div
                    className="h-12 w-4 rounded-t-md border-2 border-white shadow"
                    style={{
                      backgroundColor: lit
                        ? ['#FF8A65', '#4FC3F7', '#81C784', '#BA68C8'][num - 1]
                        : '#E0E0E0',
                    }}
                  />
                </div>
              );
            })}
          </div>
          {/* Two-tier Cake */}
          <div className="h-12 w-44 rounded-t-2xl border-4 border-white bg-[#F48FB1] shadow" />
          <div className="flex h-16 w-56 items-center justify-center rounded-2xl border-4 border-white bg-[#FFF8EE] text-xl font-black text-[#F06292] shadow-md">
            {litCount > 0 ? `🎉 ${litCount} Candles! 🎉` : '🎂'}
          </div>
        </div>
      </div>
    );
  }

  // 5. FAMILY PHOTO ALBUM (U9 Family — 4 golden frames fill into a complete family portrait!)
  if (mission.stageKind === 'album') {
    return (
      <div
        className={`relative flex h-68 w-[24rem] flex-col justify-between rounded-[2.8rem] border-8 border-white bg-gradient-to-br from-[#FFF3E0] to-[#FCE4EC] p-5 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="text-center text-sm font-black text-[#AD1457]">{mission.missionBadge}</div>
        <div className="grid flex-1 grid-cols-2 gap-3 pt-2">
          {unit.words.map((w) => {
            const framed = solvedIds.has(w.id);
            return (
              <div
                key={w.id}
                className={`flex flex-col items-center justify-center rounded-2xl border-4 transition-all ${
                  framed
                    ? 'border-[#FFD54F] bg-white shadow-md scale-102'
                    : 'border-dashed border-[#F48FB1]/60 bg-white/50'
                }`}
              >
                {framed ? (
                  <>
                    <span className="text-4xl animate-pop-in">{w.emoji}</span>
                    <span className="text-xs font-black text-[#5C544B]">{w.word} 💖</span>
                  </>
                ) : (
                  <span className="text-2xl opacity-35">🖼️</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 6. MAGIC WEATHER WINDOW (U11 Weather — Sky outside transforms & gear appears on windowsill!)
  if (mission.stageKind === 'weather') {
    const activeWeather = celebratingItem?.id || solvedItems[solvedItems.length - 1]?.id || 'sunny';
    const wInfo = WEATHER_GEAR[activeWeather] || WEATHER_GEAR.sunny;
    return (
      <div
        className={`relative flex h-68 w-[24rem] flex-col justify-between rounded-[2.8rem] border-8 border-[#A1887F] bg-gradient-to-b ${wInfo.skyBg} p-4 shadow-2xl transition-all ${dropHighlight}`}
      >
        {/* Window Panes Crossbar */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-[#A1887F]/60" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 bg-[#A1887F]/60" />

        <div className="relative z-10 text-center text-3xl animate-float">{wInfo.fx}</div>

        {/* Windowsill collecting matching weather gear! */}
        <div className="relative z-10 flex items-center justify-center gap-3 rounded-2xl border-4 border-white bg-[#FFF8E1]/95 px-4 py-2 shadow">
          {solvedItems.length === 0 ? (
            <span className="text-sm font-black text-[#8D6E63]">🪟 Look outside!</span>
          ) : (
            solvedItems.map((s) => (
              <span key={s.id} className="text-3xl animate-pop-in">
                {WEATHER_GEAR[s.id]?.gear || s.emoji}
              </span>
            ))
          )}
        </div>
      </div>
    );
  }

  // 7. WASH BEAR CLEAN (U12 Splash & Wash — Mud fades, bubbles appear, Bear shines!)
  if (mission.stageKind === 'clean') {
    const cleanStep = solvedItems.length; // 0..4
    const mudOpacity = Math.max(0, 1 - cleanStep * 0.35);
    return (
      <div
        className={`relative flex h-68 w-[23rem] flex-col items-center justify-between overflow-hidden rounded-[2.8rem] border-8 border-white bg-gradient-to-b from-[#E0F7FA] to-[#80DEEA] p-4 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="text-sm font-black text-[#00838F]">{mission.missionBadge}</div>
        <div className="relative flex items-center justify-center">
          <div className={`text-[6.5rem] leading-none ${celebratingItem ? 'animate-bounce' : ''}`}>
            🐻
          </div>
          {/* Mud spots disappear as child washes! */}
          {mudOpacity > 0 && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-4 text-3xl transition-opacity duration-500"
              style={{ opacity: mudOpacity }}
            >
              <span>🟤</span>
              <span className="translate-y-4">🟤</span>
            </div>
          )}
          {/* Bubbles & Sparkles grow as Bear gets clean! */}
          {cleanStep >= 1 && (
            <div className="pointer-events-none absolute -inset-3 flex items-center justify-between text-3xl animate-float">
              <span>🫧</span>
              <span>{cleanStep >= 3 ? '✨' : '🫧'}</span>
            </div>
          )}
        </div>
        <div className="rounded-full bg-white/90 px-4 py-1 text-xs font-black text-[#00838F]">
          {cleanStep >= 4 ? '✨ Sparkling Clean! ✨' : `🫧 Clean Progress: ${cleanStep}/4`}
        </div>
      </div>
    );
  }

  // 8. FEELING STORY (U16 Feelings — Visual story cue + Pipi emotional transformation!)
  if (mission.stageKind === 'feelings') {
    const clue = FEELING_CLUES[target.id] || FEELING_CLUES.happy;
    const isMatched = celebratingItem?.id === target.id;
    return (
      <div
        className={`relative flex h-68 w-[23rem] flex-col items-center justify-between rounded-[2.8rem] border-8 border-white bg-[#FFFDF7] p-4 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="flex items-center gap-2 rounded-full bg-[#FFF3E0] px-4 py-1 text-lg font-black">
          <span>{clue.clue}</span>
          {isMatched && <span className="animate-bounce">{clue.fx}</span>}
        </div>
        <PipiMascot
          mood={isMatched ? clue.mood : 'curious'}
          size={150}
          onClick={onReplayPrompt}
        />
      </div>
    );
  }

  // 9. GREET FRIENDS (U1 Hello Pipi — Friends appear & wave on the sunny meadow!)
  if (mission.stageKind === 'greet') {
    return (
      <div
        className={`relative flex h-68 w-[24rem] flex-col items-center justify-between rounded-[2.8rem] border-8 border-white bg-gradient-to-b from-[#BEE6FA] via-[#FFF8E1] to-[#C8E6C9] p-4 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="flex items-center gap-3">
          {unit.words.map((w) => {
            const greeted = solvedIds.has(w.id);
            return (
              <div
                key={w.id}
                className={`flex h-13 w-13 items-center justify-center rounded-full border-4 border-white text-3xl shadow transition-all ${
                  greeted ? 'scale-110 bg-[#FFF9C4]' : 'bg-white/50 opacity-45 grayscale'
                }`}
              >
                {w.emoji}
              </div>
            );
          })}
        </div>
        <PipiMascot
          mood={celebratingItem ? 'cheering' : 'waving'}
          size={145}
          holdingEmoji={celebratingItem?.emoji || '👋'}
          onClick={onReplayPrompt}
        />
      </div>
    );
  }

  // 10. HABITAT / MULTI-ZONE SCENE BUILDER (U4, U13, U14 Vehicles, U15 Room, U18, U21, U22, U23, U24)
  if (mission.stageKind === 'habitat') {
    const style = HABITAT_STYLES[mission.habitatTheme || 'farm'] || HABITAT_STYLES.farm;
    const slots = mission.slots || [];
    return (
      <div
        className={`relative h-68 w-[25rem] overflow-hidden rounded-[2.8rem] border-8 border-white bg-gradient-to-b ${style.bg} shadow-2xl transition-transform ${dropHighlight}`}
      >
        {style.decor}
        <span className="absolute top-2.5 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white/90 px-3.5 py-0.5 text-xs font-black text-[#3E3A35] shadow">
          {mission.missionBadge}
        </span>

        {slots.map((slot) => {
          const item = unit.words.find((w) => w.id === slot.wordId);
          if (!item) return null;
          const placed = solvedIds.has(item.id);
          const isTargetSlot = target.id === item.id;
          return (
            <div
              key={slot.wordId}
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            >
              {placed ? (
                <div className="animate-pop-in">
                  <div className={celebratingItem?.id === item.id ? 'animate-bounce' : 'animate-float'}>
                    <VocabVisual item={item} className="text-5xl drop-shadow-lg" />
                  </div>
                </div>
              ) : (
                <div
                  className={`flex h-15 w-15 flex-col items-center justify-center rounded-full border-3 border-dashed transition-all ${
                    isTargetSlot && nearDrop
                      ? 'scale-120 border-[#FFD54F] bg-[#FFF9C4]/80'
                      : 'border-white/75 bg-white/35'
                  }`}
                >
                  {slot.zoneHint ? (
                    <span className="text-[11px] font-black text-[#3E3A35]">{slot.zoneHint}</span>
                  ) : (
                    <span className="text-lg opacity-45">✨</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // 11. DRESS UP (U8 Clothes)
  if (mission.stageKind === 'dress') {
    return (
      <div
        className={`relative flex flex-col items-center rounded-[2.6rem] border-6 border-white bg-white/90 px-8 py-5 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="mb-1 flex min-h-10 items-center gap-2 text-3xl">
          {solvedItems.map((w) => (
            <span key={w.id} className="animate-pop-in">
              <VocabVisual item={w} className="text-3xl" />
            </span>
          ))}
        </div>
        <PipiMascot
          mood={celebratingItem ? 'cheering' : nearDrop ? 'waving' : pipiMood}
          size={155}
          holdingEmoji={celebratingItem?.emoji}
          onClick={onReplayPrompt}
        />
      </div>
    );
  }

  // 12. CARE (U20 Little Doctor)
  if (mission.stageKind === 'care') {
    return (
      <div
        className={`relative flex flex-col items-center rounded-[2.6rem] border-6 border-white bg-white/90 px-8 py-5 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <div className="text-7xl drop-shadow">{celebratingItem || solvedItems.length >= 3 ? '🧸💖' : '🧸'}</div>
        <div className="mt-2 flex items-center gap-1.5 rounded-full bg-[#E8F6FD] px-4 py-1 text-sm font-black text-[#0277BD]">
          <span>{celebratingItem ? 'All Better! ✨' : 'Help Teddy 🩺'}</span>
          {solvedItems.map((s) => (
            <span key={s.id}>{s.emoji}</span>
          ))}
        </div>
      </div>
    );
  }

  // 13. GIVE (U17 Birthday Party)
  if (mission.stageKind === 'give') {
    return (
      <div
        className={`relative flex flex-col items-center rounded-[2.6rem] border-6 border-white bg-[#FFF8E1]/95 px-8 py-5 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <PipiMascot
          mood={celebratingItem ? 'cheering' : nearDrop ? 'waving' : pipiMood}
          size={150}
          holdingEmoji={celebratingItem?.emoji || '🎉'}
          onClick={onReplayPrompt}
        />
        {solvedItems.length > 0 && (
          <div className="mt-1 flex items-center gap-1.5 text-2xl">
            {solvedItems.map((s) => (
              <span key={s.id} className="animate-pop-in">
                {s.emoji}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 14. SORT (U10 Toy Box & U19 Market Cart)
  return (
    <div className="flex flex-col items-center">
      <GoofyRobot
        mood={celebratingItem ? 'happy' : robotMood}
        size={125}
        onClick={onReplayPrompt}
      />
      <div
        className={`-mt-2 flex h-34 w-48 flex-col items-center justify-center rounded-[2.2rem] border-6 border-white bg-[#FFF3E0]/95 shadow-2xl transition-transform ${dropHighlight}`}
      >
        <span className="text-5xl">{unit.id === 'u19-market' ? '🛒' : '📦'}</span>
        {solvedItems.length > 0 && (
          <div className="mt-1 flex items-center gap-1 text-2xl">
            {solvedItems.map((s, i) => (
              <span key={`${s.id}-${i}`} className="animate-pop-in">
                {s.emoji}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
