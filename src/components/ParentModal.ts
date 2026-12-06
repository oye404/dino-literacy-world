import { CHARACTERS, DINO_CARDS, REGIONS } from '../data/gameData';
import { STORY_BOOKS } from '../data/storyBooks';
import { audio } from '../services/audio';
import { eyeCare } from '../services/eyeCare';
import { maskLicenseCode, redeemLicenseCode } from '../services/license';
import { checkForPwaUpdate, getPwaStatus, isStandaloneMode, warmCacheAllVoices } from '../services/pwa';
import { MASTERY_META, storage, type EyeCareInterval, type MasteryLevel } from '../services/storage';

type ParentTabId = 'report' | 'chars' | 'device';
type CharFilterId = 'all' | 'review' | 'independent' | 'unseen';

const EYECARE_OPTIONS: ReadonlyArray<{ value: EyeCareInterval; label: string }> = [
  { value: 0, label: '关闭 (0)' },
  { value: 10, label: '10 分钟' },
  { value: 12, label: '12 分钟（推荐）' },
  { value: 15, label: '15 分钟' },
];

const MASTERY_DISPLAY_ORDER: ReadonlyArray<MasteryLevel> = [
  'retained',
  'transferred',
  'independent_read',
  'prompted',
  'introduced',
  'unseen',
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatElapsedPlaytime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `本次已玩：${mins} 分 ${secs} 秒`;
}

