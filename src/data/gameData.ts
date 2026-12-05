export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary' | 'hidden';

export type InteractiveKind =
  | 'mu-tree'
  | 'shui-wheel'
  | 'lin-grove'
  | 'cao-sprout'
  | 'hua-bloom'
  | 'shan-peaks'
  | 'shi-rock'
  | 'huo-campfire'
  | 'ri-sunrise'
  | 'yue-moon'
  | 'yu-fish'
  | 'chong-bug'
  | 'niao-bird'
  | 'da-grow'
  | 'xiao-hatch';

export interface CharacterDef {
  id: string;
  char: string;
  pinyin: string;
  regionId: RegionId;
  isPictograph: boolean;
  word: string;
  sentence: string;
  strokes: string[];
  interactiveKind: InteractiveKind;
  playHint: string;
  playCompleteText: string;
  lookVoiceText: string;
  findStorySuccess: string;
  /** Icon/theme hint for story reward animation in Find step */
  storyAction: 'bridge-plank' | 'water-drop' | 'tree-plant' | 'grass-tuft' | 'flower-bloom' | 'rock-step' | 'torch-light' | 'star-gem';
  distractors: string[]; // 4 other characters from the same region
}

export type RegionId = 'forest' | 'volcano' | 'bay';

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  /** Normalized map coordinates (0..1, top-left origin matching island-map image) */
  mapAnchor: { u: number; v: number };
  /** Where the permanent completed landmark sits on the island */
  landmarkAnchor: { u: number; v: number };
  landmarkBuiltLabel: string;
  bgAsset: string;
  accentColor: string;
  badgeColor: string;
  introVoiceId: string;
  introVoiceText: string;
  chars: string[];
}

export interface DinoCardDef {
  id: string;
  name: string;
  rarity: RarityTier;
  rarityLabel: string;
  weight: number;
  asset: string;
  fact: string;
  voiceId: string;
  voiceText: string;
  accentColor: string;
}

export interface RoamingDinoDef {
  id: string;
  name: string;
  asset: string;
  mode: 'walk' | 'fly' | 'swim';
  /** Normalized island UV waypoints (0..1) */
  waypoints: Array<{ u: number; v: number }>;
  speed: number;
  scale: number;
  /** Initial facing: all sprites face right by default */
  yBobAmp: number;
  yBobFreq: number;
}

export const RARITY_CONFIG: Record<
  RarityTier,
  { label: string; color: string; glow: string; bgGradient: string; weight: number }
> = {
  common: {
    label: '普通',
    color: '#4f9a65',
    glow: 'rgba(79, 154, 101, 0.45)',
    bgGradient: 'linear-gradient(155deg, #f3fbf2 0%, #d8f2d5 100%)',
    weight: 40,
  },
  rare: {
    label: '稀有',
    color: '#3a86c8',
    glow: 'rgba(58, 134, 200, 0.5)',
    bgGradient: 'linear-gradient(155deg, #eef7ff 0%, #cce5ff 100%)',
    weight: 28,
  },
  epic: {
    label: '史诗',
    color: '#8f52c4',
    glow: 'rgba(143, 82, 196, 0.55)',
    bgGradient: 'linear-gradient(155deg, #f7f0ff 0%, #e1ccff 100%)',
    weight: 18,
  },
  legendary: {
    label: '传说',
    color: '#e07a22',
    glow: 'rgba(224, 122, 34, 0.6)',
    bgGradient: 'linear-gradient(155deg, #fff8e7 0%, #ffe0a3 100%)',
    weight: 10,
  },
  hidden: {
    label: '隐藏',
    color: '#d49a1a',
    glow: 'rgba(255, 208, 70, 0.78)',
    bgGradient: 'linear-gradient(155deg, #fffdf0 0%, #ffea94 50%, #cdefff 100%)',
    weight: 4,
  },
};

