import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import {
  RELAY_WARNING_WINDOW_MS,
  RELAY_WARN_COLOR,
  RELAY_WARN_HEX,
  channelColor,
  channelHex,
} from '@/systems/EchoCircuitState';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private checkpointBadge!: Phaser.GameObjects.Text;
  private circuitContainer!: Phaser.GameObjects.Container;
  private circuitLabel!: Phaser.GameObjects.Text;
  private circuitBarFill!: Phaser.GameObjects.Rectangle;
  private interactPill!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.56)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(28, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(46, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(112, 27, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.checkpointBadge = this.add
      .text(245, 27, 'CP ACTIVE', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#0b1220',
        backgroundColor: '#ffd166',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud)
      .setVisible(gameState.checkpoint?.levelId === this.levelId);

    this.add
      .text(GAME.WIDTH / 2, 12, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.add
      .text(GAME.WIDTH / 2, 33, `${this.levelId} · R restart · E relay`, {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    // Active Echo Circuit bar (shown while a Harmonic Relay channel is active)
    const circuitBg = this.add.rectangle(0, 0, 146, 26, 0x0b1220, 0.85).setStrokeStyle(1, 0x5eead4, 0.55);
    this.circuitLabel = this.add
      .text(-64, -5, 'CH-A 6.0s', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#7ef2d0',
      })
      .setOrigin(0, 0.5);
    const barTrack = this.add.rectangle(-64, 6, 128, 4, 0x1e293b, 1).setOrigin(0, 0.5);
    this.circuitBarFill = this.add.rectangle(-64, 6, 128, 4, 0x5eead4, 1).setOrigin(0, 0.5);
    this.circuitContainer = this.add
      .container(GAME.WIDTH - 245, 27, [circuitBg, this.circuitLabel, barTrack, this.circuitBarFill])
      .setDepth(DEPTH.hud)
      .setVisible(false);

    this.livesText = this.add
      .text(GAME.WIDTH - 96, 27, '', { fontFamily: GAME.FONT, fontSize: '19px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.muteText = this.add
      .text(GAME.WIDTH - 62, 27, audio.isMuted() ? 'MUTE' : 'SFX', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: audio.isMuted() ? '#94a3b8' : '#7ef2d0',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const muted = audio.toggleMute();
        if (!muted) {
          audio.unlock();
          audio.startMusic();
        }
      });

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.interactPill = this.add
      .text(GAME.WIDTH / 2, 74, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#0b1220',
        backgroundColor: '#7ef2d0',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setVisible(false);

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffffff',
        backgroundColor: '#0b1220d9',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('checkpoint:activated', ({ levelId }) => {
        if (levelId === this.levelId) this.checkpointBadge.setVisible(true);
      }),
      bus.on('relay:activated', ({ channel, durationMs, remainingMs }) => {
        this.updateCircuitBar(channel, durationMs, remainingMs);
      }),
      bus.on('relay:expired', () => {
        this.circuitContainer.setVisible(false);
      }),
      bus.on('relay:prompt', ({ visible, channel }) => {
        if (visible && channel) {
          this.interactPill
            .setText(`PRESS [E] TO PULSE RELAY CH-${channel.toUpperCase()}`)
            .setVisible(true);
        } else {
          this.interactPill.setVisible(false);
        }
      }),
      bus.on('audio:muted', ({ muted }) => {
        this.muteText
          .setText(muted ? 'MUTE' : 'SFX')
          .setColor(muted ? '#94a3b8' : '#7ef2d0');
      }),
      bus.on('toast', ({ text }) => {
        if (text) this.showToast(text);
        else this.toast.setAlpha(0);
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(350, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private updateCircuitBar(channel: string, durationMs: number, remainingMs: number): void {
    const ratio = Phaser.Math.Clamp(remainingMs / Math.max(1, durationMs), 0, 1);
    const warn = remainingMs <= RELAY_WARNING_WINDOW_MS;
    const color = warn ? RELAY_WARN_COLOR : channelColor(channel);
    this.circuitContainer.setVisible(true);
    this.circuitLabel
      .setText(`CH-${channel.toUpperCase()}  ${(remainingMs / 1000).toFixed(1)}s`)
      .setColor(warn ? RELAY_WARN_HEX : channelHex(channel));
    this.circuitBarFill.width = Math.max(2, 128 * ratio);
    this.circuitBarFill.setFillStyle(color, 1);
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
