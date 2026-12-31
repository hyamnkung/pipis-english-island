import fs from 'fs';
import path from 'path';
import vm from 'vm';
import ts from 'typescript';
import assert from 'assert';
import {
  ROOT_DIR,
  loadCurriculumRuntime,
  CORE_SYSTEM_PHRASES,
  CORE_CHARACTER_ENTRIES,
  collectUnitPhrases,
  collectUnitCharacterEntries,
} from './curriculum_loader.mjs';

const { curriculum, volumeGames, rhymeData, storyMissions } = loadCurriculumRuntime();
const units = curriculum.CURRICULUM_UNITS;
const audioDir = path.join(ROOT_DIR, 'public', 'audio');
const manifest = JSON.parse(fs.readFileSync(path.join(audioDir, 'manifest.json'), 'utf-8'));
const packs = JSON.parse(fs.readFileSync(path.join(audioDir, 'unit-packs.json'), 'utf-8'));
const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log("Running Pipi's English Island Product Release Audit...");

check('24 units and 96 unique vocabulary items exist', () => {
  assert.strictEqual(units.length, 24);
  const words = units.flatMap((u) => u.words);
  assert.strictEqual(words.length, 96);
  assert.strictEqual(new Set(words.map((w) => w.word)).size, 96);
});

check('PlayMode semantics strictly match unit objects (never feed clothes/doctor/toys/birthday)', () => {
  const byId = Object.fromEntries(units.map((u) => [u.id, u]));
  assert.strictEqual(byId['u3-fruits'].playMode, 'feed');
  assert.strictEqual(byId['u7-breakfast'].playMode, 'feed');
  assert.strictEqual(byId['u8-clothes'].playMode, 'dress');
  assert.strictEqual(byId['u17-birthday'].playMode, 'give');
  assert.strictEqual(byId['u20-doctor'].playMode, 'care');
  assert.strictEqual(byId['u10-toys'].playMode, 'sort');
  assert.strictEqual(byId['u19-market'].playMode, 'sort');
  const feedUnits = Array.from(units.filter((u) => u.playMode === 'feed').map((u) => u.id));
  assert.deepStrictEqual(feedUnits, ['u3-fruits', 'u7-breakfast']);
});

check('Visual & dialogue semantics verified (doctor icon, Unit 1 fixed reply, Unit 3 plurals)', () => {
  const byId = Object.fromEntries(units.map((u) => [u.id, u]));
  const doctorItem = byId['u20-doctor'].words.find((w) => w.id === 'doctor');
  assert.notStrictEqual(doctorItem.emoji, '🩺');
  // Unit 1 comic reply stays "Hello, Pipi!" even when child picks "sun"
  const sun = byId['u1-hello'].words.find((w) => w.id === 'sun');
  assert.strictEqual(curriculum.getComicReplySentence(byId['u1-hello'], sun), 'Hello, Pipi!');
  // Unit 3 uses natural English plurals
  for (const w of byId['u3-fruits'].words) {
    assert.match(curriculum.getApplySentence(byId['u3-fruits'], w), /I like (apples|bananas|oranges|strawberries)!/);
  }
});

check('Zero nonsensical review prompts across all 24 units', () => {
  const forbidden = [
    /give me the (blue|red|yellow|green),/i,
    /tap number (star|sun|moon)/i,
    /put on the hello/i,
    /put the baby in the box/i,
    /who is bus/i,
    /put the sleepy in the cart/i,
  ];
  for (const u of units) {
    const rev = curriculum.getUnitReviewRound(u);
    if (u.unitNumber === 1) {
      assert.strictEqual(rev, null);
      continue;
    }
    assert.ok(rev && rev.prompt && rev.target, `Unit ${u.unitNumber} missing review round`);
    for (const pat of forbidden) {
      assert.doesNotMatch(rev.prompt, pat, `Invalid review prompt in U${u.unitNumber}: ${rev.prompt}`);
    }
  }
});

check('Volume Play restricted to 8 semantically valid units with verified prompts', () => {
  const eligible = units.filter((u) => volumeGames.getVolumeGameConfig(u) !== null);
  assert.strictEqual(eligible.length, 8);
  for (const u of eligible) {
    const cfg = volumeGames.getVolumeGameConfig(u);
    assert.doesNotMatch(cfg.loudPrompt, /giant snowy/i);
    assert.doesNotMatch(cfg.softPraise, /sweet dreams, (eyes|cake)/i);
  }
});

