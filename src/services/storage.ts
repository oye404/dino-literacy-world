import { CHARACTERS, DINO_CARDS, FREE_REGION_IDS, REGIONS, type DinoCardDef, type RegionId } from '../data/gameData';

/**
 * 科学 6 级汉字掌握状态（严格对应改进方案 7.1，不以单次听音选对或描红夸大掌握）：
 * - unseen: 未接触
 * - introduced: 初步认识（接触过场景与字卡，尚不能稳定认读）
 * - prompted: 提示后完成（需要语音、选项或线索提示才能完成）
 * - independent_read: 独立认读（无语音提示、无固定选项时能独立读出）
 * - transferred: 场景迁移（更换生活图片/词组语境后仍能独立认出）
 * - retained: 延迟保持（间隔一段时间复习后仍能独立认读）
 */
export type MasteryLevel =
  | 'unseen'
  | 'introduced'
  | 'prompted'
  | 'independent_read'
  | 'transferred'
  | 'retained';

export const MASTERY_META: Record<
  MasteryLevel,
  { label: string; shortLabel: string; color: string; bg: string; desc: string; order: number }
> = {
  unseen: {
    label: '未接触',
    shortLabel: '未接触',
    color: '#8e7e6c',
    bg: '#f4efe6',
    desc: '尚未开始学习该字',
    order: 0,
  },
  introduced: {
    label: '初步认识',
    shortLabel: '初步认识',
    color: '#3c86b5',
    bg: '#e8f4fc',
    desc: '已接触场景与字音字形，尚不能稳定认读',
    order: 1,
  },
  prompted: {
    label: '提示后完成',
    shortLabel: '提示完成',
    color: '#c47a20',
    bg: '#fff3dc',
    desc: '借助语音、图片或观察线索完成练习',
    order: 2,
  },
  independent_read: {
    label: '独立认读',
    shortLabel: '独立认读',
    color: '#349257',
    bg: '#e7f7ec',
    desc: '无语音和选项提示时能够自己读出',
    order: 3,
  },
  transferred: {
    label: '场景迁移',
    shortLabel: '场景迁移',
    color: '#6f4fb8',
    bg: '#f0ebff',
    desc: '更换生活图片或词组语境后仍能独立认出',
    order: 4,
  },
  retained: {
    label: '延迟保持',
    shortLabel: '延迟保持',
    color: '#c98812',
    bg: '#fff7d6',
    desc: '间隔一段时间复习后依然能独立认读',
    order: 5,
  },
};

export type TaskRecordType =
  | 'play'
  | 'look'
  | 'listen_find'
  | 'comprehension'
  | 'context_transfer'
  | 'story_reading'
  | 'independent_read'
  | 'review'
  | 'write_optional';

export interface FourDimMetricItem {
  rate: number | null;
  passed: number;
  total: number;
}

export interface FourDimMetrics {
  independentRead: FourDimMetricItem;
  comprehension: FourDimMetricItem;
  transfer: FourDimMetricItem;
  retention: FourDimMetricItem;
  fragileChars: string[];
}

export type ReviewReason =
  | 'need_scene_revisit'
  | 'transfer_needed'
  | 'prompt_dependent'
  | 'due_spaced_review';

export interface ReviewRecommendation {
  char: string;
  reason: ReviewReason;
  reasonLabel: string;
  priority: number;
  mastery: MasteryLevel;
  daysUntilDue: number;
}

export interface LearningObservationEvent {
  char: string;
  taskType: TaskRecordType;
  resultMastery: MasteryLevel;
  independent: boolean;
  usedHint: boolean;
  note: string;
  at: number;
}

export type EyeCareInterval = 0 | 10 | 12 | 15;

export interface CharProgress {
  /** Legacy compatibility flags (kept in sync for zero breakage) */
  seen: boolean;
  guided: boolean;
  independent: boolean;
  stepsDone: {
    play: boolean;
    look: boolean;
    find: boolean;
    read: boolean;
    transfer: boolean;
    write: boolean;
  };
  learnCount: number;
  findMistakes: number;
  lastPracticedAt: number;

  // ==================== v2 科学识字学习记录维度 ====================
  mastery: MasteryLevel;
  firstSeenAt: number;
  lastReviewedAt: number;
  nextReviewAt: number;
  /** 建议复习间隔（天），初始候选 1 / 3 / 7 / 14，按表现动态调整 */
  reviewIntervalDays: number;
  completedTaskTypes: TaskRecordType[];
  usedHintCount: number;
  independentReadCount: number;
  independentReadFailCount: number;
  comprehensionPassCount: number;
  comprehensionFailCount: number;
  transferPassCount: number;
  transferFailCount: number;
  delayedRetentionCount: number;
  delayedRetentionFailCount: number;
  consecutiveMisses: number;
  /** 描红作为可选书写练习，单独记录，绝不与识字掌握混为一谈 */
  writingPracticed: boolean;
  /** 旧版 v1 曾通过听音选字的标记（诚实提示待无提示复核） */
  legacyListenPassed?: boolean;
  lastObservation: string;
}

