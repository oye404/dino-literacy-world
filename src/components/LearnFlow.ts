import HanziWriter from 'hanzi-writer';
import { CHARACTERS, REGIONS, type CharacterDef } from '../data/gameData';
import { CHAR_LITERACY_META } from '../data/literacyMeta';
import { OFFLINE_STROKE_DATA } from '../data/strokeData';
import { audio } from '../services/audio';
import { storage } from '../services/storage';
import { PlayStage } from './PlayStage';

export type LearnStep = 'play' | 'look' | 'find' | 'read' | 'write';

const STEPS: Array<{ key: LearnStep; label: string; icon: string; optional?: boolean }> = [
  { key: 'play', label: '动动手', icon: '✋' },
  { key: 'look', label: '看一看', icon: '👀' },
  { key: 'find', label: '练一练', icon: '🔍' },
  { key: 'read', label: '自己读', icon: '🗣️' },
  { key: 'write', label: '描一描', icon: '✏️', optional: true },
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

/**
 * 构建带跨字关联干扰项的 5 选 1 字牌池：
 * 优先纳入真实关联/易混字（如 木/林、大/小、上/下、多/少），帮助孩子观察细微字形区别。
 */
function buildPracticeChoices(charDef: CharacterDef): string[] {
  const meta = CHAR_LITERACY_META[charDef.char];
  const pool: string[] = [charDef.char];
  if (meta) {
    for (const rel of meta.relatedChars) {
      if (pool.length >= 3) break;
      if (rel !== charDef.char && CHARACTERS[rel] && !pool.includes(rel)) {
        pool.push(rel);
      }
    }
  }
  for (const d of charDef.distractors) {
    if (pool.length >= 5) break;
    if (!pool.includes(d)) pool.push(d);
  }
  return shuffle(pool.slice(0, 5));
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
              <button class="step-pill ${s.optional ? 'is-optional' : ''}" data-step="${s.key}" data-idx="${idx}">
                <span class="step-pill-icon">${s.icon}</span>
                <span class="step-pill-label">${s.label}${s.optional ? '<em>选练</em>' : ''}</span>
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
      this.onExit(storage.isCharLearned(this.charDef.char));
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
    this.clearTimers();
    this.playStage?.destroy();
    this.playStage = null;
    this.writer = null;
    audio.stopVoice();

    this.currentStep = step;
    this.updateStepPills();

    const body = this.container.querySelector('#learn-body') as HTMLElement;
    body.innerHTML = '';
    this.setFooterActions([]);

    if (step === 'play') this.mountPlay(body);
    else if (step === 'look') this.mountLook(body);
    else if (step === 'find') this.mountFindAndTransfer(body);
    else if (step === 'read') this.mountIndependentRead(body);
    else if (step === 'write') this.mountOptionalWrite(body);
  }

  /** STEP 1: 动动手 — 从真实事物/恐龙场景发现汉字 */
  private mountPlay(body: HTMLElement) {
    this.playStage = new PlayStage(body, this.charDef, () => {
      storage.markStepDone(this.charDef.char, 'play');
      this.setFooterNext('看一看', () => this.goToStep('look'), true);
    });
  }

  /** STEP 2: 看一看 — 建立字音、字形、字义、生活联系与合理字际关联 */
  private mountLook(body: HTMLElement) {
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    const companionDino = getLookCompanionDino(region.id);
    const meta = CHAR_LITERACY_META[this.charDef.char];

    body.innerHTML = `
      <div class="look-stage">
        <div class="look-picture-card" style="background-image: url('${region.bgAsset}')">
          <div class="look-pictograph-badge">${this.charDef.char}</div>
          <img class="look-dino-buddy" src="${companionDino}" alt="中国恐龙伙伴" />
          ${
            meta
              ? `
            <div class="look-meaning-bubble">
              <div class="look-meaning-title">🔍 ${meta.shapeTip}</div>
            </div>
          `
              : ''
          }
        </div>

        <div class="look-char-card">
          <div class="look-pinyin">${this.charDef.pinyin}</div>
          <div class="look-hanzi kaiti-font">${this.charDef.char}</div>
          <div class="look-words">${meta ? meta.commonWords.join(' · ') : this.charDef.word}</div>
          ${
            meta
              ? `
            <div class="look-meta-chips">
              <div class="look-life-chip">🏠 ${meta.basicMeaning}</div>
              ${
                meta.relatedChars.length > 0
                  ? `<div class="look-relation-chip">🔗 ${meta.relationCategory}：${meta.relatedChars
                      .slice(0, 3)
                      .map((c) => `<strong class="kaiti-font">${c}</strong>`)
                      .join(' ')}</div>`
                  : ''
              }
            </div>
          `
              : ''
          }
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
    this.setFooterNext('练一练', () => this.goToStep('find'), true);
  }

  /**
   * STEP 3: 练一练 — 两段互补互动：
   * Round 1: 恐龙故事听音找字（保留故事推进乐趣，答错给字形温和线索，不惩罚）
   * Round 2: 换生活场景迁移认字（更换生活图与词组语境，默认不自动放音，区分独立迁移 vs 听提示完成）
   */
  private mountFindAndTransfer(body: HTMLElement) {
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    const meta = CHAR_LITERACY_META[this.charDef.char];

    const renderRound1ListenFind = () => {
      const choices = buildPracticeChoices(this.charDef);
      let solved = false;
      let hadMistake = false;
      let wrongCount = 0;

      body.innerHTML = `
        <div class="find-stage">
          <div class="find-story-window" style="background-image: url('${region.bgAsset}')">
            <div class="round-phase-tag">练习 1/2 · 听音帮恐龙找字</div>
            ${this.renderFindStoryMarkup()}
            <button class="find-listen-pill" id="find-replay-btn" aria-label="再听一次">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
                <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
                <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
              </svg>
              <span>听音找字</span>
            </button>
            <div class="gentle-clue-toast hidden" id="find-clue-toast" role="status"></div>
          </div>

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

      const clueToast = body.querySelector('#find-clue-toast') as HTMLElement;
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
            clueToast.classList.add('hidden');
            btn.classList.add('plaque-correct');
            body.querySelectorAll<HTMLButtonElement>('.identical-plaque').forEach((other) => {
              if (other !== btn) other.classList.add('plaque-dim');
            });
            audio.sfxCorrect();
            this.triggerFindStoryReward(body);
            storage.markStepDone(this.charDef.char, 'find', hadMistake);
            audio.playVoice(`char_${this.charDef.id}_find_ok`);
            this.addTimer(() => {
              this.setFooterNext('换个生活场景认一认', () => renderRound2ContextTransfer(), true);
            }, 900);
          } else {
            hadMistake = true;
            wrongCount += 1;
            btn.classList.remove('plaque-wobble');
            void btn.offsetWidth;
            btn.classList.add('plaque-wobble');
            audio.sfxGentleNudge();
            // 温和给出字形/生活观察线索，不惩罚，不让孩子盲猜
            if (meta) {
              clueToast.textContent = `💡 小提示：${meta.gentleClue}`;
              clueToast.classList.remove('hidden');
            }
            const encourager = wrongCount % 2 === 1 ? 'find_wrong_1' : 'find_wrong_2';
            audio.playVoiceSequence([encourager, `char_${this.charDef.id}_find_q`], 300);
          }
        });
      });
    };

    const renderRound2ContextTransfer = () => {
      this.setFooterActions([]);
      const transfer = meta.transferContexts[0];
      const choices = buildPracticeChoices(this.charDef);
      let solved = false;
      let usedHint = false;
      let hadMistake = false;

      body.innerHTML = `
        <div class="find-stage">
          <div class="transfer-scene-card" style="background: ${transfer.tint}">
            <div class="round-phase-tag transfer-tag">练习 2/2 · 换个生活场景认一认</div>
            <div class="transfer-visual-row">
              <div class="transfer-emoji-badge" aria-hidden="true">${transfer.emoji}</div>
              <div class="transfer-prompt-group">
                <div class="transfer-scene-label">🏠 ${transfer.sceneLabel}</div>
                <div class="transfer-prompt-text" id="transfer-prompt-text">${transfer.prompt}</div>
              </div>
            </div>
            <button class="transfer-hint-btn" id="transfer-hint-btn" type="button">
              <span>🔊</span> 需要语音提示
            </button>
            <div class="gentle-clue-toast hidden" id="transfer-clue-toast" role="status"></div>
          </div>

          <div class="find-plaque-row">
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

      const hintBtn = body.querySelector('#transfer-hint-btn') as HTMLButtonElement;
      const clueToast = body.querySelector('#transfer-clue-toast') as HTMLElement;
      const promptTextEl = body.querySelector('#transfer-prompt-text') as HTMLElement;

      // 默认不自动播放读音，鼓励孩子观察生活语境自己认出；点提示按钮则诚实记录 usedHint
      hintBtn.addEventListener('click', () => {
        usedHint = true;
        audio.sfxPop(0.95);
        clueToast.textContent = `💡 小线索：${meta.gentleClue}`;
        clueToast.classList.remove('hidden');
        audio.playVoice(`char_${this.charDef.id}_single`);
      });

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
            promptTextEl.innerHTML = `<span class="transfer-phrase-filled">✨ ${transfer.fullPhrase}</span>`;
            clueToast.classList.add('hidden');
            audio.sfxCorrect();
            audio.playVoice(`char_${this.charDef.id}_single`);

            const cleanIndependent = !usedHint && !hadMistake;
            storage.recordObservation(this.charDef.char, {
              taskType: 'context_transfer',
              independent: cleanIndependent,
              usedHint: usedHint || hadMistake,
              note: cleanIndependent
                ? `在「${transfer.sceneLabel}·${transfer.fullPhrase}」中无提示独立认出`
                : `在「${transfer.sceneLabel}」语境中借助提示完成`,
            });

            this.addTimer(() => {
              this.setFooterNext('自己试着读一读', () => this.goToStep('read'), true);
            }, 650);
          } else {
            hadMistake = true;
            usedHint = true;
            btn.classList.remove('plaque-wobble');
            void btn.offsetWidth;
            btn.classList.add('plaque-wobble');
            audio.sfxGentleNudge();
            clueToast.textContent = `没关系，看一看：${meta.gentleClue}`;
            clueToast.classList.remove('hidden');
            audio.playVoice(`char_${this.charDef.id}_single`);
          }
        });
      });
    };

    renderRound1ListenFind();
  }

  /**
   * STEP 4: 自己读 — 真正的无自动语音、无选项提示独立认读观察入口
   * 明确区分「自己直接读出来」vs「听提示后认出来」vs「需要再看看场景」
   */
  private mountIndependentRead(body: HTMLElement) {
    const meta = CHAR_LITERACY_META[this.charDef.char];
    let listenedBeforeJudge = false;
    let recorded = false;

    body.innerHTML = `
      <div class="independent-read-stage">
        <div class="independent-card">
          <div class="independent-badge">🗣️ 无提示独立认读 · 试着自己大声读出来</div>
          <div class="independent-glyph kaiti-font">${this.charDef.char}</div>

          <div class="independent-reveal-box hidden" id="indep-reveal-box">
            <span class="indep-pinyin">${this.charDef.pinyin}</span>
            <span class="indep-words">${meta.commonWords.slice(0, 2).join(' · ')}</span>
          </div>

          <button type="button" class="indep-check-voice-btn" id="indep-voice-btn">
            <span>🔊</span> 先试读，再点我听读音核对
          </button>

          <div class="independent-judge-row" id="indep-judge-row">
            <button type="button" class="judge-btn judge-direct" id="judge-direct-btn">
              <span class="judge-emoji">🌟</span>
              <span>自己直接读出来了</span>
            </button>
            <button type="button" class="judge-btn judge-hint" id="judge-hint-btn">
              <span class="judge-emoji">💡</span>
              <span>听提示后认出来了</span>
            </button>
            <button type="button" class="judge-btn judge-revisit" id="judge-revisit-btn">
              <span class="judge-emoji">🌱</span>
              <span>还不太熟，再看一看</span>
            </button>
          </div>

          <div class="indep-status-note hidden" id="indep-status-note" role="status"></div>
        </div>
      </div>
    `;

    const voiceBtn = body.querySelector('#indep-voice-btn') as HTMLButtonElement;
    const revealBox = body.querySelector('#indep-reveal-box') as HTMLElement;
    const statusNote = body.querySelector('#indep-status-note') as HTMLElement;
    const judgeRow = body.querySelector('#indep-judge-row') as HTMLElement;

    const showCompletionFooter = () => {
      this.setFooterActions([
        {
          id: 'learn-optional-write-btn',
          label: '✏️ 描一描（可选练笔顺）',
          variant: 'secondary',
          onClick: () => this.goToStep('write'),
        },
        {
          id: 'learn-finish-btn',
          label: '✨ 完成探索，返回岛屿',
          variant: 'primary',
          onClick: () => {
            this.destroy();
            this.onExit(true);
          },
        },
      ]);
    };

    voiceBtn.addEventListener('click', () => {
      if (!recorded) {
        listenedBeforeJudge = true;
      }
      revealBox.classList.remove('hidden');
      audio.playVoice(`char_${this.charDef.id}_single`);
    });

    const lockJudgement = (
      mode: 'direct' | 'hint' | 'revisit',
      feedbackText: string
    ) => {
      if (recorded) return;
      recorded = true;
      revealBox.classList.remove('hidden');
      judgeRow.classList.add('is-settled');

      if (mode === 'direct') {
        audio.sfxCorrect();
        audio.playVoice(`char_${this.charDef.id}_single`);
        storage.recordObservation(this.charDef.char, {
          taskType: 'independent_read',
          independent: true,
          usedHint: false,
          note: listenedBeforeJudge
            ? '试读后听音核对确认自己读对'
            : '无语音、无选项提示下直接独立读出',
        });
      } else if (mode === 'hint') {
        audio.sfxPop(1.05);
        audio.playVoice(`char_${this.charDef.id}_single`);
        storage.recordObservation(this.charDef.char, {
          taskType: 'independent_read',
          independent: false,
          usedHint: true,
          note: '听语音或借助线索后认出，已安排较早复习',
        });
      } else {
        audio.sfxPop(0.92);
        audio.playVoice(`char_${this.charDef.id}_look`);
        storage.recordObservation(this.charDef.char, {
          taskType: 'independent_read',
          independent: false,
          usedHint: true,
          note: '尚不熟悉，已标记回场景观察并优先复习',
        });
      }

      statusNote.textContent = feedbackText;
      statusNote.classList.remove('hidden');
      showCompletionFooter();
    };

    body.querySelector('#judge-direct-btn')?.addEventListener('click', () => {
      lockJudgement('direct', '🌟 太棒啦！不用提示自己就读出来啦！');
    });
    body.querySelector('#judge-hint-btn')?.addEventListener('click', () => {
      lockJudgement('hint', '👍 记住啦！过一两天小恐龙再陪你一起认一认。');
    });
    body.querySelector('#judge-revisit-btn')?.addEventListener('click', () => {
      lockJudgement('revisit', `🌱 没关系呀！${meta.gentleClue} 我们多见几次就熟悉啦。`);
    });
  }

  private renderFindStoryMarkup(): string {
    if (this.charDef.storyAction === 'bridge-plank') {
      return `
        <div class="story-bridge-wrap" id="find-story-actor">
          <svg viewBox="0 0 600 180" class="story-svg">
            <rect x="30" y="112" width="175" height="24" rx="6" fill="#b7773c" stroke="#663d18" stroke-width="4"/>
            <rect x="395" y="112" width="175" height="24" rx="6" fill="#b7773c" stroke="#663d18" stroke-width="4"/>
            <rect x="215" y="112" width="170" height="24" rx="6" fill="none" stroke="#fff6cc" stroke-width="4" stroke-dasharray="10 8" id="bridge-gap"/>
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
        <img id="story-dino" class="story-dino-img" src="${dinoSrc}" alt="中国小恐龙"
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

  /**
   * STEP 5 (可选练习): 描一描 — 米字格标准楷体笔顺描红 + 笔画语音领读
   * 明确作为可选书写趣味体验：不阻断返回、不因不写字扣分或否定识字掌握。
   */
  private mountOptionalWrite(body: HTMLElement) {
    const strokes = this.charDef.strokes;
    let currentStrokeIdx = 0;
    let writeDone = false;

    body.innerHTML = `
      <div class="write-stage">
        <div class="write-left-panel">
          <div class="stroke-guide-card">
            <div class="write-optional-pill">✏️ 可选练笔顺 · 写得开心就好</div>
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
                <span>🔄</span> 再描一遍
              </button>
            </div>
          </div>
        </div>

        <div class="mi-grid-frame" id="mi-grid-frame">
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

    // 随时允许直接返回，绝不强制必须写完才能离开
    this.setFooterActions([
      {
        id: 'write-skip-done-btn',
        label: '返回岛屿',
        variant: 'secondary',
        onClick: () => {
          this.destroy();
          this.onExit(storage.isCharLearned(this.charDef.char));
        },
      },
    ]);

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
        leniency: 1.65,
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
          strokeIdxEl.textContent = '笔顺描完啦！';
          strokeNameEl.textContent = '⭐ 真用心';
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
