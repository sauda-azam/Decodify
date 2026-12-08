import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface PhaseBridgeOptions {
  channel?: string;
  widthTiles?: number;
}

const CHANNEL_COLORS: Record<string, number> = {
  a: 0x5eead4,
  b: 0xfbbf24,
  c: 0xc084fc,
};

export function channelColor(channel: string): number {
  return CHANNEL_COLORS[channel.toLowerCase()] ?? 0x5eead4;
}

/**
 * A temporary energy bridge controlled by a HarmonicRelay sharing the same channel.
 *
 * Uses one-way top-only collision while active so the player can never become
 * wedged inside a bridge if it materializes around them.
 */
export class PhaseBridge extends Phaser.GameObjects.TileSprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly channel: string;
  readonly widthTiles: number;
  private isActive = false;
  private graceTimer?: Phaser.Time.TimerEvent;
  private endCaps: Phaser.GameObjects.Rectangle[] = [];
  private channelTag: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: PhaseBridgeOptions = {}) {
    const widthTiles = Math.max(1, Math.round(options.widthTiles ?? 3));
    const widthPx = widthTiles * GAME.TILE_SIZE;

    super(scene, x, y, widthPx, 20, TEX.bridgeInactive);

    this.channel = String(options.channel ?? 'a').toLowerCase();
    this.widthTiles = widthTiles;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platforms);

    this.body.setSize(widthPx, 16);
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;
    scene.groups.phaseBridges.add(this);

    const accent = channelColor(this.channel);
    const leftCap = scene.add
      .rectangle(x - widthPx / 2 + 2, y, 4, 18, accent, 0.85)
      .setDepth(DEPTH.platforms + 1);
    const rightCap = scene.add
      .rectangle(x + widthPx / 2 - 2, y, 4, 18, accent, 0.85)
      .setDepth(DEPTH.platforms + 1);
    this.endCaps.push(leftCap, rightCap);

    this.channelTag = scene.add
      .text(x, y, this.channel.toUpperCase(), {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e2f8f5',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.platforms + 2)
      .setAlpha(0.75);

    this.deactivateImmediately();

    this.once('destroy', () => {
      this.graceTimer?.remove(false);
      this.endCaps.forEach((cap) => cap.destroy());
      this.endCaps = [];
      this.channelTag.destroy();
    });
  }

  get bridgeActive(): boolean {
    return this.isActive;
  }

  activate(): void {
    this.graceTimer?.remove(false);
    this.graceTimer = undefined;
    this.isActive = true;
    this.setTexture(TEX.bridgeActive);
    this.clearTint();
    this.setAlpha(1);
    this.body.enable = true;
    this.channelTag.setAlpha(0.95);
    this.endCaps.forEach((cap) => cap.setAlpha(1));
  }

  setWarning(flashAmber: boolean): void {
    if (!this.isActive) return;
    if (flashAmber) {
      this.setTint(0xffb703);
      this.setAlpha(0.78);
    } else {
      this.clearTint();
      this.setAlpha(1);
    }
  }

  /**
   * Brief grace flicker before collision turns off so players near an edge
   * are not dropped unfairly on the exact millisecond a timer hits zero.
   */
  beginGraceDeactivate(): void {
    if (!this.isActive) return;
    this.graceTimer?.remove(false);
    this.setTint(0xffb703);
    this.setAlpha(0.48);
    this.graceTimer = this.scene.time.delayedCall(260, () => {
      this.deactivateImmediately();
    });
  }

  deactivateImmediately(): void {
    this.graceTimer?.remove(false);
    this.graceTimer = undefined;
    this.isActive = false;
    this.setTexture(TEX.bridgeInactive);
    this.clearTint();
    this.setAlpha(0.68);
    this.body.enable = false;
    this.channelTag.setAlpha(0.55);
    this.endCaps.forEach((cap) => cap.setAlpha(0.55));
  }
}
