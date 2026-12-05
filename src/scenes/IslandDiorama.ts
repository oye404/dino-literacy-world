import * as THREE from 'three';
import { REGIONS, ROAMING_DINOS, type RegionId, type RoamingDinoDef } from '../data/gameData';
import { storage } from '../services/storage';
import { audio } from '../services/audio';

export interface LandmarkScreenPos {
  regionId: RegionId;
  x: number;
  y: number;
}

interface RoamingState {
  def: RoamingDinoDef;
  u: number;
  v: number;
  waypointIdx: number;
  pauseTimer: number;
  phase: number;
  facing: number; // 1 = right, -1 = left
  hopBoost: number;
  swimCycle: number;
  // WebGL refs (optional)
  group?: THREE.Group;
  mesh?: THREE.Mesh;
  shadow?: THREE.Mesh;
  splashRing?: THREE.Mesh;
  // Canvas2D image ref (optional)
  img?: HTMLImageElement;
}

interface AmbientParticle {
  kind: 'waterfall' | 'volcano' | 'bird' | 'sparkle';
  phase: number;
  speed: number;
  baseU: number;
  baseV: number;
  driftX: number;
  driftY: number;
  color: string;
  size: number;
  mesh?: THREE.Mesh;
}

const MAP_W = 16;
const MAP_H = 9;

function uvToWorld(u: number, v: number): { x: number; y: number } {
  return {
    x: (u - 0.5) * MAP_W,
    y: (0.5 - v) * MAP_H,
  };
}

function supportsWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawBridgeBuilt(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = 'rgba(40,60,40,0.22)';
  ctx.beginPath();
  ctx.ellipse(110, 102, 84, 18, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b3e1f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(28, 86);
  ctx.quadraticCurveTo(110, 38, 192, 74);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const x = 32 + t * 156;
    const y = 84 - Math.sin(t * Math.PI) * 20 - t * 10;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.12);
    ctx.fillStyle = i % 2 === 0 ? '#c98849' : '#b77438';
    ctx.strokeStyle = '#6b3e1f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const colors = ['#ff7d6b', '#ffd166', '#67c587', '#5eb5f7'];
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 32;
    const y = 52 - Math.sin(((i + 0.5) / 4) * Math.PI) * 10;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x, y + 14);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBridgeBroken(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#a46834';
  ctx.strokeStyle = '#5c3416';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(18, 56, 36, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(126, 46, 36, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 250, 220, 0.88)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 62);
  ctx.lineTo(120, 54);
  ctx.stroke();
}

