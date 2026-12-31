import React from 'react';
import { Play, Trees, Compass, Shield, Settings } from 'lucide-react';
import {
  CURRICULUM_UNITS,
  CurriculumUnit,
  LevelType,
  getUnitLevels,
} from '../data/curriculum';
import { audioEngine } from '../engine/audioEngine';
import { SceneBackdrop } from './SceneBackdrop';
import { PipiMascot } from './PipiMascot';
import { VocabVisual } from './VocabVisual';

interface ChildHomeHubProps {
  profileName: string;
  profileAvatar: string;
  completedLevels: Record<string, LevelType[]>;
  lastVisited?: { unitId: string; level: LevelType };
  stars: number;
  unlockedRewardsCount: number;
  onContinueToday: (unit: CurriculumUnit, level: LevelType) => void;
  onOpenExploreMap: () => void;
  onOpenTreehouse: () => void;
  onOpenParentGate: () => void;
  onOpenSettings: () => void;
  onSwitchUser: () => void;
}

// Focused, Calm 3-Entrance Child Home Hub:
// 1. Center Hero: Continue Today's Adventure (resumes exact unfinished task!)
// 2. Left: Pipi's Treehouse (character & rewards)
// 3. Right: Free Exploration (24-unit Island Map + Song Box)
export const ChildHomeHub: React.FC<ChildHomeHubProps> = ({
  profileName,
  profileAvatar,
  completedLevels,
  lastVisited,
  stars,
  unlockedRewardsCount,
  onContinueToday,
  onOpenExploreMap,
  onOpenTreehouse,
  onOpenParentGate,
  onOpenSettings,
  onSwitchUser,
}) => {
  const countCoreDone = (unit: CurriculumUnit) => {
    const done = completedLevels[unit.id] || [];
    return getUnitLevels(unit).filter((l) => done.includes(l)).length;
  };

  const nextUnfinished =
    CURRICULUM_UNITS.find((u) => countCoreDone(u) < getUnitLevels(u).length) ||
    CURRICULUM_UNITS[0];

  const todayUnit =
    (lastVisited && CURRICULUM_UNITS.find((u) => u.id === lastVisited.unitId)) ||
    nextUnfinished;

  const coreLevels = getUnitLevels(todayUnit);
  const doneList = completedLevels[todayUnit.id] || [];
  const todayLevel: LevelType =
    lastVisited &&
    lastVisited.unitId === todayUnit.id &&
    coreLevels.includes(lastVisited.level) &&
    !doneList.includes(lastVisited.level)
      ? lastVisited.level
      : coreLevels.find((l) => !doneList.includes(l)) || coreLevels[0];

  const coreDoneCount = countCoreDone(todayUnit);

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-7 pb-7"
      style={{ paddingTop: 'max(30px, calc(env(safe-area-inset-top) + 12px))' }}
    >
      <SceneBackdrop zone={todayUnit.zone} />

      {/* Minimalist Top Bar (Calm, uncluttered) */}
      <div className="relative z-20 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onSwitchUser}
            className="jelly-btn flex h-13 items-center gap-2 rounded-full border-4 border-white bg-[#FFF8E1] px-4 text-sm font-black text-[#3E3A35] shadow-md"
            title="切换学习用户"
          >
            <span className="text-xl">{profileAvatar}</span>
            <span className="max-w-[96px] truncate">{profileName}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onOpenParentGate();
            }}
            className="jelly-btn flex h-13 items-center gap-2 rounded-full border-4 border-white bg-white/90 px-4 text-sm font-extrabold text-[#7A7267] shadow-md"
            title="家长专区"
          >
            <Shield className="h-5 w-5 text-[#4FC3F7]" />
            <span className="hidden sm:inline">家长</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-13 items-center gap-2 rounded-full border-4 border-white bg-[#FFF8E1] px-4 text-xl font-black text-[#3E3A35] shadow-md">
            <span>⭐</span>
            <span>{stars}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onOpenSettings();
            }}
            className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white/90 text-[#5C544B] shadow-md"
            title="设置与离线状态"
            aria-label="设置与离线状态"
          >
            <Settings className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Main Focused 3-Entrance Child Stage */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center justify-center gap-8">
        {/* Entrance 1 (Left): Pipi's Treehouse */}
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playPop();
            onOpenTreehouse();
          }}
          className="jelly-btn relative flex h-56 w-48 flex-col items-center justify-center gap-3 rounded-[2.8rem] border-8 border-white bg-[#E8F5E9]/95 shadow-2xl hover:border-[#81C784]"
          aria-label="皮皮树屋"
        >
          <div className="flex h-22 w-22 items-center justify-center rounded-full bg-[#81C784] text-white shadow-inner">
            <Trees className="h-12 w-12" />
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-white px-4 py-1 text-base font-black text-[#2E7D32] shadow-xs">
            <span>🎁</span>
            <span>{unlockedRewardsCount}</span>
          </span>
        </button>

        {/* Entrance 2 (Center HERO): Continue Today's Adventure */}
        <div className="relative flex flex-col items-center">
          <div className="-mb-6 z-20">
            <PipiMascot
              mood="waving"
              size={145}
              onClick={() => audioEngine.speak(`Let's explore ${todayUnit.title}!`)}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playPop();
              onContinueToday(todayUnit, todayLevel);
            }}
            className="jelly-btn relative flex h-72 w-88 flex-col items-center justify-between rounded-[3.2rem] border-8 border-[#FFD54F] bg-white/98 px-8 pt-9 pb-6 shadow-2xl ring-8 ring-[#FFD54F]/30"
            aria-label={`继续学习 ${todayUnit.title}`}
          >
            {/* Current Unit Hero Visual */}
            <div className="flex items-center gap-4">
              <div className="flex h-22 w-22 items-center justify-center rounded-3xl bg-[#FFF8E1] shadow-inner">
                <VocabVisual item={todayUnit.words[0]} className="text-6xl" />
              </div>
              <div className="text-left">
                <span
                  className="inline-block rounded-full px-3 py-0.5 text-xs font-black text-white"
                  style={{ backgroundColor: todayUnit.themeColor }}
                >
                  #{todayUnit.unitNumber}
                </span>
                <div className="mt-1 text-2xl font-black text-[#3E3A35]">{todayUnit.title}</div>
                {/* Exact Core Progress Dots */}
                <div className="mt-2 flex items-center gap-2">
                  {coreLevels.map((lvl, idx) => (
                    <span
                      key={lvl}
                      className={`h-3.5 w-3.5 rounded-full ${
                        idx < coreDoneCount ? 'bg-[#66BB6A]' : 'bg-[#E6DFD3]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Huge Unmistakable Green Play Button */}
            <div className="flex h-18 w-full items-center justify-center rounded-full border-4 border-white bg-[#66BB6A] text-white shadow-xl">
              <Play className="h-10 w-10 fill-current" />
            </div>
          </button>
        </div>

        {/* Entrance 3 (Right): Free Explore Map & Songs */}
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playPop();
            onOpenExploreMap();
          }}
          className="jelly-btn relative flex h-56 w-48 flex-col items-center justify-center gap-3 rounded-[2.8rem] border-8 border-white bg-[#E8F6FD]/95 shadow-2xl hover:border-[#4FC3F7]"
          aria-label="探索全部岛屿"
        >
          <div className="flex h-22 w-22 items-center justify-center rounded-full bg-[#4FC3F7] text-white shadow-inner">
            <Compass className="h-12 w-12" />
          </div>
          <span className="rounded-full bg-white px-4 py-1 text-base font-black text-[#0277BD] shadow-xs">
            🗺️ 24
          </span>
        </button>
      </div>

      <div className="h-2" />
    </div>
  );
};
