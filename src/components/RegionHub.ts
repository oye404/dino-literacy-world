import {
  ADVENTURE_MODE_META,
  REGION_ADVENTURE_SCENES,
  type AdventureHotspotDef,
  type EggHideSpot,
  type SceneDinoNpc,
} from '../data/adventureData';
import { REGIONS, type RegionDef, type RegionId } from '../data/gameData';
import { getStoryBookByRegion } from '../data/storyBooks';
import { audio } from '../services/audio';
import { MASTERY_META, storage } from '../services/storage';
import { ReviewSession } from './ReviewSession';

interface DinoEggPalette {
  top: string;
  mid: string;
  bottom: string;
  rim: string;
  spot: string;
  spotSoft: string;
  inner: string;
}

const DINO_EGG_PALETTES: ReadonlyArray<DinoEggPalette> = [
  {
    top: '#fffcf2',
    mid: '#f4e4bc',
    bottom: '#d7ba7d',
    rim: '#8d6d3b',
    spot: '#6b9454',
    spotSoft: '#94b572',
    inner: '#9a7844',
  },
  {
    top: '#f4fff6',
    mid: '#cdebd5',
    bottom: '#8ec8a0',
    rim: '#417a54',
    spot: '#3d8a5b',
    spotSoft: '#6eb888',
    inner: '#558765',
  },
  {
    top: '#fff9ef',
    mid: '#f7dab0',
    bottom: '#deaa6d',
    rim: '#945b27',
    spot: '#c76e38',
    spotSoft: '#e09963',
    inner: '#9e6834',
  },
  {
    top: '#f2fcff',
    mid: '#cbe8f2',
    bottom: '#8ec1d4',
    rim: '#3f768c',
    spot: '#42879e',
    spotSoft: '#73b2c7',
    inner: '#508094',
  },
  {
    top: '#fff7f3',
    mid: '#f5d7cb',
    bottom: '#daa796',
    rim: '#8f594c',
    spot: '#b8685c',
    spotSoft: '#d69083',
    inner: '#966155',
  },
];

interface BiomeCoverPalette {
  moundTop: string;
  moundBottom: string;
  moundStroke: string;
  tuftDark: string;
  tuftMid: string;
  tuftLight: string;
  pebbleA: string;
  pebbleB: string;
  accentDot: string;
}

const BIOME_COVER_PALETTES: Record<RegionId, BiomeCoverPalette> = {
  forest: {
    moundTop: '#8db854',
    moundBottom: '#5a8231',
    moundStroke: '#3d5e1e',
    tuftDark: '#3f732c',
    tuftMid: '#5e9c3e',
    tuftLight: '#8cc456',
    pebbleA: '#a69882',
    pebbleB: '#857863',
    accentDot: '#ffd659',
  },
  volcano: {
    moundTop: '#e3a568',
    moundBottom: '#b86c3b',
    moundStroke: '#7f4421',
    tuftDark: '#6b7e34',
    tuftMid: '#8a9c45',
    tuftLight: '#a9b85c',
    pebbleA: '#c97c52',
    pebbleB: '#9e5834',
    accentDot: '#ffbe66',
  },
  bay: {
    moundTop: '#f5d99d',
    moundBottom: '#d6ae6b',
    moundStroke: '#9c783f',
    tuftDark: '#4f8c46',
    tuftMid: '#72b058',
    tuftLight: '#97cc6e',
    pebbleA: '#e3a3b6',
    pebbleB: '#8cbcd4',
    accentDot: '#fff0c4',
  },
  grassland: {
    moundTop: '#8cc94d',
    moundBottom: '#5c962d',
    moundStroke: '#3f6e1c',
    tuftDark: '#458026',
    tuftMid: '#6ab03a',
    tuftLight: '#97d457',
    pebbleA: '#a89f8d',
    pebbleB: '#877f6e',
    accentDot: '#74c2ff',
  },
  rainbow: {
    moundTop: '#a3dc6d',
    moundBottom: '#6db542',
    moundStroke: '#488227',
    tuftDark: '#4d9636',
    tuftMid: '#73bf4b',
    tuftLight: '#9edd68',
    pebbleA: '#f29eb6',
    pebbleB: '#ffe078',
    accentDot: '#ff82a9',
  },
  tribe: {
    moundTop: '#e6c385',
    moundBottom: '#bd9254',
    moundStroke: '#876332',
    tuftDark: '#4f823c',
    tuftMid: '#6da34e',
    tuftLight: '#94c46a',
    pebbleA: '#b59b82',
    pebbleB: '#8f7965',
    accentDot: '#f7b955',
  },
  starforest: {
    moundTop: '#569c84',
    moundBottom: '#356b5d',
    moundStroke: '#224a42',
    tuftDark: '#265950',
    tuftMid: '#3a7d6d',
    tuftLight: '#5ca892',
    pebbleA: '#5f7687',
    pebbleB: '#445869',
    accentDot: '#fff29c',
  },
};

