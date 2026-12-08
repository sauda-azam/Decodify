import { describe, expect, it } from 'vitest';
import { WORLDS, allLevels, getLevel, nextLevel } from '@/levels/worlds';
import { SaveManager } from '@/systems/SaveManager';
import { validateLevel } from '@/utils/validateLevel';

describe('worlds and registered levels', () => {
  it('registers at least 4 playable levels including 2-1 and 2-2', () => {
    const ids = allLevels().map((l) => l.id);
    expect(ids).toEqual(['1-1', '1-2', '2-1', '2-2']);
    expect(WORLDS.length).toBeGreaterThanOrEqual(2);
  });

  it('passes validateLevel for every registered level without errors or warnings', () => {
    for (const level of allLevels()) {
      const result = validateLevel(level, level.id);
      expect(result.errors, level.id).toEqual([]);
      expect(result.warnings, level.id).toEqual([]);
    }
  });

  it('chains progression continuously from 1-1 through 2-2', () => {
    expect(nextLevel('1-1')?.id).toBe('1-2');
    expect(nextLevel('1-2')?.id).toBe('2-1');
    expect(nextLevel('2-1')?.id).toBe('2-2');
    expect(nextLevel('2-2')).toBeUndefined();
  });

  it('includes harmonic relays, phase bridges, and checkpoints in World 2 stages', () => {
    for (const id of ['2-1', '2-2']) {
      const objects = getLevel(id)?.objects ?? [];
      expect(objects.some((o) => o.type === 'relay.harmonic')).toBe(true);
      expect(objects.some((o) => o.type === 'bridge.phase')).toBe(true);
      expect(objects.some((o) => o.type === 'checkpoint')).toBe(true);
    }
  });

  it('unlockAll unlocks every registered stage for the U judge shortcut', () => {
    const save = new SaveManager(null);
    const ids = allLevels().map((l) => l.id);
    save.unlockAll(ids);
    for (const id of ids) {
      expect(save.isUnlocked(id)).toBe(true);
    }
  });
});
