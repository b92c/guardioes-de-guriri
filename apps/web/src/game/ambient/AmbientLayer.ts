import Phaser from 'phaser';
import { AMBIENT } from '../map/ambientDefs';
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
  private waterFrameAcc = 0;
  private glintAcc = 0;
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
  }

  update(
    delta: number,
    isNight: boolean,
    _player?: Phaser.Physics.Arcade.Sprite,
    _cam?: Phaser.Cameras.Scene2D.Camera,
  ) {
    if (this.destroyed) return;

    const dt = delta / 1000;

    // Scroll water overlays by flow velocity
    for (const w of this.waterLayers) {
      w.ts.tilePositionX += w.flow.x * dt;
      w.ts.tilePositionY += w.flow.y * dt;
    }

    // Step 8 water animation frames every 140 ms
    this.waterFrameAcc += delta;
    if (this.waterFrameAcc >= 140) {
      this.waterFrameAcc %= 140;
      for (const w of this.waterLayers) {
        w.frame = (w.frame + 1) % 8;
        w.ts.setFrame(w.frame);
      }
    }

    // Spawn transient water glints (~300 ms, capped at 4 concurrent)
    this.glintAcc += delta;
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
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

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
  }
}
