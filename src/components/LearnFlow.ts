import HanziWriter from 'hanzi-writer';
import {
  ADVENTURE_MODE_META,
  REGION_ADVENTURE_SCENES,
  type AdventureHotspotDef,
} from '../data/adventureData';
import { CHARACTERS, REGIONS, getCharPhotoAsset, type CharacterDef } from '../data/gameData';
import { CHAR_LITERACY_META } from '../data/literacyMeta';
import { OFFLINE_STROKE_DATA } from '../data/strokeData';
import { renderPropSvg } from '../data/propArt';
import { audio } from '../services/audio';
import { storage } from '../services/storage';
import { PlayStage } from './PlayStage';

export type LearnStep = 'adventure' | 'play' | 'look' | 'find' | 'read' | 'write';

const ADVENTURE_TRAIL: Array<{ key: LearnStep; label: string; icon: string }> = [
  { key: 'adventure', label: '探险发现', icon: '🧭' },
  { key: 'find', label: '彩绘孵蛋', icon: '🥚' },
  { key: 'read', label: '读出咒语', icon: '🗣️' },
  { key: 'write', label: '写一写', icon: '✏️' },
];

const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮'];

const LOOK_COMPANION_DINOS: Record<string, string> = {
  forest: './assets/dinos/dino-huayangosaurus.webp',
  volcano: './assets/dinos/dino-lufengosaurus.webp',
  bay: './assets/dinos/dino-shantungosaurus.webp',
  grassland: './assets/dinos/dino-psittacosaurus.webp',
  rainbow: './assets/dinos/dino-microraptor.webp',
  tribe: './assets/dinos/dino-guanlong.webp',
  starforest: './assets/dinos/dino-beibeilong.webp',
};

const HATCH_DINO_INFO: Record<string, { name: string; asset: string }> = {
  forest: { name: '太白华阳龙', asset: LOOK_COMPANION_DINOS.forest },
  volcano: { name: '禄丰龙', asset: LOOK_COMPANION_DINOS.volcano },
  bay: { name: '山东龙', asset: LOOK_COMPANION_DINOS.bay },
  grassland: { name: '鹦鹉嘴龙', asset: LOOK_COMPANION_DINOS.grassland },
  rainbow: { name: '小盗龙', asset: LOOK_COMPANION_DINOS.rainbow },
  tribe: { name: '五彩冠龙', asset: LOOK_COMPANION_DINOS.tribe },
  starforest: { name: '中华贝贝龙', asset: LOOK_COMPANION_DINOS.starforest },
};

const DEFAULT_COMPANION_DINO = './assets/dinos/dino-mamenchisaurus.webp';

function getLookCompanionDino(regionId: string): string {
  return LOOK_COMPANION_DINOS[regionId] ?? DEFAULT_COMPANION_DINO;
}

function getHatchDinoInfo(regionId: string): { name: string; asset: string } {
  return HATCH_DINO_INFO[regionId] ?? { name: '马门溪龙', asset: DEFAULT_COMPANION_DINO };
}

function getTheaterInitialEmotion(hotspot: AdventureHotspotDef): { icon: string; hint: string } {
  if (hotspot.mode === 'treasure') {
    return { icon: '🎁', hint: '点 2 下发光的宝箱，看看里面藏着什么字！' };
  }
  if (hotspot.mode === 'explore') {
    return { icon: '✨', hint: '点一点发光的地方，唤醒汉字能量吧！' };
  }
  const line = hotspot.dinoLine;
  if (/渴|溪水/.test(line)) return { icon: '🥵', hint: '快点下面清清的东西喂给我喝吧～' };
  if (/肚子|吃|嫩/.test(line)) return { icon: '😋', hint: '快点下面小恐龙最爱吃的宝贝吧～' };
  if (/冷|石灯|温暖/.test(line)) return { icon: '🥶', hint: '选出能带来温暖和光明的宝贝吧～' };
  if (/挡|大石/.test(line)) return { icon: '😮', hint: '选出挡路的东西，一起把它推开吧～' };
  if (/飞|树梢|降落|滑翔/.test(line)) return { icon: '🧭', hint: '选出正确的方向帮小恐龙吧～' };
  if (/石门|卡住/.test(line)) return { icon: '😮', hint: '选出大恐龙能稳稳穿过的通道吧～' };
  if (/风车/.test(line)) return { icon: '🌬️', hint: '选出能吹动风车呼呼转的自然朋友吧～' };
  if (/洒水|小雨/.test(line)) return { icon: '🌦️', hint: '选出能给草原洒水的好帮手吧～' };
  if (/红|彩虹/.test(line)) return { icon: '🎨', hint: '点一点下面红彤彤的宝贝吧～' };
  if (/击掌|拍手/.test(line)) return { icon: '🤗', hint: '选出用来和恐龙击掌的小部位吧～' };
  if (/跳石|跨/.test(line)) return { icon: '🦶', hint: '选出帮小伙伴迈步过溪流的好帮手吧～' };
  if (/星果|飞快/.test(line)) return { icon: '⚡', hint: '选出跑得飞快的小伙伴来帮忙吧～' };
  if (/躲猫猫/.test(line)) return { icon: '🔍', hint: '找找草丛里躲猫猫的小朋友吧～' };
  if (/白毛衣|小角/.test(line)) return { icon: '🐑', hint: '选出下面穿着白毛衣的小朋友吧～' };
  return { icon: '✨', hint: '点一点下面最合适的道具帮帮恐龙吧～' };
}

type CrayonKey = 'green' | 'orange' | 'blue' | 'pink';

interface CrayonOption {
  key: CrayonKey;
  label: string;
  eggClass: string;
  miniClass: string;
  dotClass: string;
  orbColor: string;
}

const EGG_CRAYONS: ReadonlyArray<CrayonOption> = [
  { key: 'green', label: '嫩草绿', eggClass: 'colored-green', miniClass: 'lit-green', dotClass: 'pe-crayon-green', orbColor: '#66d98a' },
  { key: 'orange', label: '蜜糖橙', eggClass: 'colored-orange', miniClass: 'lit-orange', dotClass: 'pe-crayon-orange', orbColor: '#ffb347' },
  { key: 'blue', label: '天空蓝', eggClass: 'colored-blue', miniClass: 'lit-blue', dotClass: 'pe-crayon-blue', orbColor: '#69c2f7' },
  { key: 'pink', label: '樱花粉', eggClass: 'colored-pink', miniClass: 'lit-pink', dotClass: 'pe-crayon-pink', orbColor: '#ff90ba' },
];

const EGG_TARGET_COUNT = 6;
const EGG_TOTAL_COUNT = 16;

/** Desktop / iPad radial layout around the central giant egg (percentage centers) */
const EGG_RING_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  // Row 0: top 4
  { x: 22, y: 12.5 },
  { x: 36.5, y: 10.5 },
  { x: 63.5, y: 10.5 },
  { x: 78, y: 12.5 },
  // Row 1: upper-mid 4
  { x: 10, y: 35 },
  { x: 24.5, y: 36 },
  { x: 75.5, y: 36 },
  { x: 90, y: 35 },
  // Row 2: lower-mid 4
  { x: 10, y: 64 },
  { x: 24.5, y: 65 },
  { x: 75.5, y: 65 },
  { x: 90, y: 64 },
  // Row 3: bottom 4
  { x: 22, y: 87 },
  { x: 36.5, y: 89 },
  { x: 63.5, y: 89 },
  { x: 78, y: 87 },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface EggSlotItem {
  char: string;
  isTarget: boolean;
}

/**
 * 构建 16 枚恐龙蛋池：6 枚目标字蛋 + 10 枚真实形近/关联干扰蛋。
 * 优先从 CHAR_LITERACY_META[char].relatedChars 与 charDef.distractors 选取，
 * 不足再从同区域及字库补充，确保不混入目标字本身，并在左右两侧均衡随机分布。
 */
function buildEggPracticePool(charDef: CharacterDef): EggSlotItem[] {
  const distractorNeeded = EGG_TOTAL_COUNT - EGG_TARGET_COUNT;
  const meta = CHAR_LITERACY_META[charDef.char];
  const distractors: string[] = [];

  const tryAdd = (ch: string) => {
    if (distractors.length >= distractorNeeded) return;
    if (ch && ch !== charDef.char && CHARACTERS[ch] && !distractors.includes(ch)) {
      distractors.push(ch);
    }
  };

  if (meta) {
    meta.relatedChars.forEach(tryAdd);
  }
  charDef.distractors.forEach(tryAdd);

  const region = REGIONS.find((r) => r.id === charDef.regionId);
  if (region) {
    shuffle(region.chars).forEach(tryAdd);
  }

  shuffle(Object.keys(CHARACTERS)).forEach(tryAdd);

  // Balance 3 target eggs on the left 8 slots and 3 target eggs on the right 8 slots
  const leftSlots = shuffle([0, 1, 4, 5, 8, 9, 12, 13]);
  const rightSlots = shuffle([2, 3, 6, 7, 10, 11, 14, 15]);
  const targetSlotSet = new Set<number>([...leftSlots.slice(0, 3), ...rightSlots.slice(0, 3)]);
  const shuffledDistractors = shuffle(distractors);

  let dIdx = 0;
  return Array.from({ length: EGG_TOTAL_COUNT }, (_, idx) => {
    if (targetSlotSet.has(idx)) {
      return { char: charDef.char, isTarget: true };
    }
    const ch = shuffledDistractors[dIdx++] ?? '大';
    return { char: ch, isTarget: false };
  });
}

export class LearnFlow {
  private container: HTMLElement;
  private charDef: CharacterDef;
  private currentStep: LearnStep = 'adventure';
  private traceOnlyMode = false;
  private playStage: PlayStage | null = null;
  private writer: HanziWriter | null = null;
  private writeRunId = 0;
  private cleanupWriteResize: (() => void) | null = null;
  private onExit: (completedAll: boolean) => void;
  private timers: number[] = [];
  private replayTheaterVoice: (() => void) | null = null;

  constructor(
    container: HTMLElement,
    charKey: string,
    onExit: (completedAll: boolean) => void,
    options?: { initialStep?: 'adventure' | 'write' }
  ) {
    this.container = container;
    this.charDef = CHARACTERS[charKey];
    this.onExit = onExit;
    this.traceOnlyMode = options?.initialStep === 'write';
    this.renderShell();
    this.goToStep(this.traceOnlyMode ? 'write' : 'adventure');
  }

