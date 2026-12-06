import type { RegionId } from './gameData';

export interface StoryPageDef {
  pageNum: number;
  voiceId: string;
  sceneEmoji: string;
  sceneLabel: string;
  dinoAsset: string;
  dinoName: string;
  /** Story text — characters in highlightChars will render as clickable glowing word-gems */
  text: string;
  /** Characters from the 35-char curriculum featured on this page */
  highlightChars: string[];
  /** Optional interactive find-in-sentence prompt on selected pages */
  findCharPrompt?: {
    targetChar: string;
    hint: string;
  };
  /** Focal crop position of the scene illustration for cinematic per-page framing */
  bgPosition?: string;
  /** Short regional habitat caption shown under the framed illustration */
  habitatCaption?: string;
  tint: string;
}

export interface StoryQuizDef {
  question: string;
  voiceId: string;
  options: Array<{
    label: string;
    emoji: string;
    charBadge: string;
    correct: boolean;
  }>;
  successNote: string;
}

export interface StoryBookDef {
  id: string;
  regionId: RegionId;
  title: string;
  subtitle: string;
  discoveryPlace: string;
  coverDino: string;
  coverBg: string;
  accent: string;
  featuredChars: string[];
  pages: StoryPageDef[];
  quiz: StoryQuizDef;
}

