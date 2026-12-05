import { CHARACTERS, REGIONS, type RegionDef, type RegionId } from '../data/gameData';
import { audio } from '../services/audio';
import { storage } from '../services/storage';

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export class RegionHub {
  private container: HTMLElement;
  private region: RegionDef;
  private onBack: () => void;
  private onSelectChar: (ch: string) => void;
  private onOpenChest: (regionId: RegionId, chestType: 'main' | 'review') => void;
  private onOpenAlbum: () => void;

  constructor(
    container: HTMLElement,
    regionId: RegionId,
    callbacks: {
      onBack: () => void;
      onSelectChar: (ch: string) => void;
      onOpenChest: (regionId: RegionId, chestType: 'main' | 'review') => void;
      onOpenAlbum: () => void;
    }
  ) {
    this.container = container;
    this.region = REGIONS.find((r) => r.id === regionId)!;
    this.onBack = callbacks.onBack;
    this.onSelectChar = callbacks.onSelectChar;
    this.onOpenChest = callbacks.onOpenChest;
    this.onOpenAlbum = callbacks.onOpenAlbum;
    this.render();
  }

  public render(announceVoice = false) {
    const learnedCount = storage.getRegionLearnedCount(this.region.id);
    const allLearned = learnedCount >= this.region.chars.length;
    const chestClaimed = storage.isRegionChestClaimed(this.region.id);
    const reviewClaimed = storage.isReviewChestClaimed(this.region.id);
    const chestReady = allLearned && !chestClaimed;

    this.container.innerHTML = `
      <div class="region-hub-screen" style="background-image: url('${this.region.bgAsset}')">
        <div class="region-hub-scrim"></div>

        <header class="region-topbar">
          <button class="round-nav-btn" id="region-back-btn" aria-label="返回恐龙岛">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>

          <div class="region-title-pill" style="--accent: ${this.region.accentColor}">
            <span class="region-title-name">${this.region.name}</span>
            <span class="region-title-count">⭐ ${learnedCount} / 5</span>
          </div>

          <button class="round-nav-btn album-mini-btn" id="region-album-btn" aria-label="恐龙图鉴">
            <span>📖</span>
          </button>
        </header>

        <main class="region-hub-main">
          <!-- 5 Character Wooden Plaques -->
          <div class="region-plaques-grid">
            ${this.region.chars
              .map((ch) => {
                const learned = storage.isCharLearned(ch);
                const mastery = storage.getMasteryLevel(ch);
                const starIcon = mastery === 'independent' ? '🌟' : learned ? '⭐' : '';
                return `
                  <button class="region-char-plaque ${learned ? 'is-learned' : ''}" data-char="${ch}">
                    <span class="plaque-star">${starIcon}</span>
                    <span class="plaque-hanzi kaiti-font">${ch}</span>
                    <span class="plaque-pinyin">${CHARACTERS[ch].pinyin}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <!-- Visible Wooden Treasure Chest right inside the level screen (dopamine anticipation!) -->
          <div class="region-chest-dock">
            <button
              class="wooden-chest-btn ${chestReady ? 'chest-glow-ready' : ''} ${chestClaimed ? 'chest-opened' : ''}"
              id="region-chest-btn"
              aria-label="木宝箱"
            >
              ${this.renderChestSvg(chestClaimed, chestReady)}
              <span class="chest-progress-pill">
                ${chestClaimed ? '已领取' : chestReady ? '✨ 点我开宝箱！' : `🔒 ${learnedCount} / 5`}
              </span>
            </button>

            ${
              allLearned
                ? `
              <button class="review-challenge-btn ${reviewClaimed ? 'done' : ''}" id="region-review-btn">
                <span class="review-btn-icon">${reviewClaimed ? '🏆' : '🎯'}</span>
                <span>${reviewClaimed ? '独立挑战（再练一次）' : '独立认字挑战 · 赢神秘宝箱'}</span>
              </button>
            `
                : ''
            }
          </div>
        </main>
      </div>
    `;

    this.container.querySelector('#region-back-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.onBack();
    });

    this.container.querySelector('#region-album-btn')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      this.onOpenAlbum();
    });

    this.container.querySelectorAll<HTMLButtonElement>('.region-char-plaque').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.char!;
        audio.sfxPop(1.1);
        this.onSelectChar(ch);
      });
    });

    this.container.querySelector('#region-chest-btn')?.addEventListener('click', () => {
      if (chestReady) {
        audio.sfxChestOpen();
        this.onOpenChest(this.region.id, 'main');
      } else if (chestClaimed) {
        audio.sfxPop(1.0);
        this.onOpenAlbum();
      } else {
        audio.sfxGentleNudge();
        audio.playVoice('chest_locked');
      }
    });

    this.container.querySelector('#region-review-btn')?.addEventListener('click', () => {
      audio.sfxPageFlip();
      this.startIndependentReview();
    });

    if (announceVoice) {
      if (chestReady) {
        audio.playVoice('chest_ready');
      } else {
        audio.playVoice(this.region.introVoiceId);
      }
    }
  }

  private renderChestSvg(opened: boolean, ready: boolean): string {
    return `
      <svg class="chest-svg" viewBox="0 0 140 120" width="118" height="102" aria-hidden="true">
        ${
          ready
            ? `<circle cx="70" cy="60" r="56" fill="rgba(255, 224, 102, 0.38)" class="chest-halo"/>`
            : ''
        }
        <!-- Chest Body -->
        <rect x="20" y="54" width="100" height="52" rx="12" fill="#b86b35" stroke="#5d3114" stroke-width="5"/>
        <rect x="20" y="54" width="100" height="14" fill="#d98c4a" stroke="#5d3114" stroke-width="4"/>
        <!-- Metal straps -->
        <rect x="38" y="54" width="12" height="52" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
        <rect x="90" y="54" width="12" height="52" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
        <!-- Chest Lid -->
        <g transform="${opened ? 'translate(0, -16) rotate(-14 20 54)' : ''}">
          <path d="M18 54 Q20 22 70 22 Q120 22 122 54 Z" fill="#cb7a3e" stroke="#5d3114" stroke-width="5"/>
          <rect x="38" y="25" width="12" height="29" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
          <rect x="90" y="25" width="12" height="29" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
        </g>
        <!-- Lock -->
        <rect x="59" y="48" width="22" height="24" rx="6" fill="#ffe066" stroke="#8f6314" stroke-width="4"/>
        <circle cx="70" cy="59" r="3.5" fill="#5d3114"/>
      </svg>
    `;
  }

  /**
   * Independent Recognition Challenge (换场景独立认出):
   * Neutral warm canvas (no story scene hints), 5 identical shuffled plaques, audio prompt only.
   * Passing each char on first try marks it as "换场景独立认出" in the Parent Dashboard,
   * and completing all 5 opens the region's bonus review chest!
   */
  private startIndependentReview() {
    const queue = shuffle([...this.region.chars]);
    let idx = 0;
    let firstTryCurrent = true;
    let locked = false;

    const renderQuestion = () => {
      const targetChar = queue[idx];
      const def = CHARACTERS[targetChar];
      const choices = shuffle([...this.region.chars]);
      firstTryCurrent = true;
      locked = false;

      this.container.innerHTML = `
        <div class="review-screen">
          <header class="learn-topbar">
            <button class="round-nav-btn" id="review-exit-btn" aria-label="退出挑战">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15 18l-6-6 6-6"/>
              </svg>
            </button>
            <div class="region-title-pill" style="--accent: #e08d35">
              <span>🎯 独立认字挑战</span>
              <span>${idx + 1} / ${queue.length}</span>
            </div>
            <div style="width: 48px"></div>
          </header>

          <main class="review-main">
            <button class="review-speaker-hero" id="review-speak-btn" aria-label="听字音">
              <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
                <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
                <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
              </svg>
              <span>听一听，点出正确的字</span>
            </button>

            <div class="find-plaque-row">
              ${choices
                .map(
                  (c) => `
                <button class="identical-plaque kaiti-font" data-char="${c}">${c}</button>
              `
                )
                .join('')}
            </div>
          </main>
        </div>
      `;

      const speak = () => audio.playVoice(`char_${def.id}_single`);
      this.container.querySelector('#review-speak-btn')?.addEventListener('click', speak);
      this.container.querySelector('#review-exit-btn')?.addEventListener('click', () => {
        audio.stopVoice();
        this.render(false);
      });

      if (idx === 0) {
        audio.playVoiceSequence(['review_intro', `char_${def.id}_single`], 300);
      } else {
        speak();
      }

      this.container.querySelectorAll<HTMLButtonElement>('.identical-plaque').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (locked) return;
          const picked = btn.dataset.char!;
          if (picked === targetChar) {
            locked = true;
            btn.classList.add('plaque-correct');
            audio.sfxCorrect();
            storage.markIndependentRecognition(targetChar, firstTryCurrent);
            setTimeout(() => {
              idx += 1;
              if (idx < queue.length) {
                renderQuestion();
              } else {
                audio.playVoice('review_complete');
                if (!storage.isReviewChestClaimed(this.region.id)) {
                  audio.sfxChestOpen();
                  this.onOpenChest(this.region.id, 'review');
                } else {
                  this.render(false);
                }
              }
            }, 720);
          } else {
            firstTryCurrent = false;
            btn.classList.remove('plaque-wobble');
            void btn.offsetWidth;
            btn.classList.add('plaque-wobble');
            audio.sfxGentleNudge();
            audio.playVoiceSequence(['find_wrong_1', `char_${def.id}_single`], 280);
          }
        });
      });
    };

    renderQuestion();
  }
}
