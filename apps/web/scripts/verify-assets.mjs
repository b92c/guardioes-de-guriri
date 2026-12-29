import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, PALETTE_HEX, readPng, rgbaToHex } from './lib/png.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ASSETS_DIR = path.resolve(__dirname, '../public/assets');

const EXPECTED_ASSETS = [
  // Heroes & Portraits (M2 + HD v2)
  { relPath: 'noah.png', width: 64, height: 384, frameW: 16, frameH: 32, kind: 'sprite', group: 'heroes' },
  { relPath: 'isis.png', width: 64, height: 384, frameW: 16, frameH: 32, kind: 'sprite', group: 'heroes' },
  { relPath: 'noah_hd.png', width: 256, height: 320, frameW: 64, frameH: 80, kind: 'hd', group: 'heroes' },
  { relPath: 'isis_hd.png', width: 256, height: 320, frameW: 64, frameH: 80, kind: 'hd', group: 'heroes' },
  { relPath: 'noah_portrait.png', width: 128, height: 128, frameW: 128, frameH: 128, kind: 'hd', group: 'heroes' },
  { relPath: 'isis_portrait.png', width: 128, height: 128, frameW: 128, frameH: 128, kind: 'hd', group: 'heroes' },

  // Terrain, Vegetation, Props, Fauna & NPCs (M3)
  { relPath: 'tileset_guriri.png', width: 256, height: 128, frameW: 16, frameH: 16, kind: 'tileset', group: 'terrain' },
  { relPath: 'vegetation_32x48.png', width: 160, height: 48, frameW: 32, frameH: 48, kind: 'sprite', group: 'props' },
  { relPath: 'vegetation_32x32.png', width: 192, height: 32, frameW: 32, frameH: 32, kind: 'sprite', group: 'props' },
  { relPath: 'fences_16x16.png', width: 96, height: 16, frameW: 16, frameH: 16, kind: 'sprite', group: 'props' },
  { relPath: 'entities_16x16.png', width: 128, height: 32, frameW: 16, frameH: 16, kind: 'sprite', group: 'props' },
  { relPath: 'props_32x32.png', width: 256, height: 64, frameW: 32, frameH: 32, kind: 'sprite', group: 'props', activeFrames: 14 },
  { relPath: 'npcs_16x32.png', width: 160, height: 32, frameW: 16, frameH: 32, kind: 'sprite', group: 'props' },

  // 11 Landmarks (15 PNG files) (M4)
  { relPath: 'landmarks/landmark_farol.png', width: 64, height: 112, frameW: 64, frameH: 112, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_meleiras_house.png', width: 96, height: 48, frameW: 48, frameH: 48, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_meleiras_dock.png', width: 32, height: 32, frameW: 32, frameH: 32, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_tamar.png', width: 160, height: 96, frameW: 160, frameH: 96, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_acqua_park.png', width: 176, height: 112, frameW: 176, frameH: 112, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_portico_pillars.png', width: 96, height: 64, frameW: 96, frameH: 64, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_portico_arch.png', width: 96, height: 64, frameW: 96, frameH: 64, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_ponte.png', width: 128, height: 48, frameW: 128, frameH: 48, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_totem.png', width: 80, height: 32, frameW: 80, frameH: 32, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_igrejinha.png', width: 64, height: 64, frameW: 64, frameH: 64, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_pescadores_rancho.png', width: 48, height: 48, frameW: 48, frameH: 48, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_casa_invertida.png', width: 64, height: 64, frameW: 64, frameH: 64, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_bosque_kiosk.png', width: 48, height: 48, frameW: 48, frameH: 48, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_barra_nova_stilt.png', width: 48, height: 48, frameW: 48, frameH: 48, kind: 'sprite', group: 'landmarks' },
  { relPath: 'landmarks/landmark_barra_nova_islet.png', width: 64, height: 48, frameW: 64, frameH: 48, kind: 'sprite', group: 'landmarks' },
];

const ALLOWED_HEX_SET = new Set(PALETTE_HEX.map((h) => h.toUpperCase()));
const OUTLINE_HEX = PALETTE.textDark.toUpperCase();

function listPngsRecursive(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listPngsRecursive(full, baseDir));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) {
      results.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

function checkPaletteCompliance(canvas, relPath, errors) {
  const { width, height, data } = canvas;
  const offPalette = new Map();
  let forbiddenPureCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];
      if (a === 0) continue;
      const hex = rgbaToHex(data[idx], data[idx + 1], data[idx + 2]);
      if (hex === '#000000' || hex === '#FFFFFF') {
        forbiddenPureCount++;
      }
      if (!ALLOWED_HEX_SET.has(hex)) {
        offPalette.set(hex, (offPalette.get(hex) ?? 0) + 1);
      }
    }
  }

  if (forbiddenPureCount > 0) {
    errors.push(`${relPath}: found ${forbiddenPureCount} pixel(s) with forbidden pure #000000/#FFFFFF`);
  }
  if (offPalette.size > 0) {
    const sample = [...offPalette.entries()]
      .slice(0, 6)
      .map(([hex, cnt]) => `${hex}(${cnt})`)
      .join(', ');
    errors.push(`${relPath}: ${offPalette.size} off-palette RGB color(s): ${sample}`);
  }
}

