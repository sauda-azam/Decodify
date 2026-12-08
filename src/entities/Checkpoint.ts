import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Ancient checkpoint obelisk. Touching it saves the respawn anchor for the
 * current level so dying restarts here instead of the level start.
 */
export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private activated = false;
  private spawnX: number;
  private spawnY: number;

  constructor(scene: GameScene, x: number, y: number) {
    // Texture is 32x48; shifting y by -8 puts the base flush on the floor tile.
    super(scene, x, y - 8, TEX.checkpointDormant);
    this.spawnX = x;
    this.spawnY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(28, 44);
    this.body.setOffset(2, 4);
    scene.groups.checkpoints.add(this);

    if (gameState.isCheckpointAt(scene.levelDef.id, this.spawnX, this.spawnY)) {
      this.activated = true;
      this.setTexture(TEX.checkpointActive);
    }
  }

  activate(levelId: string): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setTexture(TEX.checkpointActive);

    const updated = gameState.setCheckpoint(levelId, this.spawnX, this.spawnY);
    if (!updated) return false;

    const label = this.scene.add
      .text(this.x, this.y - 34, 'CHECKPOINT', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffd166',
        stroke: '#0b1220',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects + 1);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 22,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });

    bus.emit('checkpoint:activated', { levelId, x: this.spawnX, y: this.spawnY });
    return true;
  }
}
