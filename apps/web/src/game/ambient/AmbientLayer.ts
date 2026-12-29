import Phaser from 'phaser';
import { AMBIENT, CANOPY_OFFSET_Y } from '../map/ambientDefs';
import { WORLD_H, WORLD_W, type ZoneId } from '../map/hdZones';

interface WaterLayerRuntime {
  ts: Phaser.GameObjects.TileSprite;
  maskImg: Phaser.GameObjects.Image;
  flow: { x: number; y: number };
  frame: number;
}

const seaMaskPointsCache = new Map<string, Array<{ x: number; y: number }>>();

function getSeaMaskPoints(scene: Phaser.Scene, maskKey: string): Array<{ x: number; y: number }> {
  const cached = seaMaskPointsCache.get(maskKey);
  if (cached) return cached;

  if (!scene.textures.exists(maskKey) || typeof document === 'undefined') {
    return [];
  }

  const src = scene.textures.get(maskKey).getSourceImage() as
    | HTMLImageElement
    | HTMLCanvasElement
    | undefined;
  if (!src) return [];

  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.drawImage(src, 0, 0, WORLD_W, WORLD_H);
  const data = ctx.getImageData(0, 0, WORLD_W, WORLD_H).data;
  const pts: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < WORLD_H; y += 4) {
    for (let x = 0; x < WORLD_W; x += 4) {
      if (data[(y * WORLD_W + x) * 4 + 3] >= 200) {
        pts.push({ x, y });
      }
    }
  }

  seaMaskPointsCache.set(maskKey, pts);
  return pts;
}

export class AmbientLayer {
  private readonly scene: Phaser.Scene;
  private waterLayers: WaterLayerRuntime[] = [];
  private foamSprites: Phaser.GameObjects.Sprite[] = [];
  private foamMask?: Phaser.Display.Masks.BitmapMask;
  private foamMaskImg?: Phaser.GameObjects.Image;
  private activeGlints = new Set<Phaser.GameObjects.Sprite>();
  private seaPoints: Array<{ x: number; y: number }> = [];
  private canopies: Phaser.GameObjects.Sprite[] = [];
  private clouds?: Phaser.GameObjects.TileSprite;
  private cloudsBaseAlpha = 0.22;
  private cloudsSpeed = 12;
  private leafEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private sandEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private wind = 0.3;
  private gustTimer?: Phaser.Time.TimerEvent;
  private gustTween?: Phaser.Tweens.Tween;
  private waterFrameAcc = 0;
  private glintAcc = 0;
  private cullAcc = 500;
  private reducedMotion = false;
  private destroyed = false;

