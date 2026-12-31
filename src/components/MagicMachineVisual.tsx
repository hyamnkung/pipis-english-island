import React from 'react';
import { MagicMachineType } from '../data/curriculum';

interface MagicMachineVisualProps {
  type: MagicMachineType;
  itemEmoji: string;
  itemColor: string;
  volume: number; // 0..1 live voice energy
  listening: boolean;
  triggered: boolean;
}

export const MagicMachineVisual: React.FC<MagicMachineVisualProps> = ({
  type,
  itemEmoji,
  itemColor,
  volume,
  listening,
  triggered,
}) => {
  const energy = triggered ? 1 : listening ? Math.max(0.18, volume) : 0;

  if (type === 'rocket') {
    return (
      <div
        className={`relative flex h-68 w-68 flex-col items-center justify-center transition-all duration-700 ${
          triggered ? '-translate-y-12 scale-110' : listening && volume > 0.12 ? 'animate-shake' : ''
        }`}
      >
        <svg viewBox="0 0 240 260" className="h-full w-full drop-shadow-2xl">
          {/* Launchpad */}
          <rect x="42" y="218" width="156" height="18" rx="9" fill="#90A4AE" />
          {/* Rocket Flame reacts to voice volume! */}
          {(energy > 0.05 || triggered) && (
            <g transform={`translate(120, 198) scale(${0.7 + energy * 0.9})`}>
              <path d="M-24 0 Q0 68 24 0 Z" fill="#FF7043" />
              <path d="M-13 0 Q0 42 13 0 Z" fill="#FFD54F" />
            </g>
          )}
          {/* Fins */}
          <path d="M72 154 L42 198 L76 190 Z" fill="#EF5350" />
          <path d="M168 154 L198 198 L164 190 Z" fill="#EF5350" />
          {/* Body */}
          <path d="M120 22 C164 62, 168 138, 158 194 L82 194 C72 138, 76 62, 120 22 Z" fill="#FFF8EE" stroke="#FF8A65" strokeWidth="6" />
          {/* Nose cone */}
          <path d="M120 22 C138 42, 148 60, 152 74 L88 74 C92 60, 102 42, 120 22 Z" fill="#FF8A65" />
          {/* Window */}
          <circle cx="120" cy="128" r="34" fill="#E1F5FE" stroke="#4FC3F7" strokeWidth="7" />
        </svg>
        <span className="pointer-events-none absolute top-[43%] text-5xl">{itemEmoji}</span>
        {triggered && (
          <span className="pointer-events-none absolute -top-4 text-5xl animate-bounce">🌟🚀🌟</span>
        )}
      </div>
    );
  }

  if (type === 'chest') {
    return (
      <div
        className={`relative flex h-68 w-72 flex-col items-center justify-center ${
          listening && volume > 0.12 && !triggered ? 'animate-shake' : ''
        }`}
      >
        {/* Golden light rays when triggered or loud */}
        {(triggered || energy > 0.25) && (
          <div
            className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#FFD54F]/45 blur-xl transition-opacity"
            style={{ opacity: triggered ? 1 : energy }}
          />
        )}
        <svg viewBox="0 0 260 230" className="relative z-10 h-full w-full drop-shadow-2xl">
          {/* Chest base */}
          <rect x="40" y="112" width="180" height="88" rx="18" fill="#8D6E63" stroke="#5D4037" strokeWidth="6" />
          <rect x="40" y="112" width="180" height="18" fill="#FFD54F" />
          {/* Chest Lid (opens up on trigger!) */}
          <g transform={triggered ? 'translate(0, -34) rotate(-14 40 112)' : 'translate(0, 0)'}>
            <path d="M36 112 C36 62, 224 62, 224 112 Z" fill="#A1887F" stroke="#5D4037" strokeWidth="6" />
            <rect x="116" y="70" width="28" height="44" rx="6" fill="#FFD54F" />
          </g>
          {/* Golden Lock */}
          <circle cx="130" cy="128" r="16" fill="#FFD54F" stroke="#F57F17" strokeWidth="4" />
        </svg>
        <span
          className={`pointer-events-none absolute z-20 text-6xl transition-all duration-500 ${
            triggered ? '-translate-y-16 scale-125 animate-bounce' : 'translate-y-6'
          }`}
        >
          {itemEmoji}
        </span>
      </div>
    );
  }

  if (type === 'windmill') {
    return (
      <div className="relative flex h-68 w-68 flex-col items-center justify-center">
        <svg viewBox="0 0 240 250" className="h-full w-full drop-shadow-2xl">
          {/* Tower */}
          <path d="M88 228 L102 108 L138 108 L152 228 Z" fill="#FFF8EE" stroke="#FF8A65" strokeWidth="6" />
          <path d="M108 228 L108 186 A12 12 0 0 1 132 186 L132 228 Z" fill="#4FC3F7" />
          {/* Spinning Blades */}
          <g
            style={{
              transformOrigin: '120px 105px',
              animation:
                triggered || energy > 0.1
                  ? `spinSlow ${triggered ? '0.9s' : `${Math.max(1.2, 4 - energy * 3)}s`} linear infinite`
                  : 'none',
            }}
          >
            <rect x="110" y="25" width="20" height="75" rx="10" fill="#FF8A65" />
            <rect x="110" y="110" width="20" height="75" rx="10" fill="#FFD54F" />
            <rect x="40" y="95" width="75" height="20" rx="10" fill="#4FC3F7" />
            <rect x="125" y="95" width="75" height="20" rx="10" fill="#81C784" />
            <circle cx="120" cy="105" r="24" fill="#FFFFFF" stroke="#FF8A65" strokeWidth="5" />
          </g>
        </svg>
        <span className="pointer-events-none absolute top-[32%] text-4xl">{itemEmoji}</span>
        {triggered && (
          <span className="pointer-events-none absolute -top-2 text-5xl animate-bounce">🌈✨</span>
        )}
      </div>
    );
  }

  // Default: 'blender' (Magic Juicer with live rising juice level!)
  const juiceHeight = Math.round(energy * 92);
  return (
    <div
      className={`relative flex h-68 w-68 flex-col items-center justify-center ${
        listening && volume > 0.12 && !triggered ? 'animate-shake' : ''
      }`}
    >
      <svg viewBox="0 0 240 260" className="h-full w-full drop-shadow-2xl">
        {/* Base motor */}
        <path d="M62 184 L178 184 L190 232 L50 232 Z" fill="#FF8A65" stroke="#FFFFFF" strokeWidth="5" />
        <circle cx="120" cy="208" r="12" fill="#FFD54F" />
        {/* Glass Pitcher */}
        <path d="M66 56 L174 56 L164 184 L76 184 Z" fill="#FFFFFF" fillOpacity="0.82" stroke="#4FC3F7" strokeWidth="6" />
        {/* Rising Colorful Juice driven by Voice Energy */}
        {juiceHeight > 0 && (
          <rect
            x="76"
            y={180 - juiceHeight}
            width="88"
            height={juiceHeight}
            rx="10"
            fill={itemColor}
            opacity="0.72"
          />
        )}
        {/* Lid */}
        <rect x="58" y="42" width="124" height="18" rx="9" fill="#4FC3F7" />
        <circle cx="120" cy="36" r="10" fill="#FFD54F" />
      </svg>
      <span
        className={`pointer-events-none absolute top-[34%] text-6xl transition-transform ${
          triggered ? 'scale-125 animate-bounce' : listening ? 'animate-spin-slow' : ''
        }`}
      >
        {triggered ? '🍹' : itemEmoji}
      </span>
      {triggered && (
        <span className="pointer-events-none absolute -top-2 text-5xl animate-bounce">✨🎉✨</span>
      )}
    </div>
  );
};
