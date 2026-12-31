import { useState, useEffect, useCallback } from 'react';
import { LevelType } from '../data/curriculum';
import { deleteRecordingBlobs } from '../engine/mediaDb';

export type LearningEventKind =
  | 'heard'
  | 'identified_independent'
  | 'identified_with_hint'
  | 'directive_completed'
  | 'chunk_understood'
  | 'rhythm_clap'
  | 'rhyme_matched'
  | 'turn_taken'
  | 'transfer_passed'
  | 'voice_attempt'
  | 'voice_recognized'
  | 'recording_saved';

export interface LearningEvent {
  ts: number; // Unix timestamp ms
  unitId: string;
  level: LevelType;
  word: string;
  kind: LearningEventKind;
}

export interface SceneItemSnapshot {
  id: string;
  emoji: string;
  word: string;
  x: number;
  y: number;
}

export interface VoiceRecordingItem {
  id: string;
  unitId: string;
  unitTitle: string;
  panel1Question?: string;
  sentence: string;
  emoji: string;
  hasAudio: boolean;
  audioBlobKey?: string; // Stored as binary Blob in IndexedDB
  audioDataUrl?: string | null; // Legacy fallback only
  sceneItems?: SceneItemSnapshot[]; // Preserves child's full custom scene layout!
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
  reducedMotion: boolean;
  voiceStyle: 'child' | 'teacher';
  preferredVoiceName: string; // 'auto' or specific SpeechSynthesisVoice.name
  sessionLimitMinutes: 10 | 15 | 20;
  eyeCareEnabled: boolean;
  demoUnlockAll: boolean;
}

export interface PersistedState {
  completedLevels: Record<string, LevelType[]>;
  lastVisited?: { unitId: string; level: LevelType };
  stars: number;
  wordMastery: Record<string, number>; // word -> exposure count
  speakCount: number; // Honest count: ONLY genuine voice attempts / recognized speech / real recordings!
  totalMinutes: number;
  learningEvents: LearningEvent[];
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
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    completedLevels: {},
    lastVisited: undefined,
    stars: 0,
    wordMastery: {},
    speakCount: 0,
    totalMinutes: 0,
    learningEvents: [],
    unlockedRewards: ['rew-sun-flag'],
    placedStickers: [],
    recordings: [],
    settings: {
      bgmEnabled: true,
      sfxEnabled: true,
      reducedMotion: Boolean(prefersReduced),
      voiceStyle: 'child',
      preferredVoiceName: 'auto',
      sessionLimitMinutes: 15,
      eyeCareEnabled: true,
      demoUnlockAll: true,
    },
  };
}

const FALLBACK_STATE = createFreshState();

function normalizeRecording(rec: Partial<VoiceRecordingItem>): VoiceRecordingItem {
  return {
    id: rec.id || `rec-${Date.now()}`,
    unitId: rec.unitId || 'u1-hello',
    unitTitle: rec.unitTitle || '',
    panel1Question: rec.panel1Question,
    sentence: rec.sentence || '',
    emoji: rec.emoji || '⭐',
    hasAudio: Boolean(rec.hasAudio ?? (rec.audioBlobKey || rec.audioDataUrl)),
    audioBlobKey: rec.audioBlobKey,
    audioDataUrl: rec.audioDataUrl ?? null,
    sceneItems: rec.sceneItems,
    createdAt: rec.createdAt || '',
  };
}

function loadProfilesStore(): MultiProfileStore {
  try {
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { profiles: [] };
    const parsed = JSON.parse(raw) as Partial<MultiProfileStore>;
    const profiles = (parsed.profiles || []).map((p) => {
      const fresh = createFreshState();
      return {
        ...p,
        data: {
          ...fresh,
          ...(p.data || {}),
          learningEvents: Array.isArray(p.data?.learningEvents) ? p.data.learningEvents : [],
          recordings: Array.isArray(p.data?.recordings)
            ? p.data.recordings.map(normalizeRecording)
            : [],
          settings: {
            ...fresh.settings,
            ...(p.data?.settings || {}),
          },
        },
      };
    });
    return { profiles };
  } catch {
    return { profiles: [] };
  }
}

