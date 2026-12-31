import { CurriculumUnit } from './curriculum';

export interface RhymeRound {
  anchorWord: string;
  anchorEmoji: string;
  matchWord: string;
  matchEmoji: string;
  distractorWord: string;
  distractorEmoji: string;
  rhymeFamily: string; // e.g. '-un', '-at', '-ake'
}

// Curated, child-friendly English auditory rhyme sets (3 rounds per unit)
// Every rhyme pair has genuine phonological end-rhyme for 4-5yo auditory awareness!
const RHYME_POOL: RhymeRound[] = [
  { anchorWord: 'sun', anchorEmoji: '☀️', matchWord: 'run', matchEmoji: '🏃', distractorWord: 'ball', distractorEmoji: '⚽', rhymeFamily: '-un' },
  { anchorWord: 'star', anchorEmoji: '⭐', matchWord: 'car', matchEmoji: '🚗', distractorWord: 'milk', distractorEmoji: '🥛', rhymeFamily: '-ar' },
  { anchorWord: 'moon', anchorEmoji: '🌙', matchWord: 'spoon', matchEmoji: '🥄', distractorWord: 'duck', distractorEmoji: '🦆', rhymeFamily: '-oon' },
  { anchorWord: 'red', anchorEmoji: '🔴', matchWord: 'bed', matchEmoji: '🛏️', distractorWord: 'fish', distractorEmoji: '🐠', rhymeFamily: '-ed' },
  { anchorWord: 'blue', anchorEmoji: '🔵', matchWord: 'shoe', matchEmoji: '👟', distractorWord: 'pig', distractorEmoji: '🐷', rhymeFamily: '-ue' },
  { anchorWord: 'hat', anchorEmoji: '🧢', matchWord: 'cat', matchEmoji: '🐱', distractorWord: 'sun', distractorEmoji: '☀️', rhymeFamily: '-at' },
  { anchorWord: 'coat', anchorEmoji: '🧥', matchWord: 'boat', matchEmoji: '⛵', distractorWord: 'egg', distractorEmoji: '🥚', rhymeFamily: '-oat' },
  { anchorWord: 'socks', anchorEmoji: '🧦', matchWord: 'box', matchEmoji: '📦', distractorWord: 'tree', distractorEmoji: '🌲', rhymeFamily: '-ox' },
  { anchorWord: 'duck', anchorEmoji: '🦆', matchWord: 'truck', matchEmoji: '🚚', distractorWord: 'cake', distractorEmoji: '🎂', rhymeFamily: '-uck' },
  { anchorWord: 'pig', anchorEmoji: '🐷', matchWord: 'big', matchEmoji: '🐘', distractorWord: 'star', distractorEmoji: '⭐', rhymeFamily: '-ig' },
  { anchorWord: 'house', anchorEmoji: '🏠', matchWord: 'mouse', matchEmoji: '🐭', distractorWord: 'book', distractorEmoji: '📖', rhymeFamily: '-ouse' },
  { anchorWord: 'sheep', anchorEmoji: '🐑', matchWord: 'sleep', matchEmoji: '😴', distractorWord: 'bus', distractorEmoji: '🚌', rhymeFamily: '-eep' },
  { anchorWord: 'tree', anchorEmoji: '🌲', matchWord: 'bee', matchEmoji: '🐝', distractorWord: 'dog', distractorEmoji: '🐶', rhymeFamily: '-ee' },
  { anchorWord: 'cake', anchorEmoji: '🎂', matchWord: 'lake', matchEmoji: '🏞️', distractorWord: 'hat', distractorEmoji: '🧢', rhymeFamily: '-ake' },
  { anchorWord: 'book', anchorEmoji: '📖', matchWord: 'cook', matchEmoji: '👩‍🍳', distractorWord: 'kite', distractorEmoji: '🪁', rhymeFamily: '-ook' },
  { anchorWord: 'train', anchorEmoji: '🚂', matchWord: 'rain', matchEmoji: '🌧️', distractorWord: 'bear', distractorEmoji: '🧸', rhymeFamily: '-ain' },
  { anchorWord: 'dog', anchorEmoji: '🐶', matchWord: 'frog', matchEmoji: '🐸', distractorWord: 'plane', distractorEmoji: '✈️', rhymeFamily: '-og' },
  { anchorWord: 'fish', anchorEmoji: '🐠', matchWord: 'dish', matchEmoji: '🍽️', distractorWord: 'moon', distractorEmoji: '🌙', rhymeFamily: '-ish' },
  { anchorWord: 'whale', anchorEmoji: '🐳', matchWord: 'snail', matchEmoji: '🐌', distractorWord: 'bed', distractorEmoji: '🛏️', rhymeFamily: '-ail' },
  { anchorWord: 'ball', anchorEmoji: '⚽', matchWord: 'tall', matchEmoji: '🦒', distractorWord: 'crab', distractorEmoji: '🦀', rhymeFamily: '-all' },
  { anchorWord: 'kite', anchorEmoji: '🪁', matchWord: 'night', matchEmoji: '🌃', distractorWord: 'drum', distractorEmoji: '🥁', rhymeFamily: '-ight' },
  { anchorWord: 'bear', anchorEmoji: '🧸', matchWord: 'chair', matchEmoji: '🪑', distractorWord: 'soap', distractorEmoji: '🧼', rhymeFamily: '-air' },
  { anchorWord: 'crown', anchorEmoji: '👑', matchWord: 'clown', matchEmoji: '🤡', distractorWord: 'leaf', distractorEmoji: '🍁', rhymeFamily: '-own' },
  { anchorWord: 'bike', anchorEmoji: '🚲', matchWord: 'hike', matchEmoji: '🥾', distractorWord: 'milk', distractorEmoji: '🥛', rhymeFamily: '-ike' },
];

// Returns 3 unit-aligned rhyme rounds (prefers rounds containing the unit's own words first!)
export function getUnitRhymeRounds(unit: CurriculumUnit): RhymeRound[] {
  const unitWords = new Set(unit.words.map((w) => w.word.toLowerCase()));
  const matched = RHYME_POOL.filter(
    (r) => unitWords.has(r.anchorWord) || unitWords.has(r.matchWord)
  );
  const picked: RhymeRound[] = [...matched];
  let idx = (unit.unitNumber * 3) % RHYME_POOL.length;
  while (picked.length < 3) {
    const candidate = RHYME_POOL[idx % RHYME_POOL.length];
    if (!picked.some((p) => p.anchorWord === candidate.anchorWord)) {
      picked.push(candidate);
    }
    idx++;
  }
  return picked.slice(0, 3);
}

export function getAllRhymeRounds(): RhymeRound[] {
  return RHYME_POOL;
}