function renderHideCoverFrontSvg(
  uid: string,
  biome: BiomeCoverPalette,
  hideSpot: EggHideSpot
): string {
  const leafGradA = `egg-leaf-a-${uid}`;
  const leafGradB = `egg-leaf-b-${uid}`;
  const rockGrad = `egg-rock-${uid}`;
  const sandGrad = `egg-sand-${uid}`;

  let layer = '';
  switch (hideSpot) {
    case 'fern':
      layer = `
        <path d="M12 42 C4 28 11 12 27 8 C23 21 28 32 39 43 Z" fill="url(#${leafGradA})"/>
        <path d="M26 44 C24 30 33 18 45 15 C41 26 41 36 46 44 Z" fill="url(#${leafGradB})" opacity="0.95"/>
        <path d="M88 42 C96 29 90 14 75 11 C79 23 74 33 65 43 Z" fill="url(#${leafGradA})"/>
        <path d="M51 44 C53 33 58 26 64 23 C63 32 63 38 64 44 Z" fill="url(#${leafGradB})" opacity="0.9"/>
      `;
      break;
    case 'bush':
      layer = `
        <path d="M14 43 C9 31 16 19 30 16 C28 27 32 35 41 44 Z" fill="url(#${leafGradB})"/>
        <path d="M86 43 C91 31 84 19 70 16 C72 27 68 35 59 44 Z" fill="url(#${leafGradB})"/>
        <path d="M38 45 C40 34 46 27 52 24 C54 33 55 39 55 45 Z" fill="url(#${leafGradA})"/>
        <path d="M56 45 C58 36 63 29 69 27 C68 35 67 40 65 45 Z" fill="url(#${leafGradB})" opacity="0.9"/>
      `;
      break;
    case 'flower':
      layer = `
        <path d="M15 43 C8 31 14 17 28 14 C26 26 30 35 39 44 Z" fill="url(#${leafGradA})"/>
        <path d="M85 43 C92 31 86 17 72 14 C74 26 70 35 61 44 Z" fill="url(#${leafGradA})"/>
        <path d="M41 44 C44 33 50 26 56 24 C57 33 57 39 58 44 Z" fill="url(#${leafGradB})"/>
        <circle cx="30" cy="34" r="4.8" fill="${biome.accentDot}"/>
        <circle cx="30" cy="34" r="1.9" fill="#fff8d6"/>
        <circle cx="69" cy="35" r="4.2" fill="${biome.pebbleA}"/>
        <circle cx="69" cy="35" r="1.7" fill="#fff8d6"/>
        <circle cx="48" cy="40" r="3.4" fill="${biome.accentDot}" opacity="0.92"/>
      `;
      break;
    case 'rock':
      layer = `
        <path d="M21 43 C15 33 18 22 28 19 C26 28 29 35 35 43 Z" fill="url(#${leafGradA})" opacity="0.9"/>
        <path d="M80 43 C86 33 83 22 73 19 C75 28 72 35 66 43 Z" fill="url(#${leafGradB})" opacity="0.88"/>
        <ellipse cx="32" cy="40" rx="13" ry="7.8" fill="url(#${rockGrad})"/>
        <ellipse cx="29" cy="37.4" rx="4.6" ry="1.9" fill="#ffffff" opacity="0.3"/>
        <ellipse cx="66" cy="41.5" rx="11.5" ry="6.8" fill="url(#${rockGrad})"/>
        <ellipse cx="63" cy="39.3" rx="3.8" ry="1.6" fill="#ffffff" opacity="0.26"/>
        <ellipse cx="49" cy="43.5" rx="8.2" ry="4.5" fill="${biome.pebbleB}" opacity="0.92"/>
      `;
      break;
    case 'sand':
      layer = `
        <path d="M12 40 C22 31 38 29 50 30 C62 29 78 31 88 40 C90 46 72 50 50 50 C28 50 10 46 12 40 Z" fill="url(#${sandGrad})"/>
        <ellipse cx="27" cy="41" rx="6.5" ry="3.8" fill="${biome.pebbleA}" opacity="0.86"/>
        <ellipse cx="73" cy="40.5" rx="5.8" ry="3.4" fill="${biome.pebbleB}" opacity="0.82"/>
        <circle cx="62" cy="43" r="2.4" fill="${biome.accentDot}" opacity="0.85"/>
      `;
      break;
    case 'cloud':
      layer = `
        <g opacity="0.95">
          <ellipse cx="30" cy="40" rx="16" ry="9.5" fill="#ffffff"/>
          <ellipse cx="50" cy="38" rx="19" ry="10.5" fill="#ffffff"/>
          <ellipse cx="70" cy="40.5" rx="15" ry="9" fill="#ffffff"/>
          <path d="M14 43 C28 49 72 49 86 43 C84 48 68 51 50 51 C32 51 16 48 14 43 Z" fill="#dff0ff" opacity="0.72"/>
        </g>
      `;
      break;
    case 'hollow':
    default:
      layer = `
        <ellipse cx="50" cy="42" rx="30" ry="8.5" fill="rgba(26, 18, 10, 0.42)"/>
        <path d="M20 43 C15 33 19 23 28 20 C27 29 30 36 36 43 Z" fill="url(#${leafGradA})" opacity="0.86"/>
        <ellipse cx="71" cy="41.5" rx="9" ry="5.2" fill="url(#${rockGrad})" opacity="0.9"/>
        <ellipse cx="33" cy="43" rx="7" ry="4.2" fill="${biome.pebbleB}" opacity="0.85"/>
      `;
      break;
  }

  return `
    <svg class="egg-cover-front-svg hide-${hideSpot}" viewBox="0 0 100 52" aria-hidden="true">
      <defs>
        <linearGradient id="${leafGradA}" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stop-color="${biome.tuftLight}"/>
          <stop offset="65%" stop-color="${biome.tuftMid}"/>
          <stop offset="100%" stop-color="${biome.tuftDark}"/>
        </linearGradient>
        <linearGradient id="${leafGradB}" x1="30%" y1="0%" x2="70%" y2="100%">
          <stop offset="0%" stop-color="${biome.tuftLight}"/>
          <stop offset="100%" stop-color="${biome.tuftMid}"/>
        </linearGradient>
        <radialGradient id="${rockGrad}" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stop-color="${biome.pebbleA}"/>
          <stop offset="100%" stop-color="${biome.pebbleB}"/>
        </radialGradient>
        <linearGradient id="${sandGrad}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${biome.moundTop}" stop-opacity="0.96"/>
          <stop offset="65%" stop-color="${biome.moundBottom}" stop-opacity="0.86"/>
          <stop offset="100%" stop-color="${biome.moundBottom}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${layer}
    </svg>
  `;
}