function drawLanternBuilt(ctx: CanvasRenderingContext2D) {
  const glow = ctx.createRadialGradient(80, 74, 8, 80, 74, 54);
  glow.addColorStop(0, 'rgba(255, 228, 125, 0.9)');
  glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(80, 74, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9c6c56';
  ctx.strokeStyle = '#5b392a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(56, 126, 48, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(68, 92, 24, 38, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  ctx.roundRect(58, 56, 44, 38, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c85a39';
  ctx.beginPath();
  ctx.moveTo(42, 60);
  ctx.lineTo(80, 26);
  ctx.lineTo(118, 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawLighthouseBuilt(ctx: CanvasRenderingContext2D) {
  const glow = ctx.createRadialGradient(80, 56, 6, 80, 56, 56);
  glow.addColorStop(0, 'rgba(255, 244, 170, 0.95)');
  glow.addColorStop(1, 'rgba(255, 230, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(80, 56, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#533a2c';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#fff9ef';
  ctx.beginPath();
  ctx.moveTo(64, 68);
  ctx.lineTo(96, 68);
  ctx.lineTo(108, 174);
  ctx.lineTo(52, 174);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e86858';
  ctx.fillRect(60, 96, 40, 20);
  ctx.fillRect(56, 136, 48, 20);
  ctx.fillStyle = '#ffe585';
  ctx.fillRect(66, 48, 28, 20);
  ctx.strokeRect(66, 48, 28, 20);
  ctx.fillStyle = '#e86858';
  ctx.beginPath();
  ctx.arc(80, 48, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/**
 * 2.5D Layered Paper-Cut Dinosaur Island Sandbox
 * Uses Three.js OrthographicCamera WebGLRenderer when available, with a seamless
 * high-DPI Canvas 2D orthographic multi-layer fallback for WebGL-disabled environments.
 */
export class IslandDiorama {
  private container: HTMLElement;
  private useWebGL: boolean;

  // Three.js state
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private worldGroup: THREE.Group | null = null;
  private fgGroup: THREE.Group | null = null;
  private landmarkMeshes: Partial<Record<RegionId, { built: THREE.Group; unbuilt?: THREE.Group }>> = {};
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();

  // Canvas2D fallback state
  private canvas2d: HTMLCanvasElement | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private mapImg: HTMLImageElement | null = null;
  private landmarkCanvases: Record<string, HTMLCanvasElement> = {};
  private mapRect2d = { x: 0, y: 0, w: 1280, h: 720 };

  // Shared simulation state
  private actors: RoamingState[] = [];
  private particles: AmbientParticle[] = [];
  private parallaxTarget = { x: 0, y: 0 };
  private parallaxCurr = { x: 0, y: 0 };

  private rafId: number | null = null;
  private paused = false;
  private lastTime = 0;
  private elapsed = 0;
  private onProjectLandmarks?: (positions: LandmarkScreenPos[]) => void;
  private onDinoTap?: (dinoName: string, screenX: number, screenY: number) => void;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    callbacks: {
      onProjectLandmarks?: (positions: LandmarkScreenPos[]) => void;
      onDinoTap?: (dinoName: string, screenX: number, screenY: number) => void;
    }
  ) {
    this.container = container;
    this.onProjectLandmarks = callbacks.onProjectLandmarks;
    this.onDinoTap = callbacks.onDinoTap;
    this.useWebGL = supportsWebGL();

    this.initSharedParticles();
    this.initSharedActors();

    if (this.useWebGL) {
      try {
        this.initThreeEngine();
      } catch {
        this.useWebGL = false;
        this.initCanvas2DEngine();
      }
    } else {
      this.initCanvas2DEngine();
    }

    this.handleResize();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    const dom = this.getCanvasDom();
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);

    this.start();
  }

  private getCanvasDom(): HTMLCanvasElement {
    return this.useWebGL && this.renderer ? this.renderer.domElement : this.canvas2d!;
  }

  private initSharedParticles() {
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        kind: 'waterfall',
        phase: Math.random(),
        speed: 0.45 + Math.random() * 0.25,
        baseU: 0.355 + (Math.random() - 0.5) * 0.032,
        baseV: 0.23,
        driftX: 0.015,
        driftY: 0.145,
        color: '#e8fbff',
        size: 0.24,
      });
    }
    for (let i = 0; i < 8; i++) {
      const isEmber = i % 2 === 0;
      this.particles.push({
        kind: 'volcano',
        phase: Math.random(),
        speed: 0.22 + Math.random() * 0.16,
        baseU: 0.708 + (Math.random() - 0.5) * 0.025,
        baseV: 0.17,
        driftX: (Math.random() - 0.3) * 0.04,
        driftY: -0.11,
        color: isEmber ? '#ffb85c' : '#ffe3c4',
        size: isEmber ? 0.16 : 0.42,
      });
    }
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        kind: 'bird',
        phase: i * 0.25 + Math.random() * 0.1,
        speed: 0.045 + Math.random() * 0.015,
        baseU: 0.05,
        baseV: 0.12 + i * 0.04,
        driftX: 0.9,
        driftY: 0.03,
        color: '#ffffff',
        size: 0.36,
      });
    }
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        kind: 'sparkle',
        phase: Math.random() * Math.PI * 2,
        speed: 1.8 + Math.random() * 1.2,
        baseU: 0.62 + Math.random() * 0.13,
        baseV: 0.63 + Math.random() * 0.11,
        driftX: 0,
        driftY: 0,
        color: '#ffffff',
        size: 0.18,
      });
    }
  }

  private initSharedActors() {
    for (const def of ROAMING_DINOS) {
      const start = def.waypoints[0];
      this.actors.push({
        def,
        u: start.u,
        v: start.v,
        waypointIdx: 1 % def.waypoints.length,
        pauseTimer: Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        facing: 1,
        hopBoost: 0,
        swimCycle: Math.random() * 3.0,
      });
    }
  }

  // ==================== THREE.JS WEBGL ENGINE ====================
  private initThreeEngine() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#97dce0');

    this.camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, -50, 50);
    this.camera.position.set(0, 0, 20);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'island-canvas';
    this.container.appendChild(this.renderer.domElement);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.fgGroup = new THREE.Group();
    this.scene.add(this.fgGroup);

    // Backdrop + island map
    const oceanTex = makeCanvasTexture(256, 256, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#9bdcd9');
      g.addColorStop(0.5, '#86d1d4');
      g.addColorStop(1, '#75c5cd');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    });
    const bgPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 26),
      new THREE.MeshBasicMaterial({ map: oceanTex })
    );
    bgPlane.position.z = -10;
    this.worldGroup.add(bgPlane);

    const loader = new THREE.TextureLoader();
    const mapTex = loader.load('./assets/scenes/island-map.webp');
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.minFilter = THREE.LinearFilter;
    const mapMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_W, MAP_H),
      new THREE.MeshBasicMaterial({ map: mapTex })
    );
    this.worldGroup.add(mapMesh);

    // Permanent landmarks
    const addLandmark = (w: number, h: number, texW: number, texH: number, draw: (c: CanvasRenderingContext2D) => void, u: number, v: number, z: number) => {
      const g = new THREE.Group();
      g.add(
        new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ map: makeCanvasTexture(texW, texH, draw), transparent: true })
        )
      );
      const pos = uvToWorld(u, v);
      g.position.set(pos.x, pos.y, z);
      this.worldGroup!.add(g);
      return g;
    };

    const fL = REGIONS[0].landmarkAnchor;
    this.landmarkMeshes.forest = {
      built: addLandmark(1.75, 1.12, 220, 140, drawBridgeBuilt, fL.u, fL.v, 1.8),
      unbuilt: addLandmark(1.45, 0.88, 180, 110, drawBridgeBroken, fL.u, fL.v, 1.7),
    };
    const vL = REGIONS[1].landmarkAnchor;
    this.landmarkMeshes.volcano = {
      built: addLandmark(1.15, 1.3, 160, 180, drawLanternBuilt, vL.u, vL.v, 1.8),
    };
    const bL = REGIONS[2].landmarkAnchor;
    this.landmarkMeshes.bay = {
      built: addLandmark(1.15, 1.5, 160, 210, drawLighthouseBuilt, bL.u, bL.v, 1.8),
    };

    // Ambient particle meshes
    const dotTex = makeCanvasTexture(64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    });
    const birdTex = makeCanvasTexture(64, 32, (ctx) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, 20);
      ctx.quadraticCurveTo(20, 6, 32, 18);
      ctx.quadraticCurveTo(44, 6, 56, 20);
      ctx.stroke();
    });

    for (const p of this.particles) {
      const isBird = p.kind === 'bird';
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size, isBird ? p.size * 0.5 : p.size),
        new THREE.MeshBasicMaterial({
          map: isBird ? birdTex : dotTex,
          color: p.color,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        })
      );
      mesh.position.z = isBird ? 4.6 : 1.25;
      this.worldGroup.add(mesh);
      p.mesh = mesh;
    }

    // Roaming dinosaur sprites
    const shadowTex = makeCanvasTexture(128, 64, (ctx) => {
      const g = ctx.createRadialGradient(64, 32, 6, 64, 32, 58);
      g.addColorStop(0, 'rgba(30, 55, 40, 0.32)');
      g.addColorStop(1, 'rgba(30, 55, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 64);
    });
    const ringTex = makeCanvasTexture(128, 64, (ctx) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(64, 32, 52, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    for (const a of this.actors) {
      const group = new THREE.Group();
      const wp = uvToWorld(a.u, a.v);
      group.position.set(wp.x, wp.y, a.def.mode === 'fly' ? 4.4 : 3.0);

      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15 * a.def.scale, 0.45 * a.def.scale),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      shadow.position.set(0, a.def.mode === 'fly' ? -0.95 : -0.36 * a.def.scale, -0.05);
      if (a.def.mode === 'swim') shadow.visible = false;
      group.add(shadow);

      const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.25 * a.def.scale, 1.0 * a.def.scale), mat);
      group.add(mesh);

      loader.load(a.def.asset, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.map = tex;
        mat.needsUpdate = true;
        const img = tex.image as HTMLImageElement;
        if (img?.width && img?.height) {
          const baseH = 0.92 * a.def.scale;
          mesh.geometry.dispose();
          mesh.geometry = new THREE.PlaneGeometry(baseH * (img.width / img.height), baseH);
        }
      });

      if (a.def.mode === 'swim') {
        const ring = new THREE.Mesh(
          new THREE.PlaneGeometry(1.25, 0.52),
          new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false })
        );
        ring.position.set(0, -0.22, -0.02);
        group.add(ring);
        a.splashRing = ring;
      }

      this.worldGroup.add(group);
      a.group = group;
      a.mesh = mesh;
      a.shadow = shadow;
    }

    // Foreground drifting parallax clouds
    const cloudTex = makeCanvasTexture(256, 128, (ctx) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(82, 74, 34, 0, Math.PI * 2);
      ctx.arc(124, 58, 44, 0, Math.PI * 2);
      ctx.arc(170, 76, 30, 0, Math.PI * 2);
      ctx.fill();
    });
    for (const p of [
      { x: -6.4, y: 3.7, s: 2.3 },
      { x: 6.2, y: 3.85, s: 2.0 },
    ]) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.s, p.s * 0.5),
        new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false })
      );
      m.position.set(p.x, p.y, 6);
      this.fgGroup.add(m);
    }

    this.syncLandmarks();
  }

  // ==================== CANVAS 2D MULTI-LAYER FALLBACK ENGINE ====================
  private initCanvas2DEngine() {
    const canvas = document.createElement('canvas');
    canvas.className = 'island-canvas';
    this.container.appendChild(canvas);
    this.canvas2d = canvas;
    this.ctx2d = canvas.getContext('2d')!;

    this.mapImg = new Image();
    this.mapImg.src = './assets/scenes/island-map.webp';

    for (const a of this.actors) {
      const img = new Image();
      img.src = a.def.asset;
      a.img = img;
    }

    const mk = (w: number, h: number, fn: (c: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      fn(c.getContext('2d')!);
      return c;
    };
    this.landmarkCanvases = {
      forestBuilt: mk(220, 140, drawBridgeBuilt),
      forestBroken: mk(180, 110, drawBridgeBroken),
      volcanoBuilt: mk(160, 180, drawLanternBuilt),
      bayBuilt: mk(160, 210, drawLighthouseBuilt),
    };
  }

  public syncLandmarks() {
    if (!this.useWebGL) return;
    const built = storage.getState().builtLandmarks;
    for (const region of REGIONS) {
      const entry = this.landmarkMeshes[region.id];
      if (!entry) continue;
      const isBuilt = !!built[region.id] || storage.isRegionComplete(region.id);
      entry.built.visible = isBuilt;
      if (entry.unbuilt) entry.unbuilt.visible = !isBuilt;
    }
  }

  private onPointerMove = (ev: PointerEvent) => {
    const rect = this.getCanvasDom().getBoundingClientRect();
    this.parallaxTarget.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.parallaxTarget.y = -(((ev.clientY - rect.top) / rect.height) * 2 - 1);
  };

  private onPointerDown = (ev: PointerEvent) => {
    const rect = this.getCanvasDom().getBoundingClientRect();
    const lx = ev.clientX - rect.left;
    const ly = ev.clientY - rect.top;

    if (this.useWebGL && this.camera) {
      this.pointer.x = (lx / rect.width) * 2 - 1;
      this.pointer.y = -(ly / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const meshes = this.actors.filter((a) => a.mesh?.visible).map((a) => a.mesh!);
      const hits = this.raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const actor = this.actors.find((a) => a.mesh === hits[0].object);
        if (actor) {
          actor.hopBoost = 1.0;
          audio.sfxDinoChirp();
          this.onDinoTap?.(actor.def.name, lx, ly);
        }
      }
      return;
    }

    // Canvas 2D hit test against roaming dinosaurs
    const r = this.mapRect2d;
    const pxOff = -this.parallaxCurr.x * 16;
    const pyOff = this.parallaxCurr.y * 10;
    for (const a of this.actors) {
      if (a.def.mode === 'swim' && a.swimCycle >= 1.85) continue;
      const ax = r.x + a.u * r.w + pxOff;
      const ay = r.y + a.v * r.h + pyOff;
      const hitR = r.h * 0.065 * a.def.scale;
      if (Math.hypot(lx - ax, ly - ay) <= hitR) {
        a.hopBoost = 1.0;
        audio.sfxDinoChirp();
        this.onDinoTap?.(a.def.name, lx, ly);
        break;
      }
    }
  };

  private handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    if (this.useWebGL && this.renderer && this.camera) {
      this.renderer.setSize(w, h, false);
      const aspect = w / h;
      const mapAspect = MAP_W / MAP_H;
      let frustumW: number;
      let frustumH: number;
      if (aspect >= mapAspect) {
        frustumH = MAP_H * 0.98;
        frustumW = frustumH * aspect;
      } else {
        frustumW = MAP_W * 1.01;
        frustumH = frustumW / aspect;
      }
      this.camera.left = -frustumW / 2;
      this.camera.right = frustumW / 2;
      this.camera.top = frustumH / 2;
      this.camera.bottom = -frustumH / 2;
      this.camera.updateProjectionMatrix();
    } else if (this.canvas2d) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas2d.width = Math.round(w * dpr);
      this.canvas2d.height = Math.round(h * dpr);
      this.ctx2d?.setTransform(dpr, 0, 0, dpr, 0, 0);

      const mapAspect = MAP_W / MAP_H;
      const viewAspect = w / h;
      let drawW: number;
      let drawH: number;
      if (viewAspect >= mapAspect) {
        drawH = h * 0.99;
        drawW = drawH * mapAspect;
      } else {
        drawW = w * 0.99;
        drawH = drawW / mapAspect;
      }
      this.mapRect2d = {
        x: (w - drawW) / 2,
        y: (h - drawH) / 2,
        w: drawW,
        h: drawH,
      };
    }

    this.emitLandmarkProjections();
  }

  private emitLandmarkProjections() {
    if (!this.onProjectLandmarks) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    if (this.useWebGL && this.camera && this.worldGroup) {
      const projected: LandmarkScreenPos[] = REGIONS.map((region) => {
        const wp = uvToWorld(region.mapAnchor.u, region.mapAnchor.v);
        const v = new THREE.Vector3(
          wp.x + this.worldGroup!.position.x,
          wp.y + this.worldGroup!.position.y,
          2.0
        );
        v.project(this.camera!);
        return {
          regionId: region.id,
          x: ((v.x + 1) / 2) * w,
          y: ((-v.y + 1) / 2) * h,
        };
      });
      this.onProjectLandmarks(projected);
    } else {
      const r = this.mapRect2d;
      const pxOff = -this.parallaxCurr.x * 16;
      const pyOff = this.parallaxCurr.y * 10;
      this.onProjectLandmarks(
        REGIONS.map((region) => ({
          regionId: region.id,
          x: r.x + region.mapAnchor.u * r.w + pxOff,
          y: r.y + region.mapAnchor.v * r.h + pyOff,
        }))
      );
    }
  }

  private stepSimulation(dt: number, t: number) {
    this.parallaxCurr.x += (this.parallaxTarget.x - this.parallaxCurr.x) * 0.06;
    this.parallaxCurr.y += (this.parallaxTarget.y - this.parallaxCurr.y) * 0.06;

    for (const p of this.particles) {
      if (p.kind !== 'sparkle') {
        p.phase = (p.phase + dt * p.speed) % 1;
      }
    }

    for (const a of this.actors) {
      a.phase += dt * a.def.yBobFreq;
      if (a.hopBoost > 0) a.hopBoost = Math.max(0, a.hopBoost - dt * 2.4);

      if (a.def.mode === 'swim') {
        a.swimCycle = (a.swimCycle + dt) % 5.8;
        continue;
      }
      if (a.pauseTimer > 0 && a.def.mode === 'walk') {
        a.pauseTimer -= dt;
        continue;
      }
      const target = a.def.waypoints[a.waypointIdx];
      const du = target.u - a.u;
      const dv = target.v - a.v;
      const dist = Math.hypot(du, dv);
      if (dist < 0.008) {
        a.waypointIdx = (a.waypointIdx + 1) % a.def.waypoints.length;
        if (a.def.mode === 'walk') a.pauseTimer = 1.6 + Math.random() * 2.2;
      } else {
        const step = Math.min(dist, a.def.speed * dt);
        a.u += (du / dist) * step;
        a.v += (dv / dist) * step;
        if (Math.abs(du) > 0.002) a.facing = du >= 0 ? 1 : -1;
      }
      void t;
    }
  }

  private renderThree(t: number) {
    if (!this.renderer || !this.scene || !this.camera || !this.worldGroup || !this.fgGroup) return;

    this.worldGroup.position.x = -this.parallaxCurr.x * 0.22;
    this.worldGroup.position.y = -this.parallaxCurr.y * 0.14;
    this.fgGroup.position.x = -this.parallaxCurr.x * 0.65;
    this.fgGroup.position.y = -this.parallaxCurr.y * 0.35;

    for (const p of this.particles) {
      if (!p.mesh) continue;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      if (p.kind === 'waterfall') {
        const wp = uvToWorld(p.baseU + p.driftX * p.phase, p.baseV + p.driftY * p.phase);
        p.mesh.position.set(wp.x, wp.y, 1.2);
        mat.opacity = Math.sin(p.phase * Math.PI) * 0.8;
      } else if (p.kind === 'volcano') {
        const wp = uvToWorld(
          p.baseU + p.driftX * p.phase + Math.sin(t * 2 + p.phase * 6) * 0.006,
          p.baseV + p.driftY * p.phase
        );
        p.mesh.position.set(wp.x, wp.y, 1.3);
        const s = 0.7 + p.phase * 0.8;
        p.mesh.scale.set(s, s, 1);
        mat.opacity = Math.sin(p.phase * Math.PI) * 0.65;
      } else if (p.kind === 'bird') {
        const wp = uvToWorld(p.baseU + p.driftX * p.phase, p.baseV + Math.sin(p.phase * Math.PI * 4) * p.driftY);
        p.mesh.position.set(wp.x, wp.y, 4.6);
        p.mesh.scale.y = 0.75 + Math.sin(t * 9 + p.phase * 10) * 0.3;
      } else {
        const wp = uvToWorld(p.baseU, p.baseV);
        p.mesh.position.set(wp.x, wp.y, 1.1);
        const pulse = 0.5 + 0.5 * Math.sin(t * p.speed + p.phase);
        p.mesh.scale.setScalar(0.5 + pulse * 0.7);
        mat.opacity = pulse * 0.85;
      }
    }

    for (const a of this.actors) {
      if (!a.group || !a.mesh) continue;
      const extraHop = Math.sin(a.hopBoost * Math.PI) * 0.42;

      if (a.def.mode === 'swim') {
        const wp = uvToWorld(a.def.waypoints[0].u, a.def.waypoints[0].v);
        if (a.swimCycle < 1.85) {
          const prog = a.swimCycle / 1.85;
          a.mesh.visible = true;
          const arcY = Math.sin(prog * Math.PI) * 0.85;
          const arcX = (prog - 0.5) * 1.15;
          a.group.position.set(wp.x + arcX, wp.y + arcY + extraHop - 0.15, 3.0);
          a.mesh.rotation.z = (0.45 - prog * 0.9) * 0.65;
          (a.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, Math.sin(prog * Math.PI) * 2.4);
          if (a.splashRing) {
            const sp = prog < 0.35 ? prog / 0.35 : prog > 0.68 ? (prog - 0.68) / 0.32 : 0;
            (a.splashRing.material as THREE.MeshBasicMaterial).opacity = sp > 0 ? Math.sin(sp * Math.PI) * 0.85 : 0;
            a.splashRing.scale.setScalar(0.7 + sp * 0.8);
            a.splashRing.position.y = -arcY - 0.15;
          }
        } else {
          a.mesh.visible = false;
          if (a.splashRing) (a.splashRing.material as THREE.MeshBasicMaterial).opacity = 0;
        }
        continue;
      }

      const wp = uvToWorld(a.u, a.v);
      a.group.position.set(wp.x, wp.y, a.def.mode === 'fly' ? 4.4 : 3.0 + (a.v - 0.5) * 0.6);
      if (a.pauseTimer > 0 && a.def.mode === 'walk') {
        const breathe = 1 + Math.sin(t * 2.6 + a.phase) * 0.025;
        a.mesh.scale.set(a.facing, breathe, 1);
        a.mesh.position.y = extraHop;
        a.mesh.rotation.z = 0;
      } else if (a.def.mode === 'fly') {
        a.mesh.position.y = Math.sin(a.phase) * a.def.yBobAmp + extraHop;
        a.mesh.scale.set(a.facing, 0.94 + Math.sin(a.phase * 2) * 0.07, 1);
        a.mesh.rotation.z = Math.sin(a.phase) * 0.08;
      } else {
        a.mesh.position.y = Math.abs(Math.sin(a.phase)) * a.def.yBobAmp + extraHop;
        a.mesh.rotation.z = Math.sin(a.phase) * 0.055;
        a.mesh.scale.set(a.facing, 1, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  private renderCanvas2D(t: number) {
    const ctx = this.ctx2d;
    if (!ctx) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const r = this.mapRect2d;

    // Layer 0: Seamless turquoise ocean gradient matching island-map edges
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#9bdcd9');
    grad.addColorStop(0.5, '#86d1d4');
    grad.addColorStop(1, '#75c5cd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const pxOff = -this.parallaxCurr.x * 16;
    const pyOff = this.parallaxCurr.y * 10;

    ctx.save();
    ctx.translate(pxOff, pyOff);

    // Layer 1: Island 2.5D diorama map
    if (this.mapImg?.complete && this.mapImg.naturalWidth > 0) {
      ctx.drawImage(this.mapImg, r.x, r.y, r.w, r.h);
    }

    // Layer 2: Ambient particles (waterfall, volcano, ocean sparkles)
    for (const p of this.particles) {
      if (p.kind === 'bird') continue;
      if (p.kind === 'waterfall') {
        const x = r.x + (p.baseU + p.driftX * p.phase) * r.w;
        const y = r.y + (p.baseV + p.driftY * p.phase) * r.h;
        ctx.fillStyle = `rgba(232, 251, 255, ${(Math.sin(p.phase * Math.PI) * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r.h * 0.011, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'volcano') {
        const x = r.x + (p.baseU + p.driftX * p.phase + Math.sin(t * 2 + p.phase * 6) * 0.006) * r.w;
        const y = r.y + (p.baseV + p.driftY * p.phase) * r.h;
        ctx.globalAlpha = Math.sin(p.phase * Math.PI) * 0.65;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, r.h * p.size * 0.045 * (0.7 + p.phase * 0.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'sparkle') {
        const x = r.x + p.baseU * r.w;
        const y = r.y + p.baseV * r.h;
        const pulse = 0.5 + 0.5 * Math.sin(t * p.speed + p.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${(pulse * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, r.h * 0.007 * (0.6 + pulse * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Layer 3: Permanent built landmarks
    const built = storage.getState().builtLandmarks;
    const drawLm = (canvas: HTMLCanvasElement, u: number, v: number, scaleH: number) => {
      const dh = r.h * scaleH;
      const dw = dh * (canvas.width / canvas.height);
      ctx.drawImage(canvas, r.x + u * r.w - dw / 2, r.y + v * r.h - dh / 2, dw, dh);
    };
    const fBuilt = !!built.forest || storage.isRegionComplete('forest');
    drawLm(
      fBuilt ? this.landmarkCanvases.forestBuilt : this.landmarkCanvases.forestBroken,
      REGIONS[0].landmarkAnchor.u,
      REGIONS[0].landmarkAnchor.v,
      fBuilt ? 0.125 : 0.095
    );
    if (built.volcano || storage.isRegionComplete('volcano')) {
      drawLm(this.landmarkCanvases.volcanoBuilt, REGIONS[1].landmarkAnchor.u, REGIONS[1].landmarkAnchor.v, 0.13);
    }
    if (built.bay || storage.isRegionComplete('bay')) {
      drawLm(this.landmarkCanvases.bayBuilt, REGIONS[2].landmarkAnchor.u, REGIONS[2].landmarkAnchor.v, 0.15);
    }

    // Layer 4: Roaming Dinosaurs (depth sorted by v, flyer last)
    const sortedActors = [...this.actors].sort((a, b) => {
      if (a.def.mode === 'fly' && b.def.mode !== 'fly') return 1;
      if (b.def.mode === 'fly' && a.def.mode !== 'fly') return -1;
      return a.v - b.v;
    });

    for (const a of sortedActors) {
      if (!a.img?.complete || a.img.naturalWidth === 0) continue;
      const extraHop = Math.sin(a.hopBoost * Math.PI) * r.h * 0.048;
      const drawH = r.h * 0.105 * a.def.scale;
      const drawW = drawH * (a.img.naturalWidth / a.img.naturalHeight);

      if (a.def.mode === 'swim') {
        if (a.swimCycle >= 1.85) continue;
        const prog = a.swimCycle / 1.85;
        const baseX = r.x + a.def.waypoints[0].u * r.w;
        const baseY = r.y + a.def.waypoints[0].v * r.h;
        const arcX = (prog - 0.5) * r.w * 0.075;
        const arcY = Math.sin(prog * Math.PI) * r.h * 0.095;
        const sp = prog < 0.35 ? prog / 0.35 : prog > 0.68 ? (prog - 0.68) / 0.32 : 0;
        if (sp > 0) {
          ctx.strokeStyle = `rgba(255,255,255,${(Math.sin(sp * Math.PI) * 0.85).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(baseX + arcX, baseY + r.h * 0.015, drawW * (0.38 + sp * 0.28), drawH * 0.18, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, Math.sin(prog * Math.PI) * 2.4);
        ctx.translate(baseX + arcX, baseY - arcY - extraHop);
        ctx.rotate(-(0.45 - prog * 0.9) * 0.65);
        ctx.drawImage(a.img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
        continue;
      }

      const cx = r.x + a.u * r.w;
      const cy = r.y + a.v * r.h;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(30, 55, 40, 0.24)';
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy + (a.def.mode === 'fly' ? r.h * 0.095 : drawH * 0.38),
        drawW * 0.4,
        drawH * 0.14,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      let bobY = 0;
      let rot = 0;
      let scaleY = 1;
      if (a.pauseTimer > 0 && a.def.mode === 'walk') {
        scaleY = 1 + Math.sin(t * 2.6 + a.phase) * 0.025;
      } else if (a.def.mode === 'fly') {
        bobY = Math.sin(a.phase) * r.h * 0.016;
        scaleY = 0.94 + Math.sin(a.phase * 2) * 0.07;
        rot = Math.sin(a.phase) * 0.08;
      } else {
        bobY = Math.abs(Math.sin(a.phase)) * r.h * 0.008;
        rot = Math.sin(a.phase) * 0.055;
      }

      ctx.save();
      ctx.translate(cx, cy - bobY - extraHop);
      ctx.rotate(rot);
      ctx.scale(a.facing, scaleY);
      ctx.drawImage(a.img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    // Layer 5: Gliding white seabirds
    for (const p of this.particles) {
      if (p.kind !== 'bird') continue;
      const x = r.x + (p.baseU + p.driftX * p.phase) * r.w;
      const y = r.y + (p.baseV + Math.sin(p.phase * Math.PI * 4) * p.driftY) * r.h;
      const wing = 5 + Math.sin(t * 9 + p.phase * 10) * 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 2);
      ctx.quadraticCurveTo(x - 5, y - wing, x, y + 1);
      ctx.quadraticCurveTo(x + 5, y - wing, x + 10, y + 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private tick = (now: number) => {
    if (this.paused) return;
    this.rafId = requestAnimationFrame(this.tick);
    if (this.lastTime === 0) this.lastTime = now;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.stepSimulation(dt, this.elapsed);
    if (this.useWebGL) {
      this.renderThree(this.elapsed);
    } else {
      this.renderCanvas2D(this.elapsed);
    }
    this.emitLandmarkProjections();
  };

  public start() {
    if (this.rafId !== null) return;
    this.paused = false;
    this.lastTime = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  public pause() {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume() {
    this.syncLandmarks();
    if (!this.paused) return;
    this.paused = false;
    this.lastTime = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  public destroy() {
    this.pause();
    this.resizeObserver.disconnect();
    const dom = this.getCanvasDom();
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
    this.canvas2d?.remove();
  }
}
