/**
 * Sculpted 3D-feel hand-drawn gradient SVG prop artwork library
 * for all 35 characters' adventure discovery scenes (Scheme A Full-Bleed 3D Theater).
 * Every invocation generates unique gradient IDs to avoid SVG <defs> collisions.
 */

let svgUid = 0;

function nextUid(): number {
  svgUid += 1;
  return svgUid;
}

/** Normalize emoji by stripping variation selector-16 (U+FE0F) for reliable matching */
function normalizeEmoji(emoji: string): string {
  return emoji.replace(/\uFE0F/g, '').trim();
}

type PropRenderer = (uid: number, size: number) => string;

const PROP_RENDERERS: Record<string, PropRenderer> = {
  // 💧 清清的溪水
  '💧': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="wDrop-${u}" cx="34%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#ecfcff"/>
      <stop offset="44%" stop-color="#58ccf5"/>
      <stop offset="100%" stop-color="#1982c4"/>
    </radialGradient>
    <linearGradient id="wWave-${u}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#8be6ff"/>
      <stop offset="100%" stop-color="#2ea5e8"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="38" ry="9" fill="rgba(25,130,196,0.22)"/>
  <path d="M55 12 C55 12, 86 48, 86 67 C86 84, 72 96, 55 96 C38 96, 24 84, 24 67 C24 48, 55 12, 55 12 Z" fill="url(#wDrop-${u})" stroke="#13689e" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="43" cy="54" rx="7" ry="13" transform="rotate(-18 43 54)" fill="rgba(255,255,255,0.72)"/>
  <circle cx="48" cy="36" r="3.5" fill="rgba(255,255,255,0.88)"/>
  <path d="M20 88 Q37 80 55 87 T90 86" fill="none" stroke="url(#wWave-${u})" stroke-width="5" stroke-linecap="round"/>
  <circle cx="85" cy="30" r="4" fill="#b8f3ff"/>
  <circle cx="24" cy="38" r="3" fill="#b8f3ff"/>
</svg>`,

  // 🪨 青苔卵石
  '🪨': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="rBody-${u}" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#ded8ce"/>
      <stop offset="55%" stop-color="#9b9286"/>
      <stop offset="100%" stop-color="#61594f"/>
    </radialGradient>
    <linearGradient id="rMoss-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#9ce07e"/>
      <stop offset="100%" stop-color="#58a846"/>
    </linearGradient>
  </defs>
  <ellipse cx="56" cy="91" rx="40" ry="10" fill="rgba(48,40,30,0.25)"/>
  <path d="M18 76 C14 54, 28 32, 52 28 C76 24, 94 42, 92 70 C91 84, 76 90, 54 90 C32 90, 20 86, 18 76 Z" fill="url(#rBody-${u})" stroke="#4f473f" stroke-width="3" stroke-linejoin="round"/>
  <path d="M29 43 C38 29, 59 26, 72 36 C63 43, 46 45, 29 43 Z" fill="url(#rMoss-${u})" stroke="#3f7f30" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="38" cy="59" rx="9" ry="4.5" transform="rotate(-15 38 59)" fill="rgba(255,255,255,0.34)"/>
  <circle cx="74" cy="64" r="4" fill="rgba(79,71,63,0.28)"/>
  <circle cx="64" cy="74" r="3" fill="rgba(79,71,63,0.22)"/>
</svg>`,

  // 🪵 嫩叶圆木
  '🪵': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="logBody-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#e5aa6c"/>
      <stop offset="55%" stop-color="#ba7437"/>
      <stop offset="100%" stop-color="#844a1c"/>
    </linearGradient>
    <linearGradient id="logLeaf-${u}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#96e676"/>
      <stop offset="100%" stop-color="#4ba63d"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="89" rx="40" ry="10" fill="rgba(84,48,18,0.24)"/>
  <path d="M22 44 L80 34 C90 34, 95 46, 94 60 C93 74, 86 82, 76 82 L22 76 Z" fill="url(#logBody-${u})" stroke="#683812" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="24" cy="60" rx="12" ry="17" fill="#f7ddb2" stroke="#683812" stroke-width="3"/>
  <ellipse cx="24" cy="60" rx="6" ry="9" fill="none" stroke="#b87638" stroke-width="2"/>
  <path d="M46 43 Q56 49 66 41" fill="none" stroke="#6d3d14" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M54 66 Q66 61 78 67" fill="none" stroke="#6d3d14" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M62 35 C66 19, 82 17, 86 26 C78 33, 69 36, 62 35 Z" fill="url(#logLeaf-${u})" stroke="#357a29" stroke-width="2.2" stroke-linejoin="round"/>
</svg>`,

  // 🌿 嫩绿小草
  '🌿': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="grA-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#9df078"/>
      <stop offset="55%" stop-color="#53be52"/>
      <stop offset="100%" stop-color="#288035"/>
    </linearGradient>
    <linearGradient id="grB-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#baf78f"/>
      <stop offset="100%" stop-color="#3c9e44"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="91" rx="38" ry="9" fill="rgba(34,108,42,0.22)"/>
  <path d="M48 86 Q34 52 18 36 Q42 42 54 78 Z" fill="url(#grA-${u})" stroke="#246b2f" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M62 86 Q78 50 93 34 Q68 42 57 78 Z" fill="url(#grA-${u})" stroke="#246b2f" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M52 88 Q46 42 56 16 Q67 42 60 88 Z" fill="url(#grB-${u})" stroke="#246b2f" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M40 88 Q26 68 16 62 Q34 65 47 86 Z" fill="url(#grB-${u})" stroke="#246b2f" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M70 88 Q84 68 94 62 Q76 65 63 86 Z" fill="url(#grB-${u})" stroke="#246b2f" stroke-width="2.4" stroke-linejoin="round"/>
  <circle cx="56" cy="36" r="4" fill="#d9fff8" stroke="#47b4cc" stroke-width="1.4"/>
  <circle cx="33" cy="52" r="3" fill="#fff9c4"/>
</svg>`,

  // 🔥 暖暖火苗
  '🔥': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="fireOut-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffbb38"/>
      <stop offset="52%" stop-color="#ff6b2b"/>
      <stop offset="100%" stop-color="#d63119"/>
    </linearGradient>
    <linearGradient id="fireIn-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fff8b8"/>
      <stop offset="100%" stop-color="#ffc338"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="93" rx="34" ry="9" fill="rgba(214,68,24,0.22)"/>
  <path d="M55 12 C69 30, 86 48, 84 69 C82 86, 70 94, 55 94 C40 94, 26 85, 26 67 C26 51, 37 40, 42 32 C41 42, 46 46, 48 44 C49 31, 52 20, 55 12 Z" fill="url(#fireOut-${u})" stroke="#9e2410" stroke-width="3" stroke-linejoin="round"/>
  <path d="M55 42 C65 55, 72 65, 69 78 C67 86, 61 90, 55 90 C48 90, 42 85, 41 76 C40 65, 48 54, 55 42 Z" fill="url(#fireIn-${u})"/>
  <circle cx="30" cy="30" r="4" fill="#ffc947"/>
  <circle cx="82" cy="28" r="3.5" fill="#ff9e38"/>
  <circle cx="76" cy="18" r="2.5" fill="#ffe985"/>
</svg>`,

  // ❄️ 晶莹雪花
  '❄': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="snowBg-${u}" cx="45%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#bfefff"/>
      <stop offset="100%" stop-color="#58b8eb"/>
    </radialGradient>
  </defs>
  <circle cx="55" cy="55" r="42" fill="url(#snowBg-${u})" opacity="0.32"/>
  <g stroke="#2989c4" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
    <line x1="55" y1="16" x2="55" y2="94"/>
    <line x1="21" y1="36" x2="89" y2="74"/>
    <line x1="89" y1="36" x2="21" y2="74"/>
    <polyline points="45,25 55,34 65,25" fill="none"/>
    <polyline points="45,85 55,76 65,85" fill="none"/>
    <polyline points="24,48 35,44 33,33" fill="none"/>
    <polyline points="86,62 75,66 77,77" fill="none"/>
    <polyline points="77,33 75,44 86,48" fill="none"/>
    <polyline points="33,77 35,66 24,62" fill="none"/>
  </g>
  <g stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <line x1="55" y1="16" x2="55" y2="94"/>
    <line x1="21" y1="36" x2="89" y2="74"/>
    <line x1="89" y1="36" x2="21" y2="74"/>
  </g>
  <circle cx="55" cy="55" r="10" fill="#e8fbff" stroke="#2989c4" stroke-width="3"/>
</svg>`,

  // ☁️ 软绵白云
  '☁': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="cld-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="68%" stop-color="#f0f8ff"/>
      <stop offset="100%" stop-color="#c6e2f7"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="87" rx="38" ry="8" fill="rgba(88,142,188,0.2)"/>
  <path d="M28 78 C16 78, 12 68, 14 58 C16 49, 25 45, 32 46 C35 32, 49 24, 62 28 C72 31, 78 38, 80 46 C90 46, 97 54, 96 64 C95 73, 88 78, 78 78 Z" fill="url(#cld-${u})" stroke="#6aa5d4" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="46" cy="40" rx="11" ry="6" transform="rotate(-16 46 40)" fill="rgba(255,255,255,0.9)"/>
  <circle cx="86" cy="30" r="3.5" fill="#ffe685"/>
  <circle cx="24" cy="32" r="2.8" fill="#bce6ff"/>
</svg>`,

  // 🐟 海湾小鱼
  '🐟': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="fishB-${u}" cx="35%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#ffe585"/>
      <stop offset="52%" stop-color="#ffa947"/>
      <stop offset="100%" stop-color="#e36426"/>
    </radialGradient>
    <linearGradient id="fishF-${u}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7ce3ff"/>
      <stop offset="100%" stop-color="#2c92d6"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="91" rx="34" ry="8" fill="rgba(28,118,176,0.2)"/>
  <path d="M74 56 L96 36 C98 46, 98 66, 96 76 Z" fill="url(#fishF-${u})" stroke="#1d659c" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M46 32 Q58 18 68 34 Z" fill="url(#fishF-${u})" stroke="#1d659c" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="48" cy="56" rx="32" ry="23" fill="url(#fishB-${u})" stroke="#a84312" stroke-width="3"/>
  <path d="M46 40 Q54 56 46 72" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3" stroke-linecap="round"/>
  <path d="M58 42 Q65 56 58 70" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="31" cy="50" r="6" fill="#ffffff" stroke="#3c2614" stroke-width="2"/>
  <circle cx="30" cy="50" r="3" fill="#2c1d10"/>
  <circle cx="29" cy="48.5" r="1.2" fill="#ffffff"/>
  <path d="M22 60 Q28 65 34 61" fill="none" stroke="#8f340c" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="14" cy="42" r="4" fill="#c7f4ff" stroke="#45addb" stroke-width="1.6"/>
  <circle cx="19" cy="29" r="3" fill="#c7f4ff" stroke="#45addb" stroke-width="1.4"/>
</svg>`,

  // 🌸 娇艳小花
  '🌸': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="petP-${u}" cx="38%" cy="32%" r="70%">
      <stop offset="0%" stop-color="#fff0f5"/>
      <stop offset="55%" stop-color="#ff9ebb"/>
      <stop offset="100%" stop-color="#e85b88"/>
    </radialGradient>
    <radialGradient id="flCtr-${u}" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#fff6b8"/>
      <stop offset="100%" stop-color="#f2a81d"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="32" ry="8" fill="rgba(168,54,92,0.18)"/>
  <path d="M55 72 L55 92" stroke="#3c9646" stroke-width="6" stroke-linecap="round"/>
  <path d="M54 84 Q34 78 28 68 Q44 68 54 78 Z" fill="#68c966" stroke="#2d7a36" stroke-width="2.2"/>
  <g transform="translate(55,50)">
    <ellipse cx="0" cy="-22" rx="13" ry="18" fill="url(#petP-${u})" stroke="#c2426c" stroke-width="2.5"/>
    <ellipse cx="21" cy="-7" rx="13" ry="18" transform="rotate(72 21 -7)" fill="url(#petP-${u})" stroke="#c2426c" stroke-width="2.5"/>
    <ellipse cx="13" cy="18" rx="13" ry="18" transform="rotate(144 13 18)" fill="url(#petP-${u})" stroke="#c2426c" stroke-width="2.5"/>
    <ellipse cx="-13" cy="18" rx="13" ry="18" transform="rotate(216 -13 18)" fill="url(#petP-${u})" stroke="#c2426c" stroke-width="2.5"/>
    <ellipse cx="-21" cy="-7" rx="13" ry="18" transform="rotate(288 -21 -7)" fill="url(#petP-${u})" stroke="#c2426c" stroke-width="2.5"/>
    <circle cx="0" cy="0" r="13" fill="url(#flCtr-${u})" stroke="#b87610" stroke-width="2.5"/>
    <circle cx="-4" cy="-4" r="3" fill="rgba(255,255,255,0.75)"/>
  </g>
</svg>`,

  // 🌺 红彤花朵
  '🌺': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="hibP-${u}" cx="38%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#ff9b8f"/>
      <stop offset="48%" stop-color="#f23e4d"/>
      <stop offset="100%" stop-color="#b51629"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="34" ry="8" fill="rgba(165,24,42,0.2)"/>
  <path d="M74 70 Q92 64 95 50 Q80 50 70 64 Z" fill="#5ec45e" stroke="#287330" stroke-width="2.4"/>
  <path d="M36 74 Q18 68 15 54 Q30 54 40 68 Z" fill="#5ec45e" stroke="#287330" stroke-width="2.4"/>
  <g transform="translate(55,52)">
    <ellipse cx="0" cy="-23" rx="15" ry="19" fill="url(#hibP-${u})" stroke="#8f1222" stroke-width="2.5"/>
    <ellipse cx="22" cy="-7" rx="15" ry="19" transform="rotate(72 22 -7)" fill="url(#hibP-${u})" stroke="#8f1222" stroke-width="2.5"/>
    <ellipse cx="14" cy="19" rx="15" ry="19" transform="rotate(144 14 19)" fill="url(#hibP-${u})" stroke="#8f1222" stroke-width="2.5"/>
    <ellipse cx="-14" cy="19" rx="15" ry="19" transform="rotate(216 -14 19)" fill="url(#hibP-${u})" stroke="#8f1222" stroke-width="2.5"/>
    <ellipse cx="-22" cy="-7" rx="15" ry="19" transform="rotate(288 -22 -7)" fill="url(#hibP-${u})" stroke="#8f1222" stroke-width="2.5"/>
    <circle cx="0" cy="0" r="12" fill="#ffe169" stroke="#bf7b0d" stroke-width="2.5"/>
    <circle cx="-3" cy="-3" r="3" fill="#fff"/>
  </g>
</svg>`,

  // 🪶 轻盈羽毛
  '🪶': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="fth-${u}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#aef5ff"/>
      <stop offset="48%" stop-color="#48b9e6"/>
      <stop offset="100%" stop-color="#2c6eb8"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="30" ry="7" fill="rgba(42,102,168,0.18)"/>
  <path d="M84 18 C64 20, 42 36, 32 62 C28 72, 26 79, 26 84 C37 83, 56 76, 70 60 C82 46, 88 30, 84 18 Z" fill="url(#fth-${u})" stroke="#1d4d85" stroke-width="3" stroke-linejoin="round"/>
  <path d="M20 92 Q48 64 81 22" fill="none" stroke="#fff7d6" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M48 48 L62 44 M40 62 L58 58 M58 34 L72 32" stroke="rgba(255,255,255,0.65)" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="28" cy="30" r="3.5" fill="#ffe885"/>
</svg>`,

  // 🐛 圆滚小虫
  '🐛': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="bugG-${u}" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#c6fa82"/>
      <stop offset="55%" stop-color="#69c94b"/>
      <stop offset="100%" stop-color="#348a28"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="87" rx="38" ry="8" fill="rgba(46,112,32,0.22)"/>
  <circle cx="82" cy="70" r="13" fill="url(#bugG-${u})" stroke="#26691e" stroke-width="2.8"/>
  <circle cx="67" cy="64" r="15" fill="url(#bugG-${u})" stroke="#26691e" stroke-width="2.8"/>
  <circle cx="50" cy="68" r="16" fill="url(#bugG-${u})" stroke="#26691e" stroke-width="2.8"/>
  <circle cx="32" cy="56" r="18" fill="url(#bugG-${u})" stroke="#26691e" stroke-width="3"/>
  <path d="M24 40 Q18 28 14 26 M36 39 Q38 26 43 24" fill="none" stroke="#26691e" stroke-width="2.8" stroke-linecap="round"/>
  <circle cx="14" cy="26" r="3.2" fill="#ffd859" stroke="#26691e" stroke-width="1.8"/>
  <circle cx="43" cy="24" r="3.2" fill="#ffd859" stroke="#26691e" stroke-width="1.8"/>
  <circle cx="26" cy="54" r="4.5" fill="#fff"/>
  <circle cx="25.5" cy="54" r="2.3" fill="#2c1d10"/>
  <circle cx="37" cy="54" r="4.5" fill="#fff"/>
  <circle cx="36.5" cy="54" r="2.3" fill="#2c1d10"/>
  <path d="M27 63 Q31.5 67 36 63" fill="none" stroke="#1e5417" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="21" cy="60" r="3" fill="#ff96a8" opacity="0.72"/>
  <circle cx="42" cy="60" r="3" fill="#ff96a8" opacity="0.72"/>
</svg>`,

  // ⛰️ 三峰大山
  '⛰': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="mtA-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#87c47a"/>
      <stop offset="100%" stop-color="#487d4a"/>
    </linearGradient>
    <linearGradient id="mtB-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#69ab6e"/>
      <stop offset="100%" stop-color="#35663e"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="91" rx="42" ry="8" fill="rgba(42,76,44,0.24)"/>
  <polygon points="12,86 30,44 48,86" fill="url(#mtA-${u})" stroke="#2d5432" stroke-width="3" stroke-linejoin="round"/>
  <polygon points="62,86 80,44 98,86" fill="url(#mtA-${u})" stroke="#2d5432" stroke-width="3" stroke-linejoin="round"/>
  <polygon points="28,86 55,20 82,86" fill="url(#mtB-${u})" stroke="#254a2b" stroke-width="3" stroke-linejoin="round"/>
  <polygon points="55,20 45,44 52,40 56,45 61,40 65,44" fill="#fffdf6"/>
</svg>`,

  // ☀️ 圆圆太阳
  '☀': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="sunG-${u}" cx="36%" cy="32%" r="68%">
      <stop offset="0%" stop-color="#fff9b8"/>
      <stop offset="52%" stop-color="#ffd23f"/>
      <stop offset="100%" stop-color="#f28c18"/>
    </radialGradient>
  </defs>
  <g stroke="#f59e1b" stroke-width="6.5" stroke-linecap="round">
    <line x1="55" y1="10" x2="55" y2="21"/>
    <line x1="55" y1="89" x2="55" y2="100"/>
    <line x1="10" y1="55" x2="21" y2="55"/>
    <line x1="89" y1="55" x2="100" y2="55"/>
    <line x1="23" y1="23" x2="31" y2="31"/>
    <line x1="79" y1="79" x2="87" y2="87"/>
    <line x1="87" y1="23" x2="79" y2="31"/>
    <line x1="31" y1="79" x2="23" y2="87"/>
  </g>
  <circle cx="55" cy="55" r="27" fill="url(#sunG-${u})" stroke="#c96d0c" stroke-width="3"/>
  <ellipse cx="46" cy="45" rx="8" ry="5" transform="rotate(-24 46 45)" fill="rgba(255,255,255,0.65)"/>
</svg>`,

  // 🌙 弯弯月亮
  '🌙': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="moonG-${u}" cx="35%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#fff9c4"/>
      <stop offset="55%" stop-color="#ffd952"/>
      <stop offset="100%" stop-color="#e39d1b"/>
    </radialGradient>
  </defs>
  <circle cx="55" cy="55" r="40" fill="rgba(255,222,102,0.18)"/>
  <path d="M68 20 A36 36 0 1 0 68 90 A27 27 0 1 1 68 20 Z" fill="url(#moonG-${u})" stroke="#b8740e" stroke-width="3" stroke-linejoin="round"/>
  <polygon points="79,30 82,37 89,38 83,43 85,50 79,46 73,50 75,43 69,38 76,37" fill="#ffe985" stroke="#c98414" stroke-width="1.5"/>
  <circle cx="72" cy="64" r="3.5" fill="#fff2a6"/>
</svg>`,

  // 🏛️ 宽大石门
  '🏛': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="gateS-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f2e6cf"/>
      <stop offset="55%" stop-color="#c9b496"/>
      <stop offset="100%" stop-color="#8f7a60"/>
    </linearGradient>
    <linearGradient id="gateSky-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#a8ecff"/>
      <stop offset="100%" stop-color="#fff4c4"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="44" ry="8" fill="rgba(68,54,36,0.24)"/>
  <path d="M30 88 L30 48 A25 25 0 0 1 80 48 L80 88 Z" fill="url(#gateSky-${u})"/>
  <rect x="16" y="34" width="18" height="54" rx="4" fill="url(#gateS-${u})" stroke="#5e4d39" stroke-width="3"/>
  <rect x="76" y="34" width="18" height="54" rx="4" fill="url(#gateS-${u})" stroke="#5e4d39" stroke-width="3"/>
  <path d="M10 36 L55 14 L100 36 Z" fill="url(#gateS-${u})" stroke="#5e4d39" stroke-width="3" stroke-linejoin="round"/>
  <rect x="12" y="84" width="86" height="9" rx="4" fill="#b39c7d" stroke="#5e4d39" stroke-width="2.6"/>
</svg>`,

  // 🕳️ 蚂蚁小洞
  '🕳': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="mound-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#d9a56c"/>
      <stop offset="100%" stop-color="#966131"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="86" rx="42" ry="12" fill="rgba(78,48,20,0.24)"/>
  <path d="M16 82 Q34 44 55 44 Q76 44 94 82 Z" fill="url(#mound-${u})" stroke="#663d18" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="55" cy="72" rx="14" ry="11" fill="#2e1d12" stroke="#573316" stroke-width="2.5"/>
  <ellipse cx="55" cy="75" rx="9" ry="6" fill="#170d07"/>
  <path d="M22 64 Q18 52 24 46 M88 64 Q92 52 86 46" fill="none" stroke="#58b84b" stroke-width="3" stroke-linecap="round"/>
  <circle cx="35" cy="76" r="3" fill="#e8c394"/>
  <circle cx="77" cy="77" r="3.5" fill="#e8c394"/>
</svg>`,

  // 🐚 迷你贝壳
  '🐚': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="shl-${u}" cx="40%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#fff8f0"/>
      <stop offset="55%" stop-color="#ffd2c9"/>
      <stop offset="100%" stop-color="#e38c84"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="90" rx="34" ry="8" fill="rgba(164,82,76,0.2)"/>
  <path d="M55 86 L42 86 C26 74, 16 54, 24 38 C32 24, 78 24, 86 38 C94 54, 84 74, 68 86 Z" fill="url(#shl-${u})" stroke="#a34e49" stroke-width="3" stroke-linejoin="round"/>
  <path d="M55 82 L55 30 M52 82 L36 35 M58 82 L74 35 M48 82 L26 48 M62 82 L84 48" stroke="#c96e67" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="55" cy="60" r="6" fill="#fffdf8" stroke="#e0a8a2" stroke-width="1.6"/>
</svg>`,

  // 🌧️ 滴答小雨
  '🌧': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="rCld-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f2f9ff"/>
      <stop offset="100%" stop-color="#9ec6e6"/>
    </linearGradient>
    <linearGradient id="rDrp-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#a8ecff"/>
      <stop offset="100%" stop-color="#1e8ad6"/>
    </linearGradient>
  </defs>
  <path d="M28 58 C17 58, 13 49, 16 41 C18 33, 26 30, 32 31 C36 19, 49 14, 61 17 C70 20, 75 26, 77 33 C86 33, 93 40, 92 48 C91 54, 85 58, 76 58 Z" fill="url(#rCld-${u})" stroke="#4c83b0" stroke-width="3" stroke-linejoin="round"/>
  <path d="M34 68 C34 68, 42 79, 42 84 C42 89, 38 93, 34 93 C30 93, 26 89, 26 84 C26 79, 34 68, 34 68 Z" fill="url(#rDrp-${u})" stroke="#1769a6" stroke-width="2.2"/>
  <path d="M55 72 C55 72, 63 83, 63 88 C63 93, 59 97, 55 97 C51 97, 47 93, 47 88 C47 83, 55 72, 55 72 Z" fill="url(#rDrp-${u})" stroke="#1769a6" stroke-width="2.2"/>
  <path d="M76 66 C76 66, 84 77, 84 82 C84 87, 80 91, 76 91 C72 91, 68 87, 68 82 C68 77, 76 66, 76 66 Z" fill="url(#rDrp-${u})" stroke="#1769a6" stroke-width="2.2"/>
</svg>`,

  // 🌬️ 呼呼清风
  '🌬': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="wnd-${u}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#9ef0ff"/>
      <stop offset="100%" stop-color="#2c9ee0"/>
    </linearGradient>
  </defs>
  <path d="M16 42 L68 42 C78 42, 84 35, 84 28 C84 20, 77 16, 70 18 C64 20, 62 25, 65 29" fill="none" stroke="url(#wnd-${u})" stroke-width="7.5" stroke-linecap="round"/>
  <path d="M12 58 L80 58 C91 58, 96 65, 94 74 C92 82, 83 85, 76 81 C71 78, 70 72, 74 69" fill="none" stroke="url(#wnd-${u})" stroke-width="7.5" stroke-linecap="round"/>
  <path d="M22 75 L56 75 C63 75, 66 80, 64 86 C62 91, 56 92, 52 89" fill="none" stroke="#69d2f5" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M30 28 C36 20, 48 20, 50 28 C44 33, 35 33, 30 28 Z" fill="#7be06b" stroke="#36852e" stroke-width="2"/>
  <circle cx="90" cy="44" r="3.5" fill="#fff2a6"/>
</svg>`,

  // 🍎 红彤苹果
  '🍎': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="apl-${u}" cx="35%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#ff9999"/>
      <stop offset="42%" stop-color="#eb3844"/>
      <stop offset="100%" stop-color="#a81422"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="32" ry="8" fill="rgba(148,24,32,0.22)"/>
  <path d="M55 34 C44 26, 22 30, 22 56 C22 78, 36 93, 48 92 C52 92, 53 89, 55 89 C57 89, 58 92, 62 92 C74 93, 88 78, 88 56 C88 30, 66 26, 55 34 Z" fill="url(#apl-${u})" stroke="#82101a" stroke-width="3" stroke-linejoin="round"/>
  <path d="M55 34 Q55 20 62 15" fill="none" stroke="#6e3e19" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M58 24 C66 14, 82 16, 84 25 C75 30, 64 30, 58 24 Z" fill="#74d463" stroke="#2f7d29" stroke-width="2.2"/>
  <ellipse cx="38" cy="52" rx="7" ry="13" transform="rotate(-16 38 52)" fill="rgba(255,255,255,0.52)"/>
</svg>`,

  // 🌊 蓝色海浪
  '🌊': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="wav-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#7ce5ff"/>
      <stop offset="52%" stop-color="#289ce0"/>
      <stop offset="100%" stop-color="#145fa8"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="92" rx="40" ry="8" fill="rgba(20,95,168,0.22)"/>
  <path d="M14 82 C14 54, 34 24, 62 24 C80 24, 88 36, 84 48 C81 56, 70 57, 65 50 C62 45, 66 38, 72 39 C62 34, 46 44, 48 62 C50 76, 66 80, 96 76 L96 86 C70 92, 34 92, 14 82 Z" fill="url(#wav-${u})" stroke="#0f4d8a" stroke-width="3" stroke-linejoin="round"/>
  <path d="M26 70 Q44 64 60 72 T92 70" fill="none" stroke="#d9f9ff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="88" cy="28" r="4" fill="#d4f7ff"/>
  <circle cx="24" cy="36" r="3" fill="#d4f7ff"/>
</svg>`,

  // 🍋 金黄柠檬
  '🍋': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="lem-${u}" cx="36%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#fffcc4"/>
      <stop offset="50%" stop-color="#ffe03b"/>
      <stop offset="100%" stop-color="#e3a20b"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="91" rx="35" ry="8" fill="rgba(184,132,12,0.22)"/>
  <path d="M22 66 C14 64, 14 56, 22 52 C28 32, 54 22, 74 30 C82 33, 94 34, 92 44 C90 52, 86 68, 70 78 C54 88, 30 84, 22 66 Z" fill="url(#lem-${u})" stroke="#b07807" stroke-width="3" stroke-linejoin="round"/>
  <path d="M62 27 C66 15, 82 14, 86 22 C78 29, 69 30, 62 27 Z" fill="#72d160" stroke="#307a28" stroke-width="2.2"/>
  <ellipse cx="44" cy="46" rx="11" ry="5.5" transform="rotate(-24 44 46)" fill="rgba(255,255,255,0.62)"/>
</svg>`,

  // ⬆️ 向上立体箭头
  '⬆': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="upA-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#8cf29e"/>
      <stop offset="52%" stop-color="#3ec268"/>
      <stop offset="100%" stop-color="#1e8a43"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="96" rx="28" ry="7" fill="rgba(30,126,62,0.22)"/>
  <path d="M55 14 L88 52 L69 52 L69 89 C69 92, 66 94, 63 94 L47 94 C44 94, 41 92, 41 89 L41 52 L22 52 Z" fill="url(#upA-${u})" stroke="#156330" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M55 24 L74 46 L63 46 L63 86 L49 86 L49 46 L36 46 Z" fill="rgba(255,255,255,0.22)"/>
  <circle cx="26" cy="28" r="4" fill="#ffe570"/>
  <circle cx="85" cy="26" r="3.2" fill="#ffe570"/>
</svg>`,

  // ⬇️ 向下立体箭头
  '⬇': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="dnA-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#9ce8ff"/>
      <stop offset="52%" stop-color="#3eb2eb"/>
      <stop offset="100%" stop-color="#1d74b8"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="96" rx="28" ry="7" fill="rgba(24,102,168,0.22)"/>
  <path d="M55 94 L22 56 L41 56 L41 19 C41 16, 44 14, 47 14 L63 14 C66 14, 69 16, 69 19 L69 56 L88 56 Z" fill="url(#dnA-${u})" stroke="#14538a" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M49 22 L61 22 L61 62 L74 62 L55 84 L36 62 L49 62 Z" fill="rgba(255,255,255,0.22)"/>
  <circle cx="24" cy="78" r="3.5" fill="#bceeff"/>
  <circle cx="86" cy="78" r="4" fill="#ffe570"/>
</svg>`,

  // ✋ 灵巧小手
  '✋': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="hnd-${u}" cx="40%" cy="34%" r="72%">
      <stop offset="0%" stop-color="#ffe7cc"/>
      <stop offset="60%" stop-color="#ffc28f"/>
      <stop offset="100%" stop-color="#e39256"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="95" rx="30" ry="7" fill="rgba(166,94,40,0.2)"/>
  <path d="M36 56 L32 32 C31 26, 39 24, 41 30 L45 48 L46 22 C46 16, 55 16, 55 22 L56 46 L61 24 C62 18, 70 19, 69 26 L66 49 L74 33 C76 28, 83 31, 81 37 L73 59 C75 74, 67 89, 53 89 C38 89, 28 77, 25 65 L19 54 C16 49, 23 44, 27 49 L35 58 Z" fill="url(#hnd-${u})" stroke="#9e5624" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44 67 Q54 73 63 66" fill="none" stroke="rgba(158,86,36,0.38)" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="24" cy="24" r="3.8" fill="#ffe470"/>
  <circle cx="86" cy="22" r="3.2" fill="#ffe470"/>
</svg>`,

  // 🦶 有力双足
  '🦶': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="ft-${u}" cx="38%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#ffe8cf"/>
      <stop offset="58%" stop-color="#ffbe88"/>
      <stop offset="100%" stop-color="#db8a4c"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="93" rx="38" ry="8" fill="rgba(148,84,36,0.2)"/>
  <!-- Left stepping footprint -->
  <g transform="translate(36,56) rotate(-10)">
    <path d="M-11 -10 C-15 6, -12 24, -1 26 C10 27, 15 14, 12 -6 C10 -16, -8 -18, -11 -10 Z" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2.6"/>
    <circle cx="-9" cy="-21" r="4.5" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2"/>
    <circle cx="0" cy="-24" r="3.6" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2"/>
    <circle cx="8" cy="-21" r="3.2" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2"/>
  </g>
  <!-- Right stepping footprint -->
  <g transform="translate(74,48) rotate(10)">
    <path d="M-12 -6 C-15 14, -10 27, 1 26 C12 24, 15 6, 11 -10 C8 -18, -10 -16, -12 -6 Z" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2.6"/>
    <circle cx="9" cy="-21" r="4.5" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2"/>
    <circle cx="0" cy="-24" r="3.6" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2"/>
    <circle cx="-8" cy="-21" r="3.2" fill="url(#ft-${u})" stroke="#99511f" stroke-width="2"/>
  </g>
</svg>`,

  // 🐑 卷毛小羊
  '🐑': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="wool-${u}" cx="40%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="70%" stop-color="#f7f2e6"/>
      <stop offset="100%" stop-color="#dfd5c3"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="92" rx="34" ry="8" fill="rgba(96,82,64,0.22)"/>
  <!-- Fluffy wool cloud -->
  <circle cx="34" cy="52" r="18" fill="url(#wool-${u})" stroke="#998a76" stroke-width="2.6"/>
  <circle cx="76" cy="52" r="18" fill="url(#wool-${u})" stroke="#998a76" stroke-width="2.6"/>
  <circle cx="42" cy="34" r="17" fill="url(#wool-${u})" stroke="#998a76" stroke-width="2.6"/>
  <circle cx="68" cy="34" r="17" fill="url(#wool-${u})" stroke="#998a76" stroke-width="2.6"/>
  <circle cx="55" cy="28" r="17" fill="url(#wool-${u})" stroke="#998a76" stroke-width="2.6"/>
  <circle cx="55" cy="54" r="24" fill="url(#wool-${u})"/>
  <!-- Cute curved horns -->
  <path d="M36 28 Q24 22 25 34" fill="none" stroke="#d9a857" stroke-width="5" stroke-linecap="round"/>
  <path d="M74 28 Q86 22 85 34" fill="none" stroke="#d9a857" stroke-width="5" stroke-linecap="round"/>
  <!-- Face -->
  <ellipse cx="55" cy="60" rx="20" ry="22" fill="#ffe9cf" stroke="#9e724b" stroke-width="2.8"/>
  <circle cx="47" cy="57" r="3.2" fill="#3a2514"/>
  <circle cx="63" cy="57" r="3.2" fill="#3a2514"/>
  <circle cx="41" cy="64" r="3.8" fill="#ff9eb0" opacity="0.65"/>
  <circle cx="69" cy="64" r="3.8" fill="#ff9eb0" opacity="0.65"/>
  <path d="M50 67 Q55 72 60 67" fill="none" stroke="#7c4e2a" stroke-width="2.4" stroke-linecap="round"/>
</svg>`,

  // 🐴 飞奔小马
  '🐴': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="hrs-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#e39d5b"/>
      <stop offset="55%" stop-color="#b86b2e"/>
      <stop offset="100%" stop-color="#7d4016"/>
    </linearGradient>
  </defs>
  <ellipse cx="55" cy="93" rx="36" ry="8" fill="rgba(92,48,18,0.22)"/>
  <!-- Flowing mane -->
  <path d="M56 24 C74 26, 86 42, 82 64 C76 58, 70 62, 68 72 L52 62 Z" fill="#5c2d10" stroke="#3d1d08" stroke-width="2.5" stroke-linejoin="round"/>
  <!-- Ears -->
  <polygon points="38,30 34,15 48,24" fill="url(#hrs-${u})" stroke="#5c2d10" stroke-width="2.6" stroke-linejoin="round"/>
  <polygon points="54,26 62,14 64,28" fill="url(#hrs-${u})" stroke="#5c2d10" stroke-width="2.6" stroke-linejoin="round"/>
  <!-- Head & neck -->
  <path d="M36 28 C48 22, 64 26, 68 42 L74 86 L46 86 L45 64 L27 64 C20 64, 17 55, 22 48 L32 34 Z" fill="url(#hrs-${u})" stroke="#5c2d10" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="26" cy="56" rx="9" ry="8" fill="#f2cca0" stroke="#7d4016" stroke-width="2"/>
  <circle cx="24" cy="54" r="2" fill="#5c2d10"/>
  <circle cx="44" cy="42" r="4.5" fill="#fff"/>
  <circle cx="43.5" cy="42" r="2.5" fill="#2c190a"/>
  <circle cx="42.5" cy="40.8" r="1" fill="#fff"/>
</svg>`,

  // 🎁 闪光木宝箱 (Treasure chest)
  '🎁': (u, s) => `
<svg viewBox="0 0 120 120" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="chLid-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#e39c4d"/>
      <stop offset="52%" stop-color="#b56724"/>
      <stop offset="100%" stop-color="#7c3e10"/>
    </linearGradient>
    <linearGradient id="chBox-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#c97a32"/>
      <stop offset="100%" stop-color="#7a3e11"/>
    </linearGradient>
    <linearGradient id="chGold-${u}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fff4a8"/>
      <stop offset="48%" stop-color="#f7be36"/>
      <stop offset="100%" stop-color="#c27a0e"/>
    </linearGradient>
  </defs>
  <ellipse cx="60" cy="102" rx="46" ry="11" fill="rgba(72,38,10,0.32)"/>
  <!-- Chest base -->
  <rect x="18" y="56" width="84" height="44" rx="10" fill="url(#chBox-${u})" stroke="#54280a" stroke-width="3.2"/>
  <!-- Arched lid -->
  <path d="M15 58 C15 32, 32 22, 60 22 C88 22, 105 32, 105 58 Z" fill="url(#chLid-${u})" stroke="#54280a" stroke-width="3.2" stroke-linejoin="round"/>
  <!-- Gold straps -->
  <rect x="30" y="25" width="12" height="75" rx="3" fill="url(#chGold-${u})" stroke="#824c07" stroke-width="2.2"/>
  <rect x="78" y="25" width="12" height="75" rx="3" fill="url(#chGold-${u})" stroke="#824c07" stroke-width="2.2"/>
  <!-- Center rim -->
  <rect x="14" y="52" width="92" height="11" rx="5" fill="url(#chGold-${u})" stroke="#7d4807" stroke-width="2.4"/>
  <!-- Golden lock emblem -->
  <rect x="50" y="48" width="20" height="24" rx="7" fill="url(#chGold-${u})" stroke="#754106" stroke-width="2.6"/>
  <circle cx="60" cy="58" r="4" fill="#5e2e06"/>
  <rect x="58" y="60" width="4" height="6" rx="1.5" fill="#5e2e06"/>
  <!-- Sparkles -->
  <polygon points="22,18 24,23 29,24 24,26 22,31 20,26 15,24 20,23" fill="#fff5a8"/>
  <polygon points="99,16 101,22 107,23 101,25 99,31 97,25 91,23 97,22" fill="#ffe978"/>
</svg>`,

  // 🌳 神奇古木
  '🌳': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="trC-${u}" cx="38%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#9cf07c"/>
      <stop offset="55%" stop-color="#48b352"/>
      <stop offset="100%" stop-color="#267532"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="32" ry="8" fill="rgba(34,76,34,0.24)"/>
  <path d="M46 90 L48 56 L62 56 L64 90 Z" fill="#9c5c2b" stroke="#5e3212" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="36" cy="48" r="20" fill="url(#trC-${u})" stroke="#24692e" stroke-width="2.8"/>
  <circle cx="74" cy="48" r="20" fill="url(#trC-${u})" stroke="#24692e" stroke-width="2.8"/>
  <circle cx="55" cy="34" r="24" fill="url(#trC-${u})" stroke="#24692e" stroke-width="2.8"/>
</svg>`,

  // 🌻 金黄向日葵
  '🌻': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="sfC-${u}" cx="38%" cy="32%" r="70%">
      <stop offset="0%" stop-color="#9c6230"/>
      <stop offset="100%" stop-color="#522c10"/>
    </radialGradient>
  </defs>
  <path d="M55 72 L55 95" stroke="#3c9646" stroke-width="6" stroke-linecap="round"/>
  <g transform="translate(55,48)">
    ${[0, 36, 72, 108, 144, 180, 216, 252, 288, 324]
      .map(
        (deg) =>
          `<ellipse cx="0" cy="-24" rx="8" ry="15" transform="rotate(${deg})" fill="#ffd43b" stroke="#c9880c" stroke-width="2"/>`
      )
      .join('')}
    <circle cx="0" cy="0" r="16" fill="url(#sfC-${u})" stroke="#3d1e08" stroke-width="2.6"/>
  </g>
</svg>`,

  // 🌱 沃土小芽
  '🌱': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <linearGradient id="spL-${u}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a8f582"/>
      <stop offset="100%" stop-color="#42a846"/>
    </linearGradient>
  </defs>
  <path d="M20 88 Q55 62 90 88 Z" fill="#a86d3b" stroke="#663d1b" stroke-width="3"/>
  <path d="M55 76 L55 44" stroke="#3a9642" stroke-width="5" stroke-linecap="round"/>
  <path d="M55 54 C36 54, 24 40, 26 30 C40 28, 52 38, 55 54 Z" fill="url(#spL-${u})" stroke="#27732c" stroke-width="2.5"/>
  <path d="M55 48 C74 48, 86 34, 84 24 C70 22, 58 32, 55 48 Z" fill="url(#spL-${u})" stroke="#27732c" stroke-width="2.5"/>
</svg>`,

  // 🐦 海湾歌鸟
  '🐦': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="brd-${u}" cx="35%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#9ce8ff"/>
      <stop offset="55%" stop-color="#3faae6"/>
      <stop offset="100%" stop-color="#1e6fb8"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="92" rx="30" ry="7" fill="rgba(26,104,168,0.2)"/>
  <path d="M74 58 L95 48 L88 66 Z" fill="#2c84cc" stroke="#164d85" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="52" cy="58" rx="28" ry="23" fill="url(#brd-${u})" stroke="#164d85" stroke-width="3"/>
  <polygon points="24,52 12,56 24,62" fill="#ffbe3b" stroke="#b5710b" stroke-width="2.2" stroke-linejoin="round"/>
  <circle cx="36" cy="50" r="5" fill="#fff"/>
  <circle cx="35" cy="50" r="2.6" fill="#231910"/>
  <path d="M46 56 Q60 48 68 62 Q54 68 46 56 Z" fill="#7be0ff" stroke="#164d85" stroke-width="2.2"/>
</svg>`,

  // 🐮 弯角小牛
  '🐮': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="cow-${u}" cx="38%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#ffe2a8"/>
      <stop offset="60%" stop-color="#e3a654"/>
      <stop offset="100%" stop-color="#ad6c24"/>
    </radialGradient>
  </defs>
  <path d="M32 34 C20 26, 20 16, 29 14 C32 22, 37 26, 42 28" fill="#fff7dc" stroke="#8c581e" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M78 34 C90 26, 90 16, 81 14 C78 22, 73 26, 68 28" fill="#fff7dc" stroke="#8c581e" stroke-width="2.8" stroke-linejoin="round"/>
  <rect x="28" y="28" width="54" height="58" rx="24" fill="url(#cow-${u})" stroke="#784614" stroke-width="3"/>
  <ellipse cx="55" cy="70" rx="24" ry="15" fill="#ffd2c9" stroke="#a8635a" stroke-width="2.5"/>
  <circle cx="44" cy="48" r="4" fill="#2e1c0e"/>
  <circle cx="66" cy="48" r="4" fill="#2e1c0e"/>
  <circle cx="47" cy="69" r="3" fill="#8f4a43"/>
  <circle cx="63" cy="69" r="3" fill="#8f4a43"/>
</svg>`,

  // 🦖 大恐龙 / 石门能量
  '🦖': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="dnG-${u}" cx="35%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#9cf089"/>
      <stop offset="55%" stop-color="#45b562"/>
      <stop offset="100%" stop-color="#22753b"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="92" rx="34" ry="8" fill="rgba(26,96,46,0.24)"/>
  <path d="M34 86 L34 62 C34 40, 44 22, 62 22 C76 22, 86 30, 86 42 C86 50, 78 54, 68 54 L66 86 Z" fill="url(#dnG-${u})" stroke="#1a5c2d" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="66" cy="36" r="4.5" fill="#fff"/>
  <circle cx="67" cy="36" r="2.4" fill="#1d1812"/>
  <path d="M68 46 Q76 48 82 44" fill="none" stroke="#1a5c2d" stroke-width="2.4" stroke-linecap="round"/>
</svg>`,

  // ✨ 星光能量
  '✨': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="spk-${u}" cx="40%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#ffe878"/>
      <stop offset="100%" stop-color="#f29d18"/>
    </radialGradient>
  </defs>
  <path d="M55 12 Q58 46 92 55 Q58 64 55 98 Q52 64 18 55 Q52 46 55 12 Z" fill="url(#spk-${u})" stroke="#c2740c" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M84 18 Q86 28 96 30 Q86 32 84 42 Q82 32 72 30 Q82 28 84 18 Z" fill="#fff4a8" stroke="#d48914" stroke-width="1.6"/>
  <circle cx="24" cy="28" r="4.5" fill="#fff5b8"/>
</svg>`,

  // 🧍 探险小伙伴
  '🧍': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="kid-${u}" cx="38%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffe7c7"/>
      <stop offset="100%" stop-color="#f2b27c"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="95" rx="28" ry="7" fill="rgba(86,58,28,0.2)"/>
  <circle cx="55" cy="34" r="17" fill="url(#kid-${u})" stroke="#8c5024" stroke-width="2.8"/>
  <path d="M36 28 C40 16, 70 16, 74 28 Z" fill="#e6912e" stroke="#8c5024" stroke-width="2.6"/>
  <path d="M55 52 L36 90 M55 52 L74 90" stroke="#429e58" stroke-width="12" stroke-linecap="round"/>
  <circle cx="49" cy="35" r="2.5" fill="#3a2412"/>
  <circle cx="61" cy="35" r="2.5" fill="#3a2412"/>
</svg>`,

  // 🗣️ 回音小口
  '🗣': (u, s) => `
<svg viewBox="0 0 110 110" width="${s}" height="${s}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="spkC-${u}" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffe7a8"/>
      <stop offset="100%" stop-color="#f29b38"/>
    </radialGradient>
  </defs>
  <circle cx="46" cy="56" r="26" fill="url(#spkC-${u})" stroke="#9e5314" stroke-width="3"/>
  <ellipse cx="52" cy="60" rx="10" ry="12" fill="#e85858" stroke="#8c2020" stroke-width="2.5"/>
  <path d="M78 42 Q88 56 78 70" fill="none" stroke="#48b8e8" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M88 32 Q102 56 88 80" fill="none" stroke="#7ce0ff" stroke-width="4" stroke-linecap="round"/>
</svg>`,
};

/**
 * Renders a sculpted 3D gradient hand-drawn SVG illustration for any adventure prop emoji.
 * Gracefully falls back to a polished 3D circular clay badge if an unmapped emoji is supplied.
 */
export function renderPropSvg(emoji: string, sizePx = 84): string {
  const key = normalizeEmoji(emoji);
  const renderer = PROP_RENDERERS[key];
  const uid = nextUid();
  if (renderer) {
    return renderer(uid, sizePx);
  }

  return `
<svg viewBox="0 0 110 110" width="${sizePx}" height="${sizePx}" class="prop-art-svg" aria-hidden="true">
  <defs>
    <radialGradient id="fbClay-${uid}" cx="35%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#fffdf8"/>
      <stop offset="65%" stop-color="#ffefc9"/>
      <stop offset="100%" stop-color="#edc67c"/>
    </radialGradient>
  </defs>
  <ellipse cx="55" cy="94" rx="34" ry="8" fill="rgba(96,62,22,0.2)"/>
  <circle cx="55" cy="54" r="38" fill="url(#fbClay-${uid})" stroke="#c98f3a" stroke-width="3"/>
  <text x="55" y="68" text-anchor="middle" font-size="44">${emoji}</text>
</svg>`;
}
