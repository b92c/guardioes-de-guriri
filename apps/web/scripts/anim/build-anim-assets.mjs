import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  blit,
  colorDist,
  createImage,
  crop,
  getOpaqueBounds,
  loadImage,
  removeBackgroundFloodFill,
  removeMagentaSpill,
  savePng,
} from '../lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_ANIM_DIR = path.resolve(__dirname, '../../assets-raw/anim');
const PALETTES_DIR = path.join(RAW_ANIM_DIR, 'palettes');
const OUT_ANIM_DIR = path.resolve(__dirname, '../../public/assets/anim');

const FOLIAGE_SPECS = {
  coqueiro: { p: { w: 48, h: 48 }, g: { w: 64, h: 64 } },
  coqueirinho: { p: { w: 32, h: 28 }, g: { w: 44, h: 36 } },
  mangue: { p: { w: 48, h: 40 }, g: { w: 64, h: 52 } },
  copa_redonda: { p: { w: 48, h: 44 }, g: { w: 64, h: 58 } },
  casuarina: { p: { w: 40, h: 52 }, g: { w: 56, h: 68 } },
};

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function loadPaletteRgb(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!Array.isArray(parsed.colors)) return null;
  return parsed.colors.map(hexToRgb);
}

function snapToPalette(img, paletteRgb) {
  if (!paletteRgb || paletteRgb.length === 0) return img;
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  const cache = new Map();
  for (let i = 0; i < out.width * out.height; i++) {
    const idx = i * 4;
    if (out.data[idx + 3] === 0) continue;
    const r = out.data[idx];
    const g = out.data[idx + 1];
    const b = out.data[idx + 2];
    const key = (r << 16) | (g << 8) | b;
    let best = cache.get(key);
    if (!best) {
      let bestDist = Infinity;
      for (const p of paletteRgb) {
        const dr = r - p[0];
        const dg = g - p[1];
        const db = b - p[2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          best = p;
          if (d === 0) break;
        }
      }
      cache.set(key, best);
    }
    out.data[idx] = best[0];
    out.data[idx + 1] = best[1];
    out.data[idx + 2] = best[2];
    out.data[idx + 3] = 255;
  }
  return out;
}

function resizeNearest(img, targetW, targetH) {
  if (img.width === targetW && img.height === targetH) return img;
  const out = createImage(targetW, targetH);
  for (let y = 0; y < targetH; y++) {
    const sy = Math.min(img.height - 1, Math.floor((y * img.height) / targetH));
    for (let x = 0; x < targetW; x++) {
      const sx = Math.min(img.width - 1, Math.floor((x * img.width) / targetW));
      const si = (sy * img.width + sx) * 4;
      const di = (y * targetW + x) * 4;
      out.data[di] = img.data[si];
      out.data[di + 1] = img.data[si + 1];
      out.data[di + 2] = img.data[si + 2];
      out.data[di + 3] = img.data[si + 3];
    }
  }
  return out;
}

function downsample4xDominant(img, minOpaquePixels = 5) {
  const outW = Math.floor(img.width / 4);
  const outH = Math.floor(img.height / 4);
  const out = createImage(outW, outH);

  for (let oy = 0; oy < outH; oy++) {
    for (let ox = 0; ox < outW; ox++) {
      const opaque = [];
      let sumR = 0, sumG = 0, sumB = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const si = ((oy * 4 + dy) * img.width + (ox * 4 + dx)) * 4;
          if (img.data[si + 3] >= 128) {
            const r = img.data[si];
            const g = img.data[si + 1];
            const b = img.data[si + 2];
            opaque.push([r, g, b]);
            sumR += r;
            sumG += g;
            sumB += b;
          }
        }
      }

      if (opaque.length < minOpaquePixels) continue;

      // Pick the opaque sample closest to block mean (preserves crisp pixel color without halo blur)
      const meanR = sumR / opaque.length;
      const meanG = sumG / opaque.length;
      const meanB = sumB / opaque.length;
      let chosen = opaque[0];
      let bestD = Infinity;
      for (const c of opaque) {
        const d = (c[0] - meanR) ** 2 + (c[1] - meanG) ** 2 + (c[2] - meanB) ** 2;
        if (d < bestD) {
          bestD = d;
          chosen = c;
        }
      }

      const di = (oy * outW + ox) * 4;
      out.data[di] = chosen[0];
      out.data[di + 1] = chosen[1];
      out.data[di + 2] = chosen[2];
      out.data[di + 3] = 255;
    }
  }
  return out;
}

