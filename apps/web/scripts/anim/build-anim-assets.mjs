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

function downsampleIsotropicDominant(img, scale, minOpaqueRatio = 0.32) {
  const outW = Math.max(1, Math.round(img.width * scale));
  const outH = Math.max(1, Math.round(img.height * scale));
  const out = createImage(outW, outH);
  const inv = 1 / scale;

  for (let oy = 0; oy < outH; oy++) {
    const sy0 = Math.floor(oy * inv);
    const sy1 = Math.min(img.height, Math.max(sy0 + 1, Math.ceil((oy + 1) * inv)));
    for (let ox = 0; ox < outW; ox++) {
      const sx0 = Math.floor(ox * inv);
      const sx1 = Math.min(img.width, Math.max(sx0 + 1, Math.ceil((ox + 1) * inv)));

      const opaque = [];
      let total = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          total++;
          const si = (sy * img.width + sx) * 4;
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

      if (opaque.length === 0 || opaque.length / total < minOpaqueRatio) continue;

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

function downsample4xDominant(img, minOpaquePixels = 5) {
  return downsampleIsotropicDominant(img, 0.25, minOpaquePixels / 16);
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

function stripDarkMagentaFringe(img) {
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  for (let p = 0; p < out.width * out.height; p++) {
    const i = p * 4;
    if (out.data[i + 3] === 0) continue;
    const r = out.data[i];
    const g = out.data[i + 1];
    const b = out.data[i + 2];
    // Remove dark-magenta anti-aliased outline fringe (e.g. #402A1C blended with #FF00FF)
    if (r > g + 35 && b > g + 35 && Math.abs(r - b) < 55 && r + b > 2.2 * g + 30) {
      out.data[i + 3] = 0;
    }
  }
  return out;
}

function stripDetachedBottomShadow(img) {
  // Only strip detached low-saturation components in the bottom 12% that are not connected
  // to the character body above 85% of the opaque bounding box, preserving light shoe soles.
  const b = getOpaqueBounds(img, 128);
  if (!b) return img;
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  const w = out.width;
  const h = out.height;
  const anchorMaxY = b.y + Math.floor(b.h * 0.85);
  const shadowMinY = b.y + Math.floor(b.h * 0.88);

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  for (let y = b.y; y <= anchorMaxY && y < h; y++) {
    for (let x = b.x; x < b.x + b.w; x++) {
      const p = y * w + x;
      if (out.data[p * 4 + 3] >= 128 && !visited[p]) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    }
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const np = ny * w + nx;
        if (!visited[np] && out.data[np * 4 + 3] >= 128) {
          visited[np] = 1;
          queue[tail++] = np;
        }
      }
    }
  }

  for (let y = shadowMinY; y < b.y + b.h && y < h; y++) {
    for (let x = b.x; x < b.x + b.w; x++) {
      const p = y * w + x;
      if (visited[p] || out.data[p * 4 + 3] === 0) continue;
      const i = p * 4;
      const r = out.data[i];
      const g = out.data[i + 1];
      const bl = out.data[i + 2];
      const avg = (r + g + bl) / 3;
      const sat = Math.max(r, g, bl) - Math.min(r, g, bl);
      if (avg > 140 && avg < 235 && sat < 40) {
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

function extractCleanHeroCells(sheetPath, frameCount) {
  const raw = loadImage(sheetPath);
  const cellW = Math.floor(raw.width / 3);
  const cellH = Math.floor(raw.height / 2);
  const cells = [];

  for (let i = 0; i < frameCount; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cell = crop(raw, col * cellW, row * cellH, cellW, cellH);
    const chromaCleaned = cleanChromaKey(cell, { tolerance: 65 });
    const fringeCleaned = stripDarkMagentaFringe(chromaCleaned);
    const noShadow = stripDetachedBottomShadow(fringeCleaned);
    cells.push(noShadow);
  }
  return cells;
}

function finalizeHeroSheet(cleanCells, paletteRgb) {
  let sheetMaxW = 1;
  let sheetMaxH = 1;
  for (const c of cleanCells) {
    const b = getOpaqueBounds(c, 128);
    if (!b) continue;
    if (b.w > sheetMaxW) sheetMaxW = b.w;
    if (b.h > sheetMaxH) sheetMaxH = b.h;
  }

  // Uniform per-sheet scale: normalizes character height across independently generated
  // sheets (e.g. 1248x832 vs 1152x864) while preserving 1px pose/breathing deltas inside each sheet.
  const sheetScale = Math.min(62 / sheetMaxW, 74 / sheetMaxH);

  return cleanCells.map((cleanCell) => {
    const down = downsampleIsotropicDominant(cleanCell, sheetScale, 0.32);
    const locked = snapToPalette(down, paletteRgb);
    return alignHeroFrame64x80(locked);
  });
}

function buildHeroes(required, targetHero = null) {
  const heroesDir = path.join(RAW_ANIM_DIR, 'heroes');
  const heroes = targetHero ? [targetHero] : ['noah', 'isis'];
  let builtCount = 0;

  for (const hero of heroes) {
    const missing = [];
    for (const kind of ['walk', 'idle']) {
      for (const dir of ['down', 'up', 'right']) {
        const p = path.join(heroesDir, `${hero}_${kind}_${dir}.png`);
        if (!fs.existsSync(p)) missing.push(p);
      }
    }

    if (missing.length > 0) {
      if (required && targetHero) {
        console.error(
          `Faltam ${missing.length} arquivo(s) bruto(s) para o herói "${hero}":\n  - ${missing.join('\n  - ')}`,
        );
        process.exit(1);
      }
      console.log(`[SKIP] Herói ${hero}: faltam ${missing.length} folha(s) em ${heroesDir}.`);
      continue;
    }

    fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });
    const paletteRgb = loadPaletteRgb(path.join(PALETTES_DIR, `${hero}.json`));

    const rawClean = {
      walk: {
        down: extractCleanHeroCells(path.join(heroesDir, `${hero}_walk_down.png`), 6),
        up: extractCleanHeroCells(path.join(heroesDir, `${hero}_walk_up.png`), 6),
        right: extractCleanHeroCells(path.join(heroesDir, `${hero}_walk_right.png`), 6),
      },
      idle: {
        down: extractCleanHeroCells(path.join(heroesDir, `${hero}_idle_down.png`), 4),
        up: extractCleanHeroCells(path.join(heroesDir, `${hero}_idle_up.png`), 4),
        right: extractCleanHeroCells(path.join(heroesDir, `${hero}_idle_right.png`), 4),
      },
    };

    const walkLeftOverride = path.join(heroesDir, `${hero}_walk_left.png`);
    const idleLeftOverride = path.join(heroesDir, `${hero}_idle_left.png`);
    if (fs.existsSync(walkLeftOverride)) {
      rawClean.walk.left = extractCleanHeroCells(walkLeftOverride, 6);
    }
    if (fs.existsSync(idleLeftOverride)) {
      rawClean.idle.left = extractCleanHeroCells(idleLeftOverride, 4);
    }

    const walkFramesByDir = {
      down: finalizeHeroSheet(rawClean.walk.down, paletteRgb),
      up: finalizeHeroSheet(rawClean.walk.up, paletteRgb),
      right: finalizeHeroSheet(rawClean.walk.right, paletteRgb),
    };
    walkFramesByDir.left = rawClean.walk.left
      ? finalizeHeroSheet(rawClean.walk.left, paletteRgb)
      : walkFramesByDir.right.map((f) => flipX(f));

    const idleFramesByDir = {
      down: finalizeHeroSheet(rawClean.idle.down, paletteRgb),
      up: finalizeHeroSheet(rawClean.idle.up, paletteRgb),
      right: finalizeHeroSheet(rawClean.idle.right, paletteRgb),
    };
    idleFramesByDir.left = rawClean.idle.left
      ? finalizeHeroSheet(rawClean.idle.left, paletteRgb)
      : idleFramesByDir.right.map((f) => flipX(f));

    const sheet = createImage(384, 640); // 6 cols x 8 rows of 64x80
    const dirRows = [
      { dir: 'down', walkRow: 0, idleRow: 4 },
      { dir: 'up', walkRow: 1, idleRow: 5 },
      { dir: 'left', walkRow: 2, idleRow: 6 },
      { dir: 'right', walkRow: 3, idleRow: 7 },
    ];

    for (const { dir, walkRow, idleRow } of dirRows) {
      walkFramesByDir[dir].forEach((f, col) => blit(sheet, f, col * 64, walkRow * 80));
      idleFramesByDir[dir].forEach((f, col) => blit(sheet, f, col * 64, idleRow * 80));
    }

    const outPath = path.join(OUT_ANIM_DIR, `${hero}_anim.png`);
    savePng(outPath, sheet);
    builtCount++;
    console.log(`[OK] Gerado ${outPath} (384x640, per-sheet uniform scale)`);
  }

  if (required && builtCount === 0) {
    console.error(`Nenhum herói completo encontrado em ${heroesDir}.`);
    process.exit(1);
  }
}

function unmixMagentaCool(img, bgTolerance = 70) {
  const out = removeBackgroundFloodFill(img, {
    bgColor: [255, 0, 255],
    tolerance: bgTolerance,
    removeInterior: true,
  });
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  for (let p = 0; p < out.width * out.height; p++) {
    const i = p * 4;
    if (out.data[i + 3] === 0) continue;
    let r = out.data[i];
    let g = out.data[i + 1];
    let b = out.data[i + 2];

    if (g < 55 && r > 125 && b > 125) {
      out.data[i + 3] = 0;
      continue;
    }

    if (r > g + 6 && b > g + 6) {
      const oneMinusA = clamp((r - g) / 255, 0, 0.92);
      const a = 1 - oneMinusA;
      if (a < 0.24 || g < 60) {
        out.data[i + 3] = 0;
        continue;
      }
      r = clamp(Math.round((r - 255 * oneMinusA) / a), 0, 255);
      g = clamp(Math.round(g / a), 0, 255);
      b = clamp(Math.round((b - 255 * oneMinusA) / a), 0, 255);
      if (r > g + 4) r = g;
      if (b > g + 22) b = clamp(g + 16, 0, 255);
      out.data[i] = r;
      out.data[i + 1] = g;
      out.data[i + 2] = b;
      out.data[i + 3] = Math.round(a * 255);
    }
  }
  return out;
}

function unmixMagentaWarm(img, bgTolerance = 75) {
  const out = removeBackgroundFloodFill(img, {
    bgColor: [255, 0, 255],
    tolerance: bgTolerance,
    removeInterior: true,
  });
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  for (let p = 0; p < out.width * out.height; p++) {
    const i = p * 4;
    if (out.data[i + 3] === 0) continue;
    let r = out.data[i];
    let g = out.data[i + 1];
    let b = out.data[i + 2];

    if (g < 55 && b > g + 25 && r > 115) {
      out.data[i + 3] = 0;
      continue;
    }

    if (b > g * 0.82) {
      const oneMinusA = clamp((b - 0.78 * g) / 255, 0, 0.92);
      const a = 1 - oneMinusA;
      if (a < 0.28 || (g < 75 && b > g + 30)) {
        out.data[i + 3] = 0;
        continue;
      }
      r = clamp(Math.round((r - 255 * oneMinusA) / a), 0, 255);
      g = clamp(Math.round(g / a), 0, 255);
      b = clamp(Math.round((b - 255 * oneMinusA) / a), 0, 255);
      if (b > g) b = Math.round(g * 0.88);
      if (r < g) r = clamp(Math.round(g * 1.15), 0, 255);
      out.data[i] = r;
      out.data[i + 1] = g;
      out.data[i + 2] = b;
      out.data[i + 3] = Math.round(a * 255);
    }
  }
  return out;
}

function downsampleAreaAlpha(img, targetW, targetH, opts = {}) {
  const { alphaGain = 1.0, alphaCutoff = 28, alphaGamma = 1.0 } = opts;
  if (img.width === targetW && img.height === targetH) return img;
  const out = createImage(targetW, targetH);
  const scaleX = img.width / targetW;
  const scaleY = img.height / targetH;

  for (let oy = 0; oy < targetH; oy++) {
    const sy0 = oy * scaleY;
    const sy1 = (oy + 1) * scaleY;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(img.height - 1, Math.floor(sy1 - 1e-6));

    for (let ox = 0; ox < targetW; ox++) {
      const sx0 = ox * scaleX;
      const sx1 = (ox + 1) * scaleX;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(img.width - 1, Math.floor(sx1 - 1e-6));

      let areaSum = 0;
      let alphaSum = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy1, sy + 1) - Math.max(sy0, sy);
        if (wy <= 0) continue;
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx1, sx + 1) - Math.max(sx0, sx);
          if (wx <= 0) continue;
          const w = wx * wy;
          const si = (sy * img.width + sx) * 4;
          const a = img.data[si + 3];
          areaSum += w;
          if (a > 0) {
            const wa = w * a;
            alphaSum += wa;
            rSum += wa * img.data[si];
            gSum += wa * img.data[si + 1];
            bSum += wa * img.data[si + 2];
          }
        }
      }

      if (alphaSum <= 0 || areaSum <= 0) continue;
      const rawAvgA = alphaSum / areaSum;
      const curvedA = alphaGamma === 1.0 ? rawAvgA : Math.pow(rawAvgA / 255, alphaGamma) * 255;
      const avgA = Math.min(255, Math.round(curvedA * alphaGain));
      if (avgA < alphaCutoff) continue;

      const di = (oy * targetW + ox) * 4;
      out.data[di] = Math.min(255, Math.round(rSum / alphaSum));
      out.data[di + 1] = Math.min(255, Math.round(gSum / alphaSum));
      out.data[di + 2] = Math.min(255, Math.round(bSum / alphaSum));
      out.data[di + 3] = avgA;
    }
  }
  return out;
}

