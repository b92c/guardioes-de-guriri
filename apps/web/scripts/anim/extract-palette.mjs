import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crop, loadImage } from '../lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '../../public/assets');
const PALETTES_DIR = path.resolve(__dirname, '../../assets-raw/anim/palettes');

function toHex(r, g, b) {
  const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

function medianCut(img, maxColors = 32, alphaThreshold = 200) {
  const counts = new Map();
  const { width, height, data } = img;
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    if (data[idx + 3] < alphaThreshold) continue;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const key = (r << 16) | (g << 8) | b;
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { r, g, b, count: 1 });
  }

  const unique = [...counts.values()];
  if (unique.length === 0) return [];
  if (unique.length <= maxColors) {
    return unique
      .sort((a, b) => b.count - a.count)
      .map((c) => toHex(c.r, c.g, c.b));
  }

  const stats = (bucket) => {
    let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
    let total = 0;
    for (const c of bucket) {
      if (c.r < minR) minR = c.r;
      if (c.r > maxR) maxR = c.r;
      if (c.g < minG) minG = c.g;
      if (c.g > maxG) maxG = c.g;
      if (c.b < minB) minB = c.b;
      if (c.b > maxB) maxB = c.b;
      total += c.count;
    }
    const rRange = maxR - minR;
    const gRange = maxG - minG;
    const bRange = maxB - minB;
    const maxRange = Math.max(rRange, gRange, bRange);
    const channel = rRange === maxRange ? 'r' : gRange === maxRange ? 'g' : 'b';
    return { maxRange, channel, total };
  };

  let buckets = [unique];
  while (buckets.length < maxColors) {
    let bestIdx = -1;
    let bestScore = -1;
    let bestChannel = 'r';
    for (let i = 0; i < buckets.length; i++) {
      const b = buckets[i];
      if (b.length < 2) continue;
      const st = stats(b);
      if (st.maxRange === 0) continue;
      const score = st.maxRange * Math.log2(st.total + 2);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
        bestChannel = st.channel;
      }
    }
    if (bestIdx === -1) break;

    const target = buckets[bestIdx].slice().sort((a, b) => a[bestChannel] - b[bestChannel]);
    const totalWeight = target.reduce((s, c) => s + c.count, 0);
    let acc = 0;
    let split = 1;
    for (let i = 0; i < target.length - 1; i++) {
      acc += target[i].count;
      if (acc >= totalWeight / 2) {
        split = i + 1;
        break;
      }
    }
    buckets.splice(bestIdx, 1, target.slice(0, split), target.slice(split));
  }

  const colors = [];
  const seen = new Set();
  const sortedBuckets = buckets
    .map((b) => {
      let sr = 0, sg = 0, sb = 0, total = 0;
      for (const c of b) {
        sr += c.r * c.count;
        sg += c.g * c.count;
        sb += c.b * c.count;
        total += c.count;
      }
      return {
        hex: toHex(sr / total, sg / total, sb / total),
        total,
      };
    })
    .sort((a, b) => b.total - a.total);

  for (const item of sortedBuckets) {
    if (!seen.has(item.hex)) {
      seen.add(item.hex);
      colors.push(item.hex);
    }
  }
  return colors.slice(0, maxColors);
}

function sampleRegions(zonesMap, boxes, maxColors = 10, filterFn = null) {
  const pixels = [];
  for (const box of boxes) {
    const img = zonesMap[box.zone];
    if (!img) continue;
    const sub = crop(img, box.x, box.y, box.w, box.h);
    for (let i = 0; i < sub.width * sub.height; i++) {
      const idx = i * 4;
      const r = sub.data[idx];
      const g = sub.data[idx + 1];
      const b = sub.data[idx + 2];
      if (filterFn && !filterFn(r, g, b)) continue;
      pixels.push(r, g, b, 255);
    }
  }
  if (pixels.length === 0) return [];
  const packed = {
    width: pixels.length / 4,
    height: 1,
    data: new Uint8Array(pixels),
  };
  return medianCut(packed, maxColors, 200);
}

