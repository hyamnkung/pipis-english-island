export type StageId = 1 | 2 | 3 | 4;
export type LevelType = 'immerse' | 'play' | 'rhythm' | 'rhyme' | 'speak' | 'apply' | 'volume';
export type MagicMachineType = 'blender' | 'chest' | 'rocket' | 'windmill';
export type PlayModeType = 'feed' | 'dress' | 'care' | 'give' | 'sort' | 'bubble';
export type MapZone = 'meadow' | 'town' | 'forest' | 'cosmos';

export interface VocabItem {
  id: string;
  word: string;
  phrase: string;
  emoji: string;
  color: string;
  sfx: 'pop' | 'crunch' | 'sparkle';
  syllables?: string[]; // Real English syllable chunks for rhythm clapping (e.g. ['Ap', 'ple'])
  applySentence?: string; // Optional exact sentence override (e.g. "I like apples! Yummy!")
}

export interface ReviewRound {
  target: VocabItem;
  prompt: string;
  praise: string;
  distractors: VocabItem[];
  isColorCombo?: boolean;
}

export interface UnitReward {
  id: string;
  name: string;
  emoji: string;
  word: string;
}

export interface CurriculumUnit {
  id: string;
  unitNumber: number;
  stage: StageId;
  zone: MapZone;
  title: string;
  titleZh: string; // Shown ONLY in Parent Portal
  icon: string;
  themeColor: string;
  bgColor: string;
  free: boolean;
  storyIntro: string;
  playPromptTemplate: string; // e.g. "Give me the {word}, please!"
  comicSpeaker?: 'pipi' | 'bear'; // Who speaks in Panel 1 of 2-Panel Comic
  comicQuestion: string; // Panel 1 question in 2-Panel Comic Dubbing Theater
  comicReplyFixed?: string; // Fixed reply when dialogue is a direct social exchange (e.g. "Hello, Pipi!")
  applySentenceTemplate: string; // e.g. "I like {word}!"
  magicMachine: MagicMachineType;
  playMode: PlayModeType;
  words: VocabItem[];
  chant: string[];
  reward: UnitReward;
  parentTipZh: string;
}

export interface StageMeta {
  id: StageId;
  name: string;
  nameZh: string;
  subtitleZh: string;
  color: string;
  zone: MapZone;
}

export const STAGES: StageMeta[] = [
  {
    id: 1,
    name: 'Stage 1 · Sound & Rhythm',
    nameZh: 'L1 声音唤醒期',
    subtitleZh: '建立英语声音好感、韵律模仿与高频词直觉映射',
    color: '#FF8A65',
    zone: 'meadow',
  },
  {
    id: 2,
    name: 'Stage 2 · Daily Actions',
    nameZh: 'L2 动作与指令期',
    subtitleZh: '听懂生活高频 TPR 全身反应指令与短语',
    color: '#4FC3F7',
    zone: 'town',
  },
  {
    id: 3,
    name: 'Stage 3 · Sentences & Rhymes',
    nameZh: 'L3 句式与韵律期',
    subtitleZh: '过渡到完整高频句式，感知英语尾韵与语流节奏',
    color: '#81C784',
    zone: 'forest',
  },
  {
    id: 4,
    name: 'Stage 4 · Role Play & Output',
    nameZh: 'L4 情境微表达期',
    subtitleZh: '在真实生活与想象场景中自信开口，启蒙首音意识',
    color: '#BA68C8',
    zone: 'cosmos',
  },
];