export interface LicenseState {
  unlocked: boolean;
  code?: string;
  unlockedAt?: number;
}

export interface SaveState {
  version: number;
  chars: Record<string, CharProgress>;
  claimedRegionChests: Record<string, boolean>;
  claimedReviewChests: Record<string, boolean>;
  chestDropStreak: number;
  collectedDinos: string[];
  completedStories: string[];
  metDinos: string[];
  builtLandmarks: Record<string, boolean>;
  seenUnlockedRoutes: string[];
  recentEvents: LearningObservationEvent[];
  license: LicenseState;
  settings: {
    voiceEnabled: boolean;
    sfxEnabled: boolean;
    bgmEnabled: boolean;
    unlockAllRegions: boolean;
    eyeCareMinutes: EyeCareInterval;
  };
}

const STORAGE_KEY = 'dino_literacy_world_v1';
const DAY_MS = 24 * 60 * 60 * 1000;
/** 认定为“间隔一段时间”的最小时间差（18 小时，贴合隔天复习真实场景） */
const DELAYED_RETENTION_MIN_MS = 18 * 60 * 60 * 1000;
const CANDIDATE_INTERVALS = [1, 3, 7, 14] as const;

const LEGACY_DINO_ID_MAP: Record<string, string> = {
  triceratops: 'huayangosaurus',
  parasaurolophus: 'shantungosaurus',
  stegosaurus: 'tuojiangosaurus',
  pterosaur: 'microraptor',
  trex: 'zhuchengtyrannus',
  mosasaurus: 'guanling_ichthyosaur',
  diplodocus: 'mamenchisaurus',
  ankylosaurus: 'psittacosaurus',
  brachiosaurus: 'lufengosaurus',
  pachycephalosaurus: 'guanlong',
  velociraptor: 'sinosauropteryx',
  spinosaurus: 'yangchuanosaurus',
  plesiosaurus: 'beibeilong',
  frostdragon: 'yutyrannus',
};

const VALID_DINO_IDS = new Set(DINO_CARDS.map((d) => d.id));

function migrateCollectedDinos(rawIds: unknown): string[] {
  if (!Array.isArray(rawIds)) return [];
  const migrated: string[] = [];
  for (const entry of rawIds) {
    if (typeof entry !== 'string') continue;
    const mapped = LEGACY_DINO_ID_MAP[entry] ?? entry;
    if (VALID_DINO_IDS.has(mapped) && !migrated.includes(mapped)) {
      migrated.push(mapped);
    }
  }
  return migrated;
}

function createDefaultCharProgress(): CharProgress {
  return {
    seen: false,
    guided: false,
    independent: false,
    stepsDone: {
      play: false,
      look: false,
      find: false,
      read: false,
      transfer: false,
      write: false,
    },
    learnCount: 0,
    findMistakes: 0,
    lastPracticedAt: 0,
    mastery: 'unseen',
    firstSeenAt: 0,
    lastReviewedAt: 0,
    nextReviewAt: 0,
    reviewIntervalDays: 1,
    completedTaskTypes: [],
    usedHintCount: 0,
    independentReadCount: 0,
    independentReadFailCount: 0,
    comprehensionPassCount: 0,
    comprehensionFailCount: 0,
    transferPassCount: 0,
    transferFailCount: 0,
    delayedRetentionCount: 0,
    delayedRetentionFailCount: 0,
    consecutiveMisses: 0,
    writingPracticed: false,
    lastObservation: '尚未开始接触',
  };
}

function isValidMastery(v: unknown): v is MasteryLevel {
  return (
    v === 'unseen' ||
    v === 'introduced' ||
    v === 'prompted' ||
    v === 'independent_read' ||
    v === 'transferred' ||
    v === 'retained'
  );
}

/**
 * 兼容旧版 v1 存档的无损增量迁移：
 * - 绝不丢失任何已有进度；
 * - 绝不把旧版「听音选字」或「描红」夸大为无提示独立认读，保守标为 prompted 并提示复核。
 */
