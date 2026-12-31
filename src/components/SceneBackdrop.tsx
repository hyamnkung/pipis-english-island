import React from 'react';
import { MapZone } from '../data/curriculum';

interface SceneBackdropProps {
  zone: MapZone;
  className?: string;
}

export const SceneBackdrop: React.FC<SceneBackdropProps> = ({ zone, className = '' }) => {
  if (zone === 'cosmos') {
    return (
      <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
        <svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="cosmosSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3F51B5" />
              <stop offset="55%" stopColor="#7E57C2" />
              <stop offset="100%" stopColor="#CE93D8" />
            </linearGradient>
          </defs>
          <rect width="1200" height="750" fill="url(#cosmosSky)" />
          {/* Twinkling stars */}
          {[
            [120, 90, 4], [280, 140, 3], [460, 70, 5], [700, 110, 4],
            [920, 85, 5], [1080, 150, 3], [190, 260, 3], [840, 220, 4], [1020, 290, 4],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#FFF59D" opacity={0.85} />
          ))}
          {/* Cute ringed planet */}
          <g opacity="0.85">
            <circle cx="1010" cy="145" r="46" fill="#FFAB91" />
            <ellipse cx="1010" cy="145" rx="78" ry="16" fill="none" stroke="#FFE082" strokeWidth="7" transform="rotate(-14 1010 145)" />
          </g>
          {/* Soft pastel hills */}
          <path d="M0 570 Q300 480 620 555 T1200 540 L1200 750 L0 750 Z" fill="#B39DDB" opacity="0.7" />
          <path d="M0 625 Q350 560 720 620 T1200 600 L1200 750 L0 750 Z" fill="#E1BEE7" />
        </svg>
      </div>
    );
  }

  if (zone === 'forest') {
    return (
      <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
        <svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="forestSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B3E5FC" />
              <stop offset="60%" stopColor="#E1F5FE" />
              <stop offset="100%" stopColor="#E8F5E9" />
            </linearGradient>
          </defs>
          <rect width="1200" height="750" fill="url(#forestSky)" />
          {/* Warm sun */}
          <circle cx="1040" cy="110" r="52" fill="#FFD54F" />
          <circle cx="1040" cy="110" r="70" fill="#FFD54F" opacity="0.25" />
          {/* Clouds */}
          <g className="animate-cloud" opacity="0.9">
            <ellipse cx="210" cy="120" rx="58" ry="26" fill="#FFFFFF" />
            <circle cx="185" cy="108" r="24" fill="#FFFFFF" />
            <circle cx="225" cy="105" r="28" fill="#FFFFFF" />
          </g>
          {/* Back mountains & pines */}
          <path d="M0 530 Q260 410 560 500 T1200 470 L1200 750 L0 750 Z" fill="#A5D6A7" />
          {/* Left & Right Storybook Trees */}
          <g>
            <rect x="68" y="420" width="28" height="120" rx="10" fill="#8D6E63" />
            <circle cx="82" cy="390" r="64" fill="#66BB6A" />
            <circle cx="52" cy="420" r="42" fill="#81C784" />
          </g>
          <g>
            <rect x="1095" y="410" width="28" height="130" rx="10" fill="#8D6E63" />
            <circle cx="1109" cy="380" r="66" fill="#66BB6A" />
            <circle cx="1142" cy="415" r="42" fill="#81C784" />
          </g>
          {/* Front sunny clearing */}
          <path d="M0 585 Q380 535 760 585 T1200 570 L1200 750 L0 750 Z" fill="#C5E1A5" />
          <path d="M0 645 Q420 615 840 650 T1200 635 L1200 750 L0 750 Z" fill="#DCE775" opacity="0.45" />
        </svg>
      </div>
    );
  }

  if (zone === 'town') {
    return (
      <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
        <svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="townSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CBEBF9" />
              <stop offset="65%" stopColor="#FFF6E6" />
              <stop offset="100%" stopColor="#FFE8CC" />
            </linearGradient>
          </defs>
          <rect width="1200" height="750" fill="url(#townSky)" />
          <circle cx="140" cy="110" r="48" fill="#FFD54F" />
          <circle cx="140" cy="110" r="66" fill="#FFD54F" opacity="0.25" />
          {/* Drifting clouds */}
          <g className="animate-cloud" opacity="0.9">
            <ellipse cx="420" cy="110" rx="56" ry="24" fill="#FFFFFF" />
            <circle cx="398" cy="100" r="22" fill="#FFFFFF" />
            <circle cx="436" cy="96" r="26" fill="#FFFFFF" />
          </g>
          {/* Cute pastel houses in background */}
          <g opacity="0.72">
            <rect x="75" y="455" width="90" height="90" rx="8" fill="#FFCCBC" />
            <path d="M62 460 L120 405 L178 460 Z" fill="#FF8A65" />
            <rect x="106" y="490" width="28" height="32" rx="6" fill="#FFF8E1" />
          </g>
          <g opacity="0.72">
            <rect x="1030" y="450" width="95" height="95" rx="8" fill="#B3E5FC" />
            <path d="M1018 455 L1078 400 L1138 455 Z" fill="#4FC3F7" />
            <rect x="1062" y="485" width="30" height="34" rx="6" fill="#FFF8E1" />
          </g>
          {/* Warm cobblestone & grass */}
          <path d="M0 560 Q320 515 680 565 T1200 545 L1200 750 L0 750 Z" fill="#C8E6C9" />
          <path d="M0 620 Q420 585 820 625 T1200 610 L1200 750 L0 750 Z" fill="#FFE0B2" />
        </svg>
      </div>
    );
  }

  // Default: 'meadow' (Sunny storybook meadow with rainbow, clouds, rolling hills & flowers)
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="meadowSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BEE6FA" />
            <stop offset="55%" stopColor="#E6F5FC" />
            <stop offset="100%" stopColor="#FAF6EE" />
          </linearGradient>
        </defs>
        <rect width="1200" height="750" fill="url(#meadowSky)" />

        {/* Subtle pastel rainbow */}
        <path d="M220 540 A380 340 0 0 1 980 540" fill="none" stroke="#FFAB91" strokeWidth="14" opacity="0.28" />
        <path d="M236 540 A364 324 0 0 1 964 540" fill="none" stroke="#FFE082" strokeWidth="14" opacity="0.28" />
        <path d="M252 540 A348 308 0 0 1 948 540" fill="none" stroke="#A5D6A7" strokeWidth="14" opacity="0.28" />
        <path d="M268 540 A332 292 0 0 1 932 540" fill="none" stroke="#81D4FA" strokeWidth="14" opacity="0.28" />

        {/* Smiling sun */}
        <g transform="translate(1050, 108)">
          <circle r="68" fill="#FFD54F" opacity="0.25" />
          <circle r="46" fill="#FFD54F" />
          <circle cx="-13" cy="-5" r="4" fill="#795548" />
          <circle cx="13" cy="-5" r="4" fill="#795548" />
          <path d="M-10 8 Q0 18 10 8" fill="none" stroke="#795548" strokeWidth="3.5" strokeLinecap="round" />
        </g>

        {/* Fluffy drifting clouds */}
        <g className="animate-cloud" opacity="0.92">
          <ellipse cx="220" cy="115" rx="64" ry="26" fill="#FFFFFF" />
          <circle cx="192" cy="102" r="24" fill="#FFFFFF" />
          <circle cx="234" cy="96" r="30" fill="#FFFFFF" />
        </g>
        <g className="animate-cloud" style={{ animationDelay: '-4s' }} opacity="0.82">
          <ellipse cx="760" cy="95" rx="52" ry="21" fill="#FFFFFF" />
          <circle cx="742" cy="84" r="20" fill="#FFFFFF" />
          <circle cx="776" cy="82" r="23" fill="#FFFFFF" />
        </g>

        {/* Rolling Storybook Hills */}
        <path d="M0 535 Q280 445 600 520 T1200 495 L1200 750 L0 750 Z" fill="#C8E6C9" />
        <path d="M0 595 Q360 530 740 590 T1200 570 L1200 750 L0 750 Z" fill="#AED581" />
        <path d="M0 655 Q420 620 820 660 T1200 645 L1200 750 L0 750 Z" fill="#9CCC65" opacity="0.55" />

        {/* Little meadow wildflowers */}
        {[
          [110, 625, '#FF8A65'], [175, 650, '#FFD54F'], [980, 620, '#F48FB1'],
          [1060, 655, '#FFD54F'], [540, 675, '#FFFFFF'], [680, 665, '#FF8A65'],
        ].map(([x, y, c], i) => (
          <g key={i} transform={`translate(${x}, ${y})`}>
            <circle r="7" fill={c as string} />
            <circle r="3" fill="#FFF9C4" />
          </g>
        ))}
      </svg>
    </div>
  );
};
