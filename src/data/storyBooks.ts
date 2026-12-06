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
    coverDino: './assets/dinos/dino-huayangosaurus.webp',
    coverBg: './assets/scenes/zone-forest.webp',
    accent: '#3e9c58',
    featuredChars: ['木', '水', '林', '草', '花'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_forest_p1',
        sceneEmoji: '🌲',
        sceneLabel: '清晨的树林',
        dinoAsset: './assets/dinos/dino-huayangosaurus.webp',
        dinoName: '太白华阳龙',
        text: '清晨，小华阳龙走进一片绿绿的树林，看到好多高高的木头大树。',
        highlightChars: ['林', '木'],
        tint: 'linear-gradient(135deg, #eef9ee, #f9f6e5)',
      },
      {
        pageNum: 2,
        voiceId: 'story_forest_p2',
        sceneEmoji: '🌊',
        sceneLabel: '弯弯的小河水',
        dinoAsset: './assets/dinos/dino-mamenchisaurus.webp',
        dinoName: '马门溪龙',
        text: '前面有一条清清的河水，马门溪龙搬来木板，一起搭起暖暖的木桥。',
        highlightChars: ['水', '木'],
        findCharPrompt: {
          targetChar: '水',
          hint: '点一点句子里发光的「水」字，帮小河唱起歌！',
        },
        tint: 'linear-gradient(135deg, #e7f6fc, #eef9ee)',
      },
      {
        pageNum: 3,
        voiceId: 'story_forest_p3',
        sceneEmoji: '🌼',
        sceneLabel: '草地与野花',
        dinoAsset: './assets/dinos/dino-huayangosaurus.webp',
        dinoName: '太白华阳龙',
        text: '过了木桥，软软的青草地上开满了红花和黄花，真香呀！',
        highlightChars: ['木', '草', '花'],
        findCharPrompt: {
          targetChar: '花',
          hint: '找找句子里的「花」字，点亮草地上的小花！',
        },
        tint: 'linear-gradient(135deg, #fff6e5, #eef8eb)',
      },
      {
        pageNum: 4,
        voiceId: 'story_forest_p4',
        sceneEmoji: '🎉',
        sceneLabel: '快乐的野餐',
        dinoAsset: './assets/dinos/dino-mamenchisaurus.webp',
        dinoName: '恐龙伙伴',
        text: '两只恐龙坐在林边草地上，喝着甜甜的溪水，一起赏花真开心！',
        highlightChars: ['林', '草', '水', '花'],
        tint: 'linear-gradient(135deg, #eef9f0, #fff4dc)',
      },
    ],
    quiz: {
      question: '小华阳龙和马门溪龙用什么搭起了小桥？',
      voiceId: 'story_forest_quiz',
      options: [
        { label: '木头', emoji: '🪵', charBadge: '木', correct: true },
        { label: '小花', emoji: '🌸', charBadge: '花', correct: false },
        { label: '青草', emoji: '🌿', charBadge: '草', correct: false },
      ],
      successNote: '答对啦！它们搬来结实的「木」头，搭好了温暖的小木桥！',
    },
  },
  {
    id: 'story_volcano',
    regionId: 'volcano',
    title: '许氏禄丰龙找火光',
    subtitle: '云南禄丰 · 绘本故事 2',
    coverDino: './assets/dinos/dino-lufengosaurus.webp',
    coverBg: './assets/scenes/zone-volcano.webp',
    accent: '#d96932',
    featuredChars: ['山', '石', '火', '日', '月'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_volcano_p1',
        sceneEmoji: '⛰️',
        sceneLabel: '红岩高山下',
        dinoAsset: './assets/dinos/dino-lufengosaurus.webp',
        dinoName: '许氏禄丰龙',
        text: '红红的大山脚下，圆圆的红日照着每一块暖暖的大石头。',
        highlightChars: ['山', '日', '石'],
        tint: 'linear-gradient(135deg, #fff1e4, #fff9e8)',
      },
      {
        pageNum: 2,
        voiceId: 'story_volcano_p2',
        sceneEmoji: '🌙',
        sceneLabel: '弯月升起来',
        dinoAsset: './assets/dinos/dino-lufengosaurus.webp',
        dinoName: '许氏禄丰龙',
        text: '太阳落山了，弯弯的月亮挂上夜空，小石灯还没点亮呢。',
        highlightChars: ['山', '月', '石'],
        findCharPrompt: {
          targetChar: '月',
          hint: '点一点句子里的「月」字，把弯月亮挂到夜空！',
        },
        tint: 'linear-gradient(135deg, #f3effd, #fff2e6)',
      },
      {
        pageNum: 3,
        voiceId: 'story_volcano_p3',
        sceneEmoji: '🔥',
        sceneLabel: '温暖的小火苗',
        dinoAsset: './assets/dinos/dino-tuojiangosaurus.webp',
        dinoName: '沱江龙',
        text: '沱江龙捧来一小朵暖暖的火苗，轻轻点亮了山谷里的石灯。',
        highlightChars: ['火', '山', '石'],
        findCharPrompt: {
          targetChar: '火',
          hint: '点一点句子里的「火」字，点亮红岩石灯！',
        },
        tint: 'linear-gradient(135deg, #ffefe0, #fff6dc)',
      },
      {
        pageNum: 4,
        voiceId: 'story_volcano_p4',
        sceneEmoji: '✨',
        sceneLabel: '红岩的夜晚',
        dinoAsset: './assets/dinos/dino-lufengosaurus.webp',
        dinoName: '恐龙伙伴',
        text: '山上有明月，石灯有暖火，禄丰龙在林边安心进入甜梦乡！',
        highlightChars: ['山', '月', '石', '火', '林'],
        tint: 'linear-gradient(135deg, #fff5e3, #f0edff)',
      },
    ],
    quiz: {
      question: '夜晚来临时，挂在山谷天空上的是什么？',
      voiceId: 'story_volcano_quiz',
      options: [
        { label: '月亮', emoji: '🌙', charBadge: '月', correct: true },
        { label: '大石', emoji: '🪨', charBadge: '石', correct: false },
        { label: '溪水', emoji: '💧', charBadge: '水', correct: false },
      ],
      successNote: '真棒！夜晚弯弯的「月」亮挂上了山谷的夜空！',
    },
  },
  {
    id: 'story_bay',
    regionId: 'bay',
    title: '巨型山东龙的海湾朋友',
    subtitle: '山东诸城 · 绘本故事 3',
    coverDino: './assets/dinos/dino-shantungosaurus.webp',
    coverBg: './assets/scenes/zone-bay.webp',
    accent: '#2c92b8',
    featuredChars: ['鱼', '虫', '鸟', '大', '小'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_bay_p1',
        sceneEmoji: '🏖️',
        sceneLabel: '金色的恐龙湾',
        dinoAsset: './assets/dinos/dino-shantungosaurus.webp',
        dinoName: '巨型山东龙',
        text: '大海边，个子高大的山东龙在浅水里遇到一条摇尾巴的小鱼。',
        highlightChars: ['大', '水', '小', '鱼'],
        tint: 'linear-gradient(135deg, #e5f6fc, #fff7e4)',
      },
      {
        pageNum: 2,
        voiceId: 'story_bay_p2',
        sceneEmoji: '🐛',
        sceneLabel: '沙滩草丛里',
        dinoAsset: './assets/dinos/dino-shantungosaurus.webp',
        dinoName: '巨型山东龙',
        text: '草叶上爬着一只圆滚滚的小虫，山东龙轻轻弯下头和它打招呼。',
        highlightChars: ['草', '小', '虫'],
        findCharPrompt: {
          targetChar: '虫',
          hint: '点一点句子里的「虫」字，和小虫子挥挥手！',
        },
        tint: 'linear-gradient(135deg, #ecf9ed, #e7f6fc)',
      },
      {
        pageNum: 3,
        voiceId: 'story_bay_p3',
        sceneEmoji: '🐦',
        sceneLabel: '天空中的歌声',
        dinoAsset: './assets/dinos/dino-guanling_ichthyosaur.webp',
        dinoName: '关岭黄金鱼龙',
        text: '一只会唱歌的小鸟飞过海湾，和跃出水面的大鱼龙一起欢呼。',
        highlightChars: ['小', '鸟', '水', '大', '鱼'],
        findCharPrompt: {
          targetChar: '鸟',
          hint: '找一找句子里的「鸟」字，听听海湾里的歌声！',
        },
        tint: 'linear-gradient(135deg, #e6f4ff, #fff5df)',
      },
      {
        pageNum: 4,
        voiceId: 'story_bay_p4',
        sceneEmoji: '🤝',
        sceneLabel: '好朋友大合影',
        dinoAsset: './assets/dinos/dino-shantungosaurus.webp',
        dinoName: '海湾伙伴',
        text: '大恐龙和小鱼、小虫、小鸟成了最棒的海湾好朋友！',
        highlightChars: ['大', '小', '鱼', '虫', '鸟'],
        tint: 'linear-gradient(135deg, #e8f8fd, #fff3dd)',
      },
    ],
    quiz: {
      question: '是谁飞过海湾上空唱起好听的歌？',
      voiceId: 'story_bay_quiz',
      options: [
        { label: '小鸟', emoji: '🐦', charBadge: '鸟', correct: true },
        { label: '小虫', emoji: '🐛', charBadge: '虫', correct: false },
        { label: '石头', emoji: '🪨', charBadge: '石', correct: false },
      ],
      successNote: '回答正确！是会飞会唱歌的「小鸟」飞过了海湾！',
    },
  },
  {
    id: 'story_grassland',
    regionId: 'grassland',
    title: '鹦鹉嘴龙的雨天奇遇',
    subtitle: '内蒙古 · 绘本故事 4',
    coverDino: './assets/dinos/dino-psittacosaurus.webp',
    coverBg: './assets/scenes/zone-grassland.webp',
    accent: '#4d9c48',
    featuredChars: ['云', '雨', '风', '天', '土'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_grassland_p1',
        sceneEmoji: '☁️',
        sceneLabel: '辽阔大草原',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '蓝蓝的天空中飘来软绵绵的白云，草原上的微风轻轻吹过。',
        highlightChars: ['天', '云', '草', '风'],
        tint: 'linear-gradient(135deg, #eaf7ff, #eef9eb)',
      },
      {
        pageNum: 2,
        voiceId: 'story_grassland_p2',
        sceneEmoji: '🌧️',
        sceneLabel: '沙沙小雨落下来',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '滴答滴答，天上的云朵落下细细的小雨，把干干的泥土喝饱啦！',
        highlightChars: ['天', '云', '小', '雨', '土'],
        findCharPrompt: {
          targetChar: '雨',
          hint: '点一点句子里的「雨」字，听听小雨滴答的声音！',
        },
        tint: 'linear-gradient(135deg, #e7f3fc, #f3f7e8)',
      },
      {
        pageNum: 3,
        voiceId: 'story_grassland_p3',
        sceneEmoji: '🌱',
        sceneLabel: '泥土里冒新芽',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '春风吹散乌云，湿润的泥土里钻出嫩绿的小草和五彩小花。',
        highlightChars: ['风', '云', '土', '小', '草', '花'],
        findCharPrompt: {
          targetChar: '土',
          hint: '找出句子里的「土」字，帮小草破土而出！',
        },
        tint: 'linear-gradient(135deg, #eef9e8, #fff7e2)',
      },
      {
        pageNum: 4,
        voiceId: 'story_grassland_p4',
        sceneEmoji: '🪁',
        sceneLabel: '晴朗的草原',
        dinoAsset: './assets/dinos/dino-psittacosaurus.webp',
        dinoName: '鹦鹉嘴龙',
        text: '雨过天晴，红日高照，鹦鹉嘴龙迎着清风在草地上开心奔跑！',
        highlightChars: ['雨', '天', '日', '风', '草'],
        tint: 'linear-gradient(135deg, #fff6e0, #eaf8ec)',
      },
    ],
    quiz: {
      question: '小雨落下来之后，是谁喝饱水冒出了新芽？',
      voiceId: 'story_grassland_quiz',
      options: [
        { label: '泥土', emoji: '🌱', charBadge: '土', correct: true },
        { label: '火苗', emoji: '🔥', charBadge: '火', correct: false },
        { label: '小鱼', emoji: '🐟', charBadge: '鱼', correct: false },
      ],
      successNote: '太聪明啦！湿润的泥「土」喝饱小雨，长出了嫩绿小草！',
    },
  },
  {
    id: 'story_rainbow',
    regionId: 'rainbow',
    title: '四翼小盗龙的彩虹飞翔',
    subtitle: '辽宁朝阳 · 绘本故事 5',
    coverDino: './assets/dinos/dino-microraptor.webp',
    coverBg: './assets/scenes/zone-rainbow.webp',
    accent: '#8a5fd1',
    featuredChars: ['红', '黄', '蓝', '上', '下'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_rainbow_p1',
        sceneEmoji: '🌈',
        sceneLabel: '羽翼谷的树梢',
        dinoAsset: './assets/dinos/dino-microraptor.webp',
        dinoName: '四翼小盗龙',
        text: '四翼小盗龙站在高高的大树上，望向蓝蓝的天空和白云。',
        highlightChars: ['大', '上', '蓝', '天', '云'],
        tint: 'linear-gradient(135deg, #eef2ff, #f6edff)',
      },
      {
        pageNum: 2,
        voiceId: 'story_rainbow_p2',
        sceneEmoji: '🌺',
        sceneLabel: '山谷里的花海',
        dinoAsset: './assets/dinos/dino-sinosauropteryx.webp',
        dinoName: '中华龙鸟',
        text: '树下的草丛里，中华龙鸟发现一朵红花和一朵明亮的黄花。',
        highlightChars: ['下', '草', '红', '花', '黄'],
        findCharPrompt: {
          targetChar: '红',
          hint: '点一点句子里的「红」字，涂亮山谷里的红花！',
        },
        tint: 'linear-gradient(135deg, #fff0f4, #fff8e2)',
      },
      {
        pageNum: 3,
        voiceId: 'story_rainbow_p3',
        sceneEmoji: '🪶',
        sceneLabel: '优雅滑翔下去',
        dinoAsset: './assets/dinos/dino-microraptor.webp',
        dinoName: '四翼小盗龙',
        text: '小盗龙张开亮晶晶的蓝羽翅膀，从树上轻轻滑翔到树下！',
        highlightChars: ['小', '蓝', '上', '下'],
        findCharPrompt: {
          targetChar: '下',
          hint: '点一点句子里的「下」字，陪小盗龙稳稳降落！',
        },
        tint: 'linear-gradient(135deg, #ebf5ff, #f3edff)',
      },
      {
        pageNum: 4,
        voiceId: 'story_rainbow_p4',
        sceneEmoji: '🎨',
        sceneLabel: '五彩羽翼谷',
        dinoAsset: './assets/dinos/dino-microraptor.webp',
        dinoName: '羽翼伙伴',
        text: '红花、黄花配蓝天，天上地下都是羽翼谷最美的颜色！',
        highlightChars: ['红', '花', '黄', '蓝', '天', '上', '下'],
        tint: 'linear-gradient(135deg, #fff2f8, #eef5ff)',
      },
    ],
    quiz: {
      question: '四翼小盗龙从树「上」滑翔到了哪里？',
      voiceId: 'story_rainbow_quiz',
      options: [
        { label: '树下', emoji: '⬇️', charBadge: '下', correct: true },
        { label: '红日', emoji: '☀️', charBadge: '日', correct: false },
        { label: '大山', emoji: '⛰️', charBadge: '山', correct: false },
      ],
      successNote: '读得真仔细！小盗龙从树「上」轻轻滑翔到了树「下」！',
    },
  },
  {
    id: 'story_tribe',
    regionId: 'tribe',
    title: '五彩冠龙找朋友',
    subtitle: '新疆五彩部落 · 绘本故事 6',
    coverDino: './assets/dinos/dino-guanlong.webp',
    coverBg: './assets/scenes/zone-tribe.webp',
    accent: '#d67829',
    featuredChars: ['人', '口', '手', '足', '来'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_tribe_p1',
        sceneEmoji: '🏔️',
        sceneLabel: '五彩山谷入口',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙',
        text: '戴着小皇冠的五彩冠龙，听见远远的大山口传来欢笑声。',
        highlightChars: ['小', '大', '山', '口', '来'],
        tint: 'linear-gradient(135deg, #fff3e4, #fff9ea)',
      },
      {
        pageNum: 2,
        voiceId: 'story_tribe_p2',
        sceneEmoji: '👋',
        sceneLabel: '招手打招呼',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙',
        text: '原来是小小探险人来了！大家伸出小手，互相招手问声好。',
        highlightChars: ['小', '人', '来', '手'],
        findCharPrompt: {
          targetChar: '手',
          hint: '点一点句子里的「手」字，和五彩冠龙招招手！',
        },
        tint: 'linear-gradient(135deg, #fff5e3, #eef9ee)',
      },
      {
        pageNum: 3,
        voiceId: 'story_tribe_p3',
        sceneEmoji: '🦶',
        sceneLabel: '一起踩节拍',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '五彩冠龙',
        text: '冠龙迈开双足跳起欢快舞步，张开口唱起五彩部落之歌。',
        highlightChars: ['足', '口'],
        findCharPrompt: {
          targetChar: '足',
          hint: '找出句子里的「足」字，跟着冠龙一起踩节拍！',
        },
        tint: 'linear-gradient(135deg, #fef0e6, #fff7df)',
      },
      {
        pageNum: 4,
        voiceId: 'story_tribe_p4',
        sceneEmoji: '🔥',
        sceneLabel: '温暖篝火旁',
        dinoAsset: './assets/dinos/dino-guanlong.webp',
        dinoName: '部落伙伴',
        text: '小人儿和恐龙手拉手，在暖暖火光旁约定明天再来玩！',
        highlightChars: ['小', '人', '手', '火', '来'],
        tint: 'linear-gradient(135deg, #ffefe1, #fff6e6)',
      },
    ],
    quiz: {
      question: '小小探险人和五彩冠龙见面时，伸出什么互相问好？',
      voiceId: 'story_tribe_quiz',
      options: [
        { label: '小手', emoji: '✋', charBadge: '手', correct: true },
        { label: '白云', emoji: '☁️', charBadge: '云', correct: false },
        { label: '大树', emoji: '🌳', charBadge: '木', correct: false },
      ],
      successNote: '太棒啦！大家伸出友好的小「手」互相问好！',
    },
  },
  {
    id: 'story_starforest',
    regionId: 'starforest',
    title: '中华贝贝龙数恐龙蛋',
    subtitle: '江西赣州 · 终章绘本故事 7',
    coverDino: './assets/dinos/dino-beibeilong.webp',
    coverBg: './assets/scenes/zone-starforest.webp',
    accent: '#5968d6',
    featuredChars: ['牛', '羊', '马', '多', '少'],
    pages: [
      {
        pageNum: 1,
        voiceId: 'story_starforest_p1',
        sceneEmoji: '🌟',
        sceneLabel: '星光蛋蛋林',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙',
        text: '星光照着赣州树林，草地上走来小牛、小羊和小马来看恐龙蛋。',
        highlightChars: ['林', '草', '来', '小', '牛', '羊', '马'],
        tint: 'linear-gradient(135deg, #eef0ff, #f3f9ee)',
      },
      {
        pageNum: 2,
        voiceId: 'story_starforest_p2',
        sceneEmoji: '🥚',
        sceneLabel: '圆圆的巨蛋窝',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙',
        text: '大蛋窝里的恐龙蛋好多好多，小篮子里的星果只有很少几颗。',
        highlightChars: ['大', '多', '小', '少'],
        findCharPrompt: {
          targetChar: '多',
          hint: '点一点句子里的「多」字，一起数数圆圆的恐龙蛋！',
        },
        tint: 'linear-gradient(135deg, #eff2ff, #fff5e2)',
      },
      {
        pageNum: 3,
        voiceId: 'story_starforest_p3',
        sceneEmoji: '🐴',
        sceneLabel: '小马送来星果',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '中华贝贝龙',
        text: '跑得快的小马和小羊一起帮忙，把星果越集越多，一个也不少！',
        highlightChars: ['小', '马', '羊', '多', '少'],
        findCharPrompt: {
          targetChar: '马',
          hint: '找找句子里的「马」字，谢谢勤快的小马！',
        },
        tint: 'linear-gradient(135deg, #f3f0ff, #fff7e6)',
      },
      {
        pageNum: 4,
        voiceId: 'story_starforest_p4',
        sceneEmoji: '🏆',
        sceneLabel: '完整的汉字世界',
        dinoAsset: './assets/dinos/dino-beibeilong.webp',
        dinoName: '全体中国恐龙',
        text: '七大区域的汉字能量全部点亮，中华贝贝龙和所有恐龙向你欢呼！',
        highlightChars: ['大', '人', '天', '日', '月'],
        tint: 'linear-gradient(135deg, #fff7dd, #edf0ff)',
      },
    ],
    quiz: {
      question: '是谁和「小羊」一起跑来帮忙收集好多星果？',
      voiceId: 'story_starforest_quiz',
      options: [
        { label: '小马', emoji: '🐴', charBadge: '马', correct: true },
        { label: '小鱼', emoji: '🐟', charBadge: '鱼', correct: false },
        { label: '大石', emoji: '🪨', charBadge: '石', correct: false },
      ],
      successNote: '恭喜完成终章绘本！你已经从认识汉字走向真正的独立阅读啦！',
    },
  },
];

export function getStoryBookByRegion(regionId: RegionId): StoryBookDef {
  return STORY_BOOKS.find((b) => b.regionId === regionId) ?? STORY_BOOKS[0];
}
