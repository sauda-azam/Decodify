import { describe, expect, it } from 'vitest';
import {
  EchoCircuitState,
  RELAY_MIN_DURATION_MS,
  RELAY_WARNING_WINDOW_MS,
  channelColor,
  channelHex,
  normalizeChannel,
} from '@/systems/EchoCircuitState';

describe('EchoCircuit channel helpers', () => {
  it('normalizes channels case-insensitively with a default fallback', () => {
    expect(normalizeChannel('A')).toBe('a');
    expect(normalizeChannel('  B ')).toBe('b');
    expect(normalizeChannel('')).toBe('a');
  });

  it('maps distinct colors for channels a, b, and c', () => {
    expect(channelColor('a')).toBe(0x5eead4);
    expect(channelColor('B')).toBe(0xfbbf24);
    expect(channelColor('c')).toBe(0xc084fc);
    expect(channelHex('b')).toBe('#fbbf24');
  });
});

describe('EchoCircuitState timers and warnings', () => {
  it('clamps activation duration to RELAY_MIN_DURATION_MS and counts down cleanly', () => {
    const circuit = new EchoCircuitState();
    const timer = circuit.activate('A', 500);
    expect(timer.channel).toBe('a');
    expect(timer.durationMs).toBe(RELAY_MIN_DURATION_MS);
    expect(timer.remainingMs).toBe(RELAY_MIN_DURATION_MS);

    const mid = circuit.step(300);
    expect(mid.expired).toEqual([]);
    expect(mid.primary).toEqual({
      channel: 'a',
      durationMs: RELAY_MIN_DURATION_MS,
      remainingMs: RELAY_MIN_DURATION_MS - 300,
    });
  });

  it('emits warning ticks only inside RELAY_WARNING_WINDOW_MS and expires at zero', () => {
    const circuit = new EchoCircuitState();
    circuit.activate('b', 3000);

    // 3000 - 1000 = 2000ms (still outside 1600ms warning window)
    const safe = circuit.step(1000);
    expect(safe.warnings).toEqual([]);
    expect(safe.expired).toEqual([]);

    // 2000 - 500 = 1500ms (enters warning window)
    const warn1 = circuit.step(500);
    expect(warn1.warnings).toHaveLength(1);
    expect(warn1.warnings[0]).toMatchObject({ channel: 'b', beep: true });

    // Small step inside same 400ms beep bucket should not double-beep
    const warnSameBucket = circuit.step(50);
    expect(warnSameBucket.warnings[0]).toMatchObject({ channel: 'b', beep: false });

    // Step across next 400ms boundary triggers beep again
    const warnNextBucket = circuit.step(360);
    expect(warnNextBucket.warnings[0]).toMatchObject({ channel: 'b', beep: true });

    // Remaining is ~1090ms -> step 1200ms to expire
    const done = circuit.step(1200);
    expect(done.expired).toEqual(['b']);
    expect(done.primary).toBeNull();
    expect(circuit.activeCount).toBe(0);
  });

  it('supports overlapping channels and refreshes cleanly when re-pulsed', () => {
    const circuit = new EchoCircuitState();
    circuit.activate('b', 4000);
    circuit.activate('c', 7000);

    // Primary should track shortest remaining channel ('b')
    const step1 = circuit.step(1000);
    expect(step1.primary?.channel).toBe('b');
    expect(step1.primary?.remainingMs).toBe(3000);

    // Re-pulsing 'b' resets its full duration so 'c' becomes shorter (6000 < 7000)
    circuit.activate('b', 7000);
    const step2 = circuit.step(500);
    expect(step2.primary?.channel).toBe('c');
    expect(step2.primary?.remainingMs).toBe(5500);

    // When 'c' expires, 'b' remains active as primary
    const step3 = circuit.step(5600);
    expect(step3.expired).toEqual(['c']);
    expect(step3.primary?.channel).toBe('b');
    expect(step3.primary?.remainingMs).toBeGreaterThan(0);
  });

  it('clears all active channels cleanly on restart or shutdown', () => {
    const circuit = new EchoCircuitState();
    circuit.activate('a', 5000);
    circuit.activate('b', 6000);
    expect(circuit.activeCount).toBe(2);

    circuit.clear();
    expect(circuit.activeCount).toBe(0);
    expect(circuit.getPrimary()).toBeNull();
    expect(RELAY_WARNING_WINDOW_MS).toBe(1600);
  });
});
