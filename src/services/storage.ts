import { DINO_CARDS, FREE_REGION_IDS, REGIONS, type DinoCardDef, type RegionId } from '../data/gameData';

export type MasteryLevel = 'unseen' | 'seen' | 'guided' | 'independent';
export type EyeCareInterval = 0 | 10 | 12 | 15;

export interface CharProgress {
  /** Completed 动动手 or 看一看 */
  seen: boolean;
  /** Completed 找一找 + 描一描 (even with hints/retries) */
  guided: boolean;
  /** Recognized on first try in an out-of-context independent review */
  independent: boolean;
  stepsDone: {
    play: boolean;
    look: boolean;
    find: boolean;
    write: boolean;
  };
  learnCount: number;
  findMistakes: number;
  lastPracticedAt: number;
}

export interface LicenseState {
  unlocked: boolean;
  code?: string;
  unlockedAt?: number;
}

export interface SaveState {
  version: number;
  chars: Record<string, CharProgress>;
  /** Claimed region main chests (keyed by regionId) - never double granted */
  claimedRegionChests: Record<string, boolean>;
  /** Claimed region independent-review bonus chests */
  claimedReviewChests: Record<string, boolean>;
  /** Collected dinosaur card IDs (unique, no duplicates) */
  collectedDinos: string[];
  /** Regions where permanent landmark is built (all 5 chars learned) */
  builtLandmarks: Record<string, boolean>;
  /** Progressive map route segments whose unlock reveal animation has already been shown */
  seenUnlockedRoutes: string[];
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

/**
 * Backward-compatible migration from legacy global dinosaur IDs to the 14 real Chinese dinosaur IDs
 * so existing players never lose collected encyclopedia cards after upgrading.
 */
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
    stepsDone: { play: false, look: false, find: false, write: false },
    learnCount: 0,
    findMistakes: 0,
    lastPracticedAt: 0,
  };
}

function createDefaultState(): SaveState {
  return {
    version: 1,
    chars: {},
    claimedRegionChests: {},
    claimedReviewChests: {},
    collectedDinos: [],
    builtLandmarks: {},
    seenUnlockedRoutes: [],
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
      return {
        ...def,
        ...parsed,
        chars: parsed.chars ?? {},
        claimedRegionChests: parsed.claimedRegionChests ?? {},
        claimedReviewChests: parsed.claimedReviewChests ?? {},
        collectedDinos: migrateCollectedDinos(parsed.collectedDinos),
        builtLandmarks: parsed.builtLandmarks ?? {},
        seenUnlockedRoutes: Array.isArray(parsed.seenUnlockedRoutes)
          ? Array.from(new Set(parsed.seenUnlockedRoutes.filter((r): r is string => typeof r === 'string')))
          : [],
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
    const p = this.getCharProgress(ch);
    if (p.independent) return 'independent';
    if (p.guided) return 'guided';
    if (p.seen) return 'seen';
    return 'unseen';
  }

  isCharLearned(ch: string): boolean {
    const p = this.getCharProgress(ch);
    return p.guided || (p.stepsDone.find && p.stepsDone.write);
  }

  markStepDone(ch: string, step: 'play' | 'look' | 'find' | 'write', hadMistake = false) {
    const prev = this.getCharProgress(ch);
    const next: CharProgress = {
      ...prev,
      stepsDone: { ...prev.stepsDone, [step]: true },
      lastPracticedAt: Date.now(),
    };
    if (step === 'play' || step === 'look') {
      next.seen = true;
    }
    if (step === 'find' && hadMistake) {
      next.findMistakes += 1;
    }
    if (step === 'write') {
      next.seen = true;
      next.guided = true;
      next.learnCount += 1;
    }
    this.state.chars[ch] = next;
    this.recomputeLandmarks();
    this.save();
  }

  markIndependentRecognition(ch: string, passedCleanly: boolean) {
    const prev = this.getCharProgress(ch);
    const next: CharProgress = {
      ...prev,
      seen: true,
      guided: true,
      independent: prev.independent || passedCleanly,
      lastPracticedAt: Date.now(),
    };
    this.state.chars[ch] = next;
    this.save();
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

  /**
   * Weighted random draw among uncollected dinosaurs ONLY (never duplicates).
   * Records chest as claimed permanently so refreshing/relearning never duplicates.
   */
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
