import { bus } from '@/core/EventBus';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
export interface CheckpointPos {
  levelId: string;
  x: number;
  y: number;
}

class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  currentLevelId = '';
  /** Active checkpoint for the current level, if any. */
  checkpoint: CheckpointPos | null = null;
  /** Deaths in the current level (used for contextual hints). */
  levelDeaths = 0;
  /** Harmonic relays activated in the current level. */
  relaysActivated = 0;
  /** Relics collected in the current level. */
  relicsCollected = 0;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.checkpoint = null;
    this.levelDeaths = 0;
    this.startLevel(levelId, false);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string, preserveCheckpoint = false): void {
    const sameLevel = this.currentLevelId === levelId;
    const keepCheckpointState = sameLevel && preserveCheckpoint;
    this.currentLevelId = levelId;
    if (!keepCheckpointState) {
      this.levelCoins = 0;
      this.relaysActivated = 0;
      this.relicsCollected = 0;
      this.checkpoint = null;
    }
    if (!sameLevel) {
      this.levelDeaths = 0;
    }
  }

  setCheckpoint(levelId: string, x: number, y: number): boolean {
    if (
      this.checkpoint &&
      this.checkpoint.levelId === levelId &&
      Math.abs(this.checkpoint.x - x) < 2 &&
      Math.abs(this.checkpoint.y - y) < 2
    ) {
      return false;
    }
    this.checkpoint = { levelId, x, y };
    return true;
  }

  isCheckpointAt(levelId: string, x: number, y: number): boolean {
    return (
      this.checkpoint !== null &&
      this.checkpoint.levelId === levelId &&
      Math.abs(this.checkpoint.x - x) < 2 &&
      Math.abs(this.checkpoint.y - y) < 2
    );
  }

  recordDeath(): void {
    this.levelDeaths += 1;
  }

  recordRelayActivation(): void {
    this.relaysActivated += 1;
  }

  recordRelic(): void {
    this.relicsCollected += 1;
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
    this.checkpoint = null;
    this.levelDeaths = 0;
    this.relaysActivated = 0;
    this.relicsCollected = 0;
  }
}

export const gameState = new GameState();
