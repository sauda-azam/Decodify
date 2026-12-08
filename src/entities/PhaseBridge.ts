import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import {
  RELAY_WARN_COLOR,
  channelColor,
  channelHex,
  normalizeChannel,
} from '@/systems/EchoCircuitState';
import type { GameScene } from '@/scenes/GameScene';

export { channelColor };

export interface PhaseBridgeOptions {
  channel?: string;
  widthTiles?: number;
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
  private readonly accentColor: number;
  private isActive = false;
  private graceTimer?: Phaser.Time.TimerEvent;
  private endCaps: Phaser.GameObjects.Rectangle[] = [];
  private channelTag: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: PhaseBridgeOptions = {}) {
    const widthTiles = Math.max(1, Math.round(options.widthTiles ?? 3));
    const widthPx = widthTiles * GAME.TILE_SIZE;

    super(scene, x, y, widthPx, 20, TEX.bridgeInactive);

    this.channel = normalizeChannel(options.channel ?? 'a');
    this.widthTiles = widthTiles;
    this.accentColor = channelColor(this.channel);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platforms);

    this.body.setSize(widthPx, 16);
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;
    scene.groups.phaseBridges.add(this);

    const leftCap = scene.add
      .rectangle(x - widthPx / 2 + 2, y, 4, 18, this.accentColor, 0.85)
      .setDepth(DEPTH.platforms + 1);
    const rightCap = scene.add
      .rectangle(x + widthPx / 2 - 2, y, 4, 18, this.accentColor, 0.85)
      .setDepth(DEPTH.platforms + 1);
    this.endCaps.push(leftCap, rightCap);

    this.channelTag = scene.add
      .text(x, y, this.channel.toUpperCase(), {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: channelHex(this.channel),
        stroke: '#0b1220',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.platforms + 2)
      .setAlpha(0.8);

    this.deactivateImmediately();

    this.once('destroy', () => {
      this.scene?.tweens.killTweensOf(this);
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
    this.scene.tweens.killTweensOf(this);

    const newlyActivated = !this.isActive;
    this.isActive = true;
    this.setTexture(TEX.bridgeActive);
    this.setTint(this.accentColor);
    this.setAlpha(1);
    this.setScale(1, newlyActivated ? 1.3 : 1);
    this.body.enable = true;
    this.channelTag.setAlpha(0.95);
    this.endCaps.forEach((cap) => cap.setFillStyle(this.accentColor, 1));

    if (newlyActivated) {
      this.scene.tweens.add({
        targets: this,
        scaleY: 1,
        duration: 150,
        ease: 'Back.easeOut',
      });
    }
  }

  setWarning(flashWarn: boolean): void {
    if (!this.isActive) return;
    if (flashWarn) {
      this.setTint(RELAY_WARN_COLOR);
      this.setAlpha(0.8);
      this.endCaps.forEach((cap) => cap.setFillStyle(RELAY_WARN_COLOR, 1));
    } else {
      this.setTint(this.accentColor);
      this.setAlpha(1);
      this.endCaps.forEach((cap) => cap.setFillStyle(this.accentColor, 1));
    }
  }

  /**
   * Brief grace flicker before collision turns off so players near an edge
   * are not dropped unfairly on the exact millisecond a timer hits zero.
   */
  beginGraceDeactivate(): void {
    if (!this.isActive) return;
    this.graceTimer?.remove(false);
    this.setTint(RELAY_WARN_COLOR);
    this.setAlpha(0.52);
    this.endCaps.forEach((cap) => cap.setFillStyle(RELAY_WARN_COLOR, 0.85));
    this.graceTimer = this.scene.time.delayedCall(260, () => {
      this.deactivateImmediately();
    });
  }

  deactivateImmediately(): void {
    this.graceTimer?.remove(false);
    this.graceTimer = undefined;
    this.scene?.tweens.killTweensOf(this);
    this.isActive = false;
    this.setTexture(TEX.bridgeInactive);
    this.setTint(this.accentColor);
    this.setScale(1, 1);
    this.setAlpha(0.65);
    this.body.enable = false;
    this.channelTag.setAlpha(0.65);
    this.endCaps.forEach((cap) => cap.setFillStyle(this.accentColor, 0.55));
  }
}
