import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Mic2,
  Radio,
  Eye,
  Crown,
  Play,
  Square,
  Download,
  RotateCcw,
  Moon,
  CheckCircle2,
  Users,
  Trash2,
  Upload,
} from 'lucide-react';
import { CURRICULUM_UNITS, STAGES, getUnitLevels, getTotalCurriculumLevels } from '../data/curriculum';
import { PersistedState, AppSettings, UserProfile, VoiceRecordingItem } from '../store/useAppStore';
import { audioEngine } from '../engine/audioEngine';
import { getRecordingBlob } from '../engine/mediaDb';
import { OfflinePacksPanel } from './OfflinePacksPanel';

interface ParentPortalProps {
  profiles: UserProfile[];
  activeProfileId: string;
  profileName: string;
  profileAvatar: string;
  state: PersistedState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetProgress: () => void;
  onClearProfileData: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onExportBackup: () => string;
  onImportBackup: (json: string) => { ok: boolean; count: number; error?: string };
  onTriggerSleepPreview: () => void;
  onClose: () => void;
}

type TabKey = 'report' | 'voices' | 'radio' | 'offline' | 'eyecare' | 'users' | 'subscription';

export const ParentPortal: React.FC<ParentPortalProps> = ({
  profiles,
  activeProfileId,
  profileName,
  profileAvatar,
  state,
  onUpdateSettings,
  onResetProgress,
  onClearProfileData,
  onDeleteProfile,
  onExportBackup,
  onImportBackup,
  onTriggerSleepPreview,
  onClose,
}) => {
  const [tab, setTab] = useState<TabKey>('report');
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioUnitIdx, setRadioUnitIdx] = useState(0);
  const [sleepTimerMin, setSleepTimerMin] = useState<number>(15);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const radioCancelRef = useRef(false);
  const sleepTimerRef = useRef<number | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      radioCancelRef.current = true;
      if (sleepTimerRef.current !== null) clearTimeout(sleepTimerRef.current);
      audioEngine.suspendBgm(false);
      audioEngine.stopSpeech();
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      objectUrlsRef.current = [];
    };
  }, []);

  const totalCurriculumLevels = getTotalCurriculumLevels();
  const totalCompletedLevels = CURRICULUM_UNITS.reduce((sum, u) => {
    const done = state.completedLevels[u.id] || [];
    return sum + getUnitLevels(u).filter((l) => done.includes(l)).length;
  }, 0);
  const masteredWords = Object.entries(state.wordMastery).sort((a, b) => b[1] - a[1]);

  // 6-Competency Observable Evidence Engine (All-time + Last-7-Days!)
  const allEvents = state.learningEvents || [];
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weekEvents = allEvents.filter((e) => e.ts >= sevenDaysAgo);

  const uniqueWords = (kinds: string[], src = allEvents) =>
    Array.from(new Set(src.filter((e) => kinds.includes(e.kind)).map((e) => e.word)));

  const weekIndependentWords = uniqueWords(['identified_independent'], weekEvents);
  const weekHintedWords = uniqueWords(['identified_with_hint'], weekEvents).filter(
    (w) => !weekIndependentWords.includes(w)
  );
  const weekVoiceRecognized = weekEvents.filter((e) => e.kind === 'voice_recognized').length;
  const weekVoiceAttempts = weekEvents.filter((e) => e.kind === 'voice_attempt').length;
  const weekRhythmClaps = weekEvents.filter((e) => e.kind === 'rhythm_clap').length;
  const realAudioCount = state.recordings.filter((r) => r.hasAudio).length;

  const competencyCards = [
    {
      icon: '🔊',
      title: '声音与意义对应',
      desc: '听到英文词能独立找出对应实物',
      count: allEvents.filter((e) => e.kind === 'identified_independent').length,
      examples: uniqueWords(['identified_independent']).slice(-5),
      color: '#FF8A65',
    },
    {
      icon: '🏃',
      title: '简单指令理解 (TPR)',
      desc: '听懂递物、穿衣、分类与组合指令',
      count: allEvents.filter((e) => e.kind === 'directive_completed').length,
      examples: uniqueWords(['directive_completed']).slice(-5),
      color: '#4FC3F7',
    },
    {
      icon: '🧩',
      title: '高频语块理解',
      desc: '理解 I like / I want / Here you are / Thank you',
      count: allEvents.filter((e) => e.kind === 'chunk_understood').length,
      examples: uniqueWords(['chunk_understood']).slice(-5),
      color: '#81C784',
    },
    {
      icon: '🥁',
      title: '韵律与尾韵感知',
      desc: '按英语音节拍手 & 听辨相同尾韵词',
      count: allEvents.filter((e) => e.kind === 'rhythm_clap' || e.kind === 'rhyme_matched').length,
      examples: uniqueWords(['rhyme_matched', 'rhythm_clap']).slice(-5),
      color: '#FFB74D',
    },
    {
      icon: '💬',
      title: '轮流交流与主动表达',
      desc: '听完小伙伴后轮到自己回应或尝试开口',
      count: allEvents.filter(
        (e) =>
          e.kind === 'turn_taken' ||
          e.kind === 'voice_attempt' ||
          e.kind === 'voice_recognized' ||
          e.kind === 'recording_saved'
      ).length,
      examples: uniqueWords(['voice_recognized', 'voice_attempt', 'turn_taken']).slice(-5),
      color: '#F06292',
    },
    {
      icon: '🌍',
      title: '场景迁移能力',
      desc: '更换角色、画风或图标后仍能听懂英语',
      count: allEvents.filter((e) => e.kind === 'transfer_passed').length,
      examples: uniqueWords(['transfer_passed']).slice(-5),
      color: '#BA68C8',
    },
  ];

  const activeUnit =
    CURRICULUM_UNITS.find((u) => {
      const done = state.completedLevels[u.id] || [];
      return getUnitLevels(u).filter((l) => done.includes(l)).length < getUnitLevels(u).length;
    }) || CURRICULUM_UNITS[0];

  const stopRadio = () => {
    radioCancelRef.current = true;
    if (sleepTimerRef.current !== null) {
      clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    setRadioPlaying(false);
    audioEngine.suspendBgm(false);
    audioEngine.stopSpeech();
  };

  const startRadio = (startIdx: number) => {
    stopRadio();
    radioCancelRef.current = false;
    setRadioPlaying(true);
    setRadioUnitIdx(startIdx);
    audioEngine.suspendBgm(true);

    // Actually enforce the selected sleepTimerMin!
    sleepTimerRef.current = window.setTimeout(() => {
      stopRadio();
    }, sleepTimerMin * 60 * 1000);

    const playUnit = (idx: number) => {
      if (radioCancelRef.current) return;
      const unit = CURRICULUM_UNITS[idx % CURRICULUM_UNITS.length];
      setRadioUnitIdx(idx % CURRICULUM_UNITS.length);

      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${unit.title} · Rhyme & Story`,
          artist: "Pipi's English Island Radio",
          album: `Stage ${unit.stage}`,
        });
      }

      // Play verified pre-generated segments sequentially -> 100% offline MP3 cache hits!
      const segments = [unit.storyIntro, ...unit.chant];
      audioEngine.speakSequence(segments, {
        rate: 0.86,
        pitch: 1.12,
        gapMs: 320,
        onEnd: () => {
          if (!radioCancelRef.current) {
            setTimeout(() => playUnit(idx + 1), 900);
          }
        },
      });
    };
    playUnit(startIdx);
  };

  const playVoiceClip = async (rec: VoiceRecordingItem) => {
    if (!rec.hasAudio) {
      audioEngine.speak(rec.sentence);
      return;
    }
    if (rec.audioBlobKey) {
      const blob = await getRecordingBlob(rec.audioBlobKey);
      if (blob) {
        const url = URL.createObjectURL(blob);
        objectUrlsRef.current.push(url);
        if (!voiceAudioRef.current) voiceAudioRef.current = new Audio();
        voiceAudioRef.current.src = url;
        voiceAudioRef.current.play().catch(() => {});
        return;
      }
    }
    if (rec.audioDataUrl) {
      if (!voiceAudioRef.current) voiceAudioRef.current = new Audio();
      voiceAudioRef.current.src = rec.audioDataUrl;
      voiceAudioRef.current.play().catch(() => {});
    }
  };

  const downloadVoiceClip = async (rec: VoiceRecordingItem) => {
    let url = rec.audioDataUrl || null;
    if (rec.audioBlobKey) {
      const blob = await getRecordingBlob(rec.audioBlobKey);
      if (blob) {
        url = URL.createObjectURL(blob);
        objectUrlsRef.current.push(url);
      }
    }
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `pipi-voice-${rec.id}.webm`;
    a.click();
  };

  const handleExportJson = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    objectUrlsRef.current.push(url);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pipi-island-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setBackupNotice('已导出学习进度备份文件（JSON）。');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBackup(text);
      setBackupNotice(
        res.ok ? `已成功恢复 ${res.count} 位小朋友的学习档案！` : res.error || '导入失败。'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'report', label: '学习周报', icon: <BarChart3 className="h-5 w-5" /> },
    { key: 'voices', label: '宝贝原声馆', icon: <Mic2 className="h-5 w-5" /> },
    { key: 'radio', label: '磨耳朵电台', icon: <Radio className="h-5 w-5" /> },
    { key: 'offline', label: '离线包下载', icon: <Download className="h-5 w-5" /> },
    { key: 'eyecare', label: '声音与护眼', icon: <Eye className="h-5 w-5" /> },
    { key: 'users', label: '用户与缓存', icon: <Users className="h-5 w-5" /> },
    { key: 'subscription', label: '订阅与合规', icon: <Crown className="h-5 w-5" /> },
  ];

  return (
    <div className="flex h-full w-full flex-col bg-[#F7F5F0] text-[#3E3A35]">
      {/* Header (Respects iPad Status Bar Safe Area) */}
      <header
        className="flex items-center justify-between border-b border-[#E7E2D8] bg-white px-6 pb-3.5 shadow-sm"
        style={{ paddingTop: 'max(26px, calc(env(safe-area-inset-top) + 10px))' }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopRadio();
              onClose();
            }}
            className="jelly-btn flex h-11 items-center gap-2 rounded-full bg-[#FAF6EE] px-4 text-sm font-bold text-[#3E3A35]"
          >
            <ArrowLeft className="h-5 w-5" />
            返回儿童模式
          </button>
          <h1 className="text-xl font-black">
            皮皮英语岛 · 家长专区（{profileAvatar} {profileName}）
          </h1>
        </div>
        <span className="rounded-full bg-[#FAF6EE] px-3 py-1 text-xs font-bold text-[#7A7267]">
          本设备本地档案 · 零第三方广告
        </span>
      </header>

      {/* Body: Left Sidebar + Right Content */}
      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-52 flex-col gap-2 border-r border-[#E7E2D8] bg-white p-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-extrabold transition-all ${
                tab === t.key
                  ? 'bg-[#FF8A65] text-white shadow'
                  : 'text-[#5C544B] hover:bg-[#FAF6EE]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          {/* TAB 1: WEEKLY REPORT */}
          {tab === 'report' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="grid grid-cols-4 gap-4">
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="text-xs font-bold text-[#7A7267]">累计磨耳朵时长</div>
                  <div className="mt-1 text-3xl font-black text-[#FF8A65]">
                    {state.totalMinutes} <span className="text-base">分钟</span>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="text-xs font-bold text-[#7A7267]">真实开口 / 原声记录</div>
                  <div className="mt-1 text-3xl font-black text-[#4FC3F7]">
                    {state.speakCount} <span className="text-base">次</span>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="text-xs font-bold text-[#7A7267]">已完成互动关卡</div>
                  <div className="mt-1 text-3xl font-black text-[#66BB6A]">
                    {totalCompletedLevels} <span className="text-base">/ {totalCurriculumLevels}</span>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="text-xs font-bold text-[#7A7267]">已保存原声作品</div>
                  <div className="mt-1 text-3xl font-black text-[#FFB74D]">🎙️ {realAudioCount}</div>
                </div>
              </div>

              {/* 6-Competency Language-Sense Observation Board */}
              <div className="rounded-3xl bg-white p-5 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-black">🌟 6 大幼儿英语语感能力观察板</h3>
                  <p className="mt-0.5 text-xs text-[#7A7267]">
                    不以“刷完多少关”替代能力判断，以下每项指标均由真实学习事件直接统计
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {competencyCards.map((c) => {
                    const levelLabel =
                      c.count >= 6
                        ? '已稳定展现 ✓'
                        : c.count >= 1
                        ? '萌芽体验中'
                        : '尚未观察到';
                    const pct = Math.min(100, Math.round((c.count / 10) * 100));
                    return (
                      <div
                        key={c.title}
                        className="flex flex-col justify-between rounded-2xl border border-[#EFEAE2] bg-[#FAF8F4] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black text-[#3E3A35]">
                              {c.icon} {c.title}
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[11px] font-black text-white"
                              style={{ backgroundColor: c.count > 0 ? c.color : '#B0BEC5' }}
                            >
                              {levelLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#7A7267]">{c.desc}</p>
                        </div>

                        <div className="mt-3">
                          <div className="flex justify-between text-[11px] font-bold text-[#6E655B]">
                            <span>观察到 {c.count} 次</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#EAE4D9]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${pct}%`, backgroundColor: c.color }}
                            />
                          </div>
                          {c.examples.length > 0 && (
                            <div className="mt-2 truncate text-[11px] font-bold text-[#5C544B]">
                              近期证据：{c.examples.join('、')}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Truthful Last-7-Days Evidence Card */}
              <div className="rounded-3xl bg-white p-5 shadow-sm space-y-3">
                <h3 className="text-base font-black">📊 近 7 天真实学习证据（按事件统计）</h3>
                {weekEvents.length === 0 ? (
                  <p className="text-sm text-[#7A7267]">
                    近 7 天暂无学习记录。完成听辨、节拍或开口任务后，这里会如实区分「独立听懂」「提示后完成」「主动发声」等证据。
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-2xl bg-[#E8F5E9] p-3.5">
                      <div className="font-black text-[#1B5E20]">
                        ✓ 无提示独立听辨成功（{weekIndependentWords.length} 词）
                      </div>
                      <div className="mt-1 text-xs text-[#2E7D32]">
                        {weekIndependentWords.length > 0 ? weekIndependentWords.join('、') : '暂未记录'}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#FFF8E1] p-3.5">
                      <div className="font-black text-[#E65100]">
                        💡 提示后辨认成功（可再巩固 {weekHintedWords.length} 词）
                      </div>
                      <div className="mt-1 text-xs text-[#795548]">
                        {weekHintedWords.length > 0 ? weekHintedWords.join('、') : '暂无需要重点复习的词'}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#E8F6FD] p-3.5">
                      <div className="font-black text-[#0277BD]">🎤 本周主动发声与识别</div>
                      <div className="mt-1 text-xs text-[#37474F]">
                        语音识别命中 {weekVoiceRecognized} 次 · 检测到主动发声 {weekVoiceAttempts} 次 · 音节拍手 {weekRhythmClaps} 次
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#F3E5F5] p-3.5">
                      <div className="font-black text-[#6A1B9A]">⭐ 累计星星与探索</div>
                      <div className="mt-1 text-xs text-[#4A148C]">
                        已获得 {state.stars} 颗星星 · 近 7 天共记录 {weekEvents.length} 次有效学习事件
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Parent-child daily tip */}
              <div className="rounded-3xl border-2 border-[#FFE0B2] bg-[#FFF8EC] p-5">
                <div className="flex items-center gap-2 text-base font-black text-[#E65100]">
                  <span>💡</span>
                  <span>本周亲子陪伴英语小贴士（对应第 {activeUnit.unitNumber} 单元：{activeUnit.titleZh}）</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#5C544B]">{activeUnit.parentTipZh}</p>
              </div>

              {/* 4-Stage Progress */}
              <div className="rounded-3xl bg-white p-5 shadow-sm">
                <h3 className="text-base font-black">中班年度四阶段进度</h3>
                <div className="mt-4 space-y-3">
                  {STAGES.map((st) => {
                    const unitsInStage = CURRICULUM_UNITS.filter((u) => u.stage === st.id);
                    const done = unitsInStage.reduce((acc, u) => {
                      const completed = state.completedLevels[u.id] || [];
                      return acc + getUnitLevels(u).filter((l) => completed.includes(l)).length;
                    }, 0);
                    const total = unitsInStage.reduce((acc, u) => acc + getUnitLevels(u).length, 0);
                    const pct = Math.round((done / total) * 100);
                    return (
                      <div key={st.id}>
                        <div className="flex justify-between text-xs font-bold">
                          <span>
                            {st.nameZh} · <span className="text-[#7A7267]">{st.subtitleZh}</span>
                          </span>
                          <span>
                            {done}/{total} 关 ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#EFEAE2]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: st.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Word Mastery Heatmap */}
              <div className="rounded-3xl bg-white p-5 shadow-sm">
                <h3 className="text-base font-black">高频词接触热力图（已接触 {masteredWords.length} 词）</h3>
                {masteredWords.length === 0 ? (
                  <p className="mt-2 text-sm text-[#7A7267]">
                    宝贝完成第一个关卡后，这里会自动记录每次听读与开口的词汇热度。
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {masteredWords.map(([word, count]) => (
                      <span
                        key={word}
                        className="rounded-full bg-[#E9F3E4] px-3.5 py-1 text-sm font-extrabold text-[#2E7D32]"
                      >
                        {word} ×{count}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: VOICE & SCENE ARTIFACT GALLERY */}
          {tab === 'voices' && (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black">宝贝作品与原声馆</h2>
                  <p className="text-sm text-[#7A7267]">
                    真实保存孩子布置的场景明信片与原声录音（音频以二进制 Blob 存于本机 IndexedDB，绝不伪造录音）
                  </p>
                </div>
              </div>

              {state.recordings.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
                  <div className="text-5xl">🎙️</div>
                  <p className="mt-3 text-base font-bold text-[#5C544B]">还没有保存作品</p>
                  <p className="mt-1 text-sm text-[#7A7267]">
                    完成任意主题的「小剧场漫画」后，孩子的场景画作和原声录音就会保存在这里！
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {state.recordings.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-4 shadow-sm"
                    >
                      {/* Mini preview of child's saved scene artwork */}
                      {rec.sceneItems && rec.sceneItems.length > 0 && (
                        <div className="relative h-24 w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#E1F5FE] via-[#FFFDF7] to-[#DCEDC8] border-2 border-[#EFEAE2]">
                          {rec.sceneItems.map((si, idx) => (
                            <span
                              key={`${si.id}-${idx}`}
                              style={{ left: `${si.x}%`, top: `${si.y}%` }}
                              className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl"
                            >
                              {si.emoji}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          {rec.panel1Question && (
                            <div className="text-xs font-bold text-[#7A7267]">
                              问：“{rec.panel1Question}”
                            </div>
                          )}
                          <div className="truncate text-base font-black">答：“{rec.sentence}”</div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#7A7267]">
                            <span>{rec.unitTitle}</span>
                            <span>·</span>
                            <span
                              className={
                                rec.hasAudio ? 'font-bold text-[#2E7D32]' : 'text-[#8D6E63]'
                              }
                            >
                              {rec.hasAudio ? '🎙️ 含真实原声' : '🖼️ 纯画面作品（未录音）'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => playVoiceClip(rec)}
                            className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-[#4FC3F7] text-white shadow"
                            title={rec.hasAudio ? '播放宝贝原声' : '朗读句型示范'}
                          >
                            <Play className="h-5 w-5 fill-current" />
                          </button>
                          {rec.hasAudio && (
                            <button
                              type="button"
                              onClick={() => downloadVoiceClip(rec)}
                              className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF6EE] text-[#5C544B]"
                              title="导出原声音频"
                            >
                              <Download className="h-5 w-5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AUDIO-ONLY RADIO */}
          {tab === 'radio' && (
            <div className="mx-auto max-w-4xl space-y-5">
              <div className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-[#FF8A65] to-[#FFB74D] p-6 text-white shadow-md">
                <div>
                  <div className="text-xs font-bold uppercase opacity-90">Audio-Only Mode</div>
                  <h2 className="mt-1 text-2xl font-black">离线磨耳朵电台</h2>
                  <p className="mt-1 text-sm opacity-95">
                    适合睡前、乘车、用餐时纯音频连播 24 首主题故事与韵律儿歌，不伤眼也能浸润语感。
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    {radioPlaying ? (
                      <button
                        type="button"
                        onClick={stopRadio}
                        className="jelly-btn flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-black text-[#EF5350] shadow"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        停止播放
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startRadio(radioUnitIdx)}
                        className="jelly-btn flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-black text-[#FF8A65] shadow"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        连续播放全部儿歌
                      </button>
                    )}

                    <select
                      value={sleepTimerMin}
                      onChange={(e) => setSleepTimerMin(Number(e.target.value))}
                      className="rounded-full bg-white/25 px-4 py-2 text-sm font-bold text-white outline-none"
                    >
                      <option value={5} className="text-[#3E3A35]">定时 5 分钟</option>
                      <option value={10} className="text-[#3E3A35]">定时 10 分钟</option>
                      <option value={15} className="text-[#3E3A35]">定时 15 分钟</option>
                      <option value={30} className="text-[#3E3A35]">定时 30 分钟</option>
                    </select>
                  </div>
                </div>
                <div className="text-7xl">📻</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CURRICULUM_UNITS.map((u, idx) => {
                  const isPlayingThis = radioPlaying && radioUnitIdx === idx;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => startRadio(idx)}
                      className={`flex items-center justify-between rounded-2xl p-3.5 text-left transition-all ${
                        isPlayingThis
                          ? 'bg-[#FFF3E0] ring-2 ring-[#FF8A65]'
                          : 'bg-white shadow-sm hover:bg-[#FAF6EE]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{u.icon}</span>
                        <div>
                          <div className="text-sm font-black">
                            #{u.unitNumber} {u.title}
                          </div>
                          <div className="text-xs text-[#7A7267]">{u.titleZh}</div>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#FF8A65]">
                        {isPlayingThis ? '🔊 播放中' : '▶'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3.5: CHUNKED RESUMABLE OFFLINE PACKS */}
          {tab === 'offline' && <OfflinePacksPanel />}

          {/* TAB 4: VOICE & EYE-CARE CONTROLS */}
          {tab === 'eyecare' && (
            <div className="mx-auto max-w-3xl space-y-4">
              {/* American English Child Voice Settings */}
              <div className="rounded-3xl bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-black">🎙️ 标准美式童声设置（en-US）</h2>
                    <p className="text-xs text-[#7A7267]">
                      优先匹配原生美式神经网络童声（如 Edge 的 Microsoft Ana Natural），离线时自动降级本地美式童声调校
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      audioEngine.speak('Hello! I am Pipi! Red apple, yellow banana! Yummy!')
                    }
                    className="jelly-btn flex items-center gap-2 rounded-full bg-[#FF8A65] px-5 py-2 text-sm font-black text-white shadow"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    试听美式童声
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-[#F0ECE4] pt-4">
                  <div>
                    <div className="font-extrabold">朗读音色风格</div>
                    <div className="text-xs text-[#7A7267]">
                      当前生效语音：{audioEngine.getActiveVoiceInfo().name}
                      {audioEngine.getActiveVoiceInfo().isNativeChild ? '（原生美式童声 ✨）' : ''}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ voiceStyle: 'child' });
                        audioEngine.setVoiceConfig('child', state.settings.preferredVoiceName);
                        audioEngine.speak('Hi friend! Let us play together!');
                      }}
                      className={`rounded-xl px-4 py-2 text-sm font-black ${
                        state.settings.voiceStyle === 'child'
                          ? 'bg-[#FF8A65] text-white'
                          : 'bg-[#FAF6EE] text-[#5C544B]'
                      }`}
                    >
                      🦊 活泼美式童声（推荐）
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ voiceStyle: 'teacher' });
                        audioEngine.setVoiceConfig('teacher', state.settings.preferredVoiceName);
                        audioEngine.speak('Hello! Let us learn English together.');
                      }}
                      className={`rounded-xl px-4 py-2 text-sm font-black ${
                        state.settings.voiceStyle === 'teacher'
                          ? 'bg-[#4FC3F7] text-white'
                          : 'bg-[#FAF6EE] text-[#5C544B]'
                      }`}
                    >
                      👩‍🏫 温柔外教女声
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#F0ECE4] pt-4">
                  <div>
                    <div className="font-extrabold">指定美式英语发音人</div>
                    <div className="text-xs text-[#7A7267]">
                      推荐使用 Microsoft Edge 浏览器可获得微软官方美式童声「Microsoft Ana (Natural)」
                    </div>
                  </div>
                  <select
                    value={state.settings.preferredVoiceName}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateSettings({ preferredVoiceName: val });
                      audioEngine.setVoiceConfig(state.settings.voiceStyle, val);
                      audioEngine.speak('Apple! Banana! I like yummy fruits!');
                    }}
                    className="max-w-[260px] rounded-xl border-2 border-[#E7E2D8] bg-[#FAF6EE] px-3 py-2 text-xs font-bold text-[#3E3A35] outline-none"
                  >
                    <option value="auto">自动优选最佳美式童声（推荐）</option>
                    {audioEngine.getAvailableUsVoices().map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.isChild ? '⭐ [童声] ' : ''}
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-sm space-y-5">
                <h2 className="text-lg font-black">防沉迷与护眼设置</h2>

                <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                  <div>
                    <div className="font-extrabold">单次游玩时长限制</div>
                    <div className="text-xs text-[#7A7267]">
                      到达时长后，皮皮会打哈欠进入温和睡眠剧情，减少孩子哭闹
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {([10, 15, 20] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateSettings({ sessionLimitMinutes: m })}
                        className={`rounded-xl px-4 py-2 text-sm font-black ${
                          state.settings.sessionLimitMinutes === m
                            ? 'bg-[#FF8A65] text-white'
                            : 'bg-[#FAF6EE] text-[#5C544B]'
                        }`}
                      >
                        {m} 分钟
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                  <div>
                    <div className="font-extrabold">背景轻音乐（BGM 自动压低 Ducking）</div>
                    <div className="text-xs text-[#7A7267]">配音播报时自动压低背景音量，保障清晰听力输入</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.bgmEnabled}
                    onChange={(e) => onUpdateSettings({ bgmEnabled: e.target.checked })}
                    className="h-6 w-6 accent-[#FF8A65]"
                  />
                </div>

                <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                  <div>
                    <div className="font-extrabold">交互拟音（SFX）</div>
                    <div className="text-xs text-[#7A7267]">点击、咀嚼、泡泡、鼓点等趣味拟音反馈</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.sfxEnabled}
                    onChange={(e) => onUpdateSettings({ sfxEnabled: e.target.checked })}
                    className="h-6 w-6 accent-[#FF8A65]"
                  />
                </div>

                <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                  <div>
                    <div className="font-extrabold">减少画面动效（专注护眼模式）</div>
                    <div className="text-xs text-[#7A7267]">关闭背景常驻漂浮与呼吸动画，让注意力聚焦当前学习目标</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.reducedMotion}
                    onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
                    className="h-6 w-6 accent-[#4FC3F7]"
                  />
                </div>

                <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                  <div>
                    <div className="font-extrabold">体验模式：一键解锁全部 24 主题单元</div>
                    <div className="text-xs text-[#7A7267]">关闭后恢复 Freemium 逐关解锁模式（前 2 单元免费）</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.demoUnlockAll}
                    onChange={(e) => onUpdateSettings({ demoUnlockAll: e.target.checked })}
                    className="h-6 w-6 accent-[#66BB6A]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={onTriggerSleepPreview}
                    className="jelly-btn flex items-center gap-2 rounded-2xl bg-[#E8EAF6] px-5 py-2.5 text-sm font-black text-[#3F51B5]"
                  >
                    <Moon className="h-4 w-4" />
                    预览「皮皮晚安护眼遮罩」
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('确定要重置所有学习进度与树屋贴纸吗？')) {
                        onResetProgress();
                      }
                    }}
                    className="jelly-btn flex items-center gap-2 rounded-2xl bg-[#FFEBEE] px-5 py-2.5 text-sm font-black text-[#D32F2F]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    重置学习数据
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: USER PROFILES, BACKUP & CACHE MANAGEMENT */}
          {tab === 'users' && (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">👥 本设备用户档案与备份管理</h2>
                  <p className="text-sm text-[#7A7267]">
                    所有档案均保存在当前设备本地（不跨设备自动同步）。JSON 备份涵盖学习进度、树屋贴纸与作品记录，本机 IndexedDB 原声录音暂不随 JSON 导出。
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="jelly-btn flex items-center gap-1.5 rounded-2xl bg-[#E8F6FD] px-4 py-2.5 text-sm font-black text-[#0277BD]"
                  >
                    <Download className="h-4 w-4" />
                    导出备份
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="jelly-btn flex items-center gap-1.5 rounded-2xl bg-[#E8F5E9] px-4 py-2.5 text-sm font-black text-[#2E7D32]"
                  >
                    <Upload className="h-4 w-4" />
                    恢复备份
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </div>
              </div>

              {backupNotice && (
                <div className="rounded-2xl bg-[#FFF8E1] px-4 py-2.5 text-xs font-extrabold text-[#E65100]">
                  {backupNotice}
                </div>
              )}

              <div className="space-y-3">
                {profiles.map((p) => {
                  const doneCount = Object.values(p.data.completedLevels).reduce(
                    (sum, list) => sum + list.length,
                    0
                  );
                  const isCurrent = p.id === activeProfileId;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between rounded-3xl bg-white p-5 shadow-sm ${
                        isCurrent ? 'ring-2 ring-[#FF8A65]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF8E1] text-4xl">
                          {p.avatar}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 text-lg font-black">
                            <span>{p.name}</span>
                            {isCurrent && (
                              <span className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-xs font-extrabold text-[#FF8A65]">
                                当前学习中
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#7A7267]">
                            ⭐ {p.data.stars} 颗星 · 已完成 {doneCount}/{totalCurriculumLevels} 关 · 真实原声 {p.data.recordings.filter((r) => r.hasAudio).length} 条 · 创建于 {p.createdAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `确定要清除「${p.name}」的全部学习进度、树屋贴纸与原声缓存吗？（将保留用户账号）`
                              )
                            ) {
                              onClearProfileData(p.id);
                            }
                          }}
                          className="jelly-btn flex items-center gap-1.5 rounded-2xl bg-[#FFF3E0] px-4 py-2.5 text-sm font-black text-[#E65100]"
                        >
                          <RotateCcw className="h-4 w-4" />
                          清除学习进度
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `确定要彻底删除用户「${p.name}」及其所有缓存数据吗？此操作不可恢复。`
                              )
                            ) {
                              onDeleteProfile(p.id);
                            }
                          }}
                          className="jelly-btn flex items-center gap-1.5 rounded-2xl bg-[#FFEBEE] px-4 py-2.5 text-sm font-black text-[#D32F2F]"
                        >
                          <Trash2 className="h-4 w-4" />
                          删除用户
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: SUBSCRIPTION & COMPLIANCE */}
          {tab === 'subscription' && (
            <div className="mx-auto max-w-4xl space-y-5">
              <div className="grid grid-cols-3 gap-4">
                {[
                  { name: '月度探索卡', price: '¥38 / 月', desc: '灵活体验全部 24 单元与磨耳朵电台' },
                  { name: '季度成长卡', price: '¥98 / 季', desc: '平均 ¥32/月，适合一学期语感养成', highlight: true },
                  { name: '年度环岛会员', price: '¥268 / 年', desc: '7 天免费试用 + 季节限定主题岛 + 无限原声馆' },
                ].map((plan) => (
                  <div
                    key={plan.name}
                    className={`rounded-3xl p-6 shadow-sm ${
                      plan.highlight
                        ? 'border-4 border-[#FFD54F] bg-[#FFFDF5]'
                        : 'bg-white'
                    }`}
                  >
                    <div className="text-lg font-black">{plan.name}</div>
                    <div className="mt-2 text-2xl font-black text-[#FF8A65]">{plan.price}</div>
                    <p className="mt-2 text-xs text-[#7A7267]">{plan.desc}</p>
                    <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#E9F3E4] px-3 py-1 text-xs font-bold text-[#2E7D32]">
                      <CheckCircle2 className="h-4 w-4" />
                      当前 Web 演示版已免费开放
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-sm space-y-2 text-sm text-[#5C544B]">
                <h3 className="text-base font-black text-[#3E3A35]">🛡️ 数据与隐私使用说明（实事求是声明）</h3>
                <p>• <strong>无第三方广告与追踪 SDK</strong>：当前 Web 应用不接入广告网络或跨站追踪脚本。</p>
                <p>• <strong>本设备本地存储</strong>：学习进度存储在当前设备的 <code>localStorage</code>，宝贝真实录音以二进制形式存储在当前设备的 <code>IndexedDB</code>，不上传至本应用自有服务器。</p>
                <p>• <strong>在线语音识别说明</strong>：在联网环境下，浏览器内置的 <code>Web Speech API</code> 可能会将实时语音发送至设备系统或浏览器厂商（如 Apple/Google）的识别服务；若希望完全不联网处理语音，可在飞行模式下离线运行或直接选择「先听示范继续」。</p>
                <p>• <strong>家长门保护范围</strong>：删除用户、清空学习进度、清空离线缓存、调整护眼时长与解除晚安休息遮罩均需通过家长验证。</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
