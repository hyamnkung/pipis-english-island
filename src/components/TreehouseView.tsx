import React, { useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { CURRICULUM_UNITS } from '../data/curriculum';
import { PlacedSticker } from '../store/useAppStore';
import { audioEngine } from '../engine/audioEngine';
import { PipiMascot, PipiMood } from './PipiMascot';

interface TreehouseViewProps {
  unlockedRewards: string[];
  placedStickers: PlacedSticker[];
  onPlaceSticker: (sticker: PlacedSticker) => void;
  onRemoveSticker: (id: string) => void;
  onBack: () => void;
}

export const TreehouseView: React.FC<TreehouseViewProps> = ({
  unlockedRewards,
  placedStickers,
  onPlaceSticker,
  onRemoveSticker,
  onBack,
}) => {
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [speech, setSpeech] = useState<string>('Welcome to my treehouse!');
  const [selectedPlacedId, setSelectedPlacedId] = useState<string | null>(null);

  const availableRewards = CURRICULUM_UNITS.map((u) => u.reward).filter((r) =>
    unlockedRewards.includes(r.id)
  );

  const handleAddSticker = (reward: { id: string; emoji: string; word: string; name: string }) => {
    audioEngine.unlock();
    audioEngine.playMagicSparkle();
    const x = 18 + Math.round(Math.random() * 64);
    const y = 26 + Math.round(Math.random() * 48);
    onPlaceSticker({
      id: `st-${Date.now()}`,
      rewardId: reward.id,
      emoji: reward.emoji,
      word: reward.word,
      x,
      y,
    });
    setPipiMood('cheering');
    setSpeech(`${reward.name}! So pretty!`);
    audioEngine.speak(`Look! ${reward.name}! ${reward.word}!`, {
      onEnd: () => setPipiMood('happy'),
    });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedPlacedId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(15, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
    const found = placedStickers.find((s) => s.id === selectedPlacedId);
    if (found) {
      audioEngine.playPop();
      onPlaceSticker({ ...found, x, y });
    }
    setSelectedPlacedId(null);
  };

  return (
    <div
      className="flex h-full w-full flex-col justify-between bg-gradient-to-b from-[#E6F2F8] via-[#F1F8E9] to-[#C5E1A5] px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      {/* Top Bar */}
      <div className="z-20 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            audioEngine.playClick();
            onBack();
          }}
          className="jelly-btn flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-white text-[#3E3A35] shadow-md"
        >
          <ArrowLeft className="h-7 w-7" />
        </button>

        <div className="rounded-full border-4 border-white bg-white/90 px-6 py-2 text-2xl font-black text-[#3E3A35] shadow-md">
          🌳 Pipi’s Treehouse
        </div>

        <div className="w-14" />
      </div>

      {/* Interactive Treehouse Garden Canvas */}
      <div
        onClick={handleCanvasClick}
        className="relative my-3 flex-1 overflow-hidden rounded-[2.5rem] border-8 border-white bg-gradient-to-b from-[#D7EFFA] via-[#EAF7E4] to-[#AED581] shadow-inner"
      >
        {/* Decorative Storybook Treehouse SVG */}
        <svg viewBox="0 0 800 400" className="pointer-events-none absolute inset-0 h-full w-full opacity-90">
          <circle cx="110" cy="80" r="42" fill="#FFD54F" opacity="0.8" />
          {/* Trunk */}
          <rect x="360" y="190" width="80" height="210" rx="18" fill="#8D6E63" />
          {/* Canopy */}
          <circle cx="400" cy="145" r="115" fill="#81C784" />
          <circle cx="315" cy="165" r="75" fill="#66BB6A" />
          <circle cx="485" cy="165" r="75" fill="#66BB6A" />
          {/* Little wooden house */}
          <rect x="342" y="135" width="116" height="82" rx="12" fill="#FFE0B2" stroke="#8D6E63" strokeWidth="6" />
          <path d="M326 142 L400 84 L474 142 Z" fill="#FF8A65" stroke="#8D6E63" strokeWidth="6" />
          <circle cx="400" cy="175" r="18" fill="#4FC3F7" stroke="#8D6E63" strokeWidth="5" />
        </svg>

        {/* Pipi Petting Spot */}
        <div className="absolute bottom-4 left-8 z-10">
          <PipiMascot
            mood={pipiMood}
            size={125}
            speechText={speech}
            onClick={() => {
              audioEngine.playSuccess();
              setPipiMood('cheering');
              setSpeech('Hehe! I love you!');
              audioEngine.speak('Hehe! I love our treehouse! Tap stickers to decorate!', {
                onEnd: () => setPipiMood('happy'),
              });
            }}
          />
        </div>

        {/* Placed Interactive Stickers */}
        {placedStickers.map((st) => {
          const isSelected = selectedPlacedId === st.id;
          return (
            <div
              key={st.id}
              style={{ left: `${st.x}%`, top: `${st.y}%` }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  audioEngine.playPop();
                  audioEngine.speak(st.word);
                  setSelectedPlacedId(isSelected ? null : st.id);
                }}
                className={`jelly-btn relative rounded-3xl p-2 text-6xl drop-shadow-md ${
                  isSelected ? 'bg-white/75 ring-4 ring-[#FFD54F]' : ''
                }`}
              >
                {st.emoji}
              </button>
              {isSelected && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveSticker(st.id);
                    setSelectedPlacedId(null);
                  }}
                  className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#EF5350] text-white shadow"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Sticker Tray */}
      <div className="no-scrollbar flex items-center gap-3 overflow-x-auto rounded-3xl border-4 border-white bg-white/90 px-4 py-2.5 shadow-md">
        <span className="flex-shrink-0 text-sm font-black text-[#7A7267]">Tap to add:</span>
        {availableRewards.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => handleAddSticker(r)}
            className="jelly-btn flex h-14 flex-shrink-0 items-center gap-2 rounded-2xl bg-[#FAF6EE] px-4 text-base font-extrabold text-[#3E3A35] shadow-sm border-2 border-[#FFE0B2]"
          >
            <span className="text-3xl">{r.emoji}</span>
            <span>{r.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
