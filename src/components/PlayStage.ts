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
      case 'yun-cloud':
        this.buildYunCloud(slot);
        break;
      case 'yu-rain':
        this.buildYuRain(slot);
        break;
      case 'feng-windmill':
        this.buildFengWindmill(slot);
        break;
      case 'tian-sky':
        this.buildTianSky(slot);
        break;
      case 'tu-soil':
        this.buildTuSoil(slot);
        break;
      case 'hong-apple':
        this.buildHongApple(slot);
        break;
      case 'huang-sunflower':
        this.buildHuangSunflower(slot);
        break;
      case 'lan-stream':
        this.buildLanStream(slot);
        break;
      case 'shang-climb':
        this.buildShangClimb(slot);
        break;
      case 'xia-slide':
        this.buildXiaSlide(slot);
        break;
      case 'ren-walk':
        this.buildRenWalk(slot);
        break;
      case 'kou-eat':
        this.buildKouEat(slot);
        break;
      case 'shou-handprint':
        this.buildShouHandprint(slot);
        break;
      case 'zu-footprint':
        this.buildZuFootprint(slot);
        break;
      case 'lai-wave':
        this.buildLaiWave(slot);
        break;
      case 'niu-horns':
        this.buildNiuHorns(slot);
        break;
      case 'yang-wool':
        this.buildYangWool(slot);
        break;
      case 'ma-gallop':
        this.buildMaGallop(slot);
        break;
      case 'duo-stars':
        this.buildDuoStars(slot);
        break;
      case 'shao-compare':
        this.buildShaoCompare(slot);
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
        <img id="shui-dino" class="stage-dino-actor" src="./assets/dinos/dino-huayangosaurus.webp" alt="太白华阳龙"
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
        <img id="cao-dino" class="stage-dino-actor" src="./assets/dinos/dino-mamenchisaurus.webp" alt="马门溪龙"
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
        <img id="shan-ptero" class="stage-dino-actor" src="./assets/dinos/dino-microraptor.webp" alt="四翼小盗龙"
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
        <defs>
          <radialGradient id="yue-moon-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fff4a8" stop-opacity="0.42"/>
            <stop offset="65%" stop-color="#ffe066" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#ffe066" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="yue-moon-fill" cx="32%" cy="30%" r="72%">
            <stop offset="0%" stop-color="#fff9c4"/>
            <stop offset="52%" stop-color="#ffe46b"/>
            <stop offset="100%" stop-color="#f5ba34"/>
          </radialGradient>
        </defs>
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#233666" opacity="0.88"/>
        <!-- Twinkling stars -->
        <g fill="#ffe885" opacity="0.88">
          <circle cx="150" cy="95" r="5"/>
          <circle cx="245" cy="140" r="4"/>
          <circle cx="620" cy="110" r="6"/>
          <circle cx="670" cy="210" r="4"/>
          <circle cx="180" cy="310" r="5"/>
          <circle cx="585" cy="325" r="4.5"/>
        </g>
        <!-- Plump Glowing Crescent Moon -->
        <g id="yue-moon" transform="translate(400, 220) scale(0.3)" opacity="0" style="transition: transform 0.8s cubic-bezier(0.34,1.4,0.64,1), opacity 0.7s">
          <circle cx="-12" cy="0" r="146" fill="url(#yue-moon-glow)"/>
          <path d="M86 -92 A112 112 0 1 0 86 92 A92 92 0 1 1 86 -92 Z" fill="url(#yue-moon-fill)" stroke="#e8a420" stroke-width="6" stroke-linejoin="round"/>
          <!-- Soft sunlit rim highlight -->
          <path d="M-24 -86 A94 94 0 0 0 -72 28" fill="none" stroke="#fffce0" stroke-width="8" stroke-linecap="round" opacity="0.65"/>
          <!-- Cute gentle moon craters -->
          <circle cx="-54" cy="-26" r="13" fill="#f0b02a" opacity="0.32"/>
          <circle cx="-38" cy="24" r="17" fill="#f0b02a" opacity="0.28"/>
          <circle cx="-58" cy="54" r="9" fill="#f0b02a" opacity="0.26"/>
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
      moon.setAttribute('transform', 'translate(400, 220) scale(1.05)');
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
        <img id="da-dino" class="stage-dino-actor" src="./assets/dinos/dino-zhuchengtyrannus.webp" alt="诸城暴龙"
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
        <img class="stage-dino-actor" src="./assets/dinos/dino-mamenchisaurus.webp" alt="马门溪龙"
          style="left: 12%; bottom: 14%; width: 34%;" />

        <!-- Tiny hatched baby Beibeilong (hidden until egg hatches) -->
        <img id="xiao-baby" class="stage-dino-actor" src="./assets/dinos/dino-beibeilong.webp" alt="中华贝贝龙"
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

  /** 云: Tap 3 floating mist puffs to gather them into a big curling storybook cloud forming 云 */
  private buildYunCloud(slot: HTMLElement) {
    let gathered = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Soft sky backdrop tint -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#74c0f0" opacity="0.28"/>
        <!-- Central fluffy smiling cloud that grows as mist puffs merge -->
        <g id="yun-big-cloud" transform="translate(400, 225) scale(0.35)" opacity="0.25" style="transition: transform 0.7s cubic-bezier(0.34,1.45,0.64,1), opacity 0.6s">
          <ellipse cx="-95" cy="18" rx="76" ry="56" fill="#ffffff" stroke="#b9def5" stroke-width="6"/>
          <ellipse cx="95" cy="18" rx="76" ry="56" fill="#ffffff" stroke="#b9def5" stroke-width="6"/>
          <ellipse cx="0" cy="-22" rx="108" ry="78" fill="#ffffff" stroke="#b9def5" stroke-width="6"/>
          <rect x="-112" y="-8" width="224" height="82" rx="36" fill="#ffffff"/>
          <!-- Cute rosy cheeks & smile -->
          <circle cx="-42" cy="8" r="7" fill="#3c4c63"/>
          <circle cx="42" cy="8" r="7" fill="#3c4c63"/>
          <circle cx="-64" cy="24" r="11" fill="#ffb8c8" opacity="0.65"/>
          <circle cx="64" cy="24" r="11" fill="#ffb8c8" opacity="0.65"/>
          <path d="M-16 20 Q0 36 16 20" stroke="#3c4c63" stroke-width="5" fill="none" stroke-linecap="round"/>
        </g>
        <!-- Glowing golden 云 swirl pictograph overlay -->
        <g id="yun-glow" opacity="0" style="transition: opacity 0.6s">
          <path d="M315 152 L485 152" stroke="#ffe173" stroke-width="12" stroke-linecap="round"/>
          <path d="M270 198 L530 198" stroke="#ffe173" stroke-width="12" stroke-linecap="round"/>
          <path d="M390 202 L326 286 L465 268" stroke="#ffe173" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="M448 242 L488 290" stroke="#ffe173" stroke-width="12" stroke-linecap="round"/>
        </g>
        <!-- 3 interactive mist puffs -->
        <g class="yun-puff pulse-target" data-p="1" style="cursor:pointer; transition: transform 0.65s ease, opacity 0.6s">
          <ellipse cx="170" cy="145" rx="68" ry="42" fill="#ffffff" stroke="#a6d5f2" stroke-width="5"/>
          <circle cx="170" cy="145" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
        <g class="yun-puff pulse-target" data-p="2" style="cursor:pointer; transition: transform 0.65s ease, opacity 0.6s">
          <ellipse cx="635" cy="155" rx="68" ry="42" fill="#ffffff" stroke="#a6d5f2" stroke-width="5"/>
          <circle cx="635" cy="155" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
        <g class="yun-puff pulse-target" data-p="3" style="cursor:pointer; transition: transform 0.65s ease, opacity 0.6s">
          <ellipse cx="400" cy="365" rx="74" ry="40" fill="#ffffff" stroke="#a6d5f2" stroke-width="5"/>
          <circle cx="400" cy="365" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const bigCloud = slot.querySelector('#yun-big-cloud') as SVGGElement;
    const glow = slot.querySelector('#yun-glow') as SVGGElement;
    slot.querySelectorAll<SVGGElement>('.yun-puff').forEach((puff) => {
      puff.addEventListener('click', () => {
        const key = puff.dataset.p!;
        if (done.has(key)) return;
        done.add(key);
        gathered += 1;
        audio.sfxPop(0.95 + gathered * 0.16);
        puff.classList.remove('pulse-target');
        const move = key === '1' ? 'translate(210px, 70px) scale(0.4)' : key === '2' ? 'translate(-210px, 65px) scale(0.4)' : 'translate(0px, -135px) scale(0.4)';
        puff.style.transform = move;
        puff.style.opacity = '0';
        const scales = [0.35, 0.62, 0.86, 1.12];
        bigCloud.setAttribute('opacity', gathered >= 3 ? '1' : '0.82');
        bigCloud.setAttribute('transform', `translate(400, 225) scale(${scales[gathered]})`);
        this.spawnSparkle(slot, 50, 48);
        if (gathered >= 3) {
          glow.setAttribute('opacity', '0.92');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 雨: Tap plump cloud 3 times -> sparkling rain droplets fall in symmetrical 雨 pattern & meadow flowers bloom */
  private buildYuRain(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Meadow ground -->
        <ellipse cx="400" cy="410" rx="320" ry="44" fill="#6dc068" opacity="0.82"/>
        <!-- Rain curtain lines & 4 iconic drops (雨) -->
        <g id="yu-drops-1" opacity="0" style="transition: opacity 0.45s, transform 0.6s">
          <path d="M295 225 Q282 252 295 268 Q308 252 295 225 Z" fill="#52c4f7" stroke="#2388b8" stroke-width="3"/>
          <path d="M505 225 Q492 252 505 268 Q518 252 505 225 Z" fill="#52c4f7" stroke="#2388b8" stroke-width="3"/>
        </g>
        <g id="yu-drops-2" opacity="0" style="transition: opacity 0.45s, transform 0.6s">
          <path d="M348 258 Q335 285 348 302 Q361 285 348 258 Z" fill="#69d2ff" stroke="#2388b8" stroke-width="3"/>
          <path d="M452 258 Q439 285 452 302 Q465 285 452 258 Z" fill="#69d2ff" stroke="#2388b8" stroke-width="3"/>
        </g>
        <g id="yu-drops-3" opacity="0" style="transition: opacity 0.45s">
          <path d="M295 305 Q282 332 295 348 Q308 332 295 305 Z" fill="#52c4f7" stroke="#2388b8" stroke-width="3"/>
          <path d="M505 305 Q492 332 505 348 Q518 332 505 305 Z" fill="#52c4f7" stroke="#2388b8" stroke-width="3"/>
          <line x1="400" y1="210" x2="400" y2="355" stroke="#85dcff" stroke-width="8" stroke-dasharray="14 14" stroke-linecap="round" class="water-dash-flow"/>
        </g>
        <!-- Blooming meadow flowers fed by rain -->
        <g id="yu-flowers" transform="translate(400, 395) scale(0.2)" opacity="0.2" style="transition: transform 0.65s cubic-bezier(0.34,1.45,0.64,1), opacity 0.5s">
          <circle cx="-130" cy="-12" r="20" fill="#ff94b2" stroke="#c84b6e" stroke-width="4"/>
          <circle cx="-130" cy="-12" r="8" fill="#ffe169"/>
          <circle cx="0" cy="-18" r="24" fill="#ffd166" stroke="#c98c1e" stroke-width="4"/>
          <circle cx="0" cy="-18" r="9" fill="#ff7d54"/>
          <circle cx="130" cy="-12" r="20" fill="#9c89ff" stroke="#5b47b8" stroke-width="4"/>
          <circle cx="130" cy="-12" r="8" fill="#ffe169"/>
        </g>
        <!-- Interactive plump rain cloud -->
        <g id="yu-cloud" class="pulse-target" transform="translate(400, 140)" style="cursor:pointer; transition: transform 0.22s ease">
          <ellipse cx="-95" cy="18" rx="68" ry="48" fill="#dcecf7" stroke="#6d9bbf" stroke-width="6"/>
          <ellipse cx="95" cy="18" rx="68" ry="48" fill="#dcecf7" stroke="#6d9bbf" stroke-width="6"/>
          <ellipse cx="0" cy="-14" rx="102" ry="68" fill="#e8f4fc" stroke="#6d9bbf" stroke-width="6"/>
          <rect x="-105" y="-4" width="210" height="70" rx="30" fill="#e8f4fc"/>
          <circle cx="0" cy="12" r="28" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const cloud = slot.querySelector('#yu-cloud') as SVGGElement;
    const flowers = slot.querySelector('#yu-flowers') as SVGGElement;
    cloud.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(1.0 + taps * 0.16);
      cloud.setAttribute('transform', 'translate(400, 152) scale(1.04, 0.92)');
      const t = window.setTimeout(() => {
        cloud.setAttribute('transform', 'translate(400, 140) scale(1)');
      }, 180);
      this.cleanupFns.push(() => clearTimeout(t));
      slot.querySelector(`#yu-drops-${taps}`)?.setAttribute('opacity', '1');
      const fScale = [0.2, 0.55, 0.85, 1.1][taps];
      flowers.setAttribute('opacity', '1');
      flowers.setAttribute('transform', `translate(400, 395) scale(${fScale})`);
      this.spawnSparkle(slot, 50, 58);
      if (taps >= 3) {
        cloud.classList.remove('pulse-target');
        this.completeDiscovery(550);
      }
    });
  }

  /** 风: Tap swirling breeze puffs twice -> ribbons dance & grassland windmill spins fast */
  private buildFengWindmill(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Rolling hill -->
        <ellipse cx="480" cy="420" rx="360" ry="75" fill="#77c368" opacity="0.86"/>
        <!-- Windmill tower -->
        <polygon points="445,395 478,195 542,195 575,395" fill="#fff4e0" stroke="#9e6d3d" stroke-width="6" stroke-linejoin="round"/>
        <rect x="492" y="325" width="36" height="68" rx="16" fill="#a86834" stroke="#633a18" stroke-width="5"/>
        <circle cx="510" cy="252" r="18" fill="#82ccf2" stroke="#9e6d3d" stroke-width="5"/>
        <!-- Windmill spinning blades -->
        <g transform="translate(510, 195)">
          <g id="feng-blades">
            <rect x="-14" y="-128" width="28" height="118" rx="12" fill="#f79256" stroke="#a64b1c" stroke-width="5"/>
            <rect x="-14" y="10" width="28" height="118" rx="12" fill="#ffd166" stroke="#a6721c" stroke-width="5"/>
            <rect x="-128" y="-14" width="118" height="28" rx="12" fill="#5cc2f2" stroke="#1e729c" stroke-width="5"/>
            <rect x="10" y="-14" width="118" height="28" rx="12" fill="#7ed975" stroke="#2c7a30" stroke-width="5"/>
            <circle cx="0" cy="0" r="22" fill="#fff6d6" stroke="#8a5220" stroke-width="5"/>
          </g>
        </g>
        <!-- Flying wind ribbons (visible on tap) -->
        <g id="feng-ribbons" opacity="0.25" style="transition: opacity 0.5s">
          <path d="M90 155 Q210 115 335 155 Q375 168 355 130" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round" stroke-dasharray="28 18" class="water-dash-flow"/>
          <path d="M75 235 Q220 200 360 230 Q405 242 385 275" fill="none" stroke="#dff5ff" stroke-width="11" stroke-linecap="round" stroke-dasharray="24 18" class="water-dash-flow"/>
          <path d="M120 305 Q245 275 365 300" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-dasharray="20 16" class="water-dash-flow"/>
        </g>
        <!-- Interactive Breeze Cloud on left -->
        <g id="feng-gust" class="pulse-target" transform="translate(215, 220)" style="cursor:pointer; transition: transform 0.35s ease">
          <circle cx="0" cy="0" r="66" fill="#e8f7ff" stroke="#5da8d8" stroke-width="6"/>
          <path d="M-32 -16 Q4 -26 24 -8 Q34 4 20 14" fill="none" stroke="#3b8cc4" stroke-width="7" stroke-linecap="round"/>
          <path d="M-36 12 Q8 2 34 16" fill="none" stroke="#5da8d8" stroke-width="7" stroke-linecap="round"/>
          <circle cx="0" cy="0" r="30" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const gust = slot.querySelector('#feng-gust') as SVGGElement;
    const blades = slot.querySelector('#feng-blades') as SVGGElement;
    const ribbons = slot.querySelector('#feng-ribbons') as SVGGElement;

    gust.addEventListener('click', () => {
      if (taps >= 2) return;
      taps += 1;
      audio.sfxPop(1.0 + taps * 0.2);
      gust.setAttribute('transform', 'translate(250, 220) scale(1.12)');
      const t = window.setTimeout(() => {
        gust.setAttribute('transform', 'translate(215, 220) scale(1)');
      }, 260);
      this.cleanupFns.push(() => clearTimeout(t));
      this.spawnSparkle(slot, 64, 42);
      if (taps === 1) {
        ribbons.setAttribute('opacity', '0.7');
        blades.style.transition = 'transform 0.9s ease';
        blades.style.transform = 'rotate(180deg)';
      } else {
        gust.classList.remove('pulse-target');
        ribbons.setAttribute('opacity', '1');
        blades.style.transform = '';
        blades.classList.add('spin-wheel');
        this.completeDiscovery(650);
      }
    });
  }

  /** 天: Part 2 mist curtains above a joyful outstretched figure (大) -> bright arch of sky (一) reveals 天 */
  private buildTianSky(slot: HTMLElement) {
    let parted = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Clear blue sky dome revealed above -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#64c0f4" opacity="0.32"/>
        <!-- Meadow -->
        <ellipse cx="400" cy="408" rx="300" ry="40" fill="#77c46a" opacity="0.8"/>
        <!-- High bright sky arch + radiant sunbeams (top 横 of 天) -->
        <g id="tian-arch" opacity="0.18" style="transition: opacity 0.65s ease">
          <path d="M175 112 Q400 58 625 112" stroke="#ffe173" stroke-width="26" stroke-linecap="round" fill="none"/>
          <circle cx="620" cy="96" r="36" fill="#ffd954" stroke="#e59a1a" stroke-width="5"/>
          <path d="M235 84 Q252 68 268 84" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/>
          <path d="M268 84 Q284 68 300 84" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/>
        </g>
        <!-- Joyful outstretched figure forming 大 below the sky -->
        <g id="tian-person">
          <circle cx="400" cy="180" r="34" fill="#ffd6a5" stroke="#8a5528" stroke-width="5"/>
          <circle cx="388" cy="175" r="4.5" fill="#3a2413"/>
          <circle cx="412" cy="175" r="4.5" fill="#3a2413"/>
          <path d="M390 192 Q400 202 410 192" stroke="#8a5528" stroke-width="4" fill="none" stroke-linecap="round"/>
          <!-- Outstretched arms (横) -->
          <path d="M278 242 L522 242" stroke="#ff8855" stroke-width="24" stroke-linecap="round"/>
          <!-- Torso & legs (撇 & 捺) -->
          <path d="M400 218 L400 292" stroke="#ff8855" stroke-width="26" stroke-linecap="round"/>
          <path d="M396 290 Q348 345 302 388" stroke="#4d88c8" stroke-width="24" stroke-linecap="round" fill="none"/>
          <path d="M404 290 Q452 345 498 388" stroke="#4d88c8" stroke-width="24" stroke-linecap="round" fill="none"/>
        </g>
        <!-- Glowing 天 overlay -->
        <g id="tian-glow" opacity="0" style="transition: opacity 0.6s">
          <path d="M250 112 L550 112" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
          <path d="M278 242 L522 242" stroke="#ffe173" stroke-width="12" stroke-linecap="round"/>
          <path d="M400 118 Q392 275 302 388" stroke="#ffe173" stroke-width="12" stroke-linecap="round" fill="none"/>
          <path d="M404 242 Q445 322 498 388" stroke="#ffe173" stroke-width="12" stroke-linecap="round" fill="none"/>
        </g>
        <!-- 2 mist curtains covering the sky overhead -->
        <g class="tian-mist pulse-target" data-m="1" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <ellipse cx="290" cy="112" rx="130" ry="56" fill="#eef6fc" stroke="#b8d6eb" stroke-width="5"/>
          <circle cx="290" cy="112" r="24" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
        <g class="tian-mist pulse-target" data-m="2" style="cursor:pointer; transition: transform 0.7s, opacity 0.7s">
          <ellipse cx="510" cy="112" rx="130" ry="56" fill="#eef6fc" stroke="#b8d6eb" stroke-width="5"/>
          <circle cx="510" cy="112" r="24" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const arch = slot.querySelector('#tian-arch') as SVGGElement;
    const glow = slot.querySelector('#tian-glow') as SVGGElement;
    slot.querySelectorAll<SVGGElement>('.tian-mist').forEach((m) => {
      m.addEventListener('click', () => {
        const key = m.dataset.m!;
        if (done.has(key)) return;
        done.add(key);
        parted += 1;
        audio.sfxPop(1 + parted * 0.18);
        m.classList.remove('pulse-target');
        m.style.transform = `translate(${key === '1' ? -220 : 220}px, -45px)`;
        m.style.opacity = '0';
        this.spawnSparkle(slot, key === '1' ? 35 : 65, 25);
        if (parted >= 2) {
          arch.setAttribute('opacity', '1');
          glow.setAttribute('opacity', '0.92');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 土: Tap earth layer 3 times -> soil mound rises with a sprout stem right through it forming 土 */
  private buildTuSoil(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Flat rich ground base (bottom long 横 of 土) -->
        <rect x="135" y="346" width="530" height="46" rx="22" fill="#9a6334" stroke="#5e3919" stroke-width="6"/>
        <!-- Rising soil hill + green sprout -->
        <g id="tu-mound" transform="translate(400, 350) scale(0.35)" style="transition: transform 0.6s cubic-bezier(0.34,1.45,0.64,1)">
          <path d="M-155 0 Q-125 -140 0 -150 Q125 -140 155 0 Z" fill="#b47942" stroke="#5e3919" stroke-width="6"/>
          <!-- Sprout growing straight up (竖) -->
          <path d="M0 -145 L0 -238" stroke="#47a854" stroke-width="14" stroke-linecap="round"/>
          <path d="M0 -215 Q-56 -248 -68 -204 Q-32 -184 0 -206 Z" fill="#63c76c" stroke="#2d7536" stroke-width="4"/>
          <path d="M0 -225 Q56 -258 68 -214 Q32 -194 0 -216 Z" fill="#63c76c" stroke="#2d7536" stroke-width="4"/>
        </g>
        <!-- Glowing 土 pictograph strokes -->
        <g id="tu-glow" opacity="0" style="transition: opacity 0.6s">
          <path d="M275 235 L525 235" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
          <path d="M400 120 L400 368" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
          <path d="M185 368 L615 368" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
        </g>
        <!-- Interactive tap zone with cute trowel -->
        <g id="tu-tap" class="pulse-target" style="cursor:pointer">
          <ellipse cx="400" cy="340" rx="125" ry="52" fill="#d1985c" opacity="0.22"/>
          <circle cx="400" cy="315" r="30" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const tap = slot.querySelector('#tu-tap') as SVGGElement;
    const mound = slot.querySelector('#tu-mound') as SVGGElement;
    const glow = slot.querySelector('#tu-glow') as SVGGElement;
    tap.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(0.95 + taps * 0.18);
      const s = [0.35, 0.64, 0.88, 1.08][taps];
      mound.setAttribute('transform', `translate(400, 350) scale(${s})`);
      this.spawnSparkle(slot, 50, 56);
      if (taps >= 3) {
        tap.style.display = 'none';
        glow.setAttribute('opacity', '0.95');
        this.completeDiscovery(550);
      }
    });
  }

  /** 红: Tap 3 pale apples on the orchard tree -> each ripens glossy bright crimson red! */
  private buildHongApple(slot: HTMLElement) {
    let painted = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Apple tree trunk & lush canopy -->
        <rect x="366" y="265" width="68" height="155" rx="16" fill="#8b5526" stroke="#573212" stroke-width="6"/>
        <circle cx="290" cy="185" r="105" fill="#54b362" stroke="#2d763a" stroke-width="6"/>
        <circle cx="510" cy="185" r="105" fill="#54b362" stroke="#2d763a" stroke-width="6"/>
        <circle cx="400" cy="130" r="118" fill="#64c470" stroke="#2d763a" stroke-width="6"/>
        <!-- 3 interactive apples -->
        ${[
          { id: '1', cx: 280, cy: 195 },
          { id: '2', cx: 405, cy: 130 },
          { id: '3', cx: 520, cy: 195 },
        ]
          .map(
            (a) => `
          <g class="hong-apple pulse-target" data-a="${a.id}" transform="translate(${a.cx}, ${a.cy})" style="cursor:pointer; transition: transform 0.45s cubic-bezier(0.34,1.5,0.64,1)">
            <path d="M0 -42 Q14 -60 28 -48 Q14 -34 0 -42 Z" fill="#3a9648" stroke="#23612d" stroke-width="3"/>
            <line x1="0" y1="-48" x2="0" y2="-32" stroke="#633a18" stroke-width="6" stroke-linecap="round"/>
            <circle class="apple-body" cx="0" cy="0" r="42" fill="#f7dfd8" stroke="#c99c92" stroke-width="5" style="transition: fill 0.45s, stroke 0.45s"/>
            <ellipse cx="-14" cy="-14" rx="10" ry="16" transform="rotate(-22 -14 -14)" fill="#ffffff" opacity="0.45"/>
            <circle cx="0" cy="0" r="24" fill="none" stroke="#ff5c5c" stroke-width="4" class="hint-ring"/>
          </g>
        `
          )
          .join('')}
      </svg>
    `;
    slot.querySelectorAll<SVGGElement>('.hong-apple').forEach((apple) => {
      apple.addEventListener('click', () => {
        const key = apple.dataset.a!;
        if (done.has(key)) return;
        done.add(key);
        painted += 1;
        audio.sfxPop(1 + painted * 0.16);
        apple.classList.remove('pulse-target');
        const body = apple.querySelector('.apple-body') as SVGCircleElement;
        body.setAttribute('fill', '#ef3b4a');
        body.setAttribute('stroke', '#9e1726');
        const ring = apple.querySelector('.hint-ring') as SVGCircleElement | null;
        if (ring) ring.style.display = 'none';
        const coords = key === '1' ? [280, 195] : key === '2' ? [405, 130] : [520, 195];
        apple.setAttribute('transform', `translate(${coords[0]}, ${coords[1]}) scale(1.18)`);
        this.spawnSparkle(slot, Math.round((coords[0] / 800) * 100), Math.round((coords[1] / 460) * 100));
        if (painted >= 3) {
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 黄: Tap sunflower center 3 times -> radiant golden-yellow petals unfold wide! */
  private buildHuangSunflower(slot: HTMLElement) {
    let taps = 0;
    const petalAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Stem & leaves -->
        <path d="M400 435 Q394 335 400 230" stroke="#48a352" stroke-width="18" stroke-linecap="round" fill="none"/>
        <path d="M398 355 Q318 320 296 284 Q362 290 398 334 Z" fill="#5fc269" stroke="#2f763c" stroke-width="5"/>
        <path d="M402 340 Q482 305 504 268 Q438 274 402 318 Z" fill="#5fc269" stroke="#2f763c" stroke-width="5"/>
        <!-- Golden Sunflower Petals -->
        <g id="huang-petals" transform="translate(400, 195) scale(0.28)" style="transition: transform 0.6s cubic-bezier(0.34,1.45,0.64,1)">
          ${petalAngles
            .map(
              (deg) => `
            <ellipse cx="0" cy="-98" rx="26" ry="58" transform="rotate(${deg})" fill="${deg % 60 === 0 ? '#ffd838' : '#ffbf24'}" stroke="#cc8510" stroke-width="4"/>
          `
            )
            .join('')}
        </g>
        <!-- Smiling sunflower face (tap target) -->
        <g id="huang-center" class="pulse-target" transform="translate(400, 195)" style="cursor:pointer">
          <circle cx="0" cy="0" r="64" fill="#8f5425" stroke="#593010" stroke-width="6"/>
          <circle cx="0" cy="0" r="50" fill="#a86832"/>
          <circle cx="-18" cy="-8" r="6.5" fill="#2e1808"/>
          <circle cx="18" cy="-8" r="6.5" fill="#2e1808"/>
          <path d="M-16 14 Q0 28 16 14" stroke="#2e1808" stroke-width="5" fill="none" stroke-linecap="round"/>
          <circle cx="0" cy="0" r="32" fill="none" stroke="#fff3a8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const center = slot.querySelector('#huang-center') as SVGGElement;
    const petals = slot.querySelector('#huang-petals') as SVGGElement;
    center.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(0.95 + taps * 0.18);
      const s = [0.28, 0.58, 0.86, 1.12][taps];
      petals.setAttribute('transform', `translate(400, 195) scale(${s}) rotate(${taps * 15})`);
      this.spawnSparkle(slot, 50, 40);
      if (taps >= 3) {
        center.classList.remove('pulse-target');
        const ring = center.querySelector('.hint-ring') as SVGCircleElement | null;
        if (ring) ring.style.display = 'none';
        this.completeDiscovery(550);
      }
    });
  }

  /** 蓝: Tap 3 sparkling blue magic pearls along a winding riverbed -> shimmering sky-blue stream flows! */
  private buildLanStream(slot: HTMLElement) {
    let lit = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Green valley banks -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#a6dc8c" opacity="0.55"/>
        <!-- Dry sandy riverbed -->
        <path d="M75 340 Q210 210 390 250 T725 140" fill="none" stroke="#e4cda3" stroke-width="92" stroke-linecap="round"/>
        <!-- Glowing sky-blue water stream (fills progressively) -->
        <path id="lan-water-1" d="M75 340 Q180 240 285 242" fill="none" stroke="#3aa8f2" stroke-width="74" stroke-linecap="round" opacity="0" style="transition: opacity 0.5s"/>
        <path id="lan-water-2" d="M270 242 Q370 248 485 228" fill="none" stroke="#2c98e8" stroke-width="74" stroke-linecap="round" opacity="0" style="transition: opacity 0.5s"/>
        <path id="lan-water-3" d="M475 230 Q600 205 725 140" fill="none" stroke="#3aa8f2" stroke-width="74" stroke-linecap="round" opacity="0" style="transition: opacity 0.5s"/>
        <!-- Animated sparkle stream dashes -->
        <path id="lan-sparkle-flow" d="M75 340 Q210 210 390 250 T725 140" fill="none" stroke="#cceeff" stroke-width="14" stroke-linecap="round" stroke-dasharray="22 26" class="water-dash-flow" opacity="0" style="transition: opacity 0.5s"/>
        <!-- 3 interactive blue water pearls -->
        ${[
          { id: '1', x: 185, y: 278 },
          { id: '2', x: 395, y: 244 },
          { id: '3', x: 615, y: 186 },
        ]
          .map(
            (p) => `
          <g class="lan-pearl pulse-target" data-idx="${p.id}" transform="translate(${p.x}, ${p.y})" style="cursor:pointer; transition: transform 0.45s, opacity 0.45s">
            <circle cx="0" cy="0" r="32" fill="#47b8ff" stroke="#1b6fb8" stroke-width="5"/>
            <circle cx="-10" cy="-10" r="9" fill="#d9f4ff"/>
            <circle cx="0" cy="0" r="24" fill="none" stroke="#ffffff" stroke-width="4" class="hint-ring"/>
          </g>
        `
          )
          .join('')}
      </svg>
    `;
    slot.querySelectorAll<SVGGElement>('.lan-pearl').forEach((pearl) => {
      pearl.addEventListener('click', () => {
        const idx = pearl.dataset.idx!;
        if (done.has(idx)) return;
        done.add(idx);
        lit += 1;
        audio.sfxPop(0.95 + lit * 0.18);
        pearl.classList.remove('pulse-target');
        pearl.style.opacity = '0';
        slot.querySelector(`#lan-water-${idx}`)?.setAttribute('opacity', '1');
        const px = idx === '1' ? 23 : idx === '2' ? 49 : 77;
        const py = idx === '1' ? 60 : idx === '2' ? 53 : 40;
        this.spawnSparkle(slot, px, py);
        if (lit >= 3) {
          slot.querySelector('#lan-sparkle-flow')?.setAttribute('opacity', '0.95');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 上: Tap ascending hill steps 1 -> 2 -> 3 so little Triceratops hops UP to the summit forming 上 */
  private buildShangClimb(slot: HTMLElement) {
    let step = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <!-- Ascending 3-tier rainbow hill steps -->
          <rect x="90" y="340" width="620" height="58" rx="18" fill="#82c972" stroke="#45853b" stroke-width="5"/>
          <rect x="255" y="255" width="440" height="86" rx="18" fill="#6dc068" stroke="#3c7a35" stroke-width="5"/>
          <rect x="435" y="165" width="250" height="92" rx="18" fill="#58b35c" stroke="#2f6e30" stroke-width="5"/>
          <!-- Golden star flag at top -->
          <line x1="620" y1="72" x2="620" y2="168" stroke="#9e632b" stroke-width="8" stroke-linecap="round"/>
          <polygon points="620,76 680,98 620,120" fill="#ffd166" stroke="#c78314" stroke-width="4"/>
          <!-- Glowing 上 direction indicator on completion -->
          <g id="shang-glow" opacity="0" style="transition: opacity 0.6s">
            <path d="M180 285 L310 285" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <path d="M245 140 L245 285" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <path d="M245 208 L295 208" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <polygon points="245,112 222,150 268,150" fill="#ffe173"/>
          </g>
          <!-- Interactive step pads -->
          <g id="shang-pad-1" class="pulse-target" style="cursor:pointer">
            <ellipse cx="345" cy="255" rx="46" ry="18" fill="#ffe89e" stroke="#d4901a" stroke-width="4"/>
            <circle cx="345" cy="240" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
          </g>
          <g id="shang-pad-2" opacity="0.35" style="cursor:pointer">
            <ellipse cx="520" cy="165" rx="48" ry="18" fill="#ffe89e" stroke="#d4901a" stroke-width="4"/>
            <circle cx="520" cy="150" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring" style="display:none"/>
          </g>
        </svg>
        <img id="shang-dino" class="stage-dino-actor" src="./assets/dinos/dino-sinosauropteryx.webp" alt="中华龙鸟"
          style="left: 11%; bottom: 21%; width: 20%; transition: left 0.6s cubic-bezier(0.34,1.35,0.64,1), bottom 0.6s cubic-bezier(0.34,1.35,0.64,1);" />
      </div>
    `;
    const dino = slot.querySelector('#shang-dino') as HTMLImageElement;
    const pad1 = slot.querySelector('#shang-pad-1') as SVGGElement;
    const pad2 = slot.querySelector('#shang-pad-2') as SVGGElement;
    const glow = slot.querySelector('#shang-glow') as SVGGElement;

    pad1.addEventListener('click', () => {
      if (step !== 0) return;
      step = 1;
      audio.sfxPop(1.1);
      pad1.classList.remove('pulse-target');
      pad1.setAttribute('opacity', '0.25');
      dino.style.left = '34%';
      dino.style.bottom = '41%';
      this.spawnSparkle(slot, 43, 52);
      pad2.setAttribute('opacity', '1');
      pad2.classList.add('pulse-target');
      const ring2 = pad2.querySelector('.hint-ring') as SVGCircleElement | null;
      if (ring2) ring2.style.display = '';
    });

    pad2.addEventListener('click', () => {
      if (step !== 1) return;
      step = 2;
      audio.sfxPop(1.32);
      pad2.classList.remove('pulse-target');
      pad2.setAttribute('opacity', '0.25');
      dino.style.left = '56%';
      dino.style.bottom = '61%';
      this.spawnSparkle(slot, 65, 34);
      glow.setAttribute('opacity', '1');
      this.completeDiscovery(600);
    });
  }

  /** 下: Tap rainbow slide twice -> cheerful dino swooshes all the way DOWN to the flower cushion forming 下 */
  private buildXiaSlide(slot: HTMLElement) {
    let stage = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <!-- High platform on left -->
          <rect x="88" y="148" width="160" height="24" rx="10" fill="#d98a4a" stroke="#854b1c" stroke-width="5"/>
          <line x1="115" y1="172" x2="115" y2="390" stroke="#9e5d28" stroke-width="14" stroke-linecap="round"/>
          <line x1="222" y1="172" x2="222" y2="390" stroke="#9e5d28" stroke-width="14" stroke-linecap="round"/>
          <!-- Colorful rainbow curved slide -->
          <path d="M238 160 Q385 190 480 295 T620 370" fill="none" stroke="#ff7a98" stroke-width="38" stroke-linecap="round"/>
          <path d="M238 160 Q385 190 480 295 T620 370" fill="none" stroke="#ffd85a" stroke-width="22" stroke-linecap="round"/>
          <path d="M238 160 Q385 190 480 295 T620 370" fill="none" stroke="#68d2ff" stroke-width="10" stroke-linecap="round"/>
          <!-- Soft flower cushion at bottom -->
          <ellipse cx="645" cy="390" rx="105" ry="34" fill="#7dd170" stroke="#3c8a3a" stroke-width="5"/>
          <!-- Glowing 下 downward pictograph indicator -->
          <g id="xia-glow" opacity="0" style="transition: opacity 0.6s">
            <path d="M510 105 L660 105" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <path d="M585 105 L585 245" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <path d="M590 165 L638 195" stroke="#ffe173" stroke-width="14" stroke-linecap="round"/>
            <polygon points="585,274 562,236 608,236" fill="#ffe173"/>
          </g>
          <!-- Interactive tap target on slide -->
          <g id="xia-slide-btn" class="pulse-target" style="cursor:pointer">
            <circle cx="430" cy="255" r="46" fill="#ffffff" opacity="0.22"/>
            <circle cx="430" cy="255" r="28" fill="none" stroke="#fff6b8" stroke-width="5" class="hint-ring"/>
          </g>
        </svg>
        <img id="xia-dino" class="stage-dino-actor" src="./assets/dinos/dino-shantungosaurus.webp" alt="巨型山东龙"
          style="left: 11%; bottom: 64%; width: 20%; transition: left 0.75s cubic-bezier(0.22,1,0.36,1), bottom 0.75s cubic-bezier(0.22,1,0.36,1), transform 0.5s ease;" />
      </div>
    `;
    const btn = slot.querySelector('#xia-slide-btn') as SVGGElement;
    const dino = slot.querySelector('#xia-dino') as HTMLImageElement;
    const glow = slot.querySelector('#xia-glow') as SVGGElement;

    btn.addEventListener('click', () => {
      if (stage >= 2) return;
      stage += 1;
      audio.sfxPop(1.0 + stage * 0.2);
      if (stage === 1) {
        dino.style.left = '41%';
        dino.style.bottom = '41%';
        dino.style.transform = 'rotate(16deg)';
        this.spawnSparkle(slot, 50, 52);
      } else {
        btn.classList.remove('pulse-target');
        btn.style.display = 'none';
        dino.style.left = '70%';
        dino.style.bottom = '15%';
        dino.style.transform = 'rotate(0deg)';
        this.spawnSparkle(slot, 78, 76);
        glow.setAttribute('opacity', '1');
        this.completeDiscovery(600);
      }
    });
  }

  /** 人: Tap 2 glowing stepping stones -> cheerful explorer strides forward revealing two legs forming 人 */
  private buildRenWalk(slot: HTMLElement) {
    let steps = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Warm tribal trail -->
        <ellipse cx="400" cy="396" rx="330" ry="46" fill="#d9b17c" opacity="0.72"/>
        <!-- Cheerful walking explorer silhouette forming 人 -->
        <g id="ren-walker" transform="translate(230, 235)" style="transition: transform 0.75s cubic-bezier(0.34,1.3,0.64,1)">
          <!-- Head -->
          <circle cx="0" cy="-118" r="38" fill="#ffd9a8" stroke="#7c4b23" stroke-width="5"/>
          <circle cx="14" cy="-124" r="5.5" fill="#3a2413"/>
          <path d="M6 -104 Q18 -96 26 -106" stroke="#7c4b23" stroke-width="4" fill="none" stroke-linecap="round"/>
          <!-- Leaf explorer hat -->
          <path d="M-36 -136 Q0 -174 38 -136 Z" fill="#54b362" stroke="#2f7039" stroke-width="5"/>
          <!-- Striding body & two supporting legs (撇 & 捺 = 人) -->
          <path d="M0 -80 Q-16 32 -88 142" stroke="#d97236" stroke-width="30" stroke-linecap="round" fill="none"/>
          <path d="M-6 8 Q40 82 92 142" stroke="#b85424" stroke-width="30" stroke-linecap="round" fill="none"/>
          <!-- Glowing 人 outline appears on final step -->
          <g id="ren-glow" opacity="0" style="transition: opacity 0.6s">
            <path d="M0 -72 Q-16 32 -88 142" stroke="#ffe173" stroke-width="14" stroke-linecap="round" fill="none"/>
            <path d="M-6 8 Q40 82 92 142" stroke="#ffe173" stroke-width="14" stroke-linecap="round" fill="none"/>
          </g>
        </g>
        <!-- 2 interactive stepping stones -->
        <g class="ren-stone pulse-target" data-s="1" style="cursor:pointer">
          <ellipse cx="400" cy="382" rx="54" ry="22" fill="#fff2cf" stroke="#b58342" stroke-width="5"/>
          <circle cx="400" cy="382" r="22" fill="none" stroke="#ffae38" stroke-width="4" class="hint-ring"/>
        </g>
        <g class="ren-stone pulse-target" data-s="2" style="cursor:pointer">
          <ellipse cx="565" cy="382" rx="54" ry="22" fill="#fff2cf" stroke="#b58342" stroke-width="5"/>
          <circle cx="565" cy="382" r="22" fill="none" stroke="#ffae38" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const walker = slot.querySelector('#ren-walker') as SVGGElement;
    const glow = slot.querySelector('#ren-glow') as SVGGElement;
    slot.querySelectorAll<SVGGElement>('.ren-stone').forEach((st) => {
      st.addEventListener('click', () => {
        const key = st.dataset.s!;
        if (done.has(key)) return;
        done.add(key);
        steps += 1;
        audio.sfxPop(1 + steps * 0.18);
        st.classList.remove('pulse-target');
        st.setAttribute('opacity', '0.4');
        walker.setAttribute('transform', `translate(${steps === 1 ? 395 : 465}, 235)`);
        this.spawnSparkle(slot, steps === 1 ? 50 : 62, 62);
        if (steps >= 2) {
          glow.setAttribute('opacity', '1');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 口: Feed 3 sweet berries into a smiling cute dino face whose open square mouth lights up as 口! */
  private buildKouEat(slot: HTMLElement) {
    let eaten = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <!-- Cute friendly dino face -->
          <ellipse cx="400" cy="268" rx="185" ry="152" fill="#77c772" stroke="#3c7d3c" stroke-width="7"/>
          <!-- Cute crest bumps -->
          <circle cx="325" cy="126" r="24" fill="#ffb84d" stroke="#b56c18" stroke-width="5"/>
          <circle cx="400" cy="112" r="28" fill="#ffb84d" stroke="#b56c18" stroke-width="5"/>
          <circle cx="475" cy="126" r="24" fill="#ffb84d" stroke="#b56c18" stroke-width="5"/>
          <!-- Bright happy eyes -->
          <circle cx="326" cy="212" r="18" fill="#2c241b"/>
          <circle cx="321" cy="206" r="6" fill="#ffffff"/>
          <circle cx="474" cy="212" r="18" fill="#2c241b"/>
          <circle cx="469" cy="206" r="6" fill="#ffffff"/>
          <!-- Rosy cheeks -->
          <ellipse cx="272" cy="252" rx="24" ry="14" fill="#ff9eb5" opacity="0.72"/>
          <ellipse cx="528" cy="252" rx="24" ry="14" fill="#ff9eb5" opacity="0.72"/>
          <!-- Rounded square open mouth forming 口! -->
          <g id="kou-mouth" transform="translate(400, 305) scale(0.85)" style="transition: transform 0.35s cubic-bezier(0.34,1.5,0.64,1)">
            <rect x="-78" y="-54" width="156" height="108" rx="22" fill="#c93b4b" stroke="#6e1622" stroke-width="8"/>
            <ellipse cx="0" cy="26" rx="52" ry="22" fill="#ff8496"/>
            <rect id="kou-glow" x="-78" y="-54" width="156" height="108" rx="22" fill="none" stroke="#ffe173" stroke-width="12" opacity="0" style="transition: opacity 0.5s"/>
          </g>
        </svg>
        <div class="fruit-tray" style="top: 8%;">
          <button class="fruit-btn pulse-target" data-b="1">🍓</button>
          <button class="fruit-btn pulse-target" data-b="2">🍇</button>
          <button class="fruit-btn pulse-target" data-b="3">🍊</button>
        </div>
      </div>
    `;
    const mouth = slot.querySelector('#kou-mouth') as SVGGElement;
    const glow = slot.querySelector('#kou-glow') as SVGRectElement;
    slot.querySelectorAll<HTMLButtonElement>('.fruit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        btn.disabled = true;
        btn.style.opacity = '0';
        btn.style.transform = 'translateY(115px) scale(0.3)';
        eaten += 1;
        audio.sfxPop(0.95 + eaten * 0.18);
        mouth.setAttribute('transform', 'translate(400, 305) scale(1.16)');
        const t = window.setTimeout(() => {
          mouth.setAttribute('transform', `translate(400, 305) scale(${eaten >= 3 ? 1.06 : 0.92})`);
        }, 260);
        this.cleanupFns.push(() => clearTimeout(t));
        this.spawnSparkle(slot, 50, 65);
        if (eaten >= 3) {
          glow.setAttribute('opacity', '1');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 手: Tap tribal clay tablet 3 times -> colorful five-fingered handprint stamps vividly forming 手 */
  private buildShouHandprint(slot: HTMLElement) {
    let taps = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Warm tribal sandstone tablet -->
        <rect x="200" y="42" width="400" height="376" rx="44" fill="#f5e2c4" stroke="#b38352" stroke-width="8"/>
        <rect x="224" y="66" width="352" height="328" rx="30" fill="#fbf0dc" stroke="#d9b489" stroke-width="4" stroke-dasharray="12 10"/>
        <!-- Handprint stamp (reveals across 3 joyful presses) -->
        <g id="shou-print" transform="translate(400, 245) scale(0.35)" opacity="0.2" style="transition: transform 0.55s cubic-bezier(0.34,1.45,0.64,1), opacity 0.45s">
          <!-- Palm -->
          <rect x="-56" y="-26" width="112" height="104" rx="42" fill="#f27a44" stroke="#a64319" stroke-width="5"/>
          <!-- Five spread fingers -->
          <rect x="-102" y="-12" width="32" height="72" rx="16" transform="rotate(-38 -86 24)" fill="#f27a44" stroke="#a64319" stroke-width="5"/>
          <rect x="-60" y="-114" width="28" height="94" rx="14" transform="rotate(-12 -46 -67)" fill="#ff9452" stroke="#a64319" stroke-width="5"/>
          <rect x="-15" y="-134" width="30" height="112" rx="15" fill="#ff9452" stroke="#a64319" stroke-width="5"/>
          <rect x="30" y="-114" width="28" height="94" rx="14" transform="rotate(12 44 -67)" fill="#ff9452" stroke="#a64319" stroke-width="5"/>
          <rect x="66" y="-76" width="26" height="78" rx="13" transform="rotate(26 79 -37)" fill="#f27a44" stroke="#a64319" stroke-width="5"/>
          <!-- Wrist hook hint -->
          <path d="M0 72 L0 128 Q0 144 -20 138" stroke="#f27a44" stroke-width="22" stroke-linecap="round" fill="none"/>
        </g>
        <!-- Glowing 手 strokes overlay -->
        <g id="shou-glow" opacity="0" style="transition: opacity 0.6s">
          <path d="M465 132 Q405 148 335 154" stroke="#ffe173" stroke-width="12" stroke-linecap="round" fill="none"/>
          <path d="M312 204 L488 204" stroke="#ffe173" stroke-width="12" stroke-linecap="round"/>
          <path d="M292 258 L508 258" stroke="#ffe173" stroke-width="12" stroke-linecap="round"/>
          <path d="M400 148 L400 354 Q400 376 368 362" stroke="#ffe173" stroke-width="12" stroke-linecap="round" fill="none"/>
        </g>
        <!-- Tap target on tablet -->
        <g id="shou-tap" class="pulse-target" style="cursor:pointer">
          <circle cx="400" cy="238" r="95" fill="#f27a44" opacity="0.1"/>
          <circle cx="400" cy="238" r="34" fill="none" stroke="#ff9452" stroke-width="5" class="hint-ring"/>
        </g>
      </svg>
    `;
    const tap = slot.querySelector('#shou-tap') as SVGGElement;
    const print = slot.querySelector('#shou-print') as SVGGElement;
    const glow = slot.querySelector('#shou-glow') as SVGGElement;

    tap.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(0.95 + taps * 0.18);
      const s = [0.35, 0.68, 0.92, 1.06][taps];
      print.setAttribute('opacity', taps >= 2 ? '0.96' : '0.68');
      print.setAttribute('transform', `translate(400, 245) scale(${s})`);
      this.spawnSparkle(slot, 50, 52);
      if (taps >= 3) {
        tap.style.display = 'none';
        glow.setAttribute('opacity', '0.95');
        this.completeDiscovery(550);
      }
    });
  }

  /** 足: Tap 3 glowing sand rings -> golden explorer footprints stamp along the path forming 足 */
  private buildZuFootprint(slot: HTMLElement) {
    let stamped = 0;
    const done = new Set<string>();
    const prints = [
      { id: '1', x: 210, y: 315, rot: -16 },
      { id: '2', x: 400, y: 235, rot: 12 },
      { id: '3', x: 590, y: 165, rot: -10 },
    ];
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Warm sandy beach / tribal path -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#f4dbb0" opacity="0.88"/>
        <path d="M90 360 Q320 265 690 125" fill="none" stroke="#e2be86" stroke-width="110" stroke-linecap="round" opacity="0.65"/>
        <!-- 3 Footprint slots -->
        ${prints
          .map(
            (p) => `
          <g class="zu-spot pulse-target" data-idx="${p.id}" transform="translate(${p.x}, ${p.y}) rotate(${p.rot})" style="cursor:pointer">
            <!-- Stamped cute footprint (hidden until tapped) -->
            <g class="zu-print-mark" opacity="0" style="transition: opacity 0.45s, transform 0.5s">
              <ellipse cx="0" cy="14" rx="28" ry="42" fill="#c77e38" stroke="#7d4a1b" stroke-width="4"/>
              <circle cx="-26" cy="-36" r="10" fill="#c77e38" stroke="#7d4a1b" stroke-width="3"/>
              <circle cx="-8" cy="-46" r="11" fill="#c77e38" stroke="#7d4a1b" stroke-width="3"/>
              <circle cx="12" cy="-42" r="10" fill="#c77e38" stroke="#7d4a1b" stroke-width="3"/>
              <circle cx="28" cy="-30" r="8" fill="#c77e38" stroke="#7d4a1b" stroke-width="3"/>
            </g>
            <!-- Target glow ring -->
            <circle class="zu-ring-bg" cx="0" cy="0" r="46" fill="#fff7dc" opacity="0.45"/>
            <circle cx="0" cy="0" r="28" fill="none" stroke="#e89424" stroke-width="5" class="hint-ring"/>
          </g>
        `
          )
          .join('')}
      </svg>
    `;
    slot.querySelectorAll<SVGGElement>('.zu-spot').forEach((spot) => {
      spot.addEventListener('click', () => {
        const idx = spot.dataset.idx!;
        if (done.has(idx)) return;
        done.add(idx);
        stamped += 1;
        audio.sfxPop(0.95 + stamped * 0.18);
        spot.classList.remove('pulse-target');
        spot.querySelector('.zu-print-mark')?.setAttribute('opacity', '1');
        const bg = spot.querySelector('.zu-ring-bg') as SVGCircleElement | null;
        const ring = spot.querySelector('.hint-ring') as SVGCircleElement | null;
        if (bg) bg.style.display = 'none';
        if (ring) ring.style.display = 'none';
        const px = idx === '1' ? 26 : idx === '2' ? 50 : 74;
        const py = idx === '1' ? 68 : idx === '2' ? 51 : 36;
        this.spawnSparkle(slot, px, py);
        if (stamped >= 3) {
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 来: Tap waving beckoning hand 3 times -> distant dino buddies run eagerly closer ("快来!") */
  private buildLaiWave(slot: HTMLElement) {
    let waves = 0;
    slot.innerHTML = `
      <div class="shui-scene-box">
        <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
          <!-- Meadow clearing -->
          <ellipse cx="400" cy="395" rx="340" ry="50" fill="#82c96d" opacity="0.72"/>
          <!-- Motion trails behind running dinos -->
          <g id="lai-hearts" opacity="0" style="transition: opacity 0.5s">
            <text x="415" y="150" font-size="44">💛</text>
            <text x="515" y="130" font-size="38">✨</text>
          </g>
          <!-- Interactive waving beckoning badge on left -->
          <g id="lai-wave-btn" class="pulse-target" transform="translate(175, 255)" style="cursor:pointer; transition: transform 0.22s ease">
            <circle cx="0" cy="0" r="64" fill="#fff7dc" stroke="#e89424" stroke-width="6"/>
            <text x="0" y="18" text-anchor="middle" font-size="56">👋</text>
            <circle cx="0" cy="0" r="36" fill="none" stroke="#ffae38" stroke-width="4" class="hint-ring"/>
          </g>
        </svg>
        <img id="lai-dino-1" class="stage-dino-actor" src="./assets/dinos/dino-guanlong.webp" alt="五彩冠龙"
          style="right: 3%; bottom: 26%; width: 15%; transform: scaleX(-1); transition: right 0.65s cubic-bezier(0.34,1.35,0.64,1), width 0.65s ease, bottom 0.65s ease;" />
        <img id="lai-dino-2" class="stage-dino-actor" src="./assets/dinos/dino-tuojiangosaurus.webp" alt="沱江龙"
          style="right: 12%; bottom: 34%; width: 13%; transform: scaleX(-1); transition: right 0.72s cubic-bezier(0.34,1.35,0.64,1), width 0.72s ease, bottom 0.72s ease;" />
      </div>
    `;
    const btn = slot.querySelector('#lai-wave-btn') as SVGGElement;
    const d1 = slot.querySelector('#lai-dino-1') as HTMLImageElement;
    const d2 = slot.querySelector('#lai-dino-2') as HTMLImageElement;
    const hearts = slot.querySelector('#lai-hearts') as SVGGElement;

    btn.addEventListener('click', () => {
      if (waves >= 3) return;
      waves += 1;
      audio.sfxPop(1.0 + waves * 0.16);
      btn.setAttribute('transform', 'translate(175, 255) rotate(-18)');
      const t = window.setTimeout(() => {
        btn.setAttribute('transform', 'translate(175, 255) rotate(0)');
      }, 220);
      this.cleanupFns.push(() => clearTimeout(t));
      const pos1 = [3, 18, 34, 46][waves];
      const size1 = [15, 19, 23, 27][waves];
      const pos2 = [12, 24, 32, 24][waves];
      const size2 = [13, 16, 20, 23][waves];
      d1.style.right = `${pos1}%`;
      d1.style.width = `${size1}%`;
      d1.style.bottom = `${26 - waves * 3}%`;
      d2.style.right = `${pos2}%`;
      d2.style.width = `${size2}%`;
      d2.style.bottom = `${34 - waves * 4}%`;
      this.spawnSparkle(slot, 22, 52);
      if (waves >= 3) {
        btn.classList.remove('pulse-target');
        hearts.setAttribute('opacity', '1');
        this.completeDiscovery(600);
      }
    });
  }

  /** 牛: Part 2 meadow bushes -> cute spotted calf pops up with curved horns forming 牛! */
  private buildNiuHorns(slot: HTMLElement) {
    let parted = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Cute Calf with iconic curved horns -->
        <g id="niu-calf" transform="translate(400, 245) scale(0.88)" style="transition: transform 0.65s cubic-bezier(0.34,1.45,0.64,1)">
          <!-- Big curved horns (pictograph top of 牛) -->
          <path d="M-76 -84 Q-132 -140 -95 -186 Q-74 -138 -42 -100 Z" fill="#fff5d6" stroke="#a68046" stroke-width="5"/>
          <path d="M76 -84 Q132 -140 95 -186 Q74 -138 42 -100 Z" fill="#fff5d6" stroke="#a68046" stroke-width="5"/>
          <!-- Ears -->
          <ellipse cx="-106" cy="-58" rx="34" ry="18" transform="rotate(-18 -106 -58)" fill="#fffdf8" stroke="#5e493a" stroke-width="5"/>
          <ellipse cx="106" cy="-58" rx="34" ry="18" transform="rotate(18 106 -58)" fill="#fffdf8" stroke="#5e493a" stroke-width="5"/>
          <!-- Head -->
          <rect x="-92" y="-102" width="184" height="176" rx="64" fill="#fffdf8" stroke="#5e493a" stroke-width="6"/>
          <!-- Cow spots -->
          <ellipse cx="-52" cy="-58" rx="32" ry="26" fill="#5c493e"/>
          <ellipse cx="56" cy="-22" rx="26" ry="22" fill="#5c493e"/>
          <!-- Eyes -->
          <circle cx="-38" cy="-28" r="10" fill="#29201a"/>
          <circle cx="-41" cy="-31" r="3.5" fill="#fff"/>
          <circle cx="38" cy="-28" r="10" fill="#29201a"/>
          <circle cx="35" cy="-31" r="3.5" fill="#fff"/>
          <!-- Cute pink muzzle -->
          <ellipse cx="0" cy="40" rx="74" ry="44" fill="#ffccd5" stroke="#c98594" stroke-width="5"/>
          <circle cx="-24" cy="34" r="7" fill="#9c5664"/>
          <circle cx="24" cy="34" r="7" fill="#9c5664"/>
          <path d="M-18 58 Q0 70 18 58" stroke="#9c5664" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
        <!-- 2 bushes hiding calf face (horns already peek above!) -->
        <g class="niu-bush pulse-target" data-b="1" style="cursor:pointer; transition: transform 0.65s, opacity 0.65s">
          <ellipse cx="305" cy="295" rx="120" ry="76" fill="#4fa85a" stroke="#2c6e35" stroke-width="6"/>
          <circle cx="305" cy="295" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
        <g class="niu-bush pulse-target" data-b="2" style="cursor:pointer; transition: transform 0.65s, opacity 0.65s">
          <ellipse cx="495" cy="295" rx="120" ry="76" fill="#5cb866" stroke="#2c6e35" stroke-width="6"/>
          <circle cx="495" cy="295" r="24" fill="none" stroke="#fff6b8" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const calf = slot.querySelector('#niu-calf') as SVGGElement;
    slot.querySelectorAll<SVGGElement>('.niu-bush').forEach((bush) => {
      bush.addEventListener('click', () => {
        const key = bush.dataset.b!;
        if (done.has(key)) return;
        done.add(key);
        parted += 1;
        audio.sfxPop(1 + parted * 0.18);
        bush.classList.remove('pulse-target');
        bush.style.transform = `translate(${key === '1' ? -185 : 185}px, 50px)`;
        bush.style.opacity = '0.2';
        this.spawnSparkle(slot, key === '1' ? 38 : 62, 62);
        if (parted >= 2) {
          calf.setAttribute('transform', 'translate(400, 238) scale(1.06)');
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 羊: Tap 3 tangled wool puffs on cute little lamb -> fluffs into snowy cloud wool + curved horns forming 羊! */
  private buildYangWool(slot: HTMLElement) {
    let fluffed = 0;
    const done = new Set<string>();
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Starry meadow ground -->
        <ellipse cx="400" cy="400" rx="280" ry="42" fill="#639686" opacity="0.65"/>
        <!-- Cute Lamb body -->
        <g id="yang-lamb" transform="translate(400, 245)">
          <!-- Legs -->
          <rect x="-78" y="68" width="24" height="74" rx="12" fill="#4f4459"/>
          <rect x="-26" y="72" width="24" height="72" rx="12" fill="#4f4459"/>
          <rect x="26" y="72" width="24" height="72" rx="12" fill="#4f4459"/>
          <rect x="68" y="68" width="24" height="74" rx="12" fill="#4f4459"/>
          <!-- Fluffy cloud wool body -->
          <ellipse cx="0" cy="24" rx="126" ry="86" fill="#fffdf8" stroke="#c8c2d9" stroke-width="6"/>
          <!-- Lamb head with two cute horns (top of 羊) -->
          <g transform="translate(-112, -26)">
            <path d="M-22 -42 Q-46 -78 -14 -72" fill="none" stroke="#e8c37e" stroke-width="11" stroke-linecap="round"/>
            <path d="M22 -42 Q46 -78 14 -72" fill="none" stroke="#e8c37e" stroke-width="11" stroke-linecap="round"/>
            <ellipse cx="0" cy="0" rx="52" ry="46" fill="#ffebd6" stroke="#8c7263" stroke-width="5"/>
            <circle cx="-16" cy="-6" r="6" fill="#2c241b"/>
            <circle cx="16" cy="-6" r="6" fill="#2c241b"/>
            <path d="M-10 14 Q0 24 10 14" stroke="#8c7263" stroke-width="4" fill="none" stroke-linecap="round"/>
          </g>
          <!-- 3 interactive wool puffs to fluff up -->
          ${[
            { id: '1', cx: -40, cy: -14 },
            { id: '2', cx: 28, cy: -22 },
            { id: '3', cx: 66, cy: 36 },
          ]
            .map(
              (w) => `
            <g class="yang-puff pulse-target" data-w="${w.id}" transform="translate(${w.cx}, ${w.cy}) scale(0.76)" style="cursor:pointer; transition: transform 0.5s cubic-bezier(0.34,1.5,0.64,1)">
              <circle cx="0" cy="0" r="46" fill="#e6e2f2" stroke="#9e95b8" stroke-width="4" class="wool-ball"/>
              <circle cx="0" cy="0" r="22" fill="none" stroke="#ffd866" stroke-width="4" class="hint-ring"/>
            </g>
          `
            )
            .join('')}
        </g>
      </svg>
    `;
    slot.querySelectorAll<SVGGElement>('.yang-puff').forEach((puff) => {
      puff.addEventListener('click', () => {
        const key = puff.dataset.w!;
        if (done.has(key)) return;
        done.add(key);
        fluffed += 1;
        audio.sfxPop(1 + fluffed * 0.16);
        puff.classList.remove('pulse-target');
        const ball = puff.querySelector('.wool-ball') as SVGCircleElement;
        ball.setAttribute('fill', '#ffffff');
        ball.setAttribute('stroke', '#dcd6ed');
        const ring = puff.querySelector('.hint-ring') as SVGCircleElement | null;
        if (ring) ring.style.display = 'none';
        const coords = key === '1' ? [-40, -14] : key === '2' ? [28, -22] : [66, 36];
        puff.setAttribute('transform', `translate(${coords[0]}, ${coords[1]}) scale(1.22)`);
        this.spawnSparkle(slot, Math.round(((400 + coords[0]) / 800) * 100), Math.round(((245 + coords[1]) / 460) * 100));
        if (fluffed >= 3) {
          this.completeDiscovery(550);
        }
      });
    });
  }

  /** 马: Tap 3 glowing star markers on the meadow track -> lively pony gallops joyfully across! */
  private buildMaGallop(slot: HTMLElement) {
    let stage = 0;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Starry forest track -->
        <ellipse cx="400" cy="392" rx="345" ry="48" fill="#5e9678" opacity="0.72"/>
        <path d="M100 375 Q400 345 700 375" stroke="#d9c08c" stroke-width="18" stroke-dasharray="22 18" stroke-linecap="round" fill="none"/>
        <!-- Cute galloping storybook pony -->
        <g id="ma-pony" transform="translate(175, 278)" style="transition: transform 0.65s cubic-bezier(0.34,1.35,0.64,1)">
          <!-- Flowing tail -->
          <path d="M-78 -14 Q-132 -32 -128 24 Q-102 8 -74 12 Z" fill="#6e3d1e" stroke="#45230e" stroke-width="4"/>
          <!-- Body -->
          <ellipse cx="0" cy="0" rx="82" ry="48" fill="#c97d42" stroke="#75411a" stroke-width="6"/>
          <!-- Legs -->
          <path d="M-50 32 L-72 96" stroke="#a6602d" stroke-width="18" stroke-linecap="round"/>
          <path d="M-20 38 L-10 98" stroke="#c97d42" stroke-width="18" stroke-linecap="round"/>
          <path d="M32 36 L68 92" stroke="#a6602d" stroke-width="18" stroke-linecap="round"/>
          <path d="M56 26 L98 74" stroke="#c97d42" stroke-width="18" stroke-linecap="round"/>
          <!-- Proud neck & head -->
          <path d="M48 -24 L82 -98 L128 -78 L112 -46 L76 -16 Z" fill="#c97d42" stroke="#75411a" stroke-width="6" stroke-linejoin="round"/>
          <!-- Mane -->
          <path d="M46 -32 Q52 -78 76 -104 Q66 -66 64 -26 Z" fill="#6e3d1e"/>
          <!-- Eye -->
          <circle cx="96" cy="-78" r="6" fill="#21160d"/>
          <circle cx="94" cy="-80" r="2.2" fill="#fff"/>
        </g>
        <!-- 3 clickable star boost points along track -->
        <g id="ma-star-1" class="pulse-target" transform="translate(350, 315)" style="cursor:pointer">
          <text x="0" y="16" text-anchor="middle" font-size="46">⭐</text>
          <circle cx="0" cy="0" r="28" fill="none" stroke="#ffe173" stroke-width="4" class="hint-ring"/>
        </g>
        <g id="ma-star-2" opacity="0.35" transform="translate(500, 305)" style="cursor:pointer">
          <text x="0" y="16" text-anchor="middle" font-size="46">⭐</text>
          <circle cx="0" cy="0" r="28" fill="none" stroke="#ffe173" stroke-width="4" class="hint-ring" style="display:none"/>
        </g>
        <g id="ma-star-3" opacity="0.35" transform="translate(650, 312)" style="cursor:pointer">
          <text x="0" y="16" text-anchor="middle" font-size="46">🌟</text>
          <circle cx="0" cy="0" r="28" fill="none" stroke="#ffe173" stroke-width="4" class="hint-ring" style="display:none"/>
        </g>
      </svg>
    `;
    const pony = slot.querySelector('#ma-pony') as SVGGElement;
    const s1 = slot.querySelector('#ma-star-1') as SVGGElement;
    const s2 = slot.querySelector('#ma-star-2') as SVGGElement;
    const s3 = slot.querySelector('#ma-star-3') as SVGGElement;

    const advance = (targetStage: number, el: SVGGElement, nextEl: SVGGElement | null, x: number, y: number, spX: number) => {
      if (stage !== targetStage - 1) return;
      stage = targetStage;
      audio.sfxPop(1.0 + stage * 0.16);
      el.classList.remove('pulse-target');
      el.style.opacity = '0';
      pony.setAttribute('transform', `translate(${x}, ${y}) rotate(${stage % 2 === 1 ? -8 : 0})`);
      this.spawnSparkle(slot, spX, 62);
      if (nextEl) {
        nextEl.setAttribute('opacity', '1');
        nextEl.classList.add('pulse-target');
        const ring = nextEl.querySelector('.hint-ring') as SVGCircleElement | null;
        if (ring) ring.style.display = '';
      } else {
        this.completeDiscovery(550);
      }
    };

    s1.addEventListener('click', () => advance(1, s1, s2, 330, 260, 44));
    s2.addEventListener('click', () => advance(2, s2, s3, 480, 268, 62));
    s3.addEventListener('click', () => advance(3, s3, null, 605, 258, 78));
  }

  /** 多: Tap the magic wishing cloud 3 times -> starry sky explodes from 1 star into dozens of twinkling stars (多!) */
  private buildDuoStars(slot: HTMLElement) {
    let taps = 0;
    const wave1 = [
      [180, 125], [610, 130], [260, 265], [540, 275],
    ];
    const wave2 = [
      [135, 215], [310, 105], [490, 105], [670, 225], [220, 345], [585, 345],
    ];
    const wave3 = [
      [120, 320], [190, 185], [295, 190], [400, 92], [505, 190], [610, 185], [685, 320], [345, 355], [455, 355],
    ];
    const renderStars = (pts: number[][], size: number) =>
      pts.map(([x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}">⭐</text>`).join('');

    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Deep starry sky -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#232252" opacity="0.9"/>
        <!-- Initial single lone star -->
        <text x="400" y="138" text-anchor="middle" font-size="40">⭐</text>
        <!-- Star waves -->
        <g id="duo-wave-1" opacity="0" style="transition: opacity 0.55s">${renderStars(wave1, 38)}</g>
        <g id="duo-wave-2" opacity="0" style="transition: opacity 0.55s">${renderStars(wave2, 34)}</g>
        <g id="duo-wave-3" opacity="0" style="transition: opacity 0.55s">${renderStars(wave3, 32)}</g>
        <!-- Interactive magic wishing cloud in center -->
        <g id="duo-magic" class="pulse-target" transform="translate(400, 255)" style="cursor:pointer; transition: transform 0.25s">
          <circle cx="0" cy="0" r="64" fill="#5e4fb8" stroke="#c8b8ff" stroke-width="6"/>
          <text x="0" y="18" text-anchor="middle" font-size="52">✨</text>
          <circle cx="0" cy="0" r="34" fill="none" stroke="#ffe173" stroke-width="4" class="hint-ring"/>
        </g>
      </svg>
    `;
    const magic = slot.querySelector('#duo-magic') as SVGGElement;
    magic.addEventListener('click', () => {
      if (taps >= 3) return;
      taps += 1;
      audio.sfxPop(1.0 + taps * 0.18);
      magic.setAttribute('transform', 'translate(400, 255) scale(1.14)');
      const t = window.setTimeout(() => {
        magic.setAttribute('transform', 'translate(400, 255) scale(1)');
      }, 180);
      this.cleanupFns.push(() => clearTimeout(t));
      slot.querySelector(`#duo-wave-${taps}`)?.setAttribute('opacity', '1');
      this.spawnSparkle(slot, 30 + taps * 12, 34 + taps * 8);
      this.spawnSparkle(slot, 70 - taps * 10, 44);
      if (taps >= 3) {
        magic.classList.remove('pulse-target');
        this.completeDiscovery(550);
      }
    });
  }

  /** 少: Two woven star baskets side-by-side (8 stars vs 2 stars) -> tap the FEWER basket to celebrate 少! */
  private buildShaoCompare(slot: HTMLElement) {
    let solved = false;
    slot.innerHTML = `
      <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet">
        <!-- Starry forest backdrop -->
        <rect x="40" y="20" width="720" height="420" rx="34" fill="#2c2d61" opacity="0.86"/>
        <!-- Left Basket: MANY stars (8 stars) -->
        <g id="shao-many" style="cursor:pointer; transition: transform 0.25s, opacity 0.5s">
          <!-- Pile of 8 glowing stars -->
          <text x="190" y="250" font-size="38">⭐</text>
          <text x="232" y="242" font-size="38">⭐</text>
          <text x="274" y="250" font-size="38">⭐</text>
          <text x="206" y="210" font-size="36">⭐</text>
          <text x="252" y="206" font-size="36">⭐</text>
          <text x="228" y="172" font-size="34">⭐</text>
          <text x="172" y="275" font-size="34">⭐</text>
          <text x="292" y="275" font-size="34">⭐</text>
          <!-- Woven basket -->
          <path d="M148 272 L352 272 L322 372 L178 372 Z" fill="#c98948" stroke="#75471c" stroke-width="6" stroke-linejoin="round"/>
          <line x1="164" y1="312" x2="336" y2="312" stroke="#8f5824" stroke-width="5"/>
          <line x1="172" y1="344" x2="328" y2="344" stroke="#8f5824" stroke-width="5"/>
        </g>

        <!-- Right Basket: FEW stars (only 2 stars) — target! -->
        <g id="shao-few" class="pulse-target" style="cursor:pointer; transition: transform 0.5s cubic-bezier(0.34,1.45,0.64,1)">
          <!-- Just 2 gentle stars -->
          <text x="518" y="264" font-size="40">⭐</text>
          <text x="562" y="264" font-size="40">⭐</text>
          <!-- Woven basket -->
          <path d="M458 272 L652 272 L624 372 L486 372 Z" fill="#d99a54" stroke="#75471c" stroke-width="6" stroke-linejoin="round"/>
          <line x1="472" y1="312" x2="638" y2="312" stroke="#8f5824" stroke-width="5"/>
          <line x1="480" y1="344" x2="630" y2="344" stroke="#8f5824" stroke-width="5"/>
          <circle cx="555" cy="248" r="34" fill="none" stroke="#ffe173" stroke-width="5" class="hint-ring"/>
        </g>
      </svg>
    `;
    const manyBasket = slot.querySelector('#shao-many') as SVGGElement;
    const fewBasket = slot.querySelector('#shao-few') as SVGGElement;

    manyBasket.addEventListener('click', () => {
      if (solved) return;
      audio.sfxGentleNudge();
      manyBasket.style.transform = 'translateX(-8px)';
      const t = window.setTimeout(() => {
        manyBasket.style.transform = 'translateX(0)';
      }, 200);
      this.cleanupFns.push(() => clearTimeout(t));
    });

    fewBasket.addEventListener('click', () => {
      if (solved) return;
      solved = true;
      audio.sfxPop(1.25);
      fewBasket.classList.remove('pulse-target');
      const ring = fewBasket.querySelector('.hint-ring') as SVGCircleElement | null;
      if (ring) ring.style.display = 'none';
      manyBasket.style.opacity = '0.35';
      fewBasket.style.transform = 'translateY(-16px) scale(1.06)';
      this.spawnSparkle(slot, 69, 54);
      this.completeDiscovery(550);
    });
  }

  public destroy() {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}