  constructor(scene: Phaser.Scene, zoneId: ZoneId) {
    this.scene = scene;
    const def = AMBIENT[zoneId];
    const isWebGL = scene.game.renderer.type === Phaser.WEBGL;

    // 1. Masked animated sea & river TileSprites (WebGL only: BitmapMask is a NOOP in Canvas)
    if (isWebGL) {
      for (const w of def.water) {
        const texKey = `${w.kind}_overlay`;
        if (!scene.textures.exists(texKey) || !scene.textures.exists(w.mask)) continue;

        const ts = scene.add
          .tileSprite(0, 0, WORLD_W, WORLD_H, texKey, 0)
          .setOrigin(0)
          .setDepth(1)
          .setAlpha(w.alpha);

        const maskImg = scene.make.image({ x: 0, y: 0, key: w.mask, add: false }).setOrigin(0);
        ts.setMask(new Phaser.Display.Masks.BitmapMask(scene, maskImg));

        this.waterLayers.push({
          ts,
          maskImg,
          flow: w.flow,
          frame: 0,
        });
      }
    }

    // 2. Shoreline foam strips clipped by the zone's sea mask in WebGL (compact scale in Canvas)
    const seaLayer = def.water.find((w) => w.kind === 'sea');
    const seaMaskKey = seaLayer?.mask ?? `mask_${zoneId}_sea`;
    if (isWebGL && scene.textures.exists(seaMaskKey)) {
      this.foamMaskImg = scene.make.image({ x: 0, y: 0, key: seaMaskKey, add: false }).setOrigin(0);
      this.foamMask = new Phaser.Display.Masks.BitmapMask(scene, this.foamMaskImg);
    }

    if (scene.textures.exists('shore_foam')) {
      for (const f of def.foam) {
        const foam = scene.add
          .sprite(f.x, f.y, 'shore_foam', 0)
          .setDepth(2)
          .setAngle(f.angle)
          .setScale(isWebGL ? 0.78 : 0.55)
          .setAlpha(0.85);

        if (this.foamMask) {
          foam.setMask(this.foamMask);
        }

        if (scene.anims.exists('foam_loop')) {
          foam.anims.play({
            key: 'foam_loop',
            startFrame: Phaser.Math.Between(0, 5),
          });
        }
        this.foamSprites.push(foam);
      }
    }

    // 3. Pre-sample sea mask pixels for water glints
    this.seaPoints = getSeaMaskPoints(scene, seaMaskKey);

    // 4. Animated canopies (Etapa 3)
    if (scene.textures.exists('foliage')) {
      def.foliage.forEach((t, idx) => {
        const animKey = `sway_${t.species}_${t.size}`;
        if (!scene.anims.exists(animKey)) return;

        const offsetY = t.canopyOffsetY ?? CANOPY_OFFSET_Y[t.species][t.size];
        const canopy = scene.add
          .sprite(t.x, t.baseY - offsetY, 'foliage', `${t.species}_${t.size}_0`)
          .setOrigin(0.5, 1)
          .setDepth(100 + t.baseY)
          .setFlipX(Boolean(t.flip));

        canopy.anims.play({
          key: animKey,
          startFrame: idx % 4,
        });
        canopy.anims.timeScale = 0.6 + this.wind;
        this.canopies.push(canopy);
      });
    }

    // 5. Optional cloud shadows & wind particles (attached only when textures exist)
    this.cloudsBaseAlpha = def.clouds.alpha;
    this.cloudsSpeed = def.clouds.speed;
    if (scene.textures.exists('cloud_shadows')) {
      this.clouds = scene.add
        .tileSprite(0, 0, WORLD_W, WORLD_H, 'cloud_shadows')
        .setOrigin(0)
        .setDepth(1500)
        .setBlendMode(Phaser.BlendModes.MULTIPLY)
        .setAlpha(this.cloudsBaseAlpha);
    }

    if (
      (def.particles === 'leaf' || def.particles === 'both') &&
      scene.textures.exists('wind_leaf')
    ) {
      this.leafEmitter = scene.add
        .particles(0, 0, 'wind_leaf', {
          frame: [0, 1, 2, 3],
          x: { min: -10, max: 880 },
          y: { min: 0, max: WORLD_H },
          speedX: { min: 60, max: 120 },
          speedY: { min: -10, max: 15 },
          lifespan: 5000,
          frequency: 320,
          maxParticles: 24,
          emitting: false,
        })
        .setDepth(1600);
    }

    if (
      (def.particles === 'sand' || def.particles === 'both') &&
      scene.textures.exists('sand_puff')
    ) {
      this.sandEmitter = scene.add
        .particles(0, 0, 'sand_puff', {
          frame: [0, 1, 2, 3],
          x: { min: 920, max: 1180 },
          y: { min: 0, max: WORLD_H },
          speedX: { min: -40, max: 30 },
          speedY: { min: 15, max: 45 },
          lifespan: 2400,
          frequency: 240,
          maxParticles: 16,
          emitting: false,
        })
        .setDepth(1600);
    }

    // 6. Periodic wind gusts synchronizing canopy sway, cloud drift & emitters
    if (this.canopies.length > 0 || this.clouds || this.leafEmitter || this.sandEmitter) {
      this.gustTimer = scene.time.addEvent({
        delay: Phaser.Math.Between(5000, 9000),
        loop: true,
        callback: () => this.triggerGust(),
      });
    }
  }