  private clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
  }

  private addTimer(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    this.timers.push(id);
  }

  private getHotspotDef(): AdventureHotspotDef | undefined {
    const scene = REGION_ADVENTURE_SCENES[this.charDef.regionId];
    return scene?.hotspots.find((h) => h.char === this.charDef.char);
  }

  private renderShell() {
    const hotspot = this.getHotspotDef();
    const modeMeta = hotspot ? ADVENTURE_MODE_META[hotspot.mode] : ADVENTURE_MODE_META.explore;

    this.container.innerHTML = `
      <div class="learn-flow-screen adventure-flow-screen">
        <header class="learn-topbar adventure-topbar">
          <button class="round-nav-btn" id="learn-back-btn" aria-label="返回探险场景">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>

          ${
            this.traceOnlyMode
              ? `<div class="trace-board-title-pill">✏️ 小恐龙描字画板 · <strong class="kaiti-font">${this.charDef.char}</strong></div>`
              : `<nav class="adventure-trail-pills" aria-label="探险进度">
                  ${ADVENTURE_TRAIL.map(
                    (s, idx) => `
                    <button class="adventure-trail-pill" data-step="${s.key}" data-idx="${idx}">
                      <span class="trail-icon">${s.icon}</span>
                      <span class="trail-label">${s.label}</span>
                    </button>
                  `
                  ).join('<span class="trail-connector" aria-hidden="true"></span>')}
                </nav>`
          }

          <div class="adventure-topbar-right">
            <div class="adventure-mode-chip" style="background:${modeMeta.bg}; color:${modeMeta.color};">
              <span>${this.traceOnlyMode ? '✏️' : modeMeta.icon}</span>
              <span>${this.traceOnlyMode ? '自由画板' : modeMeta.badge}</span>
            </div>
            <button type="button" class="theater-voice-fab" id="theater-voice-btn" aria-label="再听一次语音">
              <span aria-hidden="true">🔊</span>
              <span>再听一次</span>
            </button>
            <button type="button" class="wc-return-scene-btn" id="wc-return-scene-btn" aria-label="回探险场景">
              <span>回探险场景</span>
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </header>

        <main class="learn-body" id="learn-body"></main>

        <footer class="learn-footer" id="learn-footer"></footer>
      </div>
    `;

    this.container.querySelector('#learn-back-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.destroy();
      this.onExit(storage.isCharLearned(this.charDef.char));
    });

    this.container.querySelector('#wc-return-scene-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.destroy();
      this.onExit(storage.isCharLearned(this.charDef.char));
    });

    this.container.querySelectorAll<HTMLButtonElement>('.adventure-trail-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = btn.dataset.step as LearnStep;
        if (step !== this.currentStep) {
          audio.sfxPageFlip();
          this.goToStep(step);
        }
      });
    });

    const voiceFab = this.container.querySelector('#theater-voice-btn') as HTMLButtonElement | null;
    voiceFab?.addEventListener('click', () => {
      voiceFab.classList.remove('is-pulsing');
      void voiceFab.offsetWidth;
      voiceFab.classList.add('is-pulsing');
      this.replayTheaterVoice?.();
    });
  }

  private updateStepPills() {
    const normalizedStep: LearnStep =
      this.currentStep === 'play' || this.currentStep === 'look' ? 'adventure' : this.currentStep;
    const curIdx = ADVENTURE_TRAIL.findIndex((s) => s.key === normalizedStep);
    this.container.querySelectorAll<HTMLButtonElement>('.adventure-trail-pill').forEach((btn, idx) => {
      btn.classList.toggle('active', idx === curIdx);
      btn.classList.toggle('done', curIdx >= 0 && idx < curIdx);
    });
  }

  private setFooterActions(
    buttons: Array<{ id: string; label: string; variant?: 'primary' | 'secondary'; onClick: () => void }>
  ) {
    const footer = this.container.querySelector('#learn-footer') as HTMLElement;
    if (buttons.length === 0) {
      footer.innerHTML = '';
      return;
    }
    footer.innerHTML = `
      <div class="learn-footer-actions">
        ${buttons
          .map(
            (b) => `
          <button class="${b.variant === 'secondary' ? 'secondary-next-btn' : 'big-next-btn'} pop-in" id="${b.id}">
            <span>${b.label}</span>
          </button>
        `
          )
          .join('')}
      </div>
    `;
    buttons.forEach((b) => {
      footer.querySelector(`#${b.id}`)?.addEventListener('click', () => {
        audio.stopVoice();
        audio.sfxPageFlip();
        b.onClick();
      });
    });
  }

  private setFooterNext(label: string, onClick: () => void, visible = true) {
    if (!visible) {
      this.setFooterActions([]);
      return;
    }
    this.setFooterActions([{ id: 'learn-next-btn', label: `${label} ›`, variant: 'primary', onClick }]);
  }

  private goToStep(step: LearnStep) {
    this.writeRunId += 1;
    this.clearTimers();
    this.cleanupWriteResize?.();
    this.cleanupWriteResize = null;
    this.playStage?.destroy();
    this.playStage = null;
    this.writer?.cancelQuiz();
    this.writer = null;
    audio.stopVoice();

    this.currentStep = step;
    this.replayTheaterVoice = null;
    this.updateStepPills();

    const screenEl = this.container.querySelector('.learn-flow-screen');
    screenEl?.classList.toggle('is-theater-mode', step === 'adventure');
    screenEl?.classList.toggle('is-write-mode', step === 'write');

    const body = this.container.querySelector('#learn-body') as HTMLElement;
    body.innerHTML = '';
    this.setFooterActions([]);

    if (step === 'adventure') this.mountAdventureDiscovery(body);
    else if (step === 'play') this.mountPlay(body);
    else if (step === 'look') this.mountLook(body);
    else if (step === 'find') this.mountFindAndTransfer(body);
    else if (step === 'read') this.mountIndependentRead(body);
    else if (step === 'write') this.mountOptionalWrite(body);
  }

  private spawnTheaterFloatingHearts(host: HTMLElement, symbols = ['💛', '✨', '⭐', '💛', '✨']) {
    symbols.forEach((sym, idx) => {
      const el = document.createElement('span');
      el.className = 'theater-float-heart';
      el.textContent = sym;
      const offsetX = -46 + idx * 24 + (Math.random() * 14 - 7);
      el.style.setProperty('--hx', `${offsetX.toFixed(0)}px`);
      el.style.animationDelay = `${(idx * 0.09).toFixed(2)}s`;
      host.appendChild(el);
      this.addTimer(() => el.remove(), 1450);
    });
  }

  private spawnTheaterChestBurst(host: HTMLElement) {
    const symbols = ['✨', '⭐', '🌟', '💛', '✨', '⭐', '💫', '✨'];
    symbols.forEach((sym, idx) => {
      const angle = (Math.PI * 2 * idx) / symbols.length;
      const dist = 84 + (idx % 2) * 34;
      const el = document.createElement('span');
      el.className = 'theater-burst-spark';
      el.textContent = sym;
      el.style.setProperty('--bx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      el.style.setProperty('--by', `${(Math.sin(angle) * dist - 14).toFixed(1)}px`);
      host.appendChild(el);
      this.addTimer(() => el.remove(), 950);
    });
  }

  private renderTheaterRevealOrbMarkup(wordsText: string): string {
    return `
      <div class="theater-reveal-orb hidden" id="theater-reveal-orb" role="region" aria-live="polite">
        <span class="theater-orb-pill">✨ 发现汉字能量</span>
        <button type="button" class="theater-orb-char-btn kaiti-font" id="theater-orb-btn" aria-label="点击听「${this.charDef.char}」字读音">
          <span class="theater-orb-glyph">${this.charDef.char}</span>
          <span class="theater-orb-sound-chip" aria-hidden="true">🔊</span>
        </button>
        <div class="theater-orb-py">${this.charDef.pinyin} · ${wordsText}</div>
      </div>
    `;
  }

  private renderTheaterNextCtaMarkup(): string {
    return `
      <div class="theater-cta-bar hidden" id="theater-cta-bar">
        <button type="button" class="theater-next-egg-btn" id="theater-next-egg-btn">
          <span>🥚 去给恐龙蛋涂色</span>
          <span class="theater-next-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    `;
  }

  /**
   * STEP 1 (方案 A · 全屏 3D 绘本剧场实景互动):
   * 彻底移除遮挡美景的白底答题盒，全幅展现当前省份 3D 史前场景、活态 3D 恐龙主角与立体手绘 SVG 道具，
   * 统一覆盖 4 种探险事件（恐龙探索 / 恐龙任务 / 汉字寻宝 / 恐龙救援），唤醒晶莹汉字能量球后直达「彩绘孵蛋」。
   */
  private mountAdventureDiscovery(body: HTMLElement) {
    const hotspot = this.getHotspotDef();
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    const companionDino = getLookCompanionDino(region.id);
    const hatchInfo = getHatchDinoInfo(region.id);
    const wordsText = this.charDef.word.replace(/、/g, ' · ');
    const mode = hotspot?.mode ?? 'explore';
    const modeMeta = ADVENTURE_MODE_META[mode];
    const initEmo = hotspot ? getTheaterInitialEmotion(hotspot) : { icon: '✨', hint: '点一点发光的地方，发现汉字秘密吧！' };

    const bindDinoBounce = (dinoBtn: HTMLElement | null, dinoImg: HTMLElement | null, heartsHost: HTMLElement | null) => {
      dinoBtn?.addEventListener('click', () => {
        audio.sfxDinoChirp();
        if (dinoImg) {
          dinoImg.classList.remove('is-tapped-hop');
          void dinoImg.offsetWidth;
          dinoImg.classList.add('is-tapped-hop');
          this.addTimer(() => dinoImg.classList.remove('is-tapped-hop'), 620);
        }
        if (heartsHost) {
          this.spawnTheaterFloatingHearts(heartsHost, ['✨', '💛']);
        }
      });
    };

    const bindOrbAndCta = () => {
      const orbBtn = body.querySelector('#theater-orb-btn') as HTMLButtonElement | null;
      orbBtn?.addEventListener('click', () => {
        audio.sfxPop(1.06);
        orbBtn.classList.remove('is-speaking');
        void orbBtn.offsetWidth;
        orbBtn.classList.add('is-speaking');
        audio.playVoice(`char_${this.charDef.id}_look`).finally(() => {
          orbBtn.classList.remove('is-speaking');
        });
      });

      const nextBtn = body.querySelector('#theater-next-egg-btn') as HTMLButtonElement | null;
      nextBtn?.addEventListener('click', () => {
        audio.stopVoice();
        audio.sfxPageFlip();
        this.goToStep('find');
      });
    };

    // ==================== 玩法一：恐龙探索（全屏 3D 剧场包裹 PlayStage + 统一能量球收尾） ====================
    if (!hotspot || hotspot.mode === 'explore') {
      let exploreDone = false;

      body.innerHTML = `
        <div class="theater-stage theater-mode-explore" style="background-image: url('${region.bgAsset}')">
          <div class="theater-vignette" aria-hidden="true"></div>

          <div class="theater-explore-play-slot" id="theater-explore-play-slot"></div>

          <div class="theater-explore-companion" id="theater-explore-companion">
            <div class="theater-emotion-cloud theater-explore-cloud" id="theater-emotion-cloud">
              <div class="theater-emotion-badge" id="theater-emo-badge">${initEmo.icon}</div>
              <div class="theater-emotion-text" id="theater-speech">
                ${hotspot?.dinoLine ?? this.charDef.playHint}
                <small>${initEmo.hint}</small>
              </div>
            </div>
            <button type="button" class="theater-dino-tap-wrap" id="theater-dino-btn" aria-label="点一点${hatchInfo.name}">
              <div class="theater-dino-hearts" id="theater-dino-hearts" aria-hidden="true"></div>
              <div class="theater-dino-shadow" aria-hidden="true"></div>
              <img class="theater-dino-img" id="theater-dino-img" src="${companionDino}" alt="${hatchInfo.name}" />
            </button>
          </div>

          ${this.renderTheaterRevealOrbMarkup(wordsText)}
          ${this.renderTheaterNextCtaMarkup()}
        </div>
      `;

      const playSlot = body.querySelector('#theater-explore-play-slot') as HTMLElement;
      const dinoBtn = body.querySelector('#theater-dino-btn') as HTMLElement;
      const dinoImg = body.querySelector('#theater-dino-img') as HTMLElement;
      const heartsHost = body.querySelector('#theater-dino-hearts') as HTMLElement;
      const emoBadge = body.querySelector('#theater-emo-badge') as HTMLElement;
      const speechEl = body.querySelector('#theater-speech') as HTMLElement;
      const cloudEl = body.querySelector('#theater-emotion-cloud') as HTMLElement;
      const revealOrb = body.querySelector('#theater-reveal-orb') as HTMLElement;
      const ctaBar = body.querySelector('#theater-cta-bar') as HTMLElement;
      const stageEl = body.querySelector('.theater-stage') as HTMLElement;

      bindDinoBounce(dinoBtn, dinoImg, heartsHost);
      bindOrbAndCta();

      this.replayTheaterVoice = () => {
        audio.playVoice(exploreDone ? `char_${this.charDef.id}_play_done` : `char_${this.charDef.id}_play_hint`);
      };

      this.playStage = new PlayStage(playSlot, this.charDef, () => {
        if (exploreDone) return;
        exploreDone = true;
        storage.markStepDone(this.charDef.char, 'play');
        storage.markStepDone(this.charDef.char, 'look');
        storage.recordComprehension(this.charDef.char, true, '在恐龙探索场景中发现并理解汉字');

        stageEl.classList.add('is-solved');
        playSlot.classList.add('is-explore-done');
        dinoImg.classList.add('is-happy');
        emoBadge.textContent = '💛';
        cloudEl.classList.add('is-happy');
        speechEl.innerHTML = `${hotspot?.successLine ?? this.charDef.playCompleteText}<small>点一点发光汉字，听听字音和组词吧！</small>`;
        this.spawnTheaterFloatingHearts(heartsHost);

        revealOrb.classList.remove('hidden');
        revealOrb.classList.add('is-awakening');
        ctaBar.classList.remove('hidden');
        ctaBar.classList.add('is-rising');
      });
      return;
    }

    // ==================== 玩法三：汉字寻宝（全屏 3D 剧场发光立体木宝箱点 2 下炸开） ====================
    if (hotspot.mode === 'treasure') {
      let taps = 0;
      let opened = false;

      body.innerHTML = `
        <div class="theater-stage theater-mode-treasure" style="background-image: url('${region.bgAsset}')">
          <div class="theater-vignette" aria-hidden="true"></div>

          <div class="theater-dino-actor">
            <div class="theater-emotion-cloud" id="theater-emotion-cloud">
              <div class="theater-emotion-badge" id="theater-emo-badge">${initEmo.icon}</div>
              <div class="theater-emotion-text" id="theater-speech">
                ${hotspot.dinoLine}
                <small>${initEmo.hint}</small>
              </div>
            </div>
            <button type="button" class="theater-dino-tap-wrap" id="theater-dino-btn" aria-label="点一点${hatchInfo.name}">
              <div class="theater-dino-hearts" id="theater-dino-hearts" aria-hidden="true"></div>
              <div class="theater-dino-shadow" aria-hidden="true"></div>
              <img class="theater-dino-img" id="theater-dino-img" src="${companionDino}" alt="${hatchInfo.name}" />
            </button>
          </div>

          <div class="theater-treasure-spot" id="theater-treasure-spot">
            <div class="theater-chest-burst" id="theater-chest-burst" aria-hidden="true"></div>
            <button type="button" class="theater-chest-btn" id="theater-chest-btn" aria-label="点 2 下打开汉字宝箱">
              <span class="theater-chest-aura" aria-hidden="true"></span>
              <span class="theater-chest-art">${renderPropSvg('🎁', 124)}</span>
              <span class="theater-chest-hint" id="theater-chest-hint">点 2 下打开宝箱！</span>
            </button>
          </div>

          ${this.renderTheaterRevealOrbMarkup(wordsText)}
          ${this.renderTheaterNextCtaMarkup()}
        </div>
      `;

      const stageEl = body.querySelector('.theater-stage') as HTMLElement;
      const dinoBtn = body.querySelector('#theater-dino-btn') as HTMLElement;
      const dinoImg = body.querySelector('#theater-dino-img') as HTMLElement;
      const heartsHost = body.querySelector('#theater-dino-hearts') as HTMLElement;
      const emoBadge = body.querySelector('#theater-emo-badge') as HTMLElement;
      const speechEl = body.querySelector('#theater-speech') as HTMLElement;
      const cloudEl = body.querySelector('#theater-emotion-cloud') as HTMLElement;
      const chestBtn = body.querySelector('#theater-chest-btn') as HTMLButtonElement;
      const chestHint = body.querySelector('#theater-chest-hint') as HTMLElement;
      const chestBurst = body.querySelector('#theater-chest-burst') as HTMLElement;
      const revealOrb = body.querySelector('#theater-reveal-orb') as HTMLElement;
      const ctaBar = body.querySelector('#theater-cta-bar') as HTMLElement;

      bindDinoBounce(dinoBtn, dinoImg, heartsHost);
      bindOrbAndCta();

      this.replayTheaterVoice = () => {
        audio.playVoice(opened ? `char_${this.charDef.id}_play_done` : `char_${this.charDef.id}_play_hint`);
      };
      audio.playVoice(`char_${this.charDef.id}_play_hint`);

      chestBtn.addEventListener('click', () => {
        if (opened) return;
        taps += 1;
        chestBtn.classList.remove('is-shaking');
        void chestBtn.offsetWidth;
        chestBtn.classList.add('is-shaking');

        if (taps < 2) {
          audio.sfxEggCrack(0.5);
          chestBtn.classList.add('is-cracking');
          chestHint.textContent = '再点 1 下，宝箱就要打开啦！';
          emoBadge.textContent = '✨';
          return;
        }

        opened = true;
        audio.sfxChestOpen();
        stageEl.classList.add('is-solved');
        chestBtn.classList.add('is-opened');
        this.spawnTheaterChestBurst(chestBurst);

        dinoImg.classList.add('is-happy');
        emoBadge.textContent = '💛';
        cloudEl.classList.add('is-happy');
        speechEl.innerHTML = `${hotspot.successLine}<small>点一点发光汉字，听听字音和组词吧！</small>`;
        this.spawnTheaterFloatingHearts(heartsHost);

        revealOrb.classList.remove('hidden');
        revealOrb.classList.add('is-awakening');
        ctaBar.classList.remove('hidden');
        ctaBar.classList.add('is-rising');

        storage.markStepDone(this.charDef.char, 'play');
        storage.markStepDone(this.charDef.char, 'look');
        storage.recordComprehension(this.charDef.char, true, '打开汉字宝箱发现并认识目标字');
        audio.playVoice(`char_${this.charDef.id}_play_done`);
      });
      return;
    }

    // ==================== 玩法二（恐龙任务）& 玩法四（恐龙救援）：全屏 3D 剧场 + 底部立体黏土道具卡 ====================
    const choices = shuffle([...(hotspot.sceneChoices ?? [])]);
    let solved = false;
    let hadWrong = false;

    body.innerHTML = `
      <div class="theater-stage theater-mode-${hotspot.mode}" style="background-image: url('${region.bgAsset}')">
        <div class="theater-vignette" aria-hidden="true"></div>

        <!-- 左侧大号活态 3D 恐龙主角 + 情绪气泡 -->
        <div class="theater-dino-actor">
          <div class="theater-emotion-cloud" id="theater-emotion-cloud">
            <div class="theater-emotion-badge" id="theater-emo-badge">${initEmo.icon}</div>
            <div class="theater-emotion-text" id="theater-speech">
              ${hotspot.dinoLine}
              <small>${initEmo.hint}</small>
            </div>
          </div>
          <button type="button" class="theater-dino-tap-wrap" id="theater-dino-btn" aria-label="点一点${hatchInfo.name}">
            <div class="theater-dino-hearts" id="theater-dino-hearts" aria-hidden="true"></div>
            <div class="theater-dino-shadow" aria-hidden="true"></div>
            <img class="theater-dino-img" id="theater-dino-img" src="${companionDino}" alt="${hatchInfo.name}" />
          </button>
        </div>

        <!-- 右上方轻盈闪亮的场景能量呼应点 -->
        <div class="theater-scene-callout" id="theater-scene-callout" aria-hidden="true">
          <div class="theater-callout-ring">
            <span class="theater-callout-spark">✨</span>
            ${renderPropSvg(hotspot.propEmoji, 58)}
          </div>
          <div class="theater-callout-tag">✨ ${hotspot.propLabel}里藏着汉字能量</div>
        </div>

        <!-- 成功后右上方原地幻化展开的晶莹汉字能量球 -->
        ${this.renderTheaterRevealOrbMarkup(wordsText)}

        <!-- 底部草地直接悬浮的 3 张立体 3D 黏土大道具卡 + 成功后绿胶囊 CTA -->
        <div class="theater-bottom-dock" id="theater-bottom-dock">
          <div class="theater-prop-dock" id="theater-prop-dock">
            ${choices
              .map(
                (c, i) => `
              <button type="button" class="theater-prop-card" data-idx="${i}">
                <span class="theater-prop-art">${renderPropSvg(c.emoji, 84)}</span>
                <span class="theater-prop-label">${c.label}</span>
              </button>
            `
              )
              .join('')}
          </div>
          ${this.renderTheaterNextCtaMarkup()}
        </div>
      </div>
    `;

    const stageEl = body.querySelector('.theater-stage') as HTMLElement;
    const dinoBtn = body.querySelector('#theater-dino-btn') as HTMLElement;
    const dinoImg = body.querySelector('#theater-dino-img') as HTMLElement;
    const heartsHost = body.querySelector('#theater-dino-hearts') as HTMLElement;
    const emoBadge = body.querySelector('#theater-emo-badge') as HTMLElement;
    const speechEl = body.querySelector('#theater-speech') as HTMLElement;
    const cloudEl = body.querySelector('#theater-emotion-cloud') as HTMLElement;
    const calloutEl = body.querySelector('#theater-scene-callout') as HTMLElement;
    const propDock = body.querySelector('#theater-prop-dock') as HTMLElement;
    const revealOrb = body.querySelector('#theater-reveal-orb') as HTMLElement;
    const ctaBar = body.querySelector('#theater-cta-bar') as HTMLElement;

    bindDinoBounce(dinoBtn, dinoImg, heartsHost);
    bindOrbAndCta();

    this.replayTheaterVoice = () => {
      if (!solved) {
        emoBadge.textContent = initEmo.icon;
        cloudEl.classList.remove('is-nudge');
        speechEl.innerHTML = `${hotspot.dinoLine}<small>${initEmo.hint}</small>`;
      }
      audio.playVoice(solved ? `char_${this.charDef.id}_play_done` : `char_${this.charDef.id}_play_hint`);
    };
    audio.playVoice(`char_${this.charDef.id}_play_hint`);

    propDock.querySelectorAll<HTMLButtonElement>('.theater-prop-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solved) return;
        const choice = choices[Number(btn.dataset.idx)];
        if (!choice) return;

        if (choice.correct) {
          solved = true;
          stageEl.classList.add('is-solved');
          propDock.classList.add('is-solved');
          btn.classList.add('is-correct');
          propDock.querySelectorAll<HTMLButtonElement>('.theater-prop-card').forEach((other) => {
            if (other !== btn) other.classList.add('is-dim');
          });

          dinoImg.classList.add('is-happy');
          emoBadge.textContent = '💛';
          cloudEl.classList.add('is-happy');
          speechEl.innerHTML = `${hotspot.successLine}<small>点一点发光汉字，听听字音和组词吧！</small>`;
          this.spawnTheaterFloatingHearts(heartsHost);

          calloutEl.classList.add('is-morphing-out');
          revealOrb.classList.remove('hidden');
          revealOrb.classList.add('is-awakening');
          ctaBar.classList.remove('hidden');
          ctaBar.classList.add('is-rising');

          audio.sfxCorrect();
          audio.playVoice(`char_${this.charDef.id}_play_done`);

          storage.markStepDone(this.charDef.char, 'play');
          storage.markStepDone(this.charDef.char, 'look');
          storage.recordComprehension(
            this.charDef.char,
            !hadWrong,
            hadWrong
              ? `在「${modeMeta.badge}」中尝试后理解词义`
              : `在「${modeMeta.badge}」中一次准确理解字义`
          );
        } else {
          hadWrong = true;
          btn.classList.remove('is-wobble');
          void btn.offsetWidth;
          btn.classList.add('is-wobble');
          audio.sfxGentleNudge();
          emoBadge.textContent = '🤔';
          cloudEl.classList.remove('is-nudge');
          void cloudEl.offsetWidth;
          cloudEl.classList.add('is-nudge');
          speechEl.innerHTML = `${choice.feedback}<small>没关系，再试试看别的小道具吧～</small>`;
        }
      });
    });
  }

  /** STEP 1 (legacy direct play): 动动手 — 从真实事物/恐龙场景发现汉字 */
  private mountPlay(body: HTMLElement) {
    this.playStage = new PlayStage(body, this.charDef, () => {
      storage.markStepDone(this.charDef.char, 'play');
      this.setFooterNext('认识汉字能量', () => this.goToStep('look'), true);
    });
  }

  /** STEP 2: 看一看 — 建立字音、字形、字义、生活联系与合理字际关联 */
  private mountLook(body: HTMLElement) {
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    const companionDino = getLookCompanionDino(region.id);

    body.innerHTML = `
      <div class="look-stage">
        <div class="look-picture-card" style="background-image: url('${region.bgAsset}')">
          <div class="look-pictograph-badge">${this.charDef.char}</div>
          <img class="look-dino-buddy" src="${companionDino}" alt="中国恐龙伙伴" />
        </div>

        <div class="look-char-card">
          <div class="look-pinyin">${this.charDef.pinyin}</div>
          <div class="look-hanzi kaiti-font">${this.charDef.char}</div>
          <div class="look-words">${this.charDef.word.replace(/、/g, ' · ')}</div>
          <button class="big-speaker-btn" id="look-speak-btn" aria-label="听读音">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
              <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
              <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
            </svg>
            <span>听一听</span>
          </button>
        </div>
      </div>
    `;

    const speakBtn = body.querySelector('#look-speak-btn') as HTMLButtonElement;
    const playLookVoice = () => {
      speakBtn.classList.add('speaking');
      audio.playVoice(`char_${this.charDef.id}_look`).finally(() => {
        speakBtn.classList.remove('speaking');
      });
    };

    speakBtn.addEventListener('click', playLookVoice);
    playLookVoice();

    storage.markStepDone(this.charDef.char, 'look');
    this.setFooterNext('🥚 去给恐龙蛋涂色孵宝宝', () => this.goToStep('find'), true);
  }

  /**
   * STEP 3: 练一练 — 方案 A + B「彩绘恐龙蛋 · 涂满孵出恐龙宝宝」
   * 找出四周 16 枚斑点蛋中全部 6 枚目标字恐龙蛋并用自选画笔涂色，
   * 逐级显现孵化裂纹，涂满后咔嚓破壳孵出当前省份的中国恐龙宝宝，直接进入「自己读」。
   */
  private mountFindAndTransfer(body: HTMLElement) {
    this.setFooterActions([]);

    const hatchDino = getHatchDinoInfo(this.charDef.regionId);
    const eggItems = buildEggPracticePool(this.charDef);

    let activeCrayon: CrayonOption = EGG_CRAYONS[0];
    let coloredCount = 0;
    let hatched = false;
    let hadMistake = false;
    let wrongCount = 0;
    let lastWrongVoiceAt = 0;
    const eggMiniSlotMap = new Map<number, number>();

    body.innerHTML = `
      <div class="practice-egg-stage" data-role="practice-egg-stage">
        <div class="pe-header">
          <div class="pe-egg-meter" data-role="egg-meter" aria-live="polite">
            <span>孵化进度：</span>
            <span class="pe-meter-eggs">
              ${Array.from({ length: EGG_TARGET_COUNT }, () => `<span class="pe-mini-egg"></span>`).join('')}
            </span>
            <span class="pe-meter-txt" data-role="meter-txt">0 / ${EGG_TARGET_COUNT}</span>
          </div>
        </div>

        <div class="pe-canvas" data-role="pe-canvas">
          <div class="pe-giant-egg-wrap" data-role="center-wrap" style="--hatch-glow: 0;">
            <div class="pe-egg-aura" aria-hidden="true"></div>
            <div class="pe-nest-leaf left" aria-hidden="true"></div>
            <div class="pe-nest-leaf right" aria-hidden="true"></div>
            <div class="pe-giant-nest" aria-hidden="true"></div>
            <button type="button" class="pe-giant-egg" data-role="giant-egg" data-crack="0" aria-label="听「${this.charDef.char}」字读音">
              ${this.renderProgressiveCrackSvg()}
              <span class="pe-giant-egg-char kaiti-font">${this.charDef.char}</span>
            </button>
            <span class="pe-giant-egg-sparkle" aria-hidden="true">✨</span>
            <div class="pe-giant-egg-badge" data-role="giant-badge">🥚 已涂色 0 / ${EGG_TARGET_COUNT} · 找找涂色吧</div>
          </div>

          <div class="pe-egg-field" data-role="egg-field">
            ${eggItems
              .map((item, idx) => {
                const pos = EGG_RING_COORDS[idx];
                return `
                  <button
                    type="button"
                    class="pe-small-egg kaiti-font"
                    data-idx="${idx}"
                    data-target="${item.isTarget ? '1' : '0'}"
                    data-char="${item.char}"
                    style="--x:${pos.x}%; --y:${pos.y}%;"
                    aria-label="${item.char}字恐龙蛋"
                  >${item.char}</button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="pe-bottom-bar" data-role="bottom-bar">
          <div class="pe-crayon-tray" data-role="crayon-tray" role="radiogroup" aria-label="选择画笔颜色">
            <span class="pe-crayon-label">🖍️ 选画笔：</span>
            ${EGG_CRAYONS.map(
              (c, idx) => `
              <button
                type="button"
                class="pe-crayon-dot ${c.dotClass}${idx === 0 ? ' selected' : ''}"
                data-crayon="${c.key}"
                title="${c.label}"
                aria-label="${c.label}"
                aria-checked="${idx === 0 ? 'true' : 'false'}"
                role="radio"
              ></button>
            `
            ).join('')}
          </div>

        </div>
      </div>
    `;

    const canvasEl = body.querySelector('[data-role="pe-canvas"]') as HTMLElement;
    const centerWrap = body.querySelector('[data-role="center-wrap"]') as HTMLElement;
    const giantEggBtn = body.querySelector('[data-role="giant-egg"]') as HTMLButtonElement;
    const giantBadge = body.querySelector('[data-role="giant-badge"]') as HTMLElement;
    const meterTxt = body.querySelector('[data-role="meter-txt"]') as HTMLElement;
    const miniEggEls = Array.from(body.querySelectorAll<HTMLElement>('.pe-mini-egg'));
    const bottomBar = body.querySelector('[data-role="bottom-bar"]') as HTMLElement;
    const smallEggBtns = Array.from(body.querySelectorAll<HTMLButtonElement>('.pe-small-egg'));


    giantEggBtn.addEventListener('click', () => {
      if (hatched) return;
      giantEggBtn.classList.remove('is-tap-wobble');
      void giantEggBtn.offsetWidth;
      giantEggBtn.classList.add('is-tap-wobble');
      audio.sfxPop(1.05);
      audio.playVoice(`char_${this.charDef.id}_single`);
    });

    // Play initial prompt voice upon entering Step 3
    audio.playVoice(`char_${this.charDef.id}_find_q`);

    // Crayon palette switching
    const crayonDots = Array.from(body.querySelectorAll<HTMLButtonElement>('.pe-crayon-dot'));
    crayonDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const key = dot.dataset.crayon as CrayonKey;
        const found = EGG_CRAYONS.find((c) => c.key === key);
        if (!found) return;
        activeCrayon = found;
        crayonDots.forEach((d) => {
          const isSel = d === dot;
          d.classList.toggle('selected', isSel);
          d.setAttribute('aria-checked', isSel ? 'true' : 'false');
        });
        audio.sfxPop(1.12);
      });
    });


    const spawnFlyOrb = (fromEl: HTMLElement, toEl: HTMLElement, orbColor: string) => {
      const canvasRect = canvasEl.getBoundingClientRect();
      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();
      if (canvasRect.width === 0 || canvasRect.height === 0) return;

      const sx = fromRect.left + fromRect.width / 2 - canvasRect.left;
      const sy = fromRect.top + fromRect.height / 2 - canvasRect.top;
      const tx = toRect.left + toRect.width / 2 - canvasRect.left;
      const ty = toRect.top + toRect.height / 2 - canvasRect.top;

      const orb = document.createElement('span');
      orb.className = 'pe-fly-orb';
      orb.style.setProperty('--sx', `${sx.toFixed(1)}px`);
      orb.style.setProperty('--sy', `${sy.toFixed(1)}px`);
      orb.style.setProperty('--dx', `${(tx - sx).toFixed(1)}px`);
      orb.style.setProperty('--dy', `${(ty - sy).toFixed(1)}px`);
      orb.style.setProperty('--orb-color', orbColor);
      canvasEl.appendChild(orb);
      this.addTimer(() => orb.remove(), 460);
    };

    const triggerHatchSequence = () => {
      hatched = true;
      storage.markStepDone(this.charDef.char, 'find', hadMistake);

      // Phase 1 (0 - 420ms): dim distractors, shimmer target eggs & fire energy orbs, charge-shake giant egg
      smallEggBtns.forEach((btn) => {
        if (btn.dataset.target === '0') {
          btn.classList.add('dimmed');
        } else {
          btn.classList.add('is-celebrating');
          const crayon = EGG_CRAYONS.find((c) => btn.classList.contains(c.eggClass)) ?? activeCrayon;
          spawnFlyOrb(btn, giantEggBtn, crayon.orbColor);
        }
      });

      centerWrap.style.setProperty('--hatch-glow', '1');
      giantEggBtn.dataset.crack = '6';
      giantEggBtn.classList.remove('is-excited', 'is-tap-wobble');
      void giantEggBtn.offsetWidth;
      giantEggBtn.classList.add('is-hatching-charge');
      giantBadge.textContent = '✨ 咔嚓咔嚓…要破壳啦！';
      meterTxt.textContent = `${EGG_TARGET_COUNT} / ${EGG_TARGET_COUNT}`;
      audio.sfxEggCrack(6);

      // Phase 2 & 3 (420ms): flash burst, top cap flies off, shell shards & confetti scatter, baby dino leaps out!
      this.addTimer(() => {
        meterTxt.textContent = `${EGG_TARGET_COUNT} / ${EGG_TARGET_COUNT} 破壳！`;
        meterTxt.classList.add('is-hatched');

        centerWrap.innerHTML = this.renderHatchedCenterMarkup(hatchDino);
        this.spawnHatchBurstParticles(centerWrap);

        audio.sfxEggHatch();
        audio.playVoice(`char_${this.charDef.id}_find_ok`);

        const dinoBtn = centerWrap.querySelector('[data-role="hatched-dino-btn"]') as HTMLButtonElement | null;
        const medalBtn = centerWrap.querySelector('[data-role="hatched-medal"]') as HTMLButtonElement | null;
        const cheerDino = () => {
          if (dinoBtn) {
            dinoBtn.classList.remove('is-hop');
            void dinoBtn.offsetWidth;
            dinoBtn.classList.add('is-hop');
            this.addTimer(() => dinoBtn.classList.remove('is-hop'), 580);
          }
          audio.sfxDinoChirp();
          audio.playVoice(`char_${this.charDef.id}_single`);
        };
        dinoBtn?.addEventListener('click', cheerDino);
        medalBtn?.addEventListener('click', cheerDino);
      }, 420);

      // Phase 4 (780ms): reveal celebratory bottom ribbon with direct Next -> Independent Read button
      this.addTimer(() => {
        bottomBar.innerHTML = `
          <div class="pe-celebrate-ribbon">
            <div class="pe-celebrate-text">
              🎉 太棒啦！${EGG_TARGET_COUNT} 颗“${this.charDef.char}”字恐龙蛋全部涂色，<span>成功孵出${hatchDino.name}宝宝！</span>
            </div>
            <button type="button" class="pe-next-btn" id="pe-next-read-btn">🗣️ 下一步 · 自己读 →</button>
          </div>
        `;
        bottomBar.querySelector('#pe-next-read-btn')?.addEventListener('click', () => {
          audio.stopVoice();
          audio.sfxPageFlip();
          this.goToStep('read');
        });
      }, 780);
    };

    const getEggBadgeText = (done: number): string => {
      if (done <= 2) return `🥚 已涂色 ${done} / ${EGG_TARGET_COUNT} · 蛋蛋暖起来啦`;
      if (done <= 4) return `🥚 已涂色 ${done} / ${EGG_TARGET_COUNT} · 快孵化啦`;
      return `🥚 已涂色 ${done} / ${EGG_TARGET_COUNT} · 只差最后一颗！`;
    };

    // Bind 16 spotted small egg buttons
    smallEggBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (hatched) return;
        const isTarget = btn.dataset.target === '1';
        const eggIdx = Number(btn.dataset.idx);

        if (isTarget) {
          const wasColored = btn.classList.contains('is-colored');
          EGG_CRAYONS.forEach((c) => btn.classList.remove(c.eggClass));
          btn.classList.add('is-colored', activeCrayon.eggClass);
          btn.classList.remove('just-colored');
          void btn.offsetWidth;
          btn.classList.add('just-colored');

          if (wasColored) {
            // Allow repainting an already colored target egg without double counting
            const miniIdx = eggMiniSlotMap.get(eggIdx);
            if (miniIdx !== undefined && miniEggEls[miniIdx]) {
              miniEggEls[miniIdx].className = `pe-mini-egg ${activeCrayon.miniClass} just-lit`;
            }
            audio.sfxPop(1.08);
            return;
          }

          const slotIdx = coloredCount;
          coloredCount += 1;
          eggMiniSlotMap.set(eggIdx, slotIdx);

          if (miniEggEls[slotIdx]) {
            miniEggEls[slotIdx].className = `pe-mini-egg ${activeCrayon.miniClass} just-lit`;
          }

          spawnFlyOrb(btn, giantEggBtn, activeCrayon.orbColor);

          const remaining = EGG_TARGET_COUNT - coloredCount;
          if (remaining > 0) {
            centerWrap.style.setProperty('--hatch-glow', (coloredCount / EGG_TARGET_COUNT).toFixed(2));
            giantEggBtn.dataset.crack = String(coloredCount);
            giantEggBtn.classList.remove('is-excited', 'is-tap-wobble');
            void giantEggBtn.offsetWidth;
            giantEggBtn.classList.add('is-excited');

            giantBadge.textContent = getEggBadgeText(coloredCount);
            giantBadge.classList.remove('is-bump');
            void giantBadge.offsetWidth;
            giantBadge.classList.add('is-bump');

            meterTxt.textContent = `${coloredCount} / ${EGG_TARGET_COUNT}`;

            audio.sfxPop(0.96 + coloredCount * 0.08);
            audio.sfxEggCrack(coloredCount);

          } else {
            triggerHatchSequence();
          }
        } else {
          // Gentle, non-punitive feedback for distractor eggs
          hadMistake = true;
          wrongCount += 1;
          btn.classList.remove('wobble');
          void btn.offsetWidth;
          btn.classList.add('wobble');
          this.addTimer(() => btn.classList.remove('wobble'), 420);
          audio.sfxGentleNudge();

          const now = Date.now();
          if (now - lastWrongVoiceAt >= 2400) {
            lastWrongVoiceAt = now;
            const encourager = wrongCount % 2 === 1 ? 'find_wrong_1' : 'find_wrong_2';
            audio.playVoice(encourager);
          }
        }
      });
    });
  }

  private renderProgressiveCrackSvg(): string {
    return `
      <svg class="pe-giant-egg-crack" viewBox="0 0 162 198" fill="none" aria-hidden="true">
        <g class="pe-crack-seg pe-crack-1">
          <path d="M72 24 L81 33 L91 23" stroke="#b97524" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>
          <path d="M73 25 L81 34 L91 24" stroke="#fff7d6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
        </g>
        <g class="pe-crack-seg pe-crack-2">
          <path d="M54 31 L65 25 L72 24 M91 23 L103 33 L112 26" stroke="#b97524" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
          <path d="M55 32 L65 26 L72 25 M91 24 L103 34 L112 27" stroke="#fff7d6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
        </g>
        <g class="pe-crack-seg pe-crack-3">
          <path d="M36 42 L48 35 L54 31 M112 26 L124 38 L131 35" stroke="#b97524" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>
          <path d="M37 43 L48 36 L54 32 M112 27 L124 39 L131 36" stroke="#fff8d6" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
        </g>
        <g class="pe-crack-seg pe-crack-4">
          <path d="M48 35 L42 52 L52 60 M124 38 L128 54 L118 62" stroke="#b97524" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.84"/>
          <path d="M49 36 L43 53 L52 61 M124 39 L128 55 L118 63" stroke="#fff5bd" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.95"/>
        </g>
        <g class="pe-crack-seg pe-crack-5 pe-crack-glow">
          <path d="M22 68 L34 62 L42 52 M128 54 L139 64 L145 74" stroke="#b56c18" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
          <path d="M23 69 L34 63 L42 53 M128 55 L139 65 L145 75" stroke="#ffe985" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <g class="pe-crack-seg pe-crack-6 pe-crack-glow">
          <path d="M16 96 L38 84 L58 100 L82 82 L106 100 L126 84 L146 96" stroke="#b56c18" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M16 97 L38 85 L58 101 L82 83 L106 101 L126 85 L146 97" stroke="#fff2a6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
      </svg>
    `;
  }

  private renderHatchedCenterMarkup(hatchDino: { name: string; asset: string }): string {
    return `
      <div class="pe-hatch-flash" aria-hidden="true"></div>
      <div class="pe-hatched-burst" aria-hidden="true"></div>
      <div class="pe-nest-leaf left" aria-hidden="true"></div>
      <div class="pe-nest-leaf right" aria-hidden="true"></div>
      <div class="pe-giant-nest" aria-hidden="true"></div>
      <div class="pe-hatched-speech">咔嚓！${hatchDino.name}宝宝孵出来啦！</div>
      <button type="button" class="pe-hatched-char-medal kaiti-font" data-role="hatched-medal" aria-label="再听「${this.charDef.char}」字读音">${this.charDef.char}</button>
      <svg class="pe-hatched-top-cap" viewBox="0 0 100 58" fill="none" aria-hidden="true">
        <path d="M8 48 C10 16, 32 4, 52 4 C72 4, 92 18, 94 48 L78 38 L64 50 L50 37 L34 50 L20 38 Z"
              fill="url(#peCapGrad)" stroke="#c78738" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="38" cy="22" r="6" fill="#e8b25d" opacity="0.45"/>
        <circle cx="68" cy="25" r="5" fill="#e8b25d" opacity="0.4"/>
        <defs>
          <linearGradient id="peCapGrad" x1="20" y1="4" x2="78" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="65%" stop-color="#fff4db"/>
            <stop offset="100%" stop-color="#ecd09a"/>
          </linearGradient>
        </defs>
      </svg>
      <button type="button" class="pe-hatched-dino-btn" data-role="hatched-dino-btn" aria-label="${hatchDino.name}宝宝">
        <img class="pe-hatched-dino-img" src="${hatchDino.asset}" alt="${hatchDino.name}宝宝" />
      </button>
      <svg class="pe-hatched-bottom-shell" viewBox="0 0 170 82" fill="none" aria-hidden="true">
        <path d="M12 18 L28 32 L46 14 L64 30 L85 12 L106 30 L124 14 L142 32 L158 18
                 C158 58, 128 76, 85 76 C42 76, 12 58, 12 18 Z"
              fill="url(#peBotGrad)" stroke="#c78738" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="48" cy="50" r="8" fill="#e5ac55" opacity="0.38"/>
        <circle cx="118" cy="52" r="7" fill="#e5ac55" opacity="0.38"/>
        <circle cx="84" cy="60" r="5" fill="#e5ac55" opacity="0.3"/>
        <defs>
          <linearGradient id="peBotGrad" x1="35" y1="14" x2="120" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fffdf8"/>
            <stop offset="60%" stop-color="#faebd0"/>
            <stop offset="100%" stop-color="#e8c88c"/>
          </linearGradient>
        </defs>
      </svg>
      <span class="pe-confetti-static" style="left:16px; bottom:84px;" aria-hidden="true">⭐</span>
      <span class="pe-confetti-static" style="right:14px; top:48px; animation-delay:0.4s;" aria-hidden="true">🎉</span>
      <span class="pe-confetti-static" style="right:20px; bottom:90px; animation-delay:0.8s;" aria-hidden="true">✨</span>
    `;
  }

  private spawnHatchBurstParticles(centerWrap: HTMLElement) {
    const shards = [
      { tx: -92, ty: -64, rot: -165, sz: 15, delay: 0.02 },
      { tx: -68, ty: -92, rot: -120, sz: 13, delay: 0.05 },
      { tx: 76, ty: -86, rot: 145, sz: 16, delay: 0.03 },
      { tx: 102, ty: -44, rot: 190, sz: 14, delay: 0.06 },
      { tx: -98, ty: 18, rot: -140, sz: 12, delay: 0.08 },
      { tx: 96, ty: 24, rot: 160, sz: 12, delay: 0.07 },
    ];
    const stars = [
      { icon: '⭐', tx: -112, ty: -38, rot: -90, sz: 19, delay: 0.04 },
      { icon: '✨', tx: -42, ty: -108, rot: 80, sz: 18, delay: 0.08 },
      { icon: '🌟', tx: 46, ty: -106, rot: -110, sz: 20, delay: 0.05 },
      { icon: '🎉', tx: 112, ty: -24, rot: 95, sz: 20, delay: 0.07 },
      { icon: '💛', tx: -84, ty: 54, rot: -65, sz: 16, delay: 0.1 },
      { icon: '✨', tx: 86, ty: 58, rot: 75, sz: 17, delay: 0.09 },
    ];

    const created: HTMLElement[] = [];

    shards.forEach((s) => {
      const el = document.createElement('span');
      el.className = 'pe-burst-particle pe-shell-shard';
      el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--tx', `${s.tx}px`);
      el.style.setProperty('--ty', `${s.ty}px`);
      el.style.setProperty('--rot', `${s.rot}deg`);
      el.style.setProperty('--sz', `${s.sz}px`);
      el.style.setProperty('--delay', `${s.delay}s`);
      el.style.setProperty('--dur', '0.82s');
      centerWrap.appendChild(el);
      created.push(el);
    });

    stars.forEach((s) => {
      const el = document.createElement('span');
      el.className = 'pe-burst-particle pe-confetti-star';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = s.icon;
      el.style.setProperty('--tx', `${s.tx}px`);
      el.style.setProperty('--ty', `${s.ty}px`);
      el.style.setProperty('--rot', `${s.rot}deg`);
      el.style.setProperty('--sz', `${s.sz}px`);
      el.style.setProperty('--delay', `${s.delay}s`);
      el.style.setProperty('--dur', '0.94s');
      centerWrap.appendChild(el);
      created.push(el);
    });

    this.addTimer(() => {
      created.forEach((el) => el.remove());
    }, 1050);
  }

  /**
   * STEP 4: 读出咒语 — 极简童趣读音卡（只保留汉字、拼音词组与点击听读音，去掉评估表单）
   */
  private mountIndependentRead(body: HTMLElement) {
    const meta = CHAR_LITERACY_META[this.charDef.char];
    const charPhotoAsset = getCharPhotoAsset(this.charDef.id);
    const photoLabel = `${this.charDef.char}（${meta.commonWords[0]}）`;
    let recorded = false;

    const recordReadDone = () => {
      if (recorded) return;
      recorded = true;
      storage.recordObservation(this.charDef.char, {
        taskType: 'independent_read',
        independent: true,
        usedHint: false,
        note: '完成听读音跟读认读',
      });
    };

    body.innerHTML = `
      <div class="independent-read-stage">
        <div class="read-spell-card pop-in">
          <span class="read-sparkle s1" aria-hidden="true">✨</span>
          <span class="read-sparkle s2" aria-hidden="true">🎵</span>

          <button
            type="button"
            class="read-glyph-tile"
            id="read-glyph-tile"
            aria-label="点击听「${this.charDef.char}」字读音"
          >
            <span class="read-sound-ripple" aria-hidden="true"></span>
            <svg class="independent-grid-svg" viewBox="0 0 240 240" aria-hidden="true">
              <rect x="6" y="6" width="228" height="228" rx="22" fill="none" stroke="rgba(214, 173, 108, 0.42)" stroke-width="2" />
              <line x1="120" y1="8" x2="120" y2="232" stroke="rgba(214, 173, 108, 0.36)" stroke-width="1.5" stroke-dasharray="6 6" />
              <line x1="8" y1="120" x2="232" y2="120" stroke="rgba(214, 173, 108, 0.36)" stroke-width="1.5" stroke-dasharray="6 6" />
              <line x1="14" y1="14" x2="226" y2="226" stroke="rgba(214, 173, 108, 0.18)" stroke-width="1.2" stroke-dasharray="5 7" />
              <line x1="226" y1="14" x2="14" y2="226" stroke="rgba(214, 173, 108, 0.18)" stroke-width="1.2" stroke-dasharray="5 7" />
            </svg>
            <span class="independent-glyph kaiti-font">${this.charDef.char}</span>
          </button>

          <div class="read-voice-panel">
            <img
              src="${charPhotoAsset}"
              alt="${photoLabel}"
              class="read-dino-companion read-char-photo"
              id="read-dino-img"
              role="button"
              tabindex="0"
              aria-label="点击听「${this.charDef.char}」字读音：${meta.commonWords[0]}"
            />

            <div class="read-phonetic-group">
              <div class="read-pinyin-text">${this.charDef.pinyin}</div>
              <div class="read-words-pill" id="read-words-pill" role="button" tabindex="0" aria-label="点击听「${this.charDef.char}」字读音和组词">${meta.commonWords.slice(0, 2).join(' · ')}</div>
            </div>

            <button type="button" class="read-audio-btn" id="indep-voice-btn" aria-label="听「${this.charDef.char}」字读音和组词">
              <span class="read-audio-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
                  <path class="wave-inner" d="M15.5 8.5a5 5 0 0 1 0 7"/>
                  <path class="wave-outer" d="M18.8 5.8a9 9 0 0 1 0 12.4"/>
                </svg>
              </span>
              <span>听读音</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const voiceBtn = body.querySelector('#indep-voice-btn') as HTMLButtonElement;
    const glyphTile = body.querySelector('#read-glyph-tile') as HTMLButtonElement;
    const wordsPill = body.querySelector('#read-words-pill') as HTMLElement;
    const dinoImg = body.querySelector('#read-dino-img') as HTMLElement;
    let speakRunId = 0;

    const triggerPronunciation = () => {
      recordReadDone();
      const runId = ++speakRunId;
      voiceBtn.classList.remove('is-speaking');
      glyphTile.classList.remove('is-speaking');
      wordsPill.classList.remove('is-speaking');
      dinoImg.classList.remove('is-cheering');
      void voiceBtn.offsetWidth;
      voiceBtn.classList.add('is-speaking');
      glyphTile.classList.add('is-speaking');
      wordsPill.classList.add('is-speaking');
      dinoImg.classList.add('is-cheering');
      this.addTimer(() => {
        if (speakRunId !== runId) return;
        glyphTile.classList.remove('is-speaking');
        dinoImg.classList.remove('is-cheering');
      }, 760);
      audio.playVoice(`char_${this.charDef.id}_read`).finally(() => {
        if (speakRunId !== runId) return;
        voiceBtn.classList.remove('is-speaking');
        wordsPill.classList.remove('is-speaking');
      });
    };

    voiceBtn.addEventListener('click', triggerPronunciation);
    glyphTile.addEventListener('click', triggerPronunciation);
    wordsPill.addEventListener('click', triggerPronunciation);
    dinoImg.addEventListener('click', triggerPronunciation);
    wordsPill.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerPronunciation();
      }
    });
    dinoImg.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerPronunciation();
      }
    });

    this.setFooterActions([
      {
        id: 'learn-next-write-btn',
        label: '✏️ 下一步 · 写一写 →',
        variant: 'primary',
        onClick: () => {
          recordReadDone();
          audio.sfxCorrect();
          this.goToStep('write');
        },
      },
      {
        id: 'learn-finish-btn',
        label: '回探险场景',
        variant: 'secondary',
        onClick: () => {
          recordReadDone();
          audio.sfxCorrect();
          this.destroy();
          this.onExit(true);
        },
      },
    ]);
  }

  /**
   * STEP 4 (方案 C · 极简朱红米字格大画板): 写一写
   * 进入页面先自动逐笔演示一遍完整标准楷体笔顺（配笔画名称语音领读），
   * 演示完毕后无缝切入按正确笔顺逐步引导描红；随时可回探险场景，零焦虑护手。
   */
  private mountOptionalWrite(body: HTMLElement) {
    const strokes = this.charDef.strokes;
    const totalStrokes = strokes.length;
    const charData = OFFLINE_STROKE_DATA[this.charDef.char];
    const writerPadding = 22;

    const computeGridSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw <= 720;
      const maxW = vw - (isMobile ? 64 : 120);
      const maxH = vh - (isMobile ? 310 : 280);
      return Math.round(Math.max(220, Math.min(410, maxW, maxH)));
    };

    let gridSize = computeGridSize();
    let phase: 'demo' | 'tracing' | 'complete' = 'demo';
    let currentStrokeIdx = 0;
    let writeDone = false;
    let lastMistakeVoiceAt = 0;

    body.innerHTML = `
      <div class="wc-stage" data-role="wc-stage">
        <button
          type="button"
          class="wc-voice-pill is-demo"
          id="wc-voice-pill"
          aria-live="polite"
          aria-label="点击重听当前笔画语音"
        >
          <span class="wc-pill-icon" id="wc-pill-icon" aria-hidden="true">▶️</span>
          <span class="wc-pill-text" id="wc-pill-text">笔顺演示中 · 第 1 / ${totalStrokes} 笔：<strong class="wc-pill-stroke">${strokes[0] ?? ''}</strong> · 先看一遍怎么写</span>
        </button>

        <div class="wc-board-wrap">
          <div class="wc-board-shell is-demo-active" id="wc-board-shell">
            <div class="wc-mi-grid is-demo-locked" id="wc-mi-grid" style="width:${gridSize}px; height:${gridSize}px;">
              <svg class="wc-mi-grid-svg" viewBox="0 0 360 360" aria-hidden="true">
                <rect x="6" y="6" width="348" height="348" rx="22" fill="#fffdf9" stroke="#d65640" stroke-opacity="0.72" stroke-width="3.5"/>
                <line x1="180" y1="8" x2="180" y2="352" stroke="#d65640" stroke-opacity="0.44" stroke-width="1.8" stroke-dasharray="9 8"/>
                <line x1="8" y1="180" x2="352" y2="180" stroke="#d65640" stroke-opacity="0.44" stroke-width="1.8" stroke-dasharray="9 8"/>
                <line x1="14" y1="14" x2="346" y2="346" stroke="#d65640" stroke-opacity="0.26" stroke-width="1.5" stroke-dasharray="7 8"/>
                <line x1="346" y1="14" x2="14" y2="346" stroke="#d65640" stroke-opacity="0.26" stroke-width="1.5" stroke-dasharray="7 8"/>
              </svg>
              <div class="wc-hanzi-target" id="wc-hanzi-target"></div>
              <svg class="wc-stroke-guide-svg is-hidden" id="wc-stroke-guide-svg" viewBox="0 0 ${gridSize} ${gridSize}" aria-hidden="true"></svg>
            </div>
          </div>
        </div>

        <div class="wc-dock" id="wc-dock">
          <div class="wc-stroke-chips" id="wc-stroke-chips" role="list" aria-label="笔顺步骤">
            ${strokes
              .map(
                (name, idx) => `
              <span class="wc-stroke-chip" data-stroke-idx="${idx}" role="listitem">
                <span class="wc-chip-num">${CIRCLED_NUMS[idx] ?? `${idx + 1}.`}</span>
                <span class="wc-chip-name">${name}</span>
                <span class="wc-chip-badge" aria-hidden="true"></span>
              </span>
            `
              )
              .join('')}
          </div>

          <div class="wc-dock-actions" id="wc-dock-actions">
            <button type="button" class="wc-tool-btn is-demo-btn" id="wc-demo-btn">
              <span aria-hidden="true">▶️</span>
              <span>演示笔顺</span>
            </button>
            <button type="button" class="wc-tool-btn is-replay-btn" id="wc-replay-btn">
              <span aria-hidden="true">🔊</span>
              <span>重听笔画</span>
            </button>
            <button type="button" class="wc-tool-btn is-reset-btn" id="wc-reset-btn">
              <span aria-hidden="true">🔄</span>
              <span>重写</span>
            </button>
          </div>

          <div class="wc-complete-actions hidden" id="wc-complete-actions">
            <button type="button" class="wc-complete-primary-btn" id="wc-complete-exit-btn">
              ✨ 完成探险，返回场景 →
            </button>
            <button type="button" class="wc-complete-secondary-btn" id="wc-complete-retry-btn">
              🔄 再写一遍
            </button>
          </div>
        </div>
      </div>
    `;

    const voicePill = body.querySelector('#wc-voice-pill') as HTMLButtonElement;
    const pillIcon = body.querySelector('#wc-pill-icon') as HTMLElement;
    const pillText = body.querySelector('#wc-pill-text') as HTMLElement;
    const boardShell = body.querySelector('#wc-board-shell') as HTMLElement;
    const miGrid = body.querySelector('#wc-mi-grid') as HTMLElement;
    const target = body.querySelector('#wc-hanzi-target') as HTMLElement;
    const guideSvg = body.querySelector('#wc-stroke-guide-svg') as unknown as SVGSVGElement;
    const chipEls = Array.from(body.querySelectorAll<HTMLElement>('.wc-stroke-chip'));
    const dockActions = body.querySelector('#wc-dock-actions') as HTMLElement;
    const completeActions = body.querySelector('#wc-complete-actions') as HTMLElement;

    const pulseVoicePill = () => {
      voicePill.classList.remove('is-pulsing');
      void voicePill.offsetWidth;
      voicePill.classList.add('is-pulsing');
    };

    const setTopPillState = (mode: 'demo' | 'tracing' | 'complete', idx = 0) => {
      voicePill.classList.toggle('is-demo', mode === 'demo');
      voicePill.classList.toggle('is-tracing', mode === 'tracing');
      voicePill.classList.toggle('is-complete', mode === 'complete');

      if (mode === 'demo') {
        const clamped = Math.min(idx, totalStrokes - 1);
        const name = strokes[clamped] ?? '';
        pillIcon.textContent = '▶️';
        pillText.innerHTML = `笔顺演示中 · 第 ${clamped + 1} / ${totalStrokes} 笔：<strong class="wc-pill-stroke">${name}</strong> · 先看一遍怎么写`;
      } else if (mode === 'tracing') {
        const clamped = Math.min(idx, totalStrokes - 1);
        const name = strokes[clamped] ?? '';
        pillIcon.textContent = '🔊';
        pillText.innerHTML = `笔画语音领读 · 第 ${clamped + 1} / ${totalStrokes} 笔：<strong class="wc-pill-stroke">${name}</strong> · 标准楷体米字格`;
      } else {
        pillIcon.textContent = '🎉';
        pillText.innerHTML = `太棒啦！「<strong class="wc-pill-char kaiti-font">${this.charDef.char}</strong>」全部 ${totalStrokes} 笔写完啦！`;
      }
    };

    const updateStrokeChips = (activeIdx: number, mode: 'demo' | 'tracing' | 'complete') => {
      chipEls.forEach((chip, idx) => {
        const badge = chip.querySelector('.wc-chip-badge') as HTMLElement | null;
        const isDone = mode === 'complete' || idx < activeIdx;
        const isActive = mode !== 'complete' && idx === activeIdx;

        chip.classList.toggle('is-done', isDone);
        chip.classList.toggle('is-active', isActive);

        if (badge) {
          if (isDone) badge.textContent = '✓';
          else if (isActive) badge.textContent = mode === 'demo' ? '▶️' : '🔊';
          else badge.textContent = '';
        }

        if (isActive) {
          chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    };

    const clearStrokeGuide = () => {
      guideSvg.classList.add('is-hidden');
      guideSvg.innerHTML = '';
    };

    const renderStrokeGuide = (strokeIdx: number) => {
      const median = charData?.medians?.[strokeIdx];
      if (!median || median.length < 2) {
        clearStrokeGuide();
        return;
      }

      const { x: xOff, y: yOff, scale } = HanziWriter.getScalingTransform(gridSize, gridSize, writerPadding);
      const pts = median.map(([mx, my]) => ({
        x: xOff + mx * scale,
        y: gridSize - yOff - my * scale,
      }));

      const d = pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      const start = pts[0];
      const end = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const dx = end.x - prev.x;
      const dy = end.y - prev.y;
      const dist = Math.hypot(dx, dy);

      let arrowMarkup = '';
      if (dist > 3) {
        const angle = Math.atan2(dy, dx);
        const headLen = Math.max(10, Math.min(14, gridSize * 0.036));
        const spread = Math.PI / 5.2;
        const ax1 = end.x - headLen * Math.cos(angle - spread);
        const ay1 = end.y - headLen * Math.sin(angle - spread);
        const ax2 = end.x - headLen * Math.cos(angle + spread);
        const ay2 = end.y - headLen * Math.sin(angle + spread);
        arrowMarkup = `
          <path d="M ${ax1.toFixed(1)} ${ay1.toFixed(1)} L ${end.x.toFixed(1)} ${end.y.toFixed(1)} L ${ax2.toFixed(1)} ${ay2.toFixed(1)}"
            fill="none" stroke="#d65640" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
        `;
      }

      const dotR = Math.max(11, Math.min(14, gridSize * 0.036));
      guideSvg.setAttribute('viewBox', `0 0 ${gridSize} ${gridSize}`);
      guideSvg.innerHTML = `
        <path d="${d}" fill="none" stroke="#d65640" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity="0.14"/>
        <path class="wc-guide-dash" d="${d}" fill="none" stroke="#d65640" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 7" opacity="0.86"/>
        ${arrowMarkup}
        <circle class="wc-guide-start-ring" cx="${start.x.toFixed(1)}" cy="${start.y.toFixed(1)}" r="${(dotR + 6).toFixed(1)}" fill="#e85d44" opacity="0.32"/>
        <circle cx="${start.x.toFixed(1)}" cy="${start.y.toFixed(1)}" r="${dotR.toFixed(1)}" fill="#d64731" stroke="#ffffff" stroke-width="2.6"/>
        <text x="${start.x.toFixed(1)}" y="${(start.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-size="${Math.round(dotR * 1.1)}" font-weight="900">${strokeIdx + 1}</text>
      `;
      guideSvg.classList.remove('is-hidden');
    };

    const sleepCancelable = (ms: number, runId: number): Promise<boolean> =>
      new Promise((resolve) => {
        this.addTimer(() => {
          resolve(this.writeRunId === runId && this.currentStep === 'write');
        }, ms);
      });

    this.writer = HanziWriter.create(target, this.charDef.char, {
      width: gridSize,
      height: gridSize,
      padding: writerPadding,
      showOutline: true,
      showCharacter: false,
      strokeColor: '#2f2012',
      outlineColor: 'rgba(130, 96, 68, 0.22)',
      drawingColor: '#d94b34',
      highlightColor: '#e85d44',
      highlightCompleteColor: '#3aa863',
      drawingWidth: 26,
      strokeAnimationSpeed: 0.72,
      strokeFadeDuration: 180,
      strokeHighlightSpeed: 1.4,
      delayBetweenStrokes: 420,
      charDataLoader: (ch: string) => Promise.resolve(OFFLINE_STROKE_DATA[ch]),
    });

    const handleResize = () => {
      if (this.currentStep !== 'write' || !this.writer) return;
      const nextSize = computeGridSize();
      if (Math.abs(nextSize - gridSize) < 4) return;
      gridSize = nextSize;
      miGrid.style.width = `${gridSize}px`;
      miGrid.style.height = `${gridSize}px`;
      this.writer.updateDimensions({ width: gridSize, height: gridSize, padding: writerPadding });
      if (phase === 'tracing' && currentStrokeIdx < totalStrokes) {
        renderStrokeGuide(currentStrokeIdx);
      }
    };
    window.addEventListener('resize', handleResize);
    this.cleanupWriteResize = () => window.removeEventListener('resize', handleResize);

    const speakStroke = (idx: number) => {
      const clamped = Math.min(Math.max(idx, 0), totalStrokes - 1);
      const name = strokes[clamped];
      if (name) {
        pulseVoicePill();
        void audio.playVoice(`stroke_${name}`);
      }
    };

    const startTracingQuiz = (runId: number) => {
      if (this.writeRunId !== runId || this.currentStep !== 'write' || !this.writer) return;

      phase = 'tracing';
      writeDone = false;
      currentStrokeIdx = 0;
      lastMistakeVoiceAt = 0;

      boardShell.classList.remove('is-demo-active', 'is-complete');
      miGrid.classList.remove('is-demo-locked');
      dockActions.classList.remove('hidden');
      completeActions.classList.add('hidden');

      setTopPillState('tracing', 0);
      updateStrokeChips(0, 'tracing');
      renderStrokeGuide(0);
      speakStroke(0);

      void this.writer.quiz({
        leniency: 1.35,
        showHintAfterMisses: 1,
        highlightOnComplete: true,
        onCorrectStroke: (strokeData) => {
          if (this.writeRunId !== runId) return;
          audio.sfxPop(1.0 + strokeData.strokeNum * 0.08);
          currentStrokeIdx = strokeData.strokeNum + 1;
          if (currentStrokeIdx < totalStrokes) {
            setTopPillState('tracing', currentStrokeIdx);
            updateStrokeChips(currentStrokeIdx, 'tracing');
            renderStrokeGuide(currentStrokeIdx);
            speakStroke(currentStrokeIdx);
            const targetIdx = currentStrokeIdx;
            this.addTimer(() => {
              if (this.writeRunId === runId && phase === 'tracing' && currentStrokeIdx === targetIdx) {
                void this.writer?.highlightStroke(targetIdx);
              }
            }, 130);
          } else {
            clearStrokeGuide();
            updateStrokeChips(totalStrokes, 'complete');
          }
        },
        onMistake: (strokeData) => {
          if (this.writeRunId !== runId) return;
          audio.sfxGentleNudge();
          void this.writer?.highlightStroke(strokeData.strokeNum);
          const now = Date.now();
          if (now - lastMistakeVoiceAt >= 1800) {
            lastMistakeVoiceAt = now;
            speakStroke(strokeData.strokeNum);
          }
        },
        onComplete: () => {
          if (this.writeRunId !== runId || writeDone) return;
          writeDone = true;
          phase = 'complete';
          clearStrokeGuide();
          boardShell.classList.add('is-complete');
          setTopPillState('complete');
          updateStrokeChips(totalStrokes, 'complete');
          dockActions.classList.add('hidden');
          completeActions.classList.remove('hidden');
          pulseVoicePill();
          audio.sfxCorrect();
          void audio.playVoice('write_complete');
          storage.markStepDone(this.charDef.char, 'write');
        },
      });

      // Gently flash stroke 0 start position & direction after quiz clears demo strokes
      this.addTimer(() => {
        if (this.writeRunId === runId && phase === 'tracing' && currentStrokeIdx === 0) {
          void this.writer?.highlightStroke(0);
        }
      }, 240);
    };

    const runAutoDemoAndThenTrace = async (runId: number) => {
      if (this.writeRunId !== runId || this.currentStep !== 'write' || !this.writer) return;

      phase = 'demo';
      writeDone = false;
      currentStrokeIdx = 0;

      this.writer.cancelQuiz();
      audio.stopVoice();
      clearStrokeGuide();

      boardShell.classList.remove('is-complete');
      boardShell.classList.add('is-demo-active');
      miGrid.classList.add('is-demo-locked');
      dockActions.classList.remove('hidden');
      completeActions.classList.add('hidden');

      setTopPillState('demo', 0);
      updateStrokeChips(0, 'demo');

      await this.writer.hideCharacter({ duration: 0 });
      if (this.writeRunId !== runId || this.currentStep !== 'write') return;

      // Brief settle beat before first brush stroke
      if (!(await sleepCancelable(220, runId))) return;

      for (let i = 0; i < totalStrokes; i++) {
        if (this.writeRunId !== runId || this.currentStep !== 'write' || !this.writer) return;
        currentStrokeIdx = i;
        setTopPillState('demo', i);
        updateStrokeChips(i, 'demo');
        pulseVoicePill();

        const strokeName = strokes[i];
        await Promise.all([
          this.writer.animateStroke(i),
          strokeName ? audio.playVoice(`stroke_${strokeName}`) : Promise.resolve(),
        ]);

        if (this.writeRunId !== runId || this.currentStep !== 'write') return;
        if (i < totalStrokes - 1) {
          if (!(await sleepCancelable(360, runId))) return;
        }
      }

      // Let the child admire the finished demonstration briefly, then seamlessly begin tracing
      updateStrokeChips(totalStrokes, 'complete');
      if (!(await sleepCancelable(520, runId))) return;

      startTracingQuiz(runId);
    };

    // Replay current stroke audio (+ highlight when tracing)
    const handleReplayStroke = () => {
      if (phase === 'complete') {
        pulseVoicePill();
        void audio.playVoice(`char_${this.charDef.id}_single`);
        return;
      }
      const idx = Math.min(currentStrokeIdx, totalStrokes - 1);
      speakStroke(idx);
      if (phase === 'tracing') {
        void this.writer?.highlightStroke(idx);
      }
    };

    voicePill.addEventListener('click', handleReplayStroke);
    body.querySelector('#wc-replay-btn')?.addEventListener('click', handleReplayStroke);

    body.querySelector('#wc-demo-btn')?.addEventListener('click', () => {
      if (!this.writer) return;
      this.writeRunId += 1;
      const runId = this.writeRunId;
      this.clearTimers();
      audio.stopVoice();
      audio.sfxPageFlip();
      void runAutoDemoAndThenTrace(runId);
    });

    const handleDirectReset = () => {
      if (!this.writer) return;
      this.writeRunId += 1;
      const runId = this.writeRunId;
      this.clearTimers();
      audio.stopVoice();
      audio.sfxPageFlip();
      startTracingQuiz(runId);
    };

    body.querySelector('#wc-reset-btn')?.addEventListener('click', handleDirectReset);
    body.querySelector('#wc-complete-retry-btn')?.addEventListener('click', handleDirectReset);

    body.querySelector('#wc-complete-exit-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.destroy();
      this.onExit(true);
    });

    // Enter page -> immediately run full stroke-order auto-demo, then seamlessly start tracing
    this.writeRunId += 1;
    void runAutoDemoAndThenTrace(this.writeRunId);
  }

  public destroy() {
    this.writeRunId += 1;
    this.clearTimers();
    this.cleanupWriteResize?.();
    this.cleanupWriteResize = null;
    this.playStage?.destroy();
    this.playStage = null;
    this.writer?.cancelQuiz();
    this.writer = null;
  }
}