export const CURRICULUM_UNITS: CurriculumUnit[] = [
  // ==================== STAGE 1: L1 声音唤醒期 (Units 1-6) ====================
  {
    id: 'u1-hello',
    unitNumber: 1,
    stage: 1,
    zone: 'meadow',
    title: 'Hello Pipi!',
    titleZh: '你好皮皮',
    icon: '👋',
    themeColor: '#FF8A65',
    bgColor: '#FFF3E6',
    free: true,
    storyIntro: 'Welcome to Pipi Island! Tap to say hello!',
    playPromptTemplate: 'Tap {word}!',
    comicSpeaker: 'pipi',
    comicQuestion: 'Hello, friend!',
    comicReplyFixed: 'Hello, Pipi!',
    applySentenceTemplate: 'Hello, {word}!',
    magicMachine: 'chest',
    playMode: 'bubble',
    words: [
      { id: 'hello', word: 'hello', phrase: 'Hello! Hello!', emoji: '👋', color: '#FF8A65', sfx: 'pop', syllables: ['Hel', 'lo'], applySentence: 'Hello, Pipi!' },
      { id: 'sun', word: 'sun', phrase: 'Good morning, sun!', emoji: '☀️', color: '#FFD54F', sfx: 'sparkle', syllables: ['Sun'] },
      { id: 'star', word: 'star', phrase: 'Twinkle little star!', emoji: '⭐', color: '#FFB74D', sfx: 'sparkle', syllables: ['Star'] },
      { id: 'moon', word: 'moon', phrase: 'Good night, moon!', emoji: '🌙', color: '#7986CB', sfx: 'pop', syllables: ['Moon'] },
    ],
    chant: [
      'Hello, hello, sunny day!',
      'Pipi wants to come and play!',
      'Hello sun, hello star!',
      'Bye-bye moon, see you tomorrow!',
    ],
    reward: { id: 'rew-sun-flag', name: 'Sun Flag', emoji: '🚩', word: 'hello' },
    parentTipZh: '每天早上起床和晚上睡前，可以和孩子挥手说 "Hello, sun!" 和 "Good night, moon!"，把英语变成自然问候。',
  },
  {
    id: 'u2-colors',
    unitNumber: 2,
    stage: 1,
    zone: 'meadow',
    title: 'Color Balloons',
    titleZh: '彩色气球',
    icon: '🎈',
    themeColor: '#F06292',
    bgColor: '#FCECF2',
    free: true,
    storyIntro: 'Look at the floating balloons! Let us pop and learn colors!',
    playPromptTemplate: 'Find the {word} balloon!',
    comicQuestion: 'What color do you like?',
    applySentenceTemplate: 'I like {word}!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'red', word: 'red', phrase: 'Red! Bright red!', emoji: '🔴', color: '#EF5350', sfx: 'pop' },
      { id: 'blue', word: 'blue', phrase: 'Blue! Sky blue!', emoji: '🔵', color: '#42A5F5', sfx: 'pop' },
      { id: 'yellow', word: 'yellow', phrase: 'Yellow! Sunny yellow!', emoji: '🟡', color: '#FFCA28', sfx: 'pop' },
      { id: 'green', word: 'green', phrase: 'Green! Grass green!', emoji: '🟢', color: '#66BB6A', sfx: 'pop' },
    ],
    chant: [
      'Red balloon, up up high!',
      'Blue balloon, in the sky!',
      'Yellow, green, pop pop pop!',
      'Rainbow colors never stop!',
    ],
    reward: { id: 'rew-balloon', name: 'Rainbow Balloons', emoji: '🎈', word: 'rainbow' },
    parentTipZh: '穿衣服或搭积木时，指着物品直接说 "Look! Red!" "Blue!"，不需要翻译成“这是红色”。',
  },
  {
    id: 'u3-fruits',
    unitNumber: 3,
    stage: 1,
    zone: 'meadow',
    title: 'Yummy Fruits',
    titleZh: '水果野餐',
    icon: '🍎',
    themeColor: '#FF7043',
    bgColor: '#FFF0EA',
    free: false,
    storyIntro: 'Look! A sunny fruit garden! Tap the bushes to find yummy fruits!',
    playPromptTemplate: 'I am hungry! Give me the {word}, please!',
    comicSpeaker: 'bear',
    comicQuestion: 'What fruit do you like?',
    applySentenceTemplate: 'I like {word}! Yummy!',
    magicMachine: 'blender',
    playMode: 'feed',
    words: [
      { id: 'apple', word: 'apple', phrase: 'Apple! Red apple! Crunch, yummy!', emoji: '🍎', color: '#EF5350', sfx: 'crunch', syllables: ['Ap', 'ple'], applySentence: 'I like apples! Yummy!' },
      { id: 'banana', word: 'banana', phrase: 'Banana! Yellow banana! Peel and eat!', emoji: '🍌', color: '#FFD54F', sfx: 'crunch', syllables: ['Ba', 'na', 'na'], applySentence: 'I like bananas! Yummy!' },
      { id: 'orange', word: 'orange', phrase: 'Orange! Juicy orange!', emoji: '🍊', color: '#FFA726', sfx: 'crunch', syllables: ['Or', 'ange'], applySentence: 'I like oranges! Yummy!' },
      { id: 'strawberry', word: 'strawberry', phrase: 'Strawberry! Sweet strawberry!', emoji: '🍓', color: '#EC407A', sfx: 'crunch', syllables: ['Straw', 'ber', 'ry'], applySentence: 'I like strawberries! Yummy!' },
    ],
    chant: [
      'Apple, apple, crunch crunch crunch!',
      'Yellow banana for my lunch!',
      'Juicy orange, sweet strawberry!',
      'Yummy fruits for you and me!',
    ],
    reward: { id: 'rew-apple-tree', name: 'Apple Tree', emoji: '🌳', word: 'apple' },
    parentTipZh: '吃水果时间是最佳练习场景！把水果切好后问孩子 "Do you like apples or bananas?" 鼓励孩子自然说出英文。',
  },
  {
    id: 'u4-farm',
    unitNumber: 4,
    stage: 1,
    zone: 'meadow',
    title: 'Farm Animals',
    titleZh: '农场动物',
    icon: '🐮',
    themeColor: '#8D6E63',
    bgColor: '#F5EFEA',
    free: false,
    storyIntro: 'Welcome to the happy farm! Who is hiding behind the fence?',
    playPromptTemplate: 'Where is the {word}?',
    comicQuestion: 'Who is on the farm?',
    applySentenceTemplate: 'Hello, little {word}!',
    magicMachine: 'chest',
    playMode: 'bubble',
    words: [
      { id: 'cow', word: 'cow', phrase: 'Cow! Moo moo cow!', emoji: '🐮', color: '#8D6E63', sfx: 'pop' },
      { id: 'duck', word: 'duck', phrase: 'Duck! Quack quack duck!', emoji: '🦆', color: '#FFD54F', sfx: 'pop' },
      { id: 'pig', word: 'pig', phrase: 'Pig! Oink oink pig!', emoji: '🐷', color: '#F48FB1', sfx: 'pop' },
      { id: 'sheep', word: 'sheep', phrase: 'Sheep! Baa baa sheep!', emoji: '🐑', color: '#90A4AE', sfx: 'pop' },
    ],
    chant: [
      'Moo says the cow, quack says the duck!',
      'Oink says the pig, rolling in the mud!',
      'Baa says the sheep, soft and white!',
      'Happy farm animals, morning and night!',
    ],
    reward: { id: 'rew-duck', name: 'Little Duck', emoji: '🐥', word: 'duck' },
    parentTipZh: '和孩子一起玩动物拟声词游戏："Moo! Who is it?" 让孩子抢答 "Cow!"，拟声词极易激发语感。',
  },
  {
    id: 'u5-body',
    unitNumber: 5,
    stage: 1,
    zone: 'meadow',
    title: 'My Body',
    titleZh: '我的身体',
    icon: '👀',
    themeColor: '#4FC3F7',
    bgColor: '#E8F6FD',
    free: false,
    storyIntro: 'Let us wiggle and touch our eyes, nose, ears, and mouth!',
    playPromptTemplate: 'Touch the {word}!',
    comicQuestion: 'Show me your face!',
    applySentenceTemplate: 'Look at my {word}!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'eyes', word: 'eyes', phrase: 'Eyes! Blink blink eyes!', emoji: '👀', color: '#4FC3F7', sfx: 'pop' },
      { id: 'nose', word: 'nose', phrase: 'Nose! Boop the nose!', emoji: '👃', color: '#FFAB91', sfx: 'pop' },
      { id: 'mouth', word: 'mouth', phrase: 'Mouth! Big happy smile!', emoji: '👄', color: '#F06292', sfx: 'pop' },
      { id: 'ears', word: 'ears', phrase: 'Ears! Listen with your ears!', emoji: '👂👂', color: '#FFB74D', sfx: 'pop', syllables: ['Ears'] },
    ],
    chant: [
      'Blink my eyes, boop my nose!',
      'Open my mouth and wiggle my toes!',
      'Touch my ears, hear the song!',
      'Clap your hands and sing along!',
    ],
    reward: { id: 'rew-mirror', name: 'Magic Mirror', emoji: '🪞', word: 'smile' },
    parentTipZh: '照镜子或洗脸时可以玩 "Touch your nose! Touch your ears!" 的 TPR 指令游戏，节奏越快孩子越开心。',
  },
  {
    id: 'u6-numbers',
    unitNumber: 6,
    stage: 1,
    zone: 'meadow',
    title: 'Number Party',
    titleZh: '数字派对',
    icon: '🎂',
    themeColor: '#FFB74D',
    bgColor: '#FFF7E6',
    free: false,
    storyIntro: 'Let us count together! One, two, three, four!',
    playPromptTemplate: 'Tap number {word}!',
    comicQuestion: 'Can you count with me?',
    applySentenceTemplate: 'Count with me: {word}!',
    magicMachine: 'rocket',
    playMode: 'bubble',
    words: [
      { id: 'one', word: 'one', phrase: 'One! Number one!', emoji: '1️⃣', color: '#FF8A65', sfx: 'sparkle' },
      { id: 'two', word: 'two', phrase: 'Two! Number two!', emoji: '2️⃣', color: '#4FC3F7', sfx: 'sparkle' },
      { id: 'three', word: 'three', phrase: 'Three! Number three!', emoji: '3️⃣', color: '#81C784', sfx: 'sparkle' },
      { id: 'four', word: 'four', phrase: 'Four! Number four!', emoji: '4️⃣', color: '#BA68C8', sfx: 'sparkle' },
    ],
    chant: [
      'One, two, buckle my shoe!',
      'Three, four, open the door!',
      'Jump one time, jump two times!',
      'Counting numbers is so fine!',
    ],
    reward: { id: 'rew-cake', name: 'Party Cake', emoji: '🎂', word: 'four' },
    parentTipZh: '上楼梯或数零食时自然用英文数 "One, two, three, four!"，建立数字的韵律感。',
  },

  // ==================== STAGE 2: L2 动作与指令期 (Units 7-12) ====================
  {
    id: 'u7-breakfast',
    unitNumber: 7,
    stage: 2,
    zone: 'town',
    title: 'Yummy Breakfast',
    titleZh: '美味早餐',
    icon: '🥐',
    themeColor: '#FFA726',
    bgColor: '#FFF5E6',
    free: false,
    storyIntro: 'Good morning! What is on the breakfast table?',
    playPromptTemplate: 'Feed Bear the {word}, please!',
    comicQuestion: 'What do you like for breakfast?',
    applySentenceTemplate: 'I like {word} for breakfast!',
    magicMachine: 'blender',
    playMode: 'feed',
    words: [
      { id: 'milk', word: 'milk', phrase: 'Milk! Drink the milk!', emoji: '🥛', color: '#90CAF9', sfx: 'pop' },
      { id: 'bread', word: 'bread', phrase: 'Bread! Soft warm bread!', emoji: '🍞', color: '#FFCC80', sfx: 'crunch' },
      { id: 'egg', word: 'egg', phrase: 'Egg! Yummy yellow egg!', emoji: '🥚', color: '#FFE082', sfx: 'crunch', syllables: ['Egg'], applySentence: 'I like eggs for breakfast!' },
      { id: 'cookie', word: 'cookie', phrase: 'Cookie! Sweet crunchy cookie!', emoji: '🍪', color: '#BCAAA4', sfx: 'crunch', syllables: ['Coo', 'kie'], applySentence: 'I like cookies for breakfast!' },
    ],
    chant: [
      'Drink your milk, eat your bread!',
      'Yummy egg, sleepy head!',
      'One sweet cookie for a treat!',
      'Breakfast time is oh so sweet!',
    ],
    reward: { id: 'rew-mug', name: 'Milk Mug', emoji: '☕', word: 'milk' },
    parentTipZh: '早餐端上桌时可以直接说 "Drink your milk!" "Eat your egg!"，把动词和食物连在一起输入。',
  },
  {
    id: 'u8-clothes',
    unitNumber: 8,
    stage: 2,
    zone: 'town',
    title: 'Dress Up Fun',
    titleZh: '快乐穿衣',
    icon: '🧢',
    themeColor: '#42A5F5',
    bgColor: '#EBF4FE',
    free: false,
    storyIntro: 'Time to go outside! Help Pipi put on clothes!',
    playPromptTemplate: 'Put on the {word}!',
    comicSpeaker: 'pipi',
    comicQuestion: 'What will you wear today?',
    applySentenceTemplate: 'I put on my {word}!',
    magicMachine: 'chest',
    playMode: 'dress',
    words: [
      { id: 'hat', word: 'hat', phrase: 'Hat! Put on your hat!', emoji: '🧢', color: '#42A5F5', sfx: 'pop', syllables: ['Hat'] },
      { id: 'shoes', word: 'shoes', phrase: 'Shoes! Put on your shoes!', emoji: '👟👟', color: '#EF5350', sfx: 'pop', syllables: ['Shoes'] },
      { id: 'coat', word: 'coat', phrase: 'Coat! Warm cozy coat!', emoji: '🧥', color: '#FFB74D', sfx: 'pop', syllables: ['Coat'] },
      { id: 'socks', word: 'socks', phrase: 'Socks! Colorful socks!', emoji: '🧦', color: '#AB47BC', sfx: 'pop', syllables: ['Socks'] },
    ],
    chant: [
      'Put on your socks, put on your shoes!',
      'Pick a hat, which one to choose?',
      'Zip your coat, ready to go!',
      'Out we walk, heel and toe!',
    ],
    reward: { id: 'rew-hat', name: 'Explorer Hat', emoji: '🎩', word: 'hat' },
    parentTipZh: '出门前是最好的 TPR 场景：说 "Put on your shoes!" "Put on your hat!"，让孩子边听边做动作。',
  },
  {
    id: 'u9-family',
    unitNumber: 9,
    stage: 2,
    zone: 'town',
    title: 'My Family',
    titleZh: '我的家人',
    icon: '👨‍👩‍👧',
    themeColor: '#EC407A',
    bgColor: '#FDECF2',
    free: false,
    storyIntro: 'Meet Pipi’s loving family at home!',
    playPromptTemplate: 'Give a hug to {word}!',
    comicQuestion: 'Who do you love?',
    applySentenceTemplate: 'I love my {word}!',
    magicMachine: 'chest',
    playMode: 'bubble',
    words: [
      { id: 'mommy', word: 'mommy', phrase: 'Mommy! I love Mommy!', emoji: '👩', color: '#F06292', sfx: 'sparkle' },
      { id: 'daddy', word: 'daddy', phrase: 'Daddy! I love Daddy!', emoji: '👨', color: '#4FC3F7', sfx: 'sparkle' },
      { id: 'baby', word: 'baby', phrase: 'Baby! Cute little baby!', emoji: '👶', color: '#FFD54F', sfx: 'pop' },
      { id: 'grandma', word: 'grandma', phrase: 'Grandma! Sweet Grandma!', emoji: '👵', color: '#BA68C8', sfx: 'sparkle' },
    ],
    chant: [
      'Mommy, Daddy, I love you!',
      'Little baby, peek-a-boo!',
      'Grandma smiles and gives a hug!',
      'Happy family, warm and snug!',
    ],
    reward: { id: 'rew-heart', name: 'Love Frame', emoji: '🖼️', word: 'family' },
    parentTipZh: '翻看家庭相册时指着照片用 "I love Mommy/Daddy!" 互动，情感联结会让记忆最深刻。',
  },
  {
    id: 'u10-toys',
    unitNumber: 10,
    stage: 2,
    zone: 'town',
    title: 'Toy Box',
    titleZh: '玩具箱',
    icon: '🧸',
    themeColor: '#AB47BC',
    bgColor: '#F5ECFA',
    free: false,
    storyIntro: 'Open the magic toy box! What shall we play with?',
    playPromptTemplate: 'Put the {word} in the box!',
    comicQuestion: 'What shall we play with?',
    applySentenceTemplate: 'Let us play with the {word}!',
    magicMachine: 'chest',
    playMode: 'sort',
    words: [
      { id: 'ball', word: 'ball', phrase: 'Ball! Bounce the ball!', emoji: '⚽', color: '#42A5F5', sfx: 'pop' },
      { id: 'car', word: 'car', phrase: 'Car! Vroom vroom car!', emoji: '🚗', color: '#EF5350', sfx: 'pop' },
      { id: 'bear', word: 'bear', phrase: 'Teddy bear! Soft teddy bear!', emoji: '🧸', color: '#8D6E63', sfx: 'sparkle' },
      { id: 'kite', word: 'kite', phrase: 'Kite! Fly the kite!', emoji: '🪁', color: '#FFCA28', sfx: 'sparkle' },
    ],
    chant: [
      'Bounce the ball, drive the car!',
      'Fly the kite up very far!',
      'Hug the bear, put toys away!',
      'Clean up now, hooray hooray!',
    ],
    reward: { id: 'rew-bear', name: 'Teddy Bear', emoji: '🧸', word: 'bear' },
    parentTipZh: '收拾玩具时可以唱 "Put the car in the box!"，把枯燥的整理变成有趣的英语小游戏。',
  },
  {
    id: 'u11-weather',
    unitNumber: 11,
    stage: 2,
    zone: 'town',
    title: 'Weather Magic',
    titleZh: '天气变变变',
    icon: '🌈',
    themeColor: '#29B6F6',
    bgColor: '#E6F7FE',
    free: false,
    storyIntro: 'Look out the window! How is the weather today?',
    playPromptTemplate: 'Tap {word}!',
    comicQuestion: 'How is the weather today?',
    applySentenceTemplate: 'It is {word} today!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'sunny', word: 'sunny', phrase: 'Sunny! Warm and sunny!', emoji: '☀️', color: '#FFD54F', sfx: 'sparkle' },
      { id: 'rainy', word: 'rainy', phrase: 'Rainy! Drip drop rainy!', emoji: '🌧️', color: '#4FC3F7', sfx: 'pop' },
      { id: 'windy', word: 'windy', phrase: 'Windy! Whoosh whoosh windy!', emoji: '💨', color: '#80DEEA', sfx: 'pop' },
      { id: 'snowy', word: 'snowy', phrase: 'Snowy! Cold and snowy!', emoji: '❄️', color: '#90CAF9', sfx: 'sparkle' },
    ],
    chant: [
      'Sunny day, let us play!',
      'Rainy day, drip drop away!',
      'Windy whoosh, snowy white!',
      'Every weather feels so bright!',
    ],
    reward: { id: 'rew-rainbow', name: 'Rainbow Arch', emoji: '🌈', word: 'sunny' },
    parentTipZh: '每天早上拉开窗帘问孩子："How is the weather? Sunny or rainy?"，形成每日固定英语小仪式。',
  },
  {
    id: 'u12-wash',
    unitNumber: 12,
    stage: 2,
    zone: 'town',
    title: 'Splash & Wash',
    titleZh: '小手洗刷刷',
    icon: '🫧',
    themeColor: '#26C6DA',
    bgColor: '#E5F9FC',
    free: false,
    storyIntro: 'Bubble time! Let us wash and stay clean!',
    playPromptTemplate: 'Use the {word}!',
    comicQuestion: 'What do you use to stay clean?',
    applySentenceTemplate: 'I use the {word}!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'soap', word: 'soap', phrase: 'Soap! Bubbly soap!', emoji: '🧼', color: '#80DEEA', sfx: 'pop' },
      { id: 'water', word: 'water', phrase: 'Water! Splash splash water!', emoji: '💧', color: '#4FC3F7', sfx: 'pop' },
      { id: 'brush', word: 'brush', phrase: 'Brush! Brush your teeth!', emoji: '🪥', color: '#FF8A65', sfx: 'pop' },
      { id: 'towel', word: 'towel', phrase: 'Towel! Soft dry towel!', emoji: '🧻', color: '#FFD54F', sfx: 'pop' },
    ],
    chant: [
      'Wash your hands with bubbly soap!',
      'Splash the water, clean we hope!',
      'Brush your teeth, left and right!',
      'Dry with towel, shining bright!',
    ],
    reward: { id: 'rew-bubbles', name: 'Bubble Lamp', emoji: '🫧', word: 'soap' },
    parentTipZh: '洗手和刷牙时播放本单元儿歌，既能培养卫生习惯，又能每天固定磨耳朵。',
  },

  // ==================== STAGE 3: L3 句式与韵律期 (Units 13-18) ====================
  {
    id: 'u13-zoo',
    unitNumber: 13,
    stage: 3,
    zone: 'forest',
    title: 'Forest Zoo',
    titleZh: '森林动物园',
    icon: '🦁',
    themeColor: '#66BB6A',
    bgColor: '#EAF6EB',
    free: false,
    storyIntro: 'Look through the binoculars! What wild animals do you see?',
    playPromptTemplate: 'Find the {word}!',
    comicQuestion: 'What animal do you see?',
    applySentenceTemplate: 'I see a big {word}!',
    magicMachine: 'chest',
    playMode: 'bubble',
    words: [
      { id: 'lion', word: 'lion', phrase: 'Lion! Roar! Big lion!', emoji: '🦁', color: '#FFA726', sfx: 'pop' },
      { id: 'elephant', word: 'elephant', phrase: 'Elephant! Long trunk elephant!', emoji: '🐘', color: '#90A4AE', sfx: 'pop' },
      { id: 'monkey', word: 'monkey', phrase: 'Monkey! Jumping monkey!', emoji: '🐵', color: '#8D6E63', sfx: 'pop' },
      { id: 'panda', word: 'panda', phrase: 'Panda! Cute bamboo panda!', emoji: '🐼', color: '#616161', sfx: 'sparkle' },
    ],
    chant: [
      'I see a lion, roar roar roar!',
      'I see an elephant, stomp the floor!',
      'I see a monkey, jump up high!',
      'I see a panda, waving hi!',
    ],
    reward: { id: 'rew-panda', name: 'Baby Panda', emoji: '🐼', word: 'panda' },
    parentTipZh: '去公园或看绘本时，用 "I see a..." 句型轮流接龙，帮助孩子从单词自然过渡到完整句。',
  },
  {
    id: 'u14-vehicles',
    unitNumber: 14,
    stage: 3,
    zone: 'forest',
    title: 'Go Go Vehicles',
    titleZh: '交通工具',
    icon: '🚂',
    themeColor: '#EF5350',
    bgColor: '#FDECEC',
    free: false,
    storyIntro: 'Beep beep! Choo choo! Let us travel around the island!',
    playPromptTemplate: 'Find the {word}!',
    comicQuestion: 'What vehicle do you see?',
    applySentenceTemplate: 'It is a fast {word}!',
    magicMachine: 'rocket',
    playMode: 'bubble',
    words: [
      { id: 'bus', word: 'bus', phrase: 'Bus! Big yellow bus!', emoji: '🚌', color: '#FFCA28', sfx: 'pop' },
      { id: 'train', word: 'train', phrase: 'Train! Choo choo train!', emoji: '🚂', color: '#EF5350', sfx: 'pop' },
      { id: 'plane', word: 'plane', phrase: 'Plane! Flying airplane!', emoji: '✈️', color: '#42A5F5', sfx: 'sparkle' },
      { id: 'boat', word: 'boat', phrase: 'Boat! Sailing boat!', emoji: '⛵', color: '#26A69A', sfx: 'pop' },
    ],
    chant: [
      'Yellow bus goes beep beep beep!',
      'Choo choo train goes down the street!',
      'Plane flies high, boat sails slow!',
      'Off on adventures, go go go!',
    ],
    reward: { id: 'rew-train', name: 'Toy Train', emoji: '🚂', word: 'train' },
    parentTipZh: '在马路上看到公交车、飞机时指给孩子说 "Look! It is a bus/plane!"，强化高频句式语感。',
  },
  {
    id: 'u15-room',
    unitNumber: 15,
    stage: 3,
    zone: 'forest',
    title: 'My Cozy Room',
    titleZh: '我的房间',
    icon: '🛏️',
    themeColor: '#7E57C2',
    bgColor: '#F1ECFA',
    free: false,
    storyIntro: 'Where is Pipi hiding in the cozy bedroom?',
    playPromptTemplate: 'Where is the {word}?',
    comicQuestion: 'What is in your cozy room?',
    applySentenceTemplate: 'Here is my {word}!',
    magicMachine: 'chest',
    playMode: 'bubble',
    words: [
      { id: 'bed', word: 'bed', phrase: 'Bed! Soft cozy bed!', emoji: '🛏️', color: '#7E57C2', sfx: 'pop' },
      { id: 'book', word: 'book', phrase: 'Book! Read a story book!', emoji: '📖', color: '#4FC3F7', sfx: 'sparkle' },
      { id: 'lamp', word: 'lamp', phrase: 'Lamp! Warm glowing lamp!', emoji: '💡', color: '#FFD54F', sfx: 'sparkle' },
      { id: 'chair', word: 'chair', phrase: 'Chair! Sit on the chair!', emoji: '🪑', color: '#8D6E63', sfx: 'pop' },
    ],
    chant: [
      'Where is my book? On the bed!',
      'Turn on the lamp above my head!',
      'Sit on the chair, read with me!',
      'Cozy room as can be!',
    ],
    reward: { id: 'rew-bookshelf', name: 'Story Books', emoji: '📚', word: 'book' },
    parentTipZh: '睡前在房间里玩捉迷藏，用 "Where is the book/bear?" 引导孩子听懂疑问句语调。',
  },
  {
    id: 'u16-feelings',
    unitNumber: 16,
    stage: 3,
    zone: 'forest',
    title: 'Feeling Monsters',
    titleZh: '情绪小怪兽',
    icon: '😊',
    themeColor: '#FFCA28',
    bgColor: '#FFF9E5',
    free: false,
    storyIntro: 'How do you feel today? Let us meet the feeling monsters!',
    playPromptTemplate: 'Who is {word}?',
    comicQuestion: 'How do you feel today?',
    applySentenceTemplate: 'I am {word}!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'happy', word: 'happy', phrase: 'Happy! Big happy smile!', emoji: '😊', color: '#FFD54F', sfx: 'sparkle' },
      { id: 'sleepy', word: 'sleepy', phrase: 'Sleepy! Yawn, so sleepy!', emoji: '😴', color: '#7986CB', sfx: 'pop' },
      { id: 'surprised', word: 'surprised', phrase: 'Surprised! Wow, surprised!', emoji: '😮', color: '#FF8A65', sfx: 'pop' },
      { id: 'silly', word: 'silly', phrase: 'Silly! Funny silly face!', emoji: '😜', color: '#EC407A', sfx: 'pop' },
    ],
    chant: [
      'If you are happy, clap your hands!',
      'If you are silly, do a dance!',
      'Surprised says wow, sleepy says yawn!',
      'Sweet dreams until the morning dawn!',
    ],
    reward: { id: 'rew-smiley', name: 'Happy Cushion', emoji: '😊', word: 'happy' },
    parentTipZh: '和孩子对着镜子做鬼脸并说出 "I am happy / silly / sleepy!"，情绪表达最容易记住。',
  },
  {
    id: 'u17-birthday',
    unitNumber: 17,
    stage: 3,
    zone: 'forest',
    title: 'Birthday Party',
    titleZh: '生日派对',
    icon: '🎁',
    themeColor: '#F06292',
    bgColor: '#FDECF2',
    free: false,
    storyIntro: 'Happy Birthday! Let us prepare the party treats!',
    playPromptTemplate: 'Give Pipi the {word}!',
    comicSpeaker: 'pipi',
    comicQuestion: 'What did you bring for the party?',
    applySentenceTemplate: 'Here is a {word} for you!',
    magicMachine: 'chest',
    playMode: 'give',
    words: [
      { id: 'cake', word: 'cake', phrase: 'Cake! Yummy birthday cake!', emoji: '🎂', color: '#F06292', sfx: 'crunch' },
      { id: 'gift', word: 'gift', phrase: 'Gift! Open the gift!', emoji: '🎁', color: '#FF8A65', sfx: 'sparkle' },
      { id: 'candle', word: 'candle', phrase: 'Candle! Blow out the candle!', emoji: '🕯️', color: '#FFD54F', sfx: 'sparkle' },
      { id: 'crown', word: 'crown', phrase: 'Crown! Shiny party crown!', emoji: '👑', color: '#FFCA28', sfx: 'sparkle' },
    ],
    chant: [
      'Wear your crown, open the gift!',
      'Birthday song gives such a lift!',
      'Make a wish, blow the candle out!',
      'Happy birthday, cheer and shout!',
    ],
    reward: { id: 'rew-crown', name: 'Golden Crown', emoji: '👑', word: 'crown' },
    parentTipZh: '过家家时给毛绒玩具办生日派对，一起唱 "Happy birthday" 并递礼物说 "Here is a gift for you!"。',
  },
  {
    id: 'u18-nature',
    unitNumber: 18,
    stage: 3,
    zone: 'forest',
    title: 'Magic Nature',
    titleZh: '大自然四季',
    icon: '🌸',
    themeColor: '#81C784',
    bgColor: '#ECF7EC',
    free: false,
    storyIntro: 'Walk through the magic forest! Look at the flowers and trees!',
    playPromptTemplate: 'Tap the {word}!',
    comicQuestion: 'What do you see in nature?',
    applySentenceTemplate: 'Look at the pretty {word}!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'flower', word: 'flower', phrase: 'Flower! Smell the flower!', emoji: '🌸', color: '#F48FB1', sfx: 'sparkle' },
      { id: 'tree', word: 'tree', phrase: 'Tree! Tall green tree!', emoji: '🌲', color: '#66BB6A', sfx: 'pop' },
      { id: 'leaf', word: 'leaf', phrase: 'Leaf! Dancing autumn leaf!', emoji: '🍁', color: '#FF8A65', sfx: 'pop' },
      { id: 'butterfly', word: 'butterfly', phrase: 'Butterfly! Fluttering butterfly!', emoji: '🦋', color: '#4FC3F7', sfx: 'sparkle' },
    ],
    chant: [
      'Pretty flower, tall green tree!',
      'Butterfly flies wild and free!',
      'Dancing leaf falls to the ground!',
      'Magic nature all around!',
    ],
    reward: { id: 'rew-flower', name: 'Flower Pot', emoji: '🌺', word: 'flower' },
    parentTipZh: '周末逛公园时，让孩子当小向导，指着花草蝴蝶说出 "Look at the flower/butterfly!"。',
  },

  // ==================== STAGE 4: L4 情境微表达期 (Units 19-24) ====================
  {
    id: 'u19-market',
    unitNumber: 19,
    stage: 4,
    zone: 'cosmos',
    title: 'Mini Market',
    titleZh: '去超市购物',
    icon: '🛒',
    themeColor: '#26A69A',
    bgColor: '#E6F7F5',
    free: false,
    storyIntro: 'Welcome to Pipi’s Market! What do you want to buy?',
    playPromptTemplate: 'Put the {word} in the cart!',
    comicQuestion: 'What do you want to buy?',
    applySentenceTemplate: 'I want {word}, please!',
    magicMachine: 'blender',
    playMode: 'sort',
    words: [
      { id: 'cheese', word: 'cheese', phrase: 'Cheese! Yummy yellow cheese!', emoji: '🧀', color: '#FFD54F', sfx: 'crunch' },
      { id: 'juice', word: 'juice', phrase: 'Juice! Sweet orange juice!', emoji: '🧃', color: '#FFA726', sfx: 'pop' },
      { id: 'pizza', word: 'pizza', phrase: 'Pizza! Warm cheesy pizza!', emoji: '🍕', color: '#FF7043', sfx: 'crunch' },
      { id: 'icecream', word: 'ice cream', phrase: 'Ice cream! Cold sweet ice cream!', emoji: '🍦', color: '#F48FB1', sfx: 'crunch' },
    ],
    chant: [
      'Push the cart, look around!',
      'Cheese and juice, look what I found!',
      'Pizza slice and cold ice cream!',
      'Shopping is a happy dream!',
    ],
    reward: { id: 'rew-cart', name: 'Mini Cart', emoji: '🛒', word: 'juice' },
    parentTipZh: '带孩子逛超市或玩收银员游戏时，鼓励礼貌表达："I want juice, please! Thank you!"。',
  },
  {
    id: 'u20-doctor',
    unitNumber: 20,
    stage: 4,
    zone: 'cosmos',
    title: 'Little Doctor',
    titleZh: '小医生看病',
    icon: '🩺',
    themeColor: '#42A5F5',
    bgColor: '#EBF4FE',
    free: false,
    storyIntro: 'Doctor Pipi is here to help! Let us take care of Teddy!',
    playPromptTemplate: 'Find the {word}!',
    comicSpeaker: 'pipi',
    comicQuestion: 'How can we help Teddy?',
    applySentenceTemplate: 'Look at the {word}! All better!',
    magicMachine: 'chest',
    playMode: 'care',
    words: [
      { id: 'bandage', word: 'bandage', phrase: 'Bandage! Stick on a bandage!', emoji: '🩹', color: '#FFAB91', sfx: 'pop', syllables: ['Ban', 'dage'] },
      { id: 'pill', word: 'medicine', phrase: 'Medicine! Feel better soon!', emoji: '💊', color: '#4FC3F7', sfx: 'sparkle', syllables: ['Me', 'di', 'cine'] },
      { id: 'heart', word: 'heart', phrase: 'Heart! Thump thump healthy heart!', emoji: '❤️', color: '#EF5350', sfx: 'pop', syllables: ['Heart'] },
      { id: 'doctor', word: 'doctor', phrase: 'Doctor! Kind little doctor!', emoji: '👩‍⚕️', color: '#26A69A', sfx: 'sparkle', syllables: ['Doc', 'tor'] },
    ],
    chant: [
      'Little doctor, listen close!',
      'Check the heart and boop the nose!',
      'Put a bandage, drink some tea!',
      'All better now, healthy and free!',
    ],
    reward: { id: 'rew-kit', name: 'Doctor Kit', emoji: '🩺', word: 'doctor' },
    parentTipZh: '角色扮演“看医生”可以消除孩子看病恐惧，同时练习 "Are you okay?" "All better!" 等暖心句。',
  },
  {
    id: 'u21-park',
    unitNumber: 21,
    stage: 4,
    zone: 'cosmos',
    title: 'Park Playtime',
    titleZh: '公园游玩',
    icon: '🛝',
    themeColor: '#66BB6A',
    bgColor: '#EAF6EB',
    free: false,
    storyIntro: 'Hooray! Let us run and play in the sunny park!',
    playPromptTemplate: 'Find the {word}!',
    comicQuestion: 'What do you like at the park?',
    applySentenceTemplate: 'I love the {word} at the park!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'slide', word: 'slide', phrase: 'Slide! Wheee down the slide!', emoji: '🛝', color: '#FF8A65', sfx: 'sparkle' },
      { id: 'bike', word: 'bike', phrase: 'Bike! Ride my little bike!', emoji: '🚲', color: '#42A5F5', sfx: 'pop' },
      { id: 'drum', word: 'drum', phrase: 'Drum! Boom boom play the drum!', emoji: '🥁', color: '#EF5350', sfx: 'pop' },
      { id: 'dog', word: 'dog', phrase: 'Dog! Woof woof friendly dog!', emoji: '🐶', color: '#8D6E63', sfx: 'pop' },
    ],
    chant: [
      'Wheee down the slide, ride my bike!',
      'Play the drum, just how I like!',
      'Friendly dog says woof woof woof!',
      'Park playtime is full of fun!',
    ],
    reward: { id: 'rew-bike', name: 'Red Bike', emoji: '🚲', word: 'bike' },
    parentTipZh: '在小区滑梯或骑车时自然说出 "Wheee! Slide!" "Ride your bike!"，把动作与声音牢牢绑定。',
  },
  {
    id: 'u22-ocean',
    unitNumber: 22,
    stage: 4,
    zone: 'cosmos',
    title: 'Ocean Friends',
    titleZh: '海底世界',
    icon: '🐳',
    themeColor: '#00ACC1',
    bgColor: '#E5F7FA',
    free: false,
    storyIntro: 'Dive under the blue sea! Meet our ocean friends!',
    playPromptTemplate: 'Swim to the {word}!',
    comicQuestion: 'Who is swimming in the ocean?',
    applySentenceTemplate: 'Look! A swimming {word}!',
    magicMachine: 'windmill',
    playMode: 'bubble',
    words: [
      { id: 'whale', word: 'whale', phrase: 'Whale! Big blue whale!', emoji: '🐳', color: '#29B6F6', sfx: 'pop' },
      { id: 'fish', word: 'fish', phrase: 'Fish! Swim swim little fish!', emoji: '🐠', color: '#FFA726', sfx: 'pop' },
      { id: 'crab', word: 'crab', phrase: 'Crab! Snap snap red crab!', emoji: '🦀', color: '#EF5350', sfx: 'crunch' },
      { id: 'turtle', word: 'turtle', phrase: 'Turtle! Slow sea turtle!', emoji: '🐢', color: '#66BB6A', sfx: 'pop' },
    ],
    chant: [
      'Big blue whale goes splash splash splash!',
      'Little fish swims in a flash!',
      'Red crab snaps, turtle glides!',
      'Ocean friends swim side by side!',
    ],
    reward: { id: 'rew-whale', name: 'Blue Whale', emoji: '🐳', word: 'whale' },
    parentTipZh: '洗澡玩水玩具时，可以把浴缸变成 "Ocean"，边玩边念 "Swim, little fish!"。',
  },
  {
    id: 'u23-space',
    unitNumber: 23,
    stage: 4,
    zone: 'cosmos',
    title: 'Space Adventure',
    titleZh: '太空探险',
    icon: '🚀',
    themeColor: '#7E57C2',
    bgColor: '#EFEAFA',
    free: false,
    storyIntro: 'Three, two, one, blast off! Welcome to outer space!',
    playPromptTemplate: 'Tap the {word} in space!',
    comicQuestion: 'What do you see in space?',
    applySentenceTemplate: 'Look! A cool {word}!',
    magicMachine: 'rocket',
    playMode: 'bubble',
    words: [
      { id: 'rocket', word: 'rocket', phrase: 'Rocket! Blast off rocket!', emoji: '🚀', color: '#FF7043', sfx: 'sparkle' },
      { id: 'planet', word: 'planet', phrase: 'Planet! Spinning planet!', emoji: '🪐', color: '#AB47BC', sfx: 'sparkle' },
      { id: 'alien', word: 'alien', phrase: 'Alien! Friendly green alien!', emoji: '👽', color: '#66BB6A', sfx: 'pop' },
      { id: 'comet', word: 'comet', phrase: 'Comet! Shooting star comet!', emoji: '☄️', color: '#FFD54F', sfx: 'sparkle' },
    ],
    chant: [
      'Three, two, one, rocket zoom!',
      'Past the stars and past the moon!',
      'Spinning planet, friendly alien hi!',
      'Comet zooms across the sky!',
    ],
    reward: { id: 'rew-rocket', name: 'Space Rocket', emoji: '🚀', word: 'rocket' },
    parentTipZh: '睡前和孩子一起倒数 "Three, two, one, blast off!" 跳上床，充满仪式感又练了英文。',
  },
  {
    id: 'u24-carnival',
    unitNumber: 24,
    stage: 4,
    zone: 'cosmos',
    title: 'Island Carnival',
    titleZh: '环岛嘉年华',
    icon: '🎪',
    themeColor: '#FF8A65',
    bgColor: '#FFF2EA',
    free: false,
    storyIntro: 'You made it! Let us celebrate at Pipi’s Island Carnival!',
    playPromptTemplate: 'Tap the {word} to celebrate!',
    comicQuestion: 'Are you ready to celebrate?',
    applySentenceTemplate: 'Hooray! I love the {word}!',
    magicMachine: 'rocket',
    playMode: 'bubble',
    words: [
      { id: 'music', word: 'music', phrase: 'Music! Dance to the music!', emoji: '🎵', color: '#4FC3F7', sfx: 'sparkle' },
      { id: 'trophy', word: 'trophy', phrase: 'Trophy! You are a star!', emoji: '🏆', color: '#FFD54F', sfx: 'sparkle' },
      { id: 'fireworks', word: 'fireworks', phrase: 'Fireworks! Boom boom sparkles!', emoji: '🎆', color: '#F06292', sfx: 'sparkle' },
      { id: 'friend', word: 'friend', phrase: 'Friend! Best friend Pipi!', emoji: '🦊', color: '#FF8A65', sfx: 'sparkle' },
    ],
    chant: [
      'Play the music, dance and sing!',
      'Pipi Island, joy we bring!',
      'Fireworks shining in the night!',
      'Best friends forever, shining bright!',
    ],
    reward: { id: 'rew-trophy', name: 'Island Trophy', emoji: '🏆', word: 'trophy' },
    parentTipZh: '恭喜完成中班年度 24 个主题！可以在家长端打开【磨耳朵电台】，持续循环播放儿歌巩固语感。',
  },
];