function checkSpriteFrames(canvas, spec, errors) {
  const cols = canvas.width / spec.frameW;
  const rows = canvas.height / spec.frameH;
  const activeFrames = spec.activeFrames ?? cols * rows;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const fx = col * spec.frameW;
      const fy = row * spec.frameH;
      const frameIdx = row * cols + col;
      const isPaddingSlot = frameIdx >= activeFrames;

      let nonTransparentCount = 0;
      let opaqueCount = 0;
      let outlineCount = 0;
      let perimeterTransparent = 0;
      let cornerTransparent = 0;

      const corners = [
        [fx, fy],
        [fx + spec.frameW - 1, fy],
        [fx, fy + spec.frameH - 1],
        [fx + spec.frameW - 1, fy + spec.frameH - 1],
      ];
      for (const [cx, cy] of corners) {
        if (canvas.getPx(cx, cy)[3] === 0) cornerTransparent++;
      }

      for (let py = 0; py < spec.frameH; py++) {
        for (let px = 0; px < spec.frameW; px++) {
          const [r, g, b, a] = canvas.getPx(fx + px, fy + py);
          const isEdge =
            px === 0 || py === 0 || px === spec.frameW - 1 || py === spec.frameH - 1;
          if (isEdge && a === 0) perimeterTransparent++;

          if (a > 0) nonTransparentCount++;
          if (a >= 200) {
            opaqueCount++;
            if (rgbaToHex(r, g, b) === OUTLINE_HEX) {
              outlineCount++;
            }
          }
        }
      }

      if (isPaddingSlot) {
        if (nonTransparentCount > 0) {
          errors.push(
            `${spec.relPath} padding slot ${frameIdx}: expected empty transparent padding, found ${nonTransparentCount} non-transparent pixel(s)`,
          );
        }
        continue;
      }

      if (opaqueCount === 0) {
        errors.push(`${spec.relPath} frame ${frameIdx}: empty frame (0 opaque pixels)`);
      }
      if (perimeterTransparent === 0 || cornerTransparent < 2) {
        errors.push(
          `${spec.relPath} frame ${frameIdx}: lacks transparent exterior (perimeterAlpha0=${perimeterTransparent}, cornerAlpha0=${cornerTransparent})`,
        );
      }
      if (outlineCount === 0) {
        errors.push(`${spec.relPath} frame ${frameIdx}: missing ${OUTLINE_HEX} outline pixels`);
      }
    }
  }
}

function checkSpecialLandmarkGeometry(canvas, relPath, errors) {
  if (relPath === 'landmarks/landmark_portico_pillars.png') {
    // Center 32px road (x=32..63) must remain completely transparent
    let centerOpaque = 0;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 32; x < 64; x++) {
        if (canvas.getPx(x, y)[3] > 0) centerOpaque++;
      }
    }
    if (centerOpaque > 0) {
      errors.push(`${relPath}: center 32px road (x=32..63) must be transparent, found ${centerOpaque} non-transparent pixels`);
    }
  } else if (relPath === 'landmarks/landmark_portico_arch.png') {
    // Lower road opening (x=32..63, y=32..63) must remain completely transparent
    let lowerOpaque = 0;
    for (let y = 32; y < canvas.height; y++) {
      for (let x = 32; x < 64; x++) {
        if (canvas.getPx(x, y)[3] > 0) lowerOpaque++;
      }
    }
    if (lowerOpaque > 0) {
      errors.push(`${relPath}: lower road opening (x=32..63, y=32..63) must be transparent, found ${lowerOpaque} non-transparent pixels`);
    }
  }
}

