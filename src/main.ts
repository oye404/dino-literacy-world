import './style.css';
import './styles/eyeCare.css';
import './styles/pwa.css';
import './styles/license.css';
import './styles/literacy.css';
import './styles/practiceEgg.css';
import './styles/parentReport.css';
import './styles/worldview.css';
import './styles/adventure.css';
import './styles/theaterDiscovery.css';
import './styles/storybook.css';
import './styles/clay3d.css';
import './styles/swipeReview.css';
import './styles/writeGrid.css';
import { DINO_CARDS, REGIONS, type RegionId } from './data/gameData';
import { STORY_BOOKS } from './data/storyBooks';
import { IslandDiorama, type LandmarkScreenPos } from './scenes/IslandDiorama';
import { RegionHub } from './components/RegionHub';
import { LearnFlow } from './components/LearnFlow';
import { ReviewSession } from './components/ReviewSession';
import {
  showChestRewardModal,
  showDinoAlbumModal,
  showRandomChestDropModal,
} from './components/ChestAndAlbum';
import { showEyeCareModal } from './components/EyeCareModal';
import { showParentModal } from './components/ParentModal';
import { showStorybookModal, showStoryBookshelfModal } from './components/StorybookModal';
import { showUnlockModal } from './components/UnlockModal';
import { showWorldviewModal } from './components/WorldviewModal';
import { getLearnedCharsForReview, showSwipeReviewModal } from './components/SwipeReviewModal';
import { audio } from './services/audio';
import { eyeCare } from './services/eyeCare';
import { isFreeRegion, isRegionPaywalled } from './services/license';
import { initPwa } from './services/pwa';
import { storage } from './services/storage';

type ScreenMode = 'map' | 'region' | 'learn' | 'review';

class DinoLiteracyApp {
  private root: HTMLElement;
  private diorama: IslandDiorama | null = null;
  private mode: ScreenMode = 'map';
  private activeRegionId: RegionId = 'forest';
  private regionHub: RegionHub | null = null;
  private learnFlow: LearnFlow | null = null;
  private reviewSession: ReviewSession | null = null;

  private mapLayer!: HTMLElement;
  private pinLayer!: HTMLElement;
  private subLayer!: HTMLElement;
  private modalLayer!: HTMLElement;
  private albumCountBadge!: HTMLElement;
  private storyCountBadge!: HTMLElement;
  private homelandStatusEl!: HTMLElement;
  private reviewBtn!: HTMLButtonElement;
  private reviewCountBadge!: HTMLElement;
  private pinEls = new Map<RegionId, HTMLButtonElement>();
  private hasWelcomed = false;
  private isEyeCareOpen = false;
  private isParentModalOpen = false;
  private isUnlockModalOpen = false;
  private isWorldviewOpen = false;
  private isSwipeReviewOpen = false;
  private isStoryOpen = false;

  constructor(root: HTMLElement) {
    this.root = root;
    this.buildShell();
    this.mountIsland();
    this.bindGlobalUnlock();
    this.initEyeCare();
    storage.subscribe(() => this.refreshMapUI());
  }

  private initEyeCare() {
    eyeCare.onRestDue(() => this.openEyeCareRest());
    eyeCare.start();
  }

  private openEyeCareRest() {
    if (this.isEyeCareOpen) return;
    this.isEyeCareOpen = true;
    eyeCare.setPaused(true);
    this.diorama?.pause();
    audio.sfxGentleRest();

    showEyeCareModal(this.modalLayer, {
      onResume: () => {
        this.isEyeCareOpen = false;
        eyeCare.reset();
        if (!this.isParentModalOpen && !this.isUnlockModalOpen) {
          eyeCare.setPaused(false);
        }
        if (this.mode === 'map') {
          this.diorama?.resume();
        }
      },
    });
  }

