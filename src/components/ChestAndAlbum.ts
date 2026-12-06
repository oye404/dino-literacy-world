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
        <div class="revealed-art-box">
          <img src="${card.asset}" alt="${card.name}" class="revealed-dino-img" />
        </div>
        <div class="revealed-dino-name">${card.name}</div>
        <div class="revealed-dino-fact">${card.fact}</div>
      </div>
      ${
        result.allCollected
          ? `<div class="all-collected-banner pop-in">🎉 太棒了！你集齐了全部 ${DINO_CARDS.length} 只中国恐龙！</div>`
          : ''
      }
      <button class="big-next-btn pop-in" id="chest-claim-close">收入中国恐龙图鉴</button>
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
 * Renders the surprise random treasure chest drop ceremony during learning:
 * Phase 1: Sculpted golden dinosaur treasure chest drops from above with sparkles (no hints of card inside!)
 * Phase 2: Tapping the chest bursts open into the mystery dinosaur card reveal & voiceover.
 */
export function showRandomChestDropModal(
  host: HTMLElement,
  card: DinoCardDef,
  allCollected: boolean,
  sourceLabel: string,
  onClose: () => void
) {
  const rarityStyle = RARITY_CONFIG[card.rarity];
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop chest-modal-backdrop chest-drop-backdrop';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '幸运掉落神秘恐龙宝箱');

  overlay.innerHTML = `
    <div class="chest-dialog chest-drop-dialog">
      <div class="mystery-card-stage" id="mystery-stage">
        <div class="chest-drop-banner">
          <span class="chest-drop-kicker">✨ ${sourceLabel} · 幸运掉落 ✨</span>
          <h2 class="chest-drop-title">发现神秘恐龙宝箱！</h2>
        </div>

        <button
          type="button"
          class="chest-drop-btn"
          id="chest-drop-open-btn"
          aria-label="点我打开神秘恐龙宝箱"
        >
          <span class="chest-drop-rays" aria-hidden="true"></span>
          <span class="chest-drop-sparkle s1" aria-hidden="true">✦</span>
          <span class="chest-drop-sparkle s2" aria-hidden="true">★</span>
          <span class="chest-drop-sparkle s3" aria-hidden="true">✦</span>
          <span class="chest-drop-sparkle s4" aria-hidden="true">✨</span>

          <svg class="chest-drop-svg" viewBox="0 0 220 190" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="cd-wood-lid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#d8823c"/>
                <stop offset="55%" stop-color="#a85722"/>
                <stop offset="100%" stop-color="#7c3a12"/>
              </linearGradient>
              <linearGradient id="cd-wood-base" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#b96327"/>
                <stop offset="100%" stop-color="#6e3210"/>
              </linearGradient>
              <linearGradient id="cd-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fff4b8"/>
                <stop offset="45%" stop-color="#f7c443"/>
                <stop offset="100%" stop-color="#c97b14"/>
              </linearGradient>
              <radialGradient id="cd-gem" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stop-color="#b4fff0"/>
                <stop offset="50%" stop-color="#33c99b"/>
                <stop offset="100%" stop-color="#137c5c"/>
              </radialGradient>
            </defs>
            <!-- Ground shadow -->
            <ellipse cx="110" cy="172" rx="76" ry="12" fill="rgba(22, 12, 4, 0.36)"/>
            <!-- Chest body -->
            <rect x="34" y="88" width="152" height="78" rx="18" fill="url(#cd-wood-base)" stroke="#5b280c" stroke-width="4"/>
            <!-- Wooden plank lines -->
            <line x1="38" y1="115" x2="182" y2="115" stroke="#5b280c" stroke-width="2.5" stroke-opacity="0.45"/>
            <line x1="38" y1="141" x2="182" y2="141" stroke="#5b280c" stroke-width="2.5" stroke-opacity="0.45"/>
            <!-- Vertical gold straps -->
            <rect x="52" y="88" width="16" height="78" rx="4" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="2.5"/>
            <rect x="152" y="88" width="16" height="78" rx="4" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="2.5"/>
            <!-- Bottom gold rim -->
            <rect x="32" y="152" width="156" height="14" rx="7" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="2.5"/>
            <!-- Domed lid -->
            <path d="M28 92 C28 42, 62 24, 110 24 C158 24, 192 42, 192 92 Z" fill="url(#cd-wood-lid)" stroke="#5b280c" stroke-width="4"/>
            <!-- Lid specular shine -->
            <path d="M52 52 C74 36, 146 36, 168 52" stroke="#ffe1b0" stroke-width="7" stroke-linecap="round" stroke-opacity="0.42"/>
            <!-- Lid gold bands -->
            <path d="M54 36 C51 54, 51 74, 52 92 L68 92 C67 74, 67 54, 69 32 Z" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="2.5"/>
            <path d="M166 36 C169 54, 169 74, 168 92 L152 92 C153 74, 153 54, 151 32 Z" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="2.5"/>
            <!-- Lid horizontal rim -->
            <rect x="24" y="80" width="172" height="18" rx="9" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="3"/>
            <!-- Center lock plate with emerald dinosaur-egg gem -->
            <rect x="88" y="76" width="44" height="44" rx="14" fill="url(#cd-gold)" stroke="#8c5209" stroke-width="3"/>
            <ellipse cx="110" cy="98" rx="11" ry="13.5" fill="url(#cd-gem)" stroke="#0f5e46" stroke-width="2.2"/>
            <ellipse cx="106.5" cy="93.5" rx="3.2" ry="4.6" fill="#ffffff" fill-opacity="0.72" transform="rotate(-18 106.5 93.5)"/>
          </svg>

          <span class="mystery-tap-tip chest-drop-tip">点我打开宝箱</span>
        </button>
      </div>
    </div>
  `;

  host.appendChild(overlay);
  audio.sfxChestOpen();
  void audio.playVoice('chest_random_drop');

  const reveal = () => {
    audio.stopVoice();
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
        allCollected
          ? `<div class="all-collected-banner pop-in">🎉 太棒了！你集齐了全部 ${DINO_CARDS.length} 只中国恐龙！</div>`
          : ''
      }
      <button class="big-next-btn pop-in" id="chest-claim-close">收入中国恐龙图鉴</button>
    `;

    audio.playVoice(card.voiceId).then(() => {
      if (allCollected) {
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

  const openBtn = overlay.querySelector('#chest-drop-open-btn') as HTMLButtonElement | null;
  openBtn?.addEventListener('click', reveal, { once: true });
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
          <span class="album-title">📖 中国恐龙图鉴</span>
          <span class="album-counter">${collected.size} / ${totalCount}</span>
        </div>
        <button class="round-nav-btn small" id="album-close-btn" aria-label="关闭图鉴">✕</button>
      </header>

      <div class="album-progress-track" aria-hidden="true">
        <div class="album-progress-fill" style="width: ${progressPct}%"></div>
      </div>

      ${
        allCollected
          ? `<div class="all-collected-banner">🏆 恭喜你！全部 ${totalCount} 只中国恐龙都集齐啦！</div>`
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
  const { science } = card;
  const zoom = document.createElement('div');
  zoom.className = 'modal-backdrop zoom-backdrop';
  zoom.innerHTML = `
    <div class="zoom-stage pop-in" style="--rarity-color: ${r.color}; --rarity-glow: ${r.glow};">
      <button class="zoom-close-btn" id="zoom-close-btn" aria-label="关闭放大">✕</button>
      <div class="revealed-dino-card zoom-card" style="--rarity-color: ${r.color}; --rarity-glow: ${r.glow}; background: ${r.bgGradient}">
        <div class="revealed-art-box large">
          <img src="${card.asset}" alt="${card.name}" class="revealed-dino-img" />
        </div>
        <div class="revealed-dino-name">${card.name}</div>
        <div class="revealed-dino-fact">${card.fact}</div>
        <button class="big-speaker-btn compact" id="zoom-voice-btn" aria-expanded="false" aria-controls="dino-science-panel">🔊 听恐龙介绍</button>
      </div>
      <aside class="dino-science-panel" id="dino-science-panel" aria-label="${card.name}科普介绍" hidden>
        <div class="dino-science-header">
          <span class="dino-science-title">🦕 中国恐龙科普小档案</span>
          <span class="dino-science-speaking-dot" id="dino-science-badge" hidden>讲解中…</span>
        </div>
        <div class="dino-science-tags">
          <span class="dino-science-tag">⏳ ${science.era}</span>
          <span class="dino-science-tag">🍽️ ${science.diet}</span>
          <span class="dino-science-tag">📏 ${science.size}</span>
        </div>
        <div class="dino-science-feature">✨ 拿手本领：${science.feature}</div>
        <p class="dino-science-intro">${science.intro}</p>
      </aside>
    </div>
  `;
  parentOverlay.appendChild(zoom);

  audio.stopVoice();

  const stageEl = zoom.querySelector('.zoom-stage') as HTMLElement;
  const cardEl = zoom.querySelector('.zoom-card') as HTMLElement;
  const voiceBtn = zoom.querySelector('#zoom-voice-btn') as HTMLButtonElement;
  const sciencePanel = zoom.querySelector('#dino-science-panel') as HTMLElement;
  const speakingBadge = zoom.querySelector('#dino-science-badge') as HTMLElement;

  let closed = false;
  let playSeq = 0;

  const closeZoom = () => {
    closed = true;
    audio.stopVoice();
    zoom.remove();
  };

  voiceBtn.addEventListener('click', () => {
    const firstReveal = sciencePanel.hidden;
    if (firstReveal) {
      sciencePanel.hidden = false;
      stageEl.classList.add('has-science');
      cardEl.classList.add('has-science');
      voiceBtn.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => {
        sciencePanel.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      });
    }

    const mySeq = ++playSeq;
    const voiceEnabled = storage.getState().settings.voiceEnabled;
    if (voiceEnabled) {
      voiceBtn.classList.add('speaking');
      voiceBtn.textContent = '🔊 正在科普讲解…';
      speakingBadge.hidden = false;
    } else {
      voiceBtn.textContent = '🔊 再听恐龙科普';
      speakingBadge.hidden = true;
    }

    audio.playVoice(science.voiceId).finally(() => {
      if (closed || mySeq !== playSeq) return;
      voiceBtn.classList.remove('speaking');
      speakingBadge.hidden = true;
      voiceBtn.textContent = '🔊 再听恐龙科普';
    });
  });

  zoom.querySelector('#zoom-close-btn')?.addEventListener('click', closeZoom);
  zoom.addEventListener('click', (e) => {
    if (e.target === zoom) {
      closeZoom();
    }
  });
}