function crossFadeSeamPremul(tile, band = 5) {
  const { width: w, height: h, data } = tile;
  const hx = Math.floor(w / 2);
  const hy = Math.floor(h / 2);

  // Shift half toroidally so seams sit at x = hx and y = hy
  const shift = (src) => {
    const dst = createImage(w, h);
    for (let y = 0; y < h; y++) {
      const sy = (y + hy) % h;
      for (let x = 0; x < w; x++) {
        const sx = (x + hx) % w;
        const si = (sy * w + sx) * 4;
        const di = (y * w + x) * 4;
        dst.data[di] = src.data[si];
        dst.data[di + 1] = src.data[si + 1];
        dst.data[di + 2] = src.data[si + 2];
        dst.data[di + 3] = src.data[si + 3];
      }
    }
    return dst;
  };

  const blendPair = (arr, i1, i2, t) => {
    const a1 = arr[i1 + 3];
    const a2 = arr[i2 + 3];
    const midA = (a1 + a2) * 0.5;
    const blendAxis = (srcA, srcIdx) => {
      const outA = srcA * (1 - t) + midA * t;
      if (outA < 1) return [0, 0, 0, 0];
      const w1 = a1 * (1 - t + t * 0.5);
      const w2 = a2 * (t * 0.5);
      // Use premultiplied weighting from both sides when srcIdx is i1, symmetric for i2
      const selfW = srcIdx === i1 ? a1 * (1 - t * 0.5) : a2 * (1 - t * 0.5);
      const otherIdx = srcIdx === i1 ? i2 : i1;
      const otherA = srcIdx === i1 ? a2 : a1;
      const otherW = otherA * (t * 0.5);
      const wSum = selfW + otherW;
      if (wSum <= 0) return [0, 0, 0, 0];
      return [
        Math.round((arr[srcIdx] * selfW + arr[otherIdx] * otherW) / wSum),
        Math.round((arr[srcIdx + 1] * selfW + arr[otherIdx + 1] * otherW) / wSum),
        Math.round((arr[srcIdx + 2] * selfW + arr[otherIdx + 2] * otherW) / wSum),
        Math.round(outA),
      ];
    };
    return [blendAxis(a1, i1), blendAxis(a2, i2)];
  };

  const shifted = shift(tile);
  const p1 = new Uint8Array(shifted.data);
  for (let y = 0; y < h; y++) {
    for (let d = 0; d < band; d++) {
      const t = (d + 0.5) / band;
      const lx = hx - band + d;
      const rx = hx + band - 1 - d;
      const li = (y * w + lx) * 4;
      const ri = (y * w + rx) * 4;
      const [nl, nr] = blendPair(shifted.data, li, ri, t);
      p1.set(nl, li);
      p1.set(nr, ri);
    }
  }

  const p2 = new Uint8Array(p1);
  for (let x = 0; x < w; x++) {
    for (let d = 0; d < band; d++) {
      const t = (d + 0.5) / band;
      const ty = hy - band + d;
      const by = hy + band - 1 - d;
      const ti = (ty * w + x) * 4;
      const bi = (by * w + x) * 4;
      const [nt, nb] = blendPair(p1, ti, bi, t);
      p2.set(nt, ti);
      p2.set(nb, bi);
    }
  }

  return shift({ width: w, height: h, data: p2 });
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

  // 1. sea_overlay_raw.png: 1344x756 (4x2 grid of 336x378 cells) -> sea_overlay.png: 1024x128 (8x1 of 128x128)
  {
    const raw = loadImage(path.join(waterDir, 'sea_overlay_raw.png'));
    const cols = 4;
    const rows = 2;
    const cellW = Math.floor(raw.width / cols);
    const cellH = Math.floor(raw.height / rows);
    const out = createImage(1024, 128);
    let idx = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cell = crop(raw, col * cellW, row * cellH, cellW, cellH);
        const cleaned = unmixMagentaCool(cell, 70);
        const down = downsampleAreaAlpha(cleaned, 128, 128, { alphaGain: 1.45, alphaCutoff: 28 });
        const seamless = crossFadeSeamPremul(down, 5);
        blit(out, seamless, idx * 128, 0);
        idx++;
      }
    }
    savePng(path.join(OUT_ANIM_DIR, 'sea_overlay.png'), out);
    console.log('[OK] Gerado sea_overlay.png (1024x128, 8x1 de 128x128)');
  }

  // 2. river_overlay_raw.png: 1344x756 (4x2 grid of 336x378 cells) -> river_overlay.png: 1024x128 (8x1 of 128x128)
  {
    const raw = loadImage(path.join(waterDir, 'river_overlay_raw.png'));
    const cols = 4;
    const rows = 2;
    const cellW = Math.floor(raw.width / cols);
    const cellH = Math.floor(raw.height / rows);
    const out = createImage(1024, 128);
    let idx = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cell = crop(raw, col * cellW, row * cellH, cellW, cellH);
        const cleaned = unmixMagentaWarm(cell, 75);
        const down = downsampleAreaAlpha(cleaned, 128, 128, { alphaGain: 1.55, alphaCutoff: 26 });
        const seamless = crossFadeSeamPremul(down, 5);
        blit(out, seamless, idx * 128, 0);
        idx++;
      }
    }
    savePng(path.join(OUT_ANIM_DIR, 'river_overlay.png'), out);
    console.log('[OK] Gerado river_overlay.png (1024x128, 8x1 de 128x128)');
  }

  // 3. shore_foam_raw.png: 1024x1024 (1x6 vertical strips) -> shore_foam.png: 1536x48 (6x1 of 256x48)
  {
    const raw = loadImage(path.join(waterDir, 'shore_foam_raw.png'));
    const repacked = createImage(1536, 48);
    for (let row = 0; row < 6; row++) {
      const y0 = Math.round((row * raw.height) / 6);
      const y1 = Math.round(((row + 1) * raw.height) / 6);
      const cell = crop(raw, 0, y0, raw.width, y1 - y0);
      const cleaned = unmixMagentaCool(cell, 70);
      const down = downsampleAreaAlpha(cleaned, 256, 48, { alphaGain: 1.25, alphaCutoff: 28 });
      blit(repacked, down, row * 256, 0);
    }
    savePng(path.join(OUT_ANIM_DIR, 'shore_foam.png'), repacked);
    console.log('[OK] Gerado shore_foam.png (1536x48, 6x1 de 256x48)');
  }

  // 4. water_glint_raw.png: 1344x756 (4x1 quadrants of 336x756) -> water_glint.png: 32x8 (4x1 of 8x8)
  {
    const raw = loadImage(path.join(waterDir, 'water_glint_raw.png'));
    const cellW = Math.floor(raw.width / 4);
    const cellH = raw.height;
    const cleanedCells = [];
    const boundsList = [];
    let maxSpan = 1;

    for (let col = 0; col < 4; col++) {
      const cell = crop(raw, col * cellW, 0, cellW, cellH);
      const cleaned = unmixMagentaCool(cell, 70);
      cleanedCells.push(cleaned);
      const b = getOpaqueBounds(cleaned, 32);
      boundsList.push(b);
      if (b) {
        maxSpan = Math.max(maxSpan, b.w, b.h);
      }
    }

    // Uniform square crop side across all 4 frames so largest sparkle fits within 8x8 with 1px transparent edges
    const squareSide = Math.max(8, Math.ceil((maxSpan * 8) / 6.0));
    const out = createImage(32, 8);

    for (let col = 0; col < 4; col++) {
      const cleaned = cleanedCells[col];
      const b = boundsList[col];
      if (!b) continue;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const sx = Math.max(0, Math.min(cleaned.width - squareSide, Math.round(cx - squareSide / 2)));
      const sy = Math.max(0, Math.min(cleaned.height - squareSide, Math.round(cy - squareSide / 2)));
      const sq = crop(cleaned, sx, sy, squareSide, squareSide);
      const down = downsampleAreaAlpha(sq, 8, 8, { alphaGain: 1.45, alphaCutoff: 24 });
      blit(out, down, col * 8, 0);
    }
    savePng(path.join(OUT_ANIM_DIR, 'water_glint.png'), out);
    console.log('[OK] Gerado water_glint.png (32x8, 4x1 de 8x8)');
  }
}