  private buildShell() {
    this.root.innerHTML = `
      <div class="app-shell">
        <!-- 2.5D Three.js Dinosaur Island Layer -->
        <section class="map-layer" id="map-layer">
          <div class="island-stage" id="island-stage"></div>
          <div class="landmark-pin-layer" id="landmark-pin-layer"></div>

          <header class="map-hud">
            <button
              type="button"
              class="brand-pill brand-pill-btn"
              id="hud-brand-worldview-btn"
              aria-label="中国恐龙汉字探险家 · 查看世界观故事"
              title="点击查看恐龙汉字世界观"
            >
              <span class="brand-emoji">🦕</span>
              <span class="brand-title">中国恐龙汉字探险家</span>
            </button>

            <div class="hud-actions">
              <button class="hud-pill-btn review-hud-btn" id="hud-review-btn" aria-label="极简字卡复习">
                <span>🃏</span>
                <span class="hud-label">复习</span>
                <span class="hud-count review-badge-count hidden" id="hud-review-count"></span>
              </button>
              <button class="hud-pill-btn story-hud-btn" id="hud-story-btn" aria-label="恐龙故事书">
                <span>📚</span>
                <span class="hud-label">故事书</span>
                <span class="hud-count" id="hud-story-count">0/${STORY_BOOKS.length}</span>
              </button>
              <button class="hud-pill-btn album-btn" id="hud-album-btn" aria-label="恐龙图鉴">
                <span>📖</span>
                <span class="hud-label">图鉴</span>
                <span class="hud-count" id="hud-album-count">0/${DINO_CARDS.length}</span>
              </button>
              <button class="hud-pill-btn parent-btn" id="hud-parent-btn" aria-label="家长中心">
                <span>⚙️</span>
                <span class="hud-label">家长</span>
              </button>
            </div>
          </header>

          <!-- 恐龙家园生态成长浮标（与中国地图融为一体） -->
          <div class="homeland-eco-pill" id="homeland-eco-pill" aria-live="polite">
            <span class="eco-leaf">🌿</span>
            <span class="eco-text" id="homeland-eco-text">恐龙家园修复 0/7 · 探索发现汉字能量</span>
          </div>
        </section>

        <!-- Sub-screen Layer (Region Hub / Learn Flow) -->
        <section class="sub-layer hidden" id="sub-layer"></section>

        <!-- Modal Layer (Chest / Album / Parent Dashboard) -->
        <div class="modal-layer" id="modal-layer"></div>
      </div>
    `;

    this.mapLayer = this.root.querySelector('#map-layer') as HTMLElement;
    this.pinLayer = this.root.querySelector('#landmark-pin-layer') as HTMLElement;
    this.subLayer = this.root.querySelector('#sub-layer') as HTMLElement;
    this.modalLayer = this.root.querySelector('#modal-layer') as HTMLElement;
    this.albumCountBadge = this.root.querySelector('#hud-album-count') as HTMLElement;
    this.storyCountBadge = this.root.querySelector('#hud-story-count') as HTMLElement;
    this.homelandStatusEl = this.root.querySelector('#homeland-eco-text') as HTMLElement;
    this.reviewBtn = this.root.querySelector('#hud-review-btn') as HTMLButtonElement;
    this.reviewCountBadge = this.root.querySelector('#hud-review-count') as HTMLElement;

    this.reviewBtn.addEventListener('click', () => {
      if (this.hasBlockingModal()) return;
      audio.unlock();
      audio.sfxPageFlip();
      this.isSwipeReviewOpen = true;
      showSwipeReviewModal(this.modalLayer, () => {
        this.isSwipeReviewOpen = false;
        this.diorama?.syncLandmarks();
        this.diorama?.syncRoutes(false);
        this.refreshMapUI();
      });
    });

    this.root.querySelector('#hud-brand-worldview-btn')?.addEventListener('click', () => {
      if (this.hasBlockingModal()) return;
      audio.unlock();
      audio.sfxPageFlip();
      this.isWorldviewOpen = true;
      showWorldviewModal(this.modalLayer, () => {
        this.isWorldviewOpen = false;
      });
    });

    this.root.querySelector('#hud-story-btn')?.addEventListener('click', () => {
      if (this.hasBlockingModal()) return;
      audio.unlock();
      audio.sfxPageFlip();
      this.openStoryBookshelf();
    });

    this.root.querySelector('#hud-album-btn')?.addEventListener('click', () => {
      if (this.hasBlockingModal()) return;
      audio.unlock();
      audio.sfxPageFlip();
      this.openAlbum();
    });

    this.root.querySelector('#hud-parent-btn')?.addEventListener('click', () => {
      if (this.isParentModalOpen || this.isEyeCareOpen || this.isUnlockModalOpen || this.isSwipeReviewOpen) return;
      audio.unlock();
      audio.sfxPop(0.95);
      this.isParentModalOpen = true;
      eyeCare.setPaused(true);
      showParentModal(
        this.modalLayer,
        () => {
          this.diorama?.syncLandmarks();
          this.diorama?.syncRoutes(false);
          this.refreshMapUI();
          if (this.mode === 'region') {
            this.regionHub?.render(false);
          }
        },
        () => {
          this.isParentModalOpen = false;
          if (!this.isEyeCareOpen && !this.isUnlockModalOpen) {
            eyeCare.setPaused(false);
          }
        },
        (reviewChars: string[]) => {
          if (reviewChars.length > 0) {
            this.enterSpacedReview(reviewChars, '今日建议复习');
          }
        }
      );
    });

    this.createLandmarkPins();
    this.refreshMapUI();
  }

