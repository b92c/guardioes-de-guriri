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

    // Animated Hero Spritesheets (384x640 = 6x8 of 64x80: rows 0-3 walk 6f, rows 4-7 idle 4f)
    for (const hero of ['noah', 'isis'] as const) {
      this.load.spritesheet(`${hero}_anim`, `/assets/anim/${hero}_anim.png`, {
        frameWidth: 64,
        frameHeight: 80,
      });
    }

    // Existing crisp transparent props/entities/NPCs
    this.load.spritesheet('entities_16', '/assets/entities_16x16.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('npcs_16x32', '/assets/npcs_16x32.png', { frameWidth: 16, frameHeight: 32 });

    // Deterministic water masks (used by dev F2 inspector in Etapa 0 and water layers in Etapa 2)
    for (const z of ['norte', 'centro', 'sul', 'barra_nova'] as const) {
      this.load.image(`mask_${z}_sea`, `/assets/anim/masks/mask_${z}_sea.png`);
      this.load.image(`mask_${z}_river`, `/assets/anim/masks/mask_${z}_river.png`);
    }

    // Animated water spritesheets (Etapa 2)
    this.load.spritesheet('sea_overlay', '/assets/anim/sea_overlay.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('river_overlay', '/assets/anim/river_overlay.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('shore_foam', '/assets/anim/shore_foam.png', { frameWidth: 256, frameHeight: 48 });
    this.load.spritesheet('water_glint', '/assets/anim/water_glint.png', { frameWidth: 8, frameHeight: 8 });

    // Animated foliage atlas (Etapa 3)
    this.load.atlas('foliage', '/assets/anim/foliage.png', '/assets/anim/foliage.json');

    // Animated cloud shadows & wind particles (Etapa 3)
    this.load.image('cloud_shadows', '/assets/anim/cloud_shadows.png');
    this.load.spritesheet('wind_leaf', '/assets/anim/wind_leaf.png', { frameWidth: 8, frameHeight: 8 });
    this.load.spritesheet('sand_puff', '/assets/anim/sand_puff.png', { frameWidth: 8, frameHeight: 8 });
  }

  create() {
    // Apply NEAREST filtering only on crisp pixel/animated textures (never global pixelArt: true)
    for (const key of ['noah_anim', 'isis_anim', 'water_glint', 'foliage', 'wind_leaf', 'sand_puff'] as const) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }

    // Water animations (Etapa 2)
    if (this.textures.exists('shore_foam') && !this.anims.exists('foam_loop')) {
      this.anims.create({
        key: 'foam_loop',
        frames: this.anims.generateFrameNumbers('shore_foam', { start: 0, end: 5 }),
        frameRate: 6,
        repeat: -1,
      });
    }
    if (this.textures.exists('water_glint') && !this.anims.exists('glint')) {
      this.anims.create({
        key: 'glint',
        frames: this.anims.generateFrameNumbers('water_glint', { start: 0, end: 3 }),
        frameRate: 10,
        repeat: 0,
      });
    }

    // Foliage sway animations (Etapa 3 - register only when all 4 frames exist in atlas)
    if (this.textures.exists('foliage')) {
      const foliageTex = this.textures.get('foliage');
      const SPECIES = ['coqueiro', 'coqueirinho', 'mangue', 'copa_redonda', 'casuarina'] as const;
      for (const sp of SPECIES) {
        for (const size of ['p', 'g'] as const) {
          const animKey = `sway_${sp}_${size}`;
          const hasAll = [0, 1, 2, 3].every((i) => foliageTex.has(`${sp}_${size}_${i}`));
          if (hasAll && !this.anims.exists(animKey)) {
            this.anims.create({
              key: animKey,
              frames: this.anims.generateFrameNames('foliage', {
                prefix: `${sp}_${size}_`,
                start: 0,
                end: 3,
              }),
              frameRate: 4,
              yoyo: true,
              repeat: -1,
            });
          }
        }
      }
    }

    // Register hero animations from *_anim (fall back to *_hd only when *_anim is absent)
    const ROWS = { down: 0, up: 1, left: 2, right: 3 } as const;
    for (const hero of ['noah', 'isis'] as const) {
      const animKey = `${hero}_anim`;
      if (this.textures.exists(animKey)) {
        for (const [dir, row] of Object.entries(ROWS)) {
          const walkStart = row * 6;
          this.anims.create({
            key: `${hero}_walk_${dir}`,
            frames: this.anims.generateFrameNumbers(animKey, { start: walkStart, end: walkStart + 5 }),
            frameRate: 9,
            repeat: -1,
          });
          this.anims.create({
            key: `${hero}_run_${dir}`,
            frames: this.anims.generateFrameNumbers(animKey, { start: walkStart, end: walkStart + 5 }),
            frameRate: 13,
            repeat: -1,
          });
          const idleStart = (row + 4) * 6;
          this.anims.create({
            key: `${hero}_idle_${dir}`,
            frames: this.anims.generateFrameNumbers(animKey, { start: idleStart, end: idleStart + 3 }),
            frameRate: 4,
            yoyo: true,
            repeat: -1,
          });
        }
      } else {
        const hdKey = `${hero}_hd`;
        for (const [dir, row] of Object.entries(ROWS)) {
          this.anims.create({
            key: `${hero}_idle_${dir}`,
            frames: [{ key: hdKey, frame: row * 4 }],
            frameRate: 2,
            repeat: -1,
          });
          this.anims.create({
            key: `${hero}_walk_${dir}`,
            frames: this.anims.generateFrameNumbers(hdKey, { start: row * 4, end: row * 4 + 3 }),
            frameRate: 7,
            repeat: -1,
          });
          this.anims.create({
            key: `${hero}_run_${dir}`,
            frames: this.anims.generateFrameNumbers(hdKey, { start: row * 4, end: row * 4 + 3 }),
            frameRate: 11,
            repeat: -1,
          });
        }
      }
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