export function useAppStore() {
  const [store, setStore] = useState<MultiProfileStore>(loadProfilesStore);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      setStorageError(null);
    } catch {
      setStorageError('本地存储空间已满，部分进度未能保存。请在家长专区导出备份或清理旧作品。');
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
      setStore((prev) => {
        const victim = prev.profiles.find((p) => p.id === id);
        if (victim) {
          const keys = victim.data.recordings
            .map((r) => r.audioBlobKey)
            .filter((k): k is string => Boolean(k));
          void deleteRecordingBlobs(keys);
        }
        return { profiles: prev.profiles.filter((p) => p.id !== id) };
      });
      if (activeProfileId === id) {
        setActiveProfileId(null);
      }
    },
    [activeProfileId]
  );

  const clearProfileData = useCallback((id: string) => {
    setStore((prev) => {
      const target = prev.profiles.find((p) => p.id === id);
      if (target) {
        const keys = target.data.recordings
          .map((r) => r.audioBlobKey)
          .filter((k): k is string => Boolean(k));
        void deleteRecordingBlobs(keys);
      }
      return {
        profiles: prev.profiles.map((p) =>
          p.id === id ? { ...p, data: createFreshState() } : p
        ),
      };
    });
  }, []);

  const logoutProfile = useCallback(() => {
    setActiveProfileId(null);
  }, []);

  const setLastVisited = useCallback(
    (unitId: string, level: LevelType) => {
      updateActiveData((prev) => ({
        ...prev,
        lastVisited: { unitId, level },
      }));
    },
    [updateActiveData]
  );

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

  // Honest event-based learning logger: separates listening, independent ID, hinted ID, rhythm, and real voice!
  const logLearningEvent = useCallback(
    (unitId: string, level: LevelType, word: string, kind: LearningEventKind) => {
      const isGenuineSpeech =
        kind === 'voice_attempt' || kind === 'voice_recognized' || kind === 'recording_saved';
      updateActiveData((prev) => ({
        ...prev,
        wordMastery: {
          ...prev.wordMastery,
          [word]: (prev.wordMastery[word] || 0) + 1,
        },
        speakCount: prev.speakCount + (isGenuineSpeech ? 1 : 0),
        learningEvents: [
          ...prev.learningEvents.slice(-599),
          { ts: Date.now(), unitId, level, word, kind },
        ],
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
        ].slice(0, 30),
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
    if (activeProfileId) {
      clearProfileData(activeProfileId);
    }
  }, [activeProfileId, clearProfileData]);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        profiles: store.profiles,
      },
      null,
      2
    );
  }, [store.profiles]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; count: number; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as { profiles?: UserProfile[] };
      if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
        return { ok: false, count: 0, error: '备份文件中未找到有效用户档案。' };
      }
      const fresh = createFreshState();
      const valid = parsed.profiles
        .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
        .map((p) => ({
          ...p,
          data: {
            ...fresh,
            ...(p.data || {}),
            learningEvents: Array.isArray(p.data?.learningEvents) ? p.data.learningEvents : [],
            recordings: Array.isArray(p.data?.recordings)
              ? p.data.recordings.map(normalizeRecording)
              : [],
            settings: { ...fresh.settings, ...(p.data?.settings || {}) },
          },
        }));
      if (valid.length === 0) {
        return { ok: false, count: 0, error: '备份格式不正确。' };
      }
      setStore({ profiles: valid });
      setActiveProfileId(valid[0].id);
      return { ok: true, count: valid.length };
    } catch {
      return { ok: false, count: 0, error: 'JSON 解析失败，请确认选择的是正确的备份文件。' };
    }
  }, []);

  return {
    profiles: store.profiles,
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
  };
}