export const REGIONS: RegionDef[] = [
  {
    id: 'forest',
    name: '青翠木桥谷',
    subtitle: '森林与溪流',
    mapAnchor: { u: 0.30, v: 0.56 },
    landmarkAnchor: { u: 0.32, v: 0.63 },
    landmarkBuiltLabel: '修好的木桥',
    bgAsset: './assets/scenes/zone-forest.webp',
    accentColor: '#48a868',
    badgeColor: '#2f7f4c',
    introVoiceId: 'region_forest_intro',
    introVoiceText: '欢迎来到青翠木桥谷！点一块木字牌，一起帮小恐龙修木桥吧！',
    chars: ['木', '水', '林', '草', '花'],
  },
  {
    id: 'volcano',
    name: '赤岩火山崖',
    subtitle: '山崖与火山',
    mapAnchor: { u: 0.63, v: 0.37 },
    landmarkAnchor: { u: 0.60, v: 0.43 },
    landmarkBuiltLabel: '点亮的火山石灯',
    bgAsset: './assets/scenes/zone-volcano.webp',
    accentColor: '#dc6b42',
    badgeColor: '#b04825',
    introVoiceId: 'region_volcano_intro',
    introVoiceText: '欢迎来到赤岩火山崖！这里有高山、石头和暖暖的篝火，选一个字开始探索吧！',
    chars: ['山', '石', '火', '日', '月'],
  },
  {
    id: 'bay',
    name: '月牙恐龙湾',
    subtitle: '海湾与沙滩',
    mapAnchor: { u: 0.66, v: 0.71 },
    landmarkAnchor: { u: 0.55, v: 0.76 },
    landmarkBuiltLabel: '海湾小灯塔',
    bgAsset: './assets/scenes/zone-bay.webp',
    accentColor: '#2a98b8',
    badgeColor: '#1b6f8a',
    introVoiceId: 'region_bay_intro',
    introVoiceText: '欢迎来到月牙恐龙湾！听，海浪在唱歌，点一块字牌去认识海边的新朋友吧！',
    chars: ['鱼', '虫', '鸟', '大', '小'],
  },
];

