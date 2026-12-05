/// <reference types="vite/client" />

export interface PwaStatus {
  isStandalone: boolean;
  isIosOrIpad: boolean;
  swRegistered: boolean;
  cachedVoices: number;
  totalVoices: number;
}

export const VOICE_CACHE_NAME = 'dino-voice-cache-v1';

const VOICE_MANIFEST_URL = './audio/voice/manifest.json';
const WARM_CACHE_BATCH_SIZE = 6;

function buildVoiceRelativeUrl(id: string): string {
  return `./audio/voice/${encodeURIComponent(id)}.mp3`;
}

function resolveAbsoluteUrl(relativeUrl: string): string {
  if (typeof window === 'undefined') return relativeUrl;
  try {
    return new URL(relativeUrl, window.location.href).href;
  } catch {
    return relativeUrl;
  }
}

async function fetchVoiceIds(): Promise<string[]> {
  if (typeof fetch === 'undefined') return [];
  try {
    const res = await fetch(VOICE_MANIFEST_URL);
    if (!res.ok) return [];
    const data: unknown = await res.json();
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

/**
 * Returns true when running as an installed Home Screen / standalone PWA
 * (supports standard display-mode media query and iOS Safari navigator.standalone).
 */
export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || iosStandalone;
}

/**
 * Detects iPhone, iPad, iPod, and modern iPadOS Safari (which reports MacIntel
 * / Macintosh userAgent with multi-touch support).
 */
export function isIosOrIpadDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) {
    return true;
  }
  const platform = navigator.platform || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;
  return (platform === 'MacIntel' || /Macintosh/i.test(ua)) && maxTouchPoints > 1;
}

let swRegistrationRef: ServiceWorkerRegistration | null = null;
let reloadScheduled = false;

/**
 * Registers the Workbox service worker (`./sw.js`) in production builds with
 * `updateViaCache: 'none'` (bypassing GitHub Pages' 10-min HTTP cache on sw.js),
 * auto-reloads cleanly on `controllerchange` when a new version activates, and
 * re-checks for updates whenever the iPad PWA returns to the foreground.
 */
export async function initPwa(): Promise<void> {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;

  const { protocol, hostname } = window.location;
  const isSecureContextEligible =
    protocol === 'https:' ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]';
  if (!isSecureContextEligible) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloadScheduled) return;
    reloadScheduled = true;
    window.location.reload();
  });

  try {
    const registration = await navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    });
    swRegistrationRef = registration;
    registration.update().catch(() => {});

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update().catch(() => {});
      }
    });
  } catch {
    // Ignore registration errors silently so gameplay is never interrupted.
  }
}

/**
 * Manually triggers a Service Worker update check (bypasses HTTP cache when registered
 * with `updateViaCache: 'none'`). If a new SW installs, `controllerchange` will reload.
 */
export async function checkForPwaUpdate(): Promise<'updating' | 'latest' | 'unsupported'> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  try {
    const reg =
      swRegistrationRef ??
      (await navigator.serviceWorker.getRegistration('./')) ??
      (await navigator.serviceWorker.getRegistration());
    if (!reg) return 'unsupported';

    await reg.update();
    if (reg.installing || reg.waiting) {
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      return 'updating';
    }
    return 'latest';
  } catch {
    return 'unsupported';
  }
}

/**
 * Inspects standalone display state, iOS/iPadOS detection, service worker registration,
 * and how many pre-generated voice MP3s are currently stored in offline Cache Storage.
 */
export async function getPwaStatus(): Promise<PwaStatus> {
  const isStandalone = isStandaloneMode();
  const isIosOrIpad = isIosOrIpadDevice();

  let swRegistered = false;
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg =
        (await navigator.serviceWorker.getRegistration('./')) ??
        (await navigator.serviceWorker.getRegistration());
      swRegistered = Boolean(reg);
    } catch {
      swRegistered = false;
    }
  }

  const voiceIds = await fetchVoiceIds();
  const totalVoices = voiceIds.length;

  let cachedVoices = 0;
  if (typeof caches !== 'undefined') {
    try {
      const hasCache = await caches.has(VOICE_CACHE_NAME);
      if (hasCache) {
        const cache = await caches.open(VOICE_CACHE_NAME);
        const keys = await cache.keys();
        if (totalVoices > 0) {
          const cachedUrlSet = new Set(keys.map((req) => req.url));
          for (const id of voiceIds) {
            const absUrl = resolveAbsoluteUrl(buildVoiceRelativeUrl(id));
            if (cachedUrlSet.has(absUrl)) {
              cachedVoices += 1;
            }
          }
        } else {
          cachedVoices = keys.filter((req) => /audio\/voice\/.*\.mp3$/i.test(req.url)).length;
        }
      }
    } catch {
      cachedVoices = 0;
    }
  }

  return {
    isStandalone,
    isIosOrIpad,
    swRegistered,
    cachedVoices,
    totalVoices,
  };
}

/**
 * Pre-warms offline Cache Storage (`VOICE_CACHE_NAME`) with all voice MP3 clips
 * listed in `./audio/voice/manifest.json`, fetching uncached clips in gentle batches
 * of 6 so iPad Safari never stalls.
 */
export async function warmCacheAllVoices(
  onProgress?: (done: number, total: number) => void
): Promise<{ cached: number; total: number }> {
  const voiceIds = await fetchVoiceIds();
  const total = voiceIds.length;

  if (total === 0 || typeof caches === 'undefined' || typeof fetch === 'undefined') {
    onProgress?.(0, total);
    return { cached: 0, total };
  }

  try {
    const cache = await caches.open(VOICE_CACHE_NAME);
    const existingKeys = await cache.keys();
    const existingUrlSet = new Set(existingKeys.map((req) => req.url));

    const pending: Array<{ relUrl: string; absUrl: string }> = [];
    let cached = 0;
    let done = 0;

    for (const id of voiceIds) {
      const relUrl = buildVoiceRelativeUrl(id);
      const absUrl = resolveAbsoluteUrl(relUrl);
      if (existingUrlSet.has(absUrl)) {
        cached += 1;
        done += 1;
      } else {
        pending.push({ relUrl, absUrl });
      }
    }

    onProgress?.(done, total);

    for (let i = 0; i < pending.length; i += WARM_CACHE_BATCH_SIZE) {
      const batch = pending.slice(i, i + WARM_CACHE_BATCH_SIZE);
      await Promise.all(
        batch.map(async ({ relUrl, absUrl }) => {
          try {
            const response = await fetch(relUrl);
            if (response.ok && response.status === 200) {
              await cache.put(absUrl, response.clone());
              cached += 1;
            }
          } catch {
            // Skip failed clip without aborting the remaining offline warm-up.
          } finally {
            done += 1;
            onProgress?.(done, total);
          }
        })
      );
    }

    return { cached, total };
  } catch {
    return { cached: 0, total };
  }
}