function rgbToHsv(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

fs.mkdirSync(PALETTES_DIR, { recursive: true });

// 1. Hero palettes (<= 32 colors each)
for (const hero of ['noah', 'isis']) {
  const img = loadImage(path.join(ASSETS_DIR, `${hero}_hd.png`));
  const colors = medianCut(img, 32, 200);
  const out = { hero, maxColors: 32, count: colors.length, colors };
  fs.writeFileSync(path.join(PALETTES_DIR, `${hero}.json`), JSON.stringify(out, null, 2) + '\n');
  console.log(`Paleta ${hero}: ${colors.length} cores`);
}

// 2. Zone palettes (sea, river, foam, sand, and 5 vegetation species)
const zonesMap = {
  norte: loadImage(path.join(ASSETS_DIR, 'zones/zone_norte.jpg')),
  centro: loadImage(path.join(ASSETS_DIR, 'zones/zone_centro.jpg')),
  sul: loadImage(path.join(ASSETS_DIR, 'zones/zone_sul.jpg')),
  barra_nova: loadImage(path.join(ASSETS_DIR, 'zones/zone_barra_nova.jpg')),
};

const zonesPalette = {
  sea: sampleRegions(
    zonesMap,
    [
      { zone: 'norte', x: 1180, y: 150, w: 150, h: 450 },
      { zone: 'centro', x: 1210, y: 100, w: 120, h: 500 },
      { zone: 'sul', x: 1160, y: 120, w: 160, h: 500 },
      { zone: 'barra_nova', x: 1190, y: 200, w: 140, h: 450 },
    ],
    10,
    (r, g, b) => {
      const { h, s } = rgbToHsv(r, g, b);
      return h >= 145 && h <= 215 && s >= 0.15;
    },
  ),
  river: sampleRegions(
    zonesMap,
    [
      { zone: 'norte', x: 240, y: 180, w: 140, h: 160 },
      { zone: 'centro', x: 280, y: 120, w: 110, h: 220 },
      { zone: 'centro', x: 285, y: 470, w: 110, h: 220 },
      { zone: 'sul', x: 170, y: 160, w: 130, h: 420 },
      { zone: 'barra_nova', x: 220, y: 180, w: 160, h: 180 },
    ],
    10,
    (r, g, b) => {
      const { h, s, v } = rgbToHsv(r, g, b);
      return h >= 18 && h <= 55 && s >= 0.25 && v >= 0.18 && v <= 0.72;
    },
  ),
  foam: sampleRegions(
    zonesMap,
    [
      { zone: 'centro', x: 1110, y: 80, w: 110, h: 600 },
      { zone: 'sul', x: 1070, y: 100, w: 110, h: 550 },
    ],
    8,
    (r, g, b) => {
      const { s, v } = rgbToHsv(r, g, b);
      return s <= 0.28 && v >= 0.76;
    },
  ),
  sand: sampleRegions(
    zonesMap,
    [
      { zone: 'norte', x: 1020, y: 380, w: 70, h: 220 },
      { zone: 'centro', x: 1080, y: 180, w: 60, h: 300 },
      { zone: 'sul', x: 980, y: 450, w: 70, h: 200 },
      { zone: 'barra_nova', x: 640, y: 630, w: 180, h: 60 },
    ],
    8,
    (r, g, b) => {
      const { h, s, v } = rgbToHsv(r, g, b);
      return h >= 24 && h <= 52 && s >= 0.15 && s <= 0.55 && v >= 0.60;
    },
  ),
  vegetation: {
    coqueiro: sampleRegions(
      zonesMap,
      [
        { zone: 'norte', x: 710, y: 150, w: 100, h: 80 },
        { zone: 'centro', x: 460, y: 120, w: 80, h: 80 },
        { zone: 'sul', x: 615, y: 40, w: 90, h: 80 },
      ],
      12,
      (r, g, b) => {
        const { h, s } = rgbToHsv(r, g, b);
        return h >= 65 && h <= 155 && s >= 0.22;
      },
    ),
    coqueirinho: sampleRegions(
      zonesMap,
      [
        { zone: 'centro', x: 1005, y: 180, w: 85, h: 120 },
        { zone: 'centro', x: 1005, y: 495, w: 90, h: 140 },
        { zone: 'norte', x: 955, y: 440, w: 90, h: 140 },
      ],
      12,
      (r, g, b) => {
        const { h, s } = rgbToHsv(r, g, b);
        return h >= 65 && h <= 150 && s >= 0.22;
      },
    ),
    mangue: sampleRegions(
      zonesMap,
      [
        { zone: 'centro', x: 170, y: 110, w: 100, h: 140 },
        { zone: 'centro', x: 380, y: 500, w: 110, h: 160 },
        { zone: 'sul', x: 90, y: 120, w: 120, h: 180 },
      ],
      12,
      (r, g, b) => {
        const { h, s } = rgbToHsv(r, g, b);
        return h >= 70 && h <= 155 && s >= 0.20;
      },
    ),
    copa_redonda: sampleRegions(
      zonesMap,
      [
        { zone: 'centro', x: 15, y: 15, w: 120, h: 110 },
        { zone: 'centro', x: 175, y: 310, w: 90, h: 80 },
        { zone: 'barra_nova', x: 640, y: 195, w: 90, h: 85 },
      ],
      12,
      (r, g, b) => {
        const { h, s } = rgbToHsv(r, g, b);
        return h >= 68 && h <= 155 && s >= 0.22;
      },
    ),
    casuarina: sampleRegions(
      zonesMap,
      [
        { zone: 'sul', x: 715, y: 340, w: 195, h: 250 },
      ],
      12,
      (r, g, b) => {
        const { h, s } = rgbToHsv(r, g, b);
        return h >= 90 && h <= 170 && s >= 0.18;
      },
    ),
  },
};

fs.writeFileSync(path.join(PALETTES_DIR, 'zones.json'), JSON.stringify(zonesPalette, null, 2) + '\n');
console.log(`Paleta de zonas salva em ${path.join(PALETTES_DIR, 'zones.json')}`);
