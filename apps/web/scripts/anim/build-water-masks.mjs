import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createImage, loadImage, savePng } from '../lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ZONES_DIR = path.resolve(__dirname, '../../public/assets/zones');
const HD_ZONES_PATH = path.resolve(__dirname, '../../src/game/map/hdZones.ts');
const MASKS_DIR = path.resolve(__dirname, '../../public/assets/anim/masks');

const W = 1344;
const H = 756;

function parseWaterRectsFromHdZones() {
  const src = fs.readFileSync(HD_ZONES_PATH, 'utf8');
  const zones = ['norte', 'centro', 'sul', 'barra_nova'];
  const result = {};

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const startMatch = src.match(new RegExp(`\\b${z}:\\s*\\{`));
    if (!startMatch) throw new Error(`Zona ${z} não encontrada em hdZones.ts`);
    const startIdx = startMatch.index;
    const nextIdx =
      i + 1 < zones.length
        ? src.slice(startIdx + 10).search(new RegExp(`\\b${zones[i + 1]}:\\s*\\{`)) + startIdx + 10
        : src.length;
    const block = src.slice(startIdx, nextIdx);

    const sea = [];
    const river = [];
    const rectRe = /\{\s*x:\s*(\d+),\s*y:\s*(\d+),\s*w:\s*(\d+),\s*h:\s*(\d+),\s*kind:\s*'water'\s*\}/g;
    let m;
    while ((m = rectRe.exec(block)) !== null) {
      const rect = {
        x: Number(m[1]),
        y: Number(m[2]),
        w: Number(m[3]),
        h: Number(m[4]),
      };
      if (rect.x >= 900) sea.push(rect);
      else river.push(rect);
    }
    result[z] = { sea, river };
  }

  return result;
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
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

function inRects(x, y, rects, pad = 0) {
  for (const r of rects) {
    if (x >= r.x - pad && x < r.x + r.w + pad && y >= r.y - pad && y < r.y + r.h + pad) {
      return true;
    }
  }
  return false;
}

function removeSmallComponents(mask, minSize = 24) {
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);

  for (let i = 0; i < W * H; i++) {
    if (!mask[i] || visited[i]) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    visited[i] = 1;

    while (head < tail) {
      const p = queue[head++];
      const x = p % W;
      const y = (p - x) / W;
      const neighbors = [
        x > 0 ? p - 1 : -1,
        x + 1 < W ? p + 1 : -1,
        y > 0 ? p - W : -1,
        y + 1 < H ? p + W : -1,
      ];
      for (const np of neighbors) {
        if (np >= 0 && mask[np] && !visited[np]) {
          visited[np] = 1;
          queue[tail++] = np;
        }
      }
    }

    if (tail < minSize) {
      for (let k = 0; k < tail; k++) {
        mask[queue[k]] = 0;
      }
    }
  }
}

function fillSmallPinholes(mask, maxHoleSize = 18) {
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);

  for (let i = 0; i < W * H; i++) {
    if (mask[i] || visited[i]) continue;
    let head = 0;
    let tail = 0;
    let touchesBorder = false;
    queue[tail++] = i;
    visited[i] = 1;

    while (head < tail) {
      const p = queue[head++];
      const x = p % W;
      const y = (p - x) / W;
      if (x === 0 || x === W - 1 || y === 0 || y === H - 1) touchesBorder = true;
      const neighbors = [
        x > 0 ? p - 1 : -1,
        x + 1 < W ? p + 1 : -1,
        y > 0 ? p - W : -1,
        y + 1 < H ? p + W : -1,
      ];
      for (const np of neighbors) {
        if (np >= 0 && !mask[np] && !visited[np]) {
          visited[np] = 1;
          queue[tail++] = np;
        }
      }
    }

    if (!touchesBorder && tail <= maxHoleSize) {
      for (let k = 0; k < tail; k++) {
        mask[queue[k]] = 1;
      }
    }
  }
}

