import fs from 'fs';
import path from 'path';
import vm from 'vm';
import ts from 'typescript';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

function loadTsModule(relPath, deps = {}) {
  const fullPath = path.join(ROOT_DIR, relPath);
  const exportsObj = {};
  const code = ts.transpileModule(fs.readFileSync(fullPath, 'utf-8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, {
    exports: exportsObj,
    require: (name) => {
      if (name in deps) return deps[name];
      throw new Error(`Unexpected require(${name}) in ${relPath}`);
    },
  });
  return exportsObj;
}

export function loadCurriculumRuntime() {
  const curriculum = loadTsModule('src/data/curriculum.ts');
  const volumeGames = loadTsModule('src/data/volumeGames.ts', { './curriculum': curriculum });
  const rhymeData = loadTsModule('src/data/rhymeData.ts', { './curriculum': curriculum });
  const storyMissions = loadTsModule('src/data/storyMissions.ts', { './curriculum': curriculum });
  return { curriculum, volumeGames, rhymeData, storyMissions };
}

export function getSemanticPraise(mode, word) {
  switch (mode) {
    case 'feed':
      return `Mmmm! Yummy ${word}! Thank you!`;
    case 'dress':
      return `Yay! You put on the ${word}!`;
    case 'care':
      return 'Thank you! Teddy feels all better!';
    case 'give':
      return `Thank you! What a nice ${word}!`;
    case 'sort':
      return `Great! You put the ${word} in!`;
    default:
      return `Yay! ${word}! Good job!`;
  }
}

export const CORE_SYSTEM_PHRASES = [
  "Welcome to Pipi's English Island! Let's play!",
  'Hello! I am Pipi! Red apple, yellow banana! Yummy!',
  'Hi friend! Let us play together!',
  'Hello! Let us learn English together.',
  'Apple! Banana! I like yummy fruits!',
  'Tap the drums three times and chant with me!',
  'Tap the drums and clap the rhythm with me!',
  'Oops! Try again!',
  'Hooray! Great job! You earned three golden stars!',
  'Yawn... Pipi is sleepy! Time to rest your eyes! See you tomorrow!',
  'Hehe! I love our treehouse! Tap stickers to decorate!',
  'Finish the island before this, or ask parents to unlock!',
  "Hooray! Let's sing!",
  'Thank you! Teddy feels all better!',
  'Here you are!',
  'Thank you!',
];

export function collectUnitPhrases(unit, curriculum, volumeGames, rhymeData) {
  const list = [
    unit.storyIntro,
    unit.comicQuestion,
    `Let's explore ${unit.title}!`,
    `Hooray! You finished ${unit.title}! You won a new treehouse sticker!`,
    `Look! ${unit.reward.name}! ${unit.reward.word}!`,
    unit.reward.word,
    ...unit.chant,
  ];
  if (unit.comicReplyFixed) {
    list.push(unit.comicReplyFixed);
    list.push(`Make your postcard! Tap items and record your voice: ${unit.comicReplyFixed}`);
  }

  // Verified semantic review round for this unit
  const review = curriculum.getUnitReviewRound(unit);
  if (review) {
    list.push(review.prompt, review.praise, review.target.word);
  }

  // Curated Volume Play lines (only for eligible units)
  const volCfg = volumeGames.getVolumeGameConfig(unit);
  if (volCfg) {
    list.push(volCfg.softPrompt, volCfg.loudPrompt, volCfg.softPraise, volCfg.loudPraise);
  }

  // Auditory Rhyme Awareness Game lines (Stages 3 & 4 core + available for all units)
  if (rhymeData && unit.stage >= 3) {
    for (const r of rhymeData.getUnitRhymeRounds(unit)) {
      list.push(
        `Listen! Which word rhymes with ${r.anchorWord}?`,
        `Which word rhymes with ${r.anchorWord}?`,
        `${r.anchorWord}!`,
        `${r.matchWord}!`,
        `${r.distractorWord}!`,
        `Yay! ${r.anchorWord} and ${r.matchWord} rhyme!`
      );
    }
  }

  for (const w of unit.words) {
    const playPrompt = unit.playPromptTemplate.replace('{word}', w.word);
    const applySentence = curriculum.getApplySentence(unit, w);
    const comicReply = curriculum.getComicReplySentence(unit, w);
    const praise = getSemanticPraise(unit.playMode, w.word);

    list.push(
      w.word,
      `${w.word}!`,
      `Now find ${w.word}!`,
      `Find the ${w.word}!`,
      w.phrase,
      playPrompt,
      praise,
      `Yay! ${w.word}! Good job!`,
      applySentence,
      comicReply,
      `Make your postcard! Tap items and record your voice: ${comicReply}`,
      `Magic time! Say "${w.word}"!`,
      `Wow! ${w.word}! ${applySentence}`,
      `Nice try! Listen: ${w.word}! Say it one more time!`,
      `Tap the mic and say "${w.word}" loud!`
    );
  }

  return Array.from(new Set(list));
}