function formatUnlockedDate(timestamp?: number): string {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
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

function isIndependentPlus(level: MasteryLevel): boolean {
  return level === 'independent_read' || level === 'transferred' || level === 'retained';
}

/**
 * 家长学习报告中心（算术门禁保护）：
 * 置顶展示完整版授权（激活码）模块，采用 3 标签清晰导航：
 * 1) 识字报告（6 级科学掌握堆叠进度条 + 指标卡 + 诚实观察说明 + 今日建议复习 + 最近观察时间轴）
 * 2) 35 字明细（1 键筛选 + 按 7 省中国恐龙区域分组）
 * 3) 护眼与设备（护眼小憩实时计时、iPad 全屏与离线语音缓存、声音与探索偏好、进度重置）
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
  let activeTab: ParentTabId = 'report';
  let activeCharFilter: CharFilterId = 'all';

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
          <button class="round-nav-btn small" id="parent-close-btn" aria-label="关闭">✕</button>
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
    const totalChars = allChars.length;
    const summary = storage.getMasterySummary();
    const touchedCount = totalChars - summary.unseen;
    const independentPlusCount = summary.independent_read + summary.transferred + summary.retained;
    const transferPlusCount = summary.transferred + summary.retained;
    const reviewRecs = storage.getReviewRecommendations();
    const reviewCharSet = new Set(reviewRecs.map((r) => r.char));
    const recentEvents = storage.getRecentEvents(6);
    const currentEyeCareMinutes = state.settings.eyeCareMinutes;
    const initialStandalone = isStandaloneMode();
    const license = storage.getLicense();
    const isLicensed = storage.isLicenseUnlocked();
    const unlockedDate = formatUnlockedDate(license.unlockedAt);

    const honestyNote =
      touchedCount === 0
        ? '孩子尚未开始学习汉字，完成探索后这里会按真实观察呈现掌握进度。'
        : independentPlusCount === 0
        ? '当前暂无无提示独立认读记录（系统不会把听音选对或描红当作已掌握），建议陪伴孩子多体验「自己读」与「换场景复习」，还需要继续观察。'
        : `已有 ${independentPlusCount} 个字在无语音、无固定选项提示下读出（其中 ${transferPlusCount} 个字已完成跨生活场景迁移，${summary.retained} 个字达到间隔延迟保持）。`;

    const buildLicenseHeroHtml = () => {
      if (isLicensed) {
        return `
          <section class="parent-license-hero is-unlocked" id="parent-license-box" aria-label="完整版授权状态">
            ${
              justActivatedNotice
                ? '<div class="parent-license-just-banner">🎉 激活成功！全部 7 省 35 字与 14 只中国恐龙图鉴已永久解锁</div>'
                : ''
            }
            <div class="parent-license-compact-bar">
              <div class="parent-license-unlocked-info" id="parent-license-badge">
                <span class="parent-license-unlocked-title">👑 完整版已永久解锁</span>
                <span class="parent-license-sep" aria-hidden="true">·</span>
                <span>授权码 <code class="parent-license-unlocked-code">${escapeHtml(maskLicenseCode(license.code))}</code></span>
                ${
                  unlockedDate
                    ? `<span class="parent-license-sep" aria-hidden="true">·</span><span class="parent-license-unlocked-date">激活于 ${unlockedDate}</span>`
                    : ''
                }
              </div>
              <button
                type="button"
                class="parent-license-switch-btn"
                id="parent-license-clear-btn"
                title="仅用于测试，可随时重新输入激活码恢复完整版"
              >切回试玩版</button>
            </div>
          </section>
        `;
      }

      return `
        <section class="parent-license-hero is-trial" id="parent-license-box" aria-label="完整版授权激活">
          <div class="parent-license-hero-head">
            <h3 class="parent-license-hero-title">👑 完整版授权（激活码）</h3>
            <span class="parent-license-trial-badge" id="parent-license-badge">🎁 免费试玩版（前 2 省免费）</span>
          </div>
          <p class="parent-license-hero-copy">
            四川自贡、云南禄丰 10 字永久免费；输入激活码离线永久解锁全部 7 省 35 字与 14 只中国恐龙
          </p>
          <form class="parent-license-hero-form" id="parent-license-form" novalidate>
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
              aria-label="输入完整版激活码"
            />
            <button type="submit" class="license-activate-btn" id="parent-license-btn">✨ 立即激活</button>
          </form>
          <div class="license-feedback" id="parent-license-feedback" role="status" aria-live="polite"></div>
        </section>
      `;
    };

    const buildStackedBarHtml = () => {
      const segments = MASTERY_DISPLAY_ORDER.map((lvl) => {
        const count = summary[lvl];
        if (count <= 0 || totalChars <= 0) return '';
        const pct = (count / totalChars) * 100;
        const meta = MASTERY_META[lvl];
        return `<div class="mastery-bar-seg seg-${lvl}" style="width:${pct.toFixed(2)}%" title="${escapeHtml(`${meta.label}：${count} 字（${Math.round(pct)}%）`)}"></div>`;
      }).join('');
      return `
        <div class="mastery-stacked-wrap">
          <div class="mastery-stacked-bar" role="img" aria-label="6 级掌握分布进度条：已接触 ${touchedCount} / ${totalChars} 字">
            ${segments}
          </div>
        </div>
      `;
    };

    const buildSixMetricCardsHtml = () =>
      MASTERY_DISPLAY_ORDER.map((lvl) => {
        const meta = MASTERY_META[lvl];
        const count = summary[lvl];
        return `
          <div class="mastery-metric-card lvl-${lvl}" title="${escapeHtml(meta.desc)}">
            <div class="mastery-metric-num">${count}</div>
            <div class="mastery-metric-label">${meta.label}</div>
          </div>
        `;
      }).join('');

    const buildCharsListHtml = (filter: CharFilterId) => {
      const matchesFilter = (ch: string): boolean => {
        const p = storage.getCharProgress(ch);
        if (filter === 'review') return reviewCharSet.has(ch);
        if (filter === 'independent') return isIndependentPlus(p.mastery);
        if (filter === 'unseen') return p.mastery === 'unseen';
        return true;
      };

      const sections = REGIONS.map((region) => {
        const filteredChars = region.chars.filter(matchesFilter);
        if (filteredChars.length === 0) return '';
        const regionTouched = region.chars.filter((c) => storage.getCharProgress(c).mastery !== 'unseen').length;
        const badgeText =
          filter === 'all' ? `已接触 ${regionTouched}/${region.chars.length}` : `命中 ${filteredChars.length}/${region.chars.length}`;

        return `
          <section class="parent-province-card" style="--region-accent:${region.accentColor}">
            <header class="parent-province-head">
              <h3 class="parent-province-title">
                <span class="province-accent-dot" aria-hidden="true"></span>
                <span>${escapeHtml(region.name)}</span>
                <span class="province-subtitle">（${escapeHtml(region.subtitle)}）</span>
              </h3>
              <span class="province-count-badge">${badgeText}</span>
            </header>
            <div class="char-grid-head" aria-hidden="true">
              <span>汉字</span>
              <span>掌握状态</span>
              <span>独立读/提示</span>
              <span>场景迁移</span>
              <span>下次复习</span>
              <span>可选描红</span>
            </div>
            <div class="char-grid-body">
              ${filteredChars
                .map((ch) => {
                  const p = storage.getCharProgress(ch);
                  const m = MASTERY_META[p.mastery];
                  const obsEscaped = escapeHtml(p.lastObservation || m.desc);
                  const readCell =
                    p.independentReadCount > 0
                      ? `<span class="dot-yes">${p.independentReadCount}次独立</span>`
                      : p.usedHintCount > 0
                      ? `<span class="dot-hint">${p.usedHintCount}次提示</span>`
                      : '<span class="dot-no">—</span>';
                  const transferCell =
                    p.transferPassCount > 0
                      ? `<span class="dot-gold">★ ${p.transferPassCount}次</span>`
                      : p.transferFailCount > 0
                      ? '<span class="dot-hint">待巩固</span>'
                      : '<span class="dot-no">—</span>';
                  const dueCell =
                    p.mastery === 'unseen'
                      ? '<span class="dot-no">—</span>'
                      : `<span class="review-due-tag">${formatReviewDue(p.nextReviewAt)}</span>`;
                  const writeCell = p.writingPracticed
                    ? '<span class="dot-yes">已练</span>'
                    : '<span class="dot-no">未练</span>';

                  return `
                    <div class="char-grid-row" title="${obsEscaped}">
                      <div class="char-row-main">
                        <div class="char-cell-glyph">
                          <span class="kaiti-font char-glyph-main">${ch}</span>
                          <span class="char-glyph-pinyin">${CHARACTERS[ch].pinyin}</span>
                        </div>
                        <div class="char-cell-stat char-cell-mastery">
                          <span class="mastery-pill" style="color:${m.color};background:${m.bg}" title="${obsEscaped}">${m.shortLabel}</span>
                        </div>
                        <div class="char-cell-stat char-cell-read">
                          <span class="char-mobile-label">认读</span>${readCell}
                        </div>
                        <div class="char-cell-stat char-cell-transfer">
                          <span class="char-mobile-label">迁移</span>${transferCell}
                        </div>
                        <div class="char-cell-stat char-cell-due">
                          <span class="char-mobile-label">复习</span>${dueCell}
                        </div>
                        <div class="char-cell-stat char-cell-write">
                          <span class="char-mobile-label">描红</span>${writeCell}
                        </div>
                      </div>
                      ${
                        p.mastery !== 'unseen' && p.lastObservation
                          ? `<div class="char-row-obs">📝 ${obsEscaped}</div>`
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        `;
      }).filter(Boolean);

      if (sections.length === 0) {
        const emptyHint =
          filter === 'review'
            ? '当前没有急需复习的汉字，继续跟着孩子兴趣自由探索即可。'
            : filter === 'independent'
            ? '目前还没有达到「独立认读」及以上的汉字，多体验「自己读」后会出现在这里。'
            : '太棒了，所有 35 个汉字都已经接触过啦！';
        return `
          <div class="char-empty-filter-box">
            <span>${emptyHint}</span>
            <button type="button" class="char-filter-reset-btn" data-reset-char-filter="all">查看全部 ${totalChars} 字</button>
          </div>
        `;
      }

      return sections.join('');
    };

    const extraReviewCount = Math.max(0, reviewRecs.length - 10);
    const fourDim = storage.getFourDimMetrics();
    const formatDimRate = (item: { rate: number | null; passed: number; total: number }) =>
      item.rate === null
        ? `<div class="fourdim-val is-empty">待观察</div><div class="fourdim-sub">暂无样本</div>`
        : `<div class="fourdim-val">${item.rate}%</div><div class="fourdim-sub">${item.passed}/${item.total} 次通过</div>`;

    overlay.innerHTML = `
      <div class="parent-dialog parent-dashboard-mode pop-in" role="dialog" aria-modal="true" aria-label="家长中心科学识字报告">
        <header class="parent-dashboard-header">
          <div class="parent-header-title-wrap">
            <span class="parent-header-icon" aria-hidden="true">📊</span>
            <h2>家长中心 · 科学识字报告</h2>
          </div>
          <button class="round-nav-btn small" id="parent-close-btn" aria-label="关闭家长中心">✕</button>
        </header>

        <div class="parent-dialog-body" id="parent-dialog-body">
          ${buildLicenseHeroHtml()}

          <nav class="parent-tabs-sticky" aria-label="家长中心模块切换">
            <div class="parent-tab-bar" role="tablist">
              <button
                type="button"
                role="tab"
                id="parent-tab-report"
                class="parent-tab-btn${activeTab === 'report' ? ' is-active' : ''}"
                data-parent-tab="report"
                aria-selected="${activeTab === 'report' ? 'true' : 'false'}"
                aria-controls="parent-panel-report"
              >📊 识字报告</button>
              <button
                type="button"
                role="tab"
                id="parent-tab-chars"
                class="parent-tab-btn${activeTab === 'chars' ? ' is-active' : ''}"
                data-parent-tab="chars"
                aria-selected="${activeTab === 'chars' ? 'true' : 'false'}"
                aria-controls="parent-panel-chars"
              >🔤 ${totalChars} 字明细</button>
              <button
                type="button"
                role="tab"
                id="parent-tab-device"
                class="parent-tab-btn${activeTab === 'device' ? ' is-active' : ''}"
                data-parent-tab="device"
                aria-selected="${activeTab === 'device' ? 'true' : 'false'}"
                aria-controls="parent-panel-device"
              >⚙️ 护眼与设备</button>
            </div>
          </nav>

          <!-- TAB 1: 识字报告 -->
          <div
            class="parent-tab-panel${activeTab === 'report' ? '' : ' hidden'}"
            id="parent-panel-report"
            role="tabpanel"
            aria-labelledby="parent-tab-report"
          >
            <section class="parent-card">
              <div class="parent-card-head">
                <h3 class="parent-card-title">🎯 6 级科学识字总览</h3>
                <span class="parent-card-pill">已接触 ${touchedCount} / ${totalChars} 字</span>
              </div>
              ${buildStackedBarHtml()}
              <div class="mastery-six-cards">
                ${buildSixMetricCardsHtml()}
              </div>
            </section>

            <section class="parent-card">
              <div class="parent-card-head">
                <h3 class="parent-card-title">🧠 四维科学识字核心指标</h3>
                <span class="parent-card-pill">真实过程观察</span>
              </div>
              <div class="fourdim-grid">
                <div class="fourdim-card">
                  <div class="fourdim-label">独立认读率</div>
                  ${formatDimRate(fourDim.independentRead)}
                </div>
                <div class="fourdim-card">
                  <div class="fourdim-label">语境理解率</div>
                  ${formatDimRate(fourDim.comprehension)}
                </div>
                <div class="fourdim-card">
                  <div class="fourdim-label">跨场景迁移率</div>
                  ${formatDimRate(fourDim.transfer)}
                </div>
                <div class="fourdim-card">
                  <div class="fourdim-label">延迟保持率</div>
                  ${formatDimRate(fourDim.retention)}
                </div>
              </div>
              ${
                fourDim.fragileChars.length > 0
                  ? `<div class="fragile-alert-box">🌱 <strong>容易遗忘回流提示：</strong>「${fourDim.fragileChars.join('、')}」近期多次未独立认出，系统已在对应省份探索场景里自动亮起“再陪小恐龙探一次险”引导回流复习。</div>`
                  : ''
              }
              <div class="adventure-collection-strip">
                <div class="adventure-collection-pill">🦕 中国恐龙图鉴 ${state.collectedDinos.length}/${DINO_CARDS.length}</div>
                <div class="adventure-collection-pill">📚 恐龙绘本故事 ${state.completedStories.length}/${STORY_BOOKS.length}</div>
              </div>
            </section>

            <div class="parent-honesty-card">
              <div class="parent-honesty-text">
                🧭 <strong>学习观察说明：</strong>${honestyNote}
              </div>
            </div>

            <section class="parent-review-card">
              <div class="parent-review-header">
                <h3 class="parent-card-title">🐾 今日建议复习汉字（${reviewRecs.length}）</h3>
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
                      <small>${escapeHtml(rec.reasonLabel)}</small>
                    </span>
                  `
                    )
                    .join('')}
                  ${
                    extraReviewCount > 0
                      ? `<span class="review-rec-chip"><small>还有 +${extraReviewCount} 字</small></span>`
                      : ''
                  }
                </div>
              `
                  : `<p class="parent-review-empty">目前没有急需复习的汉字，继续跟着孩子兴趣自由探索中国恐龙地图即可。</p>`
              }
            </section>

            <section class="parent-card">
              <div class="parent-card-head">
                <h3 class="parent-card-title">📈 最近学习观察记录</h3>
                ${
                  recentEvents.length > 0
                    ? `<span class="parent-card-pill">最近 ${recentEvents.length} 条</span>`
                    : ''
                }
              </div>
              ${
                recentEvents.length > 0
                  ? `
                <ul class="parent-timeline-list">
                  ${recentEvents
                    .map((ev) => {
                      const m = MASTERY_META[ev.resultMastery];
                      return `
                        <li class="parent-timeline-item">
                          <span class="kaiti-font timeline-char-badge">${ev.char}</span>
                          <div class="timeline-main">
                            <span class="mastery-pill" style="color:${m.color};background:${m.bg}">${m.shortLabel}</span>
                            <span class="timeline-note">${escapeHtml(ev.note)}</span>
                          </div>
                          <span class="timeline-date">${formatShortDate(ev.at)}</span>
                        </li>
                      `;
                    })
                    .join('')}
                </ul>
              `
                  : `<p class="parent-empty-note">还没有学习观察记录，陪孩子在中国恐龙地图上认识第一个汉字后，这里会如实记录每次进步 ✨</p>`
              }
            </section>
          </div>

          <!-- TAB 2: 35 字明细 -->
          <div
            class="parent-tab-panel${activeTab === 'chars' ? '' : ' hidden'}"
            id="parent-panel-chars"
            role="tabpanel"
            aria-labelledby="parent-tab-chars"
          >
            <div class="char-filter-bar" role="group" aria-label="汉字掌握筛选">
              <button
                type="button"
                class="char-filter-chip${activeCharFilter === 'all' ? ' is-active' : ''}"
                data-char-filter="all"
                aria-pressed="${activeCharFilter === 'all' ? 'true' : 'false'}"
              >全部 <span class="char-filter-count">${totalChars}</span></button>
              <button
                type="button"
                class="char-filter-chip${activeCharFilter === 'review' ? ' is-active' : ''}"
                data-char-filter="review"
                aria-pressed="${activeCharFilter === 'review' ? 'true' : 'false'}"
              >建议复习 <span class="char-filter-count">${reviewCharSet.size}</span></button>
              <button
                type="button"
                class="char-filter-chip${activeCharFilter === 'independent' ? ' is-active' : ''}"
                data-char-filter="independent"
                aria-pressed="${activeCharFilter === 'independent' ? 'true' : 'false'}"
              >已独立认读 <span class="char-filter-count">${independentPlusCount}</span></button>
              <button
                type="button"
                class="char-filter-chip${activeCharFilter === 'unseen' ? ' is-active' : ''}"
                data-char-filter="unseen"
                aria-pressed="${activeCharFilter === 'unseen' ? 'true' : 'false'}"
              >未接触 <span class="char-filter-count">${summary.unseen}</span></button>
            </div>

            <div class="parent-region-list" id="parent-chars-container">
              ${buildCharsListHtml(activeCharFilter)}
            </div>
          </div>

          <!-- TAB 3: 护眼与设备 -->
          <div
            class="parent-tab-panel${activeTab === 'device' ? '' : ' hidden'}"
            id="parent-panel-device"
            role="tabpanel"
            aria-labelledby="parent-tab-device"
          >
            <section class="parent-eyecare-box">
              <div class="parent-eyecare-header">
                <h3 class="parent-eyecare-title">🌿 护眼小憩提醒</h3>
                <span class="eyecare-elapsed-pill" id="eyecare-elapsed-text">${formatElapsedPlaytime(eyeCare.getElapsedSeconds())}</span>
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
            </section>

            <section class="parent-pwa-box" id="parent-pwa-box">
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
                <span class="pwa-guide-step">1. 点 Safari 顶部<strong>「分享」</strong></span>
                <span class="pwa-guide-arrow">→</span>
                <span class="pwa-guide-step">2. 选<strong>「添加到主屏幕」</strong></span>
                <p>即可全屏像原生 App 一样秒开，离线也能流畅玩</p>
              </div>
              <div class="parent-pwa-cache-row">
                <div class="pwa-cache-meta">
                  <span id="pwa-cache-status-text">已离线缓存 0 / 276 条语音</span>
                  <div class="pwa-cache-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="276" aria-valuenow="0" id="pwa-cache-progress-track">
                    <div class="pwa-cache-progress-fill" id="pwa-cache-progress-fill"></div>
                  </div>
                </div>
                <button type="button" class="pwa-cache-btn" id="pwa-cache-btn">📥 一键缓存全部语音</button>
              </div>
            </section>

            <section class="parent-prefs-card">
              <h3 class="parent-card-title">🔊 声音与探索偏好</h3>
              <div class="parent-prefs-grid">
                <label class="pref-toggle-card" for="opt-voice">
                  <span class="pref-toggle-copy">
                    <span class="pref-toggle-name">中文语音领读</span>
                    <span class="pref-toggle-sub">朗读汉字、故事与温柔引导</span>
                  </span>
                  <span class="pref-switch">
                    <input type="checkbox" id="opt-voice" ${state.settings.voiceEnabled ? 'checked' : ''} />
                    <span class="pref-switch-track"></span>
                  </span>
                </label>

                <label class="pref-toggle-card" for="opt-sfx">
                  <span class="pref-toggle-copy">
                    <span class="pref-toggle-name">互动音效</span>
                    <span class="pref-toggle-sub">翻页、点击与恐龙宝箱音效</span>
                  </span>
                  <span class="pref-switch">
                    <input type="checkbox" id="opt-sfx" ${state.settings.sfxEnabled ? 'checked' : ''} />
                    <span class="pref-switch-track"></span>
                  </span>
                </label>

                <label class="pref-toggle-card" for="opt-bgm">
                  <span class="pref-toggle-copy">
                    <span class="pref-toggle-name">轻柔八音盒背景音</span>
                    <span class="pref-toggle-sub">柔和舒缓的探索陪伴旋律</span>
                  </span>
                  <span class="pref-switch">
                    <input type="checkbox" id="opt-bgm" ${state.settings.bgmEnabled ? 'checked' : ''} />
                    <span class="pref-switch-track"></span>
                  </span>
                </label>

                <label class="pref-toggle-card" for="opt-unlock-all">
                  <span class="pref-toggle-copy">
                    <span class="pref-toggle-name">自由探索模式</span>
                    <span class="pref-toggle-sub">${isLicensed ? '解锁全部 7 个中国恐龙区域' : '免费区自由跳转（四川/云南）'}</span>
                  </span>
                  <span class="pref-switch">
                    <input type="checkbox" id="opt-unlock-all" ${state.settings.unlockAllRegions ? 'checked' : ''} />
                    <span class="pref-switch-track"></span>
                  </span>
                </label>
              </div>
            </section>

            <div class="parent-danger-card">
              <p class="parent-danger-note">
                ⚠️ 清空后会重置全部 35 字学习观察记录与已收集恐龙图鉴（已激活的完整版授权会永久保留）
              </p>
              <button type="button" class="danger-reset-btn" id="parent-reset-btn">清空所有学习进度</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // ==================== TAB SWITCHING ====================
    const dialogBody = overlay.querySelector('#parent-dialog-body') as HTMLElement | null;
    const tabButtons = overlay.querySelectorAll<HTMLButtonElement>('[data-parent-tab]');
    const tabPanels: Record<ParentTabId, HTMLElement | null> = {
      report: overlay.querySelector('#parent-panel-report'),
      chars: overlay.querySelector('#parent-panel-chars'),
      device: overlay.querySelector('#parent-panel-device'),
    };

    const switchTab = (nextTab: ParentTabId) => {
      if (activeTab === nextTab) return;
      activeTab = nextTab;
      audio.sfxPop(1.02);
      tabButtons.forEach((btn) => {
        const isSelected = btn.dataset.parentTab === nextTab;
        btn.classList.toggle('is-active', isSelected);
        btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      });
      (Object.keys(tabPanels) as ParentTabId[]).forEach((key) => {
        tabPanels[key]?.classList.toggle('hidden', key !== nextTab);
      });
      if (dialogBody) {
        dialogBody.scrollTop = 0;
      }
    };

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.parentTab as ParentTabId | undefined;
        if (target) switchTab(target);
      });
    });

    // ==================== TAB 2: INTERACTIVE CHAR FILTERS ====================
    const filterButtons = overlay.querySelectorAll<HTMLButtonElement>('[data-char-filter]');
    const charsContainer = overlay.querySelector('#parent-chars-container') as HTMLElement | null;

    const applyCharFilter = (nextFilter: CharFilterId) => {
      activeCharFilter = nextFilter;
      filterButtons.forEach((btn) => {
        const isActive = btn.dataset.charFilter === nextFilter;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      if (charsContainer) {
        charsContainer.innerHTML = buildCharsListHtml(nextFilter);
      }
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = btn.dataset.charFilter as CharFilterId | undefined;
        if (!nextFilter || nextFilter === activeCharFilter) return;
        audio.sfxPop(1.0);
        applyCharFilter(nextFilter);
      });
    });

    charsContainer?.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-reset-char-filter]');
      if (!target) return;
      audio.sfxPop(1.0);
      applyCharFilter('all');
    });

    // ==================== TAB 1: START REVIEW ====================
    overlay.querySelector('#parent-start-review-btn')?.addEventListener('click', () => {
      const charsToReview = reviewRecs.slice(0, 5).map((r) => r.char);
      if (charsToReview.length === 0) return;
      audio.sfxPageFlip();
      closeModal(false);
      onStartReview?.(charsToReview);
    });

    // ==================== TAB 3: EYE-CARE LIVE TIMER & CONTROLS ====================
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

    // ==================== TAB 3: IPAD PWA & VOICE CACHE ====================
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
          pwaCacheBtn.textContent = '📥 一键缓存全部语音';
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

    // ==================== TOP LICENSE: REDEEM & CLEAR ====================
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

    // ==================== HEADER CLOSE & SETTINGS TOGGLES ====================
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
