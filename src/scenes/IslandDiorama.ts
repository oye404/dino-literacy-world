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

interface RouteSegmentDef {
  key: string;
  fromId: RegionId;
  toId: RegionId;
  from: { u: number; v: number };
  to: { u: number; v: number };
  ctrl: { u: number; v: number };
}

interface RouteSegmentState {
  def: RouteSegmentDef;
  visible: boolean;
  animating: boolean;
  progress: number; // 0..1
}

const ROUTE_CANVAS_W = 1280;
const ROUTE_CANVAS_H = 720;
const ROUTE_REVEAL_DURATION = 1.4; // seconds

const ROUTE_CTRL_POINTS: Record<string, { u: number; v: number }> = {
  'forest->volcano': { u: 0.36, v: 0.66 },
  'volcano->bay': { u: 0.62, v: 0.73 },
  'bay->grassland': { u: 0.67, v: 0.36 },
  'grassland->rainbow': { u: 0.68, v: 0.25 },
  'rainbow->tribe': { u: 0.52, v: 0.16 },
  'tribe->starforest': { u: 0.39, v: 0.65 },
};

function easeOutCubic(t: number): number {
  const k = 1 - Math.max(0, Math.min(1, t));
  return 1 - k * k * k;
}

function evalQuadBezier(
  p0: { x: number; y: number },
  pc: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
): { x: number; y: number; angle: number } {
  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * pc.x + t * t * p1.x;
  const y = u * u * p0.y + 2 * u * t * pc.y + t * t * p1.y;
  const dx = 2 * u * (pc.x - p0.x) + 2 * t * (p1.x - pc.x);
  const dy = 2 * u * (pc.y - p0.y) + 2 * t * (p1.y - pc.y);
  return { x, y, angle: Math.atan2(dy, dx) };
}

