import { REGIONS, type CharacterDef } from '../data/gameData';
import { audio } from '../services/audio';

/**
 * 「动动手」2.5D Layered Storybook Discovery Stage.
 * Every single character has its own tactile, multi-step interactive scene where
 * the Chinese character organically emerges out of the storybook illustration — no text walls!
 */
export class PlayStage {
  private root: HTMLElement;
  private charDef: CharacterDef;
  private onComplete: () => void;
  private completed = false;
  private cleanupFns: Array<() => void> = [];

  constructor(container: HTMLElement, charDef: CharacterDef, onComplete: () => void) {
    this.root = container;
    this.charDef = charDef;
    this.onComplete = onComplete;
    this.render();
  }

  private render() {
    const region = REGIONS.find((r) => r.id === this.charDef.regionId)!;
    this.root.innerHTML = `
      <div class="play-stage-wrap" style="--stage-bg: url('${region.bgAsset}')">
        <div class="play-stage-bg"></div>
        <div class="play-stage-canvas" id="play-scene-slot"></div>
        <div class="play-emerging-char" id="play-emerging-char" aria-hidden="true">
          <span class="emerging-glyph">${this.charDef.char}</span>
        </div>
        <button class="stage-replay-voice" id="play-voice-btn" title="再听一遍提示" aria-label="再听一遍提示">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/>
            <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
            <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
          </svg>
        </button>
      </div>
    `;

    const voiceBtn = this.root.querySelector('#play-voice-btn') as HTMLButtonElement;
    voiceBtn.addEventListener('click', () => {
      audio.playVoice(this.completed ? `char_${this.charDef.id}_play_done` : `char_${this.charDef.id}_play_hint`);
    });

    const slot = this.root.querySelector('#play-scene-slot') as HTMLElement;
    this.mountInteractiveScene(slot);

    // Gentle voice prompt on entry
    audio.playVoice(`char_${this.charDef.id}_play_hint`);
  }

  private completeDiscovery(delayMs = 550) {
    if (this.completed) return;
    this.completed = true;
    const t = window.setTimeout(() => {
      const glyphBox = this.root.querySelector('#play-emerging-char');
      glyphBox?.classList.add('revealed');
      audio.sfxDiscovery();
      audio.playVoice(`char_${this.charDef.id}_play_done`);
      this.onComplete();
    }, delayMs);
    this.cleanupFns.push(() => clearTimeout(t));
  }

