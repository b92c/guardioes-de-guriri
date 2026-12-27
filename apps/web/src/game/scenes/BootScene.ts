import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // HD Illustrated Map Zones (generated to faithfully match Mapa Conceitual v5)
    this.load.image('zone_norte', '/assets/zones/zone_norte.jpg');
    this.load.image('zone_centro', '/assets/zones/zone_centro.jpg');
    this.load.image('zone_sul', '/assets/zones/zone_sul.jpg');
    this.load.image('zone_barra_nova', '/assets/zones/zone_barra_nova.jpg');

    // HD Hero Spritesheets extracted directly from approved v2 concept sheets (256x320 = 4x4 of 64x80)
    this.load.spritesheet('noah_hd', '/assets/noah_hd.png', { frameWidth: 64, frameHeight: 80 });
    this.load.spritesheet('isis_hd', '/assets/isis_hd.png', { frameWidth: 64, frameHeight: 80 });

    // Existing crisp transparent props/entities/NPCs
    this.load.spritesheet('entities_16', '/assets/entities_16x16.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('npcs_16x32', '/assets/npcs_16x32.png', { frameWidth: 16, frameHeight: 32 });

    // Deterministic water masks (used by dev F2 inspector in Etapa 0 and water layers in Etapa 2)
    for (const z of ['norte', 'centro', 'sul', 'barra_nova'] as const) {
      this.load.image(`mask_${z}_sea`, `/assets/anim/masks/mask_${z}_sea.png`);
      this.load.image(`mask_${z}_river`, `/assets/anim/masks/mask_${z}_river.png`);
    }
  }

  create() {
    // Register smooth animations for both HD heroes
    for (const hero of ['noah', 'isis'] as const) {
      const key = `${hero}_hd`;
      const dirs = ['down', 'up', 'left', 'right'] as const;
      dirs.forEach((dir, row) => {
        this.anims.create({
          key: `${hero}_idle_${dir}`,
          frames: [{ key, frame: row * 4 }],
          frameRate: 2,
          repeat: -1,
        });
        this.anims.create({
          key: `${hero}_walk_${dir}`,
          frames: this.anims.generateFrameNumbers(key, { start: row * 4, end: row * 4 + 3 }),
          frameRate: 7,
          repeat: -1,
        });
      });
    }

    // Soft radial amber glow texture for cozy night lighting (no flat circles)
    if (!this.textures.exists('amber_glow_soft')) {
      const tex = this.textures.createCanvas('amber_glow_soft', 256, 256);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
        grad.addColorStop(0, 'rgba(255, 200, 96, 0.92)');
        grad.addColorStop(0.35, 'rgba(255, 165, 55, 0.48)');
        grad.addColorStop(0.7, 'rgba(255, 140, 30, 0.14)');
        grad.addColorStop(1, 'rgba(255, 140, 30, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        tex.refresh();
      }
    }

    // Soft elliptical character shadow
    if (!this.textures.exists('char_shadow')) {
      const tex = this.textures.createCanvas('char_shadow', 64, 24);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(32, 12, 2, 32, 12, 28);
        grad.addColorStop(0, 'rgba(20, 15, 10, 0.48)');
        grad.addColorStop(1, 'rgba(20, 15, 10, 0)');
        ctx.fillStyle = grad;
        ctx.scale(1, 0.45);
        ctx.beginPath();
        ctx.arc(32, 27, 28, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }

    this.scene.start('GuririScene');
  }
}
