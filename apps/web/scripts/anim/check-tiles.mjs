import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blit, createImage, crop, loadImage, savePng } from '../lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ANIM_DIR = path.resolve(__dirname, '../../public/assets/anim');

const TILE_SPECS = [
  { file: 'sea_overlay.png', frameW: 128, frameH: 128, cols: 8 },
  { file: 'river_overlay.png', frameW: 128, frameH: 128, cols: 8 },
  { file: 'cloud_shadows.png', frameW: 512, frameH: 512, cols: 1 },
];

const MEAN_THRESHOLD = 8;

function shiftHalfToroidal(tile) {
  const { width: w, height: h, data } = tile;
  const out = createImage(w, h);
  const hx = Math.floor(w / 2);
  const hy = Math.floor(h / 2);
  for (let y = 0; y < h; y++) {
    const sy = (y + hy) % h;
    for (let x = 0; x < w; x++) {
      const sx = (x + hx) % w;
      const si = (sy * w + sx) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = data[si];
      out.data[di + 1] = data[si + 1];
      out.data[di + 2] = data[si + 2];
      out.data[di + 3] = data[si + 3];
    }
  }
  return out;
}

function measureSeamDelta(tile) {
  // After half-shift, original edges sit at x = w/2 - 1 <-> w/2 and y = h/2 - 1 <-> h/2
  const shifted = shiftHalfToroidal(tile);
  const { width: w, height: h, data } = shifted;
  const midX = Math.floor(w / 2);
  const midY = Math.floor(h / 2);

  let sumDelta = 0;
  let maxDelta = 0;
  let count = 0;

  // Vertical seam (x = midX - 1 vs x = midX)
  for (let y = 0; y < h; y++) {
    const i1 = (y * w + (midX - 1)) * 4;
    const i2 = (y * w + midX) * 4;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(data[i1 + c] - data[i2 + c]);
      sumDelta += d;
      if (d > maxDelta) maxDelta = d;
      count++;
    }
  }

  // Horizontal seam (y = midY - 1 vs y = midY)
  for (let x = 0; x < w; x++) {
    const i1 = ((midY - 1) * w + x) * 4;
    const i2 = (midY * w + x) * 4;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(data[i1 + c] - data[i2 + c]);
      sumDelta += d;
      if (d > maxDelta) maxDelta = d;
      count++;
    }
  }

  return { meanDelta: count > 0 ? sumDelta / count : 0, maxDelta };
}

function crossFadeSeamFix(tile, band = 6) {
  // Blend opposing edges smoothly in wrapped half-shifted space, then shift back
  const shifted = shiftHalfToroidal(tile);
  const { width: w, height: h, data } = shifted;
  const out = new Uint8ClampedArray(data);
  const midX = Math.floor(w / 2);
  const midY = Math.floor(h / 2);

  // Horizontal cross-fade across x = midX
  for (let y = 0; y < h; y++) {
    for (let d = 0; d < band; d++) {
      const alpha = (d + 0.5) / band; // 0..1 across half-band
      const lx = midX - band + d;
      const rx = midX + band - 1 - d;
      const li = (y * w + lx) * 4;
      const ri = (y * w + rx) * 4;
      for (let c = 0; c < 4; c++) {
        const lVal = data[li + c];
        const rVal = data[ri + c];
        const midVal = (lVal + rVal) * 0.5;
        out[li + c] = Math.round(lVal * (1 - alpha) + midVal * alpha);
        out[ri + c] = Math.round(rVal * (1 - alpha) + midVal * alpha);
      }
    }
  }

  // Vertical cross-fade across y = midY
  const pass1 = new Uint8ClampedArray(out);
  for (let x = 0; x < w; x++) {
    for (let d = 0; d < band; d++) {
      const alpha = (d + 0.5) / band;
      const ty = midY - band + d;
      const by = midY + band - 1 - d;
      const ti = (ty * w + x) * 4;
      const bi = (by * w + x) * 4;
      for (let c = 0; c < 4; c++) {
        const tVal = pass1[ti + c];
        const bVal = pass1[bi + c];
        const midVal = (tVal + bVal) * 0.5;
        out[ti + c] = Math.round(tVal * (1 - alpha) + midVal * alpha);
        out[bi + c] = Math.round(bVal * (1 - alpha) + midVal * alpha);
      }
    }
  }

  return shiftHalfToroidal({ width: w, height: h, data: new Uint8Array(out) });
}

const args = new Set(process.argv.slice(2));
const fix = args.has('--fix');
const allowMissing = args.has('--allow-missing');

let checkedCount = 0;
let missingCount = 0;
const failures = [];

for (const spec of TILE_SPECS) {
  const filePath = path.join(ANIM_DIR, spec.file);
  if (!fs.existsSync(filePath)) {
    missingCount++;
    if (allowMissing) {
      console.log(`[SKIP] ${spec.file} ainda não gerado (--allow-missing).`);
    } else {
      failures.push(`${spec.file}: arquivo ausente em ${filePath}`);
    }
    continue;
  }

  const img = loadImage(filePath);
  const expectedW = spec.frameW * spec.cols;
  if (img.width !== expectedW || img.height !== spec.frameH) {
    failures.push(`${spec.file}: esperado ${expectedW}x${spec.frameH}, obtido ${img.width}x${img.height}`);
    continue;
  }

  const outSheet = fix ? createImage(img.width, img.height) : null;
  let worstMean = 0;
  let worstMax = 0;

  for (let col = 0; col < spec.cols; col++) {
    let frame = crop(img, col * spec.frameW, 0, spec.frameW, spec.frameH);
    let { meanDelta, maxDelta } = measureSeamDelta(frame);

    if (fix && meanDelta > MEAN_THRESHOLD) {
      frame = crossFadeSeamFix(frame, 6);
      ({ meanDelta, maxDelta } = measureSeamDelta(frame));
    }

    if (outSheet) blit(outSheet, frame, col * spec.frameW, 0);
    if (meanDelta > worstMean) worstMean = meanDelta;
    if (maxDelta > worstMax) worstMax = maxDelta;
  }

  if (fix && outSheet) {
    savePng(filePath, outSheet);
  }

  checkedCount++;
  const status = worstMean <= MEAN_THRESHOLD ? 'OK' : 'FAIL';
  console.log(
    `[${status}] ${spec.file} (${spec.cols} frame(s)): meanSeamDelta=${worstMean.toFixed(2)}, maxDelta=${worstMax}`,
  );
  if (worstMean > MEAN_THRESHOLD) {
    failures.push(`${spec.file}: meanSeamDelta ${worstMean.toFixed(2)} > ${MEAN_THRESHOLD}`);
  }
}

if (failures.length > 0) {
  console.error('Tile seamlessness check FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `Tile check PASSED (${checkedCount} verificado(s), ${missingCount} ausente(s)${allowMissing ? ' [allow-missing]' : ''}).`,
);