function erodeMask(mask, radius = 1) {
  let cur = mask;
  for (let step = 0; step < radius; step++) {
    const next = new Uint8Array(cur);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const p = y * W + x;
        if (!cur[p]) continue;
        if (!cur[p - 1] || !cur[p + 1] || !cur[p - W] || !cur[p + W]) {
          next[p] = 0;
        }
      }
    }
    cur = next;
  }
  return cur;
}

function buildSeaMask(img, zoneId, seaRects) {
  const isSeaColor = new Uint8Array(W * H);
  const isFoamCandidate = new Uint8Array(W * H);

  const minSeaSearchX = {
    norte: 890,
    centro: 1030,
    sul: 980,
    barra_nova: 520,
  }[zoneId];

  const excluded = (x, y) => {
    if (x < minSeaSearchX) return true;
    // Centro pier wood extends to x~1160 at y=378..418
    if (zoneId === 'centro' && x < 1165 && y >= 378 && y <= 418) return true;
    // Norte pier wood extends to x~1005 at y=340..368
    if (zoneId === 'norte' && x < 1010 && y >= 340 && y <= 368) return true;
    // Barra Nova central vegetated islet + northern sandbar spit near (910, 550)
    if (zoneId === 'barra_nova') {
      if (x >= 470 && x <= 760 && y >= 430 && y <= 605) return true;
      if (x <= 940 && y <= 580) return true;
    }
    return false;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (excluded(x, y)) continue;
      const idx = (y * W + x) * 4;
      const r = img.data[idx];
      const g = img.data[idx + 1];
      const b = img.data[idx + 2];
      const { h, s, v } = rgbToHsv(r, g, b);

      // Explicitly exclude warm dry/wet sand and restinga foliage
      if (h >= 18 && h <= 62 && s >= 0.12) continue;
      if (h >= 63 && h <= 139 && s >= 0.22) continue;

      const p = y * W + x;
      if (h >= 140 && h <= 215 && s >= 0.08 && v >= 0.18) {
        isSeaColor[p] = 1;
      } else if (s <= 0.18 && v >= 0.72 && r - b <= 10) {
        // Cool/neutral surf foam only (never warm sand where R > B)
        isFoamCandidate[p] = 1;
      }
    }
  }

  const mask = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      if (inRects(x, y, seaRects) && isSeaColor[p]) {
        mask[p] = 1;
        queue[tail++] = p;
      }
    }
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const np = ny * W + nx;
        if (!mask[np] && isSeaColor[np]) {
          mask[np] = 1;
          queue[tail++] = np;
        }
      }
    }
  }

  const foamDist = new Int16Array(W * H).fill(-1);
  let fHead = 0;
  let fTail = 0;
  for (let i = 0; i < tail; i++) {
    foamDist[queue[i]] = 0;
    queue[fTail++] = queue[i];
  }
  while (fHead < fTail) {
    const p = queue[fHead++];
    const d = foamDist[p];
    if (d >= 8) continue;
    const x = p % W;
    const y = (p - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const np = ny * W + nx;
        if (foamDist[np] === -1 && (isSeaColor[np] || isFoamCandidate[np])) {
          foamDist[np] = d + 1;
          mask[np] = 1;
          queue[fTail++] = np;
        }
      }
    }
  }

  removeSmallComponents(mask, 24);
  fillSmallPinholes(mask, 16);
  return erodeMask(mask, 1);
}

