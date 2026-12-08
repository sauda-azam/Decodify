export const RELAY_MIN_DURATION_MS = 2000;
export const RELAY_WARNING_WINDOW_MS = 1600;
export const RELAY_WARN_BEEP_INTERVAL_MS = 400;
export const RELAY_WARN_FLASH_INTERVAL_MS = 170;
export const RELAY_WARN_COLOR = 0xff5c77;
export const RELAY_WARN_HEX = '#ff5c77';

const CHANNEL_COLORS: Record<string, number> = {
  a: 0x5eead4,
  b: 0xfbbf24,
  c: 0xc084fc,
};

export function normalizeChannel(channel: string): string {
  const trimmed = String(channel ?? 'a').trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : 'a';
}

export function channelColor(channel: string): number {
  return CHANNEL_COLORS[normalizeChannel(channel)] ?? 0x5eead4;
}

export function channelHex(channel: string): string {
  return `#${channelColor(channel).toString(16).padStart(6, '0')}`;
}

export interface ChannelTimer {
  channel: string;
  remainingMs: number;
  durationMs: number;
  lastWarnBeepBucket: number;
}

export interface ChannelWarning {
  channel: string;
  beep: boolean;
  flash: boolean;
}

export interface CircuitStepResult {
  expired: string[];
  warnings: ChannelWarning[];
  primary: { channel: string; durationMs: number; remainingMs: number } | null;
}

/**
 * Pure, framework-free state machine for Harmonic Relay channel timers.
 * Keeps multi-channel countdowns, warning windows, and resets deterministic
 * and unit-testable outside Phaser.
 */
export class EchoCircuitState {
  private channels = new Map<string, ChannelTimer>();

  activate(channel: string, durationMs: number): ChannelTimer {
    const key = normalizeChannel(channel);
    const clampedDuration = Math.max(RELAY_MIN_DURATION_MS, Number.isFinite(durationMs) ? durationMs : 6000);
    const timer: ChannelTimer = {
      channel: key,
      remainingMs: clampedDuration,
      durationMs: clampedDuration,
      lastWarnBeepBucket: -1,
    };
    this.channels.set(key, timer);
    return { ...timer };
  }

  getChannel(channel: string): ChannelTimer | undefined {
    const entry = this.channels.get(normalizeChannel(channel));
    return entry ? { ...entry } : undefined;
  }

  get activeCount(): number {
    return this.channels.size;
  }

  /**
   * Returns the active channel with the shortest remaining duration so the HUD
   * always tracks the most urgent bridge window without multi-channel flicker.
   */
  getPrimary(): { channel: string; durationMs: number; remainingMs: number } | null {
    let primary: ChannelTimer | null = null;
    for (const timer of this.channels.values()) {
      if (!primary || timer.remainingMs < primary.remainingMs) {
        primary = timer;
      }
    }
    if (!primary) return null;
    return {
      channel: primary.channel,
      durationMs: primary.durationMs,
      remainingMs: primary.remainingMs,
    };
  }

  step(deltaMs: number): CircuitStepResult {
    const dt = Math.max(0, Number.isFinite(deltaMs) ? deltaMs : 0);
    const expired: string[] = [];
    const warnings: ChannelWarning[] = [];

    for (const [channel, state] of [...this.channels.entries()]) {
      state.remainingMs -= dt;
      if (state.remainingMs <= 0) {
        this.channels.delete(channel);
        expired.push(channel);
        continue;
      }

      if (state.remainingMs <= RELAY_WARNING_WINDOW_MS) {
        const bucket = Math.floor(state.remainingMs / RELAY_WARN_BEEP_INTERVAL_MS);
        const beep = bucket !== state.lastWarnBeepBucket;
        if (beep) state.lastWarnBeepBucket = bucket;
        const flash = Math.floor(state.remainingMs / RELAY_WARN_FLASH_INTERVAL_MS) % 2 === 0;
        warnings.push({ channel, beep, flash });
      }
    }

    return {
      expired,
      warnings,
      primary: this.getPrimary(),
    };
  }

  clear(): void {
    this.channels.clear();
  }
}
