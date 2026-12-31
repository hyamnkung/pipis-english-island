import React, { useState } from 'react';
import { Plus, Play, Trash2, ArrowLeft, RotateCcw, Settings } from 'lucide-react';
import { UserProfile } from '../store/useAppStore';
import { SceneBackdrop } from './SceneBackdrop';
import { PipiMascot } from './PipiMascot';
import { audioEngine } from '../engine/audioEngine';

interface ProfileSelectorProps {
  profiles: UserProfile[];
  onSelect: (profile: UserProfile) => void;
  onCreate: (name: string, avatar: string) => UserProfile;
  onClearData: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenSettings: () => void;
}

const AVATARS = ['🦊', '🐻', '🐰', '🐼', '🦁', '🐥'];

export const ProfileSelector: React.FC<ProfileSelectorProps> = ({
  profiles,
  onSelect,
  onCreate,
  onClearData,
  onDelete,
  onOpenSettings,
}) => {
  const [creating, setCreating] = useState(profiles.length === 0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [error, setError] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('请先输入小朋友的昵称哦～');
      return;
    }
    if (profiles.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('这个名字已经存在啦，换一个吧！');
      return;
    }
    const created = onCreate(trimmed, avatar);
    onSelect(created);
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-6 py-6">
      <SceneBackdrop zone="meadow" />

      {/* Top-Right Quick Settings / Offline Resource Checker */}
      <button
        type="button"
        onClick={() => {
          audioEngine.playClick();
          onOpenSettings();
        }}
        style={{ top: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
        className="jelly-btn absolute right-6 z-20 flex h-13 items-center gap-2 rounded-full border-4 border-white bg-white/95 px-4 text-sm font-black text-[#5C544B] shadow-lg"
      >
        <Settings className="h-5 w-5 text-[#4FC3F7]" />
        <span>设置 / 离线包</span>
      </button>

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center">
        <div className="mb-2 flex items-center gap-4">
          <PipiMascot mood="waving" size={105} />
          <div className="text-left">
            <h1 className="text-4xl font-black tracking-tight text-[#3E3A35]">
              Pipi’s English Island
            </h1>
            <p className="text-base font-bold text-[#6E655B]">
              {creating
                ? '欢迎来到皮皮英语岛！先为小朋友创建一个专属学习档案吧'
                : '今天是哪位小朋友来皮皮岛探险呀？点击头像继续学习'}
            </p>
          </div>
        </div>

        {/* CREATE NEW PROFILE FORM (First-time or "+ Add Child") */}
        {creating ? (
          <form
            onSubmit={handleCreateSubmit}
            className="mt-4 w-full max-w-lg rounded-[2.8rem] border-8 border-white bg-white/95 p-8 shadow-2xl animate-pop-in"
          >
            {profiles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setError('');
                }}
                className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-[#7A7267] hover:text-[#3E3A35]"
              >
                <ArrowLeft className="h-4 w-4" />
                返回选择已有用户
              </button>
            )}

            <div className="text-center">
              <div className="text-lg font-black text-[#3E3A35]">1. 选择喜欢的动物头像</div>
              <div className="mt-3 flex items-center justify-center gap-3">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => {
                      audioEngine.playPop();
                      setAvatar(av);
                    }}
                    className={`jelly-btn flex h-16 w-16 items-center justify-center rounded-full border-4 text-4xl shadow transition-all ${
                      avatar === av
                        ? 'scale-115 border-[#FFD54F] bg-[#FFF8E1] ring-4 ring-[#FFD54F]/40'
                        : 'border-white bg-[#FAF6EE]'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-center text-lg font-black text-[#3E3A35]">
                2. 输入小朋友的昵称 / 英文名
              </label>
              <input
                type="text"
                maxLength={16}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="例如：乐乐 / Mia / Leo"
                className="mt-3 w-full rounded-2xl border-4 border-[#FFE0B2] bg-[#FAF6EE] px-5 py-3.5 text-center text-2xl font-black text-[#3E3A35] outline-none focus:border-[#FF8A65]"
                autoFocus
              />
              {error && (
                <p className="mt-2 text-center text-sm font-bold text-[#EF5350]">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="jelly-btn mt-6 flex h-16 w-full items-center justify-center gap-3 rounded-full border-4 border-white bg-[#FF8A65] text-2xl font-black text-white shadow-xl animate-breathe"
            >
              <Play className="h-7 w-7 fill-current" />
              <span>创建并开始探险！</span>
            </button>
          </form>
        ) : (
          /* EXISTING PROFILES PICKER */
          <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-6 animate-pop-in">
            {profiles.map((p) => {
              const doneLevels = Object.values(p.data.completedLevels).reduce(
                (acc, arr) => acc + arr.length,
                0
              );
              return (
                <div key={p.id} className="relative">
                  <button
                    type="button"
                    onClick={() => onSelect(p)}
                    className="jelly-btn flex h-56 w-52 flex-col items-center justify-between rounded-[2.6rem] border-8 border-white bg-white/95 p-5 shadow-2xl hover:border-[#FFD54F]"
                  >
                    <div className="flex h-22 w-22 items-center justify-center rounded-full bg-[#FFF8E1] text-6xl shadow-inner">
                      {p.avatar}
                    </div>
                    <div className="text-2xl font-black text-[#3E3A35] truncate max-w-full">
                      {p.name}
                    </div>
                    <div className="flex items-center gap-3 rounded-full bg-[#FAF6EE] px-4 py-1 text-sm font-extrabold text-[#6E655B]">
                      <span>⭐ {p.data.stars}</span>
                      <span>·</span>
                      <span>{doneLevels}/120 关</span>
                    </div>
                  </button>

                  {/* Clear specific user's cached progress & Delete user buttons */}
                  <div className="absolute -top-2 -right-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`确定要清除「${p.name}」的学习进度与缓存数据（保留账号）吗？`)) {
                          audioEngine.playClick();
                          onClearData(p.id);
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#FFF3E0] text-[#FB8C00] shadow hover:bg-[#FB8C00] hover:text-white"
                      title="清除该用户学习进度/缓存"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`确定要彻底删除「${p.name}」及其所有缓存数据吗？`)) {
                          audioEngine.playClick();
                          onDelete(p.id);
                          if (profiles.length <= 1) setCreating(true);
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#FFEBEE] text-[#E57373] shadow hover:bg-[#EF5350] hover:text-white"
                      title="删除该用户"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Add New Child Card */}
            <button
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setName('');
                setError('');
                setCreating(true);
              }}
              className="jelly-btn flex h-56 w-48 flex-col items-center justify-center gap-3 rounded-[2.6rem] border-6 border-dashed border-white bg-white/65 p-5 text-[#6E655B] shadow-xl hover:bg-white/90"
            >
              <div className="flex h-18 w-18 items-center justify-center rounded-full bg-[#E6F2F8] text-[#4FC3F7]">
                <Plus className="h-10 w-10 stroke-[3]" />
              </div>
              <span className="text-lg font-black">添加小朋友</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