function buildRiverMask(img, zoneId, riverRects) {
  const isRiverSeed = new Uint8Array(W * H);
  const isRiverColor = new Uint8Array(W * H);

  // Confirmed open-water seed boxes per zone (derived from hdZones.ts + visual channel bounds)
  const extraSeeds = {
    norte: [
      { x: 260, y: 120, w: 120, h: 90 },   // upper Cricare
      { x: 465, y: 20, w: 70, h: 55 },     // upper-center branch
      { x: 290, y: 270, w: 70, h: 120 },   // mid Cricare above bridge
      { x: 720, y: 50, w: 140, h: 65 },    // northeast estuary mouth
      { x: 350, y: 540, w: 90, h: 90 },    // lower Cricare south of bridge
      { x: 300, y: 660, w: 60, h: 70 },    // lower-left fork
      { x: 540, y: 670, w: 80, h: 70 },    // lower-right fork
    ],
    centro: [
      { x: 320, y: 100, w: 70, h: 180 },   // north of bridge
      { x: 330, y: 500, w: 70, h: 180 },   // south of bridge
    ],
    sul: [
      { x: 140, y: 40, w: 100, h: 120 },   // upper Mariricu
      { x: 230, y: 240, w: 100, h: 200 },  // mid Mariricu
      { x: 190, y: 540, w: 90, h: 160 },   // lower Mariricu
    ],
    barra_nova: [
      { x: 80, y: 40, w: 130, h: 70 },     // upper-left inflow
      { x: 280, y: 160, w: 100, h: 150 },  // main channel
      { x: 355, y: 310, w: 70, h: 120 },   // central channel
      { x: 255, y: 520, w: 60, h: 140 },   // channel west of sandbar
      { x: 330, y: 680, w: 120, h: 60 },   // southern channel outlet
    ],
  }[zoneId];

  const excluded = (x, y) => {
    if (zoneId === 'centro') {
      if (x < 175 || x > 545) return true;
      if (y >= 372 && y <= 440) return true; // bridge gap
      if (x >= 398 && x <= 462 && y >= 25 && y <= 68) return true; // upper dock
    }
    if (zoneId === 'norte') {
      if (x >= 325 && x <= 512 && y >= 438 && y <= 512) return true; // bridge
      if (x <= 220 && y >= 245) return true; // farm plots bottom-left
      if (x >= 445 && x <= 680 && y >= 195 && y <= 435) return true; // village houses & yard
      if (x >= 680 && y >= 158) return true; // lighthouse dune & beach south of estuary mouth
      if (x >= 1095) return true; // ocean boundary at estuary mouth
      if (x >= 165 && x <= 238 && y >= 285 && y <= 318) return true; // small west wooden footbridge
      if (x >= 388 && x <= 432 && y >= 210 && y <= 252) return true; // small upper wooden dock
      if (x >= 305 && x <= 372 && y >= 605 && y <= 672) return true; // lower stilt hut 1
      if (x >= 550 && x <= 645 && y >= 595 && y <= 675) return true; // lower stilt huts 2
    }
    if (zoneId === 'sul') {
      if (x < 65 || x > 435) return true;
      if (x >= 135 && x <= 218 && y >= 522 && y <= 568) return true; // dock 1 (y ~ 545)
      if (x >= 248 && x <= 328 && y >= 646 && y <= 692) return true; // dock 2 (y ~ 665)
      if (x >= 362 && x <= 455 && y >= 382 && y <= 426) return true; // dock by inverted house
    }
    if (zoneId === 'barra_nova') {
      if (x >= 580) return true; // east beach & lagoon
      if (x <= 125 && y >= 220) return true; // western forest/farm edge
      // Exact stilt house & wooden dock exclusions along the west bank & central shore
      if (x >= 205 && x <= 272 && y >= 158 && y <= 228) return true; // stilt house NW
      if (x >= 162 && x <= 228 && y >= 218 && y <= 288) return true; // stilt house W1
      if (x >= 235 && x <= 285 && y >= 255 && y <= 345) return true; // small yard patch by W1
      if (x >= 118 && x <= 198 && y >= 310 && y <= 390) return true; // stilt house W2
      if (x >= 155 && x <= 262 && y >= 360 && y <= 448) return true; // stilt house W3 + boats
      if (x >= 118 && x <= 188 && y >= 445 && y <= 528) return true; // stilt house W4
      if (x >= 135 && x <= 205 && y >= 522 && y <= 560) return true; // dock W
      if (x >= 115 && x <= 192 && y >= 560 && y <= 638) return true; // stilt house W5
      if (x >= 170 && x <= 265 && y >= 635 && y <= 735) return true; // stilt house SW1
      if (x >= 260 && x <= 330 && y >= 652 && y <= 728) return true; // stilt house SW2
      // Docks & houses on north-east river bank
      if (x >= 325 && x <= 378 && y >= 100 && y <= 136) return true; // top dock 1
      if (x >= 382 && x <= 428 && y >= 132 && y <= 184) return true; // top dock 2
      if (x >= 318 && x <= 422 && y >= 242 && y <= 270) return true; // mid-upper wooden pier
      if (x >= 268 && x <= 330 && y >= 350 && y <= 388) return true; // mid pier
      if (x >= 455 && x <= 538 && y >= 135 && y <= 212) return true; // east bank house 1
      if (x >= 498 && x <= 578 && y >= 220 && y <= 298) return true; // east bank house 2
      if (x >= 472 && x <= 520 && y >= 266 && y <= 298) return true; // east bank pier
      if (x >= 382 && x <= 465 && y >= 575 && y <= 620) return true; // island pier
      if (x >= 410 && y >= 410 && y <= 650) return true; // central sandy islet
    }
    return false;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (excluded(x, y)) continue;

      const idx = (y * W + x) * 4;
      const r = img.data[idx];
      const g = img.data[idx + 1];
      const b = img.data[idx + 2];
      const { h, s, v } = rgbToHsv(r, g, b);

      // Muddy river water is strongly warm ochre/brown (R significantly > G > B), never green canopy or pale yellow-tan dirt/walls
      if (h < 22 || h > 44) continue;
      if (s < 0.44) continue;
      if (v < 0.34 || v > 0.72) continue;
      if (r - g < 26 || r - b < 55) continue;

      const p = y * W + x;
      isRiverColor[p] = 1;
      if (h >= 25 && h <= 40 && s >= 0.54 && v >= 0.38 && v <= 0.69 && r - g >= 34) {
        isRiverSeed[p] = 1;
      }
    }
  }

  const mask = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  // Seed only from confirmed river-channel boxes (and for centro/sul also riverRects away from west houses)
  const seedBoxes =
    zoneId === 'barra_nova' || zoneId === 'norte'
      ? extraSeeds
      : [...riverRects, ...extraSeeds];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      if (inRects(x, y, seedBoxes) && isRiverSeed[p]) {
        mask[p] = 1;
        queue[tail++] = p;
      }
    }
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const np = ny * W + nx;
        if (!mask[np] && isRiverColor[np]) {
          mask[np] = 1;
          queue[tail++] = np;
        }
      }
    }
  }

  removeSmallComponents(mask, 48);
  fillSmallPinholes(mask, 20);
  return erodeMask(mask, 1);
}