function renderIntactDinoEggSvg(uid: string, palette: DinoEggPalette): string {
  const gradId = `dino-egg-grad-${uid}`;
  const clipId = `dino-egg-clip-${uid}`;
  return `
    <svg class="egg-shell-svg" viewBox="0 0 80 96" aria-hidden="true">
      <defs>
        <radialGradient id="${gradId}" cx="33%" cy="25%" r="74%" fx="29%" fy="20%">
          <stop offset="0%" stop-color="${palette.top}"/>
          <stop offset="52%" stop-color="${palette.mid}"/>
          <stop offset="92%" stop-color="${palette.bottom}"/>
          <stop offset="100%" stop-color="${palette.inner}"/>
        </radialGradient>
        <clipPath id="${clipId}">
          <path d="M40 8 C58 8 70 30 70 55 C70 76 58 89 40 89 C22 89 10 76 10 55 C10 30 22 8 40 8 Z"/>
        </clipPath>
      </defs>
      <path d="M40 8 C58 8 70 30 70 55 C70 76 58 89 40 89 C22 89 10 76 10 55 C10 30 22 8 40 8 Z"
        fill="url(#${gradId})" stroke="${palette.rim}" stroke-opacity="0.32" stroke-width="1.4"/>
      <g clip-path="url(#${clipId})">
        <ellipse cx="26" cy="31" rx="8.5" ry="6.2" transform="rotate(-24 26 31)" fill="${palette.spot}" opacity="0.58"/>
        <ellipse cx="55" cy="43" rx="9.5" ry="7" transform="rotate(20 55 43)" fill="${palette.spot}" opacity="0.52"/>
        <ellipse cx="32" cy="60" rx="7.5" ry="5.5" transform="rotate(14 32 60)" fill="${palette.spotSoft}" opacity="0.58"/>
        <circle cx="48" cy="23" r="4.5" fill="${palette.spotSoft}" opacity="0.54"/>
        <circle cx="20" cy="48" r="3.8" fill="${palette.spot}" opacity="0.45"/>
        <circle cx="57" cy="66" r="5" fill="${palette.spot}" opacity="0.42"/>
        <ellipse cx="40" cy="89" rx="34" ry="18" fill="${palette.rim}" opacity="0.26"/>
      </g>
      <path d="M24 22 C27 16 33 13 38 13 C33 18 29 24 27 30 C25 28 23 25 24 22 Z" fill="#ffffff" opacity="0.72"/>
      <circle cx="22.5" cy="35" r="2.2" fill="#ffffff" opacity="0.55"/>
      <path class="egg-mystery-crack" d="M46 29 L51 34 L48 39 L53 43" fill="none" stroke="${palette.rim}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.42"/>
    </svg>
  `;
}