  private spawnSparkle(parent: HTMLElement, xPct: number, yPct: number) {
    const el = document.createElement('div');
    el.className = 'touch-sparkle';
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    el.innerHTML = '✨';
    parent.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  private mountInteractiveScene(slot: HTMLElement) {
    switch (this.charDef.interactiveKind) {
      case 'mu-tree':
        this.buildMuTree(slot);
        break;
      case 'shui-wheel':
        this.buildShuiWheel(slot);
        break;
      case 'lin-grove':
        this.buildLinGrove(slot);
        break;
      case 'cao-sprout':
        this.buildCaoSprout(slot);
        break;
      case 'hua-bloom':
        this.buildHuaBloom(slot);
        break;
      case 'shan-peaks':
        this.buildShanPeaks(slot);
        break;
      case 'shi-rock':
        this.buildShiRock(slot);
        break;
      case 'huo-campfire':
        this.buildHuoCampfire(slot);
        break;
      case 'ri-sunrise':
        this.buildRiSunrise(slot);
        break;
      case 'yue-moon':
        this.buildYueMoon(slot);
        break;
      case 'yu-fish':
        this.buildYuFish(slot);
        break;
      case 'chong-bug':
        this.buildChongBug(slot);
        break;
      case 'niao-bird':
        this.buildNiaoBird(slot);
        break;
      case 'da-grow':
        this.buildDaGrow(slot);
        break;
      case 'xiao-hatch':
        this.buildXiaoHatch(slot);
        break;
    }
  }

  /** 木: Tap/part the lush canopy leaves & mossy roots to reveal the 「木」-shaped ancient tree */
  private buildMuTree(slot: HTMLElement) {
    let partsCleared = 0;
    const cleared = new Set<string>();

    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Ground meadow -->
        <ellipse cx="400" cy="405" rx="280" ry="42" fill="#82c36b" opacity="0.72"/>
        <!-- Pictograph tree trunk + crossbar branch + left/right roots = 木 -->
        <g class="mu-tree-skeleton" id="mu-skeleton">
          <!-- Main vertical trunk (竖) -->
          <path d="M400 78 L400 378" stroke="#7c4b23" stroke-width="34" stroke-linecap="round"/>
          <!-- Horizontal branches (横) -->
          <path d="M245 196 Q400 184 555 196" stroke="#7c4b23" stroke-width="28" stroke-linecap="round" fill="none"/>
          <!-- Left sweeping root (撇) -->
          <path d="M394 218 Q318 308 232 374" stroke="#8a5528" stroke-width="26" stroke-linecap="round" fill="none"/>
          <!-- Right sweeping root (捺) -->
          <path d="M406 218 Q482 308 568 374" stroke="#8a5528" stroke-width="26" stroke-linecap="round" fill="none"/>
          <!-- Bark highlights -->
          <path d="M392 105 L392 340" stroke="#a66c3b" stroke-width="6" stroke-linecap="round" opacity="0.55"/>
        </g>

        <!-- Glowing pictograph overlay (appears once all 3 covers are cleared) -->
        <g class="pictograph-glow" id="mu-glow" opacity="0">
          <path d="M245 196 L555 196" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
          <path d="M400 78 L400 378" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
          <path d="M394 218 Q318 308 232 374" stroke="#ffe173" stroke-width="12" stroke-linecap="round" fill="none"/>
          <path d="M406 218 Q482 308 568 374" stroke="#ffe173" stroke-width="12" stroke-linecap="round" fill="none"/>
        </g>

        <!-- Interactive Cover 1: Left Canopy Leaves -->
        <g class="tap-part pulse-target" data-part="leaf-left" style="cursor:pointer">
          <circle cx="290" cy="155" r="76" fill="#4aa458" stroke="#2f763c" stroke-width="5"/>
          <circle cx="235" cy="185" r="54" fill="#5cb868" stroke="#2f763c" stroke-width="4"/>
          <circle cx="345" cy="118" r="64" fill="#6bc974" stroke="#2f763c" stroke-width="4"/>
          <circle cx="290" cy="155" r="22" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>

        <!-- Interactive Cover 2: Right Canopy Leaves -->
        <g class="tap-part pulse-target" data-part="leaf-right" style="cursor:pointer">
          <circle cx="510" cy="155" r="76" fill="#4aa458" stroke="#2f763c" stroke-width="5"/>
          <circle cx="565" cy="185" r="54" fill="#5cb868" stroke="#2f763c" stroke-width="4"/>
          <circle cx="455" cy="118" r="64" fill="#6bc974" stroke="#2f763c" stroke-width="4"/>
          <circle cx="510" cy="155" r="22" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>

        <!-- Interactive Cover 3: Bottom Moss Bush hiding the roots -->
        <g class="tap-part pulse-target" data-part="moss-root" style="cursor:pointer">
          <ellipse cx="300" cy="365" rx="92" ry="48" fill="#58b05c" stroke="#2e7239" stroke-width="5"/>
          <ellipse cx="500" cy="365" rx="92" ry="48" fill="#58b05c" stroke="#2e7239" stroke-width="5"/>
          <ellipse cx="400" cy="376" rx="110" ry="42" fill="#6dc46c" stroke="#2e7239" stroke-width="5"/>
          <circle cx="400" cy="365" r="22" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;

    slot.querySelectorAll<SVGGElement>('.tap-part').forEach((g) => {
      g.addEventListener('click', () => {
        const key = g.dataset.part!;
        if (cleared.has(key)) return;
        cleared.add(key);
        partsCleared += 1;
        audio.sfxPop(0.95 + partsCleared * 0.14);

        // Animate leaves/bushes parting smoothly aside
        if (key === 'leaf-left') {
          g.style.transition = 'transform 0.65s cubic-bezier(0.22,1,0.36,1), opacity 0.65s';
          g.style.transform = 'translate(-135px, -50px) rotate(-18deg)';
          g.style.opacity = '0.28';
          this.spawnSparkle(slot, 35, 32);
        } else if (key === 'leaf-right') {
          g.style.transition = 'transform 0.65s cubic-bezier(0.22,1,0.36,1), opacity 0.65s';
          g.style.transform = 'translate(135px, -50px) rotate(18deg)';
          g.style.opacity = '0.28';
          this.spawnSparkle(slot, 65, 32);
        } else {
          g.style.transition = 'transform 0.65s cubic-bezier(0.22,1,0.36,1), opacity 0.65s';
          g.style.transform = 'translate(0px, 75px) scale(0.85)';
          g.style.opacity = '0.18';
          this.spawnSparkle(slot, 50, 76);
        }
        g.classList.remove('pulse-target');

        if (partsCleared >= 3) {
          const glow = slot.querySelector('#mu-glow') as SVGGElement;
          glow.style.transition = 'opacity 0.6s ease';
          glow.setAttribute('opacity', '1');
          this.completeDiscovery(450);
        }
      });
    });
  }

  /** 水: Open wooden sluice gate -> water flows -> turns waterwheel -> fills pond -> Triceratops walks over to drink! */
  private buildShuiWheel(slot: HTMLElement) {
    let stage = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <!-- Upper wooden flume channel -->
          <rect x="40" y="130" width="235" height="44" rx="10" fill="#a86a35" stroke="#633a18" stroke-width="5"/>
          <rect x="46" y="142" width="200" height="22" rx="6" fill="#59c3ee"/>

          <!-- Animated flowing water stream (hidden until gate opens) -->
          <g id="shui-stream" opacity="0" style="transition: opacity 0.5s ease">
            <path d="M250 154 Q330 154 358 242 T480 356" fill="none" stroke="#53c5f3" stroke-width="34" stroke-linecap="round"/>
            <path d="M250 154 Q330 154 358 242 T480 356" fill="none" stroke="#c8f2ff" stroke-width="10" stroke-linecap="round" stroke-dasharray="18 22" class="water-dash-flow"/>
          </g>

          <!-- Stone pond on the right -->
          <ellipse cx="520" cy="368" rx="145" ry="52" fill="#8f979e" stroke="#596168" stroke-width="6"/>
          <ellipse id="shui-pond-water" cx="520" cy="368" rx="126" ry="38" fill="#4ec3f2" opacity="0.22" style="transition: opacity 0.9s ease"/>

          <!-- Wooden Waterwheel -->
          <g id="shui-wheel" transform="translate(345, 255)">
            <g id="shui-wheel-spin">
              <circle cx="0" cy="0" r="68" fill="none" stroke="#8b5526" stroke-width="12"/>
              <line x1="-68" y1="0" x2="68" y2="0" stroke="#a66833" stroke-width="10"/>
              <line x1="0" y1="-68" x2="0" y2="68" stroke="#a66833" stroke-width="10"/>
              <line x1="-48" y1="-48" x2="48" y2="48" stroke="#a66833" stroke-width="10"/>
              <line x1="-48" y1="48" x2="48" y2="-48" stroke="#a66833" stroke-width="10"/>
              <circle cx="0" cy="0" r="16" fill="#633a18"/>
            </g>
          </g>

          <!-- Interactive Wooden Sluice Gate -->
          <g id="shui-gate" class="pulse-target" style="cursor:pointer; transition: transform 0.65s cubic-bezier(0.22,1,0.36,1)">
            <rect x="234" y="102" width="28" height="94" rx="7" fill="#d48c46" stroke="#633a18" stroke-width="5"/>
            <circle cx="248" cy="116" r="14" fill="#ffe173" stroke="#8b5526" stroke-width="4"/>
            <circle cx="248" cy="148" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
          </g>
        </svg>
        <img id="shui-dino" class="stage-dino-actor" src="./assets/dinos/dino-triceratops.webp" alt="小三角龙"
          style="right: 3%; bottom: 14%; width: 22%; transform: scaleX(-1); transition: transform 1.2s ease, right 1.2s ease;" />
      </div>
    `;

    const gate = slot.querySelector('#shui-gate') as SVGGElement;
    gate.addEventListener('click', () => {
      if (stage > 0) return;
      stage = 1;
      audio.sfxPop(1.1);
      gate.classList.remove('pulse-target');
      gate.style.transform = 'translateY(-64px)';
      this.spawnSparkle(slot, 32, 30);

      const stream = slot.querySelector('#shui-stream') as SVGGElement;
      stream.setAttribute('opacity', '1');

      const wheelSpin = slot.querySelector('#shui-wheel-spin') as SVGGElement;
      wheelSpin.classList.add('spin-wheel');

      const t1 = window.setTimeout(() => {
        const pond = slot.querySelector('#shui-pond-water') as SVGEllipseElement;
        pond.setAttribute('opacity', '0.96');
        audio.sfxPop(1.3);
        const dino = slot.querySelector('#shui-dino') as HTMLImageElement;
        dino.style.right = '14%';
        dino.style.transform = 'scaleX(-1) rotate(-8deg)';
      }, 650);

      const t2 = window.setTimeout(() => {
        this.completeDiscovery(200);
      }, 1600);

      this.cleanupFns.push(() => {
        clearTimeout(t1);
        clearTimeout(t2);
      });
    });
  }

  /** 林: Tap two soil mounds to grow two side-by-side trees forming 林 */
  private buildLinGrove(slot: HTMLElement) {
    let planted = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <ellipse cx="400" cy="400" rx="310" ry="44" fill="#7fc167" opacity="0.72"/>
        <!-- Tree 1 (hidden scale 0 initially) -->
        <g id="lin-tree-1" transform="translate(275, 385) scale(0)" style="transition: transform 0.7s cubic-bezier(0.34,1.45,0.64,1)">
          <path d="M0 -240 L0 0" stroke="#7c4b23" stroke-width="24" stroke-linecap="round"/>
          <path d="M-85 -150 L85 -150" stroke="#7c4b23" stroke-width="20" stroke-linecap="round"/>
          <path d="M-4 -130 Q-50 -60 -90 -10" stroke="#8a5528" stroke-width="18" stroke-linecap="round" fill="none"/>
          <path d="M4 -130 Q45 -80 72 -50" stroke="#8a5528" stroke-width="18" stroke-linecap="round" fill="none"/>
          <circle cx="0" cy="-215" r="76" fill="#52b15f" stroke="#2f763c" stroke-width="5" opacity="0.9"/>
          <circle cx="-54" cy="-175" r="46" fill="#63c26e" opacity="0.9"/>
          <circle cx="54" cy="-175" r="46" fill="#63c26e" opacity="0.9"/>
        </g>
        <!-- Tree 2 -->
        <g id="lin-tree-2" transform="translate(525, 385) scale(0)" style="transition: transform 0.7s cubic-bezier(0.34,1.45,0.64,1)">
          <path d="M0 -240 L0 0" stroke="#7c4b23" stroke-width="24" stroke-linecap="round"/>
          <path d="M-85 -150 L85 -150" stroke="#7c4b23" stroke-width="20" stroke-linecap="round"/>
          <path d="M-4 -130 Q-50 -60 -90 -10" stroke="#8a5528" stroke-width="18" stroke-linecap="round" fill="none"/>
          <path d="M4 -130 Q50 -60 90 -10" stroke="#8a5528" stroke-width="18" stroke-linecap="round" fill="none"/>
          <circle cx="0" cy="-215" r="76" fill="#46a354" stroke="#2a6b35" stroke-width="5" opacity="0.9"/>
          <circle cx="-54" cy="-175" r="46" fill="#59b966" opacity="0.9"/>
          <circle cx="54" cy="-175" r="46" fill="#59b966" opacity="0.9"/>
        </g>

        <!-- Interactive Mound 1 -->
        <g class="tap-mound pulse-target" data-idx="1" style="cursor:pointer">
          <ellipse cx="275" cy="382" rx="64" ry="26" fill="#9e6d3d" stroke="#633f1e" stroke-width="4"/>
          <path d="M275 362 Q260 342 250 352 Q265 368 275 362 Q290 342 300 352 Q285 368 275 362" fill="#63c46b"/>
          <circle cx="275" cy="368" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>

        <!-- Interactive Mound 2 -->
        <g class="tap-mound pulse-target" data-idx="2" style="cursor:pointer">
          <ellipse cx="525" cy="382" rx="64" ry="26" fill="#9e6d3d" stroke="#633f1e" stroke-width="4"/>
          <path d="M525 362 Q510 342 500 352 Q515 368 525 362 Q540 342 550 352 Q535 368 525 362" fill="#63c46b"/>
          <circle cx="525" cy="368" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    slot.querySelectorAll<SVGGElement>('.tap-mound').forEach((m) => {
      m.addEventListener('click', () => {
        const idx = m.dataset.idx!;
        if (done.has(idx)) return;
        done.add(idx);
        planted += 1;
        audio.sfxPop(1 + planted * 0.16);
        m.classList.remove('pulse-target');
        const tree = slot.querySelector(`#lin-tree-${idx}`) as SVGGElement;
        const x = idx === '1' ? 275 : 525;
        tree.setAttribute('transform', `translate(${x}, 385) scale(1)`);
        this.spawnSparkle(slot, idx === '1' ? 34 : 66, 52);
        if (planted >= 2) this.completeDiscovery(650);
      });
    });
  }

  /** 草: Tap watering can -> sprinkles water -> green grass sprouts -> Diplodocus munches */
  private buildCaoSprout(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <ellipse cx="380" cy="400" rx="280" ry="42" fill="#a57644" opacity="0.65"/>
          <!-- Sprouting grass clumps -->
          <g id="cao-tufts" transform="translate(360, 395) scale(0.15)" style="transition: transform 0.65s cubic-bezier(0.34,1.4,0.64,1)">
            <path d="M-110 0 Q-125 -95 -150 -135 Q-90 -75 -70 0 Z" fill="#4cb55c" stroke="#2c7538" stroke-width="4"/>
            <path d="M-65 0 Q-55 -125 -35 -165 Q-15 -90 -20 0 Z" fill="#63c76c" stroke="#2c7538" stroke-width="4"/>
            <path d="M-10 0 Q10 -140 25 -175 Q45 -95 35 0 Z" fill="#52b860" stroke="#2c7538" stroke-width="4"/>
            <path d="M40 0 Q85 -115 125 -140 Q95 -65 75 0 Z" fill="#6fd176" stroke="#2c7538" stroke-width="4"/>
          </g>
          <!-- Water drops -->
          <g id="cao-drops" opacity="0" style="transition: opacity 0.3s">
            <circle cx="320" cy="240" r="8" fill="#5cc8f7"/>
            <circle cx="355" cy="275" r="9" fill="#5cc8f7"/>
            <circle cx="395" cy="255" r="8" fill="#5cc8f7"/>
            <circle cx="370" cy="310" r="10" fill="#5cc8f7"/>
          </g>
          <!-- Interactive Watering Can -->
          <g id="cao-can" class="pulse-target" transform="translate(220, 145)" style="cursor:pointer; transition: transform 0.45s ease">
            <rect x="-45" y="-32" width="90" height="68" rx="16" fill="#58b4e8" stroke="#286791" stroke-width="5"/>
            <path d="M45 -8 L108 -36 L114 -16 L45 14 Z" fill="#58b4e8" stroke="#286791" stroke-width="5"/>
            <path d="M-45 -18 Q-80 -18 -80 6 Q-80 30 -45 28" fill="none" stroke="#286791" stroke-width="8"/>
            <circle cx="0" cy="4" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
          </g>
        </svg>
        <img id="cao-dino" class="stage-dino-actor" src="./assets/dinos/dino-diplodocus.webp" alt="梁龙"
          style="right: 4%; bottom: 13%; width: 26%; transform: scaleX(-1); transition: transform 0.8s ease;" />
      </div>
    `;
    const can = slot.querySelector('#cao-can') as SVGGElement;
    const drops = slot.querySelector('#cao-drops') as SVGGElement;
    const tufts = slot.querySelector('#cao-tufts') as SVGGElement;
    const dino = slot.querySelector('#cao-dino') as HTMLImageElement;

    can.addEventListener('click', () => {
      if (taps >= 2) return;
      taps += 1;
      audio.sfxPop(1 + taps * 0.18);
      can.setAttribute('transform', 'translate(245, 155) rotate(24)');
      drops.setAttribute('opacity', '1');
      this.spawnSparkle(slot, 46, 68);
      tufts.setAttribute('transform', `translate(360, 395) scale(${taps === 1 ? 0.62 : 1.05})`);
      const t = window.setTimeout(() => {
        can.setAttribute('transform', 'translate(220, 145) rotate(0)');
        drops.setAttribute('opacity', '0');
      }, 500);
      this.cleanupFns.push(() => clearTimeout(t));
      if (taps >= 2) {
        can.classList.remove('pulse-target');
        dino.style.transform = 'scaleX(-1) rotate(-10deg) translateX(24px)';
        this.completeDiscovery(550);
      }
    });
  }

  /** 花: Tap bud 3 times -> petals unfold + butterflies flutter in */
  private buildHuaBloom(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <path d="M400 420 Q395 315 400 225" stroke="#47a454" stroke-width="16" stroke-linecap="round" fill="none"/>
        <path d="M398 340 Q325 310 305 275 Q365 280 398 320 Z" fill="#5bc066" stroke="#2f763c" stroke-width="4"/>
        <path d="M402 330 Q475 300 495 265 Q435 270 402 310 Z" fill="#5bc066" stroke="#2f763c" stroke-width="4"/>

        <!-- Petals blooming -->
        <g id="hua-petals" transform="translate(400, 200) scale(0.25)" style="transition: transform 0.6s cubic-bezier(0.34,1.45,0.64,1)">
          <ellipse cx="0" cy="-78" rx="44" ry="72" fill="#ff8fab" stroke="#c84b6e" stroke-width="5"/>
          <ellipse cx="74" cy="-24" rx="44" ry="72" transform="rotate(72 74 -24)" fill="#ff9eb8" stroke="#c84b6e" stroke-width="5"/>
          <ellipse cx="46" cy="64" rx="44" ry="72" transform="rotate(144 46 64)" fill="#ff8fab" stroke="#c84b6e" stroke-width="5"/>
          <ellipse cx="-46" cy="64" rx="44" ry="72" transform="rotate(216 -46 64)" fill="#ff9eb8" stroke="#c84b6e" stroke-width="5"/>
          <ellipse cx="-74" cy="-24" rx="44" ry="72" transform="rotate(288 -74 -24)" fill="#ff8fab" stroke="#c84b6e" stroke-width="5"/>
          <circle cx="0" cy="0" r="42" fill="#ffd866" stroke="#c98c1e" stroke-width="5"/>
        </g>

        <!-- Shy bud tap target -->
        <g id="hua-bud" class="pulse-target" style="cursor:pointer">
          <circle cx="400" cy="200" r="56" fill="#ff7d9e" opacity="0.22"/>
          <circle cx="400" cy="200" r="32" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>

        <!-- Cute butterfly appears on full bloom -->
        <g id="hua-butterfly" opacity="0" transform="translate(560, 125)" style="transition: opacity 0.6s, transform 0.8s">
          <ellipse cx="-18" cy="-10" rx="22" ry="16" fill="#ffd166" stroke="#b57c1c" stroke-width="3"/>
          <ellipse cx="18" cy="-10" rx="22" ry="16" fill="#ffd166" stroke="#b57c1c" stroke-width="3"/>
          <ellipse cx="-14" cy="12" rx="15" ry="12" fill="#ff9f68" stroke="#b57c1c" stroke-width="3"/>
          <ellipse cx="14" cy="12" rx="15" ry="12" fill="#ff9f68" stroke="#b57c1c" stroke-width="3"/>
          <rect x="-4" y="-18" width="8" height="36" rx="4" fill="#5e3a1f"/>
        </g>
      </svg>
    `;
    const bud = slot.querySelector('#hua-bud') as SVGGElement;
    const petals = slot.querySelector('#hua-petals') as SVGGElement;
    const bf = slot.querySelector('#hua-butterfly') as SVGGElement;
    bud.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(0.95 + taps * 0.16);
      const scale = [0.25, 0.58, 0.85, 1.08][taps];
      petals.setAttribute('transform', `translate(400, 200) scale(${scale})`);
      this.spawnSparkle(slot, 50, 42);
      if (taps >= 3) {
        bud.style.display = 'none';
        bf.setAttribute('opacity', '1');
        bf.setAttribute('transform', 'translate(530, 115) rotate(-12)');
        this.completeDiscovery(500);
      }
    });
  }

  /** 山: Part 3 clouds -> reveal 3 mountain peaks forming 山 + Pterosaur soars by */
  private buildShanPeaks(slot: HTMLElement) {
    let cleared = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <!-- Three iconic mountain peaks forming 山 -->
          <polygon points="150,385 240,185 330,385" fill="#7aa874" stroke="#476e45" stroke-width="6" stroke-linejoin="round"/>
          <polygon points="275,385 400,82 525,385" fill="#649668" stroke="#3c6040" stroke-width="6" stroke-linejoin="round"/>
          <polygon points="470,385 560,185 650,385" fill="#7aa874" stroke="#476e45" stroke-width="6" stroke-linejoin="round"/>
          <!-- Snow cap on middle peak -->
          <polygon points="400,82 356,188 386,172 402,190 424,174 444,188" fill="#fffdf8"/>

          <!-- Glowing 山 strokes overlay -->
          <g id="shan-glow" opacity="0" style="transition: opacity 0.6s">
            <path d="M400 102 L400 370" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <path d="M238 205 L238 370 L562 370" stroke="#ffe173" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <path d="M562 205 L562 375" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
          </g>

          <!-- 3 fluffy clouds to tap away -->
          <g class="tap-cloud pulse-target" data-c="1" style="cursor:pointer; transition: transform 0.65s, opacity 0.65s">
            <ellipse cx="240" cy="245" rx="95" ry="52" fill="#ffffff" stroke="#d5e7f2" stroke-width="4"/>
            <circle cx="240" cy="245" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
          </g>
          <g class="tap-cloud pulse-target" data-c="2" style="cursor:pointer; transition: transform 0.65s, opacity 0.65s">
            <ellipse cx="400" cy="175" rx="115" ry="60" fill="#ffffff" stroke="#d5e7f2" stroke-width="4"/>
            <circle cx="400" cy="175" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
          </g>
          <g class="tap-cloud pulse-target" data-c="3" style="cursor:pointer; transition: transform 0.65s, opacity 0.65s">
            <ellipse cx="560" cy="245" rx="95" ry="52" fill="#ffffff" stroke="#d5e7f2" stroke-width="4"/>
            <circle cx="560" cy="245" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
          </g>
        </svg>
        <img id="shan-ptero" class="stage-dino-actor" src="./assets/dinos/dino-pterosaur.webp" alt="翼龙"
          style="left: -22%; top: 8%; width: 20%; transition: left 1.4s ease;" />
      </div>
    `;
    slot.querySelectorAll<SVGGElement>('.tap-cloud').forEach((c) => {
      c.addEventListener('click', () => {
        const key = c.dataset.c!;
        if (done.has(key)) return;
        done.add(key);
        cleared += 1;
        audio.sfxPop(0.95 + cleared * 0.16);
        c.classList.remove('pulse-target');
        const dx = key === '1' ? -180 : key === '3' ? 180 : 0;
        c.style.transform = `translate(${dx}px, -110px)`;
        c.style.opacity = '0';
        this.spawnSparkle(slot, key === '1' ? 30 : key === '2' ? 50 : 70, 42);
        if (cleared >= 3) {
          slot.querySelector('#shan-glow')?.setAttribute('opacity', '1');
          const ptero = slot.querySelector('#shan-ptero') as HTMLImageElement;
          ptero.style.left = '68%';
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 石: Tap boulder under cliff overhang to crack open sparkling stone forming 石 */
  private buildShiRock(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Cliff overhang (厂 part of 石) -->
        <path d="M180 120 L620 120 L620 165 L300 165 L200 385 L150 385 L240 165 L180 165 Z" fill="#c87a57" stroke="#7d4329" stroke-width="6" stroke-linejoin="round"/>
        <!-- Round boulder beneath overhang (口 part of 石) -->
        <g id="shi-boulder" class="pulse-target" style="cursor:pointer; transition: transform 0.2s">
          <rect x="330" y="215" width="210" height="160" rx="34" fill="#9ea6ad" stroke="#5b6268" stroke-width="6"/>
          <path id="shi-crack" d="M390 235 L430 285 L405 335 L465 360" fill="none" stroke="#ffe173" stroke-width="6" stroke-linecap="round" opacity="0"/>
          <polygon id="shi-gem" points="435,250 475,295 435,340 395,295" fill="#7ce3ff" stroke="#2c8eb5" stroke-width="4" opacity="0" style="transition: opacity 0.5s"/>
          <circle cx="435" cy="295" r="28" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const boulder = slot.querySelector('#shi-boulder') as SVGGElement;
    const crack = slot.querySelector('#shi-crack') as SVGPathElement;
    const gem = slot.querySelector('#shi-gem') as SVGPolygonElement;
    boulder.addEventListener('click', () => {
      if (taps >= 2) return;
      taps += 1;
      audio.sfxPop(0.9 + taps * 0.22);
      boulder.style.transform = 'scale(0.95)';
      setTimeout(() => (boulder.style.transform = 'scale(1)'), 140);
      this.spawnSparkle(slot, 54, 62);
      if (taps === 1) {
        crack.setAttribute('opacity', '1');
      } else {
        boulder.classList.remove('pulse-target');
        gem.setAttribute('opacity', '1');
        this.completeDiscovery(450);
      }
    });
  }

  /** 火: Tap stacked wood logs to ignite dancing campfire flames forming 火 */
  private buildHuoCampfire(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Crossed firewood logs -->
        <g id="huo-logs" class="pulse-target" style="cursor:pointer">
          <rect x="255" y="330" width="290" height="36" rx="14" transform="rotate(10 400 348)" fill="#9c5e2c" stroke="#5b3214" stroke-width="5"/>
          <rect x="255" y="330" width="290" height="36" rx="14" transform="rotate(-10 400 348)" fill="#b36e36" stroke="#5b3214" stroke-width="5"/>
          <circle cx="400" cy="340" r="26" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
        <!-- Flames forming 火 silhouette -->
        <g id="huo-flames" transform="translate(400, 330) scale(0)" style="transition: transform 0.6s cubic-bezier(0.34,1.45,0.64,1)">
          <!-- Center tall flame (撇/捺 body) -->
          <path d="M0 -245 C65 -140 90 -55 0 0 C-90 -55 -65 -140 0 -245 Z" fill="#ff6a3d" stroke="#c83718" stroke-width="5"/>
          <path d="M0 -185 C38 -110 52 -45 0 0 C-52 -45 -38 -110 0 -185 Z" fill="#ffd24c"/>
          <!-- Left & right spark flames (点、撇) -->
          <path d="M-115 -145 C-88 -110 -80 -85 -105 -65 C-132 -85 -132 -115 -115 -145 Z" fill="#ff9f38" stroke="#c84c18" stroke-width="4"/>
          <path d="M115 -145 C132 -115 132 -85 105 -65 C80 -85 88 -110 115 -145 Z" fill="#ff9f38" stroke="#c84c18" stroke-width="4"/>
        </g>
      </svg>
    `;
    const logs = slot.querySelector('#huo-logs') as SVGGElement;
    const flames = slot.querySelector('#huo-flames') as SVGGElement;
    logs.addEventListener('click', () => {
      if (taps >= 2) return;
      taps += 1;
      audio.sfxPop(1 + taps * 0.2);
      flames.setAttribute('transform', `translate(400, 330) scale(${taps === 1 ? 0.55 : 1.05})`);
      this.spawnSparkle(slot, 50, 56);
      if (taps >= 2) {
        logs.classList.remove('pulse-target');
        flames.classList.add('flame-flicker');
        this.completeDiscovery(500);
      }
    });
  }

  /** 日: Part morning mist clouds to raise the golden sun forming 日 */
  private buildRiSunrise(slot: HTMLElement) {
    let cleared = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Golden Sun rising -->
        <g id="ri-sun" transform="translate(400, 290)" style="transition: transform 0.9s cubic-bezier(0.22,1,0.36,1)">
          <circle cx="0" cy="0" r="102" fill="#ffd954" stroke="#e59a1a" stroke-width="7"/>
          <circle cx="0" cy="0" r="78" fill="#ffe985"/>
          <!-- Inner sun-ray horizontal bar hinting at 日 -->
          <rect x="-56" y="-8" width="112" height="16" rx="8" fill="#f39c22" opacity="0.85"/>
          <!-- Rays -->
          <g stroke="#ffcb3b" stroke-width="10" stroke-linecap="round">
            <line x1="0" y1="-132" x2="0" y2="-116"/>
            <line x1="0" y1="116" x2="0" y2="132"/>
            <line x1="-132" y1="0" x2="-116" y2="0"/>
            <line x1="116" y1="0" x2="132" y2="0"/>
            <line x1="-94" y1="-94" x2="-82" y2="-82"/>
            <line x1="94" y1="-94" x2="82" y2="-82"/>
          </g>
        </g>
        <!-- Morning mist clouds -->
        <g class="tap-mist pulse-target" data-m="1" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <ellipse cx="320" cy="230" rx="125" ry="62" fill="#fff6eb" stroke="#e6d4c3" stroke-width="4"/>
          <circle cx="320" cy="230" r="24" fill="none" stroke="#f5a623" stroke-width="4" class="hint-ring"/>
        </g>
        <g class="tap-mist pulse-target" data-m="2" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <ellipse cx="480" cy="230" rx="125" ry="62" fill="#fff6eb" stroke="#e6d4c3" stroke-width="4"/>
          <circle cx="480" cy="230" r="24" fill="none" stroke="#f5a623" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const sun = slot.querySelector('#ri-sun') as SVGGElement;
    slot.querySelectorAll<SVGGElement>('.tap-mist').forEach((m) => {
      m.addEventListener('click', () => {
        const key = m.dataset.m!;
        if (done.has(key)) return;
        done.add(key);
        cleared += 1;
        audio.sfxPop(1 + cleared * 0.18);
        m.classList.remove('pulse-target');
        m.style.transform = `translate(${key === '1' ? -200 : 200}px, -40px)`;
        m.style.opacity = '0';
        this.spawnSparkle(slot, key === '1' ? 38 : 62, 48);
        if (cleared >= 2) {
          sun.setAttribute('transform', 'translate(400, 195)');
          this.completeDiscovery(600);
        }
      });
    });
  }

  /** 月: Tap twilight star cloud -> glowing crescent moon & fireflies appear */
  private buildYueMoon(slot: HTMLElement) {
    let opened = false;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Soft twilight sky dome -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#233666" opacity="0.88"/>
        <!-- Twinkling stars -->
        <g fill="#ffe885" opacity="0.85">
          <circle cx="150" cy="95" r="5"/>
          <circle cx="245" cy="140" r="4"/>
          <circle cx="620" cy="110" r="6"/>
          <circle cx="670" cy="210" r="4"/>
          <circle cx="180" cy="310" r="5"/>
        </g>
        <!-- Crescent Moon -->
        <g id="yue-moon" transform="translate(400, 215) scale(0.3)" opacity="0" style="transition: transform 0.8s cubic-bezier(0.34,1.4,0.64,1), opacity 0.7s">
          <path d="M40 -125 A125 125 0 1 0 40 125 A92 92 0 1 1 40 -125 Z" fill="#ffe570" stroke="#f0b630" stroke-width="6"/>
        </g>
        <!-- Star cloud veil -->
        <g id="yue-veil" class="pulse-target" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <ellipse cx="400" cy="220" rx="145" ry="74" fill="#465c96" stroke="#7892cc" stroke-width="5"/>
          <text x="400" y="232" text-anchor="middle" font-size="42">✨</text>
          <circle cx="400" cy="220" r="32" fill="none" stroke="#ffe570" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const veil = slot.querySelector('#yue-veil') as SVGGElement;
    const moon = slot.querySelector('#yue-moon') as SVGGElement;
    veil.addEventListener('click', () => {
      if (opened) return;
      opened = true;
      audio.sfxPop(1.2);
      veil.classList.remove('pulse-target');
      veil.style.transform = 'translate(180px, -90px)';
      veil.style.opacity = '0';
      moon.setAttribute('opacity', '1');
      moon.setAttribute('transform', 'translate(400, 215) scale(1.05)');
      this.spawnSparkle(slot, 50, 46);
      this.completeDiscovery(650);
    });
  }

  /** 鱼: Part swaying seaweeds -> cheerful pictograph fish swims out! */
  private buildYuFish(slot: HTMLElement) {
    let parted = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#3bb6d8" opacity="0.35"/>
        <!-- Cute Pictograph Fish swimming -->
        <g id="yu-fish" transform="translate(400, 235) scale(0.85)" style="transition: transform 0.8s cubic-bezier(0.34,1.4,0.64,1)">
          <!-- Tail -->
          <polygon points="95,0 165,-58 152,0 165,58" fill="#ff9e4f" stroke="#c45c1b" stroke-width="5" stroke-linejoin="round"/>
          <!-- Body -->
          <ellipse cx="-10" cy="0" rx="118" ry="74" fill="#ffb85c" stroke="#c45c1b" stroke-width="5"/>
          <!-- 田-like scale stripes on body -->
          <line x1="-55" y1="-65" x2="-55" y2="65" stroke="#e07b28" stroke-width="5"/>
          <line x1="15" y1="-68" x2="15" y2="68" stroke="#e07b28" stroke-width="5"/>
          <line x1="-95" y1="0" x2="75" y2="0" stroke="#e07b28" stroke-width="5"/>
          <!-- Eye & smile -->
          <circle cx="-78" cy="-16" r="11" fill="#2c241b"/>
          <circle cx="-81" cy="-20" r="4" fill="#ffffff"/>
          <path d="M-104 16 Q-88 28 -72 16" stroke="#7c3610" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
        <!-- Left seaweed -->
        <g class="tap-weed pulse-target" data-w="1" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <path d="M310 430 Q260 310 315 200 Q360 120 320 60 Q395 140 370 250 Q345 340 385 430 Z" fill="#3da36b" stroke="#226942" stroke-width="5"/>
          <circle cx="330" cy="240" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
        <!-- Right seaweed -->
        <g class="tap-weed pulse-target" data-w="2" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <path d="M475 430 Q525 310 470 200 Q425 120 465 60 Q390 140 415 250 Q440 340 400 430 Z" fill="#4cb87b" stroke="#226942" stroke-width="5"/>
          <circle cx="455" cy="240" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const fish = slot.querySelector('#yu-fish') as SVGGElement;
    slot.querySelectorAll<SVGGElement>('.tap-weed').forEach((w) => {
      w.addEventListener('click', () => {
        const key = w.dataset.w!;
        if (done.has(key)) return;
        done.add(key);
        parted += 1;
        audio.sfxPop(1 + parted * 0.18);
        w.classList.remove('pulse-target');
        w.style.transform = `translateX(${key === '1' ? -170 : 170}px) rotate(${key === '1' ? -16 : 16}deg)`;
        w.style.opacity = '0.25';
        this.spawnSparkle(slot, key === '1' ? 40 : 60, 52);
        if (parted >= 2) {
          fish.setAttribute('transform', 'translate(385, 220) scale(1.06)');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 虫: Lift fallen leaf on the beach -> adorable spotted beetle wiggles out */
  private buildChongBug(slot: HTMLElement) {
    let lifted = false;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Cute smiling beetle/caterpillar -->
        <g id="chong-bug" transform="translate(400, 265) scale(0.6)" style="transition: transform 0.7s cubic-bezier(0.34,1.45,0.64,1)">
          <ellipse cx="0" cy="24" rx="76" ry="56" fill="#ff6b6b" stroke="#9e2a2b" stroke-width="5"/>
          <line x1="0" y1="-32" x2="0" y2="80" stroke="#9e2a2b" stroke-width="5"/>
          <circle cx="-32" cy="14" r="11" fill="#3a2525"/>
          <circle cx="32" cy="14" r="11" fill="#3a2525"/>
          <circle cx="-26" cy="48" r="9" fill="#3a2525"/>
          <circle cx="26" cy="48" r="9" fill="#3a2525"/>
          <!-- Head -->
          <circle cx="0" cy="-42" r="38" fill="#463737" stroke="#221818" stroke-width="4"/>
          <circle cx="-14" cy="-48" r="7" fill="#ffffff"/>
          <circle cx="14" cy="-48" r="7" fill="#ffffff"/>
          <circle cx="-14" cy="-48" r="3.5" fill="#111"/>
          <circle cx="14" cy="-48" r="3.5" fill="#111"/>
          <path d="M-16 -74 Q-32 -106 -44 -96" stroke="#463737" stroke-width="5" fill="none" stroke-linecap="round"/>
          <path d="M16 -74 Q32 -106 44 -96" stroke="#463737" stroke-width="5" fill="none" stroke-linecap="round"/>
        </g>
        <!-- Fallen palm leaf cover -->
        <g id="chong-leaf" class="pulse-target" style="cursor:pointer; transition: transform 0.75s ease, opacity 0.75s">
          <path d="M235 280 Q320 140 555 215 Q470 365 235 280 Z" fill="#63b559" stroke="#2f6e2d" stroke-width="6"/>
          <path d="M250 276 Q395 245 535 220" stroke="#3b8336" stroke-width="5" fill="none"/>
          <circle cx="400" cy="250" r="28" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const leaf = slot.querySelector('#chong-leaf') as SVGGElement;
    const bug = slot.querySelector('#chong-bug') as SVGGElement;
    leaf.addEventListener('click', () => {
      if (lifted) return;
      lifted = true;
      audio.sfxPop(1.18);
      leaf.classList.remove('pulse-target');
      leaf.style.transform = 'translate(190px, -110px) rotate(28deg)';
      leaf.style.opacity = '0.2';
      bug.setAttribute('transform', 'translate(400, 245) scale(1.12)');
      this.spawnSparkle(slot, 50, 52);
      this.completeDiscovery(550);
    });
  }

  /** 鸟: Tap cozy treetop nest -> cheerful bird pops up and flaps wings */
  private buildNiaoBird(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Branch -->
        <path d="M120 340 Q400 315 680 350" stroke="#8a562c" stroke-width="24" stroke-linecap="round" fill="none"/>
        <!-- Cheerful bluebird -->
        <g id="niao-bird" transform="translate(400, 290) scale(0.35)" opacity="0" style="transition: transform 0.7s cubic-bezier(0.34,1.45,0.64,1), opacity 0.45s">
          <ellipse cx="0" cy="0" rx="68" ry="54" fill="#5bc2f0" stroke="#246e96" stroke-width="5"/>
          <circle cx="-46" cy="-42" r="38" fill="#5bc2f0" stroke="#246e96" stroke-width="5"/>
          <polygon points="-84,-44 -116,-34 -82,-24" fill="#ffb838" stroke="#b57010" stroke-width="4" stroke-linejoin="round"/>
          <circle cx="-58" cy="-48" r="8" fill="#1f252b"/>
          <circle cx="-60" cy="-51" r="3" fill="#fff"/>
          <!-- Wing -->
          <path d="M-10 -8 Q45 -68 92 -18 Q48 28 -10 12 Z" fill="#89d8fa" stroke="#246e96" stroke-width="5"/>
          <!-- Tail -->
          <polygon points="62,-4 115,-28 106,14" fill="#41a6d8" stroke="#246e96" stroke-width="4" stroke-linejoin="round"/>
        </g>
        <!-- Nest -->
        <g id="niao-nest" class="pulse-target" style="cursor:pointer">
          <path d="M275 280 Q400 390 525 280 Q460 308 400 308 Q340 308 275 280 Z" fill="#c78b4b" stroke="#754a1f" stroke-width="6"/>
          <ellipse cx="400" cy="285" rx="125" ry="26" fill="#a86f34" stroke="#754a1f" stroke-width="5"/>
          <circle cx="400" cy="292" r="26" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const nest = slot.querySelector('#niao-nest') as SVGGElement;
    const bird = slot.querySelector('#niao-bird') as SVGGElement;
    nest.addEventListener('click', () => {
      if (taps >= 2) return;
      taps += 1;
      audio.sfxPop(1.1 + taps * 0.2);
      bird.setAttribute('opacity', '1');
      if (taps === 1) {
        bird.setAttribute('transform', 'translate(400, 235) scale(0.85)');
      } else {
        nest.classList.remove('pulse-target');
        bird.setAttribute('transform', 'translate(400, 165) scale(1.15) rotate(-6)');
        this.completeDiscovery(550);
      }
      this.spawnSparkle(slot, 50, 45);
    });
  }

  /** 大: Feed 3 sweet fruits to T-Rex so it grows big and stretches wide into 大 */
  private buildDaGrow(slot: HTMLElement) {
    let fed = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <img id="da-dino" class="stage-dino-actor" src="./assets/dinos/dino-trex.webp" alt="霸王龙"
          style="left: 50%; bottom: 16%; width: 22%; transform: translateX(-50%) scale(0.68); transition: transform 0.65s cubic-bezier(0.34,1.45,0.64,1);" />
        <div class="fruit-tray">
          <button class="fruit-btn pulse-target" data-f="1">🍎</button>
          <button class="fruit-btn pulse-target" data-f="2">🍐</button>
          <button class="fruit-btn pulse-target" data-f="3">🍑</button>
        </div>
      </div>
    `;
    const dino = slot.querySelector('#da-dino') as HTMLImageElement;
    slot.querySelectorAll<HTMLButtonElement>('.fruit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        btn.disabled = true;
        btn.style.opacity = '0';
        btn.style.transform = 'translateY(-60px) scale(0.4)';
        fed += 1;
        audio.sfxPop(0.9 + fed * 0.16);
        const s = [0.68, 0.96, 1.24, 1.56][fed];
        dino.style.transform = `translateX(-50%) scale(${s})`;
        this.spawnSparkle(slot, 50, 48);
        if (fed >= 3) {
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 小: Gently tap spotted dino egg 3 times -> tiny cute baby dino hatches next to tall Diplodocus */
  private buildXiaoHatch(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <!-- Big Diplodocus on left for size contrast -->
        <img class="stage-dino-actor" src="./assets/dinos/dino-diplodocus.webp" alt="大梁龙"
          style="left: 12%; bottom: 14%; width: 34%;" />

        <!-- Tiny hatched baby Triceratops (hidden until egg hatches) -->
        <img id="xiao-baby" class="stage-dino-actor" src="./assets/dinos/dino-triceratops.webp" alt="小恐龙"
          style="right: 22%; bottom: 17%; width: 15%; opacity: 0; transform: scale(0.2); transition: opacity 0.5s, transform 0.65s cubic-bezier(0.34,1.5,0.64,1);" />

        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <g id="xiao-egg" class="pulse-target" transform="translate(565, 310)" style="cursor:pointer; transition: transform 0.25s, opacity 0.45s">
            <ellipse cx="0" cy="0" rx="52" ry="68" fill="#fff7e6" stroke="#b99768" stroke-width="6"/>
            <circle cx="-18" cy="-16" r="11" fill="#8ad0a2"/>
            <circle cx="18" cy="10" r="14" fill="#8ad0a2"/>
            <circle cx="-10" cy="30" r="8" fill="#8ad0a2"/>
            <path id="egg-crack" d="M-40 -4 L-16 10 L4 -12 L24 12 L42 -4" stroke="#7d582e" stroke-width="5" fill="none" opacity="0"/>
            <circle cx="0" cy="0" r="28" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
          </g>
        </svg>
      </div>
    `;
    const egg = slot.querySelector('#xiao-egg') as SVGGElement;
    const crack = slot.querySelector('#egg-crack') as SVGPathElement;
    const baby = slot.querySelector('#xiao-baby') as HTMLImageElement;

    egg.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(1 + taps * 0.18);
      egg.setAttribute('transform', `translate(565, 310) rotate(${taps % 2 === 0 ? 10 : -10})`);
      setTimeout(() => {
        if (taps < 3) egg.setAttribute('transform', 'translate(565, 310) rotate(0)');
      }, 180);
      this.spawnSparkle(slot, 70, 64);

      if (taps === 1) {
        crack.setAttribute('opacity', '0.55');
      } else if (taps === 2) {
        crack.setAttribute('opacity', '1');
      } else {
        egg.classList.remove('pulse-target');
        egg.style.opacity = '0';
        baby.style.opacity = '1';
        baby.style.transform = 'scale(1)';
        this.completeDiscovery(550);
      }
    });
  }

  public destroy() {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}