function writeBinaryAlphaMask(filePath, mask) {
  const out = createImage(W, H, [0, 0, 0, 0]);
  let active = 0;
  for (let i = 0; i < W * H; i++) {
    if (mask[i]) {
      const idx = i * 4;
      out.data[idx] = 255;
      out.data[idx + 1] = 255;
      out.data[idx + 2] = 255;
      out.data[idx + 3] = 255;
      active++;
    }
  }
  savePng(filePath, out);
  return active;
}

const waterRects = parseWaterRectsFromHdZones();
fs.mkdirSync(MASKS_DIR, { recursive: true });

for (const zoneId of ['norte', 'centro', 'sul', 'barra_nova']) {
  const img = loadImage(path.join(ZONES_DIR, `zone_${zoneId}.jpg`));
  const { sea, river } = waterRects[zoneId];

  const seaMask = buildSeaMask(img, zoneId, sea);
  const riverMask = buildRiverMask(img, zoneId, river);

  const seaPx = writeBinaryAlphaMask(path.join(MASKS_DIR, `mask_${zoneId}_sea.png`), seaMask);
  const riverPx = writeBinaryAlphaMask(path.join(MASKS_DIR, `mask_${zoneId}_river.png`), riverMask);

  const total = W * H;
  console.log(
    `[${zoneId}] sea: ${seaPx} px (${((seaPx / total) * 100).toFixed(2)}%) | river: ${riverPx} px (${((riverPx / total) * 100).toFixed(2)}%)`,
  );
}
