import React from 'react';
import { audioEngine } from '../engine/audioEngine';

export type RobotMood = 'happy' | 'asking' | 'silly';

interface GoofyRobotProps {
  mood?: RobotMood;
  size?: number;
  onClick?: () => void;
}

// Supporting IP Character: Goofy Little Robot (Hosts Questions, Sorting & Funny Error Reactions!)
export const GoofyRobot: React.FC<GoofyRobotProps> = ({
  mood = 'happy',
  size = 135,
  onClick,
}) => {
  const isSilly = mood === 'silly';
  const isAsking = mood === 'asking';

  return (
    <button
      type="button"
      onClick={() => {
        audioEngine.playRobotBoop();
        onClick?.();
      }}
      aria-label="Goofy Robot"
      className={`jelly-btn relative focus:outline-none transition-transform duration-200 ${
        isSilly ? 'animate-shake' : ''
      }`}
      style={{ width: size, height: size }}
    >
      {isSilly && (
        <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 text-3xl animate-bounce">
          💫🤪
        </span>
      )}
      <svg viewBox="0 0 210 220" className="h-full w-full drop-shadow-lg">
        {/* Wiggling Antenna */}
        <g className={isSilly || isAsking ? 'animate-antenna' : ''}>
          <line x1="105" y1="54" x2="105" y2="24" stroke="#78909C" strokeWidth="6" strokeLinecap="round" />
          <circle cx="105" cy="20" r="10" fill={isSilly ? '#FF8A65' : '#FFD54F'} />
        </g>

        {/* Rounded pastel body */}
        <rect x="64" y="138" width="82" height="62" rx="22" fill="#B0BEC5" stroke="#FFFFFF" strokeWidth="5" />
        {/* Chest heart / LED */}
        <circle cx="105" cy="168" r="14" fill={isSilly ? '#F06292' : '#4FC3F7'} />

        {/* Cute spring arms */}
        <path d="M64 156 Q40 148 38 168" fill="none" stroke="#78909C" strokeWidth="8" strokeLinecap="round" />
        <path d="M146 156 Q170 148 172 168" fill="none" stroke="#78909C" strokeWidth="8" strokeLinecap="round" />

        {/* Head (tilts when silly!) */}
        <g transform={isSilly ? 'rotate(12 105 94)' : isAsking ? 'rotate(-5 105 94)' : ''}>
          <rect x="46" y="52" width="118" height="84" rx="28" fill="#CFD8DC" stroke="#FFFFFF" strokeWidth="5" />
          {/* Screen Visor */}
          <rect x="60" y="66" width="90" height="54" rx="16" fill="#37474F" />

          {/* LED Eyes */}
          {isSilly ? (
            <>
              <text x="74" y="102" fontSize="22" fill="#FFD54F" fontWeight="900">@</text>
              <text x="116" y="102" fontSize="22" fill="#FF8A65" fontWeight="900">@</text>
            </>
          ) : (
            <g className="animate-eye-blink">
              <circle cx="85" cy="92" r="9" fill="#4FC3F7" />
              <circle cx="125" cy="92" r="9" fill="#4FC3F7" />
              <circle cx="88" cy="89" r="3" fill="#FFFFFF" />
              <circle cx="128" cy="89" r="3" fill="#FFFFFF" />
            </g>
          )}

          {/* LED Mouth */}
          {isSilly ? (
            <path d="M88 110 Q96 102 105 110 T122 110" fill="none" stroke="#FF8A65" strokeWidth="4" strokeLinecap="round" />
          ) : (
            <path d="M90 108 Q105 118 120 108" fill="none" stroke="#81C784" strokeWidth="4" strokeLinecap="round" />
          )}
        </g>
      </svg>
    </button>
  );
};
