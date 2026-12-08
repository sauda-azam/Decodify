import { Coin } from '@/entities/Coin';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Ancient Echo Relic placed along optional or skilled platforming paths.
 * Awards +50 total score (10 base + 40 bonus) and increments relic count.
 */
export class Relic extends Coin {
  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'relic');
    this.bonusScore = 40;
    this.isRelic = true;
    this.body.setSize(20, 20);
    this.body.setOffset(2, 2);
  }
}
