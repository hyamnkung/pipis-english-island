import { CurriculumUnit } from './curriculum';

export type StoryStageKind =
  | 'greet'     // U1: Wave & greet friends in the sunny meadow
  | 'paint'     // U2: Paint 4 pure-white balloons into vivid floating colors
  | 'feed'      // U3, U7: Feed Hungry Bear on picnic/breakfast table
  | 'habitat'   // U4, U13, U14, U15, U18, U21, U22, U23, U24: Populate real multi-zone storybook scene!
  | 'body'      // U5: Interactive close-up Pipi face (eyes blink, nose boops, mouth smiles, ears wiggle!)
  | 'candles'   // U6: Light 1 -> 2 -> 3 -> 4 glowing candles on the birthday cake
  | 'dress'     // U8: Dress Pipi with hat/coat/socks/shoes
  | 'album'     // U9: Fill 4 golden frames in the Family Photo Album
  | 'sort'      // U10, U19: Pack Toy Box / Fill Shopping Cart
  | 'weather'   // U11: Magic Window showing live sunny/rainy/windy/snowy sky + matching gear
  | 'clean'     // U12: Wash muddy little bear clean with soap/water/brush/towel
  | 'feelings'  // U16: Story situation cue + Pipi emotional transformation
  | 'give'      // U17: Birthday party gifts for Pipi
  | 'care';     // U20: Little Doctor caring for Teddy

export interface HabitatSlot {
  wordId: string;
  x: number; // % 10..90
  y: number; // % 15..85
  zoneHint?: string; // e.g. '☁️ Sky', '🚆 Rails', '🛣️ Road', '🌊 Sea'
}

export interface UnitStoryMission {
  stageKind: StoryStageKind;
  missionBadge: string;
  habitatTheme?: 'farm' | 'zoo' | 'vehicles' | 'room' | 'nature' | 'park' | 'ocean' | 'space' | 'carnival';
  slots?: HabitatSlot[];
}

const UNIT_MISSIONS: Record<string, UnitStoryMission> = {
  'u1-hello': { stageKind: 'greet', missionBadge: '👋 Say Hello!' },
  'u2-colors': { stageKind: 'paint', missionBadge: '🎨 Paint the Balloons!' },
  'u3-fruits': { stageKind: 'feed', missionBadge: '🧺 Fruit Picnic' },
  'u4-farm': {
    stageKind: 'habitat',
    missionBadge: '🚜 Happy Farm',
    habitatTheme: 'farm',
    slots: [
      { wordId: 'cow', x: 24, y: 66 },
      { wordId: 'duck', x: 76, y: 74 },
      { wordId: 'pig', x: 48, y: 76 },
      { wordId: 'sheep', x: 66, y: 54 },
    ],
  },
  'u5-body': { stageKind: 'body', missionBadge: '👀 Touch Pipi’s Face!' },
  'u6-numbers': { stageKind: 'candles', missionBadge: '🎂 Light the Candles!' },
  'u7-breakfast': { stageKind: 'feed', missionBadge: '🥐 Breakfast Table' },
  'u8-clothes': { stageKind: 'dress', missionBadge: '🧢 Dress Up Pipi!' },
  'u9-family': { stageKind: 'album', missionBadge: '🖼️ Family Photo Album' },
  'u10-toys': { stageKind: 'sort', missionBadge: '📦 Tidy Up Toys!' },
  'u11-weather': { stageKind: 'weather', missionBadge: '🪟 Magic Weather Window' },
  'u12-wash': { stageKind: 'clean', missionBadge: '🫧 Wash Bear Clean!' },
  'u13-zoo': {
    stageKind: 'habitat',
    missionBadge: '🌿 Forest Zoo',
    habitatTheme: 'zoo',
    slots: [
      { wordId: 'lion', x: 24, y: 72 },
      { wordId: 'elephant', x: 74, y: 68 },
      { wordId: 'monkey', x: 32, y: 34 },
      { wordId: 'panda', x: 54, y: 76 },
    ],
  },
  'u14-vehicles': {
    stageKind: 'habitat',
    missionBadge: '🗺️ Land, Sky & Sea!',
    habitatTheme: 'vehicles',
    slots: [
      { wordId: 'plane', x: 52, y: 20, zoneHint: '☁️ Sky' },
      { wordId: 'train', x: 28, y: 48, zoneHint: '🚆 Rails' },
      { wordId: 'bus', x: 74, y: 50, zoneHint: '🛣️ Road' },
      { wordId: 'boat', x: 50, y: 80, zoneHint: '🌊 Sea' },
    ],
  },
  'u15-room': {
    stageKind: 'habitat',
    missionBadge: '🏡 Build Cozy Room',
    habitatTheme: 'room',
    slots: [
      { wordId: 'lamp', x: 50, y: 20 },
      { wordId: 'bed', x: 28, y: 72 },
      { wordId: 'chair', x: 74, y: 72 },
      { wordId: 'book', x: 54, y: 54 },
    ],
  },
  'u16-feelings': { stageKind: 'feelings', missionBadge: '💛 Feeling Story' },
  'u17-birthday': { stageKind: 'give', missionBadge: '🎁 Birthday Gifts!' },
  'u18-nature': {
    stageKind: 'habitat',
    missionBadge: '🌸 Bloom the Garden',
    habitatTheme: 'nature',
    slots: [
      { wordId: 'tree', x: 24, y: 58 },
      { wordId: 'butterfly', x: 66, y: 28 },
      { wordId: 'flower', x: 48, y: 78 },
      { wordId: 'leaf', x: 78, y: 66 },
    ],
  },
  'u19-market': { stageKind: 'sort', missionBadge: '🛒 Mini Market Cart' },
  'u20-doctor': { stageKind: 'care', missionBadge: '🩺 Help Teddy!' },
  'u21-park': {
    stageKind: 'habitat',
    missionBadge: '🛝 Sunny Park',
    habitatTheme: 'park',
    slots: [
      { wordId: 'slide', x: 26, y: 62 },
      { wordId: 'bike', x: 74, y: 72 },
      { wordId: 'drum', x: 50, y: 78 },
      { wordId: 'dog', x: 64, y: 52 },
    ],
  },
  'u22-ocean': {
    stageKind: 'habitat',
    missionBadge: '🌊 Under the Sea',
    habitatTheme: 'ocean',
    slots: [
      { wordId: 'whale', x: 34, y: 34 },
      { wordId: 'fish', x: 74, y: 38 },
      { wordId: 'turtle', x: 64, y: 68 },
      { wordId: 'crab', x: 28, y: 80 },
    ],
  },
  'u23-space': {
    stageKind: 'habitat',
    missionBadge: '🌌 Outer Space',
    habitatTheme: 'space',
    slots: [
      { wordId: 'rocket', x: 26, y: 54 },
      { wordId: 'planet', x: 72, y: 34 },
      { wordId: 'comet', x: 52, y: 22 },
      { wordId: 'alien', x: 66, y: 74 },
    ],
  },
  'u24-carnival': {
    stageKind: 'habitat',
    missionBadge: '🎪 Carnival Show!',
    habitatTheme: 'carnival',
    slots: [
      { wordId: 'fireworks', x: 50, y: 22 },
      { wordId: 'music', x: 24, y: 42 },
      { wordId: 'trophy', x: 76, y: 62 },
      { wordId: 'friend', x: 46, y: 72 },
    ],
  },
};

export function getUnitStoryMission(unit: Pick<CurriculumUnit, 'id'>): UnitStoryMission {
  return UNIT_MISSIONS[unit.id] || { stageKind: 'greet', missionBadge: '✨ Explore!' };
}
