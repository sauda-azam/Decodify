import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  npc: 'npc',
  coin: 'coin',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  tileRuinTop: 'tile-ruin-top',
  tileRuinBody: 'tile-ruin-body',
  tileRuinOneway: 'tile-ruin-oneway',
  relayDormant: 'relay-dormant',
  relayActive: 'relay-active',
  bridgeInactive: 'bridge-inactive',
  bridgeActive: 'bridge-active',
  checkpointDormant: 'checkpoint-dormant',
  checkpointActive: 'checkpoint-active',
  sentinel: 'sentinel',
  relic: 'relic',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 0, 32, 32);

  // subtle banding so large ground masses do not look flat
  ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#4fae56';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#6fd272';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 9, 32, 2);

  // little blades poking down into the dirt
  ctx.fillStyle = '#4fae56';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawRuinBody(ctx: Ctx): void {
  ctx.fillStyle = '#252f42';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#1b2231';
  ctx.fillRect(0, 16, 32, 16);
  // carved stone bricks
  ctx.strokeStyle = 'rgba(126, 242, 208, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 15);
  ctx.strokeRect(0.5, 16.5, 15, 15);
  ctx.strokeRect(16.5, 16.5, 15, 15);
  // subtle glowing rune speck
  ctx.fillStyle = 'rgba(94, 234, 212, 0.25)';
  ctx.fillRect(14, 7, 4, 2);
}

function drawRuinTop(ctx: Ctx): void {
  drawRuinBody(ctx);
  ctx.fillStyle = '#384763';
  ctx.fillRect(0, 0, 32, 8);
  ctx.fillStyle = '#5eead4';
  ctx.fillRect(0, 0, 32, 2);
  ctx.fillStyle = 'rgba(94, 234, 212, 0.35)';
  ctx.fillRect(4, 5, 6, 2);
  ctx.fillRect(20, 5, 6, 2);
}

function drawRuinOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#5eead4';
  ctx.fillRect(0, 6, 32, 2);
  ctx.fillStyle = 'rgba(94, 234, 212, 0.35)';
  ctx.fillRect(5, 10, 5, 2);
  ctx.fillRect(22, 10, 5, 2);
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#e8ab63';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  // a hint of support so the platform reads as solid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // base
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(3, 27, 26, 5);
  // coil
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  // top plate
  ctx.fillStyle = '#ef476f';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff7a99';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#b07a3c';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#d79a55';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#5d3d1c';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(9, 8, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8790a';
  ctx.fillRect(11, 7, 2, 10);
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // pole
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  // ball on top
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // flag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8ba5';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // antenna
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // body
  ctx.fillStyle = '#5aa9f2';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#8ac6ff';
  rounded(ctx, 9, 8, 14, 8, 5);
  ctx.fill();
  // visor
  ctx.fillStyle = '#122030';
  rounded(ctx, 9, 14, 14, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  circle(ctx, 13, 17, 1.6);
  ctx.fill();
  circle(ctx, 19, 17, 1.6);
  ctx.fill();
  // feet
  ctx.fillStyle = '#2f5f8f';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  // two 32×32 frames side by side
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#8f5cf7';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#b58bff';
    rounded(ctx, ox + 8, top + 2, 16, 7, 5);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8, 3);
    ctx.fill();
    circle(ctx, ox + 20, top + 8, 3);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    circle(ctx, ox + 12.8, top + 8.4, 1.4);
    ctx.fill();
    circle(ctx, ox + 20.8, top + 8.4, 1.4);
    ctx.fill();

    // feet
    ctx.fillStyle = '#4a2f99';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

function drawHero(ctx: Ctx): void {
  const ink = '#241a12';
  const body = '#f7a83c';
  const bodyDark = '#d9842a';
  const scarf = '#ef476f';
  const shoe = '#2c2f3a';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      // jump: feet tucked
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      // fall: feet spread
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // shoes
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();

    // body
    ctx.fillStyle = body;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.fill();
    ctx.fillStyle = bodyDark;
    rounded(ctx, ox + 8, 21 + bob, 16, 6, 5);
    ctx.fill();

    // scarf
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 16 + bob, 16, 4, 2);
    ctx.fill();
    ctx.fillRect(ox + 21, 18 + bob, 5, 3);

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 13, 12.5 + bob, 2.9);
    ctx.fill();
    circle(ctx, ox + 20, 12.5 + bob, 2.9);
    ctx.fill();

    if (hurt) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      [13, 20].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.6, 11 + bob);
        ctx.lineTo(ox + x + 1.6, 14.2 + bob);
        ctx.moveTo(ox + x + 1.6, 11 + bob);
        ctx.lineTo(ox + x - 1.6, 14.2 + bob);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = ink;
      circle(ctx, ox + 14, 13.2 + bob, 1.3);
      ctx.fill();
      circle(ctx, ox + 21, 13.2 + bob, 1.3);
      ctx.fill();
    }

    // arms
    ctx.fillStyle = body;
    if (index === 5) {
      rounded(ctx, ox + 5, 10 + bob, 4, 8, 2);
      ctx.fill();
    } else {
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 15 + bob, 4, 7, 2);
      ctx.fill();
    }

    // outline
    ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ----------------------------------------------------- Echo Circuit & cast */

