import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  blit,
  createImage,
  crop,
  fitBottomCentered,
  loadImage,
  removeBackgroundFloodFill,
  resizeBilinear,
  savePng,
} from './lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.resolve(__dirname, '../assets-raw');
const OUT_DIR = path.resolve(__dirname, '../public/assets');

function addWoodFrame(portrait128) {
  const out = createImage(128, 128);
  const paint = (x, y, w, h, rgb) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const i = ((y + dy) * 128 + (x + dx)) * 4;
        out.data[i] = rgb[0];
        out.data[i + 1] = rgb[1];
        out.data[i + 2] = rgb[2];
        out.data[i + 3] = 255;
      }
    }
  };
  paint(0, 0, 128, 128, [115, 66, 34]);
  paint(3, 3, 122, 122, [166, 104, 56]);
  paint(7, 7, 114, 114, [115, 66, 34]);
  paint(10, 10, 108, 108, [238, 222, 190]);
  const inner = resizeBilinear(portrait128, 108, 108);
  blit(out, inner, 10, 10);
  return out;
}

/**
 * Remove a sombra elíptica bege/acinzentada do chão da folha conceitual
 * (que seria desenhada dinamicamente pelo Phaser).
 */
function stripGroundShadow(img) {
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data) };
  const startY = Math.floor(out.height * 0.89);
  for (let y = startY; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = (y * out.width + x) * 4;
      if (out.data[i + 3] === 0) continue;
      const r = out.data[i];
      const g = out.data[i + 1];
      const b = out.data[i + 2];
      // Ground shadow in concept sheet is light warm greyish-beige (#C5BCB0..#DDD5C8)
      const avg = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (avg > 155 && avg < 230 && sat < 35) {
        out.data[i + 3] = 0;
      }
    }
  }
  return out;
}

/**
 * Constrói 4 quadros suaves e íntegros (sem cortes/frestas) usando o sprite original
 * da folha v2 com leve bounce vertical e deslocamento de 1px.
 */
function buildCleanWalkFrames(baseSprite64x80) {
  const bob = [0, -3, 0, -2];
  const shift = [0, -1, 0, 1];
  return bob.map((by, idx) => {
    const frame = createImage(64, 80);
    blit(frame, baseSprite64x80, shift[idx], by);
    return frame;
  });
}

function buildHeroSheet(rawFile, boxes, outFile) {
  const src = loadImage(path.join(RAW_DIR, rawFile));
  const sheet = createImage(64 * 4, 80 * 4);
  const dirs = ['down', 'up', 'left', 'right'];

  dirs.forEach((dir, row) => {
    const [x, y, w, h] = boxes[dir];
    const cropped = crop(src, x, y, w, h);
    const noBg = removeBackgroundFloodFill(cropped, { tolerance: 42 });
    const noShadow = stripGroundShadow(noBg);
    const base = fitBottomCentered(noShadow, 64, 80, 3);
    const frames = buildCleanWalkFrames(base);
    frames.forEach((fr, col) => {
      blit(sheet, fr, col * 64, row * 80);
    });
  });

  savePng(path.join(OUT_DIR, outFile), sheet);
}

// 1. Noah Portrait
{
  const noahSrc = loadImage(path.join(RAW_DIR, 'noah_conceito_v2.jpg'));
  const face = crop(noahSrc, 65, 175, 345, 390);
  savePng(path.join(OUT_DIR, 'noah_portrait.png'), addWoodFrame(face));
}

// 2. Isis Portrait
{
  const isisSrc = loadImage(path.join(RAW_DIR, 'isis_conceito_v2.jpg'));
  const face = crop(isisSrc, 66, 186, 350, 382);
  savePng(path.join(OUT_DIR, 'isis_portrait.png'), resizeBilinear(face, 128, 128));
}

// 3. Noah HD spritesheet (256x320 = 4x4 of 64x80)
buildHeroSheet(
  'noah_conceito_v2.jpg',
  {
    down: [440, 275, 115, 232],
    up: [558, 275, 118, 232],
    left: [682, 275, 118, 232],
    right: [804, 275, 120, 232],
  },
  'noah_hd.png',
);

// 4. Isis HD spritesheet (256x320 = 4x4 of 64x80)
buildHeroSheet(
  'isis_conceito_v2.jpg',
  {
    down: [452, 285, 108, 222],
    up: [565, 285, 112, 222],
    left: [680, 285, 114, 222],
    right: [802, 285, 114, 222],
  },
  'isis_hd.png',
);

console.log('Retratos e spritesheets HD limpos (sem frestas nem sombra residual) gerados!');