function buildAir(required, options = {}) {
  const { allowPartial = false } = options;
  const airDir = path.join(RAW_ANIM_DIR, 'air');
  const rawFiles = ['cloud_shadows_raw.png', 'wind_leaf_raw.png', 'sand_puff_raw.png'];
  const missing = rawFiles.map((f) => path.join(airDir, f)).filter((p) => !fs.existsSync(p));

  if (missing.length > 0) {
    if (required && !allowPartial) {
      console.error(`Faltam arquivos brutos de ar/nuvens:\n  - ${missing.join('\n  - ')}`);
      process.exit(1);
    }
    const availableCount = rawFiles.length - missing.length;
    if (availableCount === 0) {
      if (required) {
        console.error(`Nenhum arquivo bruto de ar/nuvens encontrado em ${airDir}.`);
        process.exit(1);
      }
      console.log(`[SKIP] Ar/nuvens: faltam ${missing.length} arquivo(s) em ${airDir}.`);
      return;
    }
    console.log(
      `[PARTIAL] Ar/nuvens: processando ${availableCount}/${rawFiles.length} arquivo(s) (faltam: ${missing.map((m) => path.basename(m)).join(', ')}).`,
    );
  }

  fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });

  const cloudRawPath = path.join(airDir, 'cloud_shadows_raw.png');
  if (fs.existsSync(cloudRawPath)) {
    const raw = loadImage(cloudRawPath);
    const out = raw.width === 512 && raw.height === 512 ? { ...raw, data: new Uint8Array(raw.data) } : resizeNearest(raw, 512, 512);
    // Snap near-white background compression noise to pure #FFFFFF for clean MULTIPLY blend
    for (let i = 0; i < out.width * out.height; i++) {
      const idx = i * 4;
      if (out.data[idx] >= 250 && out.data[idx + 1] >= 250 && out.data[idx + 2] >= 250) {
        out.data[idx] = 255;
        out.data[idx + 1] = 255;
        out.data[idx + 2] = 255;
      }
      out.data[idx + 3] = 255;
    }
    savePng(path.join(OUT_ANIM_DIR, 'cloud_shadows.png'), out);
    console.log('[OK] Gerado cloud_shadows.png (512x512)');
  }

  for (const name of ['wind_leaf', 'sand_puff']) {
    const rawPath = path.join(airDir, `${name}_raw.png`);
    if (!fs.existsSync(rawPath)) continue;

    const raw = loadImage(rawPath);
    const out = createImage(32, 8);

    if (raw.width === 128 && raw.height === 32) {
      for (let col = 0; col < 4; col++) {
        const cell = stripDarkMagentaFringe(
          cleanChromaKey(crop(raw, col * 32, 0, 32, 32), { tolerance: 65 }),
        );
        const down = downsample4xDominant(cell, 4);
        blit(out, down, col * 8, 0);
      }
    } else {
      const isSand = name === 'sand_puff';
      const cellW = Math.floor(raw.width / 4);
      const cellH = raw.height;
      const cleanedCells = [];
      const boundsList = [];
      let maxSpan = 1;

      for (let col = 0; col < 4; col++) {
        const cell = crop(raw, col * cellW, 0, cellW, cellH);
        const cleaned = isSand
          ? stripDarkMagentaFringe(unmixMagentaWarm(cell, 75))
          : stripDarkMagentaFringe(cleanChromaKey(cell, { tolerance: 75 }));
        cleanedCells.push(cleaned);
        const b = getOpaqueBounds(cleaned, 32);
        boundsList.push(b);
        if (b) {
          maxSpan = Math.max(maxSpan, b.w, b.h);
        }
      }

      // Uniform square crop across all 4 frames so every particle fits inside 8x8 with >= 1px transparent margin
      const squareSide = Math.max(8, Math.ceil((maxSpan * 8) / 6.0));
      const downOpts = isSand
        ? { alphaGain: 1.45, alphaGamma: 0.5, alphaCutoff: 58 }
        : { alphaGain: 1.5, alphaCutoff: 40 };
      for (let col = 0; col < 4; col++) {
        const cleaned = cleanedCells[col];
        const b = boundsList[col];
        if (!b) continue;
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const sx = Math.max(0, Math.min(cleaned.width - squareSide, Math.round(cx - squareSide / 2)));
        const sy = Math.max(0, Math.min(cleaned.height - squareSide, Math.round(cy - squareSide / 2)));
        const sq = crop(cleaned, sx, sy, squareSide, squareSide);
        const down = downsampleAreaAlpha(sq, 8, 8, downOpts);
        blit(out, down, col * 8, 0);
      }
    }

    savePng(path.join(OUT_ANIM_DIR, `${name}.png`), out);
    console.log(`[OK] Gerado ${name}.png (32x8, 4x1 de 8x8)`);
  }
}

