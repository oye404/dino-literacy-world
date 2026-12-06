import { CHARACTERS, REGIONS, type RegionId } from '../data/gameData';
import { STORY_BOOKS, getStoryBookByRegion, type StoryBookDef, type StoryPageDef } from '../data/storyBooks';
import { audio } from '../services/audio';
import { storage } from '../services/storage';

/** Pad page number as two-digit storybook folio (e.g., 01, 02) */
function formatFolioNum(n: number): string {
  return String(n).padStart(2, '0');
}

/** Render a story sentence where learned/target characters become interactive clickable word-gems */
function renderInteractiveSentence(page: StoryPageDef, foundTarget: boolean): string {
  const highlightSet = new Set(page.highlightChars);
  const promptChar = page.findCharPrompt?.targetChar;
  return Array.from(page.text)
    .map((ch) => {
      if (highlightSet.has(ch) && CHARACTERS[ch]) {
        const isPrompt = promptChar === ch;
        const extra = isPrompt && foundTarget ? ' is-found' : isPrompt ? ' is-find-target' : '';
        return `<button type="button" class="story-word-gem kaiti-font${extra}" data-word-char="${ch}" aria-label="点读「${ch}」字">${ch}</button>`;
      }
      return `<span class="story-plain-ch">${ch}</span>`;
    })
    .join('');
}

