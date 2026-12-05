import { DINO_CARDS, RARITY_CONFIG, type DinoCardDef, type RegionId } from '../data/gameData';
import { audio } from '../services/audio';
import { storage } from '../services/storage';

/**
 * Renders the Treasure Chest opening ceremony overlay.
 * Never reveals dinosaur name, artwork, or rarity until the mystery card flips open!
 */
export function showChestRewardModal(
  host: HTMLElement,
  regionId: RegionId,
  chestType: 'main' | 'review',
  onClose: () => void
) {
  const result = storage.claimChestAndDrawDino(regionId, chestType);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop chest-modal-backdrop';

  if (result.alreadyClaimed || !result.card) {
    overlay.innerHTML = `
      <div class="chest-dialog pop-in">
        <div class="chest-celebrate-icon">${result.allCollected ? '🏆' : '✨'}</div>
        <h2 class="chest-heading">${result.allCollected ? '全部恐龙都集齐啦！' : '这个宝箱已经打开过啦！'}</h2>
        <button class="big-next-btn" id="chest-done-btn">去看看恐龙图鉴</button>
      </div>
    `;
    if (result.allCollected) {
      audio.playVoice('chest_all_collected');
    }
    host.appendChild(overlay);
    overlay.querySelector('#chest-done-btn')?.addEventListener('click', () => {
      overlay.remove();
      onClose();
    });
    return;
  }

  const card: DinoCardDef = result.card;
  const rarityStyle = RARITY_CONFIG[card.rarity];

  // Phase 1: Mystery card back ONLY (never reveals name, art, or rarity before flip!)
  overlay.innerHTML = `
    <div class="chest-dialog pop-in">
      <div class="mystery-card-stage" id="mystery-stage">
        <div class="mystery-card-back pulse-target" id="mystery-card-back" role="button" tabindex="0" aria-label="点我翻开神秘恐龙卡">
          <div class="mystery-q-mark">?</div>
          <div class="mystery-tap-tip">点我揭晓</div>
        </div>
      </div>
    </div>
  `;
  host.appendChild(overlay);

  const reveal = () => {
    audio.sfxChestOpen();
    const stage = overlay.querySelector('#mystery-stage') as HTMLElement;
    stage.innerHTML = `
      <div class="revealed-dino-card pop-in" style="--rarity-color: ${rarityStyle.color}; --rarity-glow: ${rarityStyle.glow}; background: ${rarityStyle.bgGradient}">
        <div class="rarity-ribbon" style="background: ${rarityStyle.color}">${rarityStyle.label}</div>
        <div class="revealed-art-box">
          <img src="${card.asset}" alt="${card.name}" class="revealed-dino-img" />
        </div>
        <div class="revealed-dino-name">${card.name}</div>
        <div class="revealed-dino-fact">${card.fact}</div>
      </div>
      ${
        result.allCollected
          ? `<div class="all-collected-banner pop-in">🎉 太棒了！你集齐了全部 ${DINO_CARDS.length} 只恐龙！</div>`
          : ''
      }
      <button class="big-next-btn pop-in" id="chest-claim-close">收入恐龙图鉴</button>
    `;

    audio.playVoice(card.voiceId).then(() => {
      if (result.allCollected) {
        audio.playVoice('chest_all_collected');
      }
    });

    stage.querySelector('#chest-claim-close')?.addEventListener('click', () => {
      audio.stopVoice();
      audio.sfxPageFlip();
      overlay.remove();
      onClose();
    });
  };

  const backBtn = overlay.querySelector('#mystery-card-back') as HTMLElement;
  backBtn.addEventListener('click', reveal, { once: true });
}

/**
 * 5-Tier Dinosaur Encyclopedia (恐龙图鉴)
 * - Uncollected cards show ONLY a uniform mysterious question-mark card back (zero hints of name/art/rarity)
 * - Collected cards can be clicked to zoom in and hear their voice introduction
 * - Displays celebration notice when all cards are collected
 */