function buildFoliageFramesUniform(cleanCells4, targetW, targetH, paletteRgb) {
  const trimmedList = cleanCells4.map((img) => {
    const b = getOpaqueBounds(img, 128);
    return b ? crop(img, b.x, b.y, b.w, b.h) : null;
  });

  const nonEmpty = trimmedList.filter(Boolean);
  if (nonEmpty.length === 0) {
    return cleanCells4.map(() => createImage(targetW, targetH));
  }

  // Single uniform isotropic scale across all 4 frames of (species, size),
  // fitting inside (targetW - 2) x (targetH - 2) so >= 1px transparent margin remains.
  const availW = Math.max(1, targetW - 2);
  const availH = Math.max(1, targetH - 2);
  const maxW = Math.max(...nonEmpty.map((t) => t.width));
  const maxH = Math.max(...nonEmpty.map((t) => t.height));
  let uniformScale = Math.min(availW / maxW, availH / maxH);
  while (
    uniformScale > 0.01 &&
    (Math.round(maxW * uniformScale) > availW || Math.round(maxH * uniformScale) > availH)
  ) {
    uniformScale *= 0.995;
  }

  return trimmedList.map((trimmed) => {
    const out = createImage(targetW, targetH);
    if (!trimmed) return out;
    const down = downsampleIsotropicDominant(trimmed, uniformScale, 0.32);
    const locked = snapToPalette(down, paletteRgb);
    const lb = getOpaqueBounds(locked, 128);
    if (!lb) return out;
    const tight = crop(locked, lb.x, lb.y, lb.w, lb.h);
    const dx = Math.floor((targetW - tight.width) / 2);
    const dy = targetH - 1 - tight.height;
    blit(out, tight, dx, dy);
    return out;
  });
}

