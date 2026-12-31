import { useState, useEffect, useCallback } from 'react';
import { LevelType } from '../data/curriculum';

export interface VoiceRecordingItem {
  id: string;
  unitId: string;
  unitTitle: string;
  sentence: string;
  emoji: string;
  audioDataUrl: string | null;
  createdAt: string;
}

export interface PlacedSticker {
  id: string;
  rewardId: string;
  emoji: string;
  word: string;
  x: number; // percentage 10..90
  y: number; // percentage 15..85
}

export interface AppSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  voiceStyle: 'child' | 'teacher';
  preferredVoiceName: string; // 'auto' or specific SpeechSynthesisVoice.name
  sessionLimitMinutes: 10 | 15 | 20;
  eyeCareEnabled: boolean;
  demoUnlockAll: boolean; // Allows previewing all 24 units easily
}

export interface PersistedState {
  completedLevels: Record<string, LevelType[]>; // unitId -> completed level types
  stars: number;
  wordMastery: Record<string, number>; // word -> exposure/success count
  speakCount: number;
  totalMinutes: number;
  unlockedRewards: string[];
  placedStickers: PlacedSticker[];
  recordings: VoiceRecordingItem[];
  settings: AppSettings;
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  createdAt: string;
  data: PersistedState;
}

interface MultiProfileStore {
  profiles: UserProfile[];
}

const LEGACY_STORAGE_KEY = 'pipis_english_island_v1';
const STORAGE_KEY = 'pipis_english_island_profiles_v2';

function createFreshState(): PersistedState {
  return {
    completedLevels: {},
    stars: 0,
    wordMastery: {},
    speakCount: 0,
    totalMinutes: 0,
    unlockedRewards: ['rew-sun-flag'],
    placedStickers: [],
    recordings: [],
    settings: {
      bgmEnabled: true,
      sfxEnabled: true,
      voiceStyle: 'child',
      preferredVoiceName: 'auto',
      sessionLimitMinutes: 15,
      eyeCareEnabled: true,
      demoUnlockAll: true,
    },
  };
}

const FALLBACK_STATE = createFreshState();

function loadProfilesStore(): MultiProfileStore {
  try {
    // Automatically purge legacy test cache data
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { profiles: [] };
    const parsed = JSON.parse(raw) as Partial<MultiProfileStore>;
    const profiles = (parsed.profiles || []).map((p) => ({
      ...p,
      data: {
        ...createFreshState(),
        ...(p.data || {}),
        settings: {
          ...createFreshState().settings,
          ...(p.data?.settings || {}),
        },
      },
    }));
    return { profiles };
  } catch {
    return { profiles: [] };
  }
}

export function useAppStore() {
  const [store, setStore] = useState<MultiProfileStore>(loadProfilesStore);
  // Always start with activeProfileId = null so every launch prompts user selection!
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      try {
        const trimmed: MultiProfileStore = {
          profiles: store.profiles.map((p) => ({
            ...p,
            data: { ...p.data, recordings: p.data.recordings.slice(0, 6) },
          })),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // ignore quota errors
      }
    }
  }, [store]);

  const activeProfile = store.profiles.find((p) => p.id === activeProfileId) || null;
  const state: PersistedState = activeProfile ? activeProfile.data : FALLBACK_STATE;

  const updateActiveData = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      if (!activeProfileId) return;
      setStore((prevStore) => ({
        profiles: prevStore.profiles.map((p) =>
          p.id === activeProfileId ? { ...p, data: updater(p.data) } : p
        ),
      }));
    },
    [activeProfileId]
  );

  const createProfile = useCallback((name: string, avatar: string): UserProfile => {
    const newProfile: UserProfile = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      avatar,
      createdAt: new Date().toLocaleDateString(),
      data: createFreshState(),
    };
    setStore((prev) => ({ profiles: [...prev.profiles, newProfile] }));
    setActiveProfileId(newProfile.id);
    return newProfile;
  }, []);

  const selectProfile = useCallback((id: string) => {
    setActiveProfileId(id);
  }, []);

  const deleteProfile = useCallback(
    (id: string) => {
      setStore((prev) => ({
        profiles: prev.profiles.filter((p) => p.id !== id),
      }));
      if (activeProfileId === id) {
        setActiveProfileId(null);
      }
    },
    [activeProfileId]
  );

  const clearProfileData = useCallback((id: string) => {
    setStore((prev) => ({
      profiles: prev.profiles.map((p) =>
        p.id === id ? { ...p, data: createFreshState() } : p
      ),
    }));
  }, []);

  const logoutProfile = useCallback(() => {
    setActiveProfileId(null);
  }, []);

  const completeLevel = useCallback(
    (unitId: string, level: LevelType, rewardId?: string) => {
      updateActiveData((prev) => {
        const existing = prev.completedLevels[unitId] || [];
        const nextLevels = existing.includes(level) ? existing : [...existing, level];
        const nextRewards =
          rewardId && !prev.unlockedRewards.includes(rewardId)
            ? [...prev.unlockedRewards, rewardId]
            : prev.unlockedRewards;
        return {
          ...prev,
          completedLevels: {
            ...prev.completedLevels,
            [unitId]: nextLevels,
          },
          stars: prev.stars + (existing.includes(level) ? 1 : 3),
          unlockedRewards: nextRewards,
        };
      });
    },
    [updateActiveData]
  );

  const recordWordExposure = useCallback(
    (word: string, isSpoken = false) => {
      updateActiveData((prev) => ({
        ...prev,
        wordMastery: {
          ...prev.wordMastery,
          [word]: (prev.wordMastery[word] || 0) + 1,
        },
        speakCount: prev.speakCount + (isSpoken ? 1 : 0),
      }));
    },
    [updateActiveData]
  );

  const addLearningMinutes = useCallback(
    (mins: number) => {
      updateActiveData((prev) => ({
        ...prev,
        totalMinutes: prev.totalMinutes + mins,
      }));
    },
    [updateActiveData]
  );

  const addVoiceRecording = useCallback(
    (item: Omit<VoiceRecordingItem, 'id' | 'createdAt'>) => {
      updateActiveData((prev) => ({
        ...prev,
        recordings: [
          {
            ...item,
            id: `rec-${Date.now()}`,
            createdAt: new Date().toLocaleString(),
          },
          ...prev.recordings,
        ].slice(0, 15),
      }));
    },
    [updateActiveData]
  );

  const placeOrMoveSticker = useCallback(
    (sticker: PlacedSticker) => {
      updateActiveData((prev) => {
        const exists = prev.placedStickers.some((s) => s.id === sticker.id);
        return {
          ...prev,
          placedStickers: exists
            ? prev.placedStickers.map((s) => (s.id === sticker.id ? sticker : s))
            : [...prev.placedStickers, sticker],
        };
      });
    },
    [updateActiveData]
  );

  const removeSticker = useCallback(
    (id: string) => {
      updateActiveData((prev) => ({
        ...prev,
        placedStickers: prev.placedStickers.filter((s) => s.id !== id),
      }));
    },
    [updateActiveData]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      updateActiveData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      }));
    },
    [updateActiveData]
  );

  const resetProgress = useCallback(() => {
    updateActiveData(() => createFreshState());
  }, [updateActiveData]);

  return {
    profiles: store.profiles,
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
  };
}