// Units where Quiet vs. Loud Volume Play makes 100% genuine semantic sense
export const VOLUME_ELIGIBLE_UNIT_IDS = new Set<string>([
  'u1-hello',    // whisper moon -> shout sun
  'u4-farm',     // quiet sheep -> loud cow
  'u11-weather', // gentle wind -> big rain/storm
  'u13-zoo',     // quiet panda -> roaring lion
  'u16-feelings',// quiet sleepy -> loud happy
  'u21-park',    // quiet dog -> loud drum
  'u22-ocean',   // quiet turtle -> splashy whale
  'u23-space',   // quiet planet -> blast off rocket
]);

export function unitHasVolumeGame(unitId: string): boolean {
  return VOLUME_ELIGIBLE_UNIT_IDS.has(unitId);
}

// Stage-Differentiated Core Main-Line Learning Path (True Progression L1 -> L4!)
// - L1 (Sound & Rhythm): Immerse + Play + Syllable Rhythm (Zero mic pressure in main line!)
// - L2 (Daily Actions):  Immerse + TPR Play (+Transfer) + Voluntary Speak & Rhythm
// - L3 (Sentences & Rhymes): Immerse + Play (+Transfer) + Rhyme Awareness Match + Dialogue Comic
// - L4 (Role Play & Output): Immerse + Play (+Transfer) + Rhyme Match + 2-Turn Social Role-Play Theater
export function getUnitLevels(unit: Pick<CurriculumUnit, 'id' | 'stage'>): LevelType[] {
  switch (unit.stage) {
    case 1:
      return ['immerse', 'play', 'rhythm'];
    case 2:
      return ['immerse', 'play', 'speak'];
    case 3:
      return ['immerse', 'play', 'rhyme', 'apply'];
    case 4:
    default:
      return ['immerse', 'play', 'rhyme', 'apply'];
  }
}

