import { audio } from '../services/audio';
import { maskLicenseCode, redeemLicenseCode } from '../services/license';

export interface UnlockModalOptions {
  /** Optional region name that triggered the modal (e.g. "月牙恐龙湾") */
  regionName?: string;
  /** Skip the arithmetic parental gate (e.g. when opened from inside ParentModal) */
  skipGate?: boolean;
  /** Called immediately after a valid activation code is redeemed */
  onUnlocked?: (normalizedCode: string) => void;
  /** Called when the modal closes */
  onClose?: () => void;
}

/**
 * Warm, kid-friendly storybook modal for Route 1 offline activation code unlock.
 * Includes a lightweight arithmetic parental gate by default (Apple Kids Category best practice).
 */
export function showUnlockModal(host: HTMLElement, options: UnlockModalOptions = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop unlock-modal-backdrop';

  let closed = false;
  const closeModal = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    options.onClose?.();
  };

  const a = 3 + Math.floor(Math.random() * 5);
  const b = 2 + Math.floor(Math.random() * 5);
  const ans = a + b;
  const mathOptions = [ans, ans + 2, Math.max(1, ans - 1)].sort(() => Math.random() - 0.5);

  const titleText = options.regionName
    ? `「${options.regionName}」属于完整版区域`
    : '解锁完整版中国恐龙识字地图';

  const perksHtml = `
    <div class="unlock-perks">
      <div class="unlock-perk-item is-free">
        <span class="unlock-perk-icon" aria-hidden="true">🎁</span>
        <div class="unlock-perk-copy">
          <strong>免费试玩区（永久免费）</strong>
          <span>前 2 大区域（四川自贡、云南禄丰 · 10 字），含宝箱抽卡与独立认字复习</span>
        </div>
      </div>
      <div class="unlock-perk-item is-full">
        <span class="unlock-perk-icon" aria-hidden="true">👑</span>
        <div class="unlock-perk-copy">
          <strong>完整版一次激活 · 永久解锁</strong>
          <span>解锁全部 7 大中国恐龙区域（35 个中班高频字）与 14 只中国恐龙图鉴</span>
        </div>
      </div>
    </div>
  `;

  const renderGate = () => {
    overlay.innerHTML = `
      <div class="unlock-dialog pop-in" role="dialog" aria-modal="true" aria-label="完整版解锁家长验证">
        <header class="unlock-header">
          <div class="unlock-title-wrap">
            <span class="unlock-crown-badge" aria-hidden="true">👑</span>
            <h2>${titleText}</h2>
          </div>
          <button type="button" class="round-nav-btn small" id="unlock-close-btn" aria-label="关闭">✕</button>
        </header>

        ${perksHtml}

        <div class="unlock-gate-card">
          <p class="unlock-gate-desc">👩‍👧 请爸爸妈妈先答对小算术题，再输入激活码：</p>
          <div class="parent-math-q unlock-math-q">${a} + ${b} = ?</div>
          <div class="parent-math-opts">
            ${mathOptions
              .map(
                (n) =>
                  `<button type="button" class="math-opt-btn unlock-math-btn" data-val="${n}">${n}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('#unlock-close-btn')?.addEventListener('click', closeModal);
    overlay.querySelectorAll<HTMLButtonElement>('.unlock-math-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Number(btn.dataset.val) === ans) {
          audio.sfxPop(1.15);
          renderRedeemForm();
        } else {
          audio.sfxGentleNudge();
          btn.classList.remove('plaque-wobble');
          void btn.offsetWidth;
          btn.classList.add('plaque-wobble');
        }
      });
    });
  };

  const renderRedeemForm = () => {
    overlay.innerHTML = `
      <div class="unlock-dialog pop-in" role="dialog" aria-modal="true" aria-label="输入完整版激活码">
        <header class="unlock-header">
          <div class="unlock-title-wrap">
            <span class="unlock-crown-badge" aria-hidden="true">👑</span>
            <h2>输入完整版激活码</h2>
          </div>
          <button type="button" class="round-nav-btn small" id="unlock-close-btn" aria-label="关闭">✕</button>
        </header>

        ${perksHtml}

        <form class="unlock-redeem-form" id="unlock-redeem-form" novalidate>
          <label class="license-input-label" for="unlock-code-input">请输入 16 位激活码（支持直接粘贴）</label>
          <input
            type="text"
            id="unlock-code-input"
            class="license-code-input"
            placeholder="DINO-XXXX-XXXX-XXXX"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="24"
          />
          <div class="license-feedback" id="unlock-code-feedback" role="status" aria-live="polite"></div>
          <button type="submit" class="license-activate-btn full-width" id="unlock-submit-btn">
            ✨ 立即解锁完整版
          </button>
          <p class="unlock-offline-hint">支持完全离线校验 · 激活后本设备永久有效，清空学习进度也不会丢失授权</p>
        </form>
      </div>
    `;

    overlay.querySelector('#unlock-close-btn')?.addEventListener('click', closeModal);

    const form = overlay.querySelector('#unlock-redeem-form') as HTMLFormElement | null;
    const input = overlay.querySelector('#unlock-code-input') as HTMLInputElement | null;
    const feedback = overlay.querySelector('#unlock-code-feedback') as HTMLElement | null;

    setTimeout(() => input?.focus(), 60);

    input?.addEventListener('input', () => {
      if (feedback && feedback.textContent) {
        feedback.textContent = '';
        feedback.className = 'license-feedback';
      }
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!input || !feedback) return;
      const result = redeemLicenseCode(input.value);
      if (!result.ok || !result.normalized) {
        audio.sfxGentleNudge();
        feedback.textContent = result.reason ?? '激活码无效，请重新检查';
        feedback.className = 'license-feedback is-error';
        input.classList.remove('plaque-wobble');
        void input.offsetWidth;
        input.classList.add('plaque-wobble');
        input.focus();
        return;
      }

      audio.sfxChestOpen();
      options.onUnlocked?.(result.normalized);
      renderSuccess(result.normalized);
    });
  };

  const renderSuccess = (normalizedCode: string) => {
    overlay.innerHTML = `
      <div class="unlock-dialog unlock-success-dialog pop-in" role="dialog" aria-modal="true" aria-label="完整版解锁成功">
        <div class="unlock-success-medal" aria-hidden="true">🎉</div>
        <h2 class="unlock-success-title">完整版已永久解锁！</h2>
        <p class="unlock-success-desc">全部 7 大中国恐龙区域（35 个中班高频字）与 14 只中国恐龙图鉴已全部敞开，快来开启中国恐龙探险吧！</p>
        <div class="unlock-success-code">👑 授权码：${maskLicenseCode(normalizedCode)}</div>
        <button type="button" class="license-activate-btn full-width" id="unlock-done-btn">
          🦕 开始探索完整版
        </button>
      </div>
    `;
    overlay.querySelector('#unlock-done-btn')?.addEventListener('click', () => {
      audio.sfxPop(1.1);
      closeModal();
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      closeModal();
    }
  });

  host.appendChild(overlay);
  if (options.skipGate) {
    renderRedeemForm();
  } else {
    renderGate();
  }
}