export function showDinoAlbumModal(host: HTMLElement, onClose: () => void) {
  const collected = new Set(storage.getState().collectedDinos);
  const totalCount = DINO_CARDS.length;
  const allCollected = collected.size >= totalCount;
  const progressPct = totalCount > 0 ? Math.min(100, Math.round((collected.size / totalCount) * 100)) : 0;

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';
  overlay.innerHTML = `
    <div class="album-dialog pop-in">
      <header class="album-header">
        <div class="album-title-group">
          <span class="album-title">📖 恐龙图鉴</span>
          <span class="album-counter">${collected.size} / ${totalCount}</span>
        </div>
        <button class="round-nav-btn small" id="album-close-btn" aria-label="关闭图鉴">✕</button>
      </header>

      <div class="album-progress-track" aria-hidden="true">
        <div class="album-progress-fill" style="width: ${progressPct}%"></div>
      </div>

      ${
        allCollected
          ? `<div class="all-collected-banner">🏆 恭喜你！恐龙岛的全部 ${totalCount} 只恐龙都集齐啦！</div>`
          : ''
      }

      <div class="album-grid">
        ${DINO_CARDS.map((card) => {
          const has = collected.has(card.id);
          if (!has) {
            // Strict rule: uniform mystery question-mark card back with NO name, silhouette, or rarity color!
            return `
              <div class="album-card album-card-locked" aria-label="未收集的神秘恐龙卡">
                <div class="album-q-mark">?</div>
              </div>
            `;
          }
          const r = RARITY_CONFIG[card.rarity];
          return `
            <button
              class="album-card album-card-unlocked"
              data-dino-id="${card.id}"
              style="--rarity-color: ${r.color}; background: ${r.bgGradient}"
            >
              <span class="album-rarity-tag" style="background: ${r.color}">${r.label}</span>
              <img src="${card.asset}" alt="${card.name}" class="album-card-img" />
              <span class="album-card-name">${card.name}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  host.appendChild(overlay);

  const closeAll = () => {
    audio.stopVoice();
    overlay.remove();
    onClose();
  };

  overlay.querySelector('#album-close-btn')?.addEventListener('click', closeAll);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeAll();
  });

  // Zoom viewer for collected cards
  overlay.querySelectorAll<HTMLButtonElement>('.album-card-unlocked').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.dinoId!;
      const card = DINO_CARDS.find((c) => c.id === id);
      if (!card) return;
      audio.sfxPop(1.1);
      openZoomCard(overlay, card);
    });
  });
}

function openZoomCard(parentOverlay: HTMLElement, card: DinoCardDef) {
  const r = RARITY_CONFIG[card.rarity];
  const zoom = document.createElement('div');
  zoom.className = 'modal-backdrop zoom-backdrop';
  zoom.innerHTML = `
    <div class="revealed-dino-card zoom-card pop-in" style="--rarity-color: ${r.color}; --rarity-glow: ${r.glow}; background: ${r.bgGradient}">
      <button class="zoom-close-btn" id="zoom-close-btn" aria-label="关闭放大">✕</button>
      <div class="rarity-ribbon" style="background: ${r.color}">${r.label}</div>
      <div class="revealed-art-box large">
        <img src="${card.asset}" alt="${card.name}" class="revealed-dino-img" />
      </div>
      <div class="revealed-dino-name">${card.name}</div>
      <div class="revealed-dino-fact">${card.fact}</div>
      <button class="big-speaker-btn compact" id="zoom-voice-btn">🔊 听恐龙介绍</button>
    </div>
  `;
  parentOverlay.appendChild(zoom);

  audio.playVoice(card.voiceId);

  zoom.querySelector('#zoom-voice-btn')?.addEventListener('click', () => {
    audio.playVoice(card.voiceId);
  });
  zoom.querySelector('#zoom-close-btn')?.addEventListener('click', () => {
    audio.stopVoice();
    zoom.remove();
  });
  zoom.addEventListener('click', (e) => {
    if (e.target === zoom) {
      audio.stopVoice();
      zoom.remove();
    }
  });
}