// Voluntary Optional Bonus Challenges (Never gate unit completion for shy/pre-speaking children!)
export function getOptionalLevels(unit: Pick<CurriculumUnit, 'id' | 'stage'>): LevelType[] {
  const bonuses: LevelType[] = [];
  if (unit.stage === 1) {
    bonuses.push('speak', 'apply');
  } else if (unit.stage === 2) {
    bonuses.push('apply');
  } else {
    bonuses.push('speak');
  }
  if (unitHasVolumeGame(unit.id)) {
    bonuses.push('volume');
  }
  return bonuses;
}

export function getTotalCurriculumLevels(): number {
  return CURRICULUM_UNITS.reduce((sum, u) => sum + getUnitLevels(u).length, 0);
}

// Helper: gets the natural, grammatically verified reply sentence for any vocab item
export function getApplySentence(unit: CurriculumUnit, item: VocabItem): string {
  return item.applySentence || unit.applySentenceTemplate.replace('{word}', item.word);
}

// Helper: gets the exact Panel 2 reply for the 2-panel comic (never mismatches social greeting!)
export function getComicReplySentence(unit: CurriculumUnit, item: VocabItem): string {
  return unit.comicReplyFixed || getApplySentence(unit, item);
}

// Helper: real English syllable chunks for rhythm clapping (explicit or curated dictionary)
const SYLLABLE_DICT: Record<string, string[]> = {
  hello: ['Hel', 'lo'], sun: ['Sun'], star: ['Star'], moon: ['Moon'],
  red: ['Red'], blue: ['Blue'], yellow: ['Yel', 'low'], green: ['Green'],
  apple: ['Ap', 'ple'], banana: ['Ba', 'na', 'na'], orange: ['Or', 'ange'], strawberry: ['Straw', 'ber', 'ry'],
  cow: ['Cow'], duck: ['Duck'], pig: ['Pig'], sheep: ['Sheep'],
  eyes: ['Eyes'], nose: ['Nose'], mouth: ['Mouth'], ears: ['Ears'],
  one: ['One'], two: ['Two'], three: ['Three'], four: ['Four'],
  milk: ['Milk'], bread: ['Bread'], egg: ['Egg'], cookie: ['Coo', 'kie'],
  hat: ['Hat'], shoes: ['Shoes'], coat: ['Coat'], socks: ['Socks'],
  mommy: ['Mom', 'my'], daddy: ['Dad', 'dy'], baby: ['Ba', 'by'], grandma: ['Grand', 'ma'],
  ball: ['Ball'], car: ['Car'], bear: ['Bear'], kite: ['Kite'],
  sunny: ['Sun', 'ny'], rainy: ['Rain', 'y'], windy: ['Win', 'dy'], snowy: ['Snow', 'y'],
  soap: ['Soap'], water: ['Wa', 'ter'], brush: ['Brush'], towel: ['Tow', 'el'],
  lion: ['Li', 'on'], elephant: ['El', 'e', 'phant'], monkey: ['Mon', 'key'], panda: ['Pan', 'da'],
  bus: ['Bus'], train: ['Train'], plane: ['Plane'], boat: ['Boat'],
  bed: ['Bed'], book: ['Book'], lamp: ['Lamp'], chair: ['Chair'],
  happy: ['Hap', 'py'], sleepy: ['Slee', 'py'], surprised: ['Sur', 'prised'], silly: ['Sil', 'ly'],
  cake: ['Cake'], gift: ['Gift'], candle: ['Can', 'dle'], crown: ['Crown'],
  flower: ['Flow', 'er'], tree: ['Tree'], leaf: ['Leaf'], butterfly: ['But', 'ter', 'fly'],
  cheese: ['Cheese'], juice: ['Juice'], pizza: ['Piz', 'za'], 'ice cream': ['Ice', 'cream'],
  bandage: ['Ban', 'dage'], medicine: ['Me', 'di', 'cine'], heart: ['Heart'], doctor: ['Doc', 'tor'],
  slide: ['Slide'], bike: ['Bike'], drum: ['Drum'], dog: ['Dog'],
  whale: ['Whale'], fish: ['Fish'], crab: ['Crab'], turtle: ['Tur', 'tle'],
  rocket: ['Rock', 'et'], planet: ['Plan', 'et'], alien: ['A', 'li', 'en'], comet: ['Com', 'et'],
  music: ['Mu', 'sic'], trophy: ['Tro', 'phy'], fireworks: ['Fire', 'works'], friend: ['Friend'],
};