// Collect character-scoped lines (speaker !== 'pipi') so Bear, Bluebird & Robot each have their own real en-US voice!
export const CORE_CHARACTER_ENTRIES = [
  { speaker: 'bear', text: 'Here you are!' },
  { speaker: 'robot', text: 'Oops! Try again!' },
];

export function collectUnitCharacterEntries(unit, curriculum, rhymeData) {
  const entries = [];
  const add = (speaker, text) => {
    if (text && text.trim()) entries.push({ speaker, text });
  };

  // 1. Hungry Bear lines: Bear comic questions + 'feed' prompts & praises
  if ((unit.comicSpeaker || 'bear') === 'bear') {
    add('bear', unit.comicQuestion);
  }
  if (unit.playMode === 'feed') {
    for (const w of unit.words) {
      add('bear', unit.playPromptTemplate.replace('{word}', w.word));
      add('bear', getSemanticPraise('feed', w.word));
    }
    const rev = curriculum.getUnitReviewRound(unit);
    if (rev && rev.isColorCombo) {
      add('bear', rev.prompt);
      add('bear', rev.praise);
    }
  }

  // 2. Singing Bluebird lines: Chants + RhymeGame lines + Transfer Round prompts
  for (const line of unit.chant) {
    add('bluebird', line);
  }
  if (unit.stage >= 2) {
    for (const w of unit.words) {
      add('bluebird', `Find the ${w.word}!`);
      add('bluebird', `Yay! ${w.word}! Good job!`);
    }
  }
  if (rhymeData && unit.stage >= 3) {
    for (const r of rhymeData.getUnitRhymeRounds(unit)) {
      add('bluebird', `Listen! Which word rhymes with ${r.anchorWord}?`);
      add('bluebird', `Which word rhymes with ${r.anchorWord}?`);
      add('bluebird', `${r.anchorWord}!`);
      add('bluebird', `${r.matchWord}!`);
      add('bluebird', `${r.distractorWord}!`);
      add('bluebird', `Yay! ${r.anchorWord} and ${r.matchWord} rhyme!`);
    }
  }

  // 3. Goofy Robot lines: 'sort' prompts & praises
  if (unit.playMode === 'sort') {
    for (const w of unit.words) {
      add('robot', unit.playPromptTemplate.replace('{word}', w.word));
      add('robot', getSemanticPraise('sort', w.word));
    }
    const rev = curriculum.getUnitReviewRound(unit);
    if (rev && unit.id === 'u19-market') {
      add('robot', rev.prompt);
      add('robot', rev.praise);
    }
  }

  // Deduplicate by speaker:text
  const seen = new Set();
  return entries.filter((e) => {
    const k = `${e.speaker}:${e.text.trim().toLowerCase().replace(/\s+/g, ' ')}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