function buildFoliage(required, options = {}) {
  const { allowPartial = false } = options;
  const foliageDir = path.join(RAW_ANIM_DIR, 'foliage');
  const speciesList = Object.keys(FOLIAGE_SPECS);
  const availableSpecies = speciesList.filter((sp) =>
    fs.existsSync(path.join(foliageDir, `${sp}_raw.png`)),
  );
  const missing = speciesList
    .filter((sp) => !availableSpecies.includes(sp))
    .map((sp) => path.join(foliageDir, `${sp}_raw.png`));

  if (missing.length > 0) {
    if (required && !allowPartial) {
      console.error(`Faltam arquivos brutos de vegetação:\n  - ${missing.join('\n  - ')}`);
      process.exit(1);
    }
    if (availableSpecies.length === 0) {
      if (required) {
        console.error(`Nenhum arquivo bruto de vegetação encontrado em ${foliageDir}.`);
        process.exit(1);
      }
      console.log(`[SKIP] Vegetação: nenhum arquivo bruto encontrado em ${foliageDir}.`);
      return;
    }
    console.log(
      `[PARTIAL] Vegetação: processando ${availableSpecies.join(', ')} (faltam ${missing.length} espécie(s)).`,
    );
  }

  let zoneVegetation = null;
  const zonesPalettePath = path.join(PALETTES_DIR, 'zones.json');
  if (fs.existsSync(zonesPalettePath)) {
    const parsed = JSON.parse(fs.readFileSync(zonesPalettePath, 'utf8'));
    zoneVegetation = parsed.vegetation ?? null;
  }

  fs.mkdirSync(OUT_ANIM_DIR, { recursive: true });

  const entries = [];
  for (const species of availableSpecies) {
    const raw = loadImage(path.join(foliageDir, `${species}_raw.png`));
    const cellW = Math.floor(raw.width / 4);
    const cellH = Math.floor(raw.height / 2);
    const paletteRgb = zoneVegetation?.[species]?.map(hexToRgb) ?? null;

    for (const [rowIdx, size] of [
      [0, 'p'],
      [1, 'g'],
    ]) {
      const target = FOLIAGE_SPECS[species][size];
      const cleanCells = [];
      for (let col = 0; col < 4; col++) {
        const cell = crop(raw, col * cellW, rowIdx * cellH, cellW, cellH);
        const chromaCleaned = cleanChromaKey(cell, { tolerance: 65 });
        const fringeCleaned = stripDarkMagentaFringe(chromaCleaned);
        cleanCells.push(fringeCleaned);
      }
      const fittedFrames = buildFoliageFramesUniform(cleanCells, target.w, target.h, paletteRgb);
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

function parseHeroArg(argv) {
  const idx = argv.indexOf('--hero');
  if (idx === -1) return null;
  const val = argv[idx + 1];
  const valid = new Set(['noah', 'isis']);
  if (!val || !valid.has(val)) {
    console.error(`Valor inválido para --hero: ${val ?? '(vazio)'}. Use noah|isis.`);
    process.exit(1);
  }
  return val;
}

const argv = process.argv.slice(2);
const only = parseOnlyArg(argv);
const targetHero = parseHeroArg(argv);
const allowPartial = argv.includes('--partial') || argv.includes('--partial-foliage');

if (only) {
  if (only === 'heroes') buildHeroes(true, targetHero);
  else if (only === 'water') buildWater(true);
  else if (only === 'foliage') buildFoliage(true, { allowPartial });
  else if (only === 'air') buildAir(true, { allowPartial });
} else if (targetHero) {
  buildHeroes(true, targetHero);
} else {
  buildHeroes(false, null);
  buildWater(false);
  buildFoliage(false, { allowPartial });
  buildAir(false, { allowPartial });
}
