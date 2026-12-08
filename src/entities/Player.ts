import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { audio } from '@/core/audio';
import { TEX } from '@/core/textures';
import { input } from '@/systems/InputManager';
import { approach } from '@/utils/math';
import type { PlayerSpec } from '@/content/player';

export const PLAYER_ANIM = {
  idle: 'player-idle',
  run: 'player-run',
  jump: 'player-jump',
  fall: 'player-fall',
  hurt: 'player-hurt',
} as const;

/**
 * The reference character controller.
 *
 * The feel comes from four things working together:
 *   1. acceleration toward a target speed (not instant velocity)
 *   2. a variable-height jump (release early to cut the jump)
 *   3. coyote time (jump shortly after leaving a ledge)
 *   4. a jump buffer (press slightly before landing)
 *
 * All numbers live in src/config/physics.ts and are live-editable with `~`.
 *
 * Want your own hero? Subclass this in src/content/player.ts and override
 * `update()` — see docs/EXTENDING.md.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  dead = false;

  private coyote = 0;
  private buffer = 0;
  private jumpCutDone = true;
  private invulnUntil = 0;
  private facing = 1;
  private wasOnGround = false;
  private peakFallSpeed = 0;
  private dropThroughMs = 0;
  private dropableMs = 0;
  private downWasHeld = false;
  private ducking = false;
  private squashActive = false;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec.texture, spec.anims.idle[0] ?? 0);
    this.spec = spec;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.body.setSize(spec.body.width, spec.body.height);
    this.body.setOffset(spec.body.offsetX, spec.body.offsetY);
    this.body.setCollideWorldBounds(false);
    this.play(PLAYER_ANIM.idle);
  }

  /** Facing direction: 1 = right, -1 = left. */
  get direction(): number {
    return this.facing;
  }

  /** Called by GameScene when colliding with a one-way platform or PhaseBridge. */
  markOnDropable(): void {
    this.dropableMs = 90;
  }

  /** True while dropping through one-way platforms via ArrowDown / S. */
  isDroppingThrough(): boolean {
    return this.dropThroughMs > 0;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil;
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;
    const onGround = this.body.blocked.down;
    this.dropThroughMs = Math.max(0, this.dropThroughMs - delta);
    this.dropableMs = Math.max(0, this.dropableMs - delta);

    const downHeld = input.down;
    const downJustPressed = downHeld && !this.downWasHeld;
    this.downWasHeld = downHeld;

    // Drop through one-way platforms or active Phase Bridges on ArrowDown / S.
    if (onGround && this.dropableMs > 0 && downJustPressed) {
      this.dropThroughMs = 220;
      this.dropableMs = 0;
      this.body.setVelocityY(Math.max(this.body.velocity.y, 140));
    }

    // Fast-fall while airborne and holding ArrowDown / S.
    if (!onGround && downHeld && this.body.velocity.y > -120) {
      this.body.setVelocityY(Math.min(TUNING.maxFall, this.body.velocity.y + TUNING.gravity * 0.55 * dt));
    }

    // Duck while grounded on solid surfaces (not dropping through).
    const wantDuck = onGround && downHeld && this.dropThroughMs <= 0 && this.dropableMs <= 0;
    if (wantDuck !== this.ducking) {
      this.ducking = wantDuck;
      const { width, height, offsetX, offsetY } = this.spec.body;
      if (this.ducking) {
        const duckH = Math.round(height * 0.65);
        this.body.setSize(width, duckH);
        this.body.setOffset(offsetX, offsetY + (height - duckH));
      } else {
        this.body.setSize(width, height);
        this.body.setOffset(offsetX, offsetY);
      }
      if (!this.squashActive) {
        this.setScale(this.ducking ? 1.12 : 1, this.ducking ? 0.78 : 1);
      }
    }

    if (!onGround) {
      this.peakFallSpeed = Math.max(this.peakFallSpeed, this.body.velocity.y);
    } else if (!this.wasOnGround) {
      if (this.peakFallSpeed > 150) {
        audio.playLand();
        this.spawnDust(5);
        this.squash(1.16, 0.86, 90);
      }
      this.peakFallSpeed = 0;
    }
    this.wasOnGround = onGround;

    // Terminal velocity is enforced here so the tuning panel can change it.
    this.body.setMaxVelocity(TUNING.maxRun * 2.2, TUNING.maxFall);

    // --- coyote time + jump buffer -------------------------------------
    this.coyote = onGround ? TUNING.coyoteMs : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    // --- horizontal movement -------------------------------------------
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxSpeed = this.ducking ? TUNING.maxRun * 0.45 : TUNING.maxRun;
    const target = dir * maxSpeed;
    const accel = onGround ? (dir !== 0 ? TUNING.runAccel : TUNING.runDecel) : TUNING.airAccel;
    this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

    if (dir !== 0) {
      this.facing = dir;
      this.setFlipX(dir < 0);
    }

    // --- jump ------------------------------------------------------------
    // A grounded jump wins. If there is no coyote time left, the subclass gets
    // a chance to spend the press on an air jump instead.
    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(-TUNING.jumpVelocity);
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
        audio.playJump();
        this.spawnDust(4);
        this.squash(0.86, 1.15, 110);
      } else if (this.tryAirJump()) {
        this.buffer = 0;
        this.jumpCutDone = false;
        audio.playJump();
        this.squash(0.88, 1.12, 100);
      }
    }

    // Release early => shorter hop. Only cut once per jump.
    if (!input.jumpHeld && !this.jumpCutDone && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    // --- animation -------------------------------------------------------
    const vx = Math.abs(this.body.velocity.x);
    if (!onGround) {
      this.play(this.body.velocity.y < 0 ? PLAYER_ANIM.jump : PLAYER_ANIM.fall, true);
    } else if (vx > 18) {
      this.play(PLAYER_ANIM.run, true);
    } else {
      this.play(PLAYER_ANIM.idle, true);
    }

    // --- invulnerability blink -------------------------------------------
    this.setAlpha(this.isInvulnerable(time) ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
  }

  /** A stomp bounce. Refills the jump so chaining feels good. */
  bounce(strength = TUNING.stompBounce): void {
    this.body.setVelocityY(-strength);
    this.jumpCutDone = true;
  }

  /**
   * Extension hook for extra air jumps.
   *
   * The default does nothing. Override it in a `Player` subclass, apply your
   * own upward velocity, and return `true` when you have handled the press.
   * See docs/CHALLENGES.md, challenge 8.
   */
  protected tryAirJump(): boolean {
    return false;
  }

  springBounce(): void {
    this.body.setVelocityY(-TUNING.springVelocity);
    this.jumpCutDone = false;
    audio.playSpring();
    this.squash(0.82, 1.22, 140);
  }

  /**
   * Take a hit. Returns false when still invulnerable (nothing happened).
   */
  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time)) return false;

    this.invulnUntil = time + TUNING.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * TUNING.knockbackX, -TUNING.knockbackY);
    this.play(PLAYER_ANIM.hurt, true);
    audio.playHurt();

    this.setTint(0xff8a8a);
    this.scene.time.delayedCall(150, () => {
      if (this.active) this.clearTint();
    });
    return true;
  }

  /** Death animation. The scene decides when to restart. */
  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.setScale(1);
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, -260);
    this.body.setAllowGravity(true);
    this.play(PLAYER_ANIM.hurt, true);
    audio.playHurt();
    this.setTint(0xff6b6b);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y - 48,
      duration: 550,
      delay: 120,
    });
  }

  private squash(scaleX: number, scaleY: number, duration: number): void {
    this.scene.tweens.killTweensOf(this);
    this.squashActive = true;
    this.setScale(scaleX, scaleY);
    this.scene.tweens.add({
      targets: this,
      scaleX: this.ducking ? 1.12 : 1,
      scaleY: this.ducking ? 0.78 : 1,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.squashActive = false;
      },
    });
  }

  private spawnDust(count: number): void {
    const emitter = this.scene.add.particles(this.x, this.body.bottom - 2, TEX.particle, {
      speed: { min: 20, max: 70 },
      angle: { min: 195, max: 345 },
      lifespan: 240,
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.7, end: 0 },
      tint: 0xdbe7ff,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(count);
    this.scene.time.delayedCall(320, () => emitter.destroy());
  }
}