export function verifyAssets(assetsDir = DEFAULT_ASSETS_DIR, options = {}) {
  const { allowMissingGroups = new Set() } = options;
  const errors = [];
  const checked = [];

  // 1. Legacy asset must NOT exist
  const legacyPath = path.join(assetsDir, 'entities_guriri.png');
  if (fs.existsSync(legacyPath)) {
    errors.push(`Legacy file still exists and must be removed: ${legacyPath}`);
  }

  // 2. Verify all expected assets
  for (const spec of EXPECTED_ASSETS) {
    const fullPath = path.join(assetsDir, spec.relPath);
    if (!fs.existsSync(fullPath)) {
      if (allowMissingGroups.has(spec.group)) {
        continue;
      }
      errors.push(`Missing required asset: ${spec.relPath}`);
      continue;
    }

    const canvas = readPng(fullPath);

    if (canvas.width !== spec.width || canvas.height !== spec.height) {
      errors.push(
        `${spec.relPath}: expected ${spec.width}x${spec.height}, got ${canvas.width}x${canvas.height}`,
      );
    }
    if (canvas.width % 16 !== 0 || canvas.height % 16 !== 0) {
      errors.push(
        `${spec.relPath}: dimensions ${canvas.width}x${canvas.height} are not 16px-aligned`,
      );
    }
    if (canvas.width % spec.frameW !== 0 || canvas.height % spec.frameH !== 0) {
      errors.push(
        `${spec.relPath}: dimensions ${canvas.width}x${canvas.height} are not divisible by frame ${spec.frameW}x${spec.frameH}`,
      );
    }

    if (spec.kind !== 'hd') {
      checkPaletteCompliance(canvas, spec.relPath, errors);
    }

    if (spec.kind === 'sprite') {
      checkSpriteFrames(canvas, spec, errors);
    }

    checkSpecialLandmarkGeometry(canvas, spec.relPath, errors);

    checked.push({
      relPath: spec.relPath,
      width: canvas.width,
      height: canvas.height,
      kind: spec.kind,
      frames: (canvas.width / spec.frameW) * (canvas.height / spec.frameH),
    });
  }

  // 3. Check any extra PNGs in assetsDir on disk against the palette as well (excluding anim/*)
  const expectedSet = new Set(EXPECTED_ASSETS.map((a) => a.relPath));
  for (const rel of listPngsRecursive(assetsDir)) {
    if (rel === 'entities_guriri.png') continue;
    if (rel.startsWith('anim/')) continue;
    if (!expectedSet.has(rel)) {
      const canvas = readPng(path.join(assetsDir, rel));
      checkPaletteCompliance(canvas, rel, errors);
    }
  }

  return { ok: errors.length === 0, checked, errors };
}

function isMagentaPixel(r, g, b, a) {
  if (a === 0) return false;
  return (r === 255 && g === 0 && b === 255) || (r > 180 && b > 180 && g < 110);
}

function checkNoMagenta(canvas, relPath, errors) {
  let count = 0;
  for (let i = 0; i < canvas.width * canvas.height; i++) {
    const idx = i * 4;
    if (isMagentaPixel(canvas.data[idx], canvas.data[idx + 1], canvas.data[idx + 2], canvas.data[idx + 3])) {
      count++;
    }
  }
  if (count > 0) {
    errors.push(`${relPath}: found ${count} residual magenta chroma-key pixel(s)`);
  }
}

