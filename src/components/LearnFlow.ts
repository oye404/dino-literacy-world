import HanziWriter from 'hanzi-writer';
import { CHARACTERS, REGIONS, type CharacterDef } from '../data/gameData';
import { OFFLINE_STROKE_DATA } from '../data/strokeData';
import { audio } from '../services/audio';
import { storage } from '../services/storage';
import { PlayStage } from './PlayStage';

export type LearnStep = 'play' | 'look' | 'find' | 'write';

const STEPS: Array<{ key: LearnStep; label: string; icon: string }> = [
  { key: 'play', label: '动动手', icon: '✋' },
  { key: 'look', label: '看一看', icon: '👀' },
  { key: 'find', label: '找一找', icon: '🔍' },
  { key: 'write', label: '描一描', icon: '✏️' },
];

const LOOK_COMPANION_DINOS: Record<string, string> = {
  forest: './assets/dinos/dino-huayangosaurus.webp',
  volcano: './assets/dinos/dino-lufengosaurus.webp',
  bay: './assets/dinos/dino-shantungosaurus.webp',
  grassland: './assets/dinos/dino-psittacosaurus.webp',
  rainbow: './assets/dinos/dino-microraptor.webp',
  tribe: './assets/dinos/dino-guanlong.webp',
  starforest: './assets/dinos/dino-beibeilong.webp',
};

const FIND_COMPANION_DINOS: Record<string, string> = {
  forest: './assets/dinos/dino-mamenchisaurus.webp',
  volcano: './assets/dinos/dino-tuojiangosaurus.webp',
  bay: './assets/dinos/dino-guanling_ichthyosaur.webp',
  grassland: './assets/dinos/dino-psittacosaurus.webp',
  rainbow: './assets/dinos/dino-sinosauropteryx.webp',
  tribe: './assets/dinos/dino-guanlong.webp',
  starforest: './assets/dinos/dino-beibeilong.webp',
};

const DEFAULT_COMPANION_DINO = './assets/dinos/dino-mamenchisaurus.webp';

function getLookCompanionDino(regionId: string): string {
  return LOOK_COMPANION_DINOS[regionId] ?? DEFAULT_COMPANION_DINO;
}