function flipX(img) {
  const out = createImage(img.width, img.height);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const si = (y * img.width + (img.width - 1 - x)) * 4;
      const di = (y * img.width + x) * 4;
      out.data[di] = img.data[si];
      out.data[di + 1] = img.data[si + 1];
      out.data[di + 2] = img.data[si + 2];
      out.data[di + 3] = img.data[si + 3];
    }
  }
  return out;
}

function cleanChromaKey(img, opts = {}) {
  const { tolerance = 65 } = opts;
  // Detect if image has significant magenta chroma-key pixels; if already transparent, preserve alpha
  let hasMagenta = false;
  for (let i = 0; i < img.width * img.height; i += 4) {
    const idx = i * 4;
    if (img.data[idx + 3] > 200 && colorDist(img.data[idx], img.data[idx + 1], img.data[idx + 2], 255, 0, 255) <= tolerance) {
      hasMagenta = true;
      break;
    }
  }
  if (!hasMagenta) return removeMagentaSpill(img);
  const bgRemoved = removeBackgroundFloodFill(img, {
    bgColor: [255, 0, 255],
    tolerance,
    removeInterior: true,
  });
  return removeMagentaSpill(bgRemoved);
}

function stripBottomShadow64x80(img) {
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  const startY = Math.floor(out.height * 0.88);
  for (let y = startY; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = (y * out.width + x) * 4;
      if (out.data[i + 3] === 0) continue;
      const r = out.data[i];
      const g = out.data[i + 1];
      const b = out.data[i + 2];
      const avg = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (avg > 155 && avg < 230 && sat < 35) {
        out.data[i + 3] = 0;
      }
    }
  }
  return out;
}

function alignHeroFrame64x80(frame64x80) {
  const b = getOpaqueBounds(frame64x80, 128);
  if (!b) return createImage(64, 80);

  // Compute horizontal center from upper 55% torso/head band so wide strides do not cause head jitter
  const torsoEndY = b.y + Math.max(1, Math.floor(b.h * 0.55));
  let torsoMinX = 64;
  let torsoMaxX = -1;
  for (let y = b.y; y <= torsoEndY && y < 80; y++) {
    for (let x = b.x; x < b.x + b.w; x++) {
      if (frame64x80.data[(y * 64 + x) * 4 + 3] > 128) {
        if (x < torsoMinX) torsoMinX = x;
        if (x > torsoMaxX) torsoMaxX = x;
      }
    }
  }
  const torsoCenter = torsoMaxX >= torsoMinX ? (torsoMinX + torsoMaxX) / 2 : b.x + b.w / 2;
  const dx = Math.round(32 - torsoCenter);

  // Align lowest opaque foot pixel to y = 76 (bottomMargin = 3 in 64x80)
  const lowestY = b.y + b.h - 1;
  const dy = 76 - lowestY;

  const out = createImage(64, 80);
  const cropped = crop(frame64x80, b.x, b.y, b.w, b.h);
  blit(out, cropped, b.x + dx, b.y + dy);
  return out;
}

function processHeroSheet(sheetPath, frameCount, paletteRgb) {
  const raw = loadImage(sheetPath);
  const cellW = Math.floor(raw.width / 3);
  const cellH = Math.floor(raw.height / 2);
  const frames = [];

  for (let i = 0; i < frameCount; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    let cell = crop(raw, col * cellW, row * cellH, cellW, cellH);
    if (cell.width !== 256 || cell.height !== 320) {
      cell = resizeNearest(cell, 256, 320);
    }
    const clean = cleanChromaKey(cell, { tolerance: 65 });
    const down = downsample4xDominant(clean, 5);
    const noShadow = stripBottomShadow64x80(down);
    const locked = snapToPalette(noShadow, paletteRgb);
    const aligned = alignHeroFrame64x80(locked);
    frames.push(aligned);
  }
  return frames;
}