export const CHARACTERS: Record<string, CharacterDef> = {
  木: {
    id: 'mu',
    char: '木',
    pinyin: 'mù',
    regionId: 'forest',
    isPictograph: true,
    word: '木头、木桥',
    sentence: '大树有树枝和树根，木头可以修木桥。',
    strokes: ['横', '竖', '撇', '捺'],
    interactiveKind: 'mu-tree',
    playHint: '点一点树叶和树根，看看大树里藏着什么字！',
    playCompleteText: '哇！树干、树枝和树根，合起来就是木字！',
    lookVoiceText: '木，木头的木。木桥。大树有树枝和树根，木头可以修木桥。',
    findStorySuccess: '太棒了！木板装上去了，小三角龙高兴地走过了木桥！',
    storyAction: 'bridge-plank',
    distractors: ['水', '林', '草', '花'],
  },
  水: {
    id: 'shui',
    char: '水',
    pinyin: 'shuǐ',
    regionId: 'forest',
    isPictograph: true,
    word: '溪水、喝水',
    sentence: '清清的溪水流进石塘，小恐龙来喝水啦。',
    strokes: ['竖钩', '横撇', '撇', '捺'],
    interactiveKind: 'shui-wheel',
    playHint: '点一点木闸门，放开清清的溪水吧！',
    playCompleteText: '哗啦啦！溪水转动水车，小恐龙喝到水啦，这就是水字！',
    lookVoiceText: '水，溪水的水。喝水。清清的溪水流进石塘，小恐龙来喝水啦。',
    findStorySuccess: '答对啦！清清的水流进池塘，小恐龙开心极了！',
    storyAction: 'water-drop',
    distractors: ['木', '林', '草', '花'],
  },
  林: {
    id: 'lin',
    char: '林',
    pinyin: 'lín',
    regionId: 'forest',
    isPictograph: true,
    word: '树林、森林',
    sentence: '两棵大树手拉手，变成一片小树林。',
    strokes: ['横', '竖', '撇', '点', '横', '竖', '撇', '捺'],
    interactiveKind: 'lin-grove',
    playHint: '点一点泥土，种下两棵并排的小树吧！',
    playCompleteText: '两个木字排排站，变成了一片树林，这就是林字！',
    lookVoiceText: '林，树林的林。森林。两棵大树手拉手，变成一片小树林。',
    findStorySuccess: '真厉害！小树林长得更茂盛啦！',
    storyAction: 'tree-plant',
    distractors: ['木', '水', '草', '花'],
  },
  草: {
    id: 'cao',
    char: '草',
    pinyin: 'cǎo',
    regionId: 'forest',
    isPictograph: false,
    word: '小草、草地',
    sentence: '春风轻轻吹，绿油油的小草钻出土来。',
    strokes: ['横', '竖', '竖', '竖', '横折', '横', '横', '横', '竖'],
    interactiveKind: 'cao-sprout',
    playHint: '点一点水壶给小土堆浇水，看看会长出什么！',
    playCompleteText: '哇！嫩绿的小草冒出来啦，梁龙最爱吃嫩草！',
    lookVoiceText: '草，小草的草。草地。春风轻轻吹，绿油油的小草钻出土来。',
    findStorySuccess: '找对啦！梁龙低头吃到了甜甜的青草！',
    storyAction: 'grass-tuft',
    distractors: ['木', '水', '林', '花'],
  },
  花: {
    id: 'hua',
    char: '花',
    pinyin: 'huā',
    regionId: 'forest',
    isPictograph: false,
    word: '花朵、开花',
    sentence: '小花苞慢慢张开，变成一朵香香的花。',
    strokes: ['横', '竖', '竖', '撇', '竖', '撇', '竖弯钩'],
    interactiveKind: 'hua-bloom',
    playHint: '轻轻点一点花苞，帮它绽放吧！',
    playCompleteText: '好美呀！花朵盛开了，蝴蝶都飞来玩啦！',
    lookVoiceText: '花，花朵的花。开花。小花苞慢慢张开，变成一朵香香的花。',
    findStorySuccess: '答对啦！五颜六色的花朵开满山谷！',
    storyAction: 'flower-bloom',
    distractors: ['木', '水', '林', '草'],
  },
  山: {
    id: 'shan',
    char: '山',
    pinyin: 'shān',
    regionId: 'volcano',
    isPictograph: true,
    word: '高山、山峰',
    sentence: '三座山峰连在一起，高高耸立在蓝天下。',
    strokes: ['竖', '竖折', '竖'],
    interactiveKind: 'shan-peaks',
    playHint: '拨开飘浮的白云，看看云后面藏着什么！',
    playCompleteText: '中间高，两边低，三座山峰连在一起就是山字！',
    lookVoiceText: '山，高山的山。山峰。三座山峰连在一起，高高耸立在蓝天下。',
    findStorySuccess: '太棒了！翼龙展翅飞过了高高的山峰！',
    storyAction: 'rock-step',
    distractors: ['石', '火', '日', '月'],
  },
  石: {
    id: 'shi',
    char: '石',
    pinyin: 'shí',
    regionId: 'volcano',
    isPictograph: true,
    word: '石头、岩石',
    sentence: '山崖下面有圆圆的大石头，可以铺石阶。',
    strokes: ['横', '撇', '竖', '横折', '横'],
    interactiveKind: 'shi-rock',
    playHint: '点一点山崖下的岩石，敲开看看里面有什么！',
    playCompleteText: '山崖下面压着圆圆的石头，这就是石字！',
    lookVoiceText: '石，石头的石。岩石。山崖下面有圆圆的大石头，可以铺石阶。',
    findStorySuccess: '真棒！结实的石头铺成了漂亮的石阶！',
    storyAction: 'rock-step',
    distractors: ['山', '火', '日', '月'],
  },
  火: {
    id: 'huo',
    char: '火',
    pinyin: 'huǒ',
    regionId: 'volcano',
    isPictograph: true,
    word: '火山、篝火',
    sentence: '红红的火苗往上跳，像一朵温暖的小花。',
    strokes: ['点', '撇', '撇', '捺'],
    interactiveKind: 'huo-campfire',
    playHint: '点一点木柴堆，点燃暖呼呼的篝火吧！',
    playCompleteText: '噼里啪啦！跳动的火苗和火星，就像一个火字！',
    lookVoiceText: '火，火山的火。篝火。红红的火苗往上跳，像一朵温暖的小花。',
    findStorySuccess: '好暖和呀！山谷里的石灯被火光照亮了！',
    storyAction: 'torch-light',
    distractors: ['山', '石', '日', '月'],
  },
  日: {
    id: 'ri',
    char: '日',
    pinyin: 'rì',
    regionId: 'volcano',
    isPictograph: true,
    word: '太阳、日出',
    sentence: '圆圆的太阳升起来，照得大地暖洋洋。',
    strokes: ['竖', '横折', '横', '横'],
    interactiveKind: 'ri-sunrise',
    playHint: '点一点清晨的云雾，叫醒太阳公公吧！',
    playCompleteText: '圆圆的太阳中间有一道光，古代人就写成日字！',
    lookVoiceText: '日，太阳的日。日出。圆圆的太阳升起来，照得大地暖洋洋。',
    findStorySuccess: '太阳出来啦！红岩山谷闪闪发光！',
    storyAction: 'torch-light',
    distractors: ['山', '石', '火', '月'],
  },
  月: {
    id: 'yue',
    char: '月',
    pinyin: 'yuè',
    regionId: 'volcano',
    isPictograph: true,
    word: '月亮、弯月',
    sentence: '弯弯的月亮像小船，挂在闪闪的夜空中。',
    strokes: ['撇', '横折钩', '横', '横'],
    interactiveKind: 'yue-moon',
    playHint: '点一点夜空里的星星云，请出弯弯的月亮吧！',
    playCompleteText: '弯弯的月牙挂在天空，这就是月字！',
    lookVoiceText: '月，月亮的月。弯月。弯弯的月亮像小船，挂在闪闪的夜空中。',
    findStorySuccess: '答对啦！萤火虫伴着月光跳起舞来！',
    storyAction: 'star-gem',
    distractors: ['山', '石', '火', '日'],
  },
  鱼: {
    id: 'yu',
    char: '鱼',
    pinyin: 'yú',
    regionId: 'bay',
    isPictograph: true,
    word: '小鱼、鱼儿',
    sentence: '小鱼摇着尾巴，在清澈的海湾里游来游去。',
    strokes: ['撇', '横撇', '竖', '横折', '横', '竖', '横', '横'],
    interactiveKind: 'yu-fish',
    playHint: '拨开摇曳的海草，找一找藏在海湾里的朋友！',
    playCompleteText: '尖尖的鱼头、田字鱼身和尾巴，这就是鱼字！',
    lookVoiceText: '鱼，小鱼的鱼。鱼儿。小鱼摇着尾巴，在清澈的海湾里游来游去。',
    findStorySuccess: '太棒了！小鱼跃出水面，沧龙也来打招呼啦！',
    storyAction: 'water-drop',
    distractors: ['虫', '鸟', '大', '小'],
  },
  虫: {
    id: 'chong',
    char: '虫',
    pinyin: 'chóng',
    regionId: 'bay',
    isPictograph: true,
    word: '小虫、甲虫',
    sentence: '可爱的小甲虫爬过沙滩，去找甜果子。',
    strokes: ['竖', '横折', '横', '竖', '提', '点'],
    interactiveKind: 'chong-bug',
    playHint: '点一点沙滩上的大树叶，看看下面藏着谁！',
    playCompleteText: '圆圆的小脑袋和扭动的身子，这就是虫字！',
    lookVoiceText: '虫，小虫的虫。甲虫。可爱的小甲虫爬过沙滩，去找甜果子。',
    findStorySuccess: '找对啦！小甲虫开心地爬上了椰子树！',
    storyAction: 'star-gem',
    distractors: ['鱼', '鸟', '大', '小'],
  },
  鸟: {
    id: 'niao',
    char: '鸟',
    pinyin: 'niǎo',
    regionId: 'bay',
    isPictograph: true,
    word: '小鸟、飞鸟',
    sentence: '小鸟拍拍小翅膀，飞到海湾上空唱起歌。',
    strokes: ['撇', '横折钩', '点', '竖折折钩', '横'],
    interactiveKind: 'niao-bird',
    playHint: '轻轻点一点树梢的鸟窝，叫醒小鸟吧！',
    playCompleteText: '尖尖的鸟嘴、亮亮的眼睛和羽毛，这就是鸟字！',
    lookVoiceText: '鸟，小鸟的鸟。飞鸟。小鸟拍拍小翅膀，飞到海湾上空唱起歌。',
    findStorySuccess: '真厉害！小鸟扑棱棱飞过月牙海湾！',
    storyAction: 'star-gem',
    distractors: ['鱼', '虫', '大', '小'],
  },
  大: {
    id: 'da',
    char: '大',
    pinyin: 'dà',
    regionId: 'bay',
    isPictograph: true,
    word: '大象、高大',
    sentence: '张开双臂迈开腿，大恐龙又高又大。',
    strokes: ['横', '撇', '捺'],
    interactiveKind: 'da-grow',
    playHint: '点一点甜甜的果子喂给小恐龙，看它变化吧！',
    playCompleteText: '张开手臂和双腿，站得高高大大，这就是大字！',
    lookVoiceText: '大，高大的大。大大。张开双臂迈开腿，大恐龙又高又大。',
    findStorySuccess: '答对啦！大恐龙变得威风凛凛！',
    storyAction: 'star-gem',
    distractors: ['鱼', '虫', '鸟', '小'],
  },
  小: {
    id: 'xiao',
    char: '小',
    pinyin: 'xiǎo',
    regionId: 'bay',
    isPictograph: false,
    word: '小小、小恐龙',
    sentence: '蛋壳轻轻裂开，钻出一只小小的新恐龙。',
    strokes: ['竖钩', '撇', '点'],
    interactiveKind: 'xiao-hatch',
    playHint: '轻轻敲一敲恐龙蛋，看看谁要出来啦！',
    playCompleteText: '哇！一只小小、软萌的小恐龙破壳啦，这就是小字！',
    lookVoiceText: '小，小小的小。小恐龙。蛋壳轻轻裂开，钻出一只小小的新恐龙。',
    findStorySuccess: '太棒了！小恐龙跟着大恐龙一起在海边玩耍！',
    storyAction: 'star-gem',
    distractors: ['鱼', '虫', '鸟', '大'],
  },
};

