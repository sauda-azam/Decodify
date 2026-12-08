import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import type { HarmonicRelay } from '@/entities/HarmonicRelay';
import type { PhaseBridge } from '@/entities/PhaseBridge';
import { EchoCircuitState, channelColor } from '@/systems/EchoCircuitState';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Coordinates HarmonicRelays, PhaseBridges, conduit visuals, and proximity
 * interaction (`E`) within a single GameScene lifecycle.
 */
export class EchoCircuit {
  private state = new EchoCircuitState();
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
    const timer = this.state.activate(channel, durationMs);

    for (const child of this.scene.groups.phaseBridges.getChildren()) {
      const bridge = child as PhaseBridge;
      if (bridge.channel === timer.channel) bridge.activate();
    }

    const primary = this.state.getPrimary() ?? {
      channel: timer.channel,
      durationMs: timer.durationMs,
      remainingMs: timer.remainingMs,
    };
    bus.emit('relay:activated', primary);

    if (originX !== undefined && originY !== undefined) {
      this.onPulseCallback?.(timer.channel, originX, originY);
    }
  }

  update(delta: number, playerX: number, playerY: number): void {
    const relays = this.scene.groups.relays.getChildren() as HarmonicRelay[];
    const bridges = this.scene.groups.phaseBridges.getChildren() as PhaseBridge[];

    // 1. Proximity check (nearest relay wins) + interact trigger (`E`)
    let nearestRelay: HarmonicRelay | null = null;
    let nearestDistSq = Infinity;
    for (const relay of relays) {
      if (relay.isPlayerInRange(playerX, playerY)) {
        const distSq = relay.distanceSqTo(playerX, playerY);
        if (distSq < nearestDistSq) {
          nearestDistSq = distSq;
          nearestRelay = relay;
        }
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

    // 2. Tick active channels, apply warning flashes, & expire finished channels
    const stepResult = this.state.step(delta);

    for (const channel of stepResult.expired) {
      for (const bridge of bridges) {
        if (bridge.channel === channel) bridge.beginGraceDeactivate();
      }
      bus.emit('relay:expired', { channel });
    }

    for (const warn of stepResult.warnings) {
      if (warn.beep) this.onWarnTickCallback?.();
      for (const bridge of bridges) {
        if (bridge.channel === warn.channel) bridge.setWarning(warn.flash);
      }
    }

    if (stepResult.primary) {
      bus.emit('relay:activated', stepResult.primary);
    }

    // 3. Sync relay visuals & draw conduit tethers
    this.tetherGraphics.clear();
    for (const relay of relays) {
      const channelTimer = this.state.getChannel(relay.channel);
      relay.syncChannelState(
        channelTimer?.remainingMs ?? 0,
        channelTimer?.durationMs ?? relay.durationMs,
      );

      const active = Boolean(channelTimer && channelTimer.remainingMs > 0);
      const color = channelColor(relay.channel);
      const alpha = active ? 0.48 : 0.16;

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
    this.state.clear();
    this.tetherGraphics.destroy();
  }
}