function renderHatchedShellSvg(uid: string, palette: DinoEggPalette): string {
  const gradId = `dino-egg-hatched-${uid}`;
  const clipId = `dino-egg-hatched-clip-${uid}`;
  return `
    <svg class="egg-hatched-svg" viewBox="0 0 92 66" aria-hidden="true">
      <defs>
        <radialGradient id="${gradId}" cx="34%" cy="30%" r="76%">
          <stop offset="0%" stop-color="${palette.top}"/>
          <stop offset="56%" stop-color="${palette.mid}"/>
          <stop offset="100%" stop-color="${palette.bottom}"/>
        </radialGradient>
        <clipPath id="${clipId}">
          <path d="M14 24 L25 32 L34 22 L46 33 L58 22 L67 31 L78 23 C79 44 67 58 46 58 C25 58 13 44 14 24 Z"/>
        </clipPath>
      </defs>
      <path d="M14 24 L26 16 L39 22 L53 15 L66 21 L78 23 L70 34 L22 34 Z"
        fill="${palette.inner}" opacity="0.88"/>
      <path d="M14 24 L25 32 L34 22 L46 33 L58 22 L67 31 L78 23 C79 44 67 58 46 58 C25 58 13 44 14 24 Z"
        fill="url(#${gradId})" stroke="${palette.rim}" stroke-opacity="0.34" stroke-width="1.4" stroke-linejoin="round"/>
      <g clip-path="url(#${clipId})">
        <ellipse cx="29" cy="42" rx="7" ry="5" transform="rotate(-14 29 42)" fill="${palette.spot}" opacity="0.54"/>
        <ellipse cx="62" cy="40" rx="8" ry="5.5" transform="rotate(18 62 40)" fill="${palette.spot}" opacity="0.5"/>
        <circle cx="46" cy="48" r="4.5" fill="${palette.spotSoft}" opacity="0.54"/>
        <ellipse cx="46" cy="59" rx="32" ry="12" fill="${palette.rim}" opacity="0.22"/>
      </g>
      <path d="M77 48 L85 43 L90 50 L82 56 Z" fill="${palette.mid}" stroke="${palette.rim}" stroke-opacity="0.3" stroke-width="1.2" stroke-linejoin="round"/>
    </svg>
  `;
}

