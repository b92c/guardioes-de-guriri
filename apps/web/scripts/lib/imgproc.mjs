import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

export function loadImage(filePath) {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') {
    const png = PNG.sync.read(buf);
    return { width: png.width, height: png.height, data: new Uint8Array(png.data) };
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    const decoded = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
    return { width: decoded.width, height: decoded.height, data: new Uint8Array(decoded.data) };
  }
  throw new Error(`Formato não suportado: ${ext}`);
}

export function savePng(filePath, img) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const png = new PNG({ width: img.width, height: img.height });
  png.data = Buffer.from(img.data);
  fs.writeFileSync(filePath, PNG.sync.write(png));
}

export function createImage(width, height, fill = [0, 0, 0, 0]) {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = fill[3];
  }
  return { width, height, data };
}

export function crop(img, sx, sy, sw, sh) {
  const x0 = Math.max(0, Math.round(sx));
  const y0 = Math.max(0, Math.round(sy));
  const w = Math.min(img.width - x0, Math.round(sw));
  const h = Math.min(img.height - y0, Math.round(sh));
  const out = createImage(w, h);
  for (let y = 0; y < h; y++) {
    const srcStart = ((y0 + y) * img.width + x0) * 4;
    const dstStart = y * w * 4;
    out.data.set(img.data.subarray(srcStart, srcStart + w * 4), dstStart);
  }
  return out;
}

export function blit(dst, src, dx, dy) {
  for (let y = 0; y < src.height; y++) {
    const ty = dy + y;
    if (ty < 0 || ty >= dst.height) continue;
    for (let x = 0; x < src.width; x++) {
      const tx = dx + x;
      if (tx < 0 || tx >= dst.width) continue;
      const si = (y * src.width + x) * 4;
      const a = src.data[si + 3];
      if (a === 0) continue;
      const di = (ty * dst.width + tx) * 4;
      if (a === 255 || dst.data[di + 3] === 0) {
        dst.data[di] = src.data[si];
        dst.data[di + 1] = src.data[si + 1];
        dst.data[di + 2] = src.data[si + 2];
        dst.data[di + 3] = a;
      } else {
        const af = a / 255;
        dst.data[di] = Math.round(src.data[si] * af + dst.data[di] * (1 - af));
        dst.data[di + 1] = Math.round(src.data[si + 1] * af + dst.data[di + 1] * (1 - af));
        dst.data[di + 2] = Math.round(src.data[si + 2] * af + dst.data[di + 2] * (1 - af));
        dst.data[di + 3] = Math.min(255, dst.data[di + 3] + a);
      }
    }
  }
}

export function resizeBilinear(img, targetW, targetH) {
  const out = createImage(targetW, targetH);
  const xRatio = (img.width - 1) / Math.max(1, targetW - 1);
  const yRatio = (img.height - 1) / Math.max(1, targetH - 1);

  for (let y = 0; y < targetH; y++) {
    const sy = y * yRatio;
    const y0 = Math.floor(sy);
    const y1 = Math.min(img.height - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < targetW; x++) {
      const sx = x * xRatio;
      const x0 = Math.floor(sx);
      const x1 = Math.min(img.width - 1, x0 + 1);
      const fx = sx - x0;

      const i00 = (y0 * img.width + x0) * 4;
      const i10 = (y0 * img.width + x1) * 4;
      const i01 = (y1 * img.width + x0) * 4;
      const i11 = (y1 * img.width + x1) * 4;

      const di = (y * targetW + x) * 4;
      for (let c = 0; c < 4; c++) {
        const top = img.data[i00 + c] * (1 - fx) + img.data[i10 + c] * fx;
        const bot = img.data[i01 + c] * (1 - fx) + img.data[i11 + c] * fx;
        out.data[di + c] = Math.round(top * (1 - fy) + bot * fy);
      }
    }
  }
  return out;
}

