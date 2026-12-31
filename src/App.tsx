import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CURRICULUM_UNITS, CurriculumUnit, LevelType } from './data/curriculum';
import { useAppStore } from './store/useAppStore';
import { audioEngine } from './engine/audioEngine';
import { HomeMap } from './components/HomeMap';
import { ProfileSelector } from './components/ProfileSelector';
import { UnitPathView } from './components/UnitPathView';
import { TreehouseView } from './components/TreehouseView';
import { SongBoxView } from './components/SongBoxView';
import { ParentalGate } from './components/ParentalGate';
import { ParentPortal } from './components/ParentPortal';
import { SettingsModal } from './components/SettingsModal';
import { SleepOverlay } from './components/SleepOverlay';
import { ImmerseGame } from './components/games/ImmerseGame';
import { PlayGame } from './components/games/PlayGame';
import { SpeakGame } from './components/games/SpeakGame';
import { VoiceVolumeGame } from './components/games/VoiceVolumeGame';
import { ApplyGame } from './components/games/ApplyGame';
import { UnitCelebration } from './components/games/UnitCelebration';

type ScreenState =
  | { view: 'splash' }
  | { view: 'map' }
  | { view: 'unit'; unit: CurriculumUnit }
  | { view: 'game'; unit: CurriculumUnit; level: LevelType }
  | { view: 'celebration'; unit: CurriculumUnit; level: LevelType; unlockedReward: boolean }
  | { view: 'treehouse' }
  | { view: 'songbox' }
  | { view: 'parent' };

const LEVEL_ORDER: LevelType[] = ['immerse', 'play', 'speak', 'volume', 'apply'];
const LEVEL_NAMES: Record<LevelType, string> = {
  immerse: 'Story & Song',
  play: 'Play & Find',
  speak: 'Magic Voice',
  volume: 'Volume Magic',
  apply: 'My Comic',
};

export function App() {
  const {
    profiles,
    activeProfile,
    state,
    createProfile,
    selectProfile,
    deleteProfile,
    clearProfileData,
    logoutProfile,
    completeLevel,
    recordWordExposure,
    addLearningMinutes,
    addVoiceRecording,
    placeOrMoveSticker,
    removeSticker,
    updateSettings,
    resetProgress,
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

  // Switch BGM musical mood based on active screen
  useEffect(() => {
    if (screen.view === 'game') {
      audioEngine.setBgmScene('game');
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
    setScreen({ view: 'map' });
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

  const handleFinishLevel = (unit: CurriculumUnit, level: LevelType) => {
    const unlockedReward = level === 'apply';
    completeLevel(unit.id, level, unlockedReward ? unit.reward.id : undefined);
    setScreen({ view: 'celebration', unit, level, unlockedReward });
  };

  const handleCelebrationContinue = (unit: CurriculumUnit, level: LevelType) => {
    const idx = LEVEL_ORDER.indexOf(level);
    if (idx >= 0 && idx < LEVEL_ORDER.length - 1) {
      setScreen({ view: 'game', unit, level: LEVEL_ORDER[idx + 1] });
    } else {
      setScreen({ view: 'map' });
    }
  };

  return (
    <div className="storybook-paper relative h-[100dvh] w-[100vw] overflow-hidden">
      {/* Startup User Profile Selector (First-time create OR Choose learner to continue!) */}
      {(screen.view === 'splash' || !activeProfile) && (
        <ProfileSelector
          profiles={profiles}
          onSelect={(p) => handleEnterWithProfile(p)}
          onCreate={(name, avatar) => createProfile(name, avatar)}
          onClearData={(id) => clearProfileData(id)}
          onDelete={(id) => deleteProfile(id)}
          onOpenSettings={() => setShowSettingsModal(true)}
        />
      )}

      {/* Home Island Map */}
      {screen.view === 'map' && activeProfile && (
        <HomeMap
          profileName={activeProfile.name}
          profileAvatar={activeProfile.avatar}
          completedLevels={state.completedLevels}
          stars={state.stars}
          unlockedRewardsCount={state.unlockedRewards.length}
          bgmEnabled={state.settings.bgmEnabled}
          demoUnlockAll={state.settings.demoUnlockAll}
          onToggleBgm={() => updateSettings({ bgmEnabled: !state.settings.bgmEnabled })}
          onSelectUnit={(unit) => setScreen({ view: 'unit', unit })}
          onOpenTreehouse={() => setScreen({ view: 'treehouse' })}
          onOpenSongBox={() => setScreen({ view: 'songbox' })}
          onOpenParentGate={() => setShowParentGate(true)}
          onOpenSettings={() => setShowSettingsModal(true)}
          onSwitchUser={handleSwitchUser}
        />
      )}

      {/* Unit 4-Level Bubble Path */}
      {screen.view === 'unit' && (
        <UnitPathView
          unit={screen.unit}
          completedLevels={state.completedLevels[screen.unit.id] || []}
          onBack={() => setScreen({ view: 'map' })}
          onStartLevel={(level) => setScreen({ view: 'game', unit: screen.unit, level })}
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
                Tap again to exit
              </span>
            )}
          </div>

          {screen.level === 'immerse' && (
            <ImmerseGame
              unit={screen.unit}
              onWordExposure={(w) => recordWordExposure(w, false)}
              onComplete={() => handleFinishLevel(screen.unit, 'immerse')}
            />
          )}
          {screen.level === 'play' && (
            <PlayGame
              unit={screen.unit}
              onWordExposure={(w) => recordWordExposure(w, false)}
              onComplete={() => handleFinishLevel(screen.unit, 'play')}
            />
          )}
          {screen.level === 'speak' && (
            <SpeakGame
              unit={screen.unit}
              onWordSpoken={(w) => recordWordExposure(w, true)}
              onComplete={() => handleFinishLevel(screen.unit, 'speak')}
            />
          )}
          {screen.level === 'volume' && (
            <VoiceVolumeGame
              unit={screen.unit}
              onWordSpoken={(w) => recordWordExposure(w, true)}
              onComplete={() => handleFinishLevel(screen.unit, 'volume')}
            />
          )}
          {screen.level === 'apply' && (
            <ApplyGame
              unit={screen.unit}
              onWordSpoken={(w) => recordWordExposure(w, true)}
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
          onGoMap={() => setScreen({ view: 'map' })}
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
          onBack={() => setScreen({ view: 'map' })}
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
          onTriggerSleepPreview={() => {
            setScreen({ view: 'map' });
            setShowSleepOverlay(true);
          }}
          onClose={() => setScreen({ view: 'map' })}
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
