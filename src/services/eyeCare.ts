import { storage, type EyeCareInterval } from './storage';

/**
 * Eye-Care Rest Timer Service
 *
 * Tracks active foreground playtime in seconds and notifies listeners when it is
 * time for a gentle eye-rest break.
 * - Pauses automatically when the tab is hidden, when explicitly paused
 *   (e.g., EyeCareModal or ParentModal open), or when eyeCareMinutes === 0.
 * - Supports deferring reminders during sensitive interactions (mid-tracing,
 *   mid-quiz): time continues counting and fires immediately once deferred
 *   returns to false.
 */
export class EyeCareService {
  private elapsedSeconds = 0;
  private paused = false;
  private deferred = false;
  private pendingRest = false;
  private restFired = false;
  private started = false;
  private timerId: number | null = null;
  private lastLimitMinutes: EyeCareInterval;
  private unsubscribeStorage: (() => void) | null = null;
  private restDueListeners = new Set<() => void>();
  private subscribers = new Set<() => void>();

  constructor() {
    this.lastLimitMinutes = this.getLimitMinutes();
  }

  private handleVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      this.checkAndFireIfDue();
    }
  };

  private handleSettingsChange(): void {
    const currentLimit = this.getLimitMinutes();
    if (currentLimit === this.lastLimitMinutes) return;
    this.lastLimitMinutes = currentLimit;

    if (currentLimit === 0) {
      this.pendingRest = false;
      this.restFired = false;
      this.notifySubscribers();
      return;
    }

    const fired = this.checkAndFireIfDue();
    if (!fired) {
      this.notifySubscribers();
    }
  }

  private tick(): void {
    const limitMinutes = this.getLimitMinutes();
    if (limitMinutes === 0) return;
    if (this.paused) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }

    this.elapsedSeconds += 1;

    const fired = this.checkAndFireIfDue();
    if (!fired) {
      this.notifySubscribers();
    }
  }

  private checkAndFireIfDue(): boolean {
    const limitMinutes = this.getLimitMinutes();
    if (limitMinutes === 0) {
      this.pendingRest = false;
      this.restFired = false;
      return false;
    }

    const limitSeconds = limitMinutes * 60;
    if (this.elapsedSeconds < limitSeconds) {
      this.pendingRest = false;
      this.restFired = false;
      return false;
    }

    if (this.restFired) {
      return false;
    }

    const isHidden =
      typeof document !== 'undefined' && document.visibilityState === 'hidden';
    if (this.deferred || this.paused || isHidden) {
      this.pendingRest = true;
      return false;
    }

    this.pendingRest = false;
    this.restFired = true;
    this.notifySubscribers();
    this.fireRestDue();
    return true;
  }

  private fireRestDue(): void {
    for (const cb of Array.from(this.restDueListeners)) {
      cb();
    }
  }

  private notifySubscribers(): void {
    for (const cb of Array.from(this.subscribers)) {
      cb();
    }
  }

  /** Start the 1-second active playtime timer and bind visibility/storage listeners. */
  start(): void {
    if (this.started) return;
    this.started = true;
    this.lastLimitMinutes = this.getLimitMinutes();

    this.unsubscribeStorage = storage.subscribe(() => {
      this.handleSettingsChange();
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }

    if (typeof window !== 'undefined') {
      this.timerId = window.setInterval(() => {
        this.tick();
      }, 1000);
    }
  }

  /** Pause or resume counting (e.g., while EyeCareModal or ParentModal is open). */
  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (!paused) {
      this.checkAndFireIfDue();
    }
  }

  /**
   * Defer firing the rest reminder while the child is mid-activity (e.g., tracing or quiz).
   * Playtime still counts; if the limit is reached while deferred, pendingRest becomes true
   * and fires immediately once setDeferred(false) is called.
   */
  setDeferred(deferred: boolean): void {
    if (this.deferred === deferred) return;
    this.deferred = deferred;
    if (!deferred) {
      this.checkAndFireIfDue();
    }
  }

  /** Active foreground playtime in seconds since the last reset. */
  getElapsedSeconds(): number {
    return this.elapsedSeconds;
  }

  /** Current configured eye-care interval in minutes (0 = disabled). */
  getLimitMinutes(): EyeCareInterval {
    return storage.getState().settings.eyeCareMinutes;
  }

  /** Whether a rest break is due and waiting for deferral/pause to clear. */
  isPendingRest(): boolean {
    return this.pendingRest;
  }

  /** Reset elapsed playtime to 0 and clear any pending/fired rest state. */
  reset(): void {
    this.elapsedSeconds = 0;
    this.pendingRest = false;
    this.restFired = false;
    this.notifySubscribers();
  }

  /** Immediately invoke all rest-due listeners (used for parent preview). */
  triggerNow(): void {
    this.fireRestDue();
  }

  /** Subscribe to rest-due notifications. Returns an unsubscribe function. */
  onRestDue(cb: () => void): () => void {
    this.restDueListeners.add(cb);
    return () => {
      this.restDueListeners.delete(cb);
    };
  }

  /** Subscribe to timer updates (every tick, reset, or interval setting change). */
  subscribe(cb: () => void): () => void {
    this.subscribers.add(cb);
    return () => {
      this.subscribers.delete(cb);
    };
  }
}

export const eyeCare = new EyeCareService();
