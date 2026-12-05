import { CHARACTERS, REGIONS, type RegionDef, type RegionId } from '../data/gameData';
import { audio } from '../services/audio';
import { MASTERY_META, storage } from '../services/storage';
import { ReviewSession } from './ReviewSession';

export class RegionHub {
  private container: HTMLElement;
  private region: RegionDef;
  private activeReview: ReviewSession | null = null;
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

  public destroy() {
    this.activeReview?.destroy();
    this.activeReview = null;
  }

  public render(announceVoice = false) {
    this.activeReview?.destroy();
    this.activeReview = null;

    const learnedCount = storage.getRegionLearnedCount(this.region.id);
    const allLearned = learnedCount >= this.region.chars.length;
    const chestClaimed = storage.isRegionChestClaimed(this.region.id);
    const reviewClaimed = storage.isReviewChestClaimed(this.region.id);
    const chestReady = allLearned && !chestClaimed;

    this.container.innerHTML = `
      <div class="region-hub-screen" style="background-image: url('${this.region.bgAsset}')">
        <div class="region-hub-scrim"></div>

        <header class="region-topbar">
          <button class="round-nav-btn" id="region-back-btn" aria-label="返回中国恐龙地图">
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
                const order = MASTERY_META[mastery].order;
                const starIcon =
                  order >= MASTERY_META.transferred.order
                    ? '🏆'
                    : order >= MASTERY_META.independent_read.order
                    ? '🌟'
                    : learned
                    ? '⭐'
                    : mastery === 'introduced'
                    ? '🌱'
                    : '';
                return `
                  <button class="region-char-plaque ${learned ? 'is-learned' : ''}" data-char="${ch}">
                    <span class="plaque-star" title="${MASTERY_META[mastery].label}">${starIcon}</span>
                    <span class="plaque-hanzi kaiti-font">${ch}</span>
                    <span class="plaque-pinyin">${CHARACTERS[ch].pinyin}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <!-- Visible Wooden Treasure Chest + Review/Transfer Exploration -->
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
                <span class="review-btn-icon">${reviewClaimed ? '🐾' : '🎯'}</span>
                <span>${reviewClaimed ? '独立认读与换场景复习' : '独立认读与迁移 · 赢神秘宝箱'}</span>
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
      this.startRegionReview();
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
        <rect x="20" y="54" width="100" height="52" rx="12" fill="#b86b35" stroke="#5d3114" stroke-width="5"/>
        <rect x="20" y="54" width="100" height="14" fill="#d98c4a" stroke="#5d3114" stroke-width="4"/>
        <rect x="38" y="54" width="12" height="52" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
        <rect x="90" y="54" width="12" height="52" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
        <g transform="${opened ? 'translate(0, -16) rotate(-14 20 54)' : ''}">
          <path d="M18 54 Q20 22 70 22 Q120 22 122 54 Z" fill="#cb7a3e" stroke="#5d3114" stroke-width="5"/>
          <rect x="38" y="25" width="12" height="29" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
          <rect x="90" y="25" width="12" height="29" fill="#f3c44d" stroke="#8f6314" stroke-width="3"/>
        </g>
        <rect x="59" y="48" width="22" height="24" rx="6" fill="#ffe066" stroke="#8f6314" stroke-width="4"/>
        <circle cx="70" cy="59" r="3.5" fill="#5d3114"/>
      </svg>
    `;
  }

  /**
   * 区域独立认读与生活场景迁移探索：
   * 替代旧版纯听音5选1，真实观察无提示独立认读 + 跨生活场景迁移，完成后奖励开启复习宝箱！
   */
  private startRegionReview() {
    this.activeReview?.destroy();
    this.activeReview = new ReviewSession(this.container, {
      title: `${this.region.name} · 认读与迁移`,
      chars: [...this.region.chars],
      regionId: this.region.id,
      onExit: (completedAll) => {
        this.activeReview = null;
        if (completedAll && !storage.isReviewChestClaimed(this.region.id)) {
          audio.sfxChestOpen();
          this.onOpenChest(this.region.id, 'review');
        } else {
          this.render(false);
        }
      },
    });
  }
}