function buildHeroes(required) {
  const heroesDir = path.join(RAW_ANIM_DIR, 'heroes');
  const heroes = ['noah', 'isis'];
  const missing = [];

  for (const hero of heroes) {
    for (const kind of ['walk', 'idle']) {
      for (const dir of ['down', 'up', 'right']) {
        const p = path.join(heroesDir, `${hero}_${kind}_${dir}.png`);
        if (!fs.existsSync(p)) missing.push(p);
      }
    }
  }

  if (missing.length > 0) {
    if (required) {
      console.error(`Faltam ${missing.length} arquivo(s) bruto(s) de heróis:\n  - ${missing.join('\n  - ')}`);
      process.exit(1);
    }
    console.log(`[SKIP] Heróis: faltam ${missing.length} folha(s) em ${heroesDir}.`);
    return;
  }

  fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });

  for (const hero of heroes) {
    const paletteRgb = loadPaletteRgb(path.join(PALETTES_DIR, `${hero}.json`));
    const sheet = createImage(384, 640); // 6 cols x 8 rows of 64x80

    const dirRows = [
      { dir: 'down', walkRow: 0, idleRow: 4 },
      { dir: 'up', walkRow: 1, idleRow: 5 },
      { dir: 'left', walkRow: 2, idleRow: 6 },
      { dir: 'right', walkRow: 3, idleRow: 7 },
    ];

    const walkRight = processHeroSheet(path.join(heroesDir, `${hero}_walk_right.png`), 6, paletteRgb);
    const idleRight = processHeroSheet(path.join(heroesDir, `${hero}_idle_right.png`), 4, paletteRgb);

    for (const { dir, walkRow, idleRow } of dirRows) {
      let walkFrames;
      let idleFrames;

      if (dir === 'left') {
        const walkLeftOverride = path.join(heroesDir, `${hero}_walk_left.png`);
        const idleLeftOverride = path.join(heroesDir, `${hero}_idle_left.png`);
        walkFrames = fs.existsSync(walkLeftOverride)
          ? processHeroSheet(walkLeftOverride, 6, paletteRgb)
          : walkRight.map((f) => flipX(f));
        idleFrames = fs.existsSync(idleLeftOverride)
          ? processHeroSheet(idleLeftOverride, 4, paletteRgb)
          : idleRight.map((f) => flipX(f));
      } else if (dir === 'right') {
        walkFrames = walkRight;
        idleFrames = idleRight;
      } else {
        walkFrames = processHeroSheet(path.join(heroesDir, `${hero}_walk_${dir}.png`), 6, paletteRgb);
        idleFrames = processHeroSheet(path.join(heroesDir, `${hero}_idle_${dir}.png`), 4, paletteRgb);
      }

      walkFrames.forEach((f, col) => blit(sheet, f, col * 64, walkRow * 80));
      idleFrames.forEach((f, col) => blit(sheet, f, col * 64, idleRow * 80));
    }

    const outPath = path.join(OUT_ANIM_DIR, `${hero}_anim.png`);
    savePng(outPath, sheet);
    console.log(`[OK] Gerado ${outPath} (384x640)`);
  }
}

function buildWater(required) {
  const waterDir = path.join(RAW_ANIM_DIR, 'water');
  const rawFiles = ['sea_overlay_raw.png', 'river_overlay_raw.png', 'shore_foam_raw.png', 'water_glint_raw.png'];
  const missing = rawFiles.map((f) => path.join(waterDir, f)).filter((p) => !fs.existsSync(p));

  if (missing.length > 0) {
    if (required) {
      console.error(`Faltam arquivos brutos de água:\n  - ${missing.join('\n  - ')}`);
      process.exit(1);
    }
    console.log(`[SKIP] Água: faltam ${missing.length} arquivo(s) em ${waterDir}.`);
    return;
  }

  fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });

  for (const name of ['sea_overlay', 'river_overlay']) {
    const raw = loadImage(path.join(waterDir, `${name}_raw.png`));
    const cleaned = cleanChromaKey(raw, { tolerance: 60 });
    const out = cleaned.width === 1024 && cleaned.height === 128 ? cleaned : resizeNearest(cleaned, 1024, 128);
    savePng(path.join(OUT_ANIM_DIR, `${name}.png`), out);
    console.log(`[OK] Gerado ${name}.png (1024x128)`);
  }

  // shore_foam_raw.png: 256x288 (1x6 of 256x48) -> shore_foam.png: 1536x48 (6x1 of 256x48)
  {
    const raw = loadImage(path.join(waterDir, 'shore_foam_raw.png'));
    const src = raw.width === 256 && raw.height === 288 ? raw : resizeNearest(raw, 256, 288);
    const repacked = createImage(1536, 48);
    for (let row = 0; row < 6; row++) {
      const cell = cleanChromaKey(crop(src, 0, row * 48, 256, 48), { tolerance: 60 });
      blit(repacked, cell, row * 256, 0);
    }
    savePng(path.join(OUT_ANIM_DIR, 'shore_foam.png'), repacked);
    console.log('[OK] Gerado shore_foam.png (1536x48)');
  }

  // water_glint_raw.png: 128x32 (4x1 of 32x32) -> water_glint.png: 32x8 (4x1 of 8x8)
  {
    const raw = loadImage(path.join(waterDir, 'water_glint_raw.png'));
    const src = raw.width === 128 && raw.height === 32 ? raw : resizeNearest(raw, 128, 32);
    const out = createImage(32, 8);
    for (let col = 0; col < 4; col++) {
      const cell = cleanChromaKey(crop(src, col * 32, 0, 32, 32), { tolerance: 60 });
      const down = downsample4xDominant(cell, 4);
      blit(out, down, col * 8, 0);
    }
    savePng(path.join(OUT_ANIM_DIR, 'water_glint.png'), out);
    console.log('[OK] Gerado water_glint.png (32x8)');
  }
}

