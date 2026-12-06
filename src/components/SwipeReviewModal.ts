import { CHARACTERS, REGIONS } from '../data/gameData';
import { CHAR_LITERACY_META } from '../data/literacyMeta';
import { audio } from '../services/audio';
import { storage } from '../services/storage';

type DeckFilter = 'learned' | 'unknown' | 'all';

const ALL_CHARS: string[] = REGIONS.flatMap((r) => r.chars).filter((ch) => Boolean(CHARACTERS[ch]));

const MIZIGE_SVG = `
  <svg class="pure-grid-svg" viewBox="0 0 240 240" aria-hidden="true">
    <rect x="6" y="6" width="228" height="228" rx="28" fill="none" stroke="rgba(214,173,108,0.28)" stroke-width="1.8"/>
    <line x1="120" y1="10" x2="120" y2="230" stroke="rgba(214,173,108,0.34)" stroke-width="1.5" stroke-dasharray="6 7"/>
    <line x1="10" y1="120" x2="230" y2="120" stroke="rgba(214,173,108,0.34)" stroke-width="1.5" stroke-dasharray="6 7"/>
    <line x1="18" y1="18" x2="222" y2="222" stroke="rgba(214,173,108,0.16)" stroke-width="1.2" stroke-dasharray="5 8"/>
    <line x1="222" y1="18" x2="18" y2="222" stroke="rgba(214,173,108,0.16)" stroke-width="1.2" stroke-dasharray="5 8"/>
  </svg>
`;

const PREVIEW_THRESHOLD = 34;
const COMMIT_THRESHOLD = 85;
const FAST_SWIPE_DISTANCE = 44;
const FAST_SWIPE_VELOCITY = 0.48; // px/ms
const FLYOUT_DURATION_MS = 280;

