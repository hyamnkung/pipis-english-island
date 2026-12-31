import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  loadCurriculumRuntime,
  CORE_SYSTEM_PHRASES,
  collectUnitPhrases,
} from './curriculum_loader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { curriculum, volumeGames, rhymeData } = loadCurriculumRuntime();

const phrases = new Set(CORE_SYSTEM_PHRASES);
for (const u of curriculum.CURRICULUM_UNITS) {
  for (const line of collectUnitPhrases(u, curriculum, volumeGames, rhymeData)) {
    phrases.add(line);
  }
}

const outList = Array.from(phrases);
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(outList, null, 2), 'utf-8');
console.log(`Extracted ${outList.length} unique phrases from single source of truth.`);