function buildAir(required) {
  const airDir = path.join(RAW_ANIM_DIR, 'air');
  const rawFiles = ['cloud_shadows_raw.png', 'wind_leaf_raw.png', 'sand_puff_raw.png'];
  const missing = rawFiles.map((f) => path.join(airDir, f)).filter((p) => !fs.existsSync(p));

  if (missing.length > 0) {
    if (required) {
      console.error(`Faltam arquivos brutos de ar/nuvens:\n  - ${missing.join('\n  - ')}`);
      process.exit(1);
    }
    console.log(`[SKIP] Ar/nuvens: faltam ${missing.length} arquivo(s) em ${airDir}.`);
    return;
  }

  fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });

  {
    const raw = loadImage(path.join(airDir, 'cloud_shadows_raw.png'));
    const out = raw.width === 512 && raw.height === 512 ? raw : resizeNearest(raw, 512, 512);
    savePng(path.join(OUT_ANIM_DIR, 'cloud_shadows.png'), out);
    console.log('[OK] Gerado cloud_shadows.png (512x512)');
  }

  for (const name of ['wind_leaf', 'sand_puff']) {
    const raw = loadImage(path.join(airDir, `${name}_raw.png`));
    const src = raw.width === 128 && raw.height === 32 ? raw : resizeNearest(raw, 128, 32);
    const out = createImage(32, 8);
    for (let col = 0; col < 4; col++) {
      const cell = cleanChromaKey(crop(src, col * 32, 0, 32, 32), { tolerance: 60 });
      const down = downsample4xDominant(cell, 4);
      blit(out, down, col * 8, 0);
    }
    savePng(path.join(OUT_ANIM_DIR, `${name}.png`), out);
    console.log(`[OK] Gerado ${name}.png (32x8)`);
  }
}

function fitCanopyFramesUniform(frames4, targetW, targetH) {
  const trimmedList = frames4.map((img) => {
    const b = getOpaqueBounds(img, 128);
    return b ? crop(img, b.x, b.y, b.w, b.h) : null;
  });

  const nonEmpty = trimmedList.filter(Boolean);
  if (nonEmpty.length === 0) {
    return frames4.map(() => createImage(targetW, targetH));
  }

  // Uniform scale across all 4 frames of (species, size), leaving >= 1px transparent exterior margin
  const maxW = Math.max(...nonEmpty.map((t) => t.width));
  const maxH = Math.max(...nonEmpty.map((t) => t.height));
  const availW = Math.max(1, targetW - 2);
  const availH = Math.max(1, targetH - 2);
  const uniformScale = Math.min(availW / maxW, availH / maxH);

  return trimmedList.map((trimmed) => {
    const out = createImage(targetW, targetH);
    if (!trimmed) return out;
    const nw = Math.max(1, Math.min(availW, Math.round(trimmed.width * uniformScale)));
    const nh = Math.max(1, Math.min(availH, Math.round(trimmed.height * uniformScale)));
    const scaled = resizeNearest(trimmed, nw, nh);
    const dx = Math.floor((targetW - nw) / 2);
    const dy = targetH - 1 - nh;
    blit(out, scaled, dx, dy);
    return out;
  });
}