function migrateCharProgress(raw: Partial<CharProgress> | undefined): CharProgress {
  const def = createDefaultCharProgress();
  if (!raw || typeof raw !== 'object') return def;

  const rawSteps = (raw.stepsDone ?? {}) as Partial<CharProgress['stepsDone']>;
  const stepsDone = {
    play: Boolean(rawSteps.play),
    look: Boolean(rawSteps.look),
    find: Boolean(rawSteps.find),
    read: Boolean(rawSteps.read),
    transfer: Boolean(rawSteps.transfer),
    write: Boolean(rawSteps.write),
  };

  const hasV2Mastery = isValidMastery(raw.mastery);
  let mastery: MasteryLevel = hasV2Mastery ? raw.mastery! : 'unseen';
  let legacyListenPassed = Boolean(raw.legacyListenPassed);
  let lastObservation = typeof raw.lastObservation === 'string' ? raw.lastObservation : def.lastObservation;
  const lastPracticedAt = typeof raw.lastPracticedAt === 'number' ? raw.lastPracticedAt : 0;
  const firstSeenAt =
    typeof raw.firstSeenAt === 'number' && raw.firstSeenAt > 0
      ? raw.firstSeenAt
      : lastPracticedAt;

  if (!hasV2Mastery) {
    if (raw.independent) {
      // 旧版 independent 来自听音5选1一次通过，保守迁移为 prompted 避免夸大
      mastery = 'prompted';
      legacyListenPassed = true;
      lastObservation = '旧版听音选字通过，建议做无提示独立认读复核';
    } else if (raw.guided || stepsDone.find || stepsDone.write) {
      mastery = 'prompted';
      lastObservation = '已做过基础练习，建议进一步独立认读';
    } else if (raw.seen || stepsDone.play || stepsDone.look) {
      mastery = 'introduced';
      lastObservation = '已初步接触，尚需巩固认读';
    }
  }

  const completedTaskTypes: TaskRecordType[] = Array.isArray(raw.completedTaskTypes)
    ? Array.from(new Set(raw.completedTaskTypes))
    : [
        ...(stepsDone.play ? (['play'] as TaskRecordType[]) : []),
        ...(stepsDone.look ? (['look'] as TaskRecordType[]) : []),
        ...(stepsDone.find ? (['listen_find'] as TaskRecordType[]) : []),
        ...(stepsDone.write ? (['write_optional'] as TaskRecordType[]) : []),
      ];

  const reviewIntervalDays =
    typeof raw.reviewIntervalDays === 'number' && raw.reviewIntervalDays > 0
      ? raw.reviewIntervalDays
      : 1;
  const nextReviewAt =
    typeof raw.nextReviewAt === 'number' && raw.nextReviewAt > 0
      ? raw.nextReviewAt
      : mastery !== 'unseen' && lastPracticedAt > 0
      ? lastPracticedAt + reviewIntervalDays * DAY_MS
      : 0;

  return {
    ...def,
    ...raw,
    seen: Boolean(raw.seen) || mastery !== 'unseen',
    guided: Boolean(raw.guided) || MASTERY_META[mastery].order >= MASTERY_META.prompted.order,
    independent: MASTERY_META[mastery].order >= MASTERY_META.independent_read.order,
    stepsDone,
    learnCount: typeof raw.learnCount === 'number' ? raw.learnCount : 0,
    findMistakes: typeof raw.findMistakes === 'number' ? raw.findMistakes : 0,
    lastPracticedAt,
    mastery,
    firstSeenAt,
    lastReviewedAt: typeof raw.lastReviewedAt === 'number' ? raw.lastReviewedAt : 0,
    nextReviewAt,
    reviewIntervalDays,
    completedTaskTypes,
    usedHintCount: typeof raw.usedHintCount === 'number' ? raw.usedHintCount : 0,
    independentReadCount: typeof raw.independentReadCount === 'number' ? raw.independentReadCount : 0,
    independentReadFailCount: typeof raw.independentReadFailCount === 'number' ? raw.independentReadFailCount : 0,
    comprehensionPassCount: typeof raw.comprehensionPassCount === 'number' ? raw.comprehensionPassCount : 0,
    comprehensionFailCount: typeof raw.comprehensionFailCount === 'number' ? raw.comprehensionFailCount : 0,
    transferPassCount: typeof raw.transferPassCount === 'number' ? raw.transferPassCount : 0,
    transferFailCount: typeof raw.transferFailCount === 'number' ? raw.transferFailCount : 0,
    delayedRetentionCount: typeof raw.delayedRetentionCount === 'number' ? raw.delayedRetentionCount : 0,
    delayedRetentionFailCount: typeof raw.delayedRetentionFailCount === 'number' ? raw.delayedRetentionFailCount : 0,
    consecutiveMisses: typeof raw.consecutiveMisses === 'number' ? raw.consecutiveMisses : 0,
    writingPracticed: Boolean(raw.writingPracticed) || stepsDone.write,
    legacyListenPassed,
    lastObservation,
  };
}

function createDefaultState(): SaveState {
  return {
    version: 3,
    chars: {},
    claimedRegionChests: {},
    claimedReviewChests: {},
    chestDropStreak: 0,
    collectedDinos: [],
    completedStories: [],
    metDinos: [],
    builtLandmarks: {},
    seenUnlockedRoutes: [],
    recentEvents: [],
    license: { unlocked: false },
    settings: {
      voiceEnabled: true,
      sfxEnabled: true,
      bgmEnabled: false,
      unlockAllRegions: false,
      eyeCareMinutes: 12,
    },
  };
}

function nextLongerInterval(currentDays: number): number {
  for (const d of CANDIDATE_INTERVALS) {
    if (d > currentDays) return d;
  }
  return CANDIDATE_INTERVALS[CANDIDATE_INTERVALS.length - 1];
}