export const DINO_CARDS: DinoCardDef[] = [
  {
    id: 'triceratops',
    name: '三角龙',
    rarity: 'common',
    rarityLabel: '普通',
    weight: 40,
    asset: './assets/dinos/dino-triceratops.webp',
    fact: '头上有三只保护自己的小角，最爱吃青翠的嫩叶。',
    voiceId: 'dino_triceratops',
    voiceText: '哇！你抽到了普通恐龙，三角龙！它头上有三只小角，最爱吃青翠的嫩叶。',
    accentColor: '#4f9a65',
  },
  {
    id: 'parasaurolophus',
    name: '副栉龙',
    rarity: 'common',
    rarityLabel: '普通',
    weight: 40,
    asset: './assets/dinos/dino-parasaurolophus.webp',
    fact: '头顶的弯弯冠饰像小号，能吹出响亮悦耳的歌声。',
    voiceId: 'dino_parasaurolophus',
    voiceText: '太棒了！你抽到了普通恐龙，副栉龙！它头顶的冠饰像小号，会唱歌哦。',
    accentColor: '#3a9b8e',
  },
  {
    id: 'stegosaurus',
    name: '剑龙',
    rarity: 'rare',
    rarityLabel: '稀有',
    weight: 28,
    asset: './assets/dinos/dino-stegosaurus.webp',
    fact: '背上排着漂亮的大骨板，晒太阳的时候暖洋洋的。',
    voiceId: 'dino_stegosaurus',
    voiceText: '好厉害！你抽到了稀有恐龙，剑龙！它背上有漂亮的骨板，最喜欢晒太阳。',
    accentColor: '#3a86c8',
  },
  {
    id: 'pterosaur',
    name: '风神翼龙',
    rarity: 'epic',
    rarityLabel: '史诗',
    weight: 18,
    asset: './assets/dinos/dino-pterosaur.webp',
    fact: '展开宽宽的翅膀，在高山和火山云海间自由翱翔。',
    voiceId: 'dino_pterosaur',
    voiceText: '哇哦！你抽到了史诗恐龙，风神翼龙！它能展开宽宽的翅膀在蓝天翱翔。',
    accentColor: '#8f52c4',
  },
  {
    id: 'trex',
    name: '霸王龙',
    rarity: 'legendary',
    rarityLabel: '传说',
    weight: 10,
    asset: './assets/dinos/dino-trex.webp',
    fact: '恐龙岛上最威风的大明星，走起路来大步流星！',
    voiceId: 'dino_trex',
    voiceText: '太了不起了！你抽到了传说恐龙，霸王龙！它是恐龙岛上最威风的大明星！',
    accentColor: '#e07a22',
  },
  {
    id: 'mosasaurus',
    name: '黄金沧龙',
    rarity: 'hidden',
    rarityLabel: '隐藏',
    weight: 4,
    asset: './assets/dinos/dino-mosasaurus.webp',
    fact: '月牙海湾的神秘守护者，跃出水面时浑身闪耀金光！',
    voiceId: 'dino_mosasaurus',
    voiceText: '不可思议！你抽到了隐藏款，黄金沧龙！它是月牙海湾闪闪发光的神秘守护者！',
    accentColor: '#d49a1a',
  },
];

