import { CHARACTERS, type RegionId } from '../data/gameData';
import { CHAR_LITERACY_META } from '../data/literacyMeta';
import { audio } from '../services/audio';
import { storage } from '../services/storage';

export type ReviewTaskKind = 'independent_read' | 'context_transfer' | 'scene_revisit';

interface ReviewItem {
  char: string;
  kind: ReviewTaskKind;
  contextIdx: 0 | 1;
  reasonHint?: string;
}

export interface ReviewSessionOptions {
  title: string;
  chars: string[];
  regionId?: RegionId;
  onExit: (completedAll: boolean) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function buildReviewChoices(targetChar: string): string[] {
  const meta = CHAR_LITERACY_META[targetChar];
  const def = CHARACTERS[targetChar];
  const pool: string[] = [targetChar];

  // 优先纳入真实关联字做细微辨析（如 木/林、大/小、上/下、多/少）
  if (meta) {
    for (const rel of meta.relatedChars) {
      if (pool.length >= 3) break;
      if (rel !== targetChar && CHARACTERS[rel] && !pool.includes(rel)) {
        pool.push(rel);
      }
    }
  }
  if (def) {
    for (const d of def.distractors) {
      if (pool.length >= 5) break;
      if (!pool.includes(d)) pool.push(d);
    }
  }
  for (const fallback of Object.keys(CHARACTERS)) {
    if (pool.length >= 5) break;
    if (!pool.includes(fallback)) pool.push(fallback);
  }
  return shuffle(pool.slice(0, 5));
}

/**
 * 温和的恐龙脚印复习与场景迁移体验：
 * - 不强制打卡、无倒计时焦虑、答错不惩罚也不扣奖励；
 * - 交替呈现「无提示独立认读」「更换生活语境场景迁移」「场景回看巩固」；
 * - 根据真实表现动态更新 6 级掌握状态与下一次建议复习间隔。
 */
export class ReviewSession {
  private container: HTMLElement;
  private options: ReviewSessionOptions;
  private items: ReviewItem[];
  private idx = 0;
  private timers: number[] = [];

  constructor(container: HTMLElement, options: ReviewSessionOptions) {
    this.container = container;
    this.options = options;
    this.items = this.planItems(options.chars);
    this.renderCurrent();
  }

  private planItems(chars: string[]): ReviewItem[] {
    const unique = Array.from(new Set(chars.filter((c) => Boolean(CHARACTERS[c]))));
    return shuffle(unique).map((ch, i): ReviewItem => {
      const p = storage.getCharProgress(ch);
      if (p.consecutiveMisses >= 2) {
        return { char: ch, kind: 'scene_revisit', contextIdx: 1, reasonHint: '先回场景暖暖身' };
      }
      if (p.transferFailCount > p.transferPassCount) {
        return { char: ch, kind: 'context_transfer', contextIdx: 1, reasonHint: '换个生活场景认一认' };
      }
      // 交替安排「无提示独立认读」与「生活场景迁移（使用第 2 套生活图避免机械重复）」
      const kind: ReviewTaskKind = i % 2 === 0 ? 'independent_read' : 'context_transfer';
      return { char: ch, kind, contextIdx: 1 };
    });
  }

  private clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
  }

  private addTimer(fn: () => void, ms: number) {
    this.timers.push(window.setTimeout(fn, ms));
  }

  private advance() {
    this.clearTimers();
    audio.stopVoice();
    this.idx += 1;
    if (this.idx < this.items.length) {
      this.renderCurrent();
    } else {
      this.renderComplete();
    }
  }

  private renderShell(mainHtml: string) {
    this.container.innerHTML = `
      <div class="review-screen">
        <header class="learn-topbar">
          <button class="round-nav-btn" id="review-exit-btn" aria-label="随时退出">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>
          <div class="region-title-pill" style="--accent: #4aa56a">
            <span>🐾 ${this.options.title}</span>
            <span>${Math.min(this.idx + 1, this.items.length)} / ${this.items.length}</span>
          </div>
          <div style="width: 48px"></div>
        </header>
        <main class="review-main" id="review-main">${mainHtml}</main>
      </div>
    `;

    this.container.querySelector('#review-exit-btn')?.addEventListener('click', () => {
      this.destroy();
      audio.stopVoice();
      audio.sfxPageFlip();
      this.options.onExit(false);
    });
  }

  private renderCurrent() {
    if (this.items.length === 0) {
      this.options.onExit(false);
      return;
    }
    const item = this.items[this.idx];
    if (item.kind === 'scene_revisit') {
      this.renderSceneRevisit(item);
    } else if (item.kind === 'independent_read') {
      this.renderIndependentRead(item);
    } else {
      this.renderContextTransfer(item);
    }
  }

