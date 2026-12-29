import Phaser from 'phaser';
import { TRASH_LABELS, TRASH_XP } from '@guriri/shared';
import { useGameStore } from '../../store/gameStore';
import { HD_ZONES, WORLD_H, WORLD_W, type ZoneDef, type ZoneId } from '../map/hdZones';
import { AmbientLayer } from '../ambient/AmbientLayer';

interface Interactable {
  x: number;
  y: number;
  label: string;
  kind: 'trash' | 'bin' | 'mural' | 'save' | 'villain';
  sprite?: Phaser.GameObjects.GameObject;
  ring?: Phaser.GameObjects.Arc;
  onInteract: () => void;
}

export class GuririScene extends Phaser.Scene {
  private currentZoneId: ZoneId = 'centro';
  private zoneGroup!: Phaser.GameObjects.Group;
  private colliderGroup!: Phaser.Physics.Arcade.StaticGroup;
  private player!: Phaser.Physics.Arcade.Sprite;
  private shadow!: Phaser.GameObjects.Image;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    n: Phaser.Input.Keyboard.Key;
  };
  private interactables: Interactable[] = [];
  private promptBox!: Phaser.GameObjects.Text;
  private nightOverlay!: Phaser.GameObjects.Rectangle;
  private amberGlows: Phaser.GameObjects.Image[] = [];
  private lastDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private transitioning = false;
  private actionCooldown = 0;
  private restingaWarnCooldown = 0;
  private collectedKeys = new Set<string>();
  private villainSprite?: Phaser.GameObjects.Sprite;
  private ambient?: AmbientLayer;
  private lastReducedMotion = false;

  // Dev-only F2 placement & water-mask overlay tool state
  private devToolActive = false;
  private devSpeciesIdx = 0;
  private devSize: 'p' | 'g' = 'g';
  private devFlip = false;
  private devSeaMaskOverlay?: Phaser.GameObjects.Image;
  private devRiverMaskOverlay?: Phaser.GameObjects.Image;
  private devHudText?: Phaser.GameObjects.Text;
  private devPlacements: Array<{
    zone: ZoneId;
    species: string;
    size: 'p' | 'g';
    x: number;
    baseY: number;
    canopyOffsetY?: number;
    flip?: boolean;
  }> = [];

  constructor() {
    super({ key: 'GuririScene' });
  }

  create() {
    const store = useGameStore.getState();
    const hero = store.save?.hero ?? 'noah';

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.zoneGroup = this.add.group();
    this.colliderGroup = this.physics.add.staticGroup();

    // Soft shadow + Animated Hero Sprite (fallback to *_hd if *_anim absent)
    this.shadow = this.add.image(0, 0, 'char_shadow').setScale(0.75).setDepth(90);
    const heroTex = this.textures.exists(`${hero}_anim`) ? `${hero}_anim` : `${hero}_hd`;
    this.player = this.physics.add.sprite(865, 418, heroTex, 0);
    this.player.setScale(0.72); // ~57px tall, ideal for 1344x756 HD maps
    this.player.setCollideWorldBounds(true);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 18);
    body.setOffset(18, 58);

    this.physics.add.collider(this.player, this.colliderGroup, (_p, wallObj) => {
      const wall = wallObj as Phaser.GameObjects.Rectangle;
      const kind = wall.getData('kind');
      if (kind === 'restinga' && this.restingaWarnCooldown <= 0) {
        this.restingaWarnCooldown = 2600;
        useGameStore.getState().showToast('Proteja a restinga e os coqueiros de guriri! Use a passarela de madeira.');
      }
    });

    // Night overlay + prompt
    this.nightOverlay = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x141b33, 0).setOrigin(0).setDepth(2000);
    this.promptBox = this.add
      .text(0, 0, '', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#332014',
        backgroundColor: '#F2E2C4',
        padding: { x: 8, y: 4 },
      })
      .setDepth(2500)
      .setOrigin(0.5, 1)
      .setVisible(false);

    // Input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      w: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      e: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      space: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      shift: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      n: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.N),
    };

    // Camera
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setRoundPixels(true);

    // Load initial zone
    this.loadZone(store.activeZone);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.ambient?.destroy();
      this.ambient = undefined;
    });

    if (import.meta.env.DEV) {
      this.setupDevPlacementTool();
    }
  }

  private setupDevPlacementTool() {
    const speciesList = ['coqueiro', 'coqueirinho', 'mangue', 'copa_redonda', 'casuarina'] as const;

    this.devHudText = this.add
      .text(12, 64, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#edf6f9',
        backgroundColor: 'rgba(17, 24, 36, 0.86)',
        padding: { x: 8, y: 6 },
      })
      .setScrollFactor(0)
      .setDepth(3000)
      .setVisible(false);

    const refreshHud = (lastLine?: string) => {
      if (!this.devHudText) return;
      const sp = speciesList[this.devSpeciesIdx];
      const latest = this.devPlacements[this.devPlacements.length - 1];
      const latestInfo = latest
        ? JSON.stringify({
            species: latest.species,
            size: latest.size,
            x: latest.x,
            baseY: latest.baseY,
            ...(latest.canopyOffsetY !== undefined ? { canopyOffsetY: latest.canopyOffsetY } : {}),
            ...(latest.flip ? { flip: true } : {}),
          })
        : '(clique para marcar base; Shift+clique para canopyOffsetY)';
      this.devHudText.setText(
        [
          `[F2 DEV] Zona: ${this.currentZoneId} | [1-5] ${sp} | [P/G] ${this.devSize} | [F] flip=${this.devFlip}`,
          `Último: ${lastLine ?? latestInfo} (total: ${this.devPlacements.length})`,
        ].join('\n'),
      );
    };

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.code === 'F2') {
        this.devToolActive = !this.devToolActive;
        this.syncDevMaskOverlays();
        this.devHudText?.setVisible(this.devToolActive);
        refreshHud();
        return;
      }
      if (!this.devToolActive) return;
      if (ev.key >= '1' && ev.key <= '5') {
        this.devSpeciesIdx = Number(ev.key) - 1;
        refreshHud();
      } else if (ev.key === 'p' || ev.key === 'P') {
        this.devSize = 'p';
        refreshHud();
      } else if (ev.key === 'g' || ev.key === 'G') {
        this.devSize = 'g';
        refreshHud();
      } else if (ev.key === 'f' || ev.key === 'F') {
        this.devFlip = !this.devFlip;
        refreshHud();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.devToolActive) return;
      const wx = Math.round(pointer.worldX);
      const wy = Math.round(pointer.worldY);
      const species = speciesList[this.devSpeciesIdx];

      if (pointer.event.shiftKey && this.devPlacements.length > 0) {
        const last = this.devPlacements[this.devPlacements.length - 1];
        last.canopyOffsetY = Math.max(0, last.baseY - wy);
        const out = {
          species: last.species,
          size: last.size,
          x: last.x,
          baseY: last.baseY,
          canopyOffsetY: last.canopyOffsetY,
          ...(last.flip ? { flip: true } : {}),
        };
        console.log(`[F2 canopyOffsetY:${last.zone}]`, JSON.stringify(out));
        refreshHud(JSON.stringify(out));
        return;
      }

      const entry = {
        zone: this.currentZoneId,
        species,
        size: this.devSize,
        x: wx,
        baseY: wy,
        ...(this.devFlip ? { flip: true } : {}),
      };
      this.devPlacements.push(entry);
      const out = {
        species: entry.species,
        size: entry.size,
        x: entry.x,
        baseY: entry.baseY,
        ...(entry.flip ? { flip: true } : {}),
      };
      console.log(`[F2 placement:${this.currentZoneId}]`, JSON.stringify(out));
      refreshHud(JSON.stringify(out));
    });
  }

  private syncDevMaskOverlays() {
    this.devSeaMaskOverlay?.destroy();
    this.devSeaMaskOverlay = undefined;
    this.devRiverMaskOverlay?.destroy();
    this.devRiverMaskOverlay = undefined;

    if (!import.meta.env.DEV || !this.devToolActive) return;

    const seaKey = `mask_${this.currentZoneId}_sea`;
    if (this.textures.exists(seaKey)) {
      this.devSeaMaskOverlay = this.add
        .image(0, 0, seaKey)
        .setOrigin(0, 0)
        .setTint(0x00e5ff)
        .setAlpha(0.38)
        .setDepth(1900);
    }

    const riverKey = `mask_${this.currentZoneId}_river`;
    if (this.textures.exists(riverKey)) {
      this.devRiverMaskOverlay = this.add
        .image(0, 0, riverKey)
        .setOrigin(0, 0)
        .setTint(0xffab00)
        .setAlpha(0.38)
        .setDepth(1901);
    }
  }

  private loadZone(zoneId: ZoneId, spawnX?: number, spawnY?: number) {
    const zone: ZoneDef = HD_ZONES[zoneId];
    this.currentZoneId = zoneId;
    useGameStore.getState().setActiveZone(zoneId, zone.name);

    // Clear previous ambient layer BEFORE zoneGroup.clear so BitmapMasks are cleared cleanly
    this.ambient?.destroy();
    this.ambient = undefined;

    // Clear previous zone objects
    this.zoneGroup.clear(true, true);
    this.colliderGroup.clear(true, true);
    this.interactables = [];
    this.amberGlows.forEach((g) => g.destroy());
    this.amberGlows = [];
    this.villainSprite = undefined;

    // 1. Illustrated HD zone background (exact match to Mapa Conceitual v5)
    const bg = this.add.image(0, 0, zone.textureKey).setOrigin(0, 0).setDepth(0);
    this.zoneGroup.add(bg);

    this.ambient = new AmbientLayer(this, zoneId);
    const initialReducedMotion = useGameStore.getState().reducedMotion;
    this.lastReducedMotion = initialReducedMotion;
    this.ambient.setReducedMotion(initialReducedMotion);

    if (import.meta.env.DEV) {
      this.syncDevMaskOverlays();
    }

    // 2. Invisible calibrated colliders
    for (const c of zone.colliders) {
      const rect = this.add.rectangle(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, 0x000000, 0);
      rect.setData('kind', c.kind ?? 'solid');
      this.physics.add.existing(rect, true);
      this.colliderGroup.add(rect);
      this.zoneGroup.add(rect);
    }

    // 3. Soft pulsing indicator rings + sprites for Murals
    for (const m of zone.murals) {
      const ring = this.add.circle(m.x, m.y, 16, 0xf2b705, 0.22).setStrokeStyle(2, 0xfff5c0, 0.9).setDepth(15);
      this.zoneGroup.add(ring);
      this.tweens.add({ targets: ring, scale: 1.25, alpha: 0.45, duration: 950, yoyo: true, repeat: -1 });
      const sign = this.add.sprite(m.x, m.y - 6, 'entities_16', 11).setScale(1.85).setDepth(100 + m.y);
      this.zoneGroup.add(sign);
      this.interactables.push({
        x: m.x,
        y: m.y,
        label: m.label,
        kind: 'mural',
        sprite: sign,
        ring,
        onInteract: () => useGameStore.getState().openMural(m.id),
      });
    }

    // 4. Recycling bins
    for (const b of zone.bins) {
      const bin = this.add.sprite(b.x, b.y, 'entities_16', 6).setScale(1.8).setDepth(100 + b.y);
      this.zoneGroup.add(bin);
      this.interactables.push({
        x: b.x,
        y: b.y,
        label: 'Reciclar Lixo na Lixeira Seletiva',
        kind: 'bin',
        sprite: bin,
        onInteract: () => useGameStore.getState().recycleBackpack(),
      });
    }

    // 5. Save points (Base TAMAR & Ninhos)
    for (const sp of zone.savePoints) {
      const halo = this.add.circle(sp.x, sp.y, 20, 0x24a19c, 0.22).setStrokeStyle(2, 0xedf6f9, 0.9).setDepth(14);
      this.zoneGroup.add(halo);
      this.tweens.add({ targets: halo, scale: 1.2, alpha: 0.45, duration: 1100, yoyo: true, repeat: -1 });
      this.interactables.push({
        x: sp.x,
        y: sp.y,
        label: sp.label,
        kind: 'save',
        ring: halo,
        onInteract: () => {
          void useGameStore.getState().syncSavePoint(sp.type, this.player.x, this.player.y);
        },
      });
    }

    // 6. Collectible trash items
    zone.trash.forEach((tr, idx) => {
      const key = `${zoneId}_trash_${idx}`;
      if (this.collectedKeys.has(key)) return;
      const sprite = this.add.sprite(tr.x, tr.y, 'entities_16', tr.frame).setScale(1.55).setDepth(100 + tr.y);
      const glow = this.add.circle(tr.x, tr.y + 2, 11, 0xfff5c0, 0.22).setDepth(12);
      this.zoneGroup.add(sprite);
      this.zoneGroup.add(glow);
      this.tweens.add({ targets: glow, alpha: 0.5, scale: 1.18, duration: 850, yoyo: true, repeat: -1 });

      const item: Interactable = {
        x: tr.x,
        y: tr.y,
        label: `Recolher ${TRASH_LABELS[tr.type]} (+${TRASH_XP[tr.type]} XP)`,
        kind: 'trash',
        sprite,
        ring: glow,
        onInteract: () => {
          const ok = useGameStore.getState().collectTrash(tr.type);
          if (!ok) return;
          this.collectedKeys.add(key);
          this.spawnFloatingText(tr.x, tr.y - 14, `+${TRASH_XP[tr.type]} XP`);
          sprite.destroy();
          glow.destroy();
          this.interactables = this.interactables.filter((i) => i !== item);
        },
      };
      this.interactables.push(item);
    });

    // 7. Ambient turtles
    for (const tu of zone.turtles) {
      const tSprite = this.add.sprite(tu.x, tu.y, 'entities_16', tu.frame === 5 ? 14 : 15).setScale(1.6).setDepth(100 + tu.y);
      this.zoneGroup.add(tSprite);
      this.tweens.add({ targets: tSprite, x: tu.x + 10, duration: 2800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    // 8. Villain: DJ Poluidor da Orla (Centro)
    if (zone.villain) {
      const { x, y } = zone.villain;
      const converted = useGameStore.getState().save?.villainsConverted.includes('dj_poluidor') ?? false;
      this.villainSprite = this.add
        .sprite(x, y, 'npcs_16x32', converted ? 2 : 1)
        .setScale(1.55)
        .setDepth(100 + y);
      this.zoneGroup.add(this.villainSprite);

      const item: Interactable = {
        x,
        y,
        label: converted ? 'Conversar com Aliado da Praia' : 'Conscientizar DJ Poluidor (Desligar Som)',
        kind: 'villain',
        onInteract: () => {
          const st = useGameStore.getState();
          if (st.save?.villainsConverted.includes('dj_poluidor')) {
            st.setDialogue({
              speaker: 'Ex-DJ da Orla (Aliado)',
              text: 'Agora só uso fone de ouvido na praia! O silêncio protege as tartarugas em desova.',
            });
            return;
          }
          st.convertVillain('dj_poluidor');
          this.villainSprite?.setFrame(2);
          item.label = 'Conversar com Aliado da Praia';
          st.setDialogue({
            speaker: 'DJ Poluidor → Aliado',
            text: 'Nossa, eu não sabia que o som alto e o lixo estressavam as tartarugas marinhas! Vou desligar a caixa de som e ajudar a limpar Guriri.',
          });
        },
      };
      this.interactables.push(item);
    }

    // 9. Soft radial amber lights for Night Mode
    for (const l of zone.amberLights) {
      const glow = this.add
        .image(l.x, l.y, 'amber_glow_soft')
        .setDisplaySize(l.radius * 2, l.radius * 2)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(2005);
      this.amberGlows.push(glow);
    }

    // Position player
    const sx = spawnX ?? zone.defaultSpawn.x;
    const sy = spawnY ?? zone.defaultSpawn.y;
    this.player.setPosition(sx, sy);
    this.player.setVelocity(0, 0);
  }

  private switchZone(target: ZoneId, spawnX?: number, spawnY?: number) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.player.setVelocity(0, 0);
    this.cameras.main.fadeOut(220, 18, 30, 50);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.loadZone(target, spawnX, spawnY);
      this.cameras.main.fadeIn(260, 18, 30, 50);
      this.transitioning = false;
    });
  }

  private spawnFloatingText(x: number, y: number, text: string) {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#F2B705',
        stroke: '#332014',
        strokeThickness: 4,
      })
      .setDepth(2600)
      .setOrigin(0.5);

    this.tweens.add({
      targets: txt,
      y: y - 28,
      alpha: 0,
      duration: 850,
      onComplete: () => txt.destroy(),
    });
  }

  update(_time: number, delta: number) {
    const state = useGameStore.getState();
    const hero = state.save?.hero ?? 'noah';

    if (this.actionCooldown > 0) this.actionCooldown -= delta;
    if (this.restingaWarnCooldown > 0) this.restingaWarnCooldown -= delta;

    // Handle teleports from the interactive Map dialog
    if (state.pendingTeleport && !this.transitioning) {
      const { zoneId, x, y } = state.pendingTeleport;
      state.clearPendingTeleport();
      this.switchZone(zoneId, x, y);
      return;
    }

    // Keyboard shortcut N for Day/Night toggle
    if (Phaser.Input.Keyboard.JustDown(this.keys.n) && !state.activeMuralId && !state.diaryOpen && !state.mapOpen) {
      state.toggleNight();
    }

    // Smooth Night Mode + soft additive amber glows
    const targetNight = state.isNight ? 0.48 : 0;
    this.nightOverlay.fillAlpha = Phaser.Math.Linear(this.nightOverlay.fillAlpha, targetNight, 0.08);
    const targetGlow = state.isNight ? 0.78 : 0;
    for (const g of this.amberGlows) {
      g.setAlpha(Phaser.Math.Linear(g.alpha, targetGlow, 0.08));
    }

    // Sync shadow and Y-sort depth before ambient occlusion evaluation
    this.shadow.setPosition(this.player.x, this.player.y + 26);
    this.player.setDepth(100 + this.player.y + 24);
    this.shadow.setDepth(this.player.depth - 1);

    if (state.reducedMotion !== this.lastReducedMotion) {
      this.lastReducedMotion = state.reducedMotion;
      this.ambient?.setReducedMotion(state.reducedMotion);
    }
    this.ambient?.update(delta, state.isNight, this.player, this.cameras.main);

    // Pause movement when modal/dialogue is open
    if (this.transitioning || state.activeMuralId || state.diaryOpen || state.mapOpen || state.dialogue) {
      this.player.setVelocity(0, 0);
      this.player.anims.play(`${hero}_idle_${this.lastDir}`, true);
      this.promptBox.setVisible(false);
      return;
    }

    const v = state.virtualInput;
    let vx = 0;
    let vy = 0;
    if (this.cursors.left.isDown || this.keys.a.isDown || v.left) vx = -1;
    else if (this.cursors.right.isDown || this.keys.d.isDown || v.right) vx = 1;
    if (this.cursors.up.isDown || this.keys.w.isDown || v.up) vy = -1;
    else if (this.cursors.down.isDown || this.keys.s.isDown || v.down) vy = 1;

    const running = this.keys.shift.isDown;
    const speed = running ? 260 : 185;
    const vec = new Phaser.Math.Vector2(vx, vy).normalize().scale(speed);
    this.player.setVelocity(vec.x, vec.y);

    if (vx !== 0 || vy !== 0) {
      if (Math.abs(vx) > Math.abs(vy)) this.lastDir = vx < 0 ? 'left' : 'right';
      else this.lastDir = vy < 0 ? 'up' : 'down';
      this.player.anims.play(`${hero}_${running ? 'run' : 'walk'}_${this.lastDir}`, true);
    } else {
      this.player.anims.play(`${hero}_idle_${this.lastDir}`, true);
    }

    // Zone edge transitions (North / South)
    const zoneDef = HD_ZONES[this.currentZoneId];
    if (zoneDef.exits.north && this.player.y < 32 && vy < 0) {
      this.switchZone(zoneDef.exits.north.target, zoneDef.exits.north.spawnX, zoneDef.exits.north.spawnY);
      return;
    }
    if (zoneDef.exits.south && this.player.y > WORLD_H - 32 && vy > 0) {
      this.switchZone(zoneDef.exits.south.target, zoneDef.exits.south.spawnX, zoneDef.exits.south.spawnY);
      return;
    }

    // Nearest interactable check
    let nearest: Interactable | null = null;
    let bestDist = 60;
    for (const item of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = item;
      }
    }

    if (nearest) {
      this.promptBox.setPosition(nearest.x, nearest.y - 26);
      this.promptBox.setText(`[E] ${nearest.label}`);
      this.promptBox.setVisible(true);

      const trigger =
        Phaser.Input.Keyboard.JustDown(this.keys.e) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        v.action;

      if (trigger && this.actionCooldown <= 0) {
        this.actionCooldown = 260;
        if (v.action) useGameStore.getState().setVirtualInput({ action: false });
        nearest.onInteract();
      }
    } else {
      this.promptBox.setVisible(false);
    }
  }
}
