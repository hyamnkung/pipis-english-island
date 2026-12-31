import { CurriculumUnit, VocabItem } from './curriculum';

export type VolumeGameVariant = 'blanket' | 'balloon' | 'grow' | 'race';

export interface UnitVolumeGameConfig {
  variant: VolumeGameVariant;
  badgeEmoji: string;
  softWord: VocabItem;
  loudWord: VocabItem;
  softGoalLabel: string;
  loudGoalLabel: string;
  softPrompt: string;
  loudPrompt: string;
  softPraise: string;
  loudPraise: string;
}

const VARIANTS: VolumeGameVariant[] = ['blanket', 'balloon', 'grow', 'race'];

const VARIANT_EMOJI: Record<VolumeGameVariant, string> = {
  blanket: '🌙',
  balloon: '🎈',
  grow: '🌱',
  race: '🏁',
};

export function getVolumeGameConfig(unit: CurriculumUnit): UnitVolumeGameConfig {
  const variant = VARIANTS[(unit.unitNumber - 1) % VARIANTS.length];
  const badgeEmoji = VARIANT_EMOJI[variant];

  // Pick distinct unit-specific words for Round 1 (soft) and Round 2 (loud)
  // Unit 1 special case: moon (quiet/night) -> sun (loud/morning)!
  const softWord =
    unit.id === 'u1-hello'
      ? unit.words[3] // moon
      : unit.words[0];
  const loudWord =
    unit.id === 'u1-hello'
      ? unit.words[1] // sun
      : unit.words[Math.min(unit.words.length - 1, (unit.unitNumber % 3) + 1)];

  if (variant === 'balloon') {
    return {
      variant,
      badgeEmoji,
      softWord,
      loudWord,
      softGoalLabel: `Float “${softWord.word}” Softly!`,
      loudGoalLabel: `Blow Up “${loudWord.word}” Big!`,
      softPrompt: `Shhh! Whisper ${softWord.word} to float the bubble!`,
      loudPrompt: `Now say ${loudWord.word} loudly to blow up the giant balloon!`,
      softPraise: `Wow! Soft ${softWord.word} floated up!`,
      loudPraise: `Pop! Giant ${loudWord.word} balloon!`,
    };
  }

  if (variant === 'grow') {
    return {
      variant,
      badgeEmoji,
      softWord,
      loudWord,
      softGoalLabel: `Sprinkle “${softWord.word}” Softly!`,
      loudGoalLabel: `Grow Giant “${loudWord.word}”!`,
      softPrompt: `Whisper ${softWord.word} softly to sprinkle magic sparkles!`,
      loudPrompt: `Now shout ${loudWord.word} to grow a giant ${loudWord.word}!`,
      softPraise: `Sparkle! Little ${softWord.word} is happy!`,
      loudPraise: `Whoa! A super giant ${loudWord.word}!`,
    };
  }

  if (variant === 'race') {
    return {
      variant,
      badgeEmoji,
      softWord,
      loudWord,
      softGoalLabel: `Tiptoe “${softWord.word}” Quietly!`,
      loudGoalLabel: `Zoom “${loudWord.word}” Fast!`,
      softPrompt: `Shhh! Say ${softWord.word} softly to tiptoe across the bridge!`,
      loudPrompt: `Now shout ${loudWord.word} to zoom to the finish line!`,
      softPraise: `Great! Quiet ${softWord.word} crossed the bridge!`,
      loudPraise: `Zoom! ${loudWord.word} wins the race!`,
    };
  }

  // Default: 'blanket'
  return {
    variant,
    badgeEmoji,
    softWord,
    loudWord,
    softGoalLabel: `Whisper “${softWord.word}”`,
    loudGoalLabel: `Shout “${loudWord.word}!”`,
    softPrompt: `Shhh! Be quiet! Say ${softWord.word} softly!`,
    loudPrompt: `Now be loud! Shout ${loudWord.word}!`,
    softPraise: `Shhh! Sweet dreams, ${softWord.word}!`,
    loudPraise: `Yay! ${loudWord.word} jumped up high!`,
  };
}
