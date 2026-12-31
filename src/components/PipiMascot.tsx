import React, { useState } from 'react';
import { audioEngine } from '../engine/audioEngine';

export type PipiMood = 'happy' | 'talking' | 'cheering' | 'sleepy' | 'curious' | 'waving';

interface PipiMascotProps {
  mood?: PipiMood;
  size?: number;
  holdingEmoji?: string;
  onClick?: () => void;
  className?: string;
  speechText?: string;
}

export const PipiMascot: React.FC<PipiMascotProps> = ({
  mood = 'happy',
  size = 120,
  holdingEmoji,
  onClick,
  className = '',
  speechText,
}) => {
  const [giggling, setGiggling] = useState(false);

  const isTalking = mood === 'talking';
  const isCheering = mood === 'cheering' || giggling;
  const isSleepy = mood === 'sleepy';
  const isCurious = mood === 'curious';
  const isWaving = mood === 'waving';

  const handleTap = () => {
    audioEngine.playPipiGiggle();
    setGiggling(true);
    setTimeout(() => setGiggling(false), 650);
    onClick?.();
  };

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      {speechText && (
        <div className="mb-2 max-w-[260px] rounded-3xl bg-white/95 px-4 py-2 text-center text-base font-extrabold text-[#3E3A35] shadow-md border-2 border-[#FFE0B2] animate-pop-in">
          {speechText}
          <div className="mx-auto -mb-3.5 mt-1 h-3 w-3 rotate-45 border-r-2 border-b-2 border-[#FFE0B2] bg-white" />
        </div>
      )}
      <button
        type="button"
        onClick={handleTap}
        aria-label="Pipi Mascot"
        className={`jelly-btn relative focus:outline-none transition-transform duration-200 ${
          isCheering ? 'animate-bounce' : isTalking ? 'scale-105' : ''
        }`}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 220 220" className="h-full w-full drop-shadow-md">
          {/* Tail wags only when actively engaged (talking, cheering, waving) */}
          <g className={isCheering || isTalking || isWaving ? 'animate-tail-wag' : ''}>
            <path
              d="M162 158 C205 150, 214 112, 190 102 C174 96, 164 125, 152 144 Z"
              fill="#FF8A65"
            />
            <path
              d="M190 102 C198 110, 196 123, 185 126 C178 120, 182 108, 190 102 Z"
              fill="#FFF8EE"
            />
          </g>

          {/* Body */}
          <ellipse cx="110" cy="166" rx="48" ry="38" fill="#FF8A65" />
          <ellipse cx="110" cy="172" rx="30" ry="26" fill="#FFF8EE" />

          {/* Expressive Arms (Cheering / Waving / Holding Prop / Rest) */}
          {isCheering ? (
            <>
              <ellipse cx="56" cy="134" rx="14" ry="23" transform="rotate(-42 56 134)" fill="#FF8A65" />
              <ellipse cx="164" cy="134" rx="14" ry="23" transform="rotate(42 164 134)" fill="#FF8A65" />
            </>
          ) : isWaving || holdingEmoji ? (
            <>
              <ellipse cx="64" cy="164" rx="13" ry="20" transform="rotate(18 64 164)" fill="#FF8A65" />
              <ellipse cx="166" cy="138" rx="14" ry="23" transform="rotate(48 166 138)" fill="#FF8A65" />
            </>
          ) : (
            <>
              <ellipse cx="64" cy="164" rx="13" ry="20" transform="rotate(18 64 164)" fill="#FF8A65" />
              <ellipse cx="156" cy="164" rx="13" ry="20" transform="rotate(-18 156 164)" fill="#FF8A65" />
            </>
          )}

          {/* Head Group (tilts curiously when curious!) */}
          <g transform={isCurious ? 'rotate(-8 110 105)' : 'rotate(0 110 105)'}>
            {/* Twitching Ears */}
            <g className={isSleepy ? '' : 'animate-ear-twitch'}>
              <path d="M52 46 L86 76 L46 92 Z" fill="#FF8A65" />
              <path d="M58 56 L78 75 L54 84 Z" fill="#FFE0B2" />
            </g>
            <g>
              <path d="M168 46 L134 76 L174 92 Z" fill="#FF8A65" />
              <path d="M162 56 L142 75 L166 84 Z" fill="#FFE0B2" />
            </g>

            {/* Head */}
            <ellipse cx="110" cy="102" rx="62" ry="52" fill="#FF8A65" />
            <ellipse cx="110" cy="118" rx="44" ry="32" fill="#FFF8EE" />

            {/* Eyes with natural blinking */}
            {isSleepy ? (
              <>
                <path d="M76 96 Q86 105 96 96" fill="none" stroke="#3E3A35" strokeWidth="5" strokeLinecap="round" />
                <path d="M124 96 Q134 105 144 96" fill="none" stroke="#3E3A35" strokeWidth="5" strokeLinecap="round" />
              </>
            ) : isCheering ? (
              <>
                <path d="M76 98 Q86 86 96 98" fill="none" stroke="#3E3A35" strokeWidth="5" strokeLinecap="round" />
                <path d="M124 98 Q134 86 144 98" fill="none" stroke="#3E3A35" strokeWidth="5" strokeLinecap="round" />
              </>
            ) : (
              <g className="animate-eye-blink">
                <circle cx="86" cy="95" r={isCurious ? 11 : 9.5} fill="#3E3A35" />
                <circle cx="134" cy="95" r={isCurious ? 11 : 9.5} fill="#3E3A35" />
                <circle cx="89" cy="91" r="3.4" fill="#FFFFFF" />
                <circle cx="137" cy="91" r="3.4" fill="#FFFFFF" />
              </g>
            )}

            {/* Rosy Blush */}
            <ellipse cx="68" cy="112" rx="10" ry="5.5" fill="#F06292" opacity={isCheering ? 0.65 : 0.45} />
            <ellipse cx="152" cy="112" rx="10" ry="5.5" fill="#F06292" opacity={isCheering ? 0.65 : 0.45} />

            {/* Nose */}
            <ellipse cx="110" cy="109" rx="8" ry="5.5" fill="#3E3A35" />

            {/* Mouth */}
            {isTalking ? (
              <ellipse cx="110" cy="126" rx="11" ry="9" fill="#E57373" stroke="#3E3A35" strokeWidth="3.5" />
            ) : isSleepy ? (
              <circle cx="110" cy="124" r="5" fill="#3E3A35" />
            ) : isCurious ? (
              <circle cx="110" cy="126" r="7" fill="#E57373" stroke="#3E3A35" strokeWidth="3.5" />
            ) : (
              <path d="M97 121 Q110 134 123 121" fill="none" stroke="#3E3A35" strokeWidth="4.5" strokeLinecap="round" />
            )}
          </g>

          {/* Cute scarf */}
          <path d="M72 146 Q110 162 148 146 L142 158 Q110 172 78 158 Z" fill="#4FC3F7" />
          <circle cx="110" cy="160" r="7" fill="#FFD54F" />
        </svg>

        {/* Optional Held Prop (e.g. Picnic Basket or Fruit held up in Pipi's paw!) */}
        {holdingEmoji && (
          <span className="pointer-events-none absolute -right-3 bottom-6 text-4xl drop-shadow-md animate-bounce">
            {holdingEmoji}
          </span>
        )}
      </button>
    </div>
  );
};