function renderEggHotspot(
  spot: AdventureHotspotDef,
  idx: number,
  regionId: RegionId,
  biome: BiomeCoverPalette
): string {
  const learned = storage.isCharLearned(spot.char);
  const fragile = storage.isCharFragile(spot.char);
  const mastery = storage.getMasteryLevel(spot.char);
  const modeMeta = ADVENTURE_MODE_META[spot.mode];
  const palette = DINO_EGG_PALETTES[idx % DINO_EGG_PALETTES.length];
  const uid = `${regionId}-${idx}`;
  const hideSpot: EggHideSpot = spot.hideSpot ?? 'bush';
  const stateClass = fragile ? 'is-fragile' : learned ? 'is-restored' : 'is-undiscovered';
  const tiltDeg = spot.eggTiltDeg ?? (idx % 2 === 0 ? -8 : 8);
  const rawScale =
    spot.eggScale ?? Math.max(0.62, Math.min(0.92, 0.56 + ((spot.yPct - 35) / 50) * 0.34));
  const depthScale = learned ? Math.max(0.76, rawScale) : rawScale;
  const animDelay = (idx * 1.35).toFixed(2);
  const ariaLabel = learned
    ? `已孵化的恐龙蛋 · ${spot.char}字 · ${MASTERY_META[mastery].shortLabel}`
    : `隐藏在画面里的恐龙蛋 · ${spot.propLabel} · ${modeMeta.badge}`;

  return `
    <button
      type="button"
      class="adventure-hotspot dino-egg-hotspot ${stateClass} biome-${regionId} hide-spot-${hideSpot}"
      data-char="${spot.char}"
      style="left: ${spot.xPct}%; top: ${spot.yPct}%; --egg-tilt: ${tiltDeg}deg; --egg-scale: ${depthScale.toFixed(3)}; --egg-delay: ${animDelay}s;"
      aria-label="${ariaLabel}"
    >
      <span class="egg-ground-shadow" aria-hidden="true"></span>
      <span class="hotspot-aura egg-glow-aura" aria-hidden="true"></span>

      <span class="egg-visual-stack">
        ${
          learned
            ? `
          <span class="egg-hatched-nest">
            <span class="egg-hatched-char-badge">
              <span class="hotspot-char kaiti-font">${spot.char}</span>
            </span>
            ${renderHatchedShellSvg(uid, palette)}
          </span>
        `
            : `
          <span class="egg-body-wrap">
            ${renderIntactDinoEggSvg(uid, palette)}
            <span class="egg-secret-glint" aria-hidden="true">✦</span>
          </span>
        `
        }

        ${renderHideCoverFrontSvg(uid, biome, hideSpot)}
      </span>

      ${
        fragile
          ? `<span class="hotspot-label-pill egg-status-pill is-fragile-pill">🥚 再探一次</span>`
          : learned
          ? `<span class="hotspot-label-pill egg-status-pill is-hover-status">${MASTERY_META[mastery].shortLabel}</span>`
          : `<span class="hotspot-label-pill egg-hover-clue" aria-hidden="true">🥚 发现恐龙蛋</span>`
      }
    </button>
  `;
}

