import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import type { HarmonicRelay } from '@/entities/HarmonicRelay';
import { channelColor, type PhaseBridge } from '@/entities/PhaseBridge';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import type { GameScene } from '@/scenes/GameScene';

interface ChannelTimer {
  remainingMs: number;
  durationMs: number;
  lastWarnBeepBucket: number;
}

/**
 * Coordinates HarmonicRelays, PhaseBridges, conduit visuals, and proximity
 * interaction (`E`) within a single GameScene lifecycle.
 */
export class EchoCircuit {
  private channels = new Map<string, ChannelTimer>();
  private tetherGraphics: Phaser.GameObjects.Graphics;
  private promptChannel: string | null = null;
  private onPulseCallback?: (channel: string, x: number, y: number) => void;
  private onWarnTickCallback?: () => void;

  constructor(
    private scene: GameScene,
    callbacks?: {
      onPulse?: (channel: string, x: number, y: number) => void;
      onWarnTick?: () => void;
    },
  ) {
    this.onPulseCallback = callbacks?.onPulse;
    this.onWarnTickCallback = callbacks?.onWarnTick;
    this.tetherGraphics = scene.add.graphics().setDepth(DEPTH.tiles + 0.5);
  }

  activate(channel: string, durationMs: number, originX?: number, originY?: number): void {
    const key = channel.toLowerCase();
    this.channels.set(key, {
      remainingMs: durationMs,
      durationMs,
      lastWarnBeepBucket: -1,
    });

    for (const child of this.scene.groups.phaseBridges.getChildren()) {
      const bridge = child as PhaseBridge;
      if (bridge.channel === key) bridge.activate();
    }

    bus.emit('relay:activated', {
      channel: key,
      durationMs,
      remainingMs: durationMs,
    });

    if (originX !== undefined && originY !== undefined) {
      this.onPulseCallback?.(key, originX, originY);
    }
  }

  update(delta: number, playerX: number, playerY: number): void {
    const relays = this.scene.groups.relays.getChildren() as HarmonicRelay[];
    const bridges = this.scene.groups.phaseBridges.getChildren() as PhaseBridge[];

    // 1. Proximity check + interact trigger (`E`)
    let nearestRelay: HarmonicRelay | null = null;
    for (const relay of relays) {
      if (relay.isPlayerInRange(playerX, playerY)) {
        nearestRelay = relay;
      }
    }

    const nextPrompt = nearestRelay ? nearestRelay.channel : null;
    if (nextPrompt !== this.promptChannel) {
      this.promptChannel = nextPrompt;
      bus.emit('relay:prompt', {
        visible: nextPrompt !== null,
        channel: nextPrompt ?? undefined,
      });
    }

    if (input.consumeInteract() && nearestRelay) {
      nearestRelay.playPulseVisual();
      gameState.recordRelayActivation();
      this.activate(
        nearestRelay.channel,
        nearestRelay.durationMs,
        nearestRelay.x,
        nearestRelay.y - 12,
      );
    }

    // 2. Tick active channels & warn before expiration
    for (const [channel, state] of [...this.channels.entries()]) {
      state.remainingMs -= delta;
      if (state.remainingMs <= 0) {
        this.channels.delete(channel);
        for (const bridge of bridges) {
          if (bridge.channel === channel) bridge.beginGraceDeactivate();
        }
        bus.emit('relay:expired', { channel });
        continue;
      }

      if (state.remainingMs <= 1600) {
        const bucket = Math.floor(state.remainingMs / 400);
        if (bucket !== state.lastWarnBeepBucket) {
          state.lastWarnBeepBucket = bucket;
          this.onWarnTickCallback?.();
        }
        const flashAmber = Math.floor(state.remainingMs / 170) % 2 === 0;
        for (const bridge of bridges) {
          if (bridge.channel === channel) bridge.setWarning(flashAmber);
        }
      }

      bus.emit('relay:activated', {
        channel,
        durationMs: state.durationMs,
        remainingMs: state.remainingMs,
      });
    }

    // 3. Sync relay visuals & draw conduit tethers
    this.tetherGraphics.clear();
    for (const relay of relays) {
      const state = this.channels.get(relay.channel);
      relay.syncChannelState(state?.remainingMs ?? 0, state?.durationMs ?? relay.durationMs);

      const active = Boolean(state && state.remainingMs > 0);
      const color = channelColor(relay.channel);
      const alpha = active ? 0.42 : 0.14;

      for (const bridge of bridges) {
        if (bridge.channel !== relay.channel) continue;
        this.drawDashedConduit(relay.x, relay.y - 10, bridge.x, bridge.y, color, alpha);
      }
    }
  }

  private drawDashedConduit(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    alpha: number,
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 8) return;
    const steps = Math.max(4, Math.floor(dist / 16));
    this.tetherGraphics.lineStyle(2, color, alpha);
    for (let i = 0; i < steps; i += 2) {
      const t0 = i / steps;
      const t1 = Math.min(1, (i + 1) / steps);
      this.tetherGraphics.beginPath();
      this.tetherGraphics.moveTo(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0);
      this.tetherGraphics.lineTo(x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1);
      this.tetherGraphics.strokePath();
    }
  }

  destroy(): void {
    this.channels.clear();
    this.tetherGraphics.destroy();
  }
}
