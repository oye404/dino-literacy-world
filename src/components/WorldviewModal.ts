import { audio } from '../services/audio';

const WORLDVIEW_MISSIONS = [
  { icon: '🌿', text: '探索不同的史前生态环境。' },
  { icon: '🦕', text: '认识生活在中国的恐龙。' },
  { icon: '✨', text: '寻找散落的汉字能量。' },
  { icon: '🧩', text: '解开恐龙世界里的谜题。' },
  { icon: '📖', text: '收集恐龙图鉴和探索纪念品。' },
  { icon: '🌟', text: '最终修复完整的汉字世界。' },
] as const;

export function showWorldviewModal(modalLayer: HTMLElement, onClose?: () => void) {
  let closed = false;
  let isPlaying = false;
  let playToken = 0;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop worldview-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'worldview-modal-title');

  backdrop.innerHTML = `
    <div class="worldview-modal">
      <button class="worldview-close-btn" id="worldview-close-btn" type="button" aria-label="关闭世界观介绍">
        ✕
      </button>

      <header class="worldview-header">
        <div class="worldview-hero-art" aria-hidden="true">
          <img src="./assets/dinos/dino-mamenchisaurus.webp" alt="中国恐龙伙伴" />
        </div>
        <div class="worldview-title-group">
          <span class="worldview-eyebrow">🌍 探险序章 · 故事背景</span>
          <h2 class="worldview-title" id="worldview-modal-title">中国恐龙汉字世界观</h2>
          <div class="worldview-voice-status" id="worldview-voice-status">
            <span class="voice-wave" aria-hidden="true">
              <i></i><i></i><i></i>
            </span>
            <span class="voice-status-text">正在为你朗读世界观故事…</span>
          </div>
        </div>
      </header>

      <div class="worldview-body">
        <div class="worldview-story-box">
          <p class="worldview-para">很久以前，中国大地上生活着许多不同的恐龙。</p>
          <p class="worldview-para">一场神秘的时空风暴，让恐龙世界的文字能量散落在多个不同的区域。</p>
        </div>

        <div class="worldview-missions-card">
          <p class="worldview-missions-lead">你将成为一名小小恐龙探险家，在恐龙伙伴的陪伴下：</p>
          <ul class="worldview-missions-list">
            ${WORLDVIEW_MISSIONS.map(
              (item) => `
              <li class="worldview-mission-item">
                <span class="worldview-mission-icon" aria-hidden="true">${item.icon}</span>
                <span class="worldview-mission-text">${item.text}</span>
              </li>
            `
            ).join('')}
          </ul>
        </div>
      </div>

      <footer class="worldview-footer">
        <button class="worldview-audio-btn" id="worldview-audio-btn" type="button">
          <span class="worldview-audio-icon">⏹️</span>
          <span class="worldview-audio-label">停止朗读</span>
        </button>
        <button class="worldview-start-btn" id="worldview-start-btn" type="button">
          <span>🧭</span>
          <span>开启恐龙探险</span>
        </button>
      </footer>
    </div>
  `;

  modalLayer.appendChild(backdrop);

  const statusEl = backdrop.querySelector('#worldview-voice-status') as HTMLElement;
  const statusTextEl = backdrop.querySelector('.voice-status-text') as HTMLElement;
  const audioBtn = backdrop.querySelector('#worldview-audio-btn') as HTMLButtonElement;
  const audioIconEl = audioBtn.querySelector('.worldview-audio-icon') as HTMLElement;
  const audioLabelEl = audioBtn.querySelector('.worldview-audio-label') as HTMLElement;

  const syncPlayingUI = (playing: boolean) => {
    isPlaying = playing;
    statusEl.classList.toggle('is-speaking', playing);
    audioBtn.classList.toggle('is-playing', playing);
    if (playing) {
      statusTextEl.textContent = '正在为你朗读世界观故事…';
      audioIconEl.textContent = '⏹️';
      audioLabelEl.textContent = '停止朗读';
    } else {
      statusTextEl.textContent = '点击下方按钮可重新听一遍';
      audioIconEl.textContent = '🔊';
      audioLabelEl.textContent = '重新朗读';
    }
  };

  const playWorldStory = () => {
    const token = ++playToken;
    syncPlayingUI(true);
    audio.playVoice('world_story').finally(() => {
      if (closed || token !== playToken) return;
      syncPlayingUI(false);
    });
  };

  const handleClose = () => {
    if (closed) return;
    closed = true;
    playToken += 1;
    audio.stopVoice();
    audio.sfxPop(0.95);
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    onClose?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleClose();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      handleClose();
    }
  });

  backdrop.querySelector('#worldview-close-btn')?.addEventListener('click', handleClose);
  backdrop.querySelector('#worldview-start-btn')?.addEventListener('click', handleClose);

  audioBtn.addEventListener('click', () => {
    audio.unlock();
    if (isPlaying) {
      playToken += 1;
      audio.stopVoice();
      syncPlayingUI(false);
    } else {
      playWorldStory();
    }
  });

  playWorldStory();
}
