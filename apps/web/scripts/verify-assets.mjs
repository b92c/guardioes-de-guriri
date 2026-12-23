import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, PALETTE_HEX, readPng, rgbaToHex } from './lib/png.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ASSETS_DIR = path.resolve(__dirname, '../public/assets');

const EXPECTED_ASSETS = [
  // Heroes & Portraits (M2)
  { relPath: 'noah.png', width: 64, height: 384, frameW: 16, frameH: 32, kind: 'sprite', group: 'heroes' },
  { relPath: 'isis.png', width: 64, height: 384, frameW: 16, frameH: 32, kind: 'sprite', group: 'heroes' },
  { relPath: 'noah_portrait.png', width: 64, height: 64, frameW: 64, frameH: 64, kind: 'portrait', group: 'heroes' },
  { relPath: 'isis_portrait.png', width: 64, height: 64, frameW: 64, frameH: 64, kind: 'portrait', group: 'heroes' },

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

    checkPaletteCompliance(canvas, spec.relPath, errors);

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

  // 3. Check any extra PNGs in assetsDir on disk against the palette as well
  const expectedSet = new Set(EXPECTED_ASSETS.map((a) => a.relPath));
  for (const rel of listPngsRecursive(assetsDir)) {
    if (rel === 'entities_guriri.png') continue;
    if (!expectedSet.has(rel)) {
      const canvas = readPng(path.join(assetsDir, rel));
      checkPaletteCompliance(canvas, rel, errors);
    }
  }

  return { ok: errors.length === 0, checked, errors };
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const args = new Set(process.argv.slice(2));
  const partial = args.has('--partial');
  const allowMissingGroups = partial ? new Set(['terrain', 'props']) : new Set();

  const result = verifyAssets(DEFAULT_ASSETS_DIR, { allowMissingGroups });
  if (!result.ok) {
    console.error(`Asset verification FAILED (${result.errors.length} error(s)):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Asset verification PASSED (${result.checked.length} asset(s) verified${partial ? ' [partial mode]' : ''}).`,
  );
  for (const item of result.checked) {
    console.log(
      `  [OK] ${item.relPath} (${item.width}x${item.height}, ${item.frames} frame(s), ${item.kind})`,
    );
  }
}
