import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { audio } from '@/core/audio';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { save } from '@/systems/SaveManager';

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Ready-made examples live in public/assets/demo-*.png. Uncomment to try
    // them before drawing your own (see docs/CHARACTERS.md).
    // this.load.spritesheet('demo-hero', 'assets/demo-hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    // this.load.image('demo-npc', 'assets/demo-npc.png');
    // this.load.spritesheet('demo-enemy', 'assets/demo-enemy.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // Your hero: an 8-frame strip, 32×32 per frame (256×32 total).
    // this.load.spritesheet('my-hero', 'assets/hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // NPC or single sprite: a 32×32 PNG with a transparent background.
    // this.load.image('npc-smith', 'assets/npc-smith.png');
    //
    // Then point `PLAYER_SPEC.texture` (src/content/player.ts) or the level
    // object's `"texture"` at the new key.
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private starting = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.starting = false;
    this.resetArmed = false;

    const canvas = this.game.canvas;
    if (canvas) {
      canvas.setAttribute('tabindex', '0');
      canvas.focus();
    }

    const theme = resolveTheme('observatory');
    createBackground(this, theme, GAME.WIDTH);
    this.cameras.main.fadeIn(220, 0, 0, 0);

    const centerX = GAME.WIDTH / 2;

    this.add
      .text(centerX, 142, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '74px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000077', 14);

    this.add
      .text(centerX, 206, 'Echoes of the Forgotten World', {
        fontFamily: GAME.FONT,
        fontSize: '21px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);

    const hero = this.add.sprite(centerX, 294, PLAYER_SPEC.texture, 0).setScale(3);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 278,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const cta = this.add
      .text(centerX, 386, 'Press ENTER or tap to play', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, '#00000066', 6)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.play());

    this.tweens.add({
      targets: cta,
      alpha: 0.55,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(
        centerX,
        440,
        'A/D ← → move   SPACE jump   S/↓ drop/duck   E relay   M mute   ESC pause',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#dbe7ff',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 28, 'Echo Edition · R twice resets saved progress', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5);

    const onWindowKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      if (
        event.code === 'Enter' ||
        event.code === 'NumpadEnter' ||
        event.key === 'Enter' ||
        event.code === 'Space'
      ) {
        event.preventDefault();
        this.play();
      } else if (event.code === 'KeyR') {
        this.resetProgress();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onWindowKeyDown);
      this.events.once('shutdown', () => {
        window.removeEventListener('keydown', onWindowKeyDown);
      });
    }
    this.input.once('pointerdown', () => this.play());
  }

  private play(): void {
    if (this.starting) return;
    this.starting = true;
    audio.unlock();
    audio.playUiConfirm();
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer.setText('Echo Edition · R twice resets saved progress').setColor('#9fb4cc');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#b7f0c8');
  }
}
