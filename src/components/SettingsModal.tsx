import React, { useState } from 'react';
import { X, Settings, Download, Volume2 } from 'lucide-react';
import { AppSettings } from '../store/useAppStore';
import { OfflinePacksPanel } from './OfflinePacksPanel';
import { audioEngine } from '../engine/audioEngine';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdateSettings?: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [tab, setTab] = useState<'offline' | 'audio'>('offline');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm sm:p-6">
      <div className="flex h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[2.2rem] bg-[#F7F5F0] text-[#3E3A35] shadow-2xl animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7E2D8] bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF8A65]">
              <Settings className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-black">应用设置 · 离线资源中心</h2>
              <p className="text-xs font-bold text-[#7A7267]">
                查看离线资源包断点下载进度，确认是否已满足完全断网运行条件
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-[#F5F2EC] text-[#5C544B] hover:bg-[#EFEAE2]"
            aria-label="关闭设置"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Top Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-[#E7E2D8] bg-white px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('offline')}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-black transition-all ${
              tab === 'offline'
                ? 'bg-[#4FC3F7] text-white shadow'
                : 'bg-[#FAF6EE] text-[#5C544B]'
            }`}
          >
            <Download className="h-4 w-4" />
            <span>离线资源与断点下载</span>
          </button>

          {onUpdateSettings && (
            <button
              type="button"
              onClick={() => setTab('audio')}
              className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-black transition-all ${
                tab === 'audio'
                  ? 'bg-[#FF8A65] text-white shadow'
                  : 'bg-[#FAF6EE] text-[#5C544B]'
              }`}
            >
              <Volume2 className="h-4 w-4" />
              <span>声音与护眼快捷设置</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'offline' ? (
            <OfflinePacksPanel />
          ) : (
            onUpdateSettings && (
              <div className="mx-auto max-w-2xl space-y-4">
                <div className="rounded-3xl bg-white p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                    <div>
                      <div className="font-extrabold">背景绘本乐队音乐（BGM）</div>
                      <div className="text-xs text-[#7A7267]">4 首轻快曲目自动轮播，配音时自动压低</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.bgmEnabled}
                      onChange={(e) => onUpdateSettings({ bgmEnabled: e.target.checked })}
                      className="h-6 w-6 accent-[#FF8A65]"
                    />
                  </div>

                  <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                    <div>
                      <div className="font-extrabold">交互拟音（SFX）</div>
                      <div className="text-xs text-[#7A7267]">点击、咬苹果、魔法风铃与麦克风“叮！”提示音</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.sfxEnabled}
                      onChange={(e) => onUpdateSettings({ sfxEnabled: e.target.checked })}
                      className="h-6 w-6 accent-[#FF8A65]"
                    />
                  </div>

                  <div className="flex items-center justify-between border-b border-[#F0ECE4] pb-4">
                    <div>
                      <div className="font-extrabold">美式英语朗读音色</div>
                      <div className="text-xs text-[#7A7267]">默认使用内置标准美式童声 MP3（离线可用）</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ voiceStyle: 'child', preferredVoiceName: 'auto' });
                          audioEngine.setVoiceConfig('child', 'auto');
                          audioEngine.speak('Hello! I am Pipi! Red apple, yellow banana! Yummy!');
                        }}
                        className={`rounded-xl px-4 py-2 text-xs font-black ${
                          settings.voiceStyle === 'child'
                            ? 'bg-[#FF8A65] text-white'
                            : 'bg-[#FAF6EE] text-[#5C544B]'
                        }`}
                      >
                        🦊 标准美式童声
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ voiceStyle: 'teacher' });
                          audioEngine.setVoiceConfig('teacher', settings.preferredVoiceName);
                          audioEngine.speak('Hello! Let us learn English together.');
                        }}
                        className={`rounded-xl px-4 py-2 text-xs font-black ${
                          settings.voiceStyle === 'teacher'
                            ? 'bg-[#4FC3F7] text-white'
                            : 'bg-[#FAF6EE] text-[#5C544B]'
                        }`}
                      >
                        👩‍🏫 温柔外教女声
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-extrabold">单次护眼时长提醒</div>
                      <div className="text-xs text-[#7A7267]">到点后皮皮打哈欠提醒休息</div>
                    </div>
                    <div className="flex gap-2">
                      {([10, 15, 20] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateSettings({ sessionLimitMinutes: m })}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-black ${
                            settings.sessionLimitMinutes === m
                              ? 'bg-[#FF8A65] text-white'
                              : 'bg-[#FAF6EE] text-[#5C544B]'
                          }`}
                        >
                          {m} 分钟
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