export function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Remove fundo por flood-fill a partir das bordas usando a cor mediana dos cantos.
 * Funciona tanto para fundo pergaminho quanto para chroma-key magenta (#FF00FF).
 */
export function removeBackgroundFloodFill(img, opts = {}) {
  const { tolerance = 38, bgColor = null, removeInterior = false } = opts;
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  const { width: w, height: h, data } = out;

  const sample = (x, y) => {
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };

  let refR, refG, refB;
  if (bgColor) {
    [refR, refG, refB] = bgColor;
  } else {
    const corners = [sample(2, 2), sample(w - 3, 2), sample(2, h - 3), sample(w - 3, h - 3)];
    refR = Math.round(corners.reduce((a, c) => a + c[0], 0) / corners.length);
    refG = Math.round(corners.reduce((a, c) => a + c[1], 0) / corners.length);
    refB = Math.round(corners.reduce((a, c) => a + c[2], 0) / corners.length);
  }

  const isBg = (idx) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return colorDist(r, g, b, refR, refG, refB) <= tolerance;
  };

  if (removeInterior) {
    for (let p = 0; p < w * h; p++) {
      if (isBg(p * 4)) data[p * 4 + 3] = 0;
    }
  } else {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const push = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const p = y * w + x;
      if (visited[p]) return;
      if (!isBg(p * 4)) return;
      visited[p] = 1;
      queue[tail++] = p;
    };

    for (let x = 0; x < w; x++) {
      push(x, 0);
      push(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      push(0, y);
      push(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      data[p * 4 + 3] = 0;
      const x = p % w;
      const y = (p - x) / w;
      push(x - 1, y);
      push(x + 1, y);
      push(x, y - 1);
      push(x, y + 1);
    }
  }

  return out;
}

export function getOpaqueBounds(img, alphaThreshold = 20) {
  let minX = img.width;
  let minY = img.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

export function fitBottomCentered(img, cellW, cellH, bottomMargin = 2) {
  const b = getOpaqueBounds(img);
  if (!b) return createImage(cellW, cellH);
  const trimmed = crop(img, b.x, b.y, b.w, b.h);
  const maxW = cellW - 4;
  const maxH = cellH - bottomMargin - 2;
  const scale = Math.min(maxW / trimmed.width, maxH / trimmed.height);
  const tw = Math.max(1, Math.round(trimmed.width * scale));
  const th = Math.max(1, Math.round(trimmed.height * scale));
  const scaled = resizeBilinear(trimmed, tw, th);
  const out = createImage(cellW, cellH);
  const dx = Math.round((cellW - tw) / 2);
  const dy = cellH - bottomMargin - th;
  blit(out, scaled, dx, dy);
  return out;
}

export function removeMagentaSpill(img) {
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  for (let p = 0; p < out.width * out.height; p++) {
    const i = p * 4;
    if (out.data[i + 3] === 0) continue;
    const r = out.data[i];
    const g = out.data[i + 1];
    const b = out.data[i + 2];
    if (r > 180 && b > 180 && g < 110) {
      out.data[i + 3] = 0;
    } else if (r > g + 55 && b > g + 55) {
      const avg = Math.round((r + b) * 0.35);
      out.data[i] = avg;
      out.data[i + 2] = avg;
    }
  }
  return out;
}

export function drawDebugGrid(img, stepPx = 100, outPath) {
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  const set = (x, y, r, g, b) => {
    if (x < 0 || y < 0 || x >= out.width || y >= out.height) return;
    const i = (y * out.width + x) * 4;
    out.data[i] = r;
    out.data[i + 1] = g;
    out.data[i + 2] = b;
    out.data[i + 3] = 255;
  };
  for (let x = 0; x < out.width; x += stepPx) {
    for (let y = 0; y < out.height; y++) {
      set(x, y, 255, 60, 60);
      if (x + 1 < out.width) set(x + 1, y, 255, 255, 255);
    }
  }
  for (let y = 0; y < out.height; y += stepPx) {
    for (let x = 0; x < out.width; x++) {
      set(x, y, 255, 60, 60);
      if (y + 1 < out.height) set(x, y + 1, 255, 255, 255);
    }
  }
  savePng(outPath, out);
}