  /** 多次未认出时：先温和回到生活与字形理解，不机械反复考错题 */
  private renderSceneRevisit(item: ReviewItem) {
    const def = CHARACTERS[item.char];
    const meta = CHAR_LITERACY_META[item.char];
    const transfer = meta.transferContexts[1];

    this.renderShell(`
      <div class="independent-card pop-in">
        <div class="independent-badge">🌱 先回场景暖暖身，不着急答题</div>
        <div class="revisit-hero-row">
          <div class="revisit-glyph kaiti-font">${item.char}</div>
          <div class="revisit-info">
            <div class="indep-pinyin">${def.pinyin}</div>
            <div class="revisit-meaning">${meta.basicMeaning}</div>
            <div class="revisit-clue">🔍 ${meta.shapeTip}</div>
            <div class="revisit-life">${transfer.emoji} ${transfer.fullPhrase}</div>
          </div>
        </div>
        <div class="learn-footer-actions">
          <button type="button" class="secondary-next-btn" id="revisit-voice-btn">🔊 再听一遍</button>
          <button type="button" class="big-next-btn" id="revisit-next-btn">记住了，继续探索 ›</button>
        </div>
      </div>
    `);

    const speak = () => audio.playVoice(`char_${def.id}_look`);
    speak();
    this.container.querySelector('#revisit-voice-btn')?.addEventListener('click', speak);
    this.container.querySelector('#revisit-next-btn')?.addEventListener('click', () => {
      audio.sfxPop(1.05);
      storage.recordObservation(item.char, {
        taskType: 'review',
        independent: false,
        usedHint: true,
        isReview: true,
        note: '回场景重新理解字义与字形，准备下次尝试独立认读',
      });
      this.advance();
    });
  }

  /** 无自动语音、无选项提示的独立认读卡片 */
  private renderIndependentRead(item: ReviewItem) {
    const def = CHARACTERS[item.char];
    const meta = CHAR_LITERACY_META[item.char];
    let locked = false;

    this.renderShell(`
      <div class="independent-card pop-in">
        <div class="independent-badge">🗣️ 独立认读 · 不放声音，看看自己认不认识</div>
        <div class="independent-glyph kaiti-font">${item.char}</div>

        <div class="independent-reveal-box hidden" id="rev-reveal">
          <span class="indep-pinyin">${def.pinyin}</span>
          <span class="indep-words">${meta.commonWords.slice(0, 2).join(' · ')}</span>
        </div>

        <button type="button" class="indep-check-voice-btn" id="rev-voice-btn">
          <span>🔊</span> 听读音核对
        </button>

        <div class="independent-judge-row">
          <button type="button" class="judge-btn judge-direct" id="rev-direct-btn">
            <span class="judge-emoji">🌟</span>
            <span>直接读出来了</span>
          </button>
          <button type="button" class="judge-btn judge-hint" id="rev-hint-btn">
            <span class="judge-emoji">💡</span>
            <span>提示后认出</span>
          </button>
          <button type="button" class="judge-btn judge-revisit" id="rev-miss-btn">
            <span class="judge-emoji">🌱</span>
            <span>还不认识</span>
          </button>
        </div>
      </div>
    `);

    const reveal = this.container.querySelector('#rev-reveal') as HTMLElement;
    this.container.querySelector('#rev-voice-btn')?.addEventListener('click', () => {
      reveal.classList.remove('hidden');
      audio.playVoice(`char_${def.id}_single`);
    });

    const settle = (mode: 'direct' | 'hint' | 'miss') => {
      if (locked) return;
      locked = true;
      reveal.classList.remove('hidden');
      if (mode === 'direct') {
        audio.sfxCorrect();
        audio.playVoice(`char_${def.id}_single`);
        storage.recordObservation(item.char, {
          taskType: 'independent_read',
          independent: true,
          usedHint: false,
          isReview: true,
          note: '复习环节无提示直接独立读出',
        });
      } else if (mode === 'hint') {
        audio.sfxPop(1.0);
        audio.playVoice(`char_${def.id}_single`);
        storage.recordObservation(item.char, {
          taskType: 'independent_read',
          independent: false,
          usedHint: true,
          isReview: true,
          note: '复习环节听提示后认出',
        });
      } else {
        audio.sfxPop(0.9);
        audio.playVoice(`char_${def.id}_look`);
        storage.recordObservation(item.char, {
          taskType: 'independent_read',
          independent: false,
          usedHint: true,
          isReview: true,
          note: '复习时暂未认出，已安排优先回场景巩固',
        });
      }
      this.addTimer(() => this.advance(), 850);
    };

    this.container.querySelector('#rev-direct-btn')?.addEventListener('click', () => settle('direct'));
    this.container.querySelector('#rev-hint-btn')?.addEventListener('click', () => settle('hint'));
    this.container.querySelector('#rev-miss-btn')?.addEventListener('click', () => settle('miss'));
  }

