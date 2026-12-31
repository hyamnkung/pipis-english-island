import React from 'react';
import { audioEngine } from '../engine/audioEngine';

interface SingingBluebirdProps {
  singing?: boolean;
  size?: number;
  onClick?: () => void;
}

// Supporting IP Character: Singing Bluebird (Hosts Songs, Chants & Rhythm!)
export const SingingBluebird: React.FC<SingingBluebirdProps> = ({
  singing = false,
  size = 130,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={() => {
        audioEngine.playBirdChirp();
        onClick?.();
      }}
      aria-label="Singing Bluebird"
      className={`jelly-btn relative focus:outline-none transition-transform duration-200 ${
        singing ? 'animate-bounce' : ''
      }`}
      style={{ width: size, height: size }}
    >
      {singing && (
        <span className="pointer-events-none absolute -top-4 -right-2 text-3xl animate-bounce">
          🎵
        </span>
      )}
      <svg viewBox="0 0 200 200" className="h-full w-full drop-shadow-lg">
        {/* Tail feathers */}
        <path d="M148 122 L188 104 L178 134 Z" fill="#0288D1" />
        {/* Round body */}
        <ellipse cx="102" cy="116" rx="58" ry="50" fill="#4FC3F7" />
        {/* Cream belly */}
        <ellipse cx="94" cy="134" rx="34" ry="26" fill="#E1F5FE" />
        {/* Cute head tuft */}
        <path d="M96 66 Q104 42 114 62 Q122 46 122 68 Z" fill="#29B6F6" />
        {/* Flapping wing */}
        <g className={singing ? 'animate-wing-flap' : ''}>
          <ellipse cx="122" cy="118" rx="30" ry="18" transform="rotate(-18 122 118)" fill="#039BE5" />
        </g>
        {/* Big expressive eyes */}
        <g className="animate-eye-blink">
          <circle cx="76" cy="96" r="10" fill="#263238" />
          <circle cx="79" cy="92" r="3.5" fill="#FFFFFF" />
        </g>
        {/* Rosy cheek */}
        <ellipse cx="88" cy="112" rx="10" ry="5.5" fill="#F06292" opacity="0.5" />
        {/* Singing Beak */}
        {singing ? (
          <>
            <path d="M44 98 L62 90 L62 104 Z" fill="#FFB74D" />
            <path d="M46 108 L62 104 L62 116 Z" fill="#FF8A65" />
          </>
        ) : (
          <path d="M42 102 L62 94 L62 110 Z" fill="#FFB74D" />
        )}
        {/* Little feet */}
        <path d="M88 164 L84 180 M112 164 L116 180" stroke="#FF8A65" strokeWidth="6" strokeLinecap="round" />
      </svg>
    </button>
  );
};