export class RegionHub {
  private container: HTMLElement;
  private region: RegionDef;
  private activeReview: ReviewSession | null = null;
  private onBack: () => void;
  private onSelectChar: (ch: string, mode?: 'adventure' | 'write') => void;
  private onOpenChest: (regionId: RegionId, chestType: 'main' | 'review') => void;
  private onTryRandomChest: (source: 'review', label: string) => void;
  private onOpenAlbum: () => void;
  private onOpenStory: (regionId: RegionId) => void;
  private bubbleTimer: number | null = null;
  private discoverTimer: number | null = null;
  private sceneResizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    regionId: RegionId,
    callbacks: {
      onBack: () => void;
      onSelectChar: (ch: string, mode?: 'adventure' | 'write') => void;
      onOpenChest: (regionId: RegionId, chestType: 'main' | 'review') => void;
      onTryRandomChest: (source: 'review', label: string) => void;
      onOpenAlbum: () => void;
      onOpenStory: (regionId: RegionId) => void;
    }
  ) {
    this.container = container;
    this.region = REGIONS.find((r) => r.id === regionId)!;
    this.onBack = callbacks.onBack;
    this.onSelectChar = callbacks.onSelectChar;
    this.onOpenChest = callbacks.onOpenChest;
    this.onTryRandomChest = callbacks.onTryRandomChest;
    this.onOpenAlbum = callbacks.onOpenAlbum;
    this.onOpenStory = callbacks.onOpenStory;
    this.render();
  }

  public destroy() {
    if (this.bubbleTimer !== null) {
      window.clearTimeout(this.bubbleTimer);
      this.bubbleTimer = null;
    }
    if (this.discoverTimer !== null) {
      window.clearTimeout(this.discoverTimer);
      this.discoverTimer = null;
    }
    if (this.sceneResizeObserver) {
      this.sceneResizeObserver.disconnect();
      this.sceneResizeObserver = null;
    }
    this.activeReview?.destroy();
    this.activeReview = null;
  }

  public render(announceVoice = false) {
    this.destroy();

    const sceneDef = REGION_ADVENTURE_SCENES[this.region.id];
    const storyBook = getStoryBookByRegion(this.region.id);
    const learnedCount = storage.getRegionLearnedCount(this.region.id);
    const allLearned = learnedCount >= this.region.chars.length;
    const storyCompleted = storage.isStoryCompleted(this.region.id);

    const firstNpc = sceneDef.npcs[0];
    const biomePalette = BIOME_COVER_PALETTES[this.region.id];
    const fragileInRegion = this.region.chars.filter((c) => storage.isCharFragile(c));
    const guideSpeech =
      fragileInRegion.length > 0
        ? `🦕 小恐龙想再和你一起探索「${fragileInRegion[0]}」字，点点地面发光的恐龙蛋吧！`
        : allLearned && !storyCompleted
        ? `📖 太棒啦！快打开《${storyBook.title}》读一读本区的恐龙绘本故事吧！`
        : firstNpc.greeting;

    this.container.innerHTML = `
      <div class="region-hub-screen adventure-world-screen" style="background-image: url('${this.region.bgAsset}')">
        <!-- Image-locked interactive exploration layer (coordinates match exact artwork %) -->
        <main class="adventure-world-stage" id="adventure-world-stage">
          <div class="adventure-scene-canvas" id="adventure-scene-canvas">
            <img
              src="${this.region.bgAsset}"
              alt="${sceneDef.habitatTag}"
              class="adventure-scene-bg"
              id="adventure-scene-bg"
              draggable="false"
            />
            <div class="adventure-scene-atmosphere"></div>

            <!-- Ambient floating energy particles -->
            <span class="adv-ambient-sparkle s1" aria-hidden="true">✨</span>
            <span class="adv-ambient-sparkle s2" aria-hidden="true">🌿</span>
            <span class="adv-ambient-sparkle s3" aria-hidden="true">✨</span>

            <!-- Roaming / Interactive Chinese Dinosaur NPCs -->
            ${sceneDef.npcs
              .map(
                (npc, idx) => `
              <button
                type="button"
                class="scene-dino-npc facing-${npc.facing}"
                data-npc-idx="${idx}"
                style="left: ${npc.xPct}%; top: ${npc.yPct}%; --dino-size: ${npc.sizePx}px;"
                aria-label="点击认识${npc.name}"
              >
                <span class="scene-dino-shadow" aria-hidden="true"></span>
                <img src="${npc.asset}" alt="${npc.name}" class="scene-dino-img" />
                <span class="scene-dino-tag">${npc.name}</span>
              </button>
            `
              )
              .join('')}

            <!-- 5 Hidden Dinosaur Egg Hotspots tucked into natural artwork spots -->
            ${sceneDef.hotspots
              .map((spot, idx) => renderEggHotspot(spot, idx, this.region.id, biomePalette))
              .join('')}
          </div>
        </main>

        <!-- Clean Kid-Friendly Top Bar -->
        <header class="region-topbar adventure-world-topbar">
          <button class="round-nav-btn" id="region-back-btn" aria-label="返回中国恐龙地图">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>

          <div class="region-title-pill adventure-region-pill" style="--accent: ${this.region.accentColor}">
            <span class="region-title-name">${sceneDef.habitatTag}</span>
            <span class="region-title-count">✨ 能量 ${learnedCount} / 5</span>
          </div>

          <div class="region-top-actions">
            ${
              learnedCount > 0
                ? `<button class="round-nav-btn trace-corner-btn" id="region-trace-btn" title="小恐龙描字画板" aria-label="小恐龙描字画板">
                    <span>✏️</span>
                  </button>`
                : ''
            }
          </div>
        </header>

        <!-- Floating Dino Companion Speech Banner -->
        <div class="adventure-bottom-dock">
          <div class="adventure-dino-toast" id="adventure-dino-toast" role="status">
            <span class="toast-speaker-badge">🦕</span>
            <span class="toast-text" id="adventure-toast-text">${guideSpeech}</span>
          </div>

          ${
            allLearned
              ? `<div class="adventure-dock-actions">
                  <button type="button" class="dock-review-pill" id="region-review-btn">
                    <span>🐾</span>
                    <span>跨场景巩固</span>
                  </button>
                </div>`
              : ''
          }
        </div>

        <!-- Optional Free-Trace Picker Popover (hidden by default) -->
        <div class="trace-picker-popover hidden" id="trace-picker-popover">
          <div class="trace-picker-head">
            <span>✏️ 选一个已发现的字自由描一描</span>
            <button type="button" class="trace-picker-close" id="trace-picker-close">✕</button>
          </div>
          <div class="trace-picker-grid">
            ${this.region.chars
              .map((ch) => {
                const unlocked = storage.isCharLearned(ch);
                return `
                  <button type="button" class="trace-pick-btn kaiti-font ${unlocked ? '' : 'is-locked'}" data-trace-char="${ch}" ${unlocked ? '' : 'disabled'}>
                    ${ch}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    const screenEl = this.container.querySelector('.adventure-world-screen') as HTMLElement | null;
    const canvasEl = this.container.querySelector('#adventure-scene-canvas') as HTMLElement | null;
    const bgImg = this.container.querySelector('#adventure-scene-bg') as HTMLImageElement | null;

    const syncSceneCanvas = () => {
      if (!screenEl || !canvasEl) return;
      if (window.innerWidth <= 720) {
        canvasEl.style.width = '';
        canvasEl.style.height = '';
        canvasEl.style.left = '';
        canvasEl.style.top = '';
        return;
      }
      const cw = screenEl.clientWidth;
      const ch = screenEl.clientHeight;
      if (!cw || !ch) return;
      const imgRatio =
        bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0
          ? bgImg.naturalWidth / bgImg.naturalHeight
          : 16 / 9;
      const boxRatio = cw / ch;
      let w: number;
      let h: number;
      if (boxRatio > imgRatio) {
        w = cw;
        h = cw / imgRatio;
      } else {
        h = ch;
        w = ch * imgRatio;
      }
      canvasEl.style.width = `${w}px`;
      canvasEl.style.height = `${h}px`;
      canvasEl.style.left = `${(cw - w) / 2}px`;
      canvasEl.style.top = `${(ch - h) / 2}px`;
    };

    syncSceneCanvas();
    if (bgImg) {
      bgImg.addEventListener('load', syncSceneCanvas, { once: true });
    }
    if (screenEl && typeof ResizeObserver !== 'undefined') {
      this.sceneResizeObserver = new ResizeObserver(syncSceneCanvas);
      this.sceneResizeObserver.observe(screenEl);
    }

    const toastEl = this.container.querySelector('#adventure-dino-toast') as HTMLElement;
    const toastTextEl = this.container.querySelector('#adventure-toast-text') as HTMLElement;

    const showToast = (msg: string, highlight = false) => {
      toastTextEl.textContent = msg;
      toastEl.classList.remove('pop-pulse', 'is-highlight');
      void toastEl.offsetWidth;
      toastEl.classList.add('pop-pulse');
      if (highlight) toastEl.classList.add('is-highlight');
    };

    this.container.querySelector('#region-back-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.onBack();
    });

    // Optional trace board popover (never interrupts main adventure!)
    const traceBtn = this.container.querySelector('#region-trace-btn');
    const tracePopover = this.container.querySelector('#trace-picker-popover');
    traceBtn?.addEventListener('click', () => {
      audio.sfxPop(1.0);
      tracePopover?.classList.toggle('hidden');
    });
    this.container.querySelector('#trace-picker-close')?.addEventListener('click', () => {
      tracePopover?.classList.add('hidden');
    });
    this.container.querySelectorAll<HTMLButtonElement>('[data-trace-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.traceChar!;
        audio.sfxPageFlip();
        this.onSelectChar(ch, 'write');
      });
    });

    // Interactive Dinosaur NPCs in the scene (玩法一：点恐龙认识恐龙与科普)
    this.container.querySelectorAll<HTMLButtonElement>('.scene-dino-npc').forEach((btn) => {
      btn.addEventListener('click', () => {
        const npc: SceneDinoNpc | undefined = sceneDef.npcs[Number(btn.dataset.npcIdx)];
        if (!npc) return;
        btn.classList.remove('is-hopping');
        void btn.offsetWidth;
        btn.classList.add('is-hopping');
        audio.sfxPop(1.12);
        storage.markDinoMet(npc.id);
        showToast(`🦕 ${npc.name}（${npc.title}）：${npc.scienceTip}`, true);
        audio.playVoice(npc.voiceId);
      });
    });

    // 5 Hidden Ground Dinosaur Egg Hotspots
    let isLaunchingHotspot = false;
    this.container.querySelectorAll<HTMLButtonElement>('.adventure-hotspot').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isLaunchingHotspot) return;
        const ch = btn.dataset.char!;
        const isUndiscovered = btn.classList.contains('is-undiscovered');
        if (isUndiscovered) {
          isLaunchingHotspot = true;
          btn.classList.add('is-discovering');
          audio.sfxPop(1.16);
          showToast('🥚 哇！发现了一颗隐藏在地上的恐龙蛋，快看看里面藏着什么字！', true);
          this.discoverTimer = window.setTimeout(() => {
            this.discoverTimer = null;
            this.onSelectChar(ch, 'adventure');
          }, 240);
        } else {
          audio.sfxPop(1.08);
          this.onSelectChar(ch, 'adventure');
        }
      });
    });

    // Review Challenge
    this.container.querySelector('#region-review-btn')?.addEventListener('click', () => {
      audio.sfxPageFlip();
      this.startRegionReview();
    });

    if (announceVoice) {
      audio.playVoice(this.region.introVoiceId);
    }
  }

  private startRegionReview() {
    this.activeReview?.destroy();
    this.activeReview = new ReviewSession(this.container, {
      title: `${this.region.name} · 跨场景认读`,
      chars: [...this.region.chars],
      regionId: this.region.id,
      onExit: (completedAll) => {
        this.activeReview = null;
        this.render(false);
        if (completedAll) {
          this.onTryRandomChest('review', '跨场景巩固');
        }
      },
    });
  }
}
