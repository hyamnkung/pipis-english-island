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
} from 'lucide-react';
import { CURRICULUM_UNITS, STAGES } from '../data/curriculum';
import { PersistedState, AppSettings, UserProfile } from '../store/useAppStore';
import { audioEngine } from '../engine/audioEngine';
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
  onTriggerSleepPreview,
  onClose,
}) => {
  const [tab, setTab] = useState<TabKey>('report');
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioUnitIdx, setRadioUnitIdx] = useState(0);
  const [sleepTimerMin, setSleepTimerMin] = useState<number>(15);
  const radioCancelRef = useRef(false);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      radioCancelRef.current = true;
      audioEngine.stopSpeech();
    };
  }, []);

  const totalCompletedLevels = Object.values(state.completedLevels).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const masteredWords = Object.entries(state.wordMastery).sort((a, b) => b[1] - a[1]);

  // Recommend a parent tip from the most recent active unit
  const activeUnit =
    CURRICULUM_UNITS.find((u) => (state.completedLevels[u.id]?.length || 0) < 5) ||
    CURRICULUM_UNITS[0];

  const startRadio = (startIdx: number) => {
    radioCancelRef.current = false;
    setRadioPlaying(true);
    setRadioUnitIdx(startIdx);

    const playUnit = (idx: number) => {
      if (radioCancelRef.current) return;
      const unit = CURRICULUM_UNITS[idx % CURRICULUM_UNITS.length];
      setRadioUnitIdx(idx % CURRICULUM_UNITS.length);

      // Media Session metadata for iPad lock-screen playback controls
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${unit.title} · Rhyme & Story`,
          artist: "Pipi's English Island Radio",
          album: `Stage ${unit.stage}`,
        });
      }

      const fullScript = `${unit.title}. ${unit.storyIntro} ${unit.chant.join(' ')}`;
      audioEngine.speak(fullScript, {
        rate: 0.86,
        pitch: 1.12,
        onEnd: () => {
          if (!radioCancelRef.current) {
            setTimeout(() => playUnit(idx + 1), 900);
          }
        },
      });
    };
    playUnit(startIdx);
  };

  const stopRadio = () => {
    radioCancelRef.current = true;
    setRadioPlaying(false);
    audioEngine.stopSpeech();
  };

  const playVoiceClip = (dataUrl: string | null, sentence: string) => {
    if (dataUrl) {
      if (!voiceAudioRef.current) voiceAudioRef.current = new Audio();
      voiceAudioRef.current.src = dataUrl;
      voiceAudioRef.current.play().catch(() => audioEngine.speak(sentence));
    } else {
      audioEngine.speak(sentence);
    }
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
        <span className="rounded-full bg-[#E9F3E4] px-3 py-1 text-xs font-bold text-[#2E7D32]">
          已符合 Kids Category 儿童隐私合规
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
                  <div className="text-xs font-bold text-[#7A7267]">自信开口次数</div>
                  <div className="mt-1 text-3xl font-black text-[#4FC3F7]">
                    {state.speakCount} <span className="text-base">次</span>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="text-xs font-bold text-[#7A7267]">已完成互动关卡</div>
                  <div className="mt-1 text-3xl font-black text-[#66BB6A]">
                    {totalCompletedLevels} <span className="text-base">/ 120</span>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-sm">
                  <div className="text-xs font-bold text-[#7A7267]">累计获得星星</div>
                  <div className="mt-1 text-3xl font-black text-[#FFB74D]">⭐ {state.stars}</div>
                </div>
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
                    const done = unitsInStage.reduce(
                      (acc, u) => acc + (state.completedLevels[u.id]?.length || 0),
                      0
                    );
                    const total = unitsInStage.length * 5;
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

          {/* TAB 2: VOICE GALLERY */}
          {tab === 'voices' && (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black">宝贝原声馆</h2>
                  <p className="text-sm text-[#7A7267]">
                    记录孩子在「第 4 关 · 小剧场配音明信片」中录制的珍贵童声（仅本地存储，保护儿童声纹隐私）
                  </p>
                </div>
              </div>

              {state.recordings.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
                  <div className="text-5xl">🎙️</div>
                  <p className="mt-3 text-base font-bold text-[#5C544B]">还没有录制原声作品</p>
                  <p className="mt-1 text-sm text-[#7A7267]">
                    带宝贝玩任意主题的第 4 关「My Postcard」并点击 Record Voice，作品就会保存在这里！
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {state.recordings.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between rounded-3xl bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF6EE] text-3xl">
                          {rec.emoji}
                        </span>
                        <div>
                          <div className="text-base font-black">“{rec.sentence}”</div>
                          <div className="text-xs text-[#7A7267]">
                            {rec.unitTitle} · {rec.createdAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => playVoiceClip(rec.audioDataUrl, rec.sentence)}
                          className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-[#4FC3F7] text-white shadow"
                          title="播放"
                        >
                          <Play className="h-5 w-5 fill-current" />
                        </button>
                        {rec.audioDataUrl && (
                          <a
                            href={rec.audioDataUrl}
                            download={`pipi-voice-${rec.id}.webm`}
                            className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF6EE] text-[#5C544B]"
                            title="下载保存"
                          >
                            <Download className="h-5 w-5" />
                          </a>
                        )}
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

          {/* TAB 5: USER PROFILES & CACHE MANAGEMENT */}
          {tab === 'users' && (
            <div className="mx-auto max-w-4xl space-y-4">
              <div>
                <h2 className="text-xl font-black">👥 用户档案与缓存数据管理</h2>
                <p className="text-sm text-[#7A7267]">
                  可单独清除任意指定小朋友的学习进度、原声录音与树屋缓存，或彻底删除指定用户档案
                </p>
              </div>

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
                            ⭐ {p.data.stars} 颗星 · 已完成 {doneCount}/120 关 · 原声录音 {p.data.recordings.length} 条 · 创建于 {p.createdAt}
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
                <h3 className="text-base font-black text-[#3E3A35]">🛡️ 儿童隐私与 App Store Kids Category 合规声明</h3>
                <p>• <strong>零第三方广告与跨应用追踪</strong>：不含任何广告 SDK 或 IDFA 追踪代码。</p>
                <p>• <strong>本地化数据存储</strong>：学习进度与宝贝原声录音均默认保存在当前设备本地（localStorage），不上传儿童生物声纹。</p>
                <p>• <strong>严格家长门保护</strong>：所有外部设置、数据重置与商业化页面均受成人验证保护。</p>
                <p>• <strong>iPad PWA 支持</strong>：在 iPad Safari 点击「分享 → 添加到主屏幕」，即可全屏横屏运行，获得原生 App 级体验。</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
