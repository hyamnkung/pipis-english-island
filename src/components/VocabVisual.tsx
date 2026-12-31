import React from 'react';
import { VocabItem } from '../data/curriculum';

interface VocabVisualProps {
  item: Pick<VocabItem, 'id' | 'emoji' | 'color' | 'word'>;
  className?: string;
}

const INK = '#5D4037';

// Unified Cohesive Hand-Drawn Storybook SVG Library (25 core high-frequency preschool vocabulary items!)
// Guarantees identical warm storybook outlines, pastel palette, and accurate semantics on iPadOS, macOS & Windows.
const STORYBOOK_SVGS: Record<string, () => React.ReactNode> = {
  hello: () => (
    <>
      <circle cx="50" cy="54" r="24" fill="#FFE0B2" stroke={INK} strokeWidth="4" />
      <rect x="28" y="20" width="9" height="24" rx="4.5" fill="#FFE0B2" stroke={INK} strokeWidth="3.5" />
      <rect x="39" y="13" width="9" height="28" rx="4.5" fill="#FFE0B2" stroke={INK} strokeWidth="3.5" />
      <rect x="50" y="14" width="9" height="27" rx="4.5" fill="#FFE0B2" stroke={INK} strokeWidth="3.5" />
      <rect x="61" y="22" width="9" height="22" rx="4.5" fill="#FFE0B2" stroke={INK} strokeWidth="3.5" />
      <path d="M16 32 Q12 22 20 14 M82 28 Q88 20 82 12" fill="none" stroke="#4FC3F7" strokeWidth="4" strokeLinecap="round" />
      <circle cx="43" cy="54" r="3" fill={INK} />
      <circle cx="57" cy="54" r="3" fill={INK} />
      <path d="M44 63 Q50 69 56 63" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  sun: () => (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line
          key={deg}
          x1="50"
          y1="10"
          x2="50"
          y2="20"
          stroke="#FFA726"
          strokeWidth="6"
          strokeLinecap="round"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="26" fill="#FFD54F" stroke={INK} strokeWidth="4" />
      <circle cx="41" cy="46" r="3.5" fill={INK} />
      <circle cx="59" cy="46" r="3.5" fill={INK} />
      <ellipse cx="34" cy="54" rx="4.5" ry="2.5" fill="#FF8A65" opacity="0.6" />
      <ellipse cx="66" cy="54" rx="4.5" ry="2.5" fill="#FF8A65" opacity="0.6" />
      <path d="M43 56 Q50 64 57 56" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  star: () => (
    <>
      <path
        d="M50 12 L61 36 L88 39 L68 57 L73 84 L50 71 L27 84 L32 57 L12 39 L39 36 Z"
        fill="#FFD54F"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="42" cy="49" r="3.2" fill={INK} />
      <circle cx="58" cy="49" r="3.2" fill={INK} />
      <path d="M45 57 Q50 62 55 57" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  moon: () => (
    <>
      <path
        d="M62 16 A34 34 0 1 0 84 68 A26 26 0 1 1 62 16 Z"
        fill="#FFE082"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="72" cy="28" r="5" fill="#FFF59D" />
      <circle cx="44" cy="50" r="3" fill={INK} />
      <path d="M40 59 Q46 64 52 59" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  red: () => (
    <>
      <path d="M50 76 Q46 86 52 94" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="50" cy="44" rx="28" ry="33" fill="#EF5350" stroke={INK} strokeWidth="4" />
      <path d="M44 76 L56 76 L50 82 Z" fill="#EF5350" stroke={INK} strokeWidth="3" />
      <ellipse cx="38" cy="30" rx="6" ry="11" transform="rotate(-18 38 30)" fill="#FFFFFF" opacity="0.55" />
    </>
  ),
  blue: () => (
    <>
      <path d="M50 76 Q54 86 48 94" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="50" cy="44" rx="28" ry="33" fill="#42A5F5" stroke={INK} strokeWidth="4" />
      <path d="M44 76 L56 76 L50 82 Z" fill="#42A5F5" stroke={INK} strokeWidth="3" />
      <ellipse cx="38" cy="30" rx="6" ry="11" transform="rotate(-18 38 30)" fill="#FFFFFF" opacity="0.55" />
    </>
  ),
  yellow: () => (
    <>
      <path d="M50 76 Q46 86 52 94" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="50" cy="44" rx="28" ry="33" fill="#FFCA28" stroke={INK} strokeWidth="4" />
      <path d="M44 76 L56 76 L50 82 Z" fill="#FFCA28" stroke={INK} strokeWidth="3" />
      <ellipse cx="38" cy="30" rx="6" ry="11" transform="rotate(-18 38 30)" fill="#FFFFFF" opacity="0.65" />
    </>
  ),
  green: () => (
    <>
      <path d="M50 76 Q54 86 48 94" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="50" cy="44" rx="28" ry="33" fill="#66BB6A" stroke={INK} strokeWidth="4" />
      <path d="M44 76 L56 76 L50 82 Z" fill="#66BB6A" stroke={INK} strokeWidth="3" />
      <ellipse cx="38" cy="30" rx="6" ry="11" transform="rotate(-18 38 30)" fill="#FFFFFF" opacity="0.55" />
    </>
  ),
  apple: () => (
    <>
      <path d="M50 28 C50 18, 56 14, 58 14" fill="none" stroke="#6D4C41" strokeWidth="5" strokeLinecap="round" />
      <path d="M52 24 C62 12, 74 16, 70 26 C64 30, 56 28, 52 24 Z" fill="#66BB6A" stroke={INK} strokeWidth="3" />
      <path
        d="M50 32 C34 24, 16 38, 20 60 C23 78, 38 88, 50 84 C62 88, 77 78, 80 60 C84 38, 66 24, 50 32 Z"
        fill="#EF5350"
        stroke={INK}
        strokeWidth="4"
      />
      <ellipse cx="34" cy="48" rx="5" ry="10" transform="rotate(-15 34 48)" fill="#FFFFFF" opacity="0.45" />
    </>
  ),
  banana: () => (
    <>
      <path
        d="M22 68 C34 86, 74 84, 84 46 C86 36, 82 22, 76 18 C72 22, 70 30, 66 40 C58 58, 38 66, 22 60 Z"
        fill="#FFD54F"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M76 18 L81 12" stroke="#6D4C41" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 66 Q56 64 68 46" fill="none" stroke="#FFF9C4" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  orange: () => (
    <>
      <circle cx="50" cy="54" r="31" fill="#FFA726" stroke={INK} strokeWidth="4" />
      <path d="M50 23 C58 12, 72 14, 68 24 C62 28, 55 26, 50 23 Z" fill="#66BB6A" stroke={INK} strokeWidth="3" />
      <ellipse cx="36" cy="42" rx="6" ry="9" transform="rotate(-22 36 42)" fill="#FFFFFF" opacity="0.4" />
      <circle cx="64" cy="58" r="2.2" fill="#E65100" opacity="0.5" />
      <circle cx="58" cy="68" r="2.2" fill="#E65100" opacity="0.5" />
    </>
  ),
  strawberry: () => (
    <>
      <path
        d="M50 88 C30 82, 18 58, 24 38 C28 26, 72 26, 76 38 C82 58, 70 82, 50 88 Z"
        fill="#EC407A"
        stroke={INK}
        strokeWidth="4"
      />
      <path d="M30 32 L42 22 L50 30 L58 22 L70 32 L58 38 L50 34 L42 38 Z" fill="#66BB6A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {[[38, 48], [52, 46], [62, 52], [44, 62], [56, 65], [50, 76]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.4" fill="#FFF59D" />
      ))}
    </>
  ),
  cow: () => (
    <>
      <ellipse cx="22" cy="36" rx="11" ry="7" transform="rotate(-20 22 36)" fill="#FFF8EE" stroke={INK} strokeWidth="3.5" />
      <ellipse cx="78" cy="36" rx="11" ry="7" transform="rotate(20 78 36)" fill="#FFF8EE" stroke={INK} strokeWidth="3.5" />
      <rect x="24" y="24" width="52" height="58" rx="24" fill="#FFF8EE" stroke={INK} strokeWidth="4" />
      <circle cx="64" cy="36" r="10" fill="#5D4037" />
      <ellipse cx="50" cy="66" rx="24" ry="15" fill="#FFCDD2" stroke={INK} strokeWidth="3.5" />
      <circle cx="39" cy="46" r="4" fill={INK} />
      <circle cx="61" cy="46" r="4" fill={INK} />
      <circle cx="42" cy="64" r="3" fill={INK} />
      <circle cx="58" cy="64" r="3" fill={INK} />
    </>
  ),
  duck: () => (
    <>
      <ellipse cx="52" cy="66" rx="28" ry="20" fill="#FFD54F" stroke={INK} strokeWidth="4" />
      <circle cx="44" cy="38" r="20" fill="#FFD54F" stroke={INK} strokeWidth="4" />
      <ellipse cx="24" cy="42" rx="11" ry="6" fill="#FF8A65" stroke={INK} strokeWidth="3.5" />
      <circle cx="39" cy="34" r="3.8" fill={INK} />
      <path d="M52 62 Q66 56 72 68 Q60 76 52 68 Z" fill="#FFCA28" stroke={INK} strokeWidth="3" />
    </>
  ),
  pig: () => (
    <>
      <path d="M22 26 L36 32 L24 44 Z" fill="#F48FB1" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M78 26 L64 32 L76 44 Z" fill="#F48FB1" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="50" cy="54" r="31" fill="#F8BBD0" stroke={INK} strokeWidth="4" />
      <ellipse cx="50" cy="61" rx="16" ry="11" fill="#F48FB1" stroke={INK} strokeWidth="3.5" />
      <circle cx="38" cy="46" r="3.8" fill={INK} />
      <circle cx="62" cy="46" r="3.8" fill={INK} />
      <circle cx="45" cy="61" r="2.8" fill={INK} />
      <circle cx="55" cy="61" r="2.8" fill={INK} />
    </>
  ),
  sheep: () => (
    <>
      {[[30, 32], [50, 24], [70, 32], [24, 52], [76, 52], [32, 72], [68, 72], [50, 76]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="15" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
      ))}
      <ellipse cx="50" cy="52" rx="22" ry="20" fill="#FFE0B2" stroke={INK} strokeWidth="4" />
      <circle cx="42" cy="49" r="3.5" fill={INK} />
      <circle cx="58" cy="49" r="3.5" fill={INK} />
      <path d="M45 58 Q50 63 55 58" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  hat: () => (
    <>
      <path d="M22 60 C22 30, 78 30, 78 60 Z" fill="#42A5F5" stroke={INK} strokeWidth="4" />
      <path d="M14 60 Q54 54 90 64 Q86 74 50 72 Q18 72 14 60 Z" fill="#1E88E5" stroke={INK} strokeWidth="4" />
      <circle cx="50" cy="30" r="6" fill="#FFD54F" stroke={INK} strokeWidth="3" />
    </>
  ),
  shoes: () => (
    <>
      {/* Genuine pair of 2 matching red sneakers */}
      <path d="M10 46 L26 46 L34 54 L46 56 Q48 64 42 64 L10 64 Z" fill="#EF5350" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="10" y="62" width="36" height="6" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
      <path d="M54 56 L70 56 L78 64 L90 66 Q92 74 86 74 L54 74 Z" fill="#EF5350" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="54" y="72" width="36" height="6" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
    </>
  ),
  coat: () => (
    <>
      <path
        d="M32 22 L68 22 L86 52 L74 60 L68 46 L68 82 L32 82 L32 46 L26 60 L14 52 Z"
        fill="#FFB74D"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <line x1="50" y1="22" x2="50" y2="82" stroke={INK} strokeWidth="3.5" />
      <circle cx="58" cy="40" r="3.5" fill={INK} />
      <circle cx="58" cy="56" r="3.5" fill={INK} />
      <circle cx="58" cy="70" r="3.5" fill={INK} />
    </>
  ),
  socks: () => (
    <>
      {/* Genuine pair of 2 striped socks */}
      <path d="M20 20 L38 20 L38 56 L48 64 Q52 74 40 76 L22 72 Q18 68 20 56 Z" fill="#AB47BC" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="20" y="28" width="18" height="6" fill="#FFD54F" />
      <path d="M56 26 L74 26 L74 62 L84 70 Q88 80 76 82 L58 78 Q54 74 56 62 Z" fill="#AB47BC" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="56" y="34" width="18" height="6" fill="#FFD54F" />
    </>
  ),
  towel: () => (
    <>
      <rect x="14" y="24" width="72" height="54" rx="14" fill="#FFD54F" stroke={INK} strokeWidth="4" />
      <rect x="14" y="42" width="72" height="10" fill="#FFF8E1" opacity="0.9" />
      <rect x="14" y="58" width="72" height="6" fill="#FF8A65" opacity="0.75" />
      <path d="M22 24 Q50 14 78 24" fill="#FFE082" stroke={INK} strokeWidth="3.5" />
      <path d="M20 78 L20 84 M32 78 L32 84 M44 78 L44 84 M56 78 L56 84 M68 78 L68 84 M80 78 L80 84" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  doctor: () => (
    <>
      <path d="M22 86 C22 66, 78 66, 78 86 Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
      <circle cx="50" cy="44" r="24" fill="#FFE0B2" stroke={INK} strokeWidth="4" />
      <rect x="34" y="16" width="32" height="12" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
      <path d="M50 18 V26 M46 22 H54" stroke="#EF5350" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="42" cy="44" r="3.2" fill={INK} />
      <circle cx="58" cy="44" r="3.2" fill={INK} />
      <path d="M44 53 Q50 58 56 53" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M36 68 Q50 82 64 68" fill="none" stroke="#26A69A" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  milk: () => (
    <>
      <path d="M38 16 H62 L66 32 V82 A6 6 0 0 1 60 88 H40 A6 6 0 0 1 34 82 V32 Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <rect x="36" y="12" width="28" height="8" rx="4" fill="#4FC3F7" stroke={INK} strokeWidth="3" />
      <rect x="36" y="44" width="28" height="24" fill="#B3E5FC" />
    </>
  ),
  bread: () => (
    <>
      <path d="M22 44 C14 28, 30 16, 50 16 C70 16, 86 28, 78 44 L76 80 A6 6 0 0 1 70 86 H30 A6 6 0 0 1 24 80 Z" fill="#D7A86E" stroke={INK} strokeWidth="4" />
      <path d="M28 46 C22 34, 34 24, 50 24 C66 24, 78 34, 72 46 L70 78 H30 Z" fill="#FFF3E0" />
    </>
  ),
  cake: () => (
    <>
      <rect x="47" y="18" width="6" height="18" rx="3" fill="#4FC3F7" stroke={INK} strokeWidth="2.5" />
      <path d="M50 8 Q56 15 50 19 Q44 15 50 8 Z" fill="#FF8A65" />
      <rect x="22" y="36" width="56" height="48" rx="10" fill="#FFF3E0" stroke={INK} strokeWidth="4" />
      <path d="M22 46 Q32 56 42 46 T62 46 T78 46 V36 H22 Z" fill="#F48FB1" stroke={INK} strokeWidth="3.5" />
    </>
  ),
};

export const STORYBOOK_SVG_IDS = Object.keys(STORYBOOK_SVGS);

export const VocabVisual: React.FC<VocabVisualProps> = ({ item, className = 'text-6xl' }) => {
  const renderer = STORYBOOK_SVGS[item.id];
  if (renderer) {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`inline-block h-[1em] w-[1em] drop-shadow-sm ${className}`}
        role="img"
        aria-label={item.word}
      >
        {renderer()}
      </svg>
    );
  }

  return (
    <span className={`inline-block leading-none ${className}`} role="img" aria-label={item.word}>
      {item.emoji}
    </span>
  );
};
