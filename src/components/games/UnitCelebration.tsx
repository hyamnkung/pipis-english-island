import React, { useEffect } from 'react';
import { Home, Trees, ArrowRight } from 'lucide-react';
import { CurriculumUnit } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { PipiMascot } from '../PipiMascot';

interface UnitCelebrationProps {
  unit: CurriculumUnit;
  levelCompleted: string;
  unlockedReward: boolean;
  onGoMap: () => void;
  onGoTreehouse: () => void;
  onContinue: () => void;
}

const CONFETTI_COLORS = ['#FF8A65', '#FFD54F', '#4FC3F7', '#F06292', '#81C784', '#BA68C8'];

export const UnitCelebration: React.FC<UnitCelebrationProps> = ({
  unit,
  levelCompleted,
  unlockedReward,
  onGoMap,
  onGoTreehouse,
  onContinue,
}) => {
  useEffect(() => {
    audioEngine.playFanfare();
    audioEngine.speak(
      unlockedReward
        ? `Hooray! You finished ${unit.title}! You won a new treehouse sticker!`
        : `Hooray! Great job! You earned three golden stars!`
    );
  }, [unit, unlockedReward]);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#FFF8E7] via-[#FAF6EE] to-[#E9F3E4] px-6">
      {/* Confetti particles */}
      {Array.from({ length: 24 }).map((_, i) => (
        <div
          key={i}
          className="pointer-events-none absolute top-0 h-4 w-4 rounded-sm"
          style={{
            left: `${(i * 4.3) % 100}%`,
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animation: `confettiFall ${2.2 + (i % 4) * 0.5}s linear ${(i % 5) * 0.2}s infinite`,
          }}
        />
      ))}

      <div className="z-10 flex flex-col items-center rounded-[3rem] border-8 border-white bg-white/90 px-12 py-8 shadow-2xl animate-pop-in">
        {/* 3 Golden Stars */}
        <div className="mb-3 flex items-center gap-4 text-6xl">
          <span className="animate-bounce" style={{ animationDelay: '0ms' }}>⭐</span>
          <span className="text-7xl animate-bounce" style={{ animationDelay: '150ms' }}>⭐</span>
          <span className="animate-bounce" style={{ animationDelay: '300ms' }}>⭐</span>
        </div>

        <PipiMascot mood="cheering" size={145} />

        <h2 className="mt-2 text-3xl font-black text-[#3E3A35]">
          {unlockedReward ? 'Unit Complete! 🎉' : `${levelCompleted} Complete!`}
        </h2>

        {unlockedReward && (
          <div className="mt-4 flex items-center gap-4 rounded-3xl bg-[#FFF3E0] px-6 py-3 border-2 border-[#FFE0B2]">
            <span className="text-5xl animate-bounce">{unit.reward.emoji}</span>
            <div className="text-left">
              <div className="text-sm font-bold text-[#8D6E63]">New Treehouse Gift!</div>
              <div className="text-xl font-black text-[#3E3A35]">{unit.reward.name}</div>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            onClick={onGoMap}
            className="jelly-btn flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F2F8] text-[#3E3A35] shadow-md"
            aria-label="Back to Island Map"
          >
            <Home className="h-8 w-8 text-[#4FC3F7]" />
          </button>

          {unlockedReward && (
            <button
              type="button"
              onClick={onGoTreehouse}
              className="jelly-btn flex h-16 items-center gap-2 rounded-full bg-[#81C784] px-7 text-xl font-black text-white shadow-md"
            >
              <Trees className="h-7 w-7" />
              Treehouse
            </button>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="jelly-btn flex h-16 items-center gap-2 rounded-full bg-[#FF8A65] px-9 text-xl font-black text-white shadow-lg animate-breathe"
          >
            Continue
            <ArrowRight className="h-7 w-7" />
          </button>
        </div>
      </div>
    </div>
  );
};