function getReviewWords(ch: string, fallbackWordField: string): string[] {
  const metaWords = CHAR_LITERACY_META[ch]?.commonWords;
  if (metaWords && metaWords.length >= 2) {
    return metaWords.slice(0, 2);
  }
  return fallbackWordField
    .split(/[、，,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 2);
}

function renderHighlightedWord(word: string, targetChar: string): string {
  return word.split(targetChar).join(`<span class="pure-word-hl">${targetChar}</span>`);
}

export function getLearnedCharsForReview(): string[] {
  return ALL_CHARS.filter((ch) => storage.isCharLearned(ch) || storage.getMasteryLevel(ch) !== 'unseen');
}

export function showSwipeReviewModal(modalLayer: HTMLElement, onClose?: () => void) {
  let closed = false;
  let isAnimating = false;
  let justDragged = false;
  let pendingTimers: number[] = [];

  // Track characters marked unknown in this modal session so they immediately appear in 「不认识 (M)」
  const sessionUnknownSet = new Set<string>();

  const getUnknownChars = (): string[] => {
    const recSet = new Set(storage.getReviewRecommendations().map((r) => r.char));
    return ALL_CHARS.filter((ch) => {
      if (sessionUnknownSet.has(ch)) return true;
      if (storage.isCharFragile(ch)) return true;
      if (recSet.has(ch)) return true;
      const p = storage.getCharProgress(ch);
      return p.mastery !== 'unseen' && p.consecutiveMisses >= 1;
    });
  };

  const getCharsForFilter = (filter: DeckFilter): string[] => {
    if (filter === 'learned') return getLearnedCharsForReview();
    if (filter === 'unknown') return getUnknownChars();
    return [...ALL_CHARS];
  };

  const initialLearned = getLearnedCharsForReview();
  let activeFilter: DeckFilter = initialLearned.length > 0 ? 'learned' : 'all';
  let deck: string[] = getCharsForFilter(activeFilter);
  let currentIndex = 0;
  let usedPeekVoice = false;
  let requeuedInRound = new Set<string>();
  let roundStatus = new Map<string, 'know' | 'unknown'>();
  let isCustomRetryRound = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'swipe-review-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', '极简字卡滑动复习');

  backdrop.innerHTML = `
    <div class="swipe-review-top">
      <div class="swipe-set-pills" role="tablist" aria-label="复习字集切换">
        <button class="swipe-set-pill" type="button" role="tab" data-filter="learned"></button>
        <button class="swipe-set-pill" type="button" role="tab" data-filter="unknown"></button>
        <button class="swipe-set-pill" type="button" role="tab" data-filter="all"></button>
      </div>
      <div class="swipe-top-right">
        <span class="swipe-counter" data-role="counter"></span>
        <button class="swipe-close-btn" type="button" data-role="close" aria-label="关闭复习">✕</button>
      </div>
    </div>

    <div class="pure-stack-stage" data-role="stage"></div>

    <div class="swipe-gesture-cue" data-role="cue">
      <button class="cue-tap know" type="button" data-role="tap-left">← 左滑 认识了</button>
      <span class="cue-sep" aria-hidden="true">·</span>
      <button class="cue-tap unknown" type="button" data-role="tap-right">右滑 不认识 →</button>
    </div>
  `;

  modalLayer.appendChild(backdrop);

  const stageEl = backdrop.querySelector('[data-role="stage"]') as HTMLElement;
  const counterEl = backdrop.querySelector('[data-role="counter"]') as HTMLElement;
  const cueEl = backdrop.querySelector('[data-role="cue"]') as HTMLElement;
  const closeBtn = backdrop.querySelector('[data-role="close"]') as HTMLButtonElement;
  const tapLeftBtn = backdrop.querySelector('[data-role="tap-left"]') as HTMLButtonElement;
  const tapRightBtn = backdrop.querySelector('[data-role="tap-right"]') as HTMLButtonElement;
  const filterBtns = Array.from(backdrop.querySelectorAll<HTMLButtonElement>('.swipe-set-pill'));

  let activeCardEl: HTMLElement | null = null;
  let activeKnowStamp: HTMLElement | null = null;
  let activeUnknownStamp: HTMLElement | null = null;
  let activeSoundBtn: HTMLButtonElement | null = null;
  let activeSoundTxt: HTMLElement | null = null;

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      pendingTimers = pendingTimers.filter((t) => t !== id);
      if (!closed) fn();
    }, ms);
    pendingTimers.push(id);
  };

  const clearTimers = () => {
    for (const id of pendingTimers) {
      window.clearTimeout(id);
    }
    pendingTimers = [];
  };

  const syncHeaderCounts = () => {
    const learnedCount = getLearnedCharsForReview().length;
    const unknownCount = getUnknownChars().length;

    for (const btn of filterBtns) {
      const f = btn.dataset.filter as DeckFilter;
      const isSelected = !isCustomRetryRound && f === activeFilter;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      if (f === 'learned') {
        btn.textContent = `已学 (${learnedCount})`;
      } else if (f === 'unknown') {
        btn.textContent = `不认识 (${unknownCount})`;
      } else {
        btn.textContent = `全部 ${ALL_CHARS.length} 字`;
      }
    }

    if (deck.length === 0) {
      counterEl.textContent = '0 / 0';
    } else if (currentIndex >= deck.length) {
      counterEl.textContent = `${deck.length} / ${deck.length}`;
    } else {
      counterEl.textContent = `${currentIndex + 1} / ${deck.length}`;
    }
  };

  const startRound = (chars: string[], customRetry = false) => {
    clearTimers();
    audio.stopVoice();
    isAnimating = false;
    isCustomRetryRound = customRetry;
    deck = [...chars];
    currentIndex = 0;
    usedPeekVoice = false;
    requeuedInRound = new Set<string>();
    roundStatus = new Map<string, 'know' | 'unknown'>();
    renderStage(false);
  };

  const switchFilter = (nextFilter: DeckFilter) => {
    activeFilter = nextFilter;
    audio.sfxPop(1.02);
    startRound(getCharsForFilter(nextFilter), false);
  };

  const renderEmptyCard = () => {
    activeCardEl = null;
    activeKnowStamp = null;
    activeUnknownStamp = null;
    activeSoundBtn = null;
    activeSoundTxt = null;
    cueEl.classList.add('is-hidden');

    const isUnknownTab = activeFilter === 'unknown';
    const title = isUnknownTab
      ? '太棒啦！当前没有不认识的字'
      : '还没有已学汉字，先看看全部字卡吧';
    const icon = isUnknownTab ? '🌟' : '🌱';

    stageEl.innerHTML = `
      <div class="pure-state-card" data-role="empty-card">
        <div class="pure-state-icon" aria-hidden="true">${icon}</div>
        <h3 class="pure-state-title">${title}</h3>
        <div class="pure-state-actions">
          <button class="pure-state-btn primary" type="button" data-action="switch-all">切换到全部 ${ALL_CHARS.length} 字</button>
          <button class="pure-state-btn subtle" type="button" data-action="close-modal">返回地图</button>
        </div>
      </div>
    `;

    stageEl.querySelector('[data-action="switch-all"]')?.addEventListener('click', () => {
      switchFilter('all');
    });
    stageEl.querySelector('[data-action="close-modal"]')?.addEventListener('click', handleClose);
  };

  const renderSummaryCard = () => {
    activeCardEl = null;
    activeKnowStamp = null;
    activeUnknownStamp = null;
    activeSoundBtn = null;
    activeSoundTxt = null;
    cueEl.classList.add('is-hidden');

    const unknownList: string[] = [];
    let knownCount = 0;
    for (const [ch, status] of roundStatus.entries()) {
      if (status === 'know') {
        knownCount += 1;
      } else {
        unknownList.push(ch);
      }
    }
    const unknownCount = unknownList.length;

    stageEl.innerHTML = `
      <div class="pure-state-card" data-role="summary-card">
        <div class="pure-state-icon" aria-hidden="true">${unknownCount === 0 ? '🎉' : '✨'}</div>
        <h3 class="pure-state-title">${unknownCount === 0 ? '这一轮全都认识啦！' : '本轮字卡复习完成'}</h3>
        <div class="pure-summary-stats">
          <span class="pure-stat-know">认识了 ${knownCount} 个</span>
          <span class="pure-stat-dot" aria-hidden="true">·</span>
          <span class="pure-stat-unknown">不认识 ${unknownCount} 个</span>
        </div>
        <div class="pure-state-actions">
          ${
            unknownCount > 0
              ? `<button class="pure-state-btn primary" type="button" data-action="retry-unknown">🔁 重刷不认识的 ${unknownCount} 个字</button>`
              : ''
          }
          <button class="pure-state-btn ${unknownCount === 0 ? 'primary' : ''}" type="button" data-action="replay-round">🔄 再刷一轮</button>
          <button class="pure-state-btn subtle" type="button" data-action="close-modal">返回地图</button>
        </div>
      </div>
    `;

    stageEl.querySelector('[data-action="retry-unknown"]')?.addEventListener('click', () => {
      audio.sfxPageFlip();
      startRound(unknownList, true);
    });
    stageEl.querySelector('[data-action="replay-round"]')?.addEventListener('click', () => {
      audio.sfxPageFlip();
      startRound(getCharsForFilter(activeFilter), false);
    });
    stageEl.querySelector('[data-action="close-modal"]')?.addEventListener('click', handleClose);
  };

  const bindCardDrag = (cardEl: HTMLElement) => {
    let dragging = false;
    let pointerId: number | null = null;
    let startX = 0;
    let curX = 0;
    let startTime = 0;

    const resetPreview = () => {
      cardEl.classList.remove('is-preview-know', 'is-preview-unknown');
      activeKnowStamp?.classList.remove('is-visible');
      activeUnknownStamp?.classList.remove('is-visible');
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isAnimating || closed) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if ((e.target as HTMLElement | null)?.closest('button')) return;

      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      curX = 0;
      startTime = performance.now();
      cardEl.setPointerCapture(e.pointerId);
      cardEl.classList.add('is-dragging');
      cardEl.style.transition = 'none';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      curX = e.clientX - startX;
      cardEl.style.transform = `translate3d(${curX}px, 0, 0) rotate(${(curX * 0.055).toFixed(2)}deg)`;

      if (curX < -PREVIEW_THRESHOLD) {
        cardEl.classList.add('is-preview-know');
        cardEl.classList.remove('is-preview-unknown');
        activeKnowStamp?.classList.add('is-visible');
        activeUnknownStamp?.classList.remove('is-visible');
      } else if (curX > PREVIEW_THRESHOLD) {
        cardEl.classList.add('is-preview-unknown');
        cardEl.classList.remove('is-preview-know');
        activeUnknownStamp?.classList.add('is-visible');
        activeKnowStamp?.classList.remove('is-visible');
      } else {
        resetPreview();
      }
    };

    const finishDrag = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      cardEl.classList.remove('is-dragging');
      if (cardEl.hasPointerCapture(e.pointerId)) {
        cardEl.releasePointerCapture(e.pointerId);
      }

      const elapsed = Math.max(1, performance.now() - startTime);
      const velocityX = curX / elapsed;
      if (Math.abs(curX) > 6) {
        justDragged = true;
        scheduleTimer(() => {
          justDragged = false;
        }, 120);
      }

      if (curX < -COMMIT_THRESHOLD || (curX < -FAST_SWIPE_DISTANCE && velocityX < -FAST_SWIPE_VELOCITY)) {
        commitSwipe('left');
      } else if (curX > COMMIT_THRESHOLD || (curX > FAST_SWIPE_DISTANCE && velocityX > FAST_SWIPE_VELOCITY)) {
        commitSwipe('right');
      } else {
        cardEl.style.transition = 'transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.18s ease, box-shadow 0.18s ease';
        cardEl.style.transform = '';
        resetPreview();
      }
    };

    cardEl.addEventListener('pointerdown', onPointerDown);
    cardEl.addEventListener('pointermove', onPointerMove);
    cardEl.addEventListener('pointerup', finishDrag);
    cardEl.addEventListener('pointercancel', finishDrag);
  };

  const renderStage = (animateEnter: boolean) => {
    syncHeaderCounts();

    if (deck.length === 0) {
      renderEmptyCard();
      return;
    }

    if (currentIndex >= deck.length) {
      renderSummaryCard();
      return;
    }

    const ch = deck[currentIndex];
    const charDef = CHARACTERS[ch];
    if (!charDef) {
      currentIndex += 1;
      renderStage(false);
      return;
    }

    usedPeekVoice = false;
    cueEl.classList.remove('is-hidden');

    const behindCount = deck.length - 1 - currentIndex;
    const showBack2 = behindCount >= 2;
    const showBack1 = behindCount >= 1;
    const reviewWords = getReviewWords(charDef.char, charDef.word);
    const wordsHtml = reviewWords
      .map((w) => `<span class="pure-word-pill">${renderHighlightedWord(w, charDef.char)}</span>`)
      .join('');

    stageEl.innerHTML = `
      <div class="pure-card-stack">
        ${showBack2 ? '<div class="pure-card-back b2" aria-hidden="true"></div>' : ''}
        ${showBack1 ? '<div class="pure-card-back b1" aria-hidden="true"></div>' : ''}
        <div class="pure-card-front ${animateEnter ? 'is-entering' : ''}" data-role="card" data-char="${charDef.char}">
          <div class="pure-stamp know" data-role="stamp-know" aria-hidden="true">认识了</div>
          <div class="pure-stamp unknown" data-role="stamp-unknown" aria-hidden="true">不认识</div>
          <div class="pure-hero-area">
            <div class="pure-grid-box">
              ${MIZIGE_SVG}
              <div class="pure-hanzi kaiti-font" data-role="glyph">${charDef.char}</div>
            </div>
          </div>
          <div class="pure-bottom-cluster">
            <div class="pure-words-row" aria-label="常用组词">
              ${wordsHtml}
            </div>
            <button class="pure-card-sound" type="button" data-role="sound-btn" aria-label="听读音与组词">
              <span aria-hidden="true">🔊</span>
              <span data-role="sound-txt">听读音</span>
            </button>
          </div>
        </div>
      </div>
    `;

    activeCardEl = stageEl.querySelector('[data-role="card"]') as HTMLElement;
    activeKnowStamp = stageEl.querySelector('[data-role="stamp-know"]') as HTMLElement;
    activeUnknownStamp = stageEl.querySelector('[data-role="stamp-unknown"]') as HTMLElement;
    activeSoundBtn = stageEl.querySelector('[data-role="sound-btn"]') as HTMLButtonElement;
    activeSoundTxt = stageEl.querySelector('[data-role="sound-txt"]') as HTMLElement;

    activeSoundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isAnimating || closed) return;
      audio.unlock();
      usedPeekVoice = true;
      if (activeSoundTxt) {
        activeSoundTxt.textContent = charDef.pinyin;
      }
      activeSoundBtn?.classList.add('is-revealed');
      void audio.playVoice(`char_${charDef.id}_read`);
    });

    bindCardDrag(activeCardEl);
  };

  const commitSwipe = (direction: 'left' | 'right') => {
    if (isAnimating || closed || !activeCardEl || currentIndex >= deck.length) return;
    const ch = deck[currentIndex];
    const charDef = CHARACTERS[ch];
    if (!charDef) return;

    isAnimating = true;
    audio.unlock();

    if (direction === 'left') {
      activeCardEl.classList.add('is-preview-know');
      activeCardEl.classList.remove('is-preview-unknown');
      activeKnowStamp?.classList.add('is-visible');
      activeUnknownStamp?.classList.remove('is-visible');

      audio.sfxCorrect();
      storage.recordObservation(ch, {
        taskType: 'review',
        independent: !usedPeekVoice,
        usedHint: usedPeekVoice,
        isReview: true,
        note: usedPeekVoice ? '极简字卡复习听音后左滑认识' : '极简字卡复习左滑无提示独立认出',
      });

      roundStatus.set(ch, 'know');
      if (!usedPeekVoice) {
        sessionUnknownSet.delete(ch);
      }
    } else {
      activeCardEl.classList.add('is-preview-unknown');
      activeCardEl.classList.remove('is-preview-know');
      activeUnknownStamp?.classList.add('is-visible');
      activeKnowStamp?.classList.remove('is-visible');

      if (activeSoundTxt) {
        activeSoundTxt.textContent = charDef.pinyin;
      }
      activeSoundBtn?.classList.add('is-revealed');

      audio.sfxGentleNudge();
      scheduleTimer(() => {
        void audio.playVoice(`char_${charDef.id}_read`);
      }, 110);

      storage.recordObservation(ch, {
        taskType: 'review',
        independent: false,
        usedHint: true,
        isReview: true,
        note: '极简字卡复习右滑标记不认识，待再次巩固',
      });

      roundStatus.set(ch, 'unknown');
      sessionUnknownSet.add(ch);
      if (!requeuedInRound.has(ch)) {
        requeuedInRound.add(ch);
        deck.push(ch);
      }
    }

    syncHeaderCounts();

    const flyX = direction === 'left' ? -460 : 460;
    const flyDeg = direction === 'left' ? -22 : 22;
    activeCardEl.style.transition = `transform ${FLYOUT_DURATION_MS}ms ease, opacity ${FLYOUT_DURATION_MS - 30}ms ease`;
    activeCardEl.style.transform = `translate3d(${flyX}px, -16px, 0) rotate(${flyDeg}deg)`;
    activeCardEl.style.opacity = '0';

    scheduleTimer(() => {
      currentIndex += 1;
      isAnimating = false;
      renderStage(true);
    }, FLYOUT_DURATION_MS);
  };

  const handleClose = () => {
    if (closed) return;
    closed = true;
    clearTimers();
    audio.stopVoice();
    audio.sfxPop(0.95);
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    onClose?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (closed) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      handleClose();
    } else if (e.key === 'ArrowLeft') {
      if (deck.length > 0 && currentIndex < deck.length && !isAnimating) {
        e.preventDefault();
        commitSwipe('left');
      }
    } else if (e.key === 'ArrowRight') {
      if (deck.length > 0 && currentIndex < deck.length && !isAnimating) {
        e.preventDefault();
        commitSwipe('right');
      }
    }
  };

  window.addEventListener('keydown', onKeyDown);

  closeBtn.addEventListener('click', handleClose);
  tapLeftBtn.addEventListener('click', () => commitSwipe('left'));
  tapRightBtn.addEventListener('click', () => commitSwipe('right'));

  for (const btn of filterBtns) {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter as DeckFilter;
      if (!f) return;
      switchFilter(f);
    });
  }

  backdrop.addEventListener('click', (e) => {
    if (justDragged) return;
    if (e.target === backdrop || e.target === stageEl) {
      handleClose();
    }
  });

  renderStage(false);
}
