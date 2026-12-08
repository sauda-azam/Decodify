import { GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export interface EchoSentinelOptions {
  range?: number;
  speed?: number;
}

/**
 * Ancient hovering drone that patrols a fixed horizontal corridor and bobs
 * smoothly on a sine wave. Stompable like all Enemy subclasses.
 */
export class EchoSentinel extends Enemy {
  private dir = -1;
  private anchorX: number;
  private anchorY: number;
  private rangePx: number;
  private phase = Math.random() * Math.PI * 2;

  constructor(scene: GameScene, x: number, y: number, options: EchoSentinelOptions = {}) {
    super(scene, x, y, TEX.sentinel, 0);
    this.anchorX = x;
    this.anchorY = y;
    this.rangePx = Math.max(1, Number(options.range ?? 3.5)) * GAME.TILE_SIZE;
    this.speed = Math.max(25, Number(options.speed ?? 78));
    this.points = 150;

    this.body.setAllowGravity(false);
    this.body.setSize(22, 22);
    this.body.setOffset(5, 5);
    this.play('sentinel-hover');
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, _delta: number): void {
    if (this.body.blocked.left || this.x <= this.anchorX - this.rangePx) this.dir = 1;
    if (this.body.blocked.right || this.x >= this.anchorX + this.rangePx) this.dir = -1;

    this.setVelocityX(this.dir * this.speed);
    // Gentle vertical hover using velocity so Arcade collisions remain reliable.
    const targetY = this.anchorY + Math.sin(time * 0.004 + this.phase) * 10;
    this.setVelocityY((targetY - this.y) * 5);
    this.setFlipX(this.dir > 0);
  }
}
