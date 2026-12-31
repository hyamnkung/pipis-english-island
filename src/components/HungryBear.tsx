import React from 'react';
import { audioEngine } from '../engine/audioEngine';

export type BearState = 'idle' | 'eager' | 'happy';

interface HungryBearProps {
  state: BearState;
  thoughtEmoji?: string;
  showThoughtHint?: boolean;
  onClick?: () => void;
}

export const HungryBear: React.FC<HungryBearProps> = ({
  state,
  thoughtEmoji,
  showThoughtHint = false,
  onClick,
}) => {
  const isEager = state === 'eager';
  const isHappy = state === 'happy';

  return (
    <div className="relative flex flex-col items-center">
      {/* Visual-first Thought Bubble (shows faint silhouette hint when child needs help!) */}
      {thoughtEmoji && (
        <div
          className={`mb-1 flex h-18 w-22 items-center justify-center rounded-full border-4 border-white bg-white/95 shadow-lg transition-all duration-300 ${
            showThoughtHint ? 'scale-110 ring-4 ring-[#FFD54F]' : 'opacity-90'
          }`}
        >
          <span
            className={`text-4xl transition-all ${
              showThoughtHint ? 'opacity-100 scale-110' : 'opacity-35 grayscale blur-[1px]'
            }`}
          >
            {thoughtEmoji}
          </span>
          <div className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 bg-white" />
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          if (!isHappy) audioEngine.playBearTummyRumble();
          onClick?.();
        }}
        aria-label="Hungry Bear"
        className={`jelly-btn relative focus:outline-none transition-transform duration-200 ${
          isHappy ? 'scale-110 animate-bounce' : isEager ? 'scale-110' : 'animate-float'
        }`}
        style={{ width: 230, height: 230 }}
      >
        <svg viewBox="0 0 240 245" className="h-full w-full drop-shadow-xl">
          {/* Cozy Checkered Picnic Blanket under Bear */}
          <ellipse cx="120" cy="222" rx="105" ry="20" fill="#FFAB91" stroke="#FFFFFF" strokeWidth="4" />
          <ellipse cx="120" cy="222" rx="72" ry="12" fill="#FFF3E0" opacity="0.65" />

          {/* Bear Body + Cute picnic bib */}
          <ellipse cx="120" cy="184" rx="68" ry="46" fill="#A1887F" />
          <path d="M84 156 Q120 198 156 156 L148 205 Q120 220 92 205 Z" fill="#FFF8E1" stroke="#FF8A65" strokeWidth="4" />

          {/* Paws: Pats tummy when idle/hungry, lifts excitedly when food is near! */}
          {isEager || isHappy ? (
            <>
              <ellipse cx="52" cy="148" rx="20" ry="24" transform="rotate(-35 52 148)" fill="#8D6E63" />
              <ellipse cx="188" cy="148" rx="20" ry="24" transform="rotate(35 188 148)" fill="#8D6E63" />
            </>
          ) : (
            <>
              <ellipse cx="86" cy="190" rx="20" ry="16" transform="rotate(18 86 190)" fill="#8D6E63" />
              <ellipse cx="154" cy="190" rx="20" ry="16" transform="rotate(-18 154 190)" fill="#8D6E63" />
            </>
          )}

          {/* Round Bear Ears */}
          <circle cx="64" cy="64" r="26" fill="#8D6E63" />
          <circle cx="176" cy="64" r="26" fill="#8D6E63" />
          <circle cx="64" cy="64" r="14" fill="#D7CCC8" />
          <circle cx="176" cy="64" r="14" fill="#D7CCC8" />

          {/* Head */}
          <ellipse cx="120" cy="112" rx="72" ry="62" fill="#8D6E63" />
          {/* Snout */}
          <ellipse cx="120" cy="132" rx="34" ry="26" fill="#EFEBE9" />

          {/* Eyes */}
          {isHappy ? (
            <>
              <path d="M78 102 Q90 88 102 102" fill="none" stroke="#3E2723" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M138 102 Q150 88 162 102" fill="none" stroke="#3E2723" strokeWidth="5.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="90" cy="100" r={isEager ? 12 : 10} fill="#3E2723" />
              <circle cx="150" cy="100" r={isEager ? 12 : 10} fill="#3E2723" />
              <circle cx="94" cy="96" r="4" fill="#FFFFFF" />
              <circle cx="154" cy="96" r="4" fill="#FFFFFF" />
            </>
          )}

          {/* Rosy cheeks */}
          <ellipse cx="68" cy="122" rx="13" ry="7" fill="#F06292" opacity={isHappy ? 0.65 : 0.4} />
          <ellipse cx="172" cy="122" rx="13" ry="7" fill="#F06292" opacity={isHappy ? 0.65 : 0.4} />

          {/* Nose */}
          <ellipse cx="120" cy="120" rx="12" ry="8" fill="#3E2723" />

          {/* Mouth: Opens WIDE when food is dragged near! */}
          {isEager ? (
            <g>
              <ellipse cx="120" cy="144" rx="22" ry="18" fill="#D84315" stroke="#3E2723" strokeWidth="4" />
              <ellipse cx="120" cy="154" rx="13" ry="7" fill="#FF8A65" />
            </g>
          ) : isHappy ? (
            <path d="M100 136 Q120 156 140 136" fill="#FF8A65" stroke="#3E2723" strokeWidth="4.5" strokeLinecap="round" />
          ) : (
            <path d="M106 138 Q120 148 134 138" fill="none" stroke="#3E2723" strokeWidth="4.5" strokeLinecap="round" />
          )}
        </svg>

        {isHappy && (
          <span className="pointer-events-none absolute -top-2 right-2 text-4xl animate-bounce">
            💖
          </span>
        )}
      </button>
    </div>
  );
};
