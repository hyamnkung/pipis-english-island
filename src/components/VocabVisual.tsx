import React from 'react';
import { VocabItem } from '../data/curriculum';

interface VocabVisualProps {
  item: Pick<VocabItem, 'id' | 'emoji' | 'color' | 'word'>;
  className?: string;
}

// Renders accurate custom storybook SVG artwork for items whose system emoji is misleading (e.g. towel),
// and crisp emoji visuals for all other vocabulary items.
export const VocabVisual: React.FC<VocabVisualProps> = ({ item, className = 'text-6xl' }) => {
  if (item.id === 'towel') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={`inline-block h-[1em] w-[1em] drop-shadow-sm ${className}`}
        aria-label={item.word}
      >
        {/* Soft folded bath towel with stripes & fluffy edges */}
        <rect x="14" y="24" width="72" height="54" rx="14" fill="#FFD54F" stroke="#F9A825" strokeWidth="4" />
        <rect x="14" y="42" width="72" height="10" fill="#FFF8E1" opacity="0.85" />
        <rect x="14" y="58" width="72" height="6" fill="#FF8A65" opacity="0.7" />
        <path d="M22 24 Q50 14 78 24" fill="#FFE082" stroke="#F9A825" strokeWidth="3.5" />
        <path d="M20 78 L20 84 M32 78 L32 84 M44 78 L44 84 M56 78 L56 84 M68 78 L68 84 M80 78 L80 84" stroke="#F9A825" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <span className={`inline-block leading-none ${className}`} role="img" aria-label={item.word}>
      {item.emoji}
    </span>
  );
};
