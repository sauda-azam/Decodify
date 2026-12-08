import { bus } from '@/core/EventBus';

const MUTE_KEY = 'decodify.muted.v1';

type WaveType = OscillatorType;

/**
 * Zero-dependency Web Audio retro synthesizer.
 *
 * All SFX and ambient music are synthesized procedurally so the game never fails
 * on missing audio files or autoplay restrictions.
 */
class SynthAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      }
    } catch {
      // Ignore private mode storage errors.
    }
    if (this.muted) this.stopMusic();
    bus.emit('audio:muted', { muted: this.muted });
    return this.muted;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
  }

  startMusic(): void {
    if (this.muted || this.musicTimer !== null || typeof window === 'undefined') return;
    // Gentle pentatonic ambient pulse (A minor / Dorian retro feel).
    const melody = [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 246.94];
    const bass = [110, 110, 130.81, 130.81, 146.83, 146.83, 98, 123.47];

    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.musicStep % melody.length;
      this.tone(melody[idx], 0.2, 'triangle', 0.028, 0);
      if (this.musicStep % 2 === 0) {
        this.tone(bass[idx], 0.36, 'sine', 0.036, 0);
      }
      this.musicStep += 1;
    }, 340);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playJump(): void {
    this.sweep(240, 520, 0.12, 'square', 0.07);
  }

  playLand(): void {
    this.sweep(130, 75, 0.06, 'triangle', 0.05);
  }

  playCoin(): void {
    this.tone(880, 0.07, 'square', 0.06, 0);
    this.tone(1174.66, 0.11, 'square', 0.06, 0.06);
  }

  playRelic(): void {
    this.tone(587.33, 0.08, 'triangle', 0.09, 0);
    this.tone(880, 0.09, 'triangle', 0.09, 0.07);
    this.tone(1174.66, 0.14, 'sine', 0.1, 0.14);
  }

  playStomp(): void {
    this.sweep(340, 120, 0.11, 'sawtooth', 0.08);
  }

  playHurt(): void {
    this.sweep(220, 85, 0.18, 'sawtooth', 0.09);
  }

  playSpring(): void {
    this.sweep(280, 780, 0.18, 'triangle', 0.09);
  }

  playRelay(): void {
    // Resonant harmonic fifth chord
    this.tone(329.63, 0.28, 'sine', 0.09, 0);
    this.tone(493.88, 0.3, 'triangle', 0.07, 0.04);
    this.tone(659.25, 0.36, 'sine', 0.08, 0.09);
  }

  playBridgeWarn(): void {
    this.tone(520, 0.05, 'triangle', 0.04, 0);
  }

  playCheckpoint(): void {
    this.tone(440, 0.09, 'triangle', 0.08, 0);
    this.tone(554.37, 0.09, 'triangle', 0.08, 0.08);
    this.tone(659.25, 0.18, 'sine', 0.09, 0.16);
  }

  playComplete(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.tone(freq, 0.18, 'triangle', 0.09, i * 0.09);
    });
  }

  playGameOver(): void {
    const notes = [329.63, 293.66, 246.94, 196];
    notes.forEach((freq, i) => {
      this.tone(freq, 0.22, 'sawtooth', 0.06, i * 0.12);
    });
  }

  playUiSelect(): void {
    this.tone(540, 0.05, 'triangle', 0.05, 0);
  }

  playUiConfirm(): void {
    this.tone(540, 0.06, 'triangle', 0.06, 0);
    this.tone(720, 0.1, 'triangle', 0.06, 0.05);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    durationSec: number,
    type: WaveType,
    volume: number,
    delaySec: number,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private sweep(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: WaveType,
    volume: number,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }
}

export const audio = new SynthAudio();
