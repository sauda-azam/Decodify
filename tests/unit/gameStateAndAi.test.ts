import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildOfflineFallbackLines, fetchGuardianLines } from '@/ai/guardian';
import { gameState } from '@/systems/GameState';

describe('GameState checkpoints and run tracking', () => {
  afterEach(() => {
    gameState.reset();
    vi.restoreAllMocks();
  });

  it('preserves checkpoint, levelCoins, and relics on respawn and clears on fresh start', () => {
    gameState.startRun('2-1');
    gameState.addCoin();
    gameState.recordRelic();
    expect(gameState.setCheckpoint('2-1', 420, 380)).toBe(true);
    expect(gameState.isCheckpointAt('2-1', 420, 380)).toBe(true);

    // Respawn keeps checkpoint and per-level stats collected before death
    gameState.startLevel('2-1', true);
    expect(gameState.checkpoint).toEqual({ levelId: '2-1', x: 420, y: 380 });
    expect(gameState.levelCoins).toBe(1);
    expect(gameState.relicsCollected).toBe(1);

    // Full restart clears checkpoint and per-level stats
    gameState.startLevel('2-1', false);
    expect(gameState.checkpoint).toBeNull();
    expect(gameState.levelCoins).toBe(0);
    expect(gameState.relicsCollected).toBe(0);
  });

  it('clears checkpoint when transitioning to a different stage', () => {
    gameState.startRun('2-1');
    gameState.setCheckpoint('2-1', 420, 380);
    gameState.startLevel('2-2', true);
    expect(gameState.checkpoint).toBeNull();
  });
});

describe('AI guardian offline fallback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back cleanly when the AI gateway is unreachable or errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));

    const res = await fetchGuardianLines({
      npcName: 'Lyra',
      levelId: '2-1',
      levelName: 'The Resonance Foundry',
      theme: 'foundry',
      hasRelays: true,
      deaths: 2,
      authoredFallback: ['Pulse relays with E.'],
    });

    expect(res.source).toBe('fallback');
    expect(res.lines.length).toBeGreaterThanOrEqual(2);
    expect(res.lines[0]).toContain('The Resonance Foundry');
  });

  it('uses AI lines when an OpenAI-compatible endpoint responds cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '- Press E by the pylon.\n- Cross before the cyan fades.\n- Seek the dome relic.',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await fetchGuardianLines({
      npcName: 'Soren',
      levelId: '2-2',
      levelName: 'The Drowned Observatory',
      theme: 'observatory',
      hasRelays: true,
      deaths: 0,
      authoredFallback: ['Fallback line'],
    });

    expect(res.source).toBe('ai');
    expect(res.lines).toEqual([
      'Press E by the pylon.',
      'Cross before the cyan fades.',
      'Seek the dome relic.',
    ]);
  });

  it('builds authored fallback when deaths < 2', () => {
    const lines = buildOfflineFallbackLines({
      npcName: 'Lyra',
      levelId: '2-1',
      levelName: 'The Resonance Foundry',
      theme: 'foundry',
      hasRelays: true,
      deaths: 0,
      authoredFallback: ['Line one', 'Line two'],
    });
    expect(lines).toEqual(['Line one', 'Line two']);
  });
});