function drawRelay(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 48);
  // stone pedestal
  ctx.fillStyle = '#2b3445';
  rounded(ctx, 4, 38, 24, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.fillRect(6, 38, 20, 3);

  // ancient pillar shaft
  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 16, 12, 22);
  ctx.fillStyle = '#475569';
  ctx.fillRect(11, 16, 4, 22);

  // circuit runes
  ctx.fillStyle = active ? '#5eead4' : '#64748b';
  ctx.fillRect(14, 22, 4, 2);
  ctx.fillRect(15, 24, 2, 10);

  // outer tuning fork prongs
  ctx.fillStyle = '#64748b';
  ctx.fillRect(6, 8, 4, 14);
  ctx.fillRect(22, 8, 4, 14);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(7, 8, 2, 12);
  ctx.fillRect(23, 8, 2, 12);

  // crystal core
  if (active) {
    circle(ctx, 16, 12, 8);
    ctx.fillStyle = 'rgba(94, 234, 212, 0.28)';
    ctx.fill();
  }
  ctx.fillStyle = active ? '#7ef2d0' : '#475569';
  ctx.beginPath();
  ctx.moveTo(16, 3);
  ctx.lineTo(21, 12);
  ctx.lineTo(16, 21);
  ctx.lineTo(11, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = active ? '#e0fff8' : '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(16, 6);
  ctx.lineTo(18.5, 12);
  ctx.lineTo(16, 16);
  ctx.lineTo(13.5, 12);
  ctx.closePath();
  ctx.fill();
}

function drawPhaseBridge(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 20);
  if (!active) {
    // Neutral holographic wireframe tinted per-channel in PhaseBridge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(1.5, 3.5, 29, 13);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(2, 4, 28, 12);
    return;
  }

  // Neutral luminance bridge tinted by channelColor(channel) in PhaseBridge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(0, 1, 32, 18);
  ctx.fillStyle = '#c8d6e5';
  rounded(ctx, 0, 3, 32, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 3, 32, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(2, 4, 28, 2);
  // energy circuit nodes
  ctx.fillStyle = '#64748b';
  ctx.fillRect(6, 10, 4, 3);
  ctx.fillRect(22, 10, 4, 3);
}

function drawCheckpoint(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 48);
  // base slab
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(5, 40, 22, 8);
  ctx.fillStyle = '#4a5568';
  ctx.fillRect(7, 37, 18, 4);

  // obelisk body
  ctx.fillStyle = '#3b475c';
  ctx.beginPath();
  ctx.moveTo(10, 37);
  ctx.lineTo(12, 10);
  ctx.lineTo(16, 4);
  ctx.lineTo(20, 10);
  ctx.lineTo(22, 37);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#52627a';
  ctx.beginPath();
  ctx.moveTo(12, 37);
  ctx.lineTo(13, 11);
  ctx.lineTo(16, 6);
  ctx.lineTo(16, 37);
  ctx.closePath();
  ctx.fill();

  // rune core
  if (active) {
    circle(ctx, 16, 20, 9);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.32)';
    ctx.fill();
  }
  ctx.fillStyle = active ? '#ffd166' : '#64748b';
  ctx.beginPath();
  ctx.moveTo(16, 13);
  ctx.lineTo(20, 20);
  ctx.lineTo(16, 27);
  ctx.lineTo(12, 20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = active ? '#fff7d6' : '#94a3b8';
  ctx.fillRect(15, 17, 2, 6);
}

function drawSentinel(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, pulse: number) => {
    // outer energy ring
    ctx.strokeStyle = pulse ? '#7ef2d0' : '#38bdf8';
    ctx.lineWidth = 2;
    circle(ctx, ox + 16, 16, 11);
    ctx.stroke();

    // metallic shell
    ctx.fillStyle = '#25324a';
    circle(ctx, ox + 16, 16, 9);
    ctx.fill();
    ctx.fillStyle = '#3b5175';
    circle(ctx, ox + 16, 14, 6);
    ctx.fill();

    // side fins
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 2, 14, 4, 4);
    ctx.fillRect(ox + 26, 14, 4, 4);

    // glowing core eye
    ctx.fillStyle = pulse ? '#ffd166' : '#ff6b6b';
    circle(ctx, ox + 16, 16, 3.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 15, 15, 1.2);
    ctx.fill();
  };
  frame(0, 0);
  frame(32, 1);
}

function drawRelic(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = 'rgba(126, 242, 208, 0.22)';
  ctx.fill();

  ctx.fillStyle = '#14b8a6';
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(20, 12);
  ctx.lineTo(12, 22);
  ctx.lineTo(4, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7ef2d0';
  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.lineTo(17, 12);
  ctx.lineTo(12, 19);
  ctx.lineTo(7, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, 7, 2, 5);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.tileRuinBody, 32, 32, drawRuinBody);
  makeCanvas(scene, TEX.tileRuinTop, 32, 32, drawRuinTop);
  makeCanvas(scene, TEX.tileRuinOneway, 32, 32, drawRuinOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.relayDormant, 32, 48, (ctx) => drawRelay(ctx, false));
  makeCanvas(scene, TEX.relayActive, 32, 48, (ctx) => drawRelay(ctx, true));
  makeCanvas(scene, TEX.bridgeInactive, 32, 20, (ctx) => drawPhaseBridge(ctx, false));
  makeCanvas(scene, TEX.bridgeActive, 32, 20, (ctx) => drawPhaseBridge(ctx, true));
  makeCanvas(scene, TEX.checkpointDormant, 32, 48, (ctx) => drawCheckpoint(ctx, false));
  makeCanvas(scene, TEX.checkpointActive, 32, 48, (ctx) => drawCheckpoint(ctx, true));
  makeCanvas(scene, TEX.sentinel, 64, 32, drawSentinel);
  makeCanvas(scene, TEX.relic, 24, 24, drawRelic);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
  addStripFrames(scene, TEX.sentinel, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
