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
      {/* Brief celebratory confetti: falls ONCE (~2.4s) then rests calmly */}
      {Array.from({ length: 18 }).map((_, i) => (
        <div
          key={i}
          className="pointer-events-none absolute top-0 h-3.5 w-3.5 rounded-sm opacity-0"
          style={{
            left: `${(i * 5.6) % 98}%`,
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animation: `confettiFall ${2.0 + (i % 4) * 0.35}s ease-out ${(i % 5) * 0.12}s 1 forwards`,
          }}
        />
      ))}

      <div className="z-10 flex flex-col items-center rounded-[3rem] border-8 border-white bg-white/95 px-12 py-8 shadow-2xl animate-pop-in">
        {/* 3 Golden Stars (pop in once, then settle calmly) */}
        <div className="mb-3 flex items-center gap-4 text-6xl">
          <span className="animate-pop-in">⭐</span>
          <span className="text-7xl animate-pop-in">⭐</span>
          <span className="animate-pop-in">⭐</span>
        </div>

        <PipiMascot mood="cheering" size={145} />

        {/* Gift Visual Badge (Purely visual — no English software UI text for 4-5yo!) */}
        {unlockedReward && (
          <div className="mt-4 flex items-center gap-4 rounded-3xl border-4 border-[#FFE0B2] bg-[#FFF8E1] px-7 py-3 shadow-sm">
            <span className="text-5xl animate-pop-in">{unit.reward.emoji}</span>
            <span className="text-4xl">🎁</span>
          </div>
        )}

        {/* Pure-Visual Unmistakable Action Icons */}
        <div className="mt-7 flex items-center gap-5">
          <button
            type="button"
            onClick={onGoMap}
            className="jelly-btn flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-[#E6F2F8] text-[#4FC3F7] shadow-lg"
            aria-label="返回主页"
          >
            <Home className="h-9 w-9" />
          </button>

          {unlockedReward && (
            <button
              type="button"
              onClick={onGoTreehouse}
              className="jelly-btn flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-[#81C784] text-white shadow-lg"
              aria-label="去皮皮树屋"
            >
              <Trees className="h-9 w-9" />
            </button>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="jelly-btn flex h-20 w-32 items-center justify-center rounded-full border-6 border-white bg-[#66BB6A] text-white shadow-xl"
            aria-label="继续下一步"
          >
            <ArrowRight className="h-11 w-11 stroke-[3.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