/** 8 dinosaurs actively roaming/flying/swimming on the 2.5D island diorama */
export const ROAMING_DINOS: RoamingDinoDef[] = [
  {
    id: 'roam-diplodocus',
    name: '梁龙',
    asset: './assets/dinos/dino-diplodocus.webp',
    mode: 'walk',
    waypoints: [
      { u: 0.20, v: 0.56 },
      { u: 0.25, v: 0.48 },
      { u: 0.17, v: 0.62 },
    ],
    speed: 0.016,
    scale: 1.05,
    yBobAmp: 0.045,
    yBobFreq: 5.0,
  },
  {
    id: 'roam-triceratops',
    name: '三角龙',
    asset: './assets/dinos/dino-triceratops.webp',
    mode: 'walk',
    waypoints: [
      { u: 0.37, v: 0.54 },
      { u: 0.44, v: 0.62 },
      { u: 0.39, v: 0.72 },
    ],
    speed: 0.020,
    scale: 0.88,
    yBobAmp: 0.055,
    yBobFreq: 6.2,
  },
  {
    id: 'roam-stegosaurus',
    name: '剑龙',
    asset: './assets/dinos/dino-stegosaurus.webp',
    mode: 'walk',
    waypoints: [
      { u: 0.45, v: 0.49 },
      { u: 0.51, v: 0.55 },
      { u: 0.43, v: 0.58 },
    ],
    speed: 0.017,
    scale: 0.85,
    yBobAmp: 0.045,
    yBobFreq: 5.4,
  },
  {
    id: 'roam-parasaurolophus',
    name: '副栉龙',
    asset: './assets/dinos/dino-parasaurolophus.webp',
    mode: 'walk',
    waypoints: [
      { u: 0.26, v: 0.78 },
      { u: 0.36, v: 0.81 },
      { u: 0.42, v: 0.75 },
    ],
    speed: 0.022,
    scale: 0.82,
    yBobAmp: 0.06,
    yBobFreq: 6.5,
  },
  {
    id: 'roam-trex',
    name: '霸王龙',
    asset: './assets/dinos/dino-trex.webp',
    mode: 'walk',
    waypoints: [
      { u: 0.54, v: 0.28 },
      { u: 0.62, v: 0.32 },
      { u: 0.56, v: 0.40 },
    ],
    speed: 0.023,
    scale: 0.96,
    yBobAmp: 0.065,
    yBobFreq: 6.0,
  },
  {
    id: 'roam-ankylosaurus',
    name: '甲龙',
    asset: './assets/dinos/dino-ankylosaurus.webp',
    mode: 'walk',
    waypoints: [
      { u: 0.72, v: 0.45 },
      { u: 0.80, v: 0.56 },
      { u: 0.76, v: 0.49 },
    ],
    speed: 0.014,
    scale: 0.78,
    yBobAmp: 0.038,
    yBobFreq: 5.2,
  },
  {
    id: 'roam-pterosaur',
    name: '风神翼龙',
    asset: './assets/dinos/dino-pterosaur.webp',
    mode: 'fly',
    waypoints: [
      { u: 0.44, v: 0.16 },
      { u: 0.76, v: 0.20 },
      { u: 0.60, v: 0.27 },
      { u: 0.30, v: 0.21 },
    ],
    speed: 0.048,
    scale: 0.86,
    yBobAmp: 0.12,
    yBobFreq: 3.4,
  },
  {
    id: 'roam-mosasaurus',
    name: '黄金沧龙',
    asset: './assets/dinos/dino-mosasaurus.webp',
    mode: 'swim',
    waypoints: [
      { u: 0.66, v: 0.68 },
      { u: 0.71, v: 0.69 },
    ],
    speed: 0.01,
    scale: 0.92,
    yBobAmp: 0.0,
    yBobFreq: 1.0,
  },
];