  private bindGlobalUnlock() {
    const unlockOnce = () => {
      audio.unlock();
      if (!this.hasWelcomed && this.mode === 'map') {
        this.hasWelcomed = true;
      }
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
  }

  private createLandmarkPins() {
    this.pinLayer.innerHTML = '';
    const icons: Record<string, string> = {
      forest: '🎋',
      volcano: '🪨',
      bay: '🏖️',
      grassland: '🪁',
      rainbow: '🪶',
      tribe: '🏔️',
      starforest: '🥚',
    };

    for (const region of REGIONS) {
      const btn = document.createElement('button');
      btn.className = 'landmark-pin';
      btn.style.setProperty('--accent', region.accentColor);
      btn.dataset.regionId = region.id;
      btn.innerHTML = `
        <span class="pin-chest-dot" aria-hidden="true">🎁</span>
        <span class="pin-icon">${icons[region.id] ?? '🦕'}</span>
        <span class="pin-text">
          <span class="pin-name">${region.name}</span>
          <span class="pin-meta"></span>
        </span>
      `;
      btn.addEventListener('click', () => this.handleSelectRegion(region.id));
      this.pinLayer.appendChild(btn);
      this.pinEls.set(region.id, btn);
    }
  }

  private hasBlockingModal(): boolean {
    return (
      this.isWorldviewOpen ||
      this.isSwipeReviewOpen ||
      this.isParentModalOpen ||
      this.isEyeCareOpen ||
      this.isUnlockModalOpen ||
      this.isStoryOpen
    );
  }

  private refreshMapUI() {
    const state = storage.getState();
    this.albumCountBadge.textContent = `${state.collectedDinos.length}/${DINO_CARDS.length}`;
    this.storyCountBadge.textContent = `${state.completedStories.length}/${STORY_BOOKS.length}`;

    const completedRegions = REGIONS.filter((r) => storage.isRegionComplete(r.id)).length;
    this.homelandStatusEl.textContent =
      completedRegions >= REGIONS.length
        ? `🏆 汉字世界已全部修复 (${completedRegions}/${REGIONS.length}) · 恐龙家园生机勃勃！`
        : `恐龙家园生态修复 ${completedRegions}/${REGIONS.length} · 点击省份小岛开启探险`;
    const learnedCount = getLearnedCharsForReview().length;
    this.reviewBtn.classList.remove('hidden');
    if (learnedCount > 0) {
      this.reviewCountBadge.textContent = String(learnedCount);
      this.reviewCountBadge.classList.remove('hidden');
    } else {
      this.reviewCountBadge.textContent = '';
      this.reviewCountBadge.classList.add('hidden');
    }

    for (const region of REGIONS) {
      const btn = this.pinEls.get(region.id);
      if (!btn) continue;
      const paywalled = isRegionPaywalled(region.id);
      const unlocked = storage.isRegionUnlocked(region.id);
      const learned = storage.getRegionLearnedCount(region.id);
      const chestReady = storage.canOpenRegionChest(region.id);
      const complete = storage.isRegionComplete(region.id);

      btn.classList.toggle('is-locked', !unlocked);
      btn.classList.toggle('is-paywalled', paywalled);
      btn.classList.toggle('has-chest', chestReady);
      btn.classList.toggle('is-complete', complete);

      const meta = btn.querySelector('.pin-meta') as HTMLElement;
      const totalChars = region.chars.length;
      if (paywalled) {
        meta.textContent = '👑 完整版解锁';
      } else if (!unlocked) {
        meta.textContent = isFreeRegion(region.id) ? '🔒 免费·通关上关解锁' : '🔒 通关上关解锁';
      } else if (complete) {
        meta.textContent = `⭐ ${totalChars}/${totalChars} · ${region.landmarkBuiltLabel}`;
      } else {
        meta.textContent = `⭐ ${learned} / ${totalChars}`;
      }
    }
  }

  private mountIsland() {
    const stage = this.root.querySelector('#island-stage') as HTMLElement;
    this.diorama = new IslandDiorama(stage, {
      onProjectLandmarks: (positions: LandmarkScreenPos[]) => {
        for (const p of positions) {
          const el = this.pinEls.get(p.regionId);
          if (el) {
            el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          }
        }
      },
      onDinoTap: (dinoName, sx, sy) => {
        const toast = document.createElement('div');
        toast.className = 'dino-tap-bubble';
        toast.textContent = `✨ ${dinoName}`;
        toast.style.left = `${sx}px`;
        toast.style.top = `${Math.max(54, sy - 26)}px`;
        this.pinLayer.appendChild(toast);
        setTimeout(() => toast.remove(), 1100);
      },
      onRouteUnlocked: (_fromId, toId) => {
        this.highlightNextRegionPin(toId);
      },
    });
  }

  private highlightNextRegionPin(regionId: RegionId) {
    const pin = this.pinEls.get(regionId);
    if (!pin) return;
    pin.classList.remove('pin-route-highlight');
    void pin.offsetWidth;
    pin.classList.add('pin-route-highlight');
    window.setTimeout(() => {
      pin.classList.remove('pin-route-highlight');
    }, 3800);
  }

  private handleSelectRegion(regionId: RegionId) {
    audio.unlock();
    if (isRegionPaywalled(regionId)) {
      if (this.isUnlockModalOpen || this.isParentModalOpen || this.isEyeCareOpen) return;
      audio.sfxPop(1.05);
      const regionName = REGIONS.find((r) => r.id === regionId)?.name;
      this.isUnlockModalOpen = true;
      eyeCare.setPaused(true);
      showUnlockModal(this.modalLayer, {
        regionName,
        onUnlocked: () => {
          this.refreshMapUI();
        },
        onClose: () => {
          this.isUnlockModalOpen = false;
          if (!this.isParentModalOpen && !this.isEyeCareOpen) {
            eyeCare.setPaused(false);
          }
        },
      });
      return;
    }

    if (!storage.isRegionUnlocked(regionId)) {
      audio.sfxGentleNudge();
      audio.playVoice('map_locked');
      const pin = this.pinEls.get(regionId);
      pin?.classList.remove('pin-shake');
      void pin?.offsetWidth;
      pin?.classList.add('pin-shake');
      return;
    }

    audio.sfxPageFlip();
    this.enterRegion(regionId, true);
  }

  private enterRegion(regionId: RegionId, announceVoice: boolean) {
    this.activeRegionId = regionId;
    this.mode = 'region';
    this.diorama?.pause();
    this.learnFlow?.destroy();
    this.learnFlow = null;

    this.subLayer.classList.remove('hidden');
    this.mapLayer.classList.add('hidden');

    this.regionHub = new RegionHub(this.subLayer, regionId, {
      onBack: () => this.returnToMap(),
      onSelectChar: (ch, mode) => this.enterLearnChar(ch, mode),
      onOpenChest: (rid, chestType) => this.openChest(rid, chestType),
      onTryRandomChest: (source, label) => {
        this.tryTriggerRandomChest(source, label);
      },
      onOpenAlbum: () => this.openAlbum(),
      onOpenStory: (rid) => this.openStorybook(rid),
    });
    this.regionHub.render(announceVoice && !eyeCare.isPendingRest());
    eyeCare.setDeferred(false);
  }

  private enterLearnChar(ch: string, mode: 'adventure' | 'write' = 'adventure') {
    this.mode = 'learn';
    eyeCare.setDeferred(true);
    this.learnFlow?.destroy();
    this.learnFlow = new LearnFlow(
      this.subLayer,
      ch,
      (completedAll) => {
        this.learnFlow = null;
        this.diorama?.syncLandmarks();
        this.enterRegion(this.activeRegionId, false);
        this.refreshMapUI();
        if (completedAll) {
          this.tryTriggerRandomChest('learn', `学会「${ch}」字`);
        }
      },
      { initialStep: mode }
    );
  }

  private openStoryBookshelf() {
    if (this.isStoryOpen) return;
    this.isStoryOpen = true;
    showStoryBookshelfModal(
      this.modalLayer,
      (regionId) => {
        this.isStoryOpen = false;
        this.openStorybook(regionId);
      },
      () => {
        this.isStoryOpen = false;
        this.refreshMapUI();
      }
    );
  }

  private openStorybook(regionId: RegionId) {
    if (this.isStoryOpen) return;
    this.isStoryOpen = true;
    showStorybookModal(this.modalLayer, regionId, (completed) => {
      this.isStoryOpen = false;
      this.refreshMapUI();
      if (this.mode === 'region') {
        this.regionHub?.render(false);
      }
      if (completed) {
        this.tryTriggerRandomChest('story', '读完恐龙绘本');
      }
    });
  }

  private tryTriggerRandomChest(
    source: 'learn' | 'review' | 'story',
    sourceLabel: string
  ): boolean {
    const result = storage.rollRandomLearningChest(source);
    if (!result.dropped || !result.card) {
      return false;
    }
    this.refreshMapUI();
    eyeCare.setDeferred(true);
    showRandomChestDropModal(
      this.modalLayer,
      result.card,
      result.allCollected,
      sourceLabel,
      () => {
        this.refreshMapUI();
        if (this.mode === 'region') {
          this.regionHub?.render(false);
        }
        eyeCare.setDeferred(false);
      }
    );
    return true;
  }

  private openChest(regionId: RegionId, chestType: 'main' | 'review') {
    showChestRewardModal(this.modalLayer, regionId, chestType, () => {
      this.refreshMapUI();
      if (this.mode === 'region') {
        this.regionHub?.render(false);
      }
    });
  }

  private openAlbum() {
    showDinoAlbumModal(this.modalLayer, () => {
      this.refreshMapUI();
    });
  }

  private enterSpacedReview(chars: string[], title: string) {
    this.mode = 'review';
    this.diorama?.pause();
    this.learnFlow?.destroy();
    this.learnFlow = null;
    this.regionHub?.destroy();
    this.regionHub = null;
    this.reviewSession?.destroy();

    this.subLayer.classList.remove('hidden');
    this.mapLayer.classList.add('hidden');
    eyeCare.setDeferred(true);

    this.reviewSession = new ReviewSession(this.subLayer, {
      title,
      chars,
      onExit: () => {
        this.reviewSession = null;
        this.returnToMap();
      },
    });
  }

  private returnToMap() {
    this.mode = 'map';
    this.learnFlow?.destroy();
    this.learnFlow = null;
    this.regionHub?.destroy();
    this.regionHub = null;
    this.reviewSession?.destroy();
    this.reviewSession = null;

    this.subLayer.innerHTML = '';
    this.subLayer.classList.add('hidden');
    this.mapLayer.classList.remove('hidden');

    this.diorama?.resume();
    this.refreshMapUI();
    eyeCare.setDeferred(false);
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  void initPwa();
  new DinoLiteracyApp(appRoot);
}