export function verifyAnimAssets(assetsDir = DEFAULT_ASSETS_DIR, options = {}) {
  const { stage = 4, animPartial = false } = options;
  const errors = [];
  const checked = [];

  const checkSimpleAnimSheet = (relPath, expectedW, expectedH, frameW, frameH, opts = {}) => {
    const { requireNonEmptyFrames = true } = opts;
    const fullPath = path.join(assetsDir, relPath);
    if (!fs.existsSync(fullPath)) {
      errors.push(`Missing required anim asset: ${relPath}`);
      return null;
    }
    const canvas = readPng(fullPath);
    if (canvas.width !== expectedW || canvas.height !== expectedH) {
      errors.push(`${relPath}: expected ${expectedW}x${expectedH}, got ${canvas.width}x${canvas.height}`);
    }
    if (canvas.width % frameW !== 0 || canvas.height % frameH !== 0) {
      errors.push(`${relPath}: dimensions ${canvas.width}x${canvas.height} not divisible by ${frameW}x${frameH}`);
    }
    checkNoMagenta(canvas, relPath, errors);

    if (requireNonEmptyFrames) {
      const cols = Math.floor(canvas.width / frameW);
      const rows = Math.floor(canvas.height / frameH);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let nonZero = 0;
          for (let py = 0; py < frameH; py++) {
            for (let px = 0; px < frameW; px++) {
              if (canvas.getPx(c * frameW + px, r * frameH + py)[3] > 0) nonZero++;
            }
          }
          if (nonZero === 0) {
            errors.push(`${relPath} frame (${c},${r}): empty frame (0 non-transparent pixels)`);
          }
        }
      }
    }

    checked.push({
      relPath,
      width: canvas.width,
      height: canvas.height,
      kind: 'anim',
      frames: Math.floor(canvas.width / frameW) * Math.floor(canvas.height / frameH),
    });
    return canvas;
  };

  // Stage 0+: Water Masks (8 files: 4 zones x {sea, river})
  if (stage >= 0) {
    const zones = ['norte', 'centro', 'sul', 'barra_nova'];
    for (const z of zones) {
      for (const kind of ['sea', 'river']) {
        const relPath = `anim/masks/mask_${z}_${kind}.png`;
        const fullPath = path.join(assetsDir, relPath);
        if (!fs.existsSync(fullPath)) {
          errors.push(`Missing required mask: ${relPath}`);
          continue;
        }
        const canvas = readPng(fullPath);
        if (canvas.width !== 1344 || canvas.height !== 756) {
          errors.push(`${relPath}: expected 1344x756, got ${canvas.width}x${canvas.height}`);
        }
        let opaqueCount = 0;
        let badAlphaCount = 0;
        let badColorCount = 0;
        const total = canvas.width * canvas.height;
        for (let i = 0; i < total; i++) {
          const idx = i * 4;
          const r = canvas.data[idx];
          const g = canvas.data[idx + 1];
          const b = canvas.data[idx + 2];
          const a = canvas.data[idx + 3];
          if (a === 255) {
            opaqueCount++;
            if (r !== 255 || g !== 255 || b !== 255) badColorCount++;
          } else if (a === 0) {
            if (r !== 0 || g !== 0 || b !== 0) badColorCount++;
          } else {
            badAlphaCount++;
          }
        }
        if (badAlphaCount > 0) {
          errors.push(`${relPath}: found ${badAlphaCount} pixel(s) with non-binary alpha (expected 0 or 255)`);
        }
        if (badColorCount > 0) {
          errors.push(`${relPath}: found ${badColorCount} pixel(s) violating [255,255,255,255] / [0,0,0,0] encoding`);
        }
        if (opaqueCount === 0) {
          errors.push(`${relPath}: empty water mask (0 opaque pixels)`);
        }
        if (opaqueCount >= total * 0.9) {
          errors.push(`${relPath}: mask covers >= 90% of zone (${opaqueCount}/${total}), likely missing alpha=0 background`);
        }
        checked.push({
          relPath,
          width: canvas.width,
          height: canvas.height,
          kind: 'mask',
          frames: 1,
        });
      }
    }
  }

  // Stage 1+: Heroes (noah_anim.png, isis_anim.png)
  if (stage >= 1) {
    for (const hero of ['noah', 'isis']) {
      const relPath = `anim/${hero}_anim.png`;
      const canvas = checkSimpleAnimSheet(relPath, 384, 640, 64, 80, { requireNonEmptyFrames: false });
      if (!canvas) continue;

      const paletteColors = new Set();
      const footYs = [];

      for (let row = 0; row < 8; row++) {
        const isIdle = row >= 4;
        for (let col = 0; col < 6; col++) {
          const fx = col * 64;
          const fy = row * 80;
          const isPadding = isIdle && col >= 4;

          let nonTransparent = 0;
          let opaque = 0;
          let perimeterAlpha0 = 0;
          let cornerAlpha0 = 0;
          let maxY = -1;

          for (const [cx, cy] of [
            [fx, fy],
            [fx + 63, fy],
            [fx, fy + 79],
            [fx + 63, fy + 79],
          ]) {
            if (canvas.getPx(cx, cy)[3] === 0) cornerAlpha0++;
          }

          for (let py = 0; py < 80; py++) {
            for (let px = 0; px < 64; px++) {
              const [r, g, b, a] = canvas.getPx(fx + px, fy + py);
              const isEdge = px === 0 || py === 0 || px === 63 || py === 79;
              if (isEdge && a === 0) perimeterAlpha0++;
              if (a > 0) {
                nonTransparent++;
                paletteColors.add(rgbaToHex(r, g, b));
                if (py > maxY) maxY = py;
              }
              if (a >= 200) opaque++;
            }
          }

          if (isPadding) {
            if (nonTransparent > 0) {
              errors.push(`${relPath} idle padding (${col},${row}): expected 0 non-transparent pixels, got ${nonTransparent}`);
            }
            continue;
          }

          if (opaque === 0) {
            errors.push(`${relPath} frame (${col},${row}): empty hero frame`);
          } else {
            footYs.push(maxY);
            if (maxY < 75 || maxY > 77) {
              errors.push(`${relPath} frame (${col},${row}): foot maxY=${maxY} outside expected 75..77`);
            }
          }
          if (perimeterAlpha0 === 0 || cornerAlpha0 < 4) {
            errors.push(`${relPath} frame (${col},${row}): lacks transparent perimeter/corners`);
          }
        }
      }

      if (footYs.length > 0) {
        const minFoot = Math.min(...footYs);
        const maxFoot = Math.max(...footYs);
        if (maxFoot - minFoot > 1) {
          errors.push(`${relPath}: foot baseline variance ${maxFoot - minFoot}px > 1px (${minFoot}..${maxFoot})`);
        }
      }
      if (paletteColors.size > 32) {
        errors.push(`${relPath}: ${paletteColors.size} distinct opaque colors exceeds 32-color hero lock`);
      }
    }
  }

  // Stage 2+: Water sheets
  if (stage >= 2) {
    checkSimpleAnimSheet('anim/sea_overlay.png', 1024, 128, 128, 128);
    checkSimpleAnimSheet('anim/river_overlay.png', 1024, 128, 128, 128);
    checkSimpleAnimSheet('anim/shore_foam.png', 1536, 48, 256, 48);
    checkSimpleAnimSheet('anim/water_glint.png', 32, 8, 8, 8);
  }

  // Stage 3+: Foliage atlas + Air sheets
  if (stage >= 3) {
    const foliagePngPath = path.join(assetsDir, 'anim/foliage.png');
    const foliageJsonPath = path.join(assetsDir, 'anim/foliage.json');
    if (!fs.existsSync(foliagePngPath)) {
      errors.push('Missing required anim asset: anim/foliage.png');
    }
    if (!fs.existsSync(foliageJsonPath)) {
      errors.push('Missing required anim asset: anim/foliage.json');
    }
    if (fs.existsSync(foliagePngPath) && fs.existsSync(foliageJsonPath)) {
      const atlas = readPng(foliagePngPath);
      checkNoMagenta(atlas, 'anim/foliage.png', errors);
      let json;
      try {
        json = JSON.parse(fs.readFileSync(foliageJsonPath, 'utf8'));
      } catch (e) {
        errors.push(`anim/foliage.json: invalid JSON (${e.message})`);
        json = null;
      }
      if (json) {
        const framesObj = json.frames ?? {};
        const speciesList = ['coqueiro', 'coqueirinho', 'mangue', 'copa_redonda', 'casuarina'];
        const targetSpecies = animPartial
          ? speciesList.filter((sp) =>
              Object.keys(framesObj).some((k) => k.startsWith(`${sp}_`)),
            )
          : speciesList;

        if (animPartial && targetSpecies.length === 0) {
          errors.push('anim/foliage.json: --anim-partial requires at least 1 complete 8-frame species');
        }

        let frameCount = 0;
        for (const sp of targetSpecies) {
          for (const sz of ['p', 'g']) {
            for (let i = 0; i < 4; i++) {
              const key = `${sp}_${sz}_${i}`;
              const entry = framesObj[key];
              if (!entry || !entry.frame) {
                errors.push(`anim/foliage.json: missing frame key "${key}"`);
                continue;
              }
              const { x, y, w, h } = entry.frame;
              if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > atlas.width || y + h > atlas.height) {
                errors.push(`anim/foliage.json "${key}": frame rect (${x},${y},${w},${h}) out of atlas bounds ${atlas.width}x${atlas.height}`);
                continue;
              }
              let nonZero = 0;
              let edgeAlpha0 = 0;
              for (let py = 0; py < h; py++) {
                for (let px = 0; px < w; px++) {
                  const a = atlas.getPx(x + px, y + py)[3];
                  if (a > 0) nonZero++;
                  if ((px === 0 || py === 0 || px === w - 1 || py === h - 1) && a === 0) edgeAlpha0++;
                }
              }
              if (nonZero === 0) {
                errors.push(`anim/foliage.png "${key}": empty frame`);
              }
              if (edgeAlpha0 === 0) {
                errors.push(`anim/foliage.png "${key}": lacks transparent exterior pixels`);
              }
              frameCount++;
            }
          }
        }
        checked.push({
          relPath: 'anim/foliage.png',
          width: atlas.width,
          height: atlas.height,
          kind: 'atlas',
          frames: frameCount,
        });
      }
    }

    for (const airSpec of [
      { relPath: 'anim/cloud_shadows.png', w: 512, h: 512, fw: 512, fh: 512 },
      { relPath: 'anim/wind_leaf.png', w: 32, h: 8, fw: 8, fh: 8 },
      { relPath: 'anim/sand_puff.png', w: 32, h: 8, fw: 8, fh: 8 },
    ]) {
      if (!animPartial || fs.existsSync(path.join(assetsDir, airSpec.relPath))) {
        checkSimpleAnimSheet(airSpec.relPath, airSpec.w, airSpec.h, airSpec.fw, airSpec.fh);
      }
    }
  }

  return { ok: errors.length === 0, checked, errors };
}