function getFindCompanionDino(regionId: string): string {
  return FIND_COMPANION_DINOS[regionId] ?? DEFAULT_COMPANION_DINO;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class LearnFlow {
  private container: HTMLElement;
  private charDef: CharacterDef;
  private currentStep: LearnStep = 'play';
  private playStage: PlayStage | null = null;
  private writer: HanziWriter | null = null;
  private onExit: (completedAll: boolean) => void;
  private timers: number[] = [];

  constructor(container: HTMLElement, charKey: string, onExit: (completedAll: boolean) => void) {
    this.container = container;
    this.charDef = CHARACTERS[charKey];
    this.onExit = onExit;
    this.renderShell();
    this.goToStep('play');
  }

  private clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
  }

  private addTimer(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    this.timers.push(id);
  }

  private renderShell() {
    this.container.innerHTML = `
      <div class="learn-flow-screen">
        <header class="learn-topbar">
          <button class="round-nav-btn" id="learn-back-btn" aria-label="返回关卡">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>

          <nav class="step-pills" aria-label="学习步骤">
            ${STEPS.map(
              (s, idx) => `
              <button class="step-pill" data-step="${s.key}" data-idx="${idx}">
                <span class="step-pill-icon">${s.icon}</span>
                <span class="step-pill-label">${s.label}</span>
              </button>
            `
            ).join('')}
          </nav>

          <div class="learn-char-mini">${this.charDef.char}</div>
        </header>

        <main class="learn-body" id="learn-body"></main>

        <footer class="learn-footer" id="learn-footer"></footer>
      </div>
    `;

    this.container.querySelector('#learn-back-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.destroy();
      this.onExit(false);
    });

    this.container.querySelectorAll<HTMLButtonElement>('.step-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = btn.dataset.step as LearnStep;
        if (step !== this.currentStep) {
          audio.sfxPageFlip();
          this.goToStep(step);
        }
      });
    });
  }

  private updateStepPills() {
    const curIdx = STEPS.findIndex((s) => s.key === this.currentStep);
    this.container.querySelectorAll<HTMLButtonElement>('.step-pill').forEach((btn, idx) => {
      btn.classList.toggle('active', idx === curIdx);
      btn.classList.toggle('done', idx < curIdx);
    });
  }

  private setFooterNext(label: string, onClick: () => void, visible = true) {
    const footer = this.container.querySelector('#learn-footer') as HTMLElement;
    if (!visible) {
      footer.innerHTML = '';
      return;
    }
    footer.innerHTML = `
      <button class="big-next-btn pop-in" id="learn-next-btn">
        <span>${label}</span>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </button>
    `;
    footer.querySelector('#learn-next-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      onClick();
    });
  }

  private goToStep(step: LearnStep) {
    this.clearTimers();
    this.playStage?.destroy();
    this.playStage = null;
    this.writer = null;
    audio.stopVoice();

    this.currentStep = step;
    this.updateStepPills();

    const body = this.container.querySelector('#learn-body') as HTMLElement;
    body.innerHTML = '';
    this.setFooterNext('', () => {}, false);

    if (step === 'play') this.mountPlay(body);
    else if (step === 'look') this.mountLook(body);
    else if (step === 'find') this.mountFind(body);
    else if (step === 'write') this.mountWrite(body);
  }

  /** STEP 1: 动动手 */
  private mountPlay(body: HTMLElement) {
    this.playStage = new PlayStage(body, this.charDef, () => {
      storage.markStepDone(this.charDef.char, 'play');
      this.setFooterNext('看一看', () => this.goToStep('look'), true);
    });
  }

  /** STEP 2: 看一看 (一页一字，大楷体 + 场景图 + 清晰领读，无大段文字) */
  private mountLook(body: HTMLElement) {
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    const companionDino = getLookCompanionDino(region.id);

    body.innerHTML = `
      <div class="look-stage">
        <div class="look-picture-card" style="background-image: url('${region.bgAsset}')">
          <div class="look-pictograph-badge">${this.charDef.char}</div>
          <img class="look-dino-buddy" src="${companionDino}" alt="恐龙伙伴" />
        </div>

        <div class="look-char-card">
          <div class="look-pinyin">${this.charDef.pinyin}</div>
          <div class="look-hanzi kaiti-font">${this.charDef.char}</div>
          <div class="look-words">${this.charDef.word}</div>
          <button class="big-speaker-btn" id="look-speak-btn" aria-label="听读音">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
              <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
              <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
            </svg>
            <span>点我听一听</span>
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
    this.setFooterNext('找一找', () => this.goToStep('find'), true);
  }

  /** STEP 3: 找一找 (5 块完全相同样式字牌，选字时背景完全静止，答对推动故事动画) */
  private mountFind(body: HTMLElement) {
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    const choices = shuffle([this.charDef.char, ...this.charDef.distractors.slice(0, 4)]);
    let solved = false;
    let hadMistake = false;
    let wrongCount = 0;

    body.innerHTML = `
      <div class="find-stage">
        <!-- Calm story scene (no distracting loops while child picks) -->
        <div class="find-story-window" style="background-image: url('${region.bgAsset}')">
          ${this.renderFindStoryMarkup()}
          <button class="find-listen-pill" id="find-replay-btn" aria-label="再听一次">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
              <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
              <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
            </svg>
            <span>听音找字</span>
          </button>
        </div>

        <!-- 5 Visually Identical Wooden Plaques -->
        <div class="find-plaque-row" id="find-plaque-row">
          ${choices
            .map(
              (ch) => `
            <button class="identical-plaque kaiti-font" data-char="${ch}" aria-label="${ch}">
              ${ch}
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    const replayBtn = body.querySelector('#find-replay-btn') as HTMLButtonElement;
    const playQuestion = () => audio.playVoice(`char_${this.charDef.id}_find_q`);
    replayBtn.addEventListener('click', playQuestion);
    playQuestion();

    body.querySelectorAll<HTMLButtonElement>('.identical-plaque').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solved) return;
        const picked = btn.dataset.char!;
        if (picked === this.charDef.char) {
          solved = true;
          btn.classList.add('plaque-correct');
          body.querySelectorAll<HTMLButtonElement>('.identical-plaque').forEach((other) => {
            if (other !== btn) other.classList.add('plaque-dim');
          });
          audio.sfxCorrect();
          this.triggerFindStoryReward(body);
          storage.markStepDone(this.charDef.char, 'find', hadMistake);
          audio.playVoice(`char_${this.charDef.id}_find_ok`);
          this.addTimer(() => {
            this.setFooterNext('描一描', () => this.goToStep('write'), true);
          }, 900);
        } else {
          hadMistake = true;
          wrongCount += 1;
          btn.classList.remove('plaque-wobble');
          void btn.offsetWidth; // trigger reflow
          btn.classList.add('plaque-wobble');
          audio.sfxGentleNudge();
          const encourager = wrongCount % 2 === 1 ? 'find_wrong_1' : 'find_wrong_2';
          audio.playVoiceSequence([encourager, `char_${this.charDef.id}_find_q`], 320);
        }
      });
    });
  }

  private renderFindStoryMarkup(): string {
    if (this.charDef.storyAction === 'bridge-plank') {
      return `
        <div class="story-bridge-wrap" id="find-story-actor">
          <svg viewBox="0 0 600 180" class="story-svg">
            <rect x="30" y="112" width="175" height="24" rx="6" fill="#b7773c" stroke="#663d18" stroke-width="4"/>
            <rect x="395" y="112" width="175" height="24" rx="6" fill="#b7773c" stroke="#663d18" stroke-width="4"/>
            <!-- Missing gap outline -->
            <rect x="215" y="112" width="170" height="24" rx="6" fill="none" stroke="#fff6cc" stroke-width="4" stroke-dasharray="10 8" id="bridge-gap"/>
            <!-- Fitting plank (slides down into place on correct answer) -->
            <rect x="215" y="20" width="170" height="26" rx="6" fill="#d9944e" stroke="#663d18" stroke-width="4" opacity="0" id="bridge-plank" style="transition: transform 0.7s cubic-bezier(0.34,1.35,0.64,1), opacity 0.4s"/>
          </svg>
          <img id="story-dino" class="story-dino-img" src="./assets/dinos/dino-huayangosaurus.webp" alt="太白华阳龙"
            style="left: 10%; bottom: 26%;" />
        </div>
      `;
    }

    const dinoSrc = getFindCompanionDino(this.charDef.regionId);

    return `
      <div class="story-bridge-wrap" id="find-story-actor">
        <img id="story-dino" class="story-dino-img" src="${dinoSrc}" alt="小恐龙"
          style="left: 22%; bottom: 16%;" />
        <div class="story-reward-badge" id="story-reward-badge">
          <span class="kaiti-font">${this.charDef.char}</span>
        </div>
      </div>
    `;
  }

  private triggerFindStoryReward(body: HTMLElement) {
    const dino = body.querySelector('#story-dino') as HTMLImageElement | null;
    const plank = body.querySelector('#bridge-plank') as SVGRectElement | null;
    const gap = body.querySelector('#bridge-gap') as SVGRectElement | null;
    if (plank && dino) {
      plank.setAttribute('opacity', '1');
      plank.style.transform = 'translateY(92px)';
      if (gap) gap.setAttribute('opacity', '0');
      this.addTimer(() => {
        dino.style.transition = 'left 1.35s cubic-bezier(0.22,1,0.36,1), transform 0.35s ease';
        dino.style.left = '68%';
        dino.classList.add('dino-cheer-hop');
      }, 450);
    } else if (dino) {
      dino.classList.add('dino-cheer-hop');
      const badge = body.querySelector('#story-reward-badge');
      badge?.classList.add('revealed');
    }
  }

  /** STEP 4: 描一描 (米字格 + 标准楷体笔顺 + 笔画语音领读) */
  private mountWrite(body: HTMLElement) {
    const strokes = this.charDef.strokes;
    let currentStrokeIdx = 0;
    let writeDone = false;

    body.innerHTML = `
      <div class="write-stage">
        <div class="write-left-panel">
          <div class="stroke-guide-card">
            <div class="stroke-badge-pinyin">${this.charDef.pinyin}</div>
            <div class="stroke-current-pill" id="stroke-name-pill">
              <span class="stroke-index" id="stroke-index-label">第 1 / ${strokes.length} 笔</span>
              <span class="stroke-name-big" id="stroke-name-label">${strokes[0]}</span>
            </div>
            <div class="write-actions">
              <button class="write-tool-btn" id="write-demo-btn">
                <span>▶️</span> 看笔顺
              </button>
              <button class="write-tool-btn" id="write-reset-btn">
                <span>🔄</span> 再写一遍
              </button>
            </div>
          </div>
        </div>

        <div class="mi-grid-frame" id="mi-grid-frame">
          <!-- Authentic Mi-Zi-Ge (米字格) background lines -->
          <svg class="mi-grid-svg" viewBox="0 0 280 280" aria-hidden="true">
            <rect x="6" y="6" width="268" height="268" rx="18" fill="#fffdf6" stroke="#d98c66" stroke-width="5"/>
            <line x1="140" y1="8" x2="140" y2="272" stroke="#ebbfa8" stroke-width="2" stroke-dasharray="8 7"/>
            <line x1="8" y1="140" x2="272" y2="140" stroke="#ebbfa8" stroke-width="2" stroke-dasharray="8 7"/>
            <line x1="10" y1="10" x2="270" y2="270" stroke="#f2d5c4" stroke-width="1.6" stroke-dasharray="6 7"/>
            <line x1="270" y1="10" x2="10" y2="270" stroke="#f2d5c4" stroke-width="1.6" stroke-dasharray="6 7"/>
          </svg>
          <div class="hanzi-writer-target" id="hanzi-writer-target"></div>
        </div>
      </div>
    `;

    const target = body.querySelector('#hanzi-writer-target') as HTMLElement;
    const strokeIdxEl = body.querySelector('#stroke-index-label') as HTMLElement;
    const strokeNameEl = body.querySelector('#stroke-name-label') as HTMLElement;

    const updateStrokeUI = (idx: number, speak = true) => {
      const clamped = Math.min(idx, strokes.length - 1);
      const name = strokes[clamped] ?? '';
      strokeIdxEl.textContent = `第 ${clamped + 1} / ${strokes.length} 笔`;
      strokeNameEl.textContent = name;
      if (speak && name) {
        audio.playVoice(`stroke_${name}`);
      }
    };

    const gridSize = Math.min(280, Math.max(220, Math.floor(window.innerHeight * 0.42)));
    const frame = body.querySelector('#mi-grid-frame') as HTMLElement;
    frame.style.width = `${gridSize}px`;
    frame.style.height = `${gridSize}px`;

    this.writer = HanziWriter.create(target, this.charDef.char, {
      width: gridSize,
      height: gridSize,
      padding: 16,
      showOutline: true,
      showCharacter: false,
      strokeColor: '#3f2c1f',
      outlineColor: '#e2d4c5',
      highlightColor: '#ff9638',
      drawingColor: '#3f8f5b',
      drawingWidth: 26,
      strokeAnimationSpeed: 0.72,
      delayBetweenStrokes: 420,
      charDataLoader: (ch: string) => {
        return Promise.resolve(OFFLINE_STROKE_DATA[ch]);
      },
    });

    const startQuiz = () => {
      writeDone = false;
      currentStrokeIdx = 0;
      updateStrokeUI(0, false);
      this.writer?.quiz({
        leniency: 1.55,
        showHintAfterMisses: 1,
        highlightOnComplete: true,
        onCorrectStroke: (strokeData) => {
          audio.sfxPop(1.0 + strokeData.strokeNum * 0.08);
          currentStrokeIdx = strokeData.strokeNum + 1;
          if (currentStrokeIdx < strokes.length) {
            updateStrokeUI(currentStrokeIdx, true);
          }
        },
        onMistake: () => {
          audio.sfxGentleNudge();
          audio.playVoice('write_wrong_stroke');
        },
        onComplete: () => {
          if (writeDone) return;
          writeDone = true;
          strokeIdxEl.textContent = '全部完成！';
          strokeNameEl.textContent = '⭐ 太棒了';
          audio.sfxCorrect();
          audio.playVoice('write_complete');
          storage.markStepDone(this.charDef.char, 'write');
          this.setFooterNext('完成并返回', () => {
            this.destroy();
            this.onExit(true);
          }, true);
        },
      });
    };

    // Play intro voice, gently animate once, then begin guided stroke tracing
    audio.playVoice('write_intro').then(() => {
      if (this.currentStep === 'write' && !writeDone && currentStrokeIdx === 0) {
        updateStrokeUI(0, true);
      }
    });
    startQuiz();

    body.querySelector('#write-demo-btn')?.addEventListener('click', () => {
      if (!this.writer) return;
      audio.sfxPageFlip();
      this.writer.animateCharacter({
        onComplete: () => {
          if (!writeDone) startQuiz();
        },
      });
    });

    body.querySelector('#write-reset-btn')?.addEventListener('click', () => {
      audio.sfxPageFlip();
      this.setFooterNext('', () => {}, false);
      startQuiz();
      updateStrokeUI(0, true);
    });
  }

  public destroy() {
    this.clearTimers();
    this.playStage?.destroy();
    this.playStage = null;
    this.writer = null;
  }
}