export function showStorybookModal(
  modalLayer: HTMLElement,
  regionId: RegionId,
  onClose?: (completed: boolean) => void
) {
  const book: StoryBookDef = getStoryBookByRegion(regionId);
  const totalSteps = book.pages.length + 1; // 4 story pages + 1 interactive quiz spread
  let stepIdx = 0;
  let selfReadMode = false;
  let quizSolved = false;
  let hadQuizWrong = false;
  let closed = false;
  const pageFoundSet = new Set<number>();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop storybook-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `恐龙绘本：${book.title}`);
  backdrop.style.setProperty('--book-accent', book.accent);

  const close = () => {
    if (closed) return;
    closed = true;
    audio.stopVoice();
    audio.sfxPageFlip();
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    onClose?.(quizSolved);
  };

  const goPrev = () => {
    if (stepIdx <= 0) return;
    stepIdx -= 1;
    audio.sfxPageFlip();
    renderPage('prev');
  };

  const goNext = () => {
    if (stepIdx >= totalSteps - 1) return;
    stepIdx += 1;
    audio.sfxPageFlip();
    renderPage('next');
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      close();
    } else if (e.key === 'ArrowLeft') {
      goPrev();
    } else if (e.key === 'ArrowRight' && stepIdx < totalSteps - 1) {
      goNext();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  /** Bind interactive dinosaur hop + sparkle + pop SFX */
  const bindDinoInteraction = () => {
    const dinoBtn = backdrop.querySelector<HTMLButtonElement>('#story-dino-trigger');
    if (!dinoBtn) return;
    dinoBtn.addEventListener('click', () => {
      audio.unlock();
      audio.sfxPop(1.12);
      dinoBtn.classList.remove('is-dino-hop');
      void dinoBtn.offsetWidth;
      dinoBtn.classList.add('is-dino-hop');
    });
  };

  /** Bind swallowtail ribbon bookmark for companion/self-read toggle */
  const bindRibbonBookmark = (currentVoiceId: string | null) => {
    const ribbonBtn = backdrop.querySelector<HTMLButtonElement>('#story-ribbon-btn');
    if (!ribbonBtn) return;
    ribbonBtn.addEventListener('click', () => {
      selfReadMode = !selfReadMode;
      audio.unlock();
      audio.sfxPop(1.0);
      ribbonBtn.classList.toggle('is-selfread', selfReadMode);
      ribbonBtn.setAttribute('aria-pressed', String(selfReadMode));
      ribbonBtn.innerHTML = selfReadMode
        ? `<span>🗣️ 自己试读中</span><small>点击恢复伴读</small>`
        : `<span>🔊 伴读模式</span><small>点击切换试读</small>`;

      if (selfReadMode) {
        audio.stopVoice();
      } else if (currentVoiceId) {
        audio.playVoice(currentVoiceId);
      }
    });
  };

  const renderDotsHtml = () =>
    Array.from({ length: totalSteps }, (_, i) => {
      const cls = i === stepIdx ? 'active' : i < stepIdx ? 'done' : '';
      return `<span class="storybook-dot ${cls}"></span>`;
    }).join('');

  const renderPage = (flipDir: 'none' | 'next' | 'prev' = 'none') => {
    audio.stopVoice();
    const isQuizPage = stepIdx >= book.pages.length;
    const flipClass =
      flipDir === 'next' ? 'is-flip-next' : flipDir === 'prev' ? 'is-flip-prev' : 'is-book-open';

    const ribbonHtml = `
      <button
        type="button"
        class="storybook-ribbon-bookmark ${selfReadMode ? 'is-selfread' : ''}"
        id="story-ribbon-btn"
        aria-pressed="${selfReadMode}"
        aria-label="切换伴读模式与自己试读"
      >
        <span>${selfReadMode ? '🗣️ 自己试读中' : '🔊 伴读模式'}</span>
        <small>${selfReadMode ? '点击恢复伴读' : '点击切换试读'}</small>
      </button>
    `;

    if (!isQuizPage) {
      const page = book.pages[stepIdx];
      const alreadyFound = pageFoundSet.has(stepIdx);
      const isLastStoryPage = stepIdx === book.pages.length - 1;
      const bgPos = page.bgPosition || '50% 50%';
      const habitat = page.habitatCaption || book.discoveryPlace;
      const folioText = `— ${formatFolioNum(page.pageNum)} / ${formatFolioNum(book.pages.length)} —`;

      const noteHtml = page.findCharPrompt
        ? `<div class="storybook-note-card ${alreadyFound ? 'is-done' : ''}" id="story-find-banner">
            <span class="storybook-note-icon">${alreadyFound ? '⭐' : '🔎'}</span>
            <span>${alreadyFound ? `太棒啦！你在故事里认出了「${page.findCharPrompt.targetChar}」字！` : page.findCharPrompt.hint}</span>
          </div>`
        : `<div class="storybook-note-card is-tip">
            <span class="storybook-note-icon">✨</span>
            <span>点一点句子里发光的汉字宝石，可以单独听读音哦！</span>
          </div>`;

      backdrop.innerHTML = `
        <div class="storybook-ambient-bg" style="background-image: url('${book.coverBg}');"></div>
        <div class="storybook-ambient-scrim"></div>

        <div class="storybook-shell" style="--book-accent: ${book.accent};">
          <header class="storybook-top-float">
            <div class="storybook-top-spacer" aria-hidden="true"></div>
            <div class="storybook-title-pill">
              <span class="storybook-pill-icon">📖</span>
              <span class="storybook-pill-text">《${book.title}》 · ${book.discoveryPlace}</span>
            </div>
            <button type="button" class="storybook-close-float" id="story-close-btn" aria-label="关闭绘本">✕</button>
          </header>

          <div class="storybook-stage">
            <button
              type="button"
              class="storybook-side-btn is-prev"
              id="story-prev-btn"
              aria-label="上一页"
              ${stepIdx === 0 ? 'disabled' : ''}
            >‹</button>

            <div class="storybook-hardcover">
              ${ribbonHtml}

              <div class="storybook-pages-stack">
                <div class="storybook-spread ${flipClass}" id="storybook-spread">
                  <div class="storybook-spine-gutter" aria-hidden="true"></div>

                  <section class="storybook-left-page">
                    <div
                      class="storybook-illu-frame"
                      style="background-image: url('${book.coverBg}'); background-position: ${bgPos};"
                    >
                      <div class="storybook-illu-vignette" aria-hidden="true"></div>
                      <div class="storybook-chapter-tag">${page.sceneEmoji} 第 ${page.pageNum} 页 · ${page.sceneLabel}</div>
                      <button
                        type="button"
                        class="storybook-dino-trigger"
                        id="story-dino-trigger"
                        aria-label="点一点和${page.dinoName}互动"
                      >
                        <span class="storybook-dino-sparkle" aria-hidden="true">✨</span>
                        <img src="${page.dinoAsset}" alt="${page.dinoName}" class="storybook-dino-img" />
                      </button>
                    </div>

                    <div class="storybook-illu-caption">
                      <span class="storybook-dino-badge">🦕 本页主角：${page.dinoName}</span>
                      <span class="storybook-habitat-caption">${habitat}</span>
                    </div>
                  </section>

                  <section class="storybook-right-page">
                    <div class="storybook-running-header">
                      <span>🌿 中国恐龙绘本屋</span>
                      <span class="storybook-header-dot">·</span>
                      <span>${book.title}</span>
                    </div>

                    <div class="storybook-body-wrap">
                      <p class="storybook-prose kaiti-font" id="story-sentence-box">
                        ${renderInteractiveSentence(page, alreadyFound)}
                      </p>
                      ${noteHtml}
                    </div>

                    <div class="storybook-right-actions">
                      <button type="button" class="storybook-voice-btn" id="story-replay-btn">
                        <span>🔊</span>
                        <span>朗读这一页</span>
                      </button>
                      <span class="storybook-page-folio">${folioText}</span>
                    </div>

                    <button
                      type="button"
                      class="storybook-page-curl"
                      id="story-page-curl"
                      aria-label="${isLastStoryPage ? '翻到趣味小问答' : '翻到下一页'}"
                    >
                      <span>${isLastStoryPage ? '问答' : '翻页'}</span>
                    </button>
                  </section>
                </div>
              </div>
            </div>

            <button
              type="button"
              class="storybook-side-btn is-next"
              id="story-next-btn"
              aria-label="${isLastStoryPage ? '进入趣味小问答' : '下一页'}"
            >›</button>
          </div>

          <footer class="storybook-bottom-bar">
            <button
              type="button"
              class="storybook-mobile-nav is-prev"
              id="story-mobile-prev"
              ${stepIdx === 0 ? 'disabled' : ''}
            >‹ 上一页</button>
            <div class="storybook-bottom-dots" aria-hidden="true">
              ${renderDotsHtml()}
            </div>
            <button type="button" class="storybook-mobile-nav is-next" id="story-mobile-next">
              ${isLastStoryPage ? '小问答 ›' : '下一页 ›'}
            </button>
          </footer>
        </div>
      `;

      backdrop.querySelector('#story-close-btn')?.addEventListener('click', close);
      backdrop.querySelector('#story-prev-btn')?.addEventListener('click', goPrev);
      backdrop.querySelector('#story-next-btn')?.addEventListener('click', goNext);
      backdrop.querySelector('#story-mobile-prev')?.addEventListener('click', goPrev);
      backdrop.querySelector('#story-mobile-next')?.addEventListener('click', goNext);
      backdrop.querySelector('#story-page-curl')?.addEventListener('click', goNext);

      bindRibbonBookmark(page.voiceId);
      bindDinoInteraction();

      const replayBtn = backdrop.querySelector('#story-replay-btn') as HTMLButtonElement | null;
      replayBtn?.addEventListener('click', () => {
        audio.unlock();
        audio.playVoice(page.voiceId);
      });

      backdrop.querySelectorAll<HTMLButtonElement>('.story-word-gem').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ch = btn.dataset.wordChar!;
          const charDef = CHARACTERS[ch];
          btn.classList.remove('gem-bounce');
          void btn.offsetWidth;
          btn.classList.add('gem-bounce');

          if (page.findCharPrompt && ch === page.findCharPrompt.targetChar && !pageFoundSet.has(stepIdx)) {
            pageFoundSet.add(stepIdx);
            backdrop
              .querySelectorAll<HTMLButtonElement>(`.story-word-gem[data-word-char="${ch}"]`)
              .forEach((gem) => {
                gem.classList.remove('is-find-target');
                gem.classList.add('is-found');
              });
            audio.sfxCorrect();
            storage.recordObservation(ch, {
              taskType: 'story_reading',
              independent: true,
              usedHint: false,
              note: `在绘本《${book.title}》句子中准确找到「${ch}」字`,
            });
            const banner = backdrop.querySelector('#story-find-banner');
            if (banner) {
              banner.classList.add('is-done');
              banner.innerHTML = `<span class="storybook-note-icon">⭐</span><span>太棒啦！你在故事里认出了「${ch}」字！</span>`;
            }
          } else {
            audio.sfxPop(1.1);
          }

          if (charDef) {
            audio.playVoice(`char_${charDef.id}_single`);
          }
        });
      });

      if (!selfReadMode) {
        audio.playVoice(page.voiceId);
      }
      return;
    }

    // ==================== Final Spread: Hardcover Open-Book Interactive Quiz ====================
    const quiz = book.quiz;
    const heroDinoName = book.pages[0]?.dinoName ?? book.title;

    backdrop.innerHTML = `
      <div class="storybook-ambient-bg" style="background-image: url('${book.coverBg}');"></div>
      <div class="storybook-ambient-scrim"></div>

      <div class="storybook-shell" style="--book-accent: ${book.accent};">
        <header class="storybook-top-float">
          <div class="storybook-top-spacer" aria-hidden="true"></div>
          <div class="storybook-title-pill">
            <span class="storybook-pill-icon">🌟</span>
            <span class="storybook-pill-text">《${book.title}》 · 趣味小问答</span>
          </div>
          <button type="button" class="storybook-close-float" id="story-close-btn" aria-label="关闭绘本">✕</button>
        </header>

        <div class="storybook-stage">
          <button
            type="button"
            class="storybook-side-btn is-prev"
            id="story-prev-btn"
            aria-label="回看故事"
          >‹</button>

          <div class="storybook-hardcover">
            ${ribbonHtml}

            <div class="storybook-pages-stack">
              <div class="storybook-spread is-quiz-spread ${flipClass}" id="storybook-spread">
                <div class="storybook-spine-gutter" aria-hidden="true"></div>

                <section class="storybook-left-page is-quiz-left">
                  <div
                    class="storybook-illu-frame is-quiz-frame"
                    style="background-image: url('${book.coverBg}'); background-position: 50% 50%;"
                  >
                    <div class="storybook-illu-vignette" aria-hidden="true"></div>
                    <div class="storybook-chapter-tag">🌟 趣味小问答 · 故事回想</div>

                    <div class="storybook-quiz-bubble">
                      <div class="storybook-quiz-qtext">${quiz.question}</div>
                      <button type="button" class="storybook-voice-btn is-mini" id="story-quiz-speak">
                        <span>🔊</span>
                        <span>再听问题</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      class="storybook-dino-trigger is-quiz-dino"
                      id="story-dino-trigger"
                      aria-label="点一点和${heroDinoName}互动"
                    >
                      <span class="storybook-dino-sparkle" aria-hidden="true">✨</span>
                      <img src="${book.coverDino}" alt="${heroDinoName}" class="storybook-dino-img" />
                    </button>
                  </div>

                  <div class="storybook-illu-caption">
                    <span class="storybook-dino-badge">🦕 出题伙伴：${heroDinoName}</span>
                    <span class="storybook-habitat-caption">${book.discoveryPlace} · 阅读理解</span>
                  </div>
                </section>

                <section class="storybook-right-page is-quiz-right">
                  <div class="storybook-running-header">
                    <span>🌟 读完挑战</span>
                    <span class="storybook-header-dot">·</span>
                    <span>${book.title}</span>
                  </div>

                  <div class="storybook-quiz-pane">
                    <div class="storybook-quiz-prompt-hint">想一想刚才读过的故事，点一张正确的绘本卡片吧！</div>

                    <div class="story-quiz-options" id="story-quiz-options">
                      ${quiz.options
                        .map(
                          (opt, i) => `
                        <button type="button" class="story-quiz-opt ${quizSolved && opt.correct ? 'is-correct' : quizSolved ? 'is-dim' : ''}" data-opt-idx="${i}">
                          <span class="quiz-opt-emoji">${opt.emoji}</span>
                          <span class="quiz-opt-char kaiti-font">${opt.charBadge}</span>
                          <span class="quiz-opt-label">${opt.label}</span>
                        </button>
                      `
                        )
                        .join('')}
                    </div>

                    <div
                      class="story-quiz-feedback ${quizSolved ? 'is-success' : 'hidden'}"
                      id="story-quiz-feedback"
                      role="status"
                    >${quizSolved ? `<span>🎉 ${quiz.successNote}</span>` : ''}</div>
                  </div>

                  <div class="storybook-right-actions is-quiz-actions">
                    <button
                      type="button"
                      class="storybook-finish-btn ${quizSolved ? 'is-ready' : ''}"
                      id="story-finish-btn"
                      ${quizSolved ? '' : 'disabled'}
                    >
                      ✨ 完成绘本阅读
                    </button>
                    <span class="storybook-page-folio is-quiz-folio">— 问答 —</span>
                  </div>
                </section>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="storybook-side-btn is-next is-finish-side ${quizSolved ? 'is-ready' : ''}"
            id="story-side-finish"
            aria-label="完成绘本阅读"
            ${quizSolved ? '' : 'disabled'}
          >✓</button>
        </div>

        <footer class="storybook-bottom-bar">
          <button type="button" class="storybook-mobile-nav is-prev" id="story-mobile-prev">‹ 回看故事</button>
          <div class="storybook-bottom-dots" aria-hidden="true">
            ${renderDotsHtml()}
          </div>
          <button
            type="button"
            class="storybook-mobile-nav is-next ${quizSolved ? '' : 'is-disabled-ghost'}"
            id="story-mobile-finish"
            ${quizSolved ? '' : 'disabled'}
          >完成 ✓</button>
        </footer>
      </div>
    `;

    backdrop.querySelector('#story-close-btn')?.addEventListener('click', close);
    backdrop.querySelector('#story-prev-btn')?.addEventListener('click', goPrev);
    backdrop.querySelector('#story-mobile-prev')?.addEventListener('click', goPrev);
    backdrop.querySelector('#story-finish-btn')?.addEventListener('click', close);
    backdrop.querySelector('#story-side-finish')?.addEventListener('click', close);
    backdrop.querySelector('#story-mobile-finish')?.addEventListener('click', close);
    backdrop.querySelector('#story-quiz-speak')?.addEventListener('click', () => {
      audio.unlock();
      audio.playVoice(quiz.voiceId);
    });

    bindRibbonBookmark(quiz.voiceId);
    bindDinoInteraction();

    const feedbackEl = backdrop.querySelector('#story-quiz-feedback') as HTMLElement;
    const finishBtn = backdrop.querySelector('#story-finish-btn') as HTMLButtonElement;
    const sideFinishBtn = backdrop.querySelector('#story-side-finish') as HTMLButtonElement;
    const mobileFinishBtn = backdrop.querySelector('#story-mobile-finish') as HTMLButtonElement;

    backdrop.querySelectorAll<HTMLButtonElement>('.story-quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (quizSolved) return;
        const opt = quiz.options[Number(btn.dataset.optIdx)];
        if (!opt) return;

        if (opt.correct) {
          quizSolved = true;
          btn.classList.add('is-correct');
          backdrop.querySelectorAll<HTMLButtonElement>('.story-quiz-opt').forEach((other) => {
            if (other !== btn) other.classList.add('is-dim');
          });
          audio.sfxChestOpen();
          storage.recordStoryReading(book.featuredChars, !hadQuizWrong, book.title);
          storage.markStoryCompleted(book.regionId);
          feedbackEl.className = 'story-quiz-feedback is-success pop-in';
          feedbackEl.innerHTML = `<span>🎉 ${quiz.successNote}</span>`;
          finishBtn.disabled = false;
          finishBtn.classList.add('is-ready');
          sideFinishBtn.disabled = false;
          sideFinishBtn.classList.add('is-ready');
          mobileFinishBtn.disabled = false;
          mobileFinishBtn.classList.remove('is-disabled-ghost');
        } else {
          hadQuizWrong = true;
          btn.classList.remove('is-wobble');
          void btn.offsetWidth;
          btn.classList.add('is-wobble');
          audio.sfxGentleNudge();
          feedbackEl.className = 'story-quiz-feedback is-nudge pop-in';
          feedbackEl.textContent = '💡 没关系，想想刚才故事里的小恐龙做了什么，再试一次吧！';
        }
      });
    });

    if (!selfReadMode) {
      audio.playVoice(quiz.voiceId);
    }
  };

  modalLayer.appendChild(backdrop);
  renderPage('none');
}