function parseAnimStage(argv) {
  const idx = argv.indexOf('--anim-stage');
  if (idx !== -1) {
    const raw = argv[idx + 1];
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 4) {
      console.error(`Invalid --anim-stage value: ${raw ?? '(missing)'}. Expected 0|1|2|3|4.`);
      process.exit(1);
    }
    return parsed;
  }
  if (argv.includes('--anim')) return 4;
  // Default full verification in Etapa 4 validates legacy + all anim stages
  return 4;
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const argv = process.argv.slice(2);
  const args = new Set(argv);
  const partial = args.has('--partial');
  const animPartial = args.has('--anim-partial');
  const allowMissingGroups = partial ? new Set(['terrain', 'props']) : new Set();
  const animStage = parseAnimStage(argv);

  const legacyResult = verifyAssets(DEFAULT_ASSETS_DIR, { allowMissingGroups });
  const animResult = verifyAnimAssets(DEFAULT_ASSETS_DIR, { stage: animStage, animPartial });
  const errors = [...legacyResult.errors, ...animResult.errors];
  const checked = [...legacyResult.checked, ...animResult.checked];

  if (errors.length > 0) {
    console.error(`Asset verification FAILED (${errors.length} error(s)):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Asset verification PASSED (${checked.length} asset(s) verified, anim-stage=${animStage}${partial ? ' [partial mode]' : ''}${animPartial ? ' [anim-partial]' : ''}).`,
  );
  for (const item of checked) {
    console.log(
      `  [OK] ${item.relPath} (${item.width}x${item.height}, ${item.frames} frame(s), ${item.kind})`,
    );
  }
}