function drawMiniDinoPaw(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Subtle golden halo behind pawprint
  ctx.fillStyle = 'rgba(138, 76, 18, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-2.5, 0, 5.2, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heel pad
  ctx.fillStyle = 'rgba(255, 241, 184, 0.96)';
  ctx.strokeStyle = 'rgba(154, 88, 22, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(-3, 0, 3.8, 3.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Three cute dinosaur toes pointing forward (+x)
  const toes = [
    { x: 3.4, y: -3.2, r: 1.75 },
    { x: 5.0, y: 0, r: 1.95 },
    { x: 3.4, y: 3.2, r: 1.75 },
  ];
  for (const toe of toes) {
    ctx.beginPath();
    ctx.arc(toe.x, toe.y, toe.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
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

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawFourPointSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
}

function drawWindmillBlades(ctx: CanvasRenderingContext2D) {
  const cx = 80;
  const cy = 80;
  const stripeColors = ['#f4a261', '#6ec492', '#6ab8e8', '#f28b82'];

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);

    // Sail cloth panel
    ctx.fillStyle = '#fff9ea';
    ctx.strokeStyle = '#6b3e1f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(4, -66, 22, 48, 4);
    ctx.fill();
    ctx.stroke();

    // Cheerful pastel stripe & wooden lattice on sail
    ctx.fillStyle = stripeColors[i];
    ctx.fillRect(6, -54, 18, 8);
    ctx.strokeStyle = 'rgba(107, 62, 31, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15, -65);
    ctx.lineTo(15, -19);
    ctx.moveTo(5, -42);
    ctx.lineTo(25, -42);
    ctx.moveTo(5, -30);
    ctx.lineTo(25, -30);
    ctx.stroke();

    // Main wooden spar
    ctx.fillStyle = '#9c5c2b';
    ctx.strokeStyle = '#5a3215';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-3.5, -70, 7, 68, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Center golden hub cap
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#5a3215';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff5cc';
  ctx.beginPath();
  ctx.arc(-2.5, -2.5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWindmillBuilt(ctx: CanvasRenderingContext2D, includeBlades = true) {
  // Ground shadow
  ctx.fillStyle = 'rgba(42, 68, 36, 0.22)';
  ctx.beginPath();
  ctx.ellipse(90, 182, 54, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Meadow grass base tufts
  ctx.fillStyle = '#6ec274';
  ctx.beginPath();
  ctx.ellipse(54, 176, 18, 9, -0.15, 0, Math.PI * 2);
  ctx.ellipse(126, 176, 18, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Tapered cream & timber tower body
  ctx.fillStyle = '#fff6df';
  ctx.strokeStyle = '#623b1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 78);
  ctx.lineTo(116, 78);
  ctx.lineTo(130, 178);
  ctx.lineTo(50, 178);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm timber crossbeams
  ctx.fillStyle = '#c88648';
  ctx.strokeStyle = '#623b1e';
  ctx.lineWidth = 2.4;
  ctx.fillRect(60, 108, 60, 9);
  ctx.strokeRect(60, 108, 60, 9);
  ctx.fillRect(55, 140, 70, 9);
  ctx.strokeRect(55, 140, 70, 9);

  // Cozy round upper window
  ctx.fillStyle = '#ffe585';
  ctx.strokeStyle = '#623b1e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(90, 93, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Arched wooden door
  ctx.fillStyle = '#a7622b';
  ctx.beginPath();
  ctx.moveTo(76, 178);
  ctx.lineTo(76, 156);
  ctx.arc(90, 156, 14, Math.PI, 0);
  ctx.lineTo(104, 178);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd666';
  ctx.beginPath();
  ctx.arc(97, 166, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Terracotta conical roof
  ctx.fillStyle = '#e36c4f';
  ctx.strokeStyle = '#623b1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56, 80);
  ctx.quadraticCurveTo(90, 32, 124, 80);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof golden finial
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(90, 48, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (includeBlades) {
    ctx.save();
    ctx.translate(10, -6);
    ctx.translate(80, 80);
    ctx.rotate(0.42);
    ctx.translate(-80, -80);
    drawWindmillBlades(ctx);
    ctx.restore();
  }
}

function drawRainbowBuilt(ctx: CanvasRenderingContext2D) {
  // Soft luminous pastel glow
  const glow = ctx.createRadialGradient(110, 96, 12, 110, 96, 92);
  glow.addColorStop(0, 'rgba(255, 250, 215, 0.72)');
  glow.addColorStop(0.65, 'rgba(205, 238, 255, 0.25)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(110, 96, 92, 0, Math.PI * 2);
  ctx.fill();

  // Vibrant pastel rainbow bands
  const bands: Array<{ r: number; color: string; width: number }> = [
    { r: 80, color: '#ff8585', width: 11 },
    { r: 70, color: '#ffb86c', width: 11 },
    { r: 60, color: '#ffe169', width: 11 },
    { r: 50, color: '#78d69a', width: 11 },
    { r: 40, color: '#6ec5f2', width: 11 },
    { r: 31, color: '#b79ee6', width: 9 },
  ];
  ctx.lineCap = 'round';
  for (const b of bands) {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.beginPath();
    ctx.arc(110, 122, b.r, Math.PI, 0, false);
    ctx.stroke();
  }

  // Glossy soft highlight rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(110, 122, 83, Math.PI * 1.12, Math.PI * 1.88, false);
  ctx.stroke();

  // Fluffy paper-cut clouds anchoring both feet
  const drawCloud = (cx: number, cy: number) => {
    ctx.fillStyle = '#fffef9';
    ctx.strokeStyle = '#9bbad4';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx - 16, cy + 4, 15, 0, Math.PI * 2);
    ctx.arc(cx, cy - 4, 19, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy + 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 16, cy + 4, 15, Math.PI * 0.65, Math.PI * 1.45);
    ctx.arc(cx, cy - 4, 19, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(cx + 18, cy + 4, 15, Math.PI * 1.55, Math.PI * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  drawCloud(36, 118);
  drawCloud(184, 118);

  // Twinkling pastel golden sparkles
  ctx.fillStyle = '#fff199';
  ctx.strokeStyle = '#e0a538';
  ctx.lineWidth = 1.6;
  for (const s of [
    { x: 52, y: 42, r: 9 },
    { x: 110, y: 20, r: 11 },
    { x: 168, y: 44, r: 8.5 },
  ]) {
    drawFourPointSparkle(ctx, s.x, s.y, s.r);
    ctx.fill();
    ctx.stroke();
  }
}

function drawTentBuilt(ctx: CanvasRenderingContext2D) {
  // Ground shadow
  ctx.fillStyle = 'rgba(46, 34, 22, 0.24)';
  ctx.beginPath();
  ctx.ellipse(98, 158, 76, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm campfire glow halo
  const fireGlow = ctx.createRadialGradient(154, 138, 6, 154, 138, 44);
  fireGlow.addColorStop(0, 'rgba(255, 210, 95, 0.85)');
  fireGlow.addColorStop(0.55, 'rgba(255, 140, 50, 0.32)');
  fireGlow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = fireGlow;
  ctx.beginPath();
  ctx.arc(154, 138, 44, 0, Math.PI * 2);
  ctx.fill();

  // Crossed wooden teepee support poles at apex
  ctx.strokeStyle = '#754422';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(74, 22);
  ctx.lineTo(94, 58);
  ctx.moveTo(106, 22);
  ctx.lineTo(86, 58);
  ctx.moveTo(90, 18);
  ctx.lineTo(90, 54);
  ctx.stroke();

  // Cheerful pennant flag on top pole
  ctx.fillStyle = '#ff7d66';
  ctx.strokeStyle = '#62361a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 19);
  ctx.lineTo(112, 26);
  ctx.lineTo(90, 33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cozy teepee tent body
  ctx.fillStyle = '#fff2d6';
  ctx.strokeStyle = '#62361a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, 42);
  ctx.lineTo(148, 154);
  ctx.quadraticCurveTo(90, 162, 32, 154);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Decorative tribal bands (clipped inside tent)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(90, 42);
  ctx.lineTo(148, 154);
  ctx.quadraticCurveTo(90, 162, 32, 154);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#e57249';
  ctx.fillRect(30, 84, 120, 14);
  ctx.fillStyle = '#4cb3a7';
  ctx.fillRect(30, 134, 120, 14);

  // Zigzag pattern along terracotta band
  ctx.strokeStyle = '#fff5d8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 44; x <= 136; x += 12) {
    ctx.lineTo(x, ((x - 44) / 12) % 2 === 0 ? 87 : 95);
  }
  ctx.stroke();
  ctx.restore();

  // Re-stroke tent outline cleanly
  ctx.strokeStyle = '#62361a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, 42);
  ctx.lineTo(148, 154);
  ctx.quadraticCurveTo(90, 162, 32, 154);
  ctx.closePath();
  ctx.stroke();

  // Open warm tent doorway + folded flaps
  ctx.fillStyle = '#663a1e';
  ctx.beginPath();
  ctx.moveTo(90, 102);
  ctx.lineTo(110, 156);
  ctx.lineTo(70, 156);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f2c889';
  ctx.beginPath();
  ctx.moveTo(90, 102);
  ctx.lineTo(70, 156);
  ctx.lineTo(62, 146);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(90, 102);
  ctx.lineTo(110, 156);
  ctx.lineTo(118, 146);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm campfire next to teepee
  ctx.strokeStyle = '#5c3417';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#8b5125';
  ctx.beginPath();
  ctx.roundRect(136, 144, 36, 8, 3);
  ctx.fill();
  ctx.stroke();

  // River stones around campfire
  ctx.fillStyle = '#8e7f74';
  for (const sx of [137, 148, 160, 171]) {
    ctx.beginPath();
    ctx.ellipse(sx, 153, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Dancing campfire flames
  ctx.fillStyle = '#ff7b2e';
  ctx.beginPath();
  ctx.moveTo(142, 146);
  ctx.quadraticCurveTo(138, 126, 154, 110);
  ctx.quadraticCurveTo(170, 126, 166, 146);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe26a';
  ctx.beginPath();
  ctx.moveTo(148, 146);
  ctx.quadraticCurveTo(146, 132, 154, 122);
  ctx.quadraticCurveTo(162, 132, 160, 146);
  ctx.closePath();
  ctx.fill();

  // Floating embers
  ctx.fillStyle = '#ffe985';
  ctx.beginPath();
  ctx.arc(148, 103, 2.8, 0, Math.PI * 2);
  ctx.arc(161, 98, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarTreeBuilt(ctx: CanvasRenderingContext2D) {
  // Magical starlight wishing halo
  const halo = ctx.createRadialGradient(90, 84, 10, 90, 84, 78);
  halo.addColorStop(0, 'rgba(255, 244, 166, 0.85)');
  halo.addColorStop(0.55, 'rgba(155, 200, 255, 0.34)');
  halo.addColorStop(1, 'rgba(140, 170, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(90, 84, 78, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow
  ctx.fillStyle = 'rgba(32, 44, 76, 0.24)';
  ctx.beginPath();
  ctx.ellipse(90, 190, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sturdy storybook trunk with flared roots
  ctx.fillStyle = '#8e5a34';
  ctx.strokeStyle = '#4e2f19';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 118);
  ctx.quadraticCurveTo(78, 164, 58, 188);
  ctx.quadraticCurveTo(90, 194, 122, 188);
  ctx.quadraticCurveTo(102, 164, 104, 118);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing tree hollow
  ctx.fillStyle = '#ffe68c';
  ctx.strokeStyle = '#4e2f19';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(90, 158, 7.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Layered starry twilight canopy
  const puffs: Array<{ x: number; y: number; r: number; fill: string }> = [
    { x: 54, y: 106, r: 28, fill: '#4876a8' },
    { x: 126, y: 106, r: 28, fill: '#4876a8' },
    { x: 90, y: 112, r: 32, fill: '#5484b8' },
    { x: 64, y: 78, r: 30, fill: '#6496c9' },
    { x: 116, y: 78, r: 30, fill: '#6496c9' },
    { x: 90, y: 66, r: 34, fill: '#7db0e0' },
  ];
  for (const p of puffs) {
    ctx.fillStyle = p.fill;
    ctx.strokeStyle = '#314f75';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Soft canopy interior fill to unify puffs cleanly
  ctx.fillStyle = '#6b9ed1';
  ctx.beginPath();
  ctx.ellipse(90, 90, 44, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hanging wishing stars & glowing ribbons
  const charms = [
    { x: 50, y: 126, len: 16, color: '#fff08a' },
    { x: 74, y: 106, len: 14, color: '#ffc4df' },
    { x: 108, y: 108, len: 14, color: '#a8f0ff' },
    { x: 130, y: 126, len: 16, color: '#fff08a' },
  ];
  for (const ch of charms) {
    ctx.strokeStyle = 'rgba(255, 245, 195, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ch.x, ch.y - ch.len);
    ctx.lineTo(ch.x, ch.y);
    ctx.stroke();

    ctx.fillStyle = ch.color;
    ctx.strokeStyle = '#c88d28';
    ctx.lineWidth = 1.6;
    drawFivePointStar(ctx, ch.x, ch.y + 4, 8, 3.8);
    ctx.fill();
    ctx.stroke();
  }

  // Twinkling dots tucked in foliage
  ctx.fillStyle = '#fff9c4';
  for (const dot of [
    { x: 68, y: 66, r: 3.2 },
    { x: 112, y: 68, r: 3.2 },
    { x: 90, y: 84, r: 3.6 },
    { x: 56, y: 96, r: 2.6 },
    { x: 124, y: 94, r: 2.6 },
  ]) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiant golden wishing star crowning the treetop
  ctx.fillStyle = '#ffe96b';
  ctx.strokeStyle = '#c97e16';
  ctx.lineWidth = 2.6;
  drawFivePointStar(ctx, 90, 32, 16, 7.5);
  ctx.fill();
  ctx.stroke();

  // Cozy speckled dinosaur egg nest tucked warmly at the tree roots (江西赣州·星光蛋巢树)
  ctx.fillStyle = '#b47438';
  ctx.strokeStyle = '#5c3416';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(90, 184, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const eggs = [
    { x: 81, y: 179, rot: -0.22 },
    { x: 99, y: 179, rot: 0.22 },
    { x: 90, y: 176, rot: 0 },
  ];
  for (const e of eggs) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.rot);
    ctx.fillStyle = '#fff9ea';
    ctx.strokeStyle = '#7b532c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#73bf94';
    ctx.beginPath();
    ctx.arc(-1.8, -1.6, 1.5, 0, Math.PI * 2);
    ctx.arc(2.1, 1.8, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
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
  private landmarkMeshes: Record<string, { built: THREE.Group; unbuilt?: THREE.Group }> = {};
  private windmillBladesMesh: THREE.Mesh | null = null;
  private routeCanvas: HTMLCanvasElement;
  private routeCtx: CanvasRenderingContext2D;
  private routeTexture: THREE.CanvasTexture | null = null;
  private routeMesh: THREE.Mesh | null = null;
  private routeDirty = true;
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
  private routes: RouteSegmentState[] = [];
  private parallaxTarget = { x: 0, y: 0 };
  private parallaxCurr = { x: 0, y: 0 };

  private rafId: number | null = null;
  private paused = false;
  private lastTime = 0;
  private elapsed = 0;
  private onProjectLandmarks?: (positions: LandmarkScreenPos[]) => void;
  private onDinoTap?: (dinoName: string, screenX: number, screenY: number) => void;
  private onRouteUnlocked?: (fromId: RegionId, toId: RegionId) => void;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    callbacks: {
      onProjectLandmarks?: (positions: LandmarkScreenPos[]) => void;
      onDinoTap?: (dinoName: string, screenX: number, screenY: number) => void;
      onRouteUnlocked?: (fromId: RegionId, toId: RegionId) => void;
    }
  ) {
    this.container = container;
    this.onProjectLandmarks = callbacks.onProjectLandmarks;
    this.onDinoTap = callbacks.onDinoTap;
    this.onRouteUnlocked = callbacks.onRouteUnlocked;
    this.useWebGL = supportsWebGL();

    this.routeCanvas = document.createElement('canvas');
    this.routeCanvas.width = ROUTE_CANVAS_W;
    this.routeCanvas.height = ROUTE_CANVAS_H;
    this.routeCtx = this.routeCanvas.getContext('2d')!;

    this.initSharedParticles();
    this.initSharedActors();
    this.initSharedRoutes();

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

    this.syncRoutes(true);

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
    // Gentle river shimmer along Sichuan's winding turquoise river
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        kind: 'waterfall',
        phase: Math.random(),
        speed: 0.34 + Math.random() * 0.2,
        baseU: 0.445 + (Math.random() - 0.5) * 0.03,
        baseV: 0.48,
        driftX: 0.032,
        driftY: 0.14,
        color: '#e8fbff',
        size: 0.2,
      });
    }
    // Soft warm glow motes near Yunnan red-rock valley
    for (let i = 0; i < 6; i++) {
      const isEmber = i % 2 === 0;
      this.particles.push({
        kind: 'volcano',
        phase: Math.random(),
        speed: 0.2 + Math.random() * 0.14,
        baseU: 0.44 + (Math.random() - 0.5) * 0.03,
        baseV: 0.72,
        driftX: (Math.random() - 0.3) * 0.03,
        driftY: -0.07,
        color: isEmber ? '#ffd07d' : '#ffe9cc',
        size: isEmber ? 0.14 : 0.28,
      });
    }
    // Calm gliding seabirds across northern & eastern skies
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        kind: 'bird',
        phase: i * 0.25 + Math.random() * 0.1,
        speed: 0.042 + Math.random() * 0.014,
        baseU: 0.06,
        baseV: 0.10 + i * 0.04,
        driftX: 0.88,
        driftY: 0.025,
        color: '#ffffff',
        size: 0.34,
      });
    }
    // Subtle sparkles over East China Sea & Shandong coast
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        kind: 'sparkle',
        phase: Math.random() * Math.PI * 2,
        speed: 1.6 + Math.random() * 1.1,
        baseU: 0.76 + Math.random() * 0.14,
        baseV: 0.46 + Math.random() * 0.18,
        driftX: 0,
        driftY: 0,
        color: '#ffffff',
        size: 0.16,
      });
    }
  }

  private initSharedRoutes() {
    this.routes = [];
    for (let i = 0; i < REGIONS.length - 1; i++) {
      const fromRegion = REGIONS[i];
      const toRegion = REGIONS[i + 1];
      const key = `${fromRegion.id}->${toRegion.id}`;
      const fallbackCtrl = {
        u: (fromRegion.mapAnchor.u + toRegion.mapAnchor.u) / 2,
        v: (fromRegion.mapAnchor.v + toRegion.mapAnchor.v) / 2 - 0.06,
      };
      this.routes.push({
        def: {
          key,
          fromId: fromRegion.id,
          toId: toRegion.id,
          from: fromRegion.mapAnchor,
          to: toRegion.mapAnchor,
          ctrl: ROUTE_CTRL_POINTS[key] ?? fallbackCtrl,
        },
        visible: false,
        animating: false,
        progress: 0,
      });
    }
  }

  /**
   * Syncs progressive exploration routes with region completion state.
   * Segment i (REGIONS[i] -> REGIONS[i+1]) stays hidden until REGIONS[i] is complete.
   * The first time a newly unlocked route is viewed on the map, it draws smoothly along
   * its curved storybook trail, plays discovery chime + voiceover, and highlights the next pin.
   */
  public syncRoutes(allowRevealAnimation = true) {
    const newlyUnlocked: Array<{ fromId: RegionId; toId: RegionId }> = [];

    for (const seg of this.routes) {
      const unlocked = storage.isRegionComplete(seg.def.fromId);
      if (unlocked) {
        const alreadySeen = storage.hasSeenUnlockedRoute(seg.def.key);
        if (!alreadySeen && allowRevealAnimation) {
          storage.markUnlockedRouteSeen(seg.def.key);
          seg.visible = true;
          seg.animating = true;
          seg.progress = 0;
          newlyUnlocked.push({ fromId: seg.def.fromId, toId: seg.def.toId });
        } else {
          seg.visible = true;
          if (!seg.animating) {
            seg.progress = 1;
          }
        }
      } else {
        seg.visible = false;
        seg.animating = false;
        seg.progress = 0;
      }
    }

    this.routeDirty = true;

    if (newlyUnlocked.length > 0) {
      audio.sfxDiscovery();
      void audio.playVoice('route_unlocked');
      for (const item of newlyUnlocked) {
        this.onRouteUnlocked?.(item.fromId, item.toId);
      }
    }
  }

  private redrawRouteCanvas(t: number) {
    const hasVisible = this.routes.some((r) => r.visible);
    if (!hasVisible && !this.routeDirty) return;

    const ctx = this.routeCtx;
    const W = ROUTE_CANVAS_W;
    const H = ROUTE_CANVAS_H;
    ctx.clearRect(0, 0, W, H);

    if (!hasVisible) {
      this.routeDirty = false;
      if (this.routeTexture) this.routeTexture.needsUpdate = true;
      return;
    }

    for (const seg of this.routes) {
      if (!seg.visible || seg.progress <= 0.002) continue;

      const drawnT = seg.animating ? easeOutCubic(seg.progress) : 1;
      const p0 = { x: seg.def.from.u * W, y: seg.def.from.v * H };
      const pc = { x: seg.def.ctrl.u * W, y: seg.def.ctrl.v * H };
      const p1 = { x: seg.def.to.u * W, y: seg.def.to.v * H };

      const steps = Math.max(8, Math.round(48 * drawnT));
      const pts: Array<{ x: number; y: number }> = [];
      for (let s = 0; s <= steps; s++) {
        const u = (s / steps) * drawnT;
        const pt = evalQuadBezier(p0, pc, p1, u);
        pts.push({ x: pt.x, y: pt.y });
      }

      if (pts.length >= 2) {
        const tracePath = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
        };

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Soft warm amber-brown shadow outline underneath dashed trail
        ctx.setLineDash([12, 11]);
        ctx.lineDashOffset = -t * 14;
        ctx.strokeStyle = 'rgba(138, 82, 24, 0.38)';
        ctx.lineWidth = 8.5;
        tracePath();
        ctx.stroke();

        // Warm golden-cream storybook dashed trail
        ctx.strokeStyle = 'rgba(255, 245, 204, 0.94)';
        ctx.lineWidth = 4.6;
        tracePath();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Subtle miniature dinosaur pawprints stepping along the curved route
      const pawPositions = [0.24, 0.5, 0.76];
      for (const pf of pawPositions) {
        if (pf <= drawnT - 0.04) {
          const pt = evalQuadBezier(p0, pc, p1, pf);
          drawMiniDinoPaw(ctx, pt.x, pt.y, pt.angle, 0.95);
        }
      }

      // Gentle flowing golden sparkle dots moving from Region i -> Region i+1
      const flowCount = seg.animating ? 1 : 2;
      for (let k = 0; k < flowCount; k++) {
        const flowT = ((t * 0.24 + k * 0.5) % 1) * drawnT;
        if (flowT < 0.06 || flowT > drawnT - 0.04) continue;
        const pt = evalQuadBezier(p0, pc, p1, flowT);
        const alpha = Math.sin((flowT / drawnT) * Math.PI) * 0.88;
        const glow = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, 10);
        glow.addColorStop(0, `rgba(255, 248, 185, ${alpha.toFixed(2)})`);
        glow.addColorStop(0.5, `rgba(255, 206, 86, ${(alpha * 0.55).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(255, 206, 86, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 253, 232, ${alpha.toFixed(2)})`;
        drawFourPointSparkle(ctx, pt.x, pt.y, 4.8);
        ctx.fill();
      }

      // Glowing golden comet head while the newly-unlocked route is drawing itself
      if (seg.animating && drawnT < 0.995) {
        const tip = evalQuadBezier(p0, pc, p1, drawnT);
        const halo = ctx.createRadialGradient(tip.x, tip.y, 2, tip.x, tip.y, 20);
        halo.addColorStop(0, 'rgba(255, 252, 215, 0.98)');
        halo.addColorStop(0.5, 'rgba(255, 208, 88, 0.65)');
        halo.addColorStop(1, 'rgba(255, 208, 88, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff9d6';
        ctx.strokeStyle = '#d98a1c';
        ctx.lineWidth = 1.6;
        drawFourPointSparkle(ctx, tip.x, tip.y, 9.5);
        ctx.fill();
        ctx.stroke();
      }
    }

    this.routeDirty = false;
    if (this.routeTexture) {
      this.routeTexture.needsUpdate = true;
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
    this.scene.background = new THREE.Color('#6ecad3');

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

    // Backdrop + China 2.5D paper-cut map
    const oceanTex = makeCanvasTexture(256, 256, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#89d9df');
      g.addColorStop(0.5, '#62beca');
      g.addColorStop(1, '#3a9ca9');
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

    // Progressive exploration route overlay plane (shared CanvasTexture for 100% WebGL/2D parity)
    this.routeTexture = new THREE.CanvasTexture(this.routeCanvas);
    this.routeTexture.colorSpace = THREE.SRGBColorSpace;
    this.routeTexture.minFilter = THREE.LinearFilter;
    this.routeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_W, MAP_H),
      new THREE.MeshBasicMaterial({
        map: this.routeTexture,
        transparent: true,
        depthWrite: false,
      })
    );
    this.routeMesh.position.z = 1.45;
    this.worldGroup.add(this.routeMesh);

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

    const findRegion = (id: string) => REGIONS.find((r) => String(r.id) === id);

    const forestR = findRegion('forest');
    if (forestR) {
      const fL = forestR.landmarkAnchor;
      this.landmarkMeshes.forest = {
        built: addLandmark(1.75, 1.12, 220, 140, drawBridgeBuilt, fL.u, fL.v, 1.8),
        unbuilt: addLandmark(1.45, 0.88, 180, 110, drawBridgeBroken, fL.u, fL.v, 1.7),
      };
    }

    const volcanoR = findRegion('volcano');
    if (volcanoR) {
      const vL = volcanoR.landmarkAnchor;
      this.landmarkMeshes.volcano = {
        built: addLandmark(1.15, 1.3, 160, 180, drawLanternBuilt, vL.u, vL.v, 1.8),
      };
    }

    const bayR = findRegion('bay');
    if (bayR) {
      const bL = bayR.landmarkAnchor;
      this.landmarkMeshes.bay = {
        built: addLandmark(1.15, 1.5, 160, 210, drawLighthouseBuilt, bL.u, bL.v, 1.8),
      };
    }

    const grasslandR = findRegion('grassland');
    if (grasslandR) {
      const gL = grasslandR.landmarkAnchor;
      const windmillGroup = addLandmark(
        1.26,
        1.4,
        180,
        200,
        (c) => drawWindmillBuilt(c, false),
        gL.u,
        gL.v,
        1.8
      );
      const bladesMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.12, 1.12),
        new THREE.MeshBasicMaterial({
          map: makeCanvasTexture(160, 160, drawWindmillBlades),
          transparent: true,
        })
      );
      bladesMesh.position.set(0, 1.4 * 0.13, 0.04);
      windmillGroup.add(bladesMesh);
      this.windmillBladesMesh = bladesMesh;
      this.landmarkMeshes.grassland = { built: windmillGroup };
    }

    const rainbowR = findRegion('rainbow');
    if (rainbowR) {
      const rL = rainbowR.landmarkAnchor;
      this.landmarkMeshes.rainbow = {
        built: addLandmark(1.76, 1.2, 220, 150, drawRainbowBuilt, rL.u, rL.v, 1.8),
      };
    }

    const tribeR = findRegion('tribe');
    if (tribeR) {
      const tL = tribeR.landmarkAnchor;
      this.landmarkMeshes.tribe = {
        built: addLandmark(1.5, 1.35, 200, 180, drawTentBuilt, tL.u, tL.v, 1.8),
      };
    }

    const starforestR = findRegion('starforest');
    if (starforestR) {
      const sL = starforestR.landmarkAnchor;
      this.landmarkMeshes.starforest = {
        built: addLandmark(1.26, 1.47, 180, 210, drawStarTreeBuilt, sL.u, sL.v, 1.8),
      };
    }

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
      grasslandBuilt: mk(180, 200, (c) => drawWindmillBuilt(c, false)),
      grasslandBlades: mk(160, 160, drawWindmillBlades),
      rainbowBuilt: mk(220, 150, drawRainbowBuilt),
      tribeBuilt: mk(200, 180, drawTentBuilt),
      starforestBuilt: mk(180, 210, drawStarTreeBuilt),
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

    for (const seg of this.routes) {
      if (seg.visible && seg.animating) {
        seg.progress = Math.min(1, seg.progress + dt / ROUTE_REVEAL_DURATION);
        if (seg.progress >= 1) {
          seg.progress = 1;
          seg.animating = false;
        }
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

    if (this.windmillBladesMesh) {
      this.windmillBladesMesh.rotation.z = -t * 0.85;
    }

    this.redrawRouteCanvas(t);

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

    // Layer 0: Seamless turquoise ocean gradient matching China map edges
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#89d9df');
    grad.addColorStop(0.5, '#62beca');
    grad.addColorStop(1, '#3a9ca9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const pxOff = -this.parallaxCurr.x * 16;
    const pyOff = this.parallaxCurr.y * 10;

    ctx.save();
    ctx.translate(pxOff, pyOff);

    // Layer 1: China 2.5D paper-cut diorama map
    if (this.mapImg?.complete && this.mapImg.naturalWidth > 0) {
      ctx.drawImage(this.mapImg, r.x, r.y, r.w, r.h);
    }

    // Layer 1.5: Progressive curved exploration routes (100% parity with WebGL)
    this.redrawRouteCanvas(t);
    ctx.drawImage(this.routeCanvas, r.x, r.y, r.w, r.h);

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
    const drawLm = (canvas: HTMLCanvasElement | undefined, u: number, v: number, scaleH: number) => {
      if (!canvas) return;
      const dh = r.h * scaleH;
      const dw = dh * (canvas.width / canvas.height);
      ctx.drawImage(canvas, r.x + u * r.w - dw / 2, r.y + v * r.h - dh / 2, dw, dh);
    };

    for (const region of REGIONS) {
      const rid = String(region.id);
      const isBuilt = !!built[rid] || storage.isRegionComplete(region.id);
      const { u, v } = region.landmarkAnchor;

      if (rid === 'forest') {
        drawLm(
          isBuilt ? this.landmarkCanvases.forestBuilt : this.landmarkCanvases.forestBroken,
          u,
          v,
          isBuilt ? 0.125 : 0.095
        );
      } else if (isBuilt) {
        if (rid === 'volcano') {
          drawLm(this.landmarkCanvases.volcanoBuilt, u, v, 0.13);
        } else if (rid === 'bay') {
          drawLm(this.landmarkCanvases.bayBuilt, u, v, 0.15);
        } else if (rid === 'grassland') {
          const scaleH = 0.145;
          drawLm(this.landmarkCanvases.grasslandBuilt, u, v, scaleH);
          const blades = this.landmarkCanvases.grasslandBlades;
          if (blades) {
            const dh = r.h * scaleH;
            const pxScale = dh / 200;
            const bladeSize = 160 * pxScale;
            const hubX = r.x + u * r.w;
            const hubY = r.y + v * r.h - 26 * pxScale;
            ctx.save();
            ctx.translate(hubX, hubY);
            ctx.rotate(t * 0.85);
            ctx.drawImage(blades, -bladeSize / 2, -bladeSize / 2, bladeSize, bladeSize);
            ctx.restore();
          }
        } else if (rid === 'rainbow') {
          drawLm(this.landmarkCanvases.rainbowBuilt, u, v, 0.13);
        } else if (rid === 'tribe') {
          drawLm(this.landmarkCanvases.tribeBuilt, u, v, 0.138);
        } else if (rid === 'starforest') {
          drawLm(this.landmarkCanvases.starforestBuilt, u, v, 0.15);
        }
      }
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
    this.syncRoutes(true);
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
