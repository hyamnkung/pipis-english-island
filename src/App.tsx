import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CurriculumUnit, LevelType, getUnitLevels } from './data/curriculum';
import { useAppStore } from './store/useAppStore';
import { audioEngine } from './engine/audioEngine';
import { ChildHomeHub } from './components/ChildHomeHub';
import { ProfileSelector } from './components/ProfileSelector';
import { ParentalGate } from './components/ParentalGate';
import { SleepOverlay } from './components/SleepOverlay';

// Code-split secondary views & learning stages so the child's initial iPad bundle stays fast & lightweight!
const HomeMap = lazy(() => import('./components/HomeMap').then((m) => ({ default: m.HomeMap })));
const UnitPathView = lazy(() =>
  import('./components/UnitPathView').then((m) => ({ default: m.UnitPathView }))
);
const TreehouseView = lazy(() =>
  import('./components/TreehouseView').then((m) => ({ default: m.TreehouseView }))
);
const SongBoxView = lazy(() =>
  import('./components/SongBoxView').then((m) => ({ default: m.SongBoxView }))
);
const ParentPortal = lazy(() =>
  import('./components/ParentPortal').then((m) => ({ default: m.ParentPortal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const ImmerseGame = lazy(() =>
  import('./components/games/ImmerseGame').then((m) => ({ default: m.ImmerseGame }))
);
const PlayGame = lazy(() =>
  import('./components/games/PlayGame').then((m) => ({ default: m.PlayGame }))
);
const RhythmGame = lazy(() =>
  import('./components/games/RhythmGame').then((m) => ({ default: m.RhythmGame }))
);
const RhymeGame = lazy(() =>
  import('./components/games/RhymeGame').then((m) => ({ default: m.RhymeGame }))
);
const SpeakGame = lazy(() =>
  import('./components/games/SpeakGame').then((m) => ({ default: m.SpeakGame }))
);
const VoiceVolumeGame = lazy(() =>
  import('./components/games/VoiceVolumeGame').then((m) => ({ default: m.VoiceVolumeGame }))
);
const ApplyGame = lazy(() =>
  import('./components/games/ApplyGame').then((m) => ({ default: m.ApplyGame }))
);
const UnitCelebration = lazy(() =>
  import('./components/games/UnitCelebration').then((m) => ({ default: m.UnitCelebration }))
);

const StageLoadingFallback: React.FC = () => (
  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#FFFDF7]">
    <div className="flex h-20 w-20 items-center justify-center rounded-full border-6 border-white bg-[#FFF3E0] text-4xl shadow-lg">
      🦊
    </div>
  </div>
);

type ScreenState =
  | { view: 'splash' }
  | { view: 'home' }
  | { view: 'map' }
  | { view: 'unit'; unit: CurriculumUnit }
  | { view: 'game'; unit: CurriculumUnit; level: LevelType }
  | { view: 'celebration'; unit: CurriculumUnit; level: LevelType; unlockedReward: boolean }
  | { view: 'treehouse' }
  | { view: 'songbox' }
  | { view: 'parent' };

const LEVEL_NAMES: Record<LevelType, string> = {
  immerse: 'Story & Song',
  play: 'Play & Find',
  rhythm: 'Syllable Rhythm',
  rhyme: 'Rhyme Match',
  speak: 'Magic Voice',
  volume: 'Volume Magic',
  apply: 'Role-Play Theater',
};

export function App() {
  const {
    profiles,
    activeProfile,
    state,
    storageError,
    createProfile,
    selectProfile,
    deleteProfile,
    clearProfileData,
    logoutProfile,
    setLastVisited,
    completeLevel,
    logLearningEvent,
    addLearningMinutes,
    addVoiceRecording,
    placeOrMoveSticker,
    removeSticker,
    updateSettings,
    resetProgress,
    exportBackupJson,
    importBackupJson,
  } = useAppStore();

  const [screen, setScreen] = useState<ScreenState>({ view: 'splash' });
  const [showParentGate, setShowParentGate] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSleepOverlay, setShowSleepOverlay] = useState(false);
  const [exitTapHint, setExitTapHint] = useState(false);
  const sessionMinutesRef = useRef(0);

  // Sync audio engine settings
  useEffect(() => {
    audioEngine.setBgmEnabled(state.settings.bgmEnabled);
    audioEngine.setSfxEnabled(state.settings.sfxEnabled);
    audioEngine.setVoiceConfig(state.settings.voiceStyle, state.settings.preferredVoiceName);
  }, [
    state.settings.bgmEnabled,
    state.settings.sfxEnabled,
    state.settings.voiceStyle,
    state.settings.preferredVoiceName,
  ]);

  // Switch BGM musical mood: light music on Home/Map/Treehouse, QUIET focus during learning games!
  useEffect(() => {
    if (screen.view === 'game' || screen.view === 'parent') {
      audioEngine.setBgmScene('quiet');
    } else if (screen.view === 'treehouse') {
      audioEngine.setBgmScene('treehouse');
    } else {
      audioEngine.setBgmScene('island');
    }
  }, [screen.view]);

  // Session eye-care timer (ticks every 60 seconds while in child mode)
  useEffect(() => {
    if (screen.view === 'splash' || screen.view === 'parent' || showSleepOverlay) return;
    const timer = window.setInterval(() => {
      sessionMinutesRef.current += 1;
      addLearningMinutes(1);
      if (
        state.settings.eyeCareEnabled &&
        sessionMinutesRef.current >= state.settings.sessionLimitMinutes
      ) {
        setShowSleepOverlay(true);
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, [screen.view, showSleepOverlay, state.settings.eyeCareEnabled, state.settings.sessionLimitMinutes, addLearningMinutes]);

  const handleEnterWithProfile = (profile: { id: string; data: { settings: { bgmEnabled: boolean } } }) => {
    selectProfile(profile.id);
    audioEngine.unlock();
    if (profile.data.settings.bgmEnabled) audioEngine.startBgm();
    audioEngine.playFanfare();
    audioEngine.speak("Welcome to Pipi's English Island! Let's play!");
    setScreen({ view: 'home' });
  };

  const handleSwitchUser = () => {
    audioEngine.playClick();
    audioEngine.stopSpeech();
    logoutProfile();
    setScreen({ view: 'splash' });
  };

  // Double-tap safe exit inside games (prevents 4-5yo accidental taps)
  const handleSafeExitGame = (unit: CurriculumUnit) => {
    if (!exitTapHint) {
      audioEngine.playClick();
      setExitTapHint(true);
      setTimeout(() => setExitTapHint(false), 2200);
    } else {
      setExitTapHint(false);
      audioEngine.stopSpeech();
      setScreen({ view: 'unit', unit });
    }
  };

  const handleStartLevel = (unit: CurriculumUnit, level: LevelType) => {
    setLastVisited(unit.id, level);
    audioEngine.playStoryEnterStinger();
    setScreen({ view: 'game', unit, level });
  };

  const handleFinishLevel = (unit: CurriculumUnit, level: LevelType) => {
    const core = getUnitLevels(unit);
    const unlockedReward = level === core[core.length - 1];
    completeLevel(unit.id, level, unlockedReward ? unit.reward.id : undefined);
    setScreen({ view: 'celebration', unit, level, unlockedReward });
  };

  const handleCelebrationContinue = (unit: CurriculumUnit, level: LevelType) => {
    const order = getUnitLevels(unit);
    const idx = order.indexOf(level);
    if (idx >= 0 && idx < order.length - 1) {
      handleStartLevel(unit, order[idx + 1]);
    } else {
      setScreen({ view: 'map' });
    }
  };

  return (
    <div
      className={`storybook-paper relative h-[100dvh] w-[100vw] overflow-hidden ${
        state.settings.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Explicit Local Storage Error Banner (Never Silently Drop Progress!) */}
      {storageError && (
        <div className="fixed top-2 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#D32F2F] px-5 py-2 text-xs font-black text-white shadow-xl">
          ⚠️ {storageError}
        </div>
      )}

      {/* Startup User Profile Selector (First-time create OR Choose learner to continue!) */}
      {(screen.view === 'splash' || !activeProfile) && (
        <ProfileSelector
          profiles={profiles}
          onSelect={(p) => handleEnterWithProfile(p)}
          onCreate={(name, avatar) => createProfile(name, avatar)}
          onOpenSettings={() => setShowSettingsModal(true)}
        />
      )}

      {/* Focused Minimalist 3-Entrance Child Home Hub */}
      {screen.view === 'home' && activeProfile && (
        <ChildHomeHub
          profileName={activeProfile.name}
          profileAvatar={activeProfile.avatar}
          completedLevels={state.completedLevels}
          lastVisited={state.lastVisited}
          stars={state.stars}
          unlockedRewardsCount={state.unlockedRewards.length}
          onContinueToday={(unit, level) => handleStartLevel(unit, level)}
          onOpenExploreMap={() => setScreen({ view: 'map' })}
          onOpenTreehouse={() => setScreen({ view: 'treehouse' })}
          onOpenParentGate={() => setShowParentGate(true)}
          onOpenSettings={() => setShowSettingsModal(true)}
          onSwitchUser={handleSwitchUser}
        />
      )}

      {/* Full 24-Unit Free Exploration Island Map */}
      <Suspense fallback={<StageLoadingFallback />}>
      {screen.view === 'map' && activeProfile && (
        <HomeMap
          profileName={activeProfile.name}
          profileAvatar={activeProfile.avatar}
          completedLevels={state.completedLevels}
          lastVisited={state.lastVisited}
          stars={state.stars}
          unlockedRewardsCount={state.unlockedRewards.length}
          bgmEnabled={state.settings.bgmEnabled}
          demoUnlockAll={state.settings.demoUnlockAll}
          onToggleBgm={() => updateSettings({ bgmEnabled: !state.settings.bgmEnabled })}
          onSelectUnit={(unit) => setScreen({ view: 'unit', unit })}
          onContinueToday={(unit, level) => handleStartLevel(unit, level)}
          onOpenTreehouse={() => setScreen({ view: 'treehouse' })}
          onOpenSongBox={() => setScreen({ view: 'songbox' })}
          onOpenParentGate={() => setShowParentGate(true)}
          onOpenSettings={() => setShowSettingsModal(true)}
          onBackHome={() => setScreen({ view: 'home' })}
          onSwitchUser={handleSwitchUser}
        />
      )}

      {/* Unit Bubble Path */}
      {screen.view === 'unit' && (
        <UnitPathView
          unit={screen.unit}
          completedLevels={state.completedLevels[screen.unit.id] || []}
          onBack={() => setScreen({ view: 'map' })}
          onStartLevel={(level) => handleStartLevel(screen.unit, level)}
        />
      )}

      {/* Active Game Wrapper with Safe Double-Tap Back Button */}
      {screen.view === 'game' && (
        <div className="relative h-full w-full">
          <div
            className="absolute left-6 z-30 flex items-center gap-2"
            style={{ top: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
          >
            <button
              type="button"
              onClick={() => handleSafeExitGame(screen.unit)}
              className="jelly-btn flex h-13 w-13 items-center justify-center rounded-full border-4 border-white bg-white/90 text-[#3E3A35] shadow-md"
              aria-label="Back to Unit Path"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            {exitTapHint && (
              <span className="rounded-full bg-[#3E3A35]/85 px-3.5 py-1 text-xs font-bold text-white animate-pop-in">
                再点一次返回
              </span>
            )}
          </div>

          {screen.level === 'immerse' && (
            <ImmerseGame
              unit={screen.unit}
              onWordExposure={(w) => logLearningEvent(screen.unit.id, 'immerse', w, 'heard')}
              onComplete={() => handleFinishLevel(screen.unit, 'immerse')}
            />
          )}
          {screen.level === 'play' && (
            <PlayGame
              unit={screen.unit}
              wordMastery={state.wordMastery}
              learningEvents={state.learningEvents}
              onLogEvent={(w, kind) => logLearningEvent(screen.unit.id, 'play', w, kind)}
              onComplete={() => handleFinishLevel(screen.unit, 'play')}
            />
          )}
          {screen.level === 'rhythm' && (
            <RhythmGame
              unit={screen.unit}
              onLogEvent={(w, kind) => logLearningEvent(screen.unit.id, 'rhythm', w, kind)}
              onComplete={() => handleFinishLevel(screen.unit, 'rhythm')}
            />
          )}
          {screen.level === 'rhyme' && (
            <RhymeGame
              unit={screen.unit}
              onLogEvent={(w, kind) => logLearningEvent(screen.unit.id, 'rhyme', w, kind)}
              onComplete={() => handleFinishLevel(screen.unit, 'rhyme')}
            />
          )}
          {screen.level === 'speak' && (
            <SpeakGame
              unit={screen.unit}
              onLogEvent={(w, kind) => logLearningEvent(screen.unit.id, 'speak', w, kind)}
              onComplete={() => handleFinishLevel(screen.unit, 'speak')}
            />
          )}
          {screen.level === 'volume' && (
            <VoiceVolumeGame
              unit={screen.unit}
              onLogEvent={(w, kind) => logLearningEvent(screen.unit.id, 'volume', w, kind)}
              onComplete={() => handleFinishLevel(screen.unit, 'volume')}
            />
          )}
          {screen.level === 'apply' && (
            <ApplyGame
              unit={screen.unit}
              onLogEvent={(w, kind) => logLearningEvent(screen.unit.id, 'apply', w, kind)}
              onSaveRecording={addVoiceRecording}
              onComplete={() => handleFinishLevel(screen.unit, 'apply')}
            />
          )}
        </div>
      )}

      {/* Celebration Screen */}
      {screen.view === 'celebration' && (
        <UnitCelebration
          unit={screen.unit}
          levelCompleted={LEVEL_NAMES[screen.level]}
          unlockedReward={screen.unlockedReward}
          onGoMap={() => setScreen({ view: 'home' })}
          onGoTreehouse={() => setScreen({ view: 'treehouse' })}
          onContinue={() => handleCelebrationContinue(screen.unit, screen.level)}
        />
      )}

      {/* Treehouse */}
      {screen.view === 'treehouse' && (
        <TreehouseView
          unlockedRewards={state.unlockedRewards}
          placedStickers={state.placedStickers}
          onPlaceSticker={placeOrMoveSticker}
          onRemoveSticker={removeSticker}
          onBack={() => setScreen({ view: 'home' })}
        />
      )}

      {/* Song & Chant Box */}
      {screen.view === 'songbox' && (
        <SongBoxView onBack={() => setScreen({ view: 'map' })} />
      )}

      {/* Parent Portal */}
      {screen.view === 'parent' && activeProfile && (
        <ParentPortal
          profiles={profiles}
          activeProfileId={activeProfile.id}
          profileName={activeProfile.name}
          profileAvatar={activeProfile.avatar}
          state={state}
          onUpdateSettings={updateSettings}
          onResetProgress={resetProgress}
          onClearProfileData={(id) => clearProfileData(id)}
          onDeleteProfile={(id) => {
            deleteProfile(id);
            if (id === activeProfile.id) {
              setScreen({ view: 'splash' });
            }
          }}
          onExportBackup={exportBackupJson}
          onImportBackup={importBackupJson}
          onTriggerSleepPreview={() => {
            setScreen({ view: 'map' });
            setShowSleepOverlay(true);
          }}
          onClose={() => setScreen({ view: 'home' })}
        />
      )}

      {/* Settings & Offline Resource Status Modal */}
      {showSettingsModal && (
        <SettingsModal
          settings={state.settings}
          onUpdateSettings={activeProfile ? updateSettings : undefined}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
      </Suspense>

      {/* Parental Gate Modal */}
      {showParentGate && (
        <ParentalGate
          onPass={() => {
            setShowParentGate(false);
            setScreen({ view: 'parent' });
          }}
          onCancel={() => setShowParentGate(false)}
        />
      )}

      {/* Anti-Addiction Gentle Bedtime Sleep Overlay */}
      {showSleepOverlay && (
        <SleepOverlay
          onWakeUp={() => {
            sessionMinutesRef.current = 0;
            setShowSleepOverlay(false);
            if (state.settings.bgmEnabled) audioEngine.startBgm();
          }}
        />
      )}
    </div>
  );
}

export default App;
