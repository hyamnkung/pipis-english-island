import React, { useRef } from 'react';
import { Lock, Music, Trees, Volume2, VolumeX, Shield, SkipForward, Settings, Play, ArrowLeft } from 'lucide-react';
import { CURRICULUM_UNITS, STAGES, CurriculumUnit, LevelType, getUnitLevels } from '../data/curriculum';
import { audioEngine } from '../engine/audioEngine';
import { PipiMascot } from './PipiMascot';
import { SceneBackdrop } from './SceneBackdrop';

interface HomeMapProps {
  profileName: string;
  profileAvatar: string;
  completedLevels: Record<string, LevelType[]>;
  lastVisited?: { unitId: string; level: LevelType };
  stars: number;
  unlockedRewardsCount: number;
  bgmEnabled: boolean;
  demoUnlockAll: boolean;
  onToggleBgm: () => void;
  onSelectUnit: (unit: CurriculumUnit) => void;
  onContinueToday: (unit: CurriculumUnit, level: LevelType) => void;
  onOpenTreehouse: () => void;
  onOpenSongBox: () => void;
  onOpenParentGate: () => void;
  onOpenSettings: () => void;
  onBackHome: () => void;
  onSwitchUser: () => void;
}

const ZONE_BG: Record<string, string> = {
  meadow: 'from-[#E6F2F8] via-[#EEF7EA] to-[#D8EED2]',
  town: 'from-[#E6F2F8] via-[#FFF6E8] to-[#FCE6C8]',
  forest: 'from-[#E0F2F1] via-[#E8F5E9] to-[#C8E6C9]',
  cosmos: 'from-[#E8EAF6] via-[#F3E5F5] to-[#E1BEE7]',
};

