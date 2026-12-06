import { CHARACTERS, REGIONS, type RegionId } from '../data/gameData';
import { STORY_BOOKS, getStoryBookByRegion, type StoryBookDef, type StoryPageDef } from '../data/storyBooks';
import { audio } from '../services/audio';
import { storage } from '../services/storage';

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
  const totalSteps = book.pages.length + 1; // 4 pages + 1 fun quiz/ending page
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

  const close = () => {
    if (closed) return;
    closed = true;
    audio.stopVoice();
    audio.sfxPageFlip();
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    onClose?.(quizSolved);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  window.addEventListener('keydown', onKeyDown);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  const renderPage = () => {
    audio.stopVoice();
    const isQuizPage = stepIdx >= book.pages.length;

    if (!isQuizPage) {
      const page = book.pages[stepIdx];
      const alreadyFound = pageFoundSet.has(stepIdx);

      backdrop.innerHTML = `
        <div class="storybook-modal" style="--book-accent: ${book.accent};">
          <header class="storybook-header">
            <div class="storybook-title-wrap">
              <span class="storybook-sub">${book.subtitle}</span>
              <h2 class="storybook-title">📖 《${book.title}》</h2>
            </div>

            <div class="storybook-head-right">
              <button type="button" class="story-selfread-toggle ${selfReadMode ? 'is-on' : ''}" id="story-selfread-btn">
                <span>${selfReadMode ? '🗣️ 自己试读中' : '🔊 伴读模式'}</span>
              </button>
              <button type="button" class="storybook-close-btn" id="story-close-btn" aria-label="关闭绘本">✕</button>
            </div>
          </header>

          <div class="storybook-spread" style="background: ${page.tint};">
            <div class="story-illustration-pane" style="background-image: url('${book.coverBg}');">
              <div class="story-illu-scrim"></div>
              <div class="story-scene-tag">${page.sceneEmoji} ${page.sceneLabel}</div>
              <div class="story-dino-stage">
                <img src="${page.dinoAsset}" alt="${page.dinoName}" class="story-dino-actor" />
                <div class="story-dino-caption">${page.dinoName}</div>
              </div>
              <div class="story-page-num">第 ${page.pageNum} / ${book.pages.length} 页</div>
            </div>

            <div class="story-text-pane">
              <div class="story-sentence-box" id="story-sentence-box">
                ${renderInteractiveSentence(page, alreadyFound)}
              </div>

              ${
                page.findCharPrompt
                  ? `<div class="story-find-banner ${alreadyFound ? 'is-done' : ''}" id="story-find-banner">
                      <span>${alreadyFound ? '🌟' : '🔎'}</span>
                      <span>${alreadyFound ? `太棒啦！你在故事里认出了「${page.findCharPrompt.targetChar}」字！` : page.findCharPrompt.hint}</span>
                    </div>`
                  : `<div class="story-tip-banner">✨ 点一点发光的彩色汉字，可以单独听读音哦！</div>`
              }

              <div class="story-audio-row">
                <button type="button" class="story-read-btn" id="story-replay-btn">
                  <span>🔊</span>
                  <span>朗读这一页</span>
                </button>
                <div class="story-featured-chips">
                  ${page.highlightChars
                    .map((ch) => `<span class="story-mini-chip kaiti-font">${ch}</span>`)
                    .join('')}
                </div>
              </div>
            </div>
          </div>

          <footer class="storybook-footer">
            <button type="button" class="story-nav-btn secondary" id="story-prev-btn" ${stepIdx === 0 ? 'disabled' : ''}>
              ‹ 上一页
            </button>
            <div class="story-dots" aria-hidden="true">
              ${Array.from({ length: totalSteps }, (_, i) => `<span class="story-dot ${i === stepIdx ? 'active' : i < stepIdx ? 'done' : ''}"></span>`).join('')}
            </div>
            <button type="button" class="story-nav-btn primary" id="story-next-btn">
              ${stepIdx === book.pages.length - 1 ? '趣味小问答 ›' : '下一页 ›'}
            </button>
          </footer>
        </div>
      `;

      backdrop.querySelector('#story-close-btn')?.addEventListener('click', close);
      backdrop.querySelector('#story-selfread-btn')?.addEventListener('click', () => {
        selfReadMode = !selfReadMode;
        audio.sfxPop(1.0);
        if (selfReadMode) audio.stopVoice();
        renderPage();
      });

      const replayBtn = backdrop.querySelector('#story-replay-btn') as HTMLButtonElement;
      replayBtn.addEventListener('click', () => {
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
            btn.classList.add('is-found');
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
              banner.innerHTML = `<span>🌟</span><span>太棒啦！你在故事里认出了「${ch}」字！</span>`;
            }
          } else {
            audio.sfxPop(1.1);
          }
          if (charDef) {
            audio.playVoice(`char_${charDef.id}_single`);
          }
        });
      });

      backdrop.querySelector('#story-prev-btn')?.addEventListener('click', () => {
        if (stepIdx > 0) {
          stepIdx -= 1;
          audio.sfxPageFlip();
          renderPage();
        }
      });

      backdrop.querySelector('#story-next-btn')?.addEventListener('click', () => {
        stepIdx += 1;
        audio.sfxPageFlip();
        renderPage();
      });

      if (!selfReadMode) {
        audio.playVoice(page.voiceId);
      }
      return;
    }

    // Final Page: Interactive Reading Comprehension Mini-Quiz & Celebration
    const quiz = book.quiz;
    backdrop.innerHTML = `
      <div class="storybook-modal" style="--book-accent: ${book.accent};">
        <header class="storybook-header">
          <div class="storybook-title-wrap">
            <span class="storybook-sub">🌟 绘本阅读小问答</span>
            <h2 class="storybook-title">《${book.title}》读完啦！</h2>
          </div>
          <button type="button" class="storybook-close-btn" id="story-close-btn" aria-label="关闭绘本">✕</button>
        </header>

        <div class="story-quiz-body">
          <div class="story-quiz-hero">
            <img src="${book.coverDino}" alt="${book.title}" class="story-quiz-dino" />
            <div class="story-quiz-qcard">
              <div class="story-quiz-qtext">${quiz.question}</div>
              <button type="button" class="story-read-btn mini" id="story-quiz-speak">🔊 再听问题</button>
            </div>
          </div>

          <div class="story-quiz-options" id="story-quiz-options">
            ${quiz.options
              .map(
                (opt, i) => `
              <button type="button" class="story-quiz-opt" data-opt-idx="${i}">
                <span class="quiz-opt-emoji">${opt.emoji}</span>
                <span class="quiz-opt-char kaiti-font">${opt.charBadge}</span>
                <span class="quiz-opt-label">${opt.label}</span>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="story-quiz-feedback hidden" id="story-quiz-feedback" role="status"></div>
        </div>

        <footer class="storybook-footer">
          <button type="button" class="story-nav-btn secondary" id="story-prev-btn">‹ 回看故事</button>
          <div class="story-dots" aria-hidden="true">
            ${Array.from({ length: totalSteps }, (_, i) => `<span class="story-dot ${i === stepIdx ? 'active' : 'done'}"></span>`).join('')}
          </div>
          <button type="button" class="story-nav-btn primary ${quizSolved ? '' : 'hidden'}" id="story-finish-btn">
            ✨ 完成绘本阅读
          </button>
        </footer>
      </div>
    `;

    backdrop.querySelector('#story-close-btn')?.addEventListener('click', close);
    backdrop.querySelector('#story-prev-btn')?.addEventListener('click', () => {
      stepIdx = book.pages.length - 1;
      audio.sfxPageFlip();
      renderPage();
    });
    backdrop.querySelector('#story-finish-btn')?.addEventListener('click', close);
    backdrop.querySelector('#story-quiz-speak')?.addEventListener('click', () => {
      audio.playVoice(quiz.voiceId);
    });

    const feedbackEl = backdrop.querySelector('#story-quiz-feedback') as HTMLElement;
    const finishBtn = backdrop.querySelector('#story-finish-btn') as HTMLButtonElement;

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
          finishBtn.classList.remove('hidden');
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

    audio.playVoice(quiz.voiceId);
  };

  modalLayer.appendChild(backdrop);
  renderPage();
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
  backdrop.className = 'modal-backdrop storybook-backdrop';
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
          <span class="bookshelf-eyebrow">📚 从认识汉字走向快乐阅读</span>
          <h2 class="bookshelf-title">中国恐龙互动绘本屋</h2>
        </div>
        <div class="bookshelf-head-right">
          <span class="bookshelf-count-pill">已读 ${completedCount} / ${STORY_BOOKS.length} 本</span>
          <button type="button" class="storybook-close-btn" id="bookshelf-close-btn" aria-label="关闭书架">✕</button>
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
              <div class="bookshelf-cover" style="background-image: url('${book.coverBg}');">
                <div class="bookshelf-cover-scrim"></div>
                <img src="${book.coverDino}" alt="${book.title}" class="bookshelf-cover-dino" />
                <span class="bookshelf-status-badge">${done ? '✅ 已读完' : readable ? '📖 可阅读' : `🔒 ${region.name}学2字解锁`}</span>
              </div>
              <div class="bookshelf-meta">
                <div class="bookshelf-book-title">《${book.title}》</div>
                <div class="bookshelf-book-chars">
                  ${book.featuredChars.map((c) => `<span class="kaiti-font">${c}</span>`).join('')}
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