export const STORY_BOOKS: StoryBookDef[] = [
  {
    id: 'story_forest',
    regionId: 'forest',
    title: '太白华阳龙过木桥',
    subtitle: '四川自贡 · 绘本故事 1',
    discoveryPlace: '四川自贡',
    coverDino: './assets/dinos/dino-huayangosaurus.webp',
    coverBg: './assets/scenes/zone-forest.webp',
    accent: '#3b7a4a',
    featuredChars: ['木', '水', '林', '草', '花'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_forest_p1',
        sceneEmoji: '🎍',
        sceneLabel: '阳光洒进绿竹林',
        dinoAsset: './assets/dinos/dino-huayangosaurus.webp',
        dinoName: '太白华阳龙',
        text: '清晨，阳光照进翠绿竹林，太白华阳龙闻到花香，想去林子对岸看看。',
        highlightChars: ['林', '花'],
        bgPosition: '16% 42%',
        habitatCaption: '四川自贡 · 晨光竹林',
        tint: 'linear-gradient(135deg, #eef9ee, #f9f6e5)',
      },
      {
        pageNum: 2,
        voiceId: 'story_forest_p2',
        sceneEmoji: '🌊',
        sceneLabel: '弯弯的小河水',
        dinoAsset: './assets/dinos/dino-mamenchisaurus.webp',
        dinoName: '马门溪龙',
        text: '前面一条清清的河水挡住路，马门溪龙搬来圆木，一起搭起拱木桥。',
        highlightChars: ['水', '木'],
        findCharPrompt: {
          targetChar: '水',
          hint: '点一点句子里发光的「水」字，听清清的小河唱起歌！',
        },
        bgPosition: '66% 56%',
        habitatCaption: '四川自贡 · 侏罗纪溪流',
        tint: 'linear-gradient(135deg, #e7f6fc, #eef9ee)',
      },
      {
        pageNum: 3,
        voiceId: 'story_forest_p3',
        sceneEmoji: '🌼',
        sceneLabel: '野花青草地',
        dinoAsset: './assets/dinos/dino-huayangosaurus.webp',
        dinoName: '太白华阳龙',
        text: '走过稳稳的木桥，软软的青草地上开满黄花和紫花，阳光下真香呀！',
        highlightChars: ['木', '草', '花'],
        findCharPrompt: {
          targetChar: '花',
          hint: '找找句子里的「花」字，点亮青草地上的小野花！',
        },
        bgPosition: '28% 78%',
        habitatCaption: '四川自贡 · 野花青草地',
        tint: 'linear-gradient(135deg, #fff6e5, #eef8eb)',
      },
      {
        pageNum: 4,
        voiceId: 'story_forest_p4',
        sceneEmoji: '🎉',
        sceneLabel: '溪畔野餐会',
        dinoAsset: './assets/dinos/dino-mamenchisaurus.webp',
        dinoName: '华阳龙与马门溪龙',
        text: '两只恐龙坐在林边草地上，喝着甜甜的溪水，一起赏花野餐真开心！',
        highlightChars: ['林', '草', '水', '花'],
        bgPosition: '52% 48%',
        habitatCaption: '四川自贡 · 竹林溪畔',
        tint: 'linear-gradient(135deg, #eef9f0, #fff4dc)',
      },
    ],
    quiz: {
      question: '太白华阳龙和马门溪龙搬来什么，一起搭起了过河的小拱桥？',
      voiceId: 'story_forest_quiz',
      options: [
        { label: '圆木', emoji: '🪵', charBadge: '木', correct: true },
        { label: '野花', emoji: '🌼', charBadge: '花', correct: false },
        { label: '青草', emoji: '🌿', charBadge: '草', correct: false },
      ],
      successNote: '答对啦！它们搬来结实的圆「木」，一起搭起了温暖的木拱桥！',
    },
  },
  {
    id: 'story_volcano',
    regionId: 'volcano',
    title: '许氏禄丰龙找火光',
    subtitle: '云南禄丰 · 绘本故事 2',
    discoveryPlace: '云南禄丰',
    coverDino: './assets/dinos/dino-lufengosaurus.webp',
    coverBg: './assets/scenes/zone-volcano.webp',
    accent: '#c85e2d',
    featuredChars: ['山', '石', '火', '日', '月'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_volcano_p1',
        sceneEmoji: '🌅',
        sceneLabel: '红岩山谷落日',
        dinoAsset: './assets/dinos/dino-lufengosaurus.webp',
        dinoName: '许氏禄丰龙',
        text: '傍晚，落日照红了高高的大山，许氏禄丰龙沿着石板路准备回家。',
        highlightChars: ['日', '山', '石'],
        bgPosition: '48% 28%',
        habitatCaption: '云南禄丰 · 红岩赤谷',
        tint: 'linear-gradient(135deg, #fff1e4, #fff9e8)',
      },
      {
        pageNum: 2,
        voiceId: 'story_volcano_p2',
        sceneEmoji: '🌙',
        sceneLabel: '月出前的黄昏',
        dinoAsset: './assets/dinos/dino-lufengosaurus.webp',
        dinoName: '许氏禄丰龙',
        text: '太阳快落到山后，月亮还没升起，大石头旁的小石灯都还没亮呢。',
        highlightChars: ['山', '月', '石'],
        findCharPrompt: {
          targetChar: '月',
          hint: '点一点句子里的「月」字，提醒弯月亮快快升起来！',
        },
        bgPosition: '24% 62%',
        habitatCaption: '云南禄丰 · 峡谷石径',
        tint: 'linear-gradient(135deg, #f3effd, #fff2e6)',
      },
      {
        pageNum: 3,
        voiceId: 'story_volcano_p3',
        sceneEmoji: '🔥',
        sceneLabel: '点亮暖暖石灯',
        dinoAsset: './assets/dinos/dino-tuojiangosaurus.webp',
        dinoName: '沱江龙',
        text: '热心的沱江龙捧来暖暖的火苗，一起把红岩路边的石灯全点亮啦！',
        highlightChars: ['火', '石'],
        findCharPrompt: {
          targetChar: '火',
          hint: '点一点句子里的「火」字，点亮红岩路边的小石灯！',
        },
        bgPosition: '56% 74%',
        habitatCaption: '云南禄丰 · 石灯小路',
        tint: 'linear-gradient(135deg, #ffefe0, #fff6dc)',
      },
      {
        pageNum: 4,
        voiceId: 'story_volcano_p4',
        sceneEmoji: '🏮',
        sceneLabel: '温暖的红岩路',
        dinoAsset: './assets/dinos/dino-lufengosaurus.webp',
        dinoName: '禄丰龙与沱江龙',
        text: '红日余晖映高山，石灯暖火照归路，等着月亮升起，伙伴们好安心！',
        highlightChars: ['日', '山', '石', '火', '月'],
        bgPosition: '50% 52%',
        habitatCaption: '云南禄丰 · 暖灯峡谷',
        tint: 'linear-gradient(135deg, #fff5e3, #f0edff)',
      },
    ],
    quiz: {
      question: '太阳快落山时，许氏禄丰龙和沱江龙用什么点亮了路边的石灯？',
      voiceId: 'story_volcano_quiz',
      options: [
        { label: '火苗', emoji: '🔥', charBadge: '火', correct: true },
        { label: '溪水', emoji: '💧', charBadge: '水', correct: false },
        { label: '小草', emoji: '🌿', charBadge: '草', correct: false },
      ],
      successNote: '真棒！它们用暖暖的「火」苗点亮了一排石灯，照亮了红岩峡谷的石板路！',
    },
  },
  {
    id: 'story_bay',
    regionId: 'bay',
    title: '巨型山东龙的海湾朋友',
    subtitle: '山东诸城 · 绘本故事 3',
    discoveryPlace: '山东诸城',
    coverDino: './assets/dinos/dino-shantungosaurus.webp',
    coverBg: './assets/scenes/zone-bay.webp',
    accent: '#2682a8',
    featuredChars: ['鱼', '虫', '鸟', '大', '小'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_bay_p1',
        sceneEmoji: '🏖️',
        sceneLabel: '碧蓝月牙海湾',
        dinoAsset: './assets/dinos/dino-shantungosaurus.webp',
        dinoName: '巨型山东龙',
        text: '晴朗的海湾边，高大的山东龙踩过贝壳沙滩，看见浅水里游来一条小鱼。',
        highlightChars: ['大', '水', '小', '鱼'],
        bgPosition: '55% 44%',
        habitatCaption: '山东诸城 · 浪花海湾',
        tint: 'linear-gradient(135deg, #e5f6fc, #fff7e4)',
      },
      {
        pageNum: 2,
        voiceId: 'story_bay_p2',
        sceneEmoji: '🐛',
        sceneLabel: '棕榈树下沙滩',
        dinoAsset: './assets/dinos/dino-shantungosaurus.webp',
        dinoName: '巨型山东龙',
        text: '棕榈树下的草丛和木头旁爬着一只小虫，大恐龙放轻脚步怕吓到它。',
        highlightChars: ['草', '小', '虫', '大'],
        findCharPrompt: {
          targetChar: '虫',
          hint: '点一点句子里的「虫」字，轻轻和沙滩小虫打招呼！',
        },
        bgPosition: '18% 72%',
        habitatCaption: '山东诸城 · 沙滩草丛',
        tint: 'linear-gradient(135deg, #ecf9ed, #e7f6fc)',
      },
      {
        pageNum: 3,
        voiceId: 'story_bay_p3',
        sceneEmoji: '🐦',
        sceneLabel: '海湾上的歌声',
        dinoAsset: './assets/dinos/dino-guanling_ichthyosaur.webp',
        dinoName: '关岭黄金鱼龙',
        text: '一只小鸟飞过白云海崖唱起歌，黄金大鱼龙跃出浪花，叫大家一起玩！',
        highlightChars: ['小', '鸟', '大', '鱼'],
        findCharPrompt: {
          targetChar: '鸟',
          hint: '找一找句子里的「鸟」字，听听海湾上空的歌声！',
        },
        bgPosition: '76% 42%',
        habitatCaption: '山东诸城 · 晴空海岸',
        tint: 'linear-gradient(135deg, #e6f4ff, #fff5df)',
      },
      {
        pageNum: 4,
        voiceId: 'story_bay_p4',
        sceneEmoji: '🐚',
        sceneLabel: '海湾好朋友',
        dinoAsset: './assets/dinos/dino-shantungosaurus.webp',
        dinoName: '海湾伙伴',
        text: '原来大个子也很温柔！大恐龙和小鱼、小虫、小鸟在沙滩上玩得真开心！',
        highlightChars: ['大', '小', '鱼', '虫', '鸟'],
        bgPosition: '50% 68%',
        habitatCaption: '山东诸城 · 贝壳沙滩',
        tint: 'linear-gradient(135deg, #e8f8fd, #fff3dd)',
      },
    ],
    quiz: {
      question: '是谁飞过白云和海崖上空，唱起好听的歌叫大家一起玩？',
      voiceId: 'story_bay_quiz',
      options: [
        { label: '小鸟', emoji: '🐦', charBadge: '鸟', correct: true },
        { label: '小虫', emoji: '🐛', charBadge: '虫', correct: false },
        { label: '大石', emoji: '🪨', charBadge: '石', correct: false },
      ],
      successNote: '答对啦！是会飞会唱歌的「小鸟」飞过海湾，带大家成了好朋友！',
    },
  },
  {
    id: 'story_grassland',
    regionId: 'grassland',
    title: '鹦鹉嘴龙的雨天奇遇',
    subtitle: '内蒙古 · 绘本故事 4',
    discoveryPlace: '内蒙古',
    coverDino: './assets/dinos/dino-psittacosaurus.webp',
    coverBg: './assets/scenes/zone-grassland.webp',
    accent: '#3d8cc4',
    featuredChars: ['云', '雨', '风', '天', '土'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_grassland_p1',
        sceneEmoji: '☁️',
        sceneLabel: '白云下的大草原',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '辽阔的蓝天飘着软绵绵的白云，鹦鹉嘴龙顺着泥土小路跑进青青大草原。',
        highlightChars: ['天', '云', '土', '草'],
        bgPosition: '32% 35%',
        habitatCaption: '内蒙古 · 蓝天白云',
        tint: 'linear-gradient(135deg, #eaf7ff, #eef9eb)',
      },
      {
        pageNum: 2,
        voiceId: 'story_grassland_p2',
        sceneEmoji: '🌧️',
        sceneLabel: '云朵洒下太阳雨',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '泥土小路有点干，天上的白云抖抖身子，落下一阵沙沙小雨给小草喝水。',
        highlightChars: ['土', '天', '云', '雨'],
        findCharPrompt: {
          targetChar: '雨',
          hint: '点一点句子里的「雨」字，听听草原小雨沙沙响！',
        },
        bgPosition: '52% 62%',
        habitatCaption: '内蒙古 · 草原泥土路',
        tint: 'linear-gradient(135deg, #e7f3fc, #f3f7e8)',
      },
      {
        pageNum: 3,
        voiceId: 'story_grassland_p3',
        sceneEmoji: '🍃',
        sceneLabel: '清风唤醒野花',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '一阵卷卷的清风吹过山坡，喝饱雨水的泥土里钻出满坡嫩草和五彩小花！',
        highlightChars: ['风', '雨', '土', '花'],
        findCharPrompt: {
          targetChar: '土',
          hint: '找出句子里的「土」字，帮嫩草和小花钻出土来！',
        },
        bgPosition: '18% 76%',
        habitatCaption: '内蒙古 · 繁花草坡',
        tint: 'linear-gradient(135deg, #eef9e8, #fff7e2)',
      },
      {
        pageNum: 4,
        voiceId: 'story_grassland_p4',
        sceneEmoji: '🌤️',
        sceneLabel: '晴朗的风云草原',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '雨过天晴，白云又在蓝天散步，鹦鹉嘴龙追着柔柔的清风在草原欢快奔跑！',
        highlightChars: ['雨', '天', '云', '风', '草'],
        bgPosition: '56% 52%',
        habitatCaption: '内蒙古 · 清风草海',
        tint: 'linear-gradient(135deg, #fff6e0, #eaf8ec)',
      },
    ],
    quiz: {
      question: '一阵沙沙小雨落下来后，是谁喝饱了水钻出嫩草和小花？',
      voiceId: 'story_grassland_quiz',
      options: [
        { label: '泥土', emoji: '🌱', charBadge: '土', correct: true },
        { label: '火苗', emoji: '🔥', charBadge: '火', correct: false },
        { label: '小鱼', emoji: '🐟', charBadge: '鱼', correct: false },
      ],
      successNote: '太聪明啦！湿润的泥「土」喝饱小雨，长出了满坡嫩草和小花！',
    },
  },
  {
    id: 'story_rainbow',
    regionId: 'rainbow',
    title: '四翼小盗龙的彩虹飞翔',
    subtitle: '辽宁朝阳 · 绘本故事 5',
    discoveryPlace: '辽宁朝阳',
    coverDino: './assets/dinos/dino-microraptor.webp',
    coverBg: './assets/scenes/zone-rainbow.webp',
    accent: '#c95488',
    featuredChars: ['红', '黄', '蓝', '上', '下'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_rainbow_p1',
        sceneEmoji: '🌈',
        sceneLabel: '蓝天上的大彩虹',
        dinoAsset: './assets/dinos/dino-microraptor.webp',
        dinoName: '四翼小盗龙',
        text: '蓝蓝的天空架起一座大彩虹，四翼小盗龙展翅飞上白云，想数清彩虹的颜色。',
        highlightChars: ['蓝', '天', '上', '云'],
        bgPosition: '50% 24%',
        habitatCaption: '辽宁朝阳 · 彩虹蓝天',
        tint: 'linear-gradient(135deg, #eef2ff, #f6edff)',
      },
      {
        pageNum: 2,
        voiceId: 'story_rainbow_p2',
        sceneEmoji: '🌺',
        sceneLabel: '彩虹下的三色花',
        dinoAsset: './assets/dinos/dino-sinosauropteryx.webp',
        dinoName: '中华龙鸟',
        text: '彩虹下面的绿草坡上，中华龙鸟找到红花、黄花和蓝花，抬头招手喊伙伴！',
        highlightChars: ['下', '红', '黄', '蓝'],
        findCharPrompt: {
          targetChar: '红',
          hint: '点一点句子里的「红」字，点亮草坡上的小红花！',
        },
        bgPosition: '14% 82%',
        habitatCaption: '辽宁朝阳 · 花海草坡',
        tint: 'linear-gradient(135deg, #fff0f4, #fff8e2)',
      },
      {
        pageNum: 3,
        voiceId: 'story_rainbow_p3',
        sceneEmoji: '🪶',
        sceneLabel: '从云上优雅滑翔',
        dinoAsset: './assets/dinos/dino-microraptor.webp',
        dinoName: '四翼小盗龙',
        text: '小盗龙展开亮闪闪的蓝羽四翼，顺着彩虹桥从云上轻轻滑翔到花坡下面！',
        highlightChars: ['蓝', '上', '下', '花'],
        findCharPrompt: {
          targetChar: '下',
          hint: '点一点句子里的「下」字，陪小盗龙稳稳落到花坡下！',
        },
        bgPosition: '78% 46%',
        habitatCaption: '辽宁朝阳 · 云端滑翔',
        tint: 'linear-gradient(135deg, #ebf5ff, #f3edff)',
      },
      {
        pageNum: 4,
        voiceId: 'story_rainbow_p4',
        sceneEmoji: '🦋',
        sceneLabel: '五彩羽翼花谷',
        dinoAsset: './assets/dinos/dino-microraptor.webp',
        dinoName: '小盗龙与中华龙鸟',
        text: '天上有彩虹白云，地上有红花、黄花和蓝花，两只飞羽伙伴玩得乐开花！',
        highlightChars: ['天', '上', '红', '黄', '蓝'],
        bgPosition: '50% 56%',
        habitatCaption: '辽宁朝阳 · 彩虹花谷',
        tint: 'linear-gradient(135deg, #fff2f8, #eef5ff)',
      },
    ],
    quiz: {
      question: '四翼小盗龙从云朵上轻轻滑翔到了哪里？',
      voiceId: 'story_rainbow_quiz',
      options: [
        { label: '花坡下', emoji: '⬇️', charBadge: '下', correct: true },
        { label: '大火', emoji: '🔥', charBadge: '火', correct: false },
        { label: '大山', emoji: '⛰️', charBadge: '山', correct: false },
      ],
      successNote: '读得真仔细！小盗龙顺着彩虹从云「上」滑翔到了花坡「下」！',
    },
  },
  {
    id: 'story_tribe',
    regionId: 'tribe',
    title: '五彩冠龙找朋友',
    subtitle: '新疆五彩部落 · 绘本故事 6',
    discoveryPlace: '新疆准噶尔',
    coverDino: './assets/dinos/dino-guanlong.webp',
    coverBg: './assets/scenes/zone-tribe.webp',
    accent: '#c47624',
    featuredChars: ['人', '口', '手', '足', '来'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_tribe_p1',
        sceneEmoji: '⛺',
        sceneLabel: '叶顶帐篷部落',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙',
        text: '暖暖阳光照着彩山和叶顶帐篷，五彩冠龙在部落门口听见远处有朋友走来！',
        highlightChars: ['山', '口', '来'],
        bgPosition: '18% 54%',
        habitatCaption: '新疆准噶尔 · 叶顶帐篷',
        tint: 'linear-gradient(135deg, #fff3e4, #fff9ea)',
      },
      {
        pageNum: 2,
        voiceId: 'story_tribe_p2',
        sceneEmoji: '👋',
        sceneLabel: '沙地广场招招手',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙',
        text: '原来是小小探险人来到沙地广场！大家伸出小手轻轻招一招，笑着问声好。',
        highlightChars: ['人', '来', '手'],
        findCharPrompt: {
          targetChar: '手',
          hint: '点一点句子里的「手」字，和五彩冠龙挥手问好！',
        },
        bgPosition: '50% 56%',
        habitatCaption: '新疆准噶尔 · 部落广场',
        tint: 'linear-gradient(135deg, #fff5e3, #eef9ee)',
      },
      {
        pageNum: 3,
        voiceId: 'story_tribe_p3',
        sceneEmoji: '🦶',
        sceneLabel: '图腾旁踩节拍',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙',
        text: '冠龙绕着彩色图腾迈开双足跳起舞，张开口唱起欢快歌，大家跟着拍拍手！',
        highlightChars: ['足', '口', '手'],
        findCharPrompt: {
          targetChar: '足',
          hint: '找出句子里的「足」字，跟着冠龙一起踩节拍！',
        },
        bgPosition: '82% 54%',
        habitatCaption: '新疆准噶尔 · 五彩图腾',
        tint: 'linear-gradient(135deg, #fef0e6, #fff7df)',
      },
      {
        pageNum: 4,
        voiceId: 'story_tribe_p4',
        sceneEmoji: '🤝',
        sceneLabel: '暖阳下的约定',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙与伙伴',
        text: '帐篷前的暖阳下，小探险人和恐龙手拉手转圈圈，约定明天还来部落玩！',
        highlightChars: ['人', '手', '来'],
        bgPosition: '50% 45%',
        habitatCaption: '新疆准噶尔 · 欢乐部落',
        tint: 'linear-gradient(135deg, #ffefe1, #fff6e6)',
      },
    ],
    quiz: {
      question: '小小探险人来到部落沙地广场时，伸出什么和五彩冠龙打招呼？',
      voiceId: 'story_tribe_quiz',
      options: [
        { label: '小手', emoji: '✋', charBadge: '手', correct: true },
        { label: '白云', emoji: '☁️', charBadge: '云', correct: false },
        { label: '大鱼', emoji: '🐟', charBadge: '鱼', correct: false },
      ],
      successNote: '太棒啦！大家伸出友好的小「手」挥一挥，很快成了好朋友！',
    },
  },
  {
    id: 'story_starforest',
    regionId: 'starforest',
    title: '中华贝贝龙数恐龙蛋',
    subtitle: '江西赣州 · 终章绘本故事 7',
    discoveryPlace: '江西赣州',
    coverDino: './assets/dinos/dino-beibeilong.webp',
    coverBg: './assets/scenes/zone-starforest.webp',
    accent: '#555ab8',
    featuredChars: ['牛', '羊', '马', '多', '少'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_starforest_p1',
        sceneEmoji: '🌙',
        sceneLabel: '月光下的星光林',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙',
        text: '弯月照着星光树林，发光蘑菇旁走来小牛、小羊和小马看恐龙蛋。',
        highlightChars: ['林', '牛', '羊', '马'],
        bgPosition: '50% 24%',
        habitatCaption: '江西赣州 · 星空月夜',
        tint: 'linear-gradient(135deg, #eef0ff, #f3f9ee)',
      },
      {
        pageNum: 2,
        voiceId: 'story_starforest_p2',
        sceneEmoji: '🍄',
        sceneLabel: '蘑菇旁数多与少',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙',
        text: '蛋窝里的恐龙蛋和天上星星一样多，可蘑菇篮里的星果只有很少几颗。',
        highlightChars: ['多', '少', '天'],
        findCharPrompt: {
          targetChar: '多',
          hint: '点一点句子里的「多」字，一起数数圆圆的恐龙蛋！',
        },
        bgPosition: '16% 78%',
        habitatCaption: '江西赣州 · 发光蘑菇丛',
        tint: 'linear-gradient(135deg, #eff2ff, #fff5e2)',
      },
      {
        pageNum: 3,
        voiceId: 'story_starforest_p3',
        sceneEmoji: '🐴',
        sceneLabel: '萤火虫引路送果',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙',
        text: '萤火虫照路，小马、小羊和小牛一起帮忙，星果越集越多，一个也不少！',
        highlightChars: ['马', '羊', '牛', '多', '少'],
        findCharPrompt: {
          targetChar: '马',
          hint: '找找句子里的「马」字，谢谢跑得飞快的小马！',
        },
        bgPosition: '82% 76%',
        habitatCaption: '江西赣州 · 萤火草地',
        tint: 'linear-gradient(135deg, #f3f0ff, #fff7e6)',
      },
      {
        pageNum: 4,
        voiceId: 'story_starforest_p4',
        sceneEmoji: '✨',
        sceneLabel: '点亮汉字星空',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙与伙伴',
        text: '弯月星空下萤火闪闪，好多汉字能量全亮啦，中华贝贝龙向大小伙伴欢呼！',
        highlightChars: ['月', '多', '大', '小'],
        bgPosition: '50% 48%',
        habitatCaption: '江西赣州 · 蛋蛋林星空',
        tint: 'linear-gradient(135deg, #fff7dd, #edf0ff)',
      },
    ],
    quiz: {
      question: '在星光树林里，是谁和小羊、小牛一起跑来帮忙收集好多星果？',
      voiceId: 'story_starforest_quiz',
      options: [
        { label: '小马', emoji: '🐴', charBadge: '马', correct: true },
        { label: '小鱼', emoji: '🐟', charBadge: '鱼', correct: false },
        { label: '大石', emoji: '🪨', charBadge: '石', correct: false },
      ],
      successNote: '恭喜完成终章绘本！你已经从认识汉字走向真正的快乐阅读啦！',
    },
  },
];

export function getStoryBookByRegion(regionId: RegionId): StoryBookDef {
  return STORY_BOOKS.find((b) => b.regionId === regionId) ?? STORY_BOOKS[0];
}
