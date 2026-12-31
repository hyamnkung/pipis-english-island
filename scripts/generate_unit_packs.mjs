import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const curriculumPath = path.join(rootDir, 'src', 'data', 'curriculum.ts');
const audioDir = path.join(rootDir, 'public', 'audio');
const manifestPath = path.join(audioDir, 'manifest.json');

const src = fs.readFileSync(curriculumPath, 'utf-8');
const match = src.match(/export const CURRICULUM_UNITS:\s*CurriculumUnit\[\]\s*=\s*(\[[\s\S]*?\n\]);/);
if (!match) {
  console.error('Could not parse CURRICULUM_UNITS');
  process.exit(1);
}

const units = new Function(`return ${match[1]}`)();
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const fileSizeKB = (fname) => {
  try {
    return fs.statSync(path.join(audioDir, fname)).size / 1024;
  } catch {
    return 24;
  }
};

const corePhrases = [
  "Welcome to Pipi's English Island! Let's play!",
  'Hello! I am Pipi! Red apple, yellow banana! Yummy!',
  'Hi friend! Let us play together!',
  'Hello! Let us learn English together.',
  'Apple! Banana! I like yummy fruits!',
  'Tap the drums three times and chant with me!',
  'Hooray! Great job! You earned three golden stars!',
  'Yawn... Pipi is sleepy! Time to rest your eyes! See you tomorrow!',
  'Hehe! I love our treehouse! Tap stickers to decorate!',
  'Finish the island before this, or ask parents to unlock!',
  'What do you like?',
  'Hello, friend!',
  'What is it? Tell me!',
  "Hooray! Let's sing!",
  'Shhh! Be quiet! Say sleep softly!',
  'Shhh! Good night, Pipi!',
  'Now be loud! Shout wake up!',
  'Yay! Wake up and jump!',
  'I am hungry! Give me the red apple, please!',
  'I am hungry! Give me the yellow banana, please!',
  'I am hungry! Give me the juicy orange, please!',
  'I am hungry! Give me the red strawberry, please!',
];

function buildPack(id, title, titleZh, icon, phrasesList) {
  const filesSet = new Set();
  for (const p of phrasesList) {
    const f = manifest[norm(p)];
    if (f) filesSet.add(f);
  }
  const files = Array.from(filesSet);
  const totalKB = files.reduce((sum, f) => sum + fileSizeKB(f), 0);
  return {
    id,
    title,
    titleZh,
    icon,
    files,
    sizeMB: Number((totalKB / 1024).toFixed(2)),
  };
}

const packs = [
  buildPack('core', 'Core Voice Pack', '基础系统与引导语音包', '🦊', corePhrases),
];

for (const u of units) {
  const list = [
    u.storyIntro,
    u.comicQuestion,
    `Let's explore ${u.title}!`,
    `Hooray! You finished ${u.title}! You won a new treehouse sticker!`,
    `Look! ${u.reward.name}! ${u.reward.word}!`,
    u.reward.word,
    ...u.chant,
  ];
  const variants = ['blanket', 'balloon', 'grow', 'race'];
  const variant = variants[(u.unitNumber - 1) % variants.length];
  const softWord = u.id === 'u1-hello' ? u.words[3] : u.words[0];
  const loudWord =
    u.id === 'u1-hello'
      ? u.words[1]
      : u.words[Math.min(u.words.length - 1, (u.unitNumber % 3) + 1)];

  if (variant === 'balloon') {
    list.push(
      `Shhh! Whisper ${softWord.word} to float the bubble!`,
      `Now say ${loudWord.word} loudly to blow up the giant balloon!`,
      `Wow! Soft ${softWord.word} floated up!`,
      `Pop! Giant ${loudWord.word} balloon!`
    );
  } else if (variant === 'grow') {
    list.push(
      `Whisper ${softWord.word} softly to sprinkle magic sparkles!`,
      `Now shout ${loudWord.word} to grow a giant ${loudWord.word}!`,
      `Sparkle! Little ${softWord.word} is happy!`,
      `Whoa! A super giant ${loudWord.word}!`
    );
  } else if (variant === 'race') {
    list.push(
      `Shhh! Say ${softWord.word} softly to tiptoe across the bridge!`,
      `Now shout ${loudWord.word} to zoom to the finish line!`,
      `Great! Quiet ${softWord.word} crossed the bridge!`,
      `Zoom! ${loudWord.word} wins the race!`
    );
  } else {
    list.push(
      `Shhh! Be quiet! Say ${softWord.word} softly!`,
      `Now be loud! Shout ${loudWord.word}!`,
      `Shhh! Sweet dreams, ${softWord.word}!`,
      `Yay! ${loudWord.word} jumped up high!`
    );
  }
  for (const w of u.words) {
    const playPrompt = u.playPromptTemplate.replace('{word}', w.word);
    const applySentence = w.applySentence || u.applySentenceTemplate.replace('{word}', w.word);
    list.push(
      w.word,
      `${w.word}!`,
      `Now find ${w.word}!`,
      w.phrase,
      playPrompt,
      applySentence,
      `Make your postcard! Tap items and record your voice: ${applySentence}`,
      `Magic time! Say "${w.word}"!`,
      `Wow! ${w.word}! ${applySentence}`,
      `Nice try! Listen: ${w.word}! Say it one more time!`,
      `Tap the mic and say "${w.word}" loud!`,
      u.playMode === 'feed'
        ? `Mmmm! Yummy ${w.word}! Thank you!`
        : `Yay! ${w.word}! Good job!`
    );
  }
  packs.push(buildPack(u.id, `#${u.unitNumber} ${u.title}`, u.titleZh, u.icon, list));
}

fs.writeFileSync(path.join(audioDir, 'unit-packs.json'), JSON.stringify(packs, null, 2), 'utf-8');
const totalMB = packs.reduce((s, p) => s + p.sizeMB, 0);
console.log(`Generated ${packs.length} chunked offline packs (total ~${totalMB.toFixed(2)} MB).`);