/**
 * 恐龙故事书架弹窗（主地图顶部 📚 故事书 入口）
 */
export function showStoryBookshelfModal(
  modalLayer: HTMLElement,
  onSelectStory: (regionId: RegionId) => void,
  onClose?: () => void
) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop bookshelf-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', '恐龙故事书架');

  const completedCount = storage.getCompletedStories().length;
  const unlockAll = storage.getState().settings.unlockAllRegions;

  const close = () => {
    audio.sfxPop(0.95);
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    onClose?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  window.addEventListener('keydown', onKeyDown);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  backdrop.innerHTML = `
    <div class="bookshelf-modal">
      <header class="bookshelf-header">
        <div>
          <span class="bookshelf-eyebrow">📚 精装中国恐龙实体绘本馆</span>
          <h2 class="bookshelf-title">中国恐龙互动绘本屋</h2>
        </div>
        <div class="bookshelf-head-right">
          <span class="bookshelf-count-pill">已读 ${completedCount} / ${STORY_BOOKS.length} 本</span>
          <button type="button" class="bookshelf-close-btn" id="bookshelf-close-btn" aria-label="关闭书架">✕</button>
        </div>
      </header>

      <div class="bookshelf-grid">
        ${STORY_BOOKS.map((book) => {
          const region = REGIONS.find((r) => r.id === book.regionId)!;
          const learned = storage.getRegionLearnedCount(book.regionId);
          const done = storage.isStoryCompleted(book.regionId);
          const regionUnlocked = storage.isRegionUnlocked(book.regionId);
          const readable = (regionUnlocked && learned >= 2) || done || unlockAll;
          return `
            <button
              type="button"
              class="bookshelf-card ${readable ? 'is-readable' : 'is-locked'} ${done ? 'is-done' : ''}"
              data-story-region="${book.regionId}"
              style="--book-accent: ${book.accent};"
            >
              <div class="bookshelf-spine-bar" aria-hidden="true"></div>
              <div class="bookshelf-card-inner">
                <div class="bookshelf-cover" style="background-image: url('${book.coverBg}');">
                  <div class="bookshelf-cover-scrim"></div>
                  <img src="${book.coverDino}" alt="${book.title}" class="bookshelf-cover-dino" />
                  <span class="bookshelf-status-badge">${done ? '✅ 已读完' : readable ? '📖 可阅读' : `🔒 ${region.name}学2字解锁`}</span>
                </div>
                <div class="bookshelf-meta">
                  <div class="bookshelf-book-place">${book.discoveryPlace}</div>
                  <div class="bookshelf-book-title">《${book.title}》</div>
                  <div class="bookshelf-book-chars">
                    ${book.featuredChars.map((c) => `<span class="kaiti-font">${c}</span>`).join('')}
                  </div>
                </div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  modalLayer.appendChild(backdrop);

  backdrop.querySelector('#bookshelf-close-btn')?.addEventListener('click', close);

  backdrop.querySelectorAll<HTMLButtonElement>('.bookshelf-card').forEach((card) => {
    card.addEventListener('click', () => {
      const regionId = card.dataset.storyRegion as RegionId;
      if (!card.classList.contains('is-readable')) {
        audio.sfxGentleNudge();
        return;
      }
      audio.sfxPageFlip();
      window.removeEventListener('keydown', onKeyDown);
      backdrop.remove();
      onSelectStory(regionId);
    });
  });
}