export const STROKE_VOICE_NAMES = [
  '横',
  '竖',
  '撇',
  '捺',
  '点',
  '提',
  '竖钩',
  '横撇',
  '横折',
  '横折钩',
  '竖折',
  '竖弯钩',
  '竖折折钩',
] as const;

export const SYSTEM_VOICES: Record<string, string> = {
  map_welcome: '欢迎来到恐龙识字岛！点一点发亮的地图地标，开始探险吧！',
  map_locked: '先把前面的小岛探险完成，这里就会解锁啦！',
  find_prompt_prefix: '请找一找',
  find_wrong_1: '没关系呀，我们再听一次，仔细看看字形哦！',
  find_wrong_2: '差点就对啦！再看一看、再听一次吧！',
  write_intro: '伸出小手指，跟着亮亮的小圆点，按笔顺描一描吧！',
  write_wrong_stroke: '顺着亮亮的提示线慢慢画，你一定可以的！',
  write_complete: '写得太漂亮了！你学会这个字啦！',
  chest_ready: '哇！五个字都学完啦！快点一点闪闪发光的宝箱吧！',
  chest_locked: '把这里的五个字都学完，就能打开神秘宝箱啦！',
  chest_all_collected: '哇塞！太了不起了！你已经集齐了恐龙岛的全部恐龙图鉴！',
  review_intro: '欢迎来到恐龙复习挑战！听一听声音，不用提示，独立选出正确的汉字吧！',
  review_complete: '太棒了！你不用提示就全部认出来啦！奖励你打开神秘宝箱！',
};