function promoteMastery(current: MasteryLevel, target: MasteryLevel): MasteryLevel {
  return MASTERY_META[target].order > MASTERY_META[current].order ? target : current;
}

export interface ObservationInput {
  taskType: TaskRecordType;
  /** 是否在无语音、无明显选项提示下独立完成 */
  independent: boolean;
  /** 本次是否使用了语音重听/字形线索/选项提示 */
  usedHint: boolean;
  /** 是否属于间隔复习环节 */
  isReview?: boolean;
  /** 本次观察简短说明 */
  note: string;
}

class StorageService {
  private state: SaveState;
  private listeners = new Set<() => void>();

  constructor() {
    this.state = this.load();
  }

  private load(): SaveState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      const def = createDefaultState();
      const rawEyeCare = parsed.settings?.eyeCareMinutes;
      const eyeCareMinutes: EyeCareInterval =
        rawEyeCare === 0 || rawEyeCare === 10 || rawEyeCare === 12 || rawEyeCare === 15
          ? rawEyeCare
          : def.settings.eyeCareMinutes;

      const migratedChars: Record<string, CharProgress> = {};
      if (parsed.chars && typeof parsed.chars === 'object') {
        for (const [ch, val] of Object.entries(parsed.chars)) {
          migratedChars[ch] = migrateCharProgress(val);
        }
      }

