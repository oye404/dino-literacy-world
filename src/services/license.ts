import { FREE_REGION_IDS, type RegionId } from '../data/gameData';
import { storage } from './storage';

export { FREE_REGION_IDS };

/** Crockford-style Base32 alphabet (32 unambiguous uppercase chars; no 0/O/1/I). */
export const LICENSE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LICENSE_PREFIX = 'DINO';
const SECRET_SALT = 'DINO-LITERACY-WORLD-2026-V1';

const VALID_CHAR_SET = new Set(LICENSE_ALPHABET.split(''));

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8ToBytes(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if ((code & 0xfc00) === 0xd800 && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

/**
 * Pure-TypeScript FIPS 180-4 SHA-256 (works offline on both HTTPS and plain LAN HTTP).
 */
export function sha256Bytes(message: string): Uint8Array {
  const data = utf8ToBytes(message);
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;

  const view = new DataView(padded.buffer);
  const hiBits = Math.floor(bitLen / 0x100000000);
  const loBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hiBits, false);
  view.setUint32(paddedLen - 4, loBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

/**
 * Shared deterministic signature rule (matches scripts/gen_codes.py 100%):
 * digest = sha256(SECRET_SALT + ":" + batch + "-" + payload)
 * sig = 4 chars from LICENSE_ALPHABET using digest[i] % 32 for i in 0..3
 */
export function computeLicenseSignature(batch: string, payload: string): string {
  const digest = sha256Bytes(`${SECRET_SALT}:${batch}-${payload}`);
  let sig = '';
  for (let i = 0; i < 4; i++) {
    sig += LICENSE_ALPHABET[digest[i] & 31];
  }
  return sig;
}

export function isFreeRegion(regionId: RegionId): boolean {
  return FREE_REGION_IDS.includes(regionId);
}

export function isRegionPaywalled(regionId: RegionId): boolean {
  return !isFreeRegion(regionId) && !storage.isLicenseUnlocked();
}

/**
 * Normalize user input: trim, uppercase, strip spaces and dash variants,
 * and re-format 16-char codes as DINO-BBBB-PPPP-SSSS.
 */
export function normalizeLicenseCode(input: string): string {
  const compact = (input ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s\-–—－_]+/g, '');
  if (compact.length === 16) {
    return `${compact.slice(0, 4)}-${compact.slice(4, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}`;
  }
  return compact;
}

/** Mask the payload group for safe display in Parent Dashboard (e.g. DINO-V26A-****-ABCD). */
export function maskLicenseCode(code?: string): string {
  if (!code) return 'DINO-****-****-****';
  const normalized = normalizeLicenseCode(code);
  const parts = normalized.split('-');
  if (parts.length !== 4) return normalized;
  return `${parts[0]}-${parts[1]}-****-${parts[3]}`;
}

export interface LicenseVerifyResult {
  valid: boolean;
  normalized: string;
  batch?: string;
  reason?: string;
}

export function verifyLicenseCode(input: string): LicenseVerifyResult {
  const normalized = normalizeLicenseCode(input);
  if (!normalized) {
    return { valid: false, normalized: '', reason: '请输入完整版激活码' };
  }

  const parts = normalized.split('-');
  if (parts.length !== 4 || parts.some((p) => p.length !== 4)) {
    return {
      valid: false,
      normalized,
      reason: '激活码格式应为 DINO-XXXX-XXXX-XXXX（共 16 位）',
    };
  }

  const [prefix, batch, payload, sig] = parts;
  if (prefix !== LICENSE_PREFIX) {
    return {
      valid: false,
      normalized,
      reason: '激活码需以 DINO 开头，请核对是否输入完整',
    };
  }

  for (const ch of `${batch}${payload}${sig}`) {
    if (!VALID_CHAR_SET.has(ch)) {
      return {
        valid: false,
        normalized,
        reason: '激活码包含无效字符（不含数字 0、1 与字母 O、I）',
      };
    }
  }

  const expected = computeLicenseSignature(batch, payload);
  if (sig !== expected) {
    return {
      valid: false,
      normalized,
      reason: '激活码无效，请核对是否有字符输入错误',
    };
  }

  return {
    valid: true,
    normalized,
    batch,
  };
}

export function redeemLicenseCode(input: string): {
  ok: boolean;
  normalized?: string;
  reason?: string;
} {
  const result = verifyLicenseCode(input);
  if (!result.valid) {
    return { ok: false, reason: result.reason };
  }
  storage.setLicenseUnlocked(result.normalized);
  return { ok: true, normalized: result.normalized };
}