check('4-stage differentiated main-line progression (L1 zero-mic core, L3/L4 rhyme awareness)', () => {
  const s1 = units.filter((u) => u.stage === 1);
  const s3 = units.filter((u) => u.stage === 3);
  const s4 = units.filter((u) => u.stage === 4);
  for (const u of s1) {
    const core = Array.from(curriculum.getUnitLevels(u));
    assert.deepStrictEqual(core, ['immerse', 'play', 'rhythm']);
    assert.ok(!core.includes('speak'), 'Stage 1 core must not force microphone');
  }
  for (const u of [...s3, ...s4]) {
    const core = Array.from(curriculum.getUnitLevels(u));
    assert.ok(core.includes('rhyme'), `Unit ${u.id} must include rhyme awareness game`);
    assert.strictEqual(rhymeData.getUnitRhymeRounds(u).length, 3);
  }
});

check('100% runtime audio coverage (0 missing prompts, reviews, rhymes, transfers, errors, or radio segments)', () => {
  const allRequired = new Set(CORE_SYSTEM_PHRASES);
  for (const u of units) {
    for (const p of collectUnitPhrases(u, curriculum, volumeGames, rhymeData)) {
      allRequired.add(p);
    }
  }
  const missingManifest = [];
  const missingDisk = [];
  for (const line of allRequired) {
    const fname = manifest[norm(line)];
    if (!fname) {
      missingManifest.push(line);
    } else if (!fs.existsSync(path.join(audioDir, fname))) {
      missingDisk.push(fname);
    }
  }
  assert.deepStrictEqual(missingManifest, [], `Missing manifest entries: ${missingManifest.slice(0, 5).join(' | ')}`);
  assert.deepStrictEqual(missingDisk, [], `Missing MP3 files on disk: ${missingDisk.slice(0, 5).join(' | ')}`);

  const packFileSet = new Set(packs.flatMap((p) => p.files));
  const missingInPacks = [];
  for (const line of allRequired) {
    const fname = manifest[norm(line)];
    if (fname && !packFileSet.has(fname)) missingInPacks.push(line);
  }
  assert.deepStrictEqual(missingInPacks, [], `Files missing from unit-packs.json: ${missingInPacks.slice(0, 5).join(' | ')}`);
});

await check('Multi-character voice cast (Bear, Bluebird, Robot) & quiet game BGM verified', () => {
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'App.tsx'), 'utf-8');
  assert.match(appSrc, /setBgmScene\('quiet'\)/, 'Learning games must enter quiet BGM scene');

  const charEntries = [...CORE_CHARACTER_ENTRIES];
  for (const u of units) {
    charEntries.push(...collectUnitCharacterEntries(u, curriculum, rhymeData));
  }
  const packFileSet = new Set(packs.flatMap((p) => p.files));
  const missingChar = [];
  for (const e of charEntries) {
    const key = `${e.speaker}:${norm(e.text)}`;
    const fname = manifest[key];
    if (!fname || !fs.existsSync(path.join(audioDir, fname)) || !packFileSet.has(fname)) {
      missingChar.push(key);
    }
  }
  assert.deepStrictEqual(missingChar, [], `Missing multi-character MP3s: ${missingChar.slice(0, 5).join(' | ')}`);
  assert.ok(charEntries.some((e) => e.speaker === 'bear'));
  assert.ok(charEntries.some((e) => e.speaker === 'bluebird'));
  assert.ok(charEntries.some((e) => e.speaker === 'robot'));
});

check('Service Worker strictly scopes cache deletion to pipi-* prefix', () => {
  const sw = fs.readFileSync(path.join(ROOT_DIR, 'public', 'sw.js'), 'utf-8');
  assert.match(sw, /startsWith\(CACHE_PREFIX\)/);
  assert.match(sw, /CACHE_PREFIX\s*=\s*'pipi-'/);
});

check('All 24 units have dedicated Story Mission stages (zero generic sky-bubble monotony)', () => {
  const kinds = new Set();
  for (const u of units) {
    const m = storyMissions.getUnitStoryMission(u);
    assert.ok(m && m.stageKind && m.missionBadge, `Unit ${u.id} missing StoryMission`);
    kinds.add(m.stageKind);
  }
  // Must span at least 10 distinct meaningful stage kinds across the 24 units
  assert.ok(kinds.size >= 10, `Expected >=10 distinct story stage kinds, got ${kinds.size}`);
  // Check the 8 flagship story units from product review
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u1-hello' }).stageKind, 'greet');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u2-colors' }).stageKind, 'paint');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u3-fruits' }).stageKind, 'feed');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u8-clothes' }).stageKind, 'dress');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u9-family' }).stageKind, 'album');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u11-weather' }).stageKind, 'weather');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u16-feelings' }).stageKind, 'feelings');
  assert.strictEqual(storyMissions.getUnitStoryMission({ id: 'u14-vehicles' }).habitatTheme, 'vehicles');
});