export function getWordSyllables(item: VocabItem): string[] {
  if (item.syllables && item.syllables.length > 0) return item.syllables;
  return SYLLABLE_DICT[item.word.toLowerCase()] || [item.word];
}

export interface ReviewLearningEventLike {
  ts: number;
  word: string;
  kind: string;
}

// Semantically validated + adaptive spaced-repetition review round builder!
// NEVER injects an incompatible word into the current unit's sentence template.
// Instead:
// - On Fruits (U3) & Clothes (U8): reinforces prior Colors via natural combos ("red apple", "blue hat")
// - On Market (U19): reinforces prior Fruits ("Put the banana in the cart!")
// - On all other units > 1: reuses a complete, self-contained prior unit's own verified prompt + distractors,
//   adaptively prioritizing (1) weak words last answered with hint, (2) aging words not reviewed in >=3 days,
//   (3) low-exposure practiced words, with deterministic fallback for first-time learners.
export function getUnitReviewRound(
  unit: CurriculumUnit,
  wordMastery?: Record<string, number>,
  learningEvents?: ReviewLearningEventLike[],
  nowMs: number = Date.now()
): ReviewRound | null {
  if (unit.unitNumber <= 1) return null;

  // Semantic cross-unit color + fruit combo for Unit 3
  if (unit.id === 'u3-fruits') {
    const target = unit.words[0]; // apple
    return {
      target,
      prompt: 'I am hungry! Give me the red apple, please!',
      praise: 'Mmmm! Yummy apple! Thank you!',
      distractors: unit.words.filter((w) => w.id !== target.id),
      isColorCombo: true,
    };
  }

  // Semantic cross-unit color + clothes combo for Unit 8
  if (unit.id === 'u8-clothes') {
    const target = unit.words[0]; // hat (🧢 blue hat)
    return {
      target,
      prompt: 'Put on the blue hat!',
      praise: 'Yay! You put on the hat!',
      distractors: unit.words.filter((w) => w.id !== target.id),
      isColorCombo: true,
    };
  }

  // Semantic cross-unit fruit-in-cart review for Unit 19 Market
  if (unit.id === 'u19-market') {
    const fruitUnit = CURRICULUM_UNITS.find((u) => u.id === 'u3-fruits');
    if (fruitUnit) {
      const target = fruitUnit.words[1]; // banana
      return {
        target,
        prompt: 'Put the banana in the cart!',
        praise: 'Great! You put the banana in!',
        distractors: unit.words.slice(0, 3),
      };
    }
  }

  const earlierUnits = CURRICULUM_UNITS.filter((u) => u.unitNumber < unit.unitNumber);
  if (earlierUnits.length === 0) return null;

  // Adaptive Spaced-Repetition Scorer using real learningEvents when present
  if (learningEvents && learningEvents.length > 0) {
    const wordStats = new Map<
      string,
      { lastTs: number; hintCount: number; lastIdKind: string | null; totalEvents: number }
    >();

    for (const ev of learningEvents) {
      const key = ev.word.toLowerCase();
      const prev = wordStats.get(key) || {
        lastTs: 0,
        hintCount: 0,
        lastIdKind: null,
        totalEvents: 0,
      };
      prev.totalEvents += 1;
      if (ev.kind === 'identified_with_hint') prev.hintCount += 1;
      if (ev.ts >= prev.lastTs) {
        prev.lastTs = ev.ts;
        if (ev.kind === 'identified_with_hint' || ev.kind === 'identified_independent') {
          prev.lastIdKind = ev.kind;
        }
      }
      wordStats.set(key, prev);
    }

    const DAY_MS = 86_400_000;
    let bestScore = -1;
    let bestUnit: CurriculumUnit | null = null;
    let bestWord: VocabItem | null = null;

    for (const eu of earlierUnits) {
      for (const w of eu.words) {
        const st = wordStats.get(w.word.toLowerCase());
        if (!st) continue;

        let score = 0;
        // 1. Weak word: most recent identification needed a hint
        if (st.lastIdKind === 'identified_with_hint') score += 120;
        score += Math.min(60, st.hintCount * 20);

        // 2. Forgetting curve: words unseen for >= 3 days rise in priority
        const daysSince = Math.max(0, (nowMs - st.lastTs) / DAY_MS);
        if (daysSince >= 3) {
          score += 50 + Math.min(60, Math.floor(daysSince) * 8);
        } else if (daysSince >= 1) {
          score += 15;
        }

        // 3. Low total exposure gently nudges newer practiced words
        const mastery = wordMastery?.[w.word] ?? st.totalEvents;
        if (mastery <= 2) score += 12;

        if (score > bestScore) {
          bestScore = score;
          bestUnit = eu;
          bestWord = w;
        }
      }
    }

    if (bestUnit && bestWord && bestScore > 0) {
      return {
        target: bestWord,
        prompt: bestUnit.playPromptTemplate.replace('{word}', bestWord.word),
        praise: `Yay! ${bestWord.word}! Good job!`,
        distractors: bestUnit.words.filter((w) => w.id !== bestWord.id).slice(0, 3),
      };
    }
  }

  // Deterministic verified fallback for brand-new learners without prior event history
  let sourceUnit = earlierUnits[earlierUnits.length - 1];
  if (wordMastery && Object.keys(wordMastery).length > 0) {
    const practicedUnits = earlierUnits.filter((u) =>
      u.words.some((w) => (wordMastery[w.word] || 0) > 0)
    );
    if (practicedUnits.length > 0) {
      sourceUnit = practicedUnits[(unit.unitNumber - 2) % practicedUnits.length];
    }
  } else {
    sourceUnit = earlierUnits[(unit.unitNumber - 2) % earlierUnits.length];
  }

  const target = sourceUnit.words[unit.unitNumber % sourceUnit.words.length];
  const prompt = sourceUnit.playPromptTemplate.replace('{word}', target.word);
  const praise = `Yay! ${target.word}! Good job!`;
  const distractors = sourceUnit.words.filter((w) => w.id !== target.id).slice(0, 3);

  return {
    target,
    prompt,
    praise,
    distractors,
  };
}
