import { CHARACTERS, DINO_CARDS, REGIONS } from '../data/gameData';
import { audio } from '../services/audio';
import { eyeCare } from '../services/eyeCare';
import { maskLicenseCode, redeemLicenseCode } from '../services/license';
import { checkForPwaUpdate, getPwaStatus, isStandaloneMode, warmCacheAllVoices } from '../services/pwa';
import { MASTERY_META, storage, type EyeCareInterval } from '../services/storage';

const EYECARE_OPTIONS: ReadonlyArray<{ value: EyeCareInterval; label: string }> = [
  { value: 0, label: '关闭 (0)' },
  { value: 10, label: '10 分钟' },
  { value: 12, label: '12 分钟（推荐）' },
  { value: 15, label: '15 分钟' },
];

function formatElapsedPlaytime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `本次已玩：${mins} 分 ${secs} 秒`;
}

function formatUnlockedDate(timestamp?: number): string {
  if (!timestamp) return '已激活';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '已激活';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(timestamp: number): string {
  if (!timestamp || timestamp <= 0) return '—';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '—';
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}/${day}`;
}

function formatReviewDue(nextReviewAt: number): string {
  if (!nextReviewAt || nextReviewAt <= 0) return '—';
  const diffDays = Math.ceil((nextReviewAt - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays <= 0) return '建议今天';
  if (diffDays === 1) return '明天';
  return `${diffDays}天后`;
}

/**
 * 家长学习报告中心（算术门禁保护）：
 * 真实呈现 6 级汉字掌握状态（未接触 / 初步认识 / 提示后完成 / 独立认读 / 场景迁移 / 延迟保持）、
 * 建议复习字清单、最近学习进步与诚实观察依据，保留授权码、护眼提醒与 iPad 离线缓存模块。
 */
export function showParentModal(
  host: HTMLElement,
  onChanged: () => void,
  onClose?: () => void,
  onStartReview?: (chars: string[]) => void
) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';

  let closed = false;
  let dashboardToken = 0;
  let unsubscribeEyeCare: (() => void) | null = null;
  let justActivatedNotice = false;

  const closeModal = (notifyChanged: boolean) => {
    if (closed) return;
    closed = true;
    dashboardToken += 1;
    unsubscribeEyeCare?.();
    unsubscribeEyeCare = null;
    overlay.remove();
    if (notifyChanged) {
      onChanged();
    }
    onClose?.();
  };

  const a = 3 + Math.floor(Math.random() * 5);
  const b = 2 + Math.floor(Math.random() * 5);
  const ans = a + b;
  const options = [ans, ans + 2, Math.max(1, ans - 1)].sort(() => Math.random() - 0.5);

  const renderGate = () => {
    overlay.innerHTML = `
      <div class="parent-dialog gate-mode pop-in">
        <header class="parent-header">
          <h2>👩‍👧 家长入口验证</h2>
          <button class="round-nav-btn small" id="parent-close-btn">✕</button>
        </header>
        <p class="parent-gate-desc">为防止小朋友误触设置，请先选出正确答案：</p>
        <div class="parent-math-q">${a} + ${b} = ?</div>
        <div class="parent-math-opts">
          ${options.map((n) => `<button class="math-opt-btn" data-val="${n}">${n}</button>`).join('')}
        </div>
      </div>
    `;
    overlay.querySelector('#parent-close-btn')?.addEventListener('click', () => closeModal(false));
    overlay.querySelectorAll<HTMLButtonElement>('.math-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Number(btn.dataset.val) === ans) {
          audio.sfxPop(1.15);
          renderDashboard();
        } else {
          audio.sfxGentleNudge();
          btn.classList.add('plaque-wobble');
        }
      });
    });
  };

  const renderDashboard = () => {
    dashboardToken += 1;
    const currentToken = dashboardToken;
    unsubscribeEyeCare?.();
    unsubscribeEyeCare = null;

    const state = storage.getState();
    const allChars = Object.keys(CHARACTERS);
    const summary = storage.getMasterySummary();
    const touchedCount = allChars.length - summary.unseen;
    const independentPlusCount = summary.independent_read + summary.transferred + summary.retained;
    const transferPlusCount = summary.transferred + summary.retained;
    const reviewRecs = storage.getReviewRecommendations();
    const recentEvents = storage.getRecentEvents(6);
    const currentEyeCareMinutes = state.settings.eyeCareMinutes;
    const initialStandalone = isStandaloneMode();
    const license = storage.getLicense();
    const isLicensed = storage.isLicenseUnlocked();

    const honestyNote =
      touchedCount === 0
        ? '孩子尚未开始学习汉字，完成探索后这里会按真实观察呈现掌握进度。'
        : independentPlusCount === 0
        ? '当前暂无无提示独立认读记录（系统不会把听音选对或描红当作已掌握），建议陪伴孩子多体验「自己读」与「换场景复习」，还需要继续观察。'
        : `已有 ${independentPlusCount} 个字在无语音、无固定选项提示下读出（其中 ${transferPlusCount} 个字已完成跨生活场景迁移，${summary.retained} 个字达到间隔延迟保持）。`;

    overlay.innerHTML = `
      <div class="parent-dialog pop-in">
        <header class="parent-header">
          <h2>📊 家长科学识字报告</h2>
          <button class="round-nav-btn small" id="parent-close-btn">✕</button>
        </header>

        <div class="parent-summary-cards six-grid">
          <div class="summary-stat">
            <div class="stat-num">${touchedCount} / ${allChars.length}</div>
            <div class="stat-label">已接触</div>
          </div>
          <div class="summary-stat">
            <div class="stat-num">${summary.introduced}</div>
            <div class="stat-label">初步认识</div>
          </div>
          <div class="summary-stat">
            <div class="stat-num">${summary.prompted}</div>
            <div class="stat-label">提示后完成</div>
          </div>
          <div class="summary-stat highlight">
            <div class="stat-num">${summary.independent_read}</div>
            <div class="stat-label">独立认读</div>
          </div>
          <div class="summary-stat highlight-purple">
            <div class="stat-num">${summary.transferred}</div>
            <div class="stat-label">场景迁移</div>
          </div>
          <div class="summary-stat highlight-gold">
            <div class="stat-num">${summary.retained}</div>
            <div class="stat-label">延迟保持</div>
          </div>
        </div>

        <div class="parent-honesty-banner">
          <span>🧭 <strong>学习观察说明：</strong>${honestyNote}（探索收藏：中国恐龙图鉴 ${state.collectedDinos.length}/${DINO_CARDS.length}）</span>
        </div>

        <div class="parent-review-box">
          <div class="parent-review-header">
            <h3 class="parent-review-title">🐾 建议复习汉字（${reviewRecs.length}）</h3>
            ${
              reviewRecs.length > 0 && onStartReview
                ? `<button type="button" class="parent-start-review-btn" id="parent-start-review-btn">🐾 开始温和复习（${Math.min(5, reviewRecs.length)}字）</button>`
                : ''
            }
          </div>
          ${
            reviewRecs.length > 0
              ? `
            <div class="parent-review-chips">
              ${reviewRecs
                .slice(0, 10)
                .map(
                  (rec) => `
                <span class="review-rec-chip">
                  <strong class="kaiti-font">${rec.char}</strong>
                  <small>${rec.reasonLabel}</small>
                </span>
              `
                )
                .join('')}
            </div>
          `
              : `<p class="parent-review-empty">目前没有急需复习的汉字，继续跟着孩子兴趣自由探索中国恐龙地图即可。</p>`
          }
        </div>

        ${
          recentEvents.length > 0
            ? `
          <div class="parent-progress-box">
            <h3 class="parent-review-title">📈 最近学习观察记录</h3>
            <ul class="parent-event-list">
              ${recentEvents
                .map((ev) => {
                  const m = MASTERY_META[ev.resultMastery];
                  return `
                    <li class="parent-event-item">
                      <span class="kaiti-font event-char">${ev.char}</span>
                      <span class="mastery-pill" style="color:${m.color};background:${m.bg}">${m.shortLabel}</span>
                      <span class="event-note">${ev.note}</span>
                      <span class="event-date">${formatShortDate(ev.at)}</span>
                    </li>
                  `;
                })
                .join('')}
            </ul>
          </div>
        `
            : ''
        }

        <div class="parent-license-box ${isLicensed ? 'is-unlocked' : 'is-trial'}" id="parent-license-box">
          <div class="parent-license-header">
            <h3 class="parent-license-title">👑 完整版授权（激活码）</h3>
            <span class="license-status-badge ${isLicensed ? 'is-unlocked' : 'is-trial'}" id="parent-license-badge">
              ${isLicensed ? '👑 当前：完整版已永久解锁' : '🎁 当前：免费试玩版（第 1、2 区域免费）'}
            </span>
          </div>
          ${
            isLicensed
              ? `
            ${
              justActivatedNotice
                ? '<div class="parent-license-banner">🎉 激活成功！全部 7 大中国恐龙区域（35 个中班高频字）与 14 只中国恐龙图鉴已永久解锁</div>'
                : ''
            }
            <div class="parent-license-meta-row">
              <div class="parent-license-meta">
                <span>授权码：<strong class="parent-license-code-text">${maskLicenseCode(license.code)}</strong></span>
                <span>激活日期：<strong>${formatUnlockedDate(license.unlockedAt)}</strong></span>
              </div>
              <button type="button" class="license-reset-trial-btn" id="parent-license-clear-btn">切回试玩版（仅测试用）</button>
            </div>
          `
              : `
            <p class="parent-license-desc">前 2 大区域（四川自贡·木桥岛、云南禄丰·红岩岛 · 10 字）永久免费；输入激活码即可离线永久解锁全部 7 大中国恐龙区域（35 字）与 14 只中国恐龙图鉴。</p>
            <form class="parent-license-form" id="parent-license-form" novalidate>
              <input
                type="text"
                id="parent-license-input"
                class="license-code-input"
                placeholder="DINO-XXXX-XXXX-XXXX"
                autocomplete="off"
                autocorrect="off"
                autocapitalize="characters"
                spellcheck="false"
                maxlength="24"
              />
              <button type="submit" class="license-activate-btn" id="parent-license-btn">✨ 激活完整版</button>
            </form>
            <div class="license-feedback" id="parent-license-feedback" role="status" aria-live="polite"></div>
          `
          }
        </div>

        <div class="parent-mastery-list">
          ${REGIONS.map(
            (region) => `
            <div class="parent-region-block">
              <h3>${region.name}（${region.subtitle}）</h3>
              <table class="mastery-table">
                <thead>
                  <tr>
                    <th>汉字</th>
                    <th>掌握状态</th>
                    <th>独立读/提示</th>
                    <th>场景迁移</th>
                    <th>下次复习</th>
                    <th>可选描红</th>
                  </tr>
                </thead>
                <tbody>
                  ${region.chars
                    .map((ch) => {
                      const p = storage.getCharProgress(ch);
                      const m = MASTERY_META[p.mastery];
                      return `
                        <tr>
                          <td class="kaiti-font mastery-char-cell">${ch} <small>${CHARACTERS[ch].pinyin}</small></td>
                          <td><span class="mastery-pill" style="color:${m.color};background:${m.bg}" title="${p.lastObservation}">${m.shortLabel}</span></td>
                          <td>${p.independentReadCount > 0 ? `<span class="dot-yes">${p.independentReadCount}次独立</span>` : p.usedHintCount > 0 ? `<span class="dot-hint">${p.usedHintCount}次提示</span>` : '<span class="dot-no">—</span>'}</td>
                          <td>${p.transferPassCount > 0 ? `<span class="dot-gold">★ ${p.transferPassCount}次</span>` : p.transferFailCount > 0 ? `<span class="dot-hint">待巩固</span>` : '<span class="dot-no">—</span>'}</td>
                          <td>${p.mastery === 'unseen' ? '<span class="dot-no">—</span>' : `<span class="review-due-tag">${formatReviewDue(p.nextReviewAt)}</span>`}</td>
                          <td>${p.writingPracticed ? '<span class="dot-yes">已练</span>' : '<span class="dot-no">未练</span>'}</td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
          ).join('')}
        </div>

        <div class="parent-eyecare-box">
          <div class="parent-eyecare-header">
            <h3 class="parent-eyecare-title">🌿 护眼小憩提醒</h3>
            <span class="parent-eyecare-desc" id="eyecare-elapsed-text">${formatElapsedPlaytime(eyeCare.getElapsedSeconds())}</span>
          </div>
          <div class="parent-eyecare-row">
            <span class="parent-eyecare-label">提醒间隔</span>
            <div class="eyecare-chip-group" role="group" aria-label="护眼提醒间隔">
              ${EYECARE_OPTIONS.map((opt) => {
                const isActive = currentEyeCareMinutes === opt.value;
                return `<button type="button" class="eyecare-chip${isActive ? ' active' : ''}" data-eyecare-minutes="${opt.value}" aria-pressed="${isActive ? 'true' : 'false'}">${opt.label}</button>`;
              }).join('')}
            </div>
          </div>
          <div class="parent-eyecare-row">
            <span class="parent-eyecare-desc">定时温柔提醒，不打断描红与答题</span>
            <div class="eyecare-chip-group">
              <button type="button" class="eyecare-chip" id="eyecare-reset-btn">重置计时</button>
              <button type="button" class="eyecare-preview-btn" id="eyecare-preview-btn">🌿 立即试看小憩提醒</button>
            </div>
          </div>
        </div>

        <div class="parent-pwa-box" id="parent-pwa-box">
          <div class="parent-pwa-header">
            <h3 class="parent-pwa-title">📱 iPad 全屏与离线缓存</h3>
            <div class="eyecare-chip-group">
              <button type="button" class="eyecare-chip" id="pwa-update-btn">🔄 检查更新</button>
              <span
                class="pwa-status-badge ${initialStandalone ? 'is-standalone' : 'is-browser'}"
                id="pwa-display-badge"
              >${initialStandalone ? '✅ 全屏 App 模式' : '🌐 浏览器模式'}</span>
            </div>
          </div>
          <div class="parent-pwa-guide">
            <p>iPad Safari 点顶部<strong>「分享」</strong>图标 <span class="pwa-guide-arrow">→</span> 选<strong>「添加到主屏幕」</strong>，即可全屏像原生 App 一样秒开</p>
          </div>
          <div class="parent-pwa-cache-row">
            <div class="pwa-cache-meta">
              <span id="pwa-cache-status-text">已离线缓存 0 / 276 条语音</span>
              <div class="pwa-cache-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="276" aria-valuenow="0" id="pwa-cache-progress-track">
                <div class="pwa-cache-progress-fill" id="pwa-cache-progress-fill"></div>
              </div>
            </div>
            <button type="button" class="pwa-cache-btn" id="pwa-cache-btn">📥 一键缓存全部语音（支持完全离线玩）</button>
          </div>
        </div>

        <div class="parent-settings-bar">
          <label class="toggle-item">
            <input type="checkbox" id="opt-voice" ${state.settings.voiceEnabled ? 'checked' : ''} />
            <span>中文语音领读</span>
          </label>
          <label class="toggle-item">
            <input type="checkbox" id="opt-sfx" ${state.settings.sfxEnabled ? 'checked' : ''} />
            <span>互动音效</span>
          </label>
          <label class="toggle-item">
            <input type="checkbox" id="opt-bgm" ${state.settings.bgmEnabled ? 'checked' : ''} />
            <span>轻柔八音盒背景音</span>
          </label>
          <label class="toggle-item">
            <input type="checkbox" id="opt-unlock-all" ${state.settings.unlockAllRegions ? 'checked' : ''} />
            <span>${isLicensed ? '自由探索模式（解锁全部 7 个区域）' : '自由探索模式（免费区自由跳转）'}</span>
          </label>
        </div>

        <div class="parent-danger-bar">
          <button class="danger-reset-btn" id="parent-reset-btn">清空所有学习进度</button>
        </div>
      </div>
    `;

    overlay.querySelector('#parent-start-review-btn')?.addEventListener('click', () => {
      const charsToReview = reviewRecs.slice(0, 5).map((r) => r.char);
      if (charsToReview.length === 0) return;
      audio.sfxPageFlip();
      closeModal(false);
      onStartReview?.(charsToReview);
    });

    const elapsedEl = overlay.querySelector('#eyecare-elapsed-text') as HTMLElement | null;
    const syncElapsed = () => {
      if (elapsedEl) {
        elapsedEl.textContent = formatElapsedPlaytime(eyeCare.getElapsedSeconds());
      }
    };
    unsubscribeEyeCare = eyeCare.subscribe(syncElapsed);

    const intervalChips = overlay.querySelectorAll<HTMLButtonElement>('[data-eyecare-minutes]');
    intervalChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const minutes = Number(chip.dataset.eyecareMinutes) as EyeCareInterval;
        audio.sfxPop(1.0);
        storage.updateSettings({ eyeCareMinutes: minutes });
        intervalChips.forEach((btn) => {
          const active = Number(btn.dataset.eyecareMinutes) === minutes;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
    });

    overlay.querySelector('#eyecare-reset-btn')?.addEventListener('click', () => {
      audio.sfxPop(0.95);
      eyeCare.reset();
      syncElapsed();
    });

    overlay.querySelector('#eyecare-preview-btn')?.addEventListener('click', () => {
      audio.sfxPop(1.05);
      closeModal(true);
      eyeCare.triggerNow();
    });

    const pwaBadgeEl = overlay.querySelector('#pwa-display-badge') as HTMLElement | null;
    const pwaCacheTextEl = overlay.querySelector('#pwa-cache-status-text') as HTMLElement | null;
    const pwaProgressTrackEl = overlay.querySelector('#pwa-cache-progress-track') as HTMLElement | null;
    const pwaProgressFillEl = overlay.querySelector('#pwa-cache-progress-fill') as HTMLElement | null;
    const pwaCacheBtn = overlay.querySelector('#pwa-cache-btn') as HTMLButtonElement | null;

    let isWarmingCache = false;
    let latestCached = 0;
    let latestTotal = 276;
    const isAlive = () => !closed && currentToken === dashboardToken;

    const updatePwaCacheUI = (
      cached: number,
      total: number,
      mode: 'idle' | 'loading' | 'done'
    ) => {
      if (!isAlive()) return;
      const safeTotal = total > 0 ? total : 276;
      const safeCached = Math.max(0, Math.min(cached, safeTotal));
      latestCached = safeCached;
      latestTotal = safeTotal;
      const pct = total > 0 ? Math.min(100, Math.round((safeCached / safeTotal) * 100)) : 0;
      const isComplete = total > 0 && safeCached >= total;

      if (pwaCacheTextEl) {
        pwaCacheTextEl.textContent = `已离线缓存 ${safeCached} / ${safeTotal} 条语音`;
      }
      if (pwaProgressTrackEl) {
        pwaProgressTrackEl.setAttribute('aria-valuemax', String(safeTotal));
        pwaProgressTrackEl.setAttribute('aria-valuenow', String(safeCached));
      }
      if (pwaProgressFillEl) {
        pwaProgressFillEl.style.width = `${pct}%`;
        pwaProgressFillEl.classList.toggle('is-done', isComplete);
      }
      if (pwaCacheBtn) {
        if (mode === 'loading') {
          pwaCacheBtn.disabled = true;
          pwaCacheBtn.classList.add('is-loading');
          pwaCacheBtn.classList.remove('is-done');
          pwaCacheBtn.textContent = `⏳ 正在缓存语音 (${safeCached}/${safeTotal})…`;
        } else if (mode === 'done' || isComplete) {
          pwaCacheBtn.disabled = true;
          pwaCacheBtn.classList.remove('is-loading');
          pwaCacheBtn.classList.add('is-done');
          pwaCacheBtn.textContent = '✅ 全部语音已离线缓存';
        } else {
          pwaCacheBtn.disabled = false;
          pwaCacheBtn.classList.remove('is-loading', 'is-done');
          pwaCacheBtn.textContent = '📥 一键缓存全部语音（支持完全离线玩）';
        }
      }
    };

    void getPwaStatus().then((status) => {
      if (!isAlive()) return;
      if (pwaBadgeEl) {
        pwaBadgeEl.textContent = status.isStandalone ? '✅ 全屏 App 模式' : '🌐 浏览器模式';
        pwaBadgeEl.classList.toggle('is-standalone', status.isStandalone);
        pwaBadgeEl.classList.toggle('is-browser', !status.isStandalone);
      }
      if (!isWarmingCache) {
        const isDone = status.totalVoices > 0 && status.cachedVoices >= status.totalVoices;
        updatePwaCacheUI(status.cachedVoices, status.totalVoices, isDone ? 'done' : 'idle');
      }
    });

    const pwaUpdateBtn = overlay.querySelector('#pwa-update-btn') as HTMLButtonElement | null;
    pwaUpdateBtn?.addEventListener('click', () => {
      if (!isAlive() || pwaUpdateBtn.disabled) return;
      audio.sfxPop(1.0);
      pwaUpdateBtn.disabled = true;
      pwaUpdateBtn.textContent = '⏳ 检查中…';
      void checkForPwaUpdate().then((res) => {
        if (!isAlive()) return;
        if (res === 'updating') {
          pwaUpdateBtn.textContent = '✨ 发现新版本，更新中…';
        } else if (res === 'latest') {
          pwaUpdateBtn.textContent = '✅ 已是最新版';
          window.setTimeout(() => {
            if (!isAlive()) return;
            pwaUpdateBtn.disabled = false;
            pwaUpdateBtn.textContent = '🔄 检查更新';
          }, 2500);
        } else {
          window.location.reload();
        }
      });
    });

    pwaCacheBtn?.addEventListener('click', () => {
      if (isWarmingCache || !isAlive()) return;
      audio.sfxPop(1.0);
      isWarmingCache = true;
      updatePwaCacheUI(latestCached, latestTotal, 'loading');

      void warmCacheAllVoices((done, total) => {
        if (!isAlive()) return;
        updatePwaCacheUI(done, total, 'loading');
      })
        .then((result) => {
          isWarmingCache = false;
          if (!isAlive()) return;
          const isDone = result.total > 0 && result.cached >= result.total;
          if (isDone) {
            audio.sfxPop(1.15);
          }
          updatePwaCacheUI(result.cached, result.total, isDone ? 'done' : 'idle');
        })
        .catch(() => {
          isWarmingCache = false;
          if (!isAlive()) return;
          updatePwaCacheUI(latestCached, latestTotal, 'idle');
        });
    });

    const licenseForm = overlay.querySelector('#parent-license-form') as HTMLFormElement | null;
    const licenseInput = overlay.querySelector('#parent-license-input') as HTMLInputElement | null;
    const licenseFeedback = overlay.querySelector('#parent-license-feedback') as HTMLElement | null;

    licenseInput?.addEventListener('input', () => {
      if (licenseFeedback && licenseFeedback.textContent) {
        licenseFeedback.textContent = '';
        licenseFeedback.className = 'license-feedback';
      }
    });

    licenseForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!licenseInput || !licenseFeedback) return;
      const res = redeemLicenseCode(licenseInput.value);
      if (!res.ok) {
        audio.sfxGentleNudge();
        licenseFeedback.textContent = res.reason ?? '激活码无效，请核对后重试';
        licenseFeedback.className = 'license-feedback is-error';
        licenseInput.classList.remove('plaque-wobble');
        void licenseInput.offsetWidth;
        licenseInput.classList.add('plaque-wobble');
        licenseInput.focus();
        return;
      }
      audio.sfxChestOpen();
      justActivatedNotice = true;
      renderDashboard();
      onChanged();
    });

    overlay.querySelector('#parent-license-clear-btn')?.addEventListener('click', () => {
      if (window.confirm('确定要切回免费试玩版吗？（仅用于测试，可随时重新输入激活码恢复完整版）')) {
        audio.sfxPop(0.9);
        justActivatedNotice = false;
        storage.clearLicense();
        renderDashboard();
        onChanged();
      }
    });

    overlay.querySelector('#parent-close-btn')?.addEventListener('click', () => {
      closeModal(true);
    });

    overlay.querySelector('#opt-voice')?.addEventListener('change', (e) => {
      storage.updateSettings({ voiceEnabled: (e.target as HTMLInputElement).checked });
    });
    overlay.querySelector('#opt-sfx')?.addEventListener('change', (e) => {
      storage.updateSettings({ sfxEnabled: (e.target as HTMLInputElement).checked });
    });
    overlay.querySelector('#opt-bgm')?.addEventListener('change', (e) => {
      const enabled = (e.target as HTMLInputElement).checked;
      storage.updateSettings({ bgmEnabled: enabled });
      if (enabled) audio.startBgm();
      else audio.stopBgm();
    });
    overlay.querySelector('#opt-unlock-all')?.addEventListener('change', (e) => {
      storage.updateSettings({ unlockAllRegions: (e.target as HTMLInputElement).checked });
      onChanged();
    });

    overlay.querySelector('#parent-reset-btn')?.addEventListener('click', () => {
      if (
        window.confirm('确定要清空所有识字记录和已收集的恐龙图鉴吗？（已解锁的完整版授权会保留）')
      ) {
        storage.resetAll();
        renderDashboard();
        onChanged();
      }
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      closeModal(true);
    }
  });

  host.appendChild(overlay);
  renderGate();
}
