import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import {
  RELAY_MIN_DURATION_MS,
  RELAY_WARN_COLOR,
  RELAY_WARNING_WINDOW_MS,
  channelColor,
  channelHex,
  normalizeChannel,
} from '@/systems/EchoCircuitState';
import type { GameScene } from '@/scenes/GameScene';

export interface HarmonicRelayOptions {
  channel?: string;
  durationMs?: number;
}

const INTERACT_RADIUS = 58;

/**
 * Interactive Echo Circuit pylon. Pressing `E` nearby sends a harmonic pulse
 * that solidifies all PhaseBridges on the matching channel for `durationMs`.
 */
export class HarmonicRelay extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly channel: string;
  readonly durationMs: number;

  private promptBadge: Phaser.GameObjects.Text;
  private channelBadge: Phaser.GameObjects.Text;
  private barBg: Phaser.GameObjects.Rectangle;
  private barFill: Phaser.GameObjects.Rectangle;
  private playerNearby = false;
  private activeVisual = false;

  constructor(scene: GameScene, x: number, y: number, options: HarmonicRelayOptions = {}) {
    // Texture is 32x48; shifting y by -8 sits the pedestal flush on the floor tile.
    super(scene, x, y - 8, TEX.relayDormant);

    this.channel = normalizeChannel(options.channel ?? 'a');
    this.durationMs = Math.max(RELAY_MIN_DURATION_MS, Number(options.durationMs ?? 6000));

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(32, 44);
    this.body.setOffset(0, 4);
    scene.groups.relays.add(this);

    const accent = channelColor(this.channel);
    const hexAccent = channelHex(this.channel);

    this.channelBadge = scene.add
      .text(x, this.y + 26, `CH-${this.channel.toUpperCase()}`, {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: hexAccent,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.items + 1);

    this.promptBadge = scene.add
      .text(x, this.y - 36, '[E] PULSE', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#0b1220',
        backgroundColor: hexAccent,
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.effects + 2)
      .setVisible(false);

    this.barBg = scene.add
      .rectangle(x, this.y - 30, 34, 5, 0x0b1220, 0.85)
      .setStrokeStyle(1, accent, 0.65)
      .setDepth(DEPTH.effects + 1)
      .setVisible(false);

    this.barFill = scene.add
      .rectangle(x - 16, this.y - 30, 32, 3, accent, 1)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.effects + 2)
      .setVisible(false);

    scene.tweens.add({
      targets: this,
      y: this.y - 1.5,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.once('destroy', () => {
      this.scene?.tweens.killTweensOf(this);
      this.promptBadge.destroy();
      this.channelBadge.destroy();
      this.barBg.destroy();
      this.barFill.destroy();
    });
  }

  distanceSqTo(px: number, py: number): number {
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy;
  }

  isPlayerInRange(px: number, py: number): boolean {
    const nearby = this.distanceSqTo(px, py) <= INTERACT_RADIUS * INTERACT_RADIUS;
    if (nearby !== this.playerNearby) {
      this.playerNearby = nearby;
      this.promptBadge.setVisible(nearby);
    }
    return nearby;
  }

  syncChannelState(remainingMs: number, totalMs: number): void {
    const active = remainingMs > 0;
    if (active !== this.activeVisual) {
      this.activeVisual = active;
      this.setTexture(active ? TEX.relayActive : TEX.relayDormant);
      if (active) this.setTint(channelColor(this.channel));
      else this.clearTint();
      this.barBg.setVisible(active);
      this.barFill.setVisible(active);
    }

    if (active) {
      const ratio = Phaser.Math.Clamp(remainingMs / Math.max(1, totalMs), 0, 1);
      this.barFill.width = Math.max(1, 32 * ratio);
      const warn = remainingMs <= RELAY_WARNING_WINDOW_MS;
      this.barFill.setFillStyle(warn ? RELAY_WARN_COLOR : channelColor(this.channel), 1);
      this.promptBadge.setY(this.y - 38);
    } else {
      this.promptBadge.setY(this.y - 34);
    }
  }

  playPulseVisual(): void {
    const color = channelColor(this.channel);
    const ring = this.scene.add
      .circle(this.x, this.y - 12, 8, color, 0)
      .setStrokeStyle(3, color, 0.95)
      .setDepth(DEPTH.effects);

    this.scene.tweens.add({
      targets: ring,
      scale: 7,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }
}
