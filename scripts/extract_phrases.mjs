import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  loadCurriculumRuntime,
  CORE_SYSTEM_PHRASES,
  CORE_CHARACTER_ENTRIES,
  collectUnitPhrases,
  collectUnitCharacterEntries,
} from './curriculum_loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { curriculum, volumeGames, rhymeData } = loadCurriculumRuntime();

// Emit structured entries: { speaker: 'pipi' | 'bear' | 'bluebird' | 'robot', text: string }
const seen = new Set();
const entries = [];
const pushEntry = (speaker, text) => {
  const norm = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const key = speaker === 'pipi' ? norm : `${speaker}:${norm}`;
  if (seen.has(key)) return;
  seen.add(key);
  entries.push({ speaker, text });
};

for (const line of CORE_SYSTEM_PHRASES) pushEntry('pipi', line);
for (const e of CORE_CHARACTER_ENTRIES) pushEntry(e.speaker, e.text);

for (const u of curriculum.CURRICULUM_UNITS) {
  for (const line of collectUnitPhrases(u, curriculum, volumeGames, rhymeData)) {
    pushEntry('pipi', line);
  }
  for (const e of collectUnitCharacterEntries(u, curriculum, rhymeData)) {
    pushEntry(e.speaker, e.text);
  }
}

fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(entries, null, 2), 'utf-8');
const counts = entries.reduce((acc, e) => {
  acc[e.speaker] = (acc[e.speaker] || 0) + 1;
  return acc;
}, {});
console.log(`Extracted ${entries.length} multi-character entries:`, counts);
