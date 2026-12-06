import { storage } from './storage';

/**
 * Warm, non-mechanical audio service:
 * - Plays pre-generated Edge Neural TTS MP3 files from public/audio/voice/
 * - Synthesizes gentle wooden marimba / windchime / page-flip / treasure fanfare SFX via Web Audio API
 * - Optional soft music-box ambient background loop
 */
class AudioService {
  private ctx: AudioContext | null = null;
  private currentVoice: HTMLAudioElement | null = null;
  private voiceCache = new Map<string, HTMLAudioElement>();
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
    if (storage.getState().settings.bgmEnabled) {
      this.startBgm();
    }
  }

  stopVoice() {
    if (this.currentVoice) {
      this.currentVoice.pause();
      this.currentVoice.currentTime = 0;
      this.currentVoice = null;
    }
  }

  /**
   * Play a pre-generated voiceover clip by ID (e.g. 'char_mu_look', 'stroke_横', 'map_welcome').
   * Returns a Promise that resolves when playback finishes (or immediately if muted/unavailable).
   */
  playVoice(voiceId: string): Promise<void> {
    if (!storage.getState().settings.voiceEnabled) {
      return Promise.resolve();
    }
    this.stopVoice();

    const src = `./audio/voice/${encodeURIComponent(voiceId)}.mp3`;
    return new Promise((resolve) => {
      let audio = this.voiceCache.get(voiceId);
      if (!audio) {
        audio = new Audio(src);
        audio.preload = 'auto';
        this.voiceCache.set(voiceId, audio);
      } else {
        audio.currentTime = 0;
      }

      this.currentVoice = audio;

      const finish = () => {
        audio?.removeEventListener('ended', finish);
        audio?.removeEventListener('error', finish);
        if (this.currentVoice === audio) {
          this.currentVoice = null;
        }
        resolve();
      };

      audio.addEventListener('ended', finish, { once: true });
      audio.addEventListener('error', finish, { once: true });

      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(() => {
          finish();
        });
      }
    });
  }

  /** Play a sequence of voice IDs with optional pause (ms) between clips */
  async playVoiceSequence(ids: string[], gapMs = 260) {
    for (let i = 0; i < ids.length; i++) {
      await this.playVoice(ids[i]);
      if (i < ids.length - 1 && gapMs > 0) {
        await new Promise((r) => setTimeout(r, gapMs));
      }
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ) {
    if (!storage.getState().settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Gentle marimba pop when tapping interactive objects */
  sfxPop(pitchBoost = 1) {
    this.playTone(460 * pitchBoost, 0.14, 'sine', 0.11, 0, 620 * pitchBoost);
    this.playTone(920 * pitchBoost, 0.08, 'triangle', 0.04, 0.02);
  }

  /** Soft paper page-turn swoosh */
  sfxPageFlip() {
    this.playTone(320, 0.12, 'triangle', 0.06, 0, 520);
    this.playTone(540, 0.1, 'sine', 0.05, 0.05, 680);
  }

  /** Warm joyful wooden xylophone chord for correct answer */
  sfxCorrect() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.11, idx * 0.075);
      this.playTone(n * 2, 0.16, 'sine', 0.035, idx * 0.075);
    });
  }

  /** Gentle, non-punitive soft wooden double-tap when wrong */
  sfxGentleNudge() {
    this.playTone(330, 0.16, 'sine', 0.09, 0, 290);
    this.playTone(294, 0.2, 'sine', 0.08, 0.14, 262);
  }

  /** Delightful splash / sparkle for interactive discovery completion */
  sfxDiscovery() {
    const notes = [587.33, 739.99, 880, 1174.66, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, 'sine', 0.1, idx * 0.07);
    });
  }

  /** Treasure chest opening fanfare */
  sfxChestOpen() {
    const melody = [
      { f: 523.25, d: 0.18, t: 0.0 },
      { f: 659.25, d: 0.18, t: 0.12 },
      { f: 783.99, d: 0.18, t: 0.24 },
      { f: 1046.5, d: 0.45, t: 0.36 },
      { f: 1318.5, d: 0.55, t: 0.48 },
      { f: 1567.98, d: 0.6, t: 0.62 },
    ];
    melody.forEach((m) => {
      this.playTone(m.f, m.d, 'triangle', 0.12, m.t);
      this.playTone(m.f * 0.5, m.d, 'sine', 0.06, m.t);
    });
  }

  /** Cute dinosaur happy chirp when tapped on the island */
  sfxDinoChirp() {
    this.playTone(420, 0.11, 'sine', 0.1, 0, 690);
    this.playTone(690, 0.12, 'triangle', 0.08, 0.09, 540);
  }

  /** Crisp, playful eggshell crack ("ka-da" / "ka-cha") via short filtered noise + shell tick */
  sfxEggCrack(intensity = 1) {
    if (!storage.getState().settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const triggerSnap = (delay: number, gainPeak: number, pitchBase: number) => {
      const now = ctx.currentTime + delay;
      const sampleCount = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const env = Math.pow(1 - i / sampleCount, 2.6);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(pitchBase, now);
      filter.Q.setValueAtTime(2.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      this.playTone(pitchBase * 0.48, 0.045, 'triangle', gainPeak * 0.42, delay, pitchBase * 0.28);
    };

    if (intensity >= 6) {
      triggerSnap(0.0, 0.14, 1750);
      triggerSnap(0.11, 0.16, 2050);
      triggerSnap(0.24, 0.19, 2350);
    } else {
      const baseFreq = 1650 + Math.min(intensity, 5) * 110;
      triggerSnap(0.0, 0.11 + Math.min(intensity, 5) * 0.01, baseFreq);
      if (intensity >= 3) {
        triggerSnap(0.065, 0.085, baseFreq + 280);
      }
    }
  }

  /** Joyful eggshell pop + celebratory chime chord + cute baby dino chirp on hatch */
  sfxEggHatch() {
    if (!storage.getState().settings.sfxEnabled) return;
    this.sfxEggCrack(6);

    // Warm celebratory ascending chord right as the cap pops open
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      const t = 0.08 + idx * 0.065;
      this.playTone(n, 0.34, 'triangle', 0.12, t);
      this.playTone(n * 2, 0.18, 'sine', 0.038, t + 0.01);
    });

    // Cute baby dino greeting chirp as it hops out
    this.playTone(540, 0.12, 'sine', 0.1, 0.36, 880);
    this.playTone(880, 0.14, 'triangle', 0.085, 0.45, 720);
  }

  /** Soft lullaby wind-chime when entering an eye-care rest break */
  sfxGentleRest() {
    const notes = [523.25, 659.25, 783.99, 659.25];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sine', 0.075, idx * 0.12);
    });
  }

  startBgm() {
    if (this.bgmTimer !== null) return;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
    this.bgmTimer = window.setInterval(() => {
      if (!storage.getState().settings.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const freq = pentatonic[this.bgmStep % pentatonic.length];
      this.bgmStep += 1;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.15);
    }, 950);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audio = new AudioService();
