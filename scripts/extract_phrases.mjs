import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const curriculumPath = path.join(rootDir, 'src', 'data', 'curriculum.ts');
const src = fs.readFileSync(curriculumPath, 'utf-8');

// Extract CURRICULUM_UNITS array by stripping TS types and evaluating in a clean function
const match = src.match(/export const CURRICULUM_UNITS:\s*CurriculumUnit\[\]\s*=\s*(\[[\s\S]*?\n\]);/);
if (!match) {
  console.error('Could not parse CURRICULUM_UNITS');
  process.exit(1);
}

const units = new Function(`return ${match[1]}`)();

const phrases = new Set([
  // Core UI, Welcome, Preview, Celebration, Sleep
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
]);

for (const u of units) {
  phrases.add(u.storyIntro);
  phrases.add(u.comicQuestion);
  phrases.add(`Let's explore ${u.title}!`);
  phrases.add(`Hooray! You finished ${u.title}! You won a new treehouse sticker!`);
  phrases.add(`Look! ${u.reward.name}! ${u.reward.word}!`);
  phrases.add(u.reward.word);

  for (const line of u.chant) {
    phrases.add(line);
  }

  for (const w of u.words) {
    phrases.add(w.word);
    phrases.add(`${w.word}!`);
    phrases.add(`Now find ${w.word}!`);
    phrases.add(w.phrase);
    const playPrompt = u.playPromptTemplate.replace('{word}', w.word);
    phrases.add(playPrompt);
    const applySentence = w.applySentence || u.applySentenceTemplate.replace('{word}', w.word);
    phrases.add(applySentence);
    phrases.add(`Make your postcard! Tap items and record your voice: ${applySentence}`);
    phrases.add(`Magic time! Say "${w.word}"!`);
    phrases.add(`Wow! ${w.word}! ${applySentence}`);
    phrases.add(`Nice try! Listen: ${w.word}! Say it one more time!`);
    phrases.add(`Tap the mic and say "${w.word}" loud!`);
    if (u.playMode === 'feed') {
      phrases.add(`Mmmm! Yummy ${w.word}! Thank you!`);
    } else {
      phrases.add(`Yay! ${w.word}! Good job!`);
    }
  }
}

const outList = Array.from(phrases);
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(outList, null, 2), 'utf-8');
console.log(`Extracted ${outList.length} unique phrases.`);
