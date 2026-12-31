import React from 'react';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import {
  CurriculumUnit,
  LevelType,
  getUnitLevels,
  getOptionalLevels,
} from '../data/curriculum';
import { getVolumeGameConfig } from '../data/volumeGames';
import { audioEngine } from '../engine/audioEngine';
import { PipiMascot } from './PipiMascot';
import { SceneBackdrop } from './SceneBackdrop';
import { VocabVisual } from './VocabVisual';

interface UnitPathViewProps {
  unit: CurriculumUnit;
  completedLevels: LevelType[];
  onBack: () => void;
  onStartLevel: (level: LevelType) => void;
}

const LEVEL_STYLES: Record<LevelType, { emoji: string; color: string; shortZh: string }> = {
  immerse: { emoji: '📖', color: '#FF8A65', shortZh: '故事儿歌' },
  play: { emoji: '🐻', color: '#4FC3F7', shortZh: '听音行动' },
  rhythm: { emoji: '🥁', color: '#FFB74D', shortZh: '音节拍手' },
  rhyme: { emoji: '🎶', color: '#26C6DA', shortZh: '押韵配对' },
  speak: { emoji: '🎤', color: '#F06292', shortZh: '开口彩蛋' },
  volume: { emoji: '🌙', color: '#BA68C8', shortZh: '音量彩蛋' },
  apply: { emoji: '🎬', color: '#81C784', shortZh: '角色剧场' },
};

export const UnitPathView: React.FC<UnitPathViewProps> = ({
  unit,
  completedLevels,
  onBack,
  onStartLevel,
}) => {
  const volCfg = getVolumeGameConfig(unit);
  const coreLevels = getUnitLevels(unit);
  const optionalLevels = getOptionalLevels(unit);

  const levelItems = coreLevels.map((type, idx) => ({
    type,
    num: String(idx + 1),
    emoji: type === 'volume' && volCfg ? volCfg.badgeEmoji : LEVEL_STYLES[type].emoji,
    color: LEVEL_STYLES[type].color,
  }));
  const nextRecommended =
    levelItems.find((l) => !completedLevels.includes(l.type))?.type || 'immerse';

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-8 pb-6"
      style={{ paddingTop: 'max(30px, calc(env(safe-area-inset-top) + 12px))' }}
    >
      <SceneBackdrop zone={unit.zone} />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            audioEngine.playClick();
            onBack();
          }}
          className="jelly-btn flex h-15 w-15 items-center justify-center rounded-full border-4 border-white bg-white text-[#3E3A35] shadow-lg"
          aria-label="Back to Map"
        >
          <ArrowLeft className="h-8 w-8" />
        </button>

        <div className="flex items-center gap-3 rounded-full border-4 border-white bg-white/95 px-7 py-2 shadow-lg">
          <span className="text-4xl">{unit.icon}</span>
          <h1 className="text-2xl font-black text-[#3E3A35]">{unit.title}</h1>
        </div>

        {/* Reward Gift Preview */}
        <div className="flex h-15 w-15 items-center justify-center rounded-full border-4 border-white bg-[#FFF8E1] text-3xl shadow-lg">
          {unit.reward.emoji}
        </div>
      </div>

      {/* Center: Pipi + 4 Big Glowing Zero-Text Bubble Levels */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-7">
        <PipiMascot
          mood="happy"
          size={140}
          onClick={() => audioEngine.speak(`Let's explore ${unit.title}!`)}
        />

        <div className="flex w-full max-w-4xl items-center justify-around gap-4">
          {levelItems.map((lvl, idx) => {
            const done = completedLevels.includes(lvl.type);
            const isNext = lvl.type === nextRecommended;
            return (
              <React.Fragment key={lvl.type}>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playPop();
                    onStartLevel(lvl.type);
                  }}
                  className={`jelly-btn relative flex h-40 w-40 flex-col items-center justify-center rounded-full border-8 bg-white shadow-2xl transition-all ${
                    isNext
                      ? 'border-[#FFD54F] scale-110 animate-breathe ring-8 ring-[#FFD54F]/40'
                      : 'border-white'
                  }`}
                >
                  {done && (
                    <div className="absolute -top-2 -right-2 flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-[#66BB6A] text-white shadow">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                  )}

                  <div
                    className="flex h-24 w-24 items-center justify-center rounded-full text-5xl text-white shadow-inner"
                    style={{ backgroundColor: lvl.color }}
                  >
                    {lvl.emoji}
                  </div>
                  <span className="absolute -bottom-3 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-[#FFD54F] text-base font-black text-[#3E3A35] shadow">
                    {lvl.num}
                  </span>
                </button>
                {idx < levelItems.length - 1 && (
                  <div className="hidden text-3xl font-black text-white drop-shadow md:block">•••</div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Bottom: Optional Voluntary Bonus Challenges + Vocab Preview Bubbles */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-2">
        {/* Vocab Preview Bubbles */}
        <div className="flex items-center gap-3">
          {unit.words.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                audioEngine.playPop();
                audioEngine.speak(w.word);
              }}
              className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white/90 shadow-md"
              aria-label={w.word}
            >
              <VocabVisual item={w} className="text-2xl" />
            </button>
          ))}
        </div>

        {/* Optional Voluntary Bonus Badges (Never block unit completion!) */}
        {optionalLevels.length > 0 && (
          <div className="flex items-center gap-2.5 rounded-full border-4 border-white bg-white/85 px-4 py-1.5 shadow-lg">
            <span className="flex items-center gap-1 text-xs font-black text-[#8D6E63]">
              <Sparkles className="h-4 w-4 text-[#FFB74D]" />
              自愿彩蛋
            </span>
            {optionalLevels.map((opt) => {
              const done = completedLevels.includes(opt);
              const meta = LEVEL_STYLES[opt];
              const icon = opt === 'volume' && volCfg ? volCfg.badgeEmoji : meta.emoji;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playPop();
                    onStartLevel(opt);
                  }}
                  className={`jelly-btn flex h-11 items-center gap-1.5 rounded-full border-2 border-white px-3.5 text-sm font-black text-white shadow ${
                    done ? 'opacity-100 ring-2 ring-[#66BB6A]' : 'opacity-95'
                  }`}
                  style={{ backgroundColor: meta.color }}
                >
                  <span>{icon}</span>
                  <span>{meta.shortZh}</span>
                  {done && <span>✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