  /** 换生活图片与生活词组语境迁移识别（无自动提示，使用第 2 套生活场景） */
  private renderContextTransfer(item: ReviewItem) {
    const def = CHARACTERS[item.char];
    const meta = CHAR_LITERACY_META[item.char];
    const transfer = meta.transferContexts[item.contextIdx];
    const choices = buildReviewChoices(item.char);
    let solved = false;
    let usedHint = false;
    let hadMistake = false;

    this.renderShell(`
      <div class="find-stage pop-in">
        <div class="transfer-scene-card" style="background: ${transfer.tint}">
          <div class="round-phase-tag transfer-tag">🏠 生活场景迁移 · 找出空缺的字</div>
          <div class="transfer-visual-row">
            <div class="transfer-emoji-badge" aria-hidden="true">${transfer.emoji}</div>
            <div class="transfer-prompt-group">
              <div class="transfer-scene-label">${transfer.sceneLabel}</div>
              <div class="transfer-prompt-text" id="rev-transfer-prompt">${transfer.prompt}</div>
            </div>
          </div>
          <button class="transfer-hint-btn" id="rev-transfer-hint-btn" type="button">
            <span>🔊</span> 听一听提示
          </button>
          <div class="gentle-clue-toast hidden" id="rev-transfer-clue" role="status"></div>
        </div>

        <div class="find-plaque-row">
          ${choices
            .map(
              (c) => `
            <button class="identical-plaque kaiti-font" data-char="${c}">${c}</button>
          `
            )
            .join('')}
        </div>
      </div>
    `);

    const clueEl = this.container.querySelector('#rev-transfer-clue') as HTMLElement;
    const promptEl = this.container.querySelector('#rev-transfer-prompt') as HTMLElement;

    this.container.querySelector('#rev-transfer-hint-btn')?.addEventListener('click', () => {
      usedHint = true;
      audio.sfxPop(0.95);
      clueEl.textContent = `💡 ${meta.gentleClue}`;
      clueEl.classList.remove('hidden');
      audio.playVoice(`char_${def.id}_single`);
    });

    this.container.querySelectorAll<HTMLButtonElement>('.identical-plaque').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solved) return;
        const picked = btn.dataset.char!;
        if (picked === item.char) {
          solved = true;
          btn.classList.add('plaque-correct');
          this.container.querySelectorAll<HTMLButtonElement>('.identical-plaque').forEach((o) => {
            if (o !== btn) o.classList.add('plaque-dim');
          });
          promptEl.innerHTML = `<span class="transfer-phrase-filled">✨ ${transfer.fullPhrase}</span>`;
          clueEl.classList.add('hidden');
          audio.sfxCorrect();
          audio.playVoice(`char_${def.id}_single`);

          const clean = !usedHint && !hadMistake;
          storage.recordObservation(item.char, {
            taskType: 'context_transfer',
            independent: clean,
            usedHint: usedHint || hadMistake,
            isReview: true,
            note: clean
              ? `复习迁移：在「${transfer.sceneLabel}·${transfer.fullPhrase}」中独立认出`
              : `复习迁移：在「${transfer.sceneLabel}」中借助提示完成`,
          });

          this.addTimer(() => this.advance(), 950);
        } else {
          hadMistake = true;
          usedHint = true;
          btn.classList.remove('plaque-wobble');
          void btn.offsetWidth;
          btn.classList.add('plaque-wobble');
          audio.sfxGentleNudge();
          clueEl.textContent = `慢慢看哦：${meta.gentleClue}`;
          clueEl.classList.remove('hidden');
          audio.playVoice(`char_${def.id}_single`);
        }
      });
    });
  }

  private renderComplete() {
    audio.sfxCorrect();
    audio.playVoice('review_complete');
    this.renderShell(`
      <div class="independent-card pop-in">
        <div style="font-size: 58px">🦕✨</div>
        <h2 style="margin: 0; font-size: 26px; color: #462f1d;">本次恐龙足迹复习完成啦！</h2>
        <p style="margin: 0; font-size: 16px; color: #7a5937; font-weight: 700;">
          你认真观察了 ${this.items.length} 个汉字，小恐龙为你点赞！
        </p>
        <button type="button" class="big-next-btn" id="review-finish-btn">继续去恐龙地图探险</button>
      </div>
    `);
    this.container.querySelector('#review-finish-btn')?.addEventListener('click', () => {
      this.destroy();
      audio.stopVoice();
      audio.sfxPageFlip();
      this.options.onExit(true);
    });
  }

  public destroy() {
    this.clearTimers();
  }
}