check('Minimalist ChildHomeHub & 25-word cohesive Storybook SVG library present', () => {
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'src', 'components', 'ChildHomeHub.tsx')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'src', 'hooks', 'useIdleHint.ts')));
  const visualSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'VocabVisual.tsx'), 'utf-8');
  const svgEntries = visualSrc.match(/^\s{2}[a-z]+:\s*\(\)\s*=>/gm) || [];
  assert.ok(svgEntries.length >= 24, `Expected >=24 custom storybook SVGs, got ${svgEntries.length}`);
  const celebSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'games', 'UnitCelebration.tsx'), 'utf-8');
  assert.doesNotMatch(celebSrc, /confettiFall[^`]*infinite/);
  assert.doesNotMatch(celebSrc, />Continue</);
});

await check('Honest microphone & recording invariants preserved in source', () => {
  const speechSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'engine', 'speechEngine.ts'), 'utf-8');
  assert.match(speechSrc, /if \(!micActive\)/);
  assert.match(speechSrc, /onMicError\?\.\(errorReason\)/);
  assert.match(speechSrc, /visibilitychange/);
  // Verify ready-ding plays BEFORE mediaRecorder.start() so ding never bleeds into recordings!
  const dingPos = speechSrc.indexOf('audioEngine.playMicReadyDing();', speechSrc.indexOf('class VoiceRecorder'));
  const startRecPos = speechSrc.indexOf('this.mediaRecorder.start();');
  assert.ok(dingPos > 0 && startRecPos > dingPos, 'playMicReadyDing must run before mediaRecorder.start()');

  const applySrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'games', 'ApplyGame.tsx'), 'utf-8');
  assert.doesNotMatch(applySrc, /audioDataUrl:\s*null/);
  assert.match(applySrc, /if \(!blob \|\| !hadVoice\)/);
  const stopPos = applySrc.indexOf('stopResult()');
  const chimePos = applySrc.indexOf('playMicStopChime()');
  assert.ok(stopPos > 0 && chimePos > stopPos, 'stopResult() must finish before playMicStopChime()');

  const volSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'games', 'VoiceVolumeGame.tsx'), 'utf-8');
  assert.match(volSrc, /visibilitychange/);

  const portalSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'ParentPortal.tsx'), 'utf-8');
  assert.doesNotMatch(portalSrc, /已符合 Kids Category 儿童隐私合规/);
});

await check('Runtime unit tests: speechEngine error taxonomy, denied mic & busy recorder never fake success', async () => {
  const speechCode = ts.transpileModule(
    fs.readFileSync(path.join(ROOT_DIR, 'src', 'engine', 'speechEngine.ts'), 'utf-8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
  ).outputText;

  const bgmEvents = [];
  const mockAudioEngine = {
    suspendBgm: (v) => bgmEvents.push(v),
    stopSpeech: () => {},
    playMicReadyDing: () => {},
  };

  let nextGetUserMedia = async () => {
    const err = new Error('denied');
    err.name = 'NotAllowedError';
    throw err;
  };

  const exportsObj = {};
  const sandbox = {
    exports: exportsObj,
    setTimeout,
    clearTimeout,
    navigator: {
      mediaDevices: {
        getUserMedia: (...args) => nextGetUserMedia(...args),
      },
    },
    MediaRecorder: class {},
    require: (mod) => {
      if (mod === './audioEngine') return { audioEngine: mockAudioEngine };
      throw new Error(`Unexpected require: ${mod}`);
    },
  };
  vm.runInNewContext(speechCode, sandbox);

  // 1. Error taxonomy mapping
  assert.strictEqual(exportsObj.classifyMicError({ name: 'NotAllowedError' }), 'denied');
  assert.strictEqual(exportsObj.classifyMicError({ name: 'NotFoundError' }), 'not_found');
  assert.strictEqual(exportsObj.classifyMicError({ name: 'NotReadableError' }), 'busy');

  // 2. Denied permission in ChildSpeechSession -> NEVER calls onMicReady, MUST call onMicError('denied') & resume BGM
  let readyFired = false;
  let receivedErr = null;
  const session = new exportsObj.ChildSpeechSession();
  await session.start({
    targetWords: ['apple'],
    onMicReady: () => { readyFired = true; },
    onMicError: (r) => { receivedErr = r; },
    onResult: () => {},
  });
  assert.strictEqual(readyFired, false, 'onMicReady must NOT fire when permission is denied');
  assert.strictEqual(receivedErr, 'denied');
  assert.strictEqual(bgmEvents[0], true);
  assert.strictEqual(bgmEvents[bgmEvents.length - 1], false);

  // 3. Busy microphone in VoiceRecorder -> returns { ok: false, reason: 'busy' }
  nextGetUserMedia = async () => {
    const err = new Error('in use');
    err.name = 'NotReadableError';
    throw err;
  };
  const rec = new exportsObj.VoiceRecorder();
  const res = await rec.start();
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.reason, 'busy');
});

await check('Zero orphaned MP3 files on disk & zero homograph rhyme mismatches', () => {
  const referenced = new Set(Object.values(manifest));
  const diskMp3s = fs.readdirSync(audioDir).filter((f) => f.endsWith('.mp3'));
  const orphans = diskMp3s.filter((f) => !referenced.has(f));
  assert.strictEqual(orphans.length, 0, `Found ${orphans.length} orphaned MP3 files in public/audio/`);

  const allRhymes = rhymeData.getAllRhymeRounds();
  assert.ok(
    !allRhymes.some((r) => r.matchWord === 'bow' && r.anchorWord === 'cow'),
    'Homograph mismatch cow/bow must not exist in rhymeData'
  );
  assert.ok(
    allRhymes.some((r) => r.anchorWord === 'house' && r.matchWord === 'mouse'),
    'Verified pair house/mouse must exist in rhymeData'
  );
});

await check('Progression deadlock prevention, speaker fidelity, code splitting & storage persistence', () => {
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'src', 'hooks', 'useSafeAdvance.ts')));
  for (const game of [
    'ImmerseGame.tsx',
    'PlayGame.tsx',
    'RhymeGame.tsx',
    'RhythmGame.tsx',
    'SpeakGame.tsx',
    'VoiceVolumeGame.tsx',
  ]) {
    const src = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'games', game), 'utf-8');
    assert.match(src, /useSafeAdvance/, `${game} must use useSafeAdvance to prevent tap-cancel deadlocks`);
  }
  const playSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'games', 'PlayGame.tsx'), 'utf-8');
  assert.match(playSrc, /audioEngine\.speak\(prompt,\s*\{\s*speaker\s*\}\)/, 'PlayGame idle replay must preserve roundSpeaker');

  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'App.tsx'), 'utf-8');
  assert.match(appSrc, /lazy\(\(\)\s*=>\s*import\('\.\/components\/ParentPortal'\)/);
  assert.match(appSrc, /<Suspense/);

  const packMgrSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'engine', 'offlinePackManager.ts'), 'utf-8');
  assert.match(packMgrSrc, /navigator\.storage\?\.persist/);
  assert.match(packMgrSrc, /navigator\.storage\.estimate/);
});

await check('Runtime unit test: adaptive spaced-repetition review prioritizes weak & aging words', () => {
  const u5 = units.find((u) => u.id === 'u5-body');
  const now = 1_750_000_000_000;
  const DAY = 86_400_000;

  // Case A: 'banana' was identified_with_hint recently -> must be prioritized over freshly independent 'apple'
  const weakReview = curriculum.getUnitReviewRound(
    u5,
    { apple: 4, banana: 2 },
    [
      { ts: now - 1000, word: 'apple', kind: 'identified_independent' },
      { ts: now - 2000, word: 'banana', kind: 'identified_with_hint' },
    ],
    now
  );
  assert.strictEqual(weakReview.target.word, 'banana', 'Weak word (identified_with_hint) must be prioritized');

  // Case B: 'duck' was last seen 5 days ago -> must be prioritized over 'apple' seen today
  const agingReview = curriculum.getUnitReviewRound(
    u5,
    { apple: 3, duck: 3 },
    [
      { ts: now - 1000, word: 'apple', kind: 'identified_independent' },
      { ts: now - 5 * DAY, word: 'duck', kind: 'identified_independent' },
    ],
    now
  );
  assert.strictEqual(agingReview.target.word, 'duck', 'Aging word (>=3 days) must be prioritized');
});

console.log(`\nALL ${passed} PRODUCT AUDIT CHECKS PASSED!`);
