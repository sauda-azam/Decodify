import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { seededRandom } from '@/utils/math';
import type { Theme } from '@/types';

/**
 * Multi-layer parallax backdrop with theme-aware stars, ancient monolith
 * silhouettes, hills, and clouds.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const r = (theme.sky >> 16) & 0xff;
  const g = (theme.sky >> 8) & 0xff;
  const b = theme.sky & 0xff;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  const isDarkSky = luminance < 110;

  if (isDarkSky) {
    const stars = scene.add.graphics().setScrollFactor(0.05).setDepth(DEPTH.background + 1);
    const rand = seededRandom(42);
    const starSpan = widthPx * 0.1 + GAME.WIDTH + 120;
    for (let i = 0; i < 90; i++) {
      const sx = rand() * starSpan;
      const sy = 18 + rand() * (GAME.HEIGHT * 0.62);
      const size = rand() > 0.8 ? 2 : 1.5;
      const alpha = 0.35 + rand() * 0.55;
      stars.fillStyle(i % 5 === 0 ? theme.accent : 0xeaf3ff, alpha);
      stars.fillRect(sx, sy, size, size);
    }
  }

  // Sun / astral moon, pinned to the camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(isDarkSky ? theme.accent : 0xffffff, isDarkSky ? 0.14 : 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 78);
  sun.fillStyle(isDarkSky ? 0xdbeafe : 0xffffff, isDarkSky ? 0.22 : 0.3);
  sun.fillCircle(GAME.WIDTH - 150, 110, 48);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  // Distant ruined monolith silhouettes in dark/ancient themes.
  if (isDarkSky) {
    const ruins = scene.add.graphics().setScrollFactor(0.32).setDepth(DEPTH.hills + 0.5);
    ruins.fillStyle(theme.hillNear, 0.55);
    const rand = seededRandom(19);
    for (let x = 90; x < farWidth + 180; x += 220) {
      const h = 80 + Math.floor(rand() * 110);
      const w = 22 + Math.floor(rand() * 18);
      ruins.fillRect(x, GAME.HEIGHT - h - 40, w, h + 40);
      ruins.fillStyle(theme.accent, 0.25);
      ruins.fillRect(x + Math.floor(w / 2) - 1, GAME.HEIGHT - h - 28, 2, 18);
      ruins.fillStyle(theme.hillNear, 0.55);
    }
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, isDarkSky ? 0.35 : 0.75);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}