      return {
        ...def,
        version: 3,
        chars: migratedChars,
        claimedRegionChests: parsed.claimedRegionChests ?? {},
        claimedReviewChests: parsed.claimedReviewChests ?? {},
        chestDropStreak:
          typeof parsed.chestDropStreak === 'number' && parsed.chestDropStreak >= 0
            ? Math.floor(parsed.chestDropStreak)
            : 0,
        collectedDinos: migrateCollectedDinos(parsed.collectedDinos),
        completedStories: Array.isArray(parsed.completedStories)
          ? Array.from(new Set(parsed.completedStories.filter((s): s is string => typeof s === 'string')))
          : [],
        metDinos: Array.isArray(parsed.metDinos)
          ? Array.from(new Set(parsed.metDinos.filter((d): d is string => typeof d === 'string')))
          : [],
        builtLandmarks: parsed.builtLandmarks ?? {},
        seenUnlockedRoutes: Array.isArray(parsed.seenUnlockedRoutes)
          ? Array.from(new Set(parsed.seenUnlockedRoutes.filter((r): r is string => typeof r === 'string')))
          : [],
        recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents.slice(0, 24) : [],
        license: {
          unlocked: Boolean(parsed.license?.unlocked),
          ...(parsed.license?.code ? { code: parsed.license.code } : {}),
          ...(typeof parsed.license?.unlockedAt === 'number'
            ? { unlockedAt: parsed.license.unlockedAt }
            : {}),
        },
        settings: {
          ...def.settings,
          ...(parsed.settings ?? {}),
          eyeCareMinutes,
        },
      };
    } catch {
      return createDefaultState();
    }
  }

  private save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
    this.listeners.forEach((fn) => fn());
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getState(): SaveState {
    return this.state;
  }

  getCharProgress(ch: string): CharProgress {
    return this.state.chars[ch] ?? createDefaultCharProgress();
  }

  getMasteryLevel(ch: string): MasteryLevel {
    return this.getCharProgress(ch).mastery;
  }

  /**
   * 完成一个汉字的核心探索（不再强制要求描红！）：
   * 只要完成基础认读/练习环节（找一找、独立认读或场景迁移），即计入区域探索进度并可解锁宝箱。
   */
  isCharLearned(ch: string): boolean {
    const p = this.getCharProgress(ch);
    return (
      MASTERY_META[p.mastery].order >= MASTERY_META.prompted.order ||
      p.stepsDone.find ||
      p.stepsDone.read ||
      p.stepsDone.transfer
    );
  }

  /**
   * 兼容保留原有 markStepDone 接口（供动动手 / 看一看 / 可选描红调用）
   */
  markStepDone(ch: string, step: 'play' | 'look' | 'find' | 'write', hadMistake = false) {
    if (step === 'play') {
      this.recordObservation(ch, {
        taskType: 'play',
        independent: false,
        usedHint: false,
        note: '完成场景互动发现汉字',
      });
    } else if (step === 'look') {
      this.recordObservation(ch, {
        taskType: 'look',
        independent: false,
        usedHint: false,
        note: '观察字形与生活词语',
      });
    } else if (step === 'find') {
      this.recordObservation(ch, {
        taskType: 'listen_find',
        independent: false,
        usedHint: true, // 听音选字本身含语音提示，绝不误判为无提示独立认读
        note: hadMistake ? '借助线索与听音找字完成' : '听音找字一次选对',
      });
      if (hadMistake) {
        const p = this.getCharProgress(ch);
        p.findMistakes += 1;
        this.save();
      }
    } else if (step === 'write') {
      this.recordObservation(ch, {
        taskType: 'write_optional',
        independent: false,
        usedHint: false,
        note: '完成可选米字格笔顺描红练习',
      });
    }
  }

  /**
   * 核心科学识字观察记录方法：
   * 严格区分「初步认识 / 提示后完成 / 独立认读 / 场景迁移 / 延迟保持」并动态调整间隔复习时间。
   */
  recordObservation(ch: string, input: ObservationInput) {
    const now = Date.now();
    const prev = this.getCharProgress(ch);
    const next: CharProgress = {
      ...prev,
      stepsDone: { ...prev.stepsDone },
      completedTaskTypes: [...prev.completedTaskTypes],
      firstSeenAt: prev.firstSeenAt > 0 ? prev.firstSeenAt : now,
      lastPracticedAt: now,
    };

    if (!next.completedTaskTypes.includes(input.taskType)) {
      next.completedTaskTypes.push(input.taskType);
    }

    if (input.usedHint) {
      next.usedHintCount += 1;
    }

    // 检查是否满足「延迟保持」（距上次练习或复习已隔至少 18 小时，且本次无提示独立认出）
    const prevTouch = Math.max(prev.lastReviewedAt, prev.lastPracticedAt);
    const isDelayedGap = prevTouch > 0 && now - prevTouch >= DELAYED_RETENTION_MIN_MS;

    switch (input.taskType) {
      case 'play':
        next.seen = true;
        next.stepsDone.play = true;
        next.mastery = promoteMastery(next.mastery, 'introduced');
        if (next.nextReviewAt === 0) {
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'look':
        next.seen = true;
        next.stepsDone.look = true;
        next.mastery = promoteMastery(next.mastery, 'introduced');
        if (next.nextReviewAt === 0) {
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'listen_find':
        // 听音选字永远最多记为 prompted（提示后完成），不能单凭选择题判为独立掌握
        next.seen = true;
        next.guided = true;
        next.stepsDone.find = true;
        next.learnCount += 1;
        next.mastery = promoteMastery(next.mastery, 'prompted');
        if (next.nextReviewAt === 0 || next.mastery === 'prompted') {
          next.reviewIntervalDays = 1;
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'comprehension':
        next.seen = true;
        next.stepsDone.play = true;
        next.mastery = promoteMastery(next.mastery, 'introduced');
        if (input.independent && !input.usedHint) {
          next.comprehensionPassCount += 1;
        } else {
          next.comprehensionFailCount += 1;
        }
        if (next.nextReviewAt === 0) {
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'independent_read':
        next.seen = true;
        next.guided = true;
        next.stepsDone.read = true;
        next.learnCount += 1;
        if (input.isReview) {
          next.lastReviewedAt = now;
        }
        if (input.independent && !input.usedHint) {
          next.independentReadCount += 1;
          next.consecutiveMisses = 0;
          next.legacyListenPassed = false;
          if (input.isReview && isDelayedGap) {
            next.delayedRetentionCount += 1;
            next.mastery = promoteMastery(next.mastery, 'retained');
          } else {
            next.mastery = promoteMastery(next.mastery, 'independent_read');
          }
          next.reviewIntervalDays = nextLongerInterval(prev.reviewIntervalDays);
          next.nextReviewAt = now + next.reviewIntervalDays * DAY_MS;
        } else {
          // 需要语音提示或未独立读出 → 诚实记为 prompted，缩短复习间隔
          next.independentReadFailCount += 1;
          if (input.isReview && isDelayedGap) {
            next.delayedRetentionFailCount += 1;
          }
          next.mastery = promoteMastery(next.mastery, 'prompted');
          if (!input.independent) {
            next.consecutiveMisses += 1;
          }
          next.reviewIntervalDays = 1;
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'story_reading':
      case 'context_transfer':
        next.seen = true;
        next.guided = true;
        next.stepsDone.transfer = true;
        next.learnCount += 1;
        if (input.isReview) {
          next.lastReviewedAt = now;
        }
        if (input.independent && !input.usedHint) {
          next.transferPassCount += 1;
          next.consecutiveMisses = 0;
          next.legacyListenPassed = false;
          if (input.isReview && isDelayedGap) {
            next.delayedRetentionCount += 1;
            next.mastery = promoteMastery(next.mastery, 'retained');
          } else {
            next.mastery = promoteMastery(next.mastery, 'transferred');
          }
          next.reviewIntervalDays = nextLongerInterval(prev.reviewIntervalDays);
          next.nextReviewAt = now + next.reviewIntervalDays * DAY_MS;
        } else {
          next.transferFailCount += 1;
          if (input.isReview && isDelayedGap) {
            next.delayedRetentionFailCount += 1;
          }
          next.consecutiveMisses += 1;
          next.mastery = promoteMastery(next.mastery, 'prompted');
          next.reviewIntervalDays = 1;
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'review':
        next.seen = true;
        next.guided = true;
        next.lastReviewedAt = now;
        if (input.independent && !input.usedHint) {
          next.independentReadCount += 1;
          next.consecutiveMisses = 0;
          next.legacyListenPassed = false;
          if (isDelayedGap) {
            next.delayedRetentionCount += 1;
            next.mastery = promoteMastery(next.mastery, 'retained');
          } else {
            next.mastery = promoteMastery(next.mastery, 'independent_read');
          }
          next.reviewIntervalDays = nextLongerInterval(prev.reviewIntervalDays);
          next.nextReviewAt = now + next.reviewIntervalDays * DAY_MS;
        } else {
          next.independentReadFailCount += 1;
          if (isDelayedGap) {
            next.delayedRetentionFailCount += 1;
          }
          next.consecutiveMisses += 1;
          next.mastery = promoteMastery(next.mastery, 'prompted');
          next.reviewIntervalDays = 1;
          next.nextReviewAt = now + DAY_MS;
        }
        break;

      case 'write_optional':
        // 可选描红：只记录练过书写，不改变识字掌握等级、不误判会认字
        next.stepsDone.write = true;
        next.writingPracticed = true;
        break;
    }

    next.independent = MASTERY_META[next.mastery].order >= MASTERY_META.independent_read.order;
    next.lastObservation = input.note;

    this.state.chars[ch] = next;

    // 记录近期真实学习观察事件（排除纯可选描红刷屏，保留有意义的学习进展）
    if (input.taskType !== 'play' && input.taskType !== 'look') {
      const ev: LearningObservationEvent = {
        char: ch,
        taskType: input.taskType,
        resultMastery: next.mastery,
        independent: input.independent && !input.usedHint,
        usedHint: input.usedHint,
        note: input.note,
        at: now,
      };
      this.state.recentEvents = [ev, ...this.state.recentEvents].slice(0, 20);
    }

    this.recomputeLandmarks();
    this.save();
  }

  /**
   * 兼容保留（但不再将听音选字直接标为无提示独立认读，统一走 recordObservation）
   */
  markIndependentRecognition(ch: string, passedCleanly: boolean) {
    this.recordObservation(ch, {
      taskType: 'independent_read',
      independent: passedCleanly,
      usedHint: !passedCleanly,
      isReview: true,
      note: passedCleanly ? '独立认读环节无提示读出' : '独立认读环节借助提示完成',
    });
  }

  /**
   * 获取建议复习汉字列表（基于真实表现与间隔，而非机械倒计时打卡）：
   * 1. 多次未认出（consecutiveMisses >= 2）→ 建议回场景重新理解
   * 2. 场景迁移待巩固（transferFailCount > transferPassCount）→ 建议换场景练习
   * 3. 仍停留在提示后完成 / 初步认识 → 较早安排无提示认读
   * 4. 已到建议复习时间（now >= nextReviewAt）→ 间隔复习观察延迟保持
   */
  getReviewRecommendations(now = Date.now()): ReviewRecommendation[] {
    const recs: ReviewRecommendation[] = [];
    for (const ch of Object.keys(CHARACTERS)) {
      const p = this.state.chars[ch];
      if (!p || p.mastery === 'unseen') continue;

      const msLeft = p.nextReviewAt > 0 ? p.nextReviewAt - now : 0;
      const daysUntilDue = Math.ceil(msLeft / DAY_MS);
      const isDue = p.nextReviewAt > 0 && now >= p.nextReviewAt;

      if (p.consecutiveMisses >= 2) {
        recs.push({
          char: ch,
          reason: 'need_scene_revisit',
          reasonLabel: '多次未认出 · 建议回场景理解',
          priority: 100 + p.consecutiveMisses,
          mastery: p.mastery,
          daysUntilDue,
        });
      } else if (p.transferFailCount > p.transferPassCount) {
        recs.push({
          char: ch,
          reason: 'transfer_needed',
          reasonLabel: '换场景待巩固 · 建议生活语境练习',
          priority: 85,
          mastery: p.mastery,
          daysUntilDue,
        });
      } else if (isDue) {
        recs.push({
          char: ch,
          reason: 'due_spaced_review',
          reasonLabel: `间隔 ${p.reviewIntervalDays} 天到期 · 巩固延迟保持`,
          priority: 75 + Math.min(20, Math.abs(daysUntilDue)),
          mastery: p.mastery,
          daysUntilDue,
        });
      } else if (p.mastery === 'prompted' || p.mastery === 'introduced') {
        recs.push({
          char: ch,
          reason: 'prompt_dependent',
          reasonLabel: p.mastery === 'introduced' ? '初步认识 · 建议尝试认读' : '依赖提示完成 · 建议独立认读',
          priority: 60,
          mastery: p.mastery,
          daysUntilDue,
        });
      }
    }

    return recs.sort((a, b) => b.priority - a.priority);
  }

  getMasterySummary(): Record<MasteryLevel, number> {
    const counts: Record<MasteryLevel, number> = {
      unseen: 0,
      introduced: 0,
      prompted: 0,
      independent_read: 0,
      transferred: 0,
      retained: 0,
    };
    for (const ch of Object.keys(CHARACTERS)) {
      const level = this.getMasteryLevel(ch);
      counts[level] += 1;
    }
    return counts;
  }

  getRecentEvents(limit = 8): LearningObservationEvent[] {
    return this.state.recentEvents.slice(0, limit);
  }

  /** 记录场景探索/恐龙任务/救援中的语义理解表现 */
  recordComprehension(ch: string, passedCleanly: boolean, note: string) {
    this.recordObservation(ch, {
      taskType: 'comprehension',
      independent: passedCleanly,
      usedHint: !passedCleanly,
      note,
    });
  }

  /** 记录绘本阅读中的熟字迁移与理解表现 */
  recordStoryReading(chars: string[], passedCleanly: boolean, bookTitle: string) {
    for (const ch of chars) {
      if (!CHARACTERS[ch]) continue;
      this.recordObservation(ch, {
        taskType: 'story_reading',
        independent: passedCleanly,
        usedHint: !passedCleanly,
        note: `在绘本《${bookTitle}》中${passedCleanly ? '独立认出并理解' : '跟随朗读巩固'}`,
      });
    }
  }

  /** 判断某字当前是否属于「容易遗忘」（将自动在熟悉场景里温柔点亮提示回流） */
  isCharFragile(ch: string): boolean {
    const p = this.state.chars[ch];
    if (!p || p.mastery === 'unseen') return false;
    return (
      p.consecutiveMisses >= 2 ||
      p.delayedRetentionFailCount > p.delayedRetentionCount ||
      (p.transferFailCount >= 2 && p.transferFailCount > p.transferPassCount)
    );
  }

  getFragileChars(): string[] {
    return Object.keys(CHARACTERS).filter((ch) => this.isCharFragile(ch));
  }

  /** 四维科学识字核心指标：独立认读率 / 理解率 / 迁移率 / 延迟保持率 */
  getFourDimMetrics(): FourDimMetrics {
    let irPass = 0;
    let irFail = 0;
    let compPass = 0;
    let compFail = 0;
    let trPass = 0;
    let trFail = 0;
    let retPass = 0;
    let retFail = 0;

    for (const ch of Object.keys(CHARACTERS)) {
      const p = this.state.chars[ch];
      if (!p) continue;
      irPass += p.independentReadCount;
      irFail += p.independentReadFailCount;
      compPass += p.comprehensionPassCount;
      compFail += p.comprehensionFailCount;
      trPass += p.transferPassCount;
      trFail += p.transferFailCount;
      retPass += p.delayedRetentionCount;
      retFail += p.delayedRetentionFailCount;
    }

    const mk = (passed: number, failed: number): FourDimMetricItem => {
      const total = passed + failed;
      return {
        rate: total > 0 ? Math.round((passed / total) * 100) : null,
        passed,
        total,
      };
    };

    return {
      independentRead: mk(irPass, irFail),
      comprehension: mk(compPass, compFail),
      transfer: mk(trPass, trFail),
      retention: mk(retPass, retFail),
      fragileChars: this.getFragileChars(),
    };
  }

  // ==================== 绘本故事、恐龙相遇收藏 ====================

  isStoryCompleted(regionId: RegionId): boolean {
    return this.state.completedStories.includes(regionId);
  }

  getCompletedStories(): string[] {
    return this.state.completedStories;
  }

  markStoryCompleted(regionId: RegionId): void {
    if (!this.state.completedStories.includes(regionId)) {
      this.state.completedStories.push(regionId);
      this.save();
    }
  }

  markDinoMet(dinoId: string) {
    if (!this.state.metDinos.includes(dinoId)) {
      this.state.metDinos.push(dinoId);
      this.save();
    }
  }

  private recomputeLandmarks() {
    for (const region of REGIONS) {
      if (region.chars.every((c) => this.isCharLearned(c))) {
        this.state.builtLandmarks[region.id] = true;
      }
    }
  }

  isLicenseUnlocked(): boolean {
    return Boolean(this.state.license?.unlocked);
  }

  getLicense(): LicenseState {
    return this.state.license ?? { unlocked: false };
  }

  setLicenseUnlocked(code: string) {
    this.state.license = {
      unlocked: true,
      code,
      unlockedAt: Date.now(),
    };
    this.save();
  }

  clearLicense() {
    this.state.license = { unlocked: false };
    this.save();
  }

  isRegionUnlocked(regionId: RegionId): boolean {
    if (!FREE_REGION_IDS.includes(regionId) && !this.isLicenseUnlocked()) {
      return false;
    }
    if (this.state.settings.unlockAllRegions) return true;
    const idx = REGIONS.findIndex((r) => r.id === regionId);
    if (idx <= 0) return true;
    const prevRegion = REGIONS[idx - 1];
    return this.isRegionComplete(prevRegion.id);
  }

  getRegionLearnedCount(regionId: RegionId): number {
    const region = REGIONS.find((r) => r.id === regionId);
    if (!region) return 0;
    return region.chars.filter((c) => this.isCharLearned(c)).length;
  }

  isRegionComplete(regionId: RegionId): boolean {
    const region = REGIONS.find((r) => r.id === regionId);
    if (!region) return false;
    return region.chars.every((c) => this.isCharLearned(c));
  }

  isRegionChestClaimed(regionId: RegionId): boolean {
    return !!this.state.claimedRegionChests[regionId];
  }

  isReviewChestClaimed(regionId: RegionId): boolean {
    return !!this.state.claimedReviewChests[regionId];
  }

  canOpenRegionChest(regionId: RegionId): boolean {
    return this.isRegionComplete(regionId) && !this.isRegionChestClaimed(regionId);
  }

  hasSeenUnlockedRoute(routeKey: string): boolean {
    return this.state.seenUnlockedRoutes.includes(routeKey);
  }

  markUnlockedRouteSeen(routeKey: string) {
    if (!this.state.seenUnlockedRoutes.includes(routeKey)) {
      this.state.seenUnlockedRoutes.push(routeKey);
      this.save();
    }
  }

  claimChestAndDrawDino(
    regionId: RegionId,
    chestType: 'main' | 'review'
  ): { card: DinoCardDef | null; alreadyClaimed: boolean; allCollected: boolean } {
    if (chestType === 'main' && this.state.claimedRegionChests[regionId]) {
      return {
        card: null,
        alreadyClaimed: true,
        allCollected: this.state.collectedDinos.length >= DINO_CARDS.length,
      };
    }
    if (chestType === 'review' && this.state.claimedReviewChests[regionId]) {
      return {
        card: null,
        alreadyClaimed: true,
        allCollected: this.state.collectedDinos.length >= DINO_CARDS.length,
      };
    }

    const pool = DINO_CARDS.filter((d) => !this.state.collectedDinos.includes(d.id));
    if (pool.length === 0) {
      if (chestType === 'main') this.state.claimedRegionChests[regionId] = true;
      else this.state.claimedReviewChests[regionId] = true;
      this.save();
      return { card: null, alreadyClaimed: false, allCollected: true };
    }

    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    let picked = pool[pool.length - 1];
    for (const item of pool) {
      roll -= item.weight;
      if (roll <= 0) {
        picked = item;
        break;
      }
    }

    if (chestType === 'main') this.state.claimedRegionChests[regionId] = true;
    else this.state.claimedReviewChests[regionId] = true;

    this.state.collectedDinos.push(picked.id);
    this.save();

    return {
      card: picked,
      alreadyClaimed: false,
      allCollected: this.state.collectedDinos.length >= DINO_CARDS.length,
    };
  }

  /**
   * 学习过程中随机掉落神秘恐龙宝箱（带伪随机递增保底，不重复抽取未收集恐龙）：
   * - 首张恐龙：第 1 次完成 50% 掉落，第 2 次必掉，让孩子快速获得第一张图鉴惊喜
   * - 日常学字（learn）：连续 0 次未掉 30% -> 1 次未掉 62% -> 2 次未掉 100% 保底（约每学 2 个字掉 1 个）
   * - 巩固复习 / 绘本阅读（review / story）：55% 起步，1 次未掉必掉
   * - 全部 14 只集齐后不再掉落空宝箱
   */
  rollRandomLearningChest(
    source: 'learn' | 'review' | 'story' = 'learn'
  ): { dropped: boolean; card: DinoCardDef | null; allCollected: boolean } {
    const pool = DINO_CARDS.filter((d) => !this.state.collectedDinos.includes(d.id));
    if (pool.length === 0) {
      return { dropped: false, card: null, allCollected: true };
    }

    const streak = this.state.chestDropStreak;
    let dropChance: number;
    if (source === 'review' || source === 'story') {
      dropChance = streak >= 1 ? 1 : 0.55;
    } else if (this.state.collectedDinos.length === 0) {
      dropChance = streak >= 1 ? 1 : 0.5;
    } else if (streak >= 2) {
      dropChance = 1;
    } else if (streak === 1) {
      dropChance = 0.62;
    } else {
      dropChance = 0.3;
    }

    if (Math.random() >= dropChance) {
      this.state.chestDropStreak = streak + 1;
      this.save();
      return { dropped: false, card: null, allCollected: false };
    }

    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    let picked = pool[pool.length - 1];
    for (const item of pool) {
      roll -= item.weight;
      if (roll <= 0) {
        picked = item;
        break;
      }
    }

    this.state.chestDropStreak = 0;
    this.state.collectedDinos.push(picked.id);
    this.save();

    return {
      dropped: true,
      card: picked,
      allCollected: this.state.collectedDinos.length >= DINO_CARDS.length,
    };
  }

  updateSettings(patch: Partial<SaveState['settings']>) {
    this.state.settings = { ...this.state.settings, ...patch };
    this.save();
  }

  resetAll(preserveLicense = true) {
    const prevLicense: LicenseState = preserveLicense
      ? { ...this.getLicense() }
      : { unlocked: false };
    this.state = {
      ...createDefaultState(),
      license: prevLicense,
    };
    this.save();
  }
}

export const storage = new StorageService();