  private triggerGust() {
    if (this.destroyed || this.reducedMotion) return;

    this.gustTween?.stop();
    this.gustTween = undefined;

    this.leafEmitter?.start();
    this.sandEmitter?.start();

    this.gustTween = this.scene.tweens.add({
      targets: this,
      wind: { from: 0.3, to: 1.0 },
      duration: 1200,
      yoyo: true,
      hold: 900,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        for (const c of this.canopies) {
          c.anims.timeScale = 0.6 + this.wind;
        }
      },
      onComplete: () => {
        this.wind = 0.3;
        for (const c of this.canopies) {
          c.anims.timeScale = 0.6 + this.wind;
        }
        this.leafEmitter?.stop();
        this.sandEmitter?.stop();
        this.gustTween = undefined;
      },
    });
  }

  setReducedMotion(enabled: boolean) {
    if (this.destroyed || this.reducedMotion === enabled) return;
    this.reducedMotion = enabled;

    if (enabled) {
      for (const c of this.canopies) {
        c.anims.pause(c.anims.currentAnim?.frames[0]);
        c.anims.timeScale = 0.9;
      }
      for (const f of this.foamSprites) {
        f.anims.pause(f.anims.currentAnim?.frames[0]);
      }
      if (this.gustTimer) {
        this.gustTimer.paused = true;
      }
      if (this.gustTween) {
        this.gustTween.stop();
        this.gustTween = undefined;
      }
      this.wind = 0.3;
      this.leafEmitter?.stop(true);
      this.leafEmitter?.killAll();
      this.sandEmitter?.stop(true);
      this.sandEmitter?.killAll();

      for (const glint of this.activeGlints) {
        glint.destroy();
      }
      this.activeGlints.clear();
    } else {
      this.waterFrameAcc = 0;
      this.glintAcc = 0;
      this.cullAcc = 500;

      for (const f of this.foamSprites) {
        f.anims.resume();
      }
      const view = this.scene.cameras.main?.worldView;
      const hasValidView = Boolean(view && view.width > 0 && view.height > 0);
      for (const c of this.canopies) {
        c.anims.timeScale = 0.6 + this.wind;
        if (!hasValidView || Phaser.Geom.Intersects.RectangleToRectangle(view, c.getBounds())) {
          c.anims.resume();
        }
      }
      if (this.gustTimer) {
        this.gustTimer.paused = false;
      }
    }
  }

  update(
    delta: number,
    isNight: boolean,
    player?: Phaser.Physics.Arcade.Sprite,
    cam?: Phaser.Cameras.Scene2D.Camera,
  ) {
    if (this.destroyed) return;

    // Keep cloud night-alpha matched even when reducedMotion is active
    if (this.clouds) {
      this.clouds.setAlpha(isNight ? 0.4 * this.cloudsBaseAlpha : this.cloudsBaseAlpha);
    }

    // Depth occlusion: fade canopy to 0.55 when hero stands behind it (active even in reducedMotion)
    if (player && this.canopies.length > 0) {
      const pb = player.getBounds();
      for (const c of this.canopies) {
        const occluded =
          player.depth < c.depth && Phaser.Geom.Intersects.RectangleToRectangle(pb, c.getBounds());
        const targetAlpha = occluded ? 0.55 : 1.0;
        c.setAlpha(Phaser.Math.Linear(c.alpha, targetAlpha, 0.2));
      }
    }

    if (this.reducedMotion) return;

    const safeDelta = Math.min(Math.max(delta, 0), 100);
    const dt = safeDelta / 1000;

    // Scroll water overlays by flow velocity
    for (const w of this.waterLayers) {
      w.ts.tilePositionX += w.flow.x * dt;
      w.ts.tilePositionY += w.flow.y * dt;
    }

    // Scroll cloud shadows with wind
    if (this.clouds) {
      this.clouds.tilePositionX += this.cloudsSpeed * dt * (0.6 + this.wind);
    }

    // Step 8 water animation frames every 140 ms
    this.waterFrameAcc += safeDelta;
    if (this.waterFrameAcc >= 140) {
      this.waterFrameAcc %= 140;
      for (const w of this.waterLayers) {
        w.frame = (w.frame + 1) % 8;
        w.ts.setFrame(w.frame);
      }
    }

    // Spawn transient water glints (~300 ms, capped at 4 concurrent)
    this.glintAcc += safeDelta;
    if (this.glintAcc >= 300) {
      this.glintAcc %= 300;
      if (
        this.activeGlints.size < 4 &&
        this.seaPoints.length > 0 &&
        this.scene.textures.exists('water_glint') &&
        this.scene.anims.exists('glint')
      ) {
        const pt = this.seaPoints[Phaser.Math.Between(0, this.seaPoints.length - 1)];
        const tint = isNight
          ? Phaser.Utils.Array.GetRandom([0xa8d8ff, 0xc7e4ff])
          : Phaser.Utils.Array.GetRandom([0xfff8dc, 0xffffff]);

        const glint = this.scene.add
          .sprite(pt.x, pt.y, 'water_glint', 0)
          .setDepth(2)
          .setTint(tint)
          .setScale(Phaser.Math.FloatBetween(1.0, 1.5));

        this.activeGlints.add(glint);
        glint.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          this.activeGlints.delete(glint);
          if (!this.destroyed) {
            glint.destroy();
          }
        });
        glint.anims.play('glint');
      }
    }

    // Off-camera canopy animation culling every 500 ms
    this.cullAcc += safeDelta;
    if (
      this.cullAcc >= 500 &&
      cam &&
      cam.worldView.width > 0 &&
      cam.worldView.height > 0 &&
      this.canopies.length > 0
    ) {
      this.cullAcc %= 500;
      const view = cam.worldView;
      for (const c of this.canopies) {
        if (Phaser.Geom.Intersects.RectangleToRectangle(view, c.getBounds())) {
          c.anims.resume();
        } else {
          c.anims.pause();
        }
      }
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    this.gustTimer?.remove(false);
    this.gustTimer = undefined;
    this.gustTween?.stop();
    this.gustTween = undefined;

    for (const w of this.waterLayers) {
      w.ts.clearMask(true);
      w.ts.destroy();
      w.maskImg.destroy();
    }
    this.waterLayers = [];

    for (const foam of this.foamSprites) {
      foam.clearMask(false);
      foam.destroy();
    }
    this.foamSprites = [];

    this.foamMask?.destroy();
    this.foamMask = undefined;
    this.foamMaskImg?.destroy();
    this.foamMaskImg = undefined;

    for (const glint of this.activeGlints) {
      glint.destroy();
    }
    this.activeGlints.clear();

    for (const canopy of this.canopies) {
      canopy.destroy();
    }
    this.canopies = [];

    this.clouds?.destroy();
    this.clouds = undefined;

    this.leafEmitter?.destroy();
    this.leafEmitter = undefined;

    this.sandEmitter?.destroy();
    this.sandEmitter = undefined;
  }
}
