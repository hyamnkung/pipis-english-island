import fs from 'fs';
import path from 'path';
import {
  ROOT_DIR,
  loadCurriculumRuntime,
  CORE_SYSTEM_PHRASES,
  CORE_CHARACTER_ENTRIES,
  collectUnitPhrases,
  collectUnitCharacterEntries,
} from './curriculum_loader.mjs';

const audioDir = path.join(ROOT_DIR, 'public', 'audio');
const manifestPath = path.join(audioDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
const { curriculum, volumeGames, rhymeData } = loadCurriculumRuntime();

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const fileSizeKB = (fname) => {
  try {
    return fs.statSync(path.join(audioDir, fname)).size / 1024;
  } catch {
    return 24;
  }
};

function buildPack(id, title, titleZh, icon, phrasesList, charEntries = []) {
  const filesSet = new Set();
  for (const p of phrasesList) {
    const f = manifest[norm(p)];
    if (f) filesSet.add(f);
  }
  for (const e of charEntries) {
    const f = manifest[`${e.speaker}:${norm(e.text)}`];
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
  buildPack(
    'core',
    'Core Voice Pack',
    '基础系统与多角色引导语音包',
    '🦊',
    CORE_SYSTEM_PHRASES,
    CORE_CHARACTER_ENTRIES
  ),
];

for (const u of curriculum.CURRICULUM_UNITS) {
  const list = collectUnitPhrases(u, curriculum, volumeGames, rhymeData);
  const chars = collectUnitCharacterEntries(u, curriculum, rhymeData);
  packs.push(buildPack(u.id, `#${u.unitNumber} ${u.title}`, u.titleZh, u.icon, list, chars));
}

fs.writeFileSync(path.join(audioDir, 'unit-packs.json'), JSON.stringify(packs, null, 2), 'utf-8');
const totalMB = packs.reduce((s, p) => s + p.sizeMB, 0);
console.log(`Generated ${packs.length} chunked multi-character offline packs (total ~${totalMB.toFixed(2)} MB).`);