function buildFoliage(required) {
  const foliageDir = path.join(RAW_ANIM_DIR, 'foliage');
  const speciesList = Object.keys(FOLIAGE_SPECS);
  const missing = speciesList
    .map((sp) => path.join(foliageDir, `${sp}_raw.png`))
    .filter((p) => !fs.existsSync(p));

  if (missing.length > 0) {
    if (required) {
      console.error(`Faltam arquivos brutos de vegetação:\n  - ${missing.join('\n  - ')}`);
      process.exit(1);
    }
    console.log(`[SKIP] Vegetação: faltam ${missing.length} arquivo(s) em ${foliageDir}.`);
    return;
  }

  let zoneVegetation = null;
  const zonesPalettePath = path.join(PALETTES_DIR, 'zones.json');
  if (fs.existsSync(zonesPalettePath)) {
    const parsed = JSON.parse(fs.readFileSync(zonesPalettePath, 'utf8'));
    zoneVegetation = parsed.vegetation ?? null;
  }

  fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });

  const entries = [];
  for (const species of speciesList) {
    const raw = loadImage(path.join(foliageDir, `${species}_raw.png`));
    const cellW = Math.floor(raw.width / 4);
    const cellH = Math.floor(raw.height / 2);
    const paletteRgb = zoneVegetation?.[species]?.map(hexToRgb) ?? null;

    for (const [rowIdx, size] of [
      [0, 'p'],
      [1, 'g'],
    ]) {
      const target = FOLIAGE_SPECS[species][size];
      const processedFrames = [];
      for (let col = 0; col < 4; col++) {
        let cell = crop(raw, col * cellW, rowIdx * cellH, cellW, cellH);
        if (cell.width !== 256 || cell.height !== 320) {
          cell = resizeNearest(cell, 256, 320);
        }
        const clean = cleanChromaKey(cell, { tolerance: 65 });
        const down = downsample4xDominant(clean, 5);
        const locked = snapToPalette(down, paletteRgb);
        processedFrames.push(locked);
      }
      const fittedFrames = fitCanopyFramesUniform(processedFrames, target.w, target.h);
      for (let col = 0; col < 4; col++) {
        entries.push({
          key: `${species}_${size}_${col}`,
          img: fittedFrames[col],
          w: target.w,
          h: target.h,
        });
      }
    }
  }

  // Shelf-pack into a 512x512 (or 512x1024 if needed) atlas
  const atlasW = 512;
  const pad = 2;
  let curX = 0;
  let curY = 0;
  let rowH = 0;

  for (const e of entries) {
    if (curX + e.w > atlasW) {
      curX = 0;
      curY += rowH + pad;
      rowH = 0;
    }
    e.x = curX;
    e.y = curY;
    curX += e.w + pad;
    if (e.h > rowH) rowH = e.h;
  }

  const minH = curY + rowH;
  const atlasH = minH <= 512 ? 512 : 1024;
  const atlas = createImage(atlasW, atlasH);
  const frames = {};

  for (const e of entries) {
    blit(atlas, e.img, e.x, e.y);
    frames[e.key] = {
      frame: { x: e.x, y: e.y, w: e.w, h: e.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: e.w, h: e.h },
      sourceSize: { w: e.w, h: e.h },
    };
  }

  const json = {
    frames,
    meta: {
      app: 'guardioes-de-guriri-anim-pipeline',
      version: '1.0',
      image: 'foliage.png',
      format: 'RGBA8888',
      size: { w: atlasW, h: atlasH },
      scale: '1',
    },
  };

  savePng(path.join(OUT_ANIM_DIR, 'foliage.png'), atlas);
  fs.writeFileSync(path.join(OUT_ANIM_DIR, 'foliage.json'), JSON.stringify(json, null, 2) + '\n');
  console.log(`[OK] Gerado foliage.png (${atlasW}x${atlasH}) e foliage.json (${entries.length} frames)`);
}

function parseOnlyArg(argv) {
  const idx = argv.indexOf('--only');
  if (idx === -1) return null;
  const val = argv[idx + 1];
  const valid = new Set(['heroes', 'water', 'foliage', 'air']);
  if (!val || !valid.has(val)) {
    console.error(`Valor inválido para --only: ${val ?? '(vazio)'}. Use heroes|water|foliage|air.`);
    process.exit(1);
  }
  return val;
}

const only = parseOnlyArg(process.argv.slice(2));
if (only) {
  if (only === 'heroes') buildHeroes(true);
  else if (only === 'water') buildWater(true);
  else if (only === 'foliage') buildFoliage(true);
  else if (only === 'air') buildAir(true);
} else {
  buildHeroes(false);
  buildWater(false);
  buildFoliage(false);
  buildAir(false);
}
