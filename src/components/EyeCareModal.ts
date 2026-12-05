import '../styles/eyeCare.css';
import { audio } from '../services/audio';

export interface EyeCareModalOptions {
  restSeconds?: number; // default 20
  onResume: () => void;
}

interface ActiveEyeCareSession {
  overlay: HTMLElement;
  close: () => void;
}

let activeSession: ActiveEyeCareSession | null = null;

interface MathChallenge {
  a: number;
  b: number;
  answer: number;
  choices: number[];
}

function createMathChallenge(): MathChallenge {
  const a = 3 + Math.floor(Math.random() * 5); // 3..7
  const b = 2 + Math.floor(Math.random() * 5); // 2..6
  const answer = a + b;
  const choices = [answer, answer + 2, answer - 1].sort(() => Math.random() - 0.5);
  return { a, b, answer, choices };
}

/**
 * Fullscreen soothing Eye-Care Rest Storybook Modal for 3–6 year old learners.
 * - Soft sage-green & mint pastel diorama backdrop with gentle floating clouds/stars
 * - Interactive breathing triceratops buddy + circular SVG countdown progress ring
 * - Subtle top-right parent skip button guarded by a tiny inline arithmetic check
 */
export function showEyeCareModal(
  host: HTMLElement,
  options: EyeCareModalOptions
): { close: () => void } {
  if (activeSession) {
    if (activeSession.overlay.isConnected) {
      return { close: activeSession.close };
    }
    activeSession.close();
  }

  const totalSeconds = Math.max(0, Math.floor(options.restSeconds ?? 20));
  let remaining = totalSeconds;
  let closed = false;
  let countdownTimer: number | null = null;
  const pendingTimeouts = new Set<number>();

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      pendingTimeouts.delete(id);
      if (!closed) fn();
    }, ms);
    pendingTimeouts.add(id);
    return id;
  };

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const overlay = document.createElement('div');
  overlay.className = 'eyecare-backdrop';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'eyecare-title');

  overlay.innerHTML = `
    <div class="eyecare-sky-decor" aria-hidden="true">
      <div class="eyecare-cloud eyecare-cloud-1"></div>
      <div class="eyecare-cloud eyecare-cloud-2"></div>
      <div class="eyecare-cloud eyecare-cloud-3"></div>
      <span class="eyecare-star eyecare-star-1">✦</span>
      <span class="eyecare-star eyecare-star-2">✧</span>
      <span class="eyecare-star eyecare-star-3">✦</span>
      <span class="eyecare-star eyecare-star-4">✧</span>
    </div>

    <div class="eyecare-skip-wrap">
      <button type="button" class="eyecare-skip-btn" id="eyecare-skip-btn" aria-expanded="false">
        家长跳过
      </button>
      <div class="eyecare-skip-gate hidden" id="eyecare-skip-gate" aria-label="家长跳过验证"></div>
    </div>

    <div class="eyecare-card">
      <header class="eyecare-header">
        <h2 class="eyecare-title" id="eyecare-title">小恐龙护眼小憩</h2>
        <button type="button" class="eyecare-speaker-btn" id="eyecare-speaker-btn" aria-label="重听护眼提示">
          🔊
        </button>
      </header>

      <div class="eyecare-hint">🌿 看看远处 · 眨眨眼睛</div>

      <div class="eyecare-visual-row">
        <button
          type="button"
          class="eyecare-dino-wrap"
          id="eyecare-dino-btn"
          aria-label="点一点休息的小恐龙一起伸懒腰"
        >
          <span class="eyecare-dino-glow" aria-hidden="true"></span>
          <img
            src="./assets/dinos/dino-mamenchisaurus.webp"
            alt="休息中的马门溪龙"
            class="eyecare-dino-img"
            draggable="false"
          />
          <span class="eyecare-zzz-group" aria-hidden="true">
            <span class="eyecare-zzz eyecare-zzz-1">z</span>
            <span class="eyecare-zzz eyecare-zzz-2">Z</span>
            <span class="eyecare-zzz eyecare-zzz-3">✨</span>
          </span>
        </button>

        <div class="eyecare-ring-wrap" id="eyecare-ring-wrap" aria-live="polite">
          <svg class="eyecare-ring-svg" viewBox="0 0 140 140" aria-hidden="true">
            <circle class="eyecare-ring-track" cx="70" cy="70" r="${radius}"></circle>
            <circle
              class="eyecare-ring-progress"
              id="eyecare-ring-progress"
              cx="70"
              cy="70"
              r="${radius}"
              stroke-dasharray="${circumference.toFixed(2)}"
              stroke-dashoffset="${circumference.toFixed(2)}"
            ></circle>
          </svg>
          <div class="eyecare-ring-center">
            <span class="eyecare-ring-num" id="eyecare-ring-num">${remaining}</span>
            <span class="eyecare-ring-unit" id="eyecare-ring-unit">秒</span>
          </div>
        </div>
      </div>

      <button type="button" class="eyecare-resume-btn" id="eyecare-resume-btn" disabled>
        再休息 ${remaining} 秒…
      </button>
    </div>
  `;

  const speakerBtn = overlay.querySelector('#eyecare-speaker-btn') as HTMLButtonElement;
  const dinoBtn = overlay.querySelector('#eyecare-dino-btn') as HTMLButtonElement;
  const ringWrap = overlay.querySelector('#eyecare-ring-wrap') as HTMLElement;
  const ringProgress = overlay.querySelector('#eyecare-ring-progress') as unknown as SVGCircleElement;
  const ringNum = overlay.querySelector('#eyecare-ring-num') as HTMLElement;
  const ringUnit = overlay.querySelector('#eyecare-ring-unit') as HTMLElement;
  const resumeBtn = overlay.querySelector('#eyecare-resume-btn') as HTMLButtonElement;
  const skipBtn = overlay.querySelector('#eyecare-skip-btn') as HTMLButtonElement;
  const skipGate = overlay.querySelector('#eyecare-skip-gate') as HTMLElement;

  const cleanup = (stopVoice: boolean) => {
    if (closed) return;
    closed = true;

    if (countdownTimer !== null) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }
    pendingTimeouts.forEach((id) => window.clearTimeout(id));
    pendingTimeouts.clear();

    if (stopVoice) {
      audio.stopVoice();
    }

    overlay.remove();
    if (activeSession?.overlay === overlay) {
      activeSession = null;
    }
  };

  const close = () => cleanup(true);

  const playRestVoice = () => {
    speakerBtn.classList.add('is-speaking');
    audio.playVoice('eye_care_rest').finally(() => {
      if (!closed) {
        speakerBtn.classList.remove('is-speaking');
      }
    });
  };

  const updateCountdownUI = (playCompleteChime: boolean) => {
    const completedRatio =
      totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - remaining) / totalSeconds)) : 1;
    const dashOffset = circumference * (1 - completedRatio);
    ringProgress.style.strokeDashoffset = dashOffset.toFixed(2);

    if (remaining > 0) {
      ringNum.textContent = String(remaining);
      ringUnit.textContent = '秒';
      resumeBtn.disabled = true;
      resumeBtn.classList.remove('is-ready');
      resumeBtn.textContent = `再休息 ${remaining} 秒…`;
    } else {
      ringWrap.classList.add('is-complete');
      ringNum.textContent = '✨';
      ringUnit.textContent = '好啦';
      resumeBtn.disabled = false;
      resumeBtn.classList.add('is-ready');
      resumeBtn.textContent = '✨ 休息好啦，继续探险';
      if (playCompleteChime) {
        audio.sfxCorrect();
      }
    }
  };

  const renderSkipGate = () => {
    const challenge = createMathChallenge();
    skipGate.innerHTML = `
      <div class="eyecare-skip-gate-head">
        <span>家长确认跳过</span>
        <button type="button" class="eyecare-skip-cancel" id="eyecare-skip-cancel" aria-label="取消跳过">✕</button>
      </div>
      <div class="eyecare-skip-q">${challenge.a} + ${challenge.b} = ?</div>
      <div class="eyecare-skip-opts">
        ${challenge.choices
          .map((n) => `<button type="button" class="eyecare-skip-opt" data-val="${n}">${n}</button>`)
          .join('')}
      </div>
    `;

    skipGate.querySelector('#eyecare-skip-cancel')?.addEventListener('click', () => {
      skipGate.classList.add('hidden');
      skipBtn.setAttribute('aria-expanded', 'false');
    });

    skipGate.querySelectorAll<HTMLButtonElement>('.eyecare-skip-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Number(btn.dataset.val) === challenge.answer) {
          audio.sfxPop(1.1);
          cleanup(true);
          options.onResume();
        } else {
          audio.sfxGentleNudge();
          btn.classList.remove('eyecare-wobble');
          void btn.offsetWidth;
          btn.classList.add('eyecare-wobble');
        }
      });
    });
  };

  // Wire interactions
  speakerBtn.addEventListener('click', () => {
    audio.sfxPop(1.0);
    playRestVoice();
  });

  dinoBtn.addEventListener('click', () => {
    audio.sfxPop(0.9);
    audio.playVoice('eye_care_stretch');

    dinoBtn.classList.remove('is-stretching');
    void dinoBtn.offsetWidth;
    dinoBtn.classList.add('is-stretching');
    scheduleTimeout(() => dinoBtn.classList.remove('is-stretching'), 760);

    const sparkle = document.createElement('span');
    sparkle.className = 'eyecare-tap-sparkle';
    sparkle.textContent = '✨ 眨眨眼 · 伸懒腰';
    dinoBtn.appendChild(sparkle);
    scheduleTimeout(() => sparkle.remove(), 1180);
  });

  resumeBtn.addEventListener('click', () => {
    if (remaining > 0 || closed) return;
    cleanup(false);
    audio.playVoice('eye_care_resume');
    options.onResume();
  });

  skipBtn.addEventListener('click', () => {
    const isHidden = skipGate.classList.contains('hidden');
    if (isHidden) {
      audio.sfxPop(0.95);
      renderSkipGate();
      skipGate.classList.remove('hidden');
      skipBtn.setAttribute('aria-expanded', 'true');
    } else {
      skipGate.classList.add('hidden');
      skipBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Mount & start
  activeSession = { overlay, close };
  host.appendChild(overlay);
  updateCountdownUI(false);
  playRestVoice();

  if (remaining > 0) {
    countdownTimer = window.setInterval(() => {
      if (closed) return;
      remaining = Math.max(0, remaining - 1);
      const justFinished = remaining === 0;
      if (justFinished && countdownTimer !== null) {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
      }
      updateCountdownUI(justFinished);
    }, 1000);
  }

  return { close };
}