export const HomeMap: React.FC<HomeMapProps> = ({
  profileName,
  profileAvatar,
  completedLevels,
  lastVisited,
  stars,
  unlockedRewardsCount,
  bgmEnabled,
  demoUnlockAll,
  onToggleBgm,
  onSelectUnit,
  onContinueToday,
  onOpenTreehouse,
  onOpenSongBox,
  onOpenParentGate,
  onOpenSettings,
  onBackHome,
  onSwitchUser,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const countCoreDone = (unit: CurriculumUnit) => {
    const done = completedLevels[unit.id] || [];
    return getUnitLevels(unit).filter((lvl) => done.includes(lvl)).length;
  };

  // Determine the next recommended unit & exact level to resume today's adventure
  const nextUnfinishedUnit =
    CURRICULUM_UNITS.find((u) => countCoreDone(u) < getUnitLevels(u).length) ||
    CURRICULUM_UNITS[0];

  const resumeUnit =
    (lastVisited && CURRICULUM_UNITS.find((u) => u.id === lastVisited.unitId)) ||
    nextUnfinishedUnit;
  const resumeUnitLevels = getUnitLevels(resumeUnit);
  const resumeDone = completedLevels[resumeUnit.id] || [];
  const resumeLevel: LevelType =
    lastVisited &&
    lastVisited.unitId === resumeUnit.id &&
    resumeUnitLevels.includes(lastVisited.level) &&
    !resumeDone.includes(lastVisited.level)
      ? lastVisited.level
      : resumeUnitLevels.find((l) => !resumeDone.includes(l)) || 'immerse';

  const currentUnitId = resumeUnit.id;

  const isUnitUnlocked = (unit: CurriculumUnit) => {
    if (demoUnlockAll) return true;
    if (unit.free) return true;
    const prev = CURRICULUM_UNITS.find((u) => u.unitNumber === unit.unitNumber - 1);
    return prev ? countCoreDone(prev) >= getUnitLevels(prev).length : false;
  };

  const scrollToStage = (stageIdx: number) => {
    audioEngine.playClick();
    if (!scrollRef.current) return;
    const targetX = stageIdx * scrollRef.current.clientWidth;
    scrollRef.current.scrollTo({ left: targetX, behavior: 'smooth' });
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#E6F2F8]">
      {/* Top Floating HUD (Respects iPad Status Bar & Safe Area!) */}
      <div
        className="pointer-events-none absolute right-6 left-6 z-30 flex items-center justify-between"
        style={{ top: 'max(30px, calc(env(safe-area-inset-top) + 10px))' }}
      >
        {/* Top-Left: Back to Today Home + Learner Switcher + Parental Gate */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onBackHome();
            }}
            className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white text-[#3E3A35] shadow-md"
            title="返回今日主页"
            aria-label="返回今日主页"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={onSwitchUser}
            className="jelly-btn flex h-13 items-center gap-2 rounded-full border-4 border-white bg-[#FFF8E1] px-4 text-sm font-black text-[#3E3A35] shadow-md"
            title="切换学习用户"
          >
            <span className="text-xl">{profileAvatar}</span>
            <span className="max-w-[90px] truncate">{profileName}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onOpenParentGate();
            }}
            className="jelly-btn flex h-13 items-center gap-2 rounded-full border-4 border-white bg-white/90 px-4 text-sm font-extrabold text-[#7A7267] shadow-md"
            title="Parent Portal"
          >
            <Shield className="h-5 w-5 text-[#4FC3F7]" />
            <span className="hidden sm:inline">Parents</span>
          </button>
        </div>

        {/* Center: Stage Quick Jump Pills */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border-4 border-white bg-white/85 p-1.5 shadow-md backdrop-blur-sm">
          {STAGES.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => scrollToStage(idx)}
              className="jelly-btn flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-black text-white shadow-sm"
              style={{ backgroundColor: st.color }}
            >
              <span>L{st.id}</span>
            </button>
          ))}
        </div>

        {/* Top-Right: Stars + BGM Toggle */}
        <div className="pointer-events-auto flex items-center gap-3">
          <div className="flex h-13 items-center gap-2 rounded-full border-4 border-white bg-[#FFF8E1] px-4 text-xl font-black text-[#3E3A35] shadow-md">
            <span>⭐</span>
            <span>{stars}</span>
          </div>
          <button
            type="button"
            onClick={() => audioEngine.nextBgmTrack()}
            className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white/90 text-[#4FC3F7] shadow-md"
            title="Switch Music Track"
            aria-label="Next song"
          >
            <SkipForward className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={onToggleBgm}
            className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white/90 text-[#FF8A65] shadow-md"
            aria-label="Toggle music"
          >
            {bgmEnabled ? <Volume2 className="h-6 w-6" /> : <VolumeX className="h-6 w-6 text-[#9E9E9E]" />}
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onOpenSettings();
            }}
            className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white/90 text-[#5C544B] shadow-md"
            title="设置与离线资源下载"
            aria-label="Settings"
          >
            <Settings className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Storybook Island World */}
      <div
        ref={scrollRef}
        className="no-scrollbar flex h-full w-full flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
      >
        {STAGES.map((stage) => {
          const stageUnits = CURRICULUM_UNITS.filter((u) => u.stage === stage.id);
          return (
            <section
              key={stage.id}
              className="relative flex h-full w-full min-w-full flex-shrink-0 snap-center flex-col justify-center overflow-hidden px-12 pt-24 pb-24"
            >
              <SceneBackdrop zone={stage.zone} />

              <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col">
                {/* Stage Banner */}
                <div className="mb-8 flex items-center justify-center sm:justify-start">
                  <span
                    className="rounded-full border-4 border-white px-6 py-1.5 text-lg font-black text-white shadow-lg"
                    style={{ backgroundColor: stage.color }}
                  >
                    {stage.name}
                  </span>
                </div>

                {/* Balanced Symmetrical 3x2 Island Grid filling full iPad landscape */}
                <div className="grid grid-cols-3 gap-x-10 gap-y-10">
                  {stageUnits.map((unit, idx) => {
                    const doneCount = countCoreDone(unit);
                    const unlocked = isUnitUnlocked(unit);
                    const isCurrent = unit.id === currentUnitId;
                    const offsetY = idx % 2 === 1 ? 'translate-y-2' : '-translate-y-2';

                    return (
                      <div key={unit.id} className={`relative flex flex-col items-center ${offsetY}`}>
                        {/* Pipi stands next to the active recommended unit */}
                        {isCurrent && (
                          <div className="pointer-events-none absolute -top-9 left-2 z-20">
                            <PipiMascot mood="happy" size={78} />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.unlock();
                            if (!unlocked) {
                              audioEngine.playGentleBoing();
                              audioEngine.speak('Finish the island before this, or ask parents to unlock!');
                              return;
                            }
                            audioEngine.playPop();
                            onSelectUnit(unit);
                          }}
                          className={`jelly-btn relative flex h-36 w-full max-w-[260px] flex-col items-center justify-center rounded-[2.2rem] border-6 shadow-xl transition-all ${
                            unlocked
                              ? isCurrent
                                ? 'border-[#FFD54F] bg-white animate-breathe ring-6 ring-[#FFD54F]/40'
                                : 'border-white bg-white/95'
                              : 'border-white/60 bg-white/55 opacity-75'
                          }`}
                        >
                          {/* Unit Number Pill */}
                          <span
                            className="absolute -top-3.5 left-4 rounded-full border-2 border-white px-2.5 py-0.5 text-xs font-black text-white shadow"
                            style={{ backgroundColor: unlocked ? unit.themeColor : '#9E9E9E' }}
                          >
                            #{unit.unitNumber}
                          </span>

                          {!unlocked ? (
                            <Lock className="h-10 w-10 text-[#9E9E9E]" />
                          ) : (
                            <span className="text-5xl drop-shadow-sm">{unit.icon}</span>
                          )}

                          <span className="mt-1.5 text-base font-black text-[#3E3A35]">
                            {unit.title}
                          </span>

                          {/* Dynamic micro-loop progress dots matching this unit's exact levels (4 or 5) */}
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {getUnitLevels(unit).map((lvl, dot) => (
                              <span
                                key={lvl}
                                className={`h-2.5 w-2.5 rounded-full ${
                                  dot < doneCount ? 'bg-[#FFD54F]' : 'bg-[#E0D8CC]'
                                }`}
                              />
                            ))}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Floating Navigation Dock (Respects iPad Home Indicator Safe Area) */}
      <div
        className="pointer-events-none absolute right-6 left-6 z-30 flex items-end justify-between"
        style={{ bottom: 'max(24px, calc(env(safe-area-inset-bottom) + 10px))' }}
      >
        {/* Bottom-Left: My Treehouse */}
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playPop();
            onOpenTreehouse();
          }}
          className="pointer-events-auto jelly-btn relative flex h-20 items-center gap-3 rounded-full border-4 border-white bg-[#81C784] px-6 text-xl font-black text-white shadow-xl"
        >
          <Trees className="h-8 w-8" />
          <span>Treehouse</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFD54F] text-sm font-black text-[#3E3A35]">
            {unlockedRewardsCount}
          </span>
        </button>

        {/* Bottom-Center: Primary 1-Tap "Continue Today's Adventure" Hero Button */}
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playPop();
            onContinueToday(resumeUnit, resumeLevel);
          }}
          className="pointer-events-auto jelly-btn flex h-20 items-center gap-3 rounded-full border-6 border-white bg-[#FFD54F] px-8 text-xl font-black text-[#3E3A35] shadow-2xl animate-breathe"
        >
          <span className="text-3xl">{resumeUnit.icon}</span>
          <Play className="h-6 w-6 fill-current text-[#FF7043]" />
          <span>{resumeUnit.title}</span>
        </button>

        {/* Bottom-Right: Song & Chant Box */}
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playPop();
            onOpenSongBox();
          }}
          className="pointer-events-auto jelly-btn flex h-20 items-center gap-3 rounded-full border-4 border-white bg-[#FF8A65] px-6 text-xl font-black text-white shadow-xl"
        >
          <Music className="h-8 w-8" />
          <span>Songs</span>
        </button>
      </div>
    </div>
  );
};
