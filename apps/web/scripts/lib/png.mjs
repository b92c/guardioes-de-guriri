import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Exact 48-color Guardiões de Guriri palette (SPEC.md §3.2).
 * Zero external dependencies — kept in 1:1 sync with packages/shared/src/palette.ts.
 */
export const PALETTE = Object.freeze({
  // Mar & Rios (8)
  oceanDeep: '#126B82',
  oceanMid: '#198696',
  turquoiseGuriri: '#24A19C',
  surfGreen: '#4BB39A',
  seaFoam: '#EDF6F9',
  amberMariricu: '#8C5A32',
  oliveCricare: '#6E633D',
  riverShadow: '#5C3B21',

  // Areia & Dunas (4)
  duneLight: '#F5E6C4',
  goldenSand: '#E6C78A',
  wetSand: '#B8935A',
  sandShadow: '#947143',

  // Vegetação (8)
  palmHighlight: '#A8DB56',
  guririPalm: '#85C441',
  restingaAlive: '#5FA846',
  coconutLeaf: '#3E7D3B',
  pineBosque: '#2B543A',
  mangroveDeep: '#1D3B2C',
  woodTrunk: '#6B4C35',
  barkShadow: '#4A3222',

  // Arquitetura (13)
  limeWhite: '#F7F4ED',
  wallShadow: '#D6D2C7',
  boardwalkGrey: '#C4C7CE',
  asphaltGraphite: '#4A4E5A',
  asphaltShadow: '#363944',
  terracottaTile: '#D96B38',
  terracottaDark: '#A84E24',
  invertedOchre: '#E07A2E',
  pillarWine: '#7D292B',
  lighthouseRed: '#D63434',
  portalBlue: '#3CA4D8',
  portalBlueDark: '#2474A8',
  walkwayWood: '#8E7B68',

  // Noite & Tartarugas (5)
  nightSky: '#141B33',
  safeAmberLight: '#FFB347',
  dangerWhiteLight: '#E8F8FF',
  turtleShell: '#594A2F',
  turtleGreen: '#497D4C',

  // UI Stardew (6)
  woodFrame: '#734222',
  woodLight: '#A66838',
  parchmentLight: '#F2E2C4',
  parchmentShadow: '#DFC59B',
  textDark: '#332014',
  goldAchievement: '#F2B705',

  // Personagens (4)
  skinLight: '#FAD2B4',
  skinShade: '#E0AC88',
  blushCoral: '#EE8372',
  hairDark: '#3F271B',
});

export const PALETTE_HEX = Object.freeze(Object.values(PALETTE));

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Convert a hex string (#RGB, #RRGGBB, #RRGGBBAA) or [r,g,b,a] array to [r,g,b,a].
 */
export function hexToRgba(color, alphaOverride) {
  if (Array.isArray(color) || ArrayBuffer.isView(color)) {
    const r = color[0] ?? 0;
    const g = color[1] ?? 0;
    const b = color[2] ?? 0;
    const a = alphaOverride !== undefined ? alphaOverride : (color[3] ?? 255);
    return [r & 0xff, g & 0xff, b & 0xff, a & 0xff];
  }
  if (typeof color !== 'string') {
    throw new TypeError(`Invalid color: ${String(color)}`);
  }
  let h = color.trim();
  if (h.startsWith('#')) h = h.slice(1);
  if (h.length === 3 || h.length === 4) {
    h = [...h].map((ch) => ch + ch).join('');
  }
  if (h.length !== 6 && h.length !== 8) {
    throw new Error(`Invalid hex color: ${color}`);
  }
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = alphaOverride !== undefined ? alphaOverride : h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

/**
 * Convert r, g, b bytes to uppercase #RRGGBB hex string.
 */
export function rgbaToHex(r, g, b) {
  const toHex = (n) => (n & 0xff).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Create an RGBA pixel canvas backed by Uint8ClampedArray with pixel-art primitives.
 */
export function createCanvas(width, height, initialData = null) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError(`Invalid canvas dimensions: ${width}x${height}`);
  }
  const data = initialData
    ? new Uint8ClampedArray(initialData)
    : new Uint8ClampedArray(width * height * 4);

  if (data.length !== width * height * 4) {
    throw new RangeError(`Buffer length ${data.length} does not match ${width}x${height} RGBA`);
  }

  const canvas = {
    width,
    height,
    data,

    inBounds(x, y) {
      return x >= 0 && y >= 0 && x < width && y < height;
    },

    getPx(x, y) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) return [0, 0, 0, 0];
      const idx = (iy * width + ix) * 4;
      return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
    },

    setPx(x, y, color, alphaOverride) {
      if (color == null) return;
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) return;
      const [r, g, b, a] = hexToRgba(color, alphaOverride);
      const idx = (iy * width + ix) * 4;
      if (a === 0) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
        return;
      }
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    },

    blendPx(x, y, color, alphaOverride) {
      if (color == null) return;
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= width || iy >= height) return;
      const [sr, sg, sb, sa] = hexToRgba(color, alphaOverride);
      if (sa === 0) return;
      const idx = (iy * width + ix) * 4;
      const da = data[idx + 3];
      if (sa === 255 || da === 0) {
        data[idx] = sr;
        data[idx + 1] = sg;
        data[idx + 2] = sb;
        data[idx + 3] = sa;
        return;
      }
      const sA = sa / 255;
      const dA = da / 255;
      const outA = sA + dA * (1 - sA);
      data[idx] = Math.round((sr * sA + data[idx] * dA * (1 - sA)) / outA);
      data[idx + 1] = Math.round((sg * sA + data[idx + 1] * dA * (1 - sA)) / outA);
      data[idx + 2] = Math.round((sb * sA + data[idx + 2] * dA * (1 - sA)) / outA);
      data[idx + 3] = Math.round(outA * 255);
    },

    clear(x = 0, y = 0, w = width, h = height) {
      const x0 = Math.max(0, Math.floor(x));
      const y0 = Math.max(0, Math.floor(y));
      const x1 = Math.min(width, Math.floor(x + w));
      const y1 = Math.min(height, Math.floor(y + h));
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          const idx = (py * width + px) * 4;
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 0;
        }
      }
    },

    fillRect(x, y, w, h, color, alphaOverride) {
      if (color == null || w <= 0 || h <= 0) return;
      const rgba = hexToRgba(color, alphaOverride);
      const x0 = Math.max(0, Math.floor(x));
      const y0 = Math.max(0, Math.floor(y));
      const x1 = Math.min(width, Math.floor(x + w));
      const y1 = Math.min(height, Math.floor(y + h));
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          const idx = (py * width + px) * 4;
          if (rgba[3] === 0) {
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 0;
          } else {
            data[idx] = rgba[0];
            data[idx + 1] = rgba[1];
            data[idx + 2] = rgba[2];
            data[idx + 3] = rgba[3];
          }
        }
      }
    },

    drawRectOutline(x, y, w, h, color, thickness = 1, alphaOverride) {
      if (color == null || w <= 0 || h <= 0 || thickness <= 0) return;
      const t = Math.min(thickness, Math.ceil(Math.min(w, h) / 2));
      this.fillRect(x, y, w, t, color, alphaOverride);
      this.fillRect(x, y + h - t, w, t, color, alphaOverride);
      this.fillRect(x, y + t, t, Math.max(0, h - t * 2), color, alphaOverride);
      this.fillRect(x + w - t, y + t, t, Math.max(0, h - t * 2), color, alphaOverride);
    },

    drawLine(x0, y0, x1, y1, color, alphaOverride) {
      if (color == null) return;
      const rgba = hexToRgba(color, alphaOverride);
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = -Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx + dy;
      while (true) {
        this.setPx(ix0, iy0, rgba);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          ix0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          iy0 += sy;
        }
      }
    },

    drawEllipse(cx, cy, rx, ry, color, filled = true, alphaOverride) {
      if (color == null || rx < 0 || ry < 0) return;
      const rgba = hexToRgba(color, alphaOverride);
      if (rx === 0 && ry === 0) {
        this.setPx(cx, cy, rgba);
        return;
      }
      const xMin = Math.floor(cx - rx);
      const xMax = Math.ceil(cx + rx);
      const yMin = Math.floor(cy - ry);
      const yMax = Math.ceil(cy + ry);
      const rx2 = Math.max(0.25, rx * rx);
      const ry2 = Math.max(0.25, ry * ry);

      for (let py = yMin; py <= yMax; py++) {
        for (let px = xMin; px <= xMax; px++) {
          const dx = px - cx;
          const dy = py - cy;
          const dist = (dx * dx) / rx2 + (dy * dy) / ry2;
          if (filled) {
            if (dist <= 1.0) this.setPx(px, py, rgba);
          } else if (dist <= 1.08) {
            const inner =
              ((Math.abs(dx) + 0.85) ** 2) / rx2 + ((Math.abs(dy) + 0.85) ** 2) / ry2;
            if (inner >= 1.0 || dist >= 0.72) {
              // Check 4-neighbor inside/outside boundary for crisp 1px pixel-art ring
              const n1 = ((dx + 1) ** 2) / rx2 + (dy ** 2) / ry2 > 1.0;
              const n2 = ((dx - 1) ** 2) / rx2 + (dy ** 2) / ry2 > 1.0;
              const n3 = (dx ** 2) / rx2 + ((dy + 1) ** 2) / ry2 > 1.0;
              const n4 = (dx ** 2) / rx2 + ((dy - 1) ** 2) / ry2 > 1.0;
              if (n1 || n2 || n3 || n4) this.setPx(px, py, rgba);
            }
          }
        }
      }
    },

    fillEllipse(cx, cy, rx, ry, color, alphaOverride) {
      this.drawEllipse(cx, cy, rx, ry, color, true, alphaOverride);
    },

    drawPattern(ox, oy, rows, legend) {
      for (let r = 0; r < rows.length; r++) {
        const line = rows[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (!(ch in legend)) continue;
          const val = legend[ch];
          if (val == null) continue;
          this.setPx(ox + c, oy + r, val);
        }
      }
    },

    blit(src, dx, dy, sx = 0, sy = 0, sw = src.width, sh = src.height, options = {}) {
      const { alphaBlend = true, flipX = false, flipY = false } = options;
      for (let py = 0; py < sh; py++) {
        const srcY = flipY ? sy + sh - 1 - py : sy + py;
        const dstY = dy + py;
        if (srcY < 0 || srcY >= src.height || dstY < 0 || dstY >= height) continue;
        for (let px = 0; px < sw; px++) {
          const srcX = flipX ? sx + sw - 1 - px : sx + px;
          const dstX = dx + px;
          if (srcX < 0 || srcX >= src.width || dstX < 0 || dstX >= width) continue;
          const sIdx = (srcY * src.width + srcX) * 4;
          const sa = src.data[sIdx + 3];
          if (sa === 0) continue;
          const rgba = [src.data[sIdx], src.data[sIdx + 1], src.data[sIdx + 2], sa];
          if (alphaBlend && sa < 255) {
            this.blendPx(dstX, dstY, rgba);
          } else {
            this.setPx(dstX, dstY, rgba);
          }
        }
      }
    },

    addDropShadow(cx, cy, rx, ry, options = {}) {
      const {
        color = PALETTE.textDark,
        alpha = 0x4c,
        underlayOnly = true,
      } = options;
      const rgba = hexToRgba(color, alpha);
      const xMin = Math.floor(cx - rx);
      const xMax = Math.ceil(cx + rx);
      const yMin = Math.floor(cy - ry);
      const yMax = Math.ceil(cy + ry);
      const rx2 = Math.max(0.25, rx * rx);
      const ry2 = Math.max(0.25, ry * ry);
      for (let py = yMin; py <= yMax; py++) {
        for (let px = xMin; px <= xMax; px++) {
          if (px < 0 || py < 0 || px >= width || py >= height) continue;
          const dx = px - cx;
          const dy = py - cy;
          if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1.0) {
            if (underlayOnly) {
              const idx = (py * width + px) * 4;
              if (data[idx + 3] > 0) continue;
            }
            this.setPx(px, py, rgba);
          }
        }
      }
    },

    outlineSilhouette(outlineColor = PALETTE.textDark, options = {}) {
      const {
        bounds = null,
        alphaThreshold = 200,
        diagonal = false,
      } = options;
      const bx = bounds ? Math.max(0, bounds.x) : 0;
      const by = bounds ? Math.max(0, bounds.y) : 0;
      const bw = bounds ? Math.min(width - bx, bounds.w) : width;
      const bh = bounds ? Math.min(height - by, bounds.h) : height;
      const rgba = hexToRgba(outlineColor, 255);

      const snapshot = new Uint8ClampedArray(data);
      const isOpaque = (x, y) => {
        if (x < bx || y < by || x >= bx + bw || y >= by + bh) return false;
        return snapshot[(y * width + x) * 4 + 3] >= alphaThreshold;
      };

      const offsets = diagonal
        ? [
            [-1, 0], [1, 0], [0, -1], [0, 1],
            [-1, -1], [1, -1], [-1, 1], [1, 1],
          ]
        : [[-1, 0], [1, 0], [0, -1], [0, 1]];

      for (let py = by; py < by + bh; py++) {
        for (let px = bx; px < bx + bw; px++) {
          const idx = (py * width + px) * 4;
          if (snapshot[idx + 3] > 0) continue;
          for (let k = 0; k < offsets.length; k++) {
            if (isOpaque(px + offsets[k][0], py + offsets[k][1])) {
              data[idx] = rgba[0];
              data[idx + 1] = rgba[1];
              data[idx + 2] = rgba[2];
              data[idx + 3] = 255;
              break;
            }
          }
        }
      }
    },

    clone() {
      return createCanvas(width, height, data);
    },
  };

  return canvas;
}

/**
 * Snap every pixel with alpha > 0 to the nearest exact RGB hex color in paletteHexList,
 * preserving alpha (e.g., translucent 0x44..0x55 drop shadows keep #332014 RGB + original alpha).
 */
export function quantizeToPalette(canvas, paletteHexList = PALETTE_HEX) {
  const paletteRgba = paletteHexList.map((hex) => hexToRgba(hex));
  const { data } = canvas;
  const cache = new Map();

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      continue;
    }
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = (r << 16) | (g << 8) | b;
    let nearest = cache.get(key);
    if (!nearest) {
      let bestDist = Infinity;
      for (let p = 0; p < paletteRgba.length; p++) {
        const pr = paletteRgba[p][0];
        const pg = paletteRgba[p][1];
        const pb = paletteRgba[p][2];
        const dr = r - pr;
        const dg = g - pg;
        const db = b - pb;
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          nearest = paletteRgba[p];
          if (dist === 0) break;
        }
      }
      cache.set(key, nearest);
    }
    data[i] = nearest[0];
    data[i + 1] = nearest[1];
    data[i + 2] = nearest[2];
    data[i + 3] = a;
  }
  return canvas;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function unfilterScanline(filterType, rawLine, prevLine, outLine, bpp) {
  for (let i = 0; i < rawLine.length; i++) {
    const x = rawLine[i];
    const a = i >= bpp ? outLine[i - bpp] : 0;
    const b = prevLine ? prevLine[i] : 0;
    const c = prevLine && i >= bpp ? prevLine[i - bpp] : 0;
    let val;
    switch (filterType) {
      case 0:
        val = x;
        break;
      case 1:
        val = (x + a) & 0xff;
        break;
      case 2:
        val = (x + b) & 0xff;
        break;
      case 3:
        val = (x + ((a + b) >> 1)) & 0xff;
        break;
      case 4:
        val = (x + paethPredictor(a, b, c)) & 0xff;
        break;
      default:
        throw new Error(`Unsupported PNG filter type: ${filterType}`);
    }
    outLine[i] = val;
  }
}

function decodePassPixels(passW, passH, scanlines, bitDepth, colorType, plte, trns) {
  const out = new Uint8ClampedArray(passW * passH * 4);
  const samplesPerPixel =
    colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4;

  const readSample = (rowBuf, pixelIdx, sampleIdx) => {
    const totalSampleIdx = pixelIdx * samplesPerPixel + sampleIdx;
    if (bitDepth === 8) return rowBuf[totalSampleIdx];
    if (bitDepth === 16) return rowBuf[totalSampleIdx * 2]; // MSB
    // 1, 2, or 4-bit packed MSB-first
    const samplesPerByte = 8 / bitDepth;
    const byteIdx = Math.floor(totalSampleIdx / samplesPerByte);
    const shift = (samplesPerByte - 1 - (totalSampleIdx % samplesPerByte)) * bitDepth;
    const mask = (1 << bitDepth) - 1;
    return (rowBuf[byteIdx] >> shift) & mask;
  };

  const scaleTo8 = (v) => {
    if (bitDepth === 8 || bitDepth === 16) return v;
    const maxVal = (1 << bitDepth) - 1;
    return Math.round((v * 255) / maxVal);
  };

  for (let y = 0; y < passH; y++) {
    const rowBuf = scanlines[y];
    for (let x = 0; x < passW; x++) {
      const dst = (y * passW + x) * 4;
      if (colorType === 6) {
        // RGBA
        out[dst] = readSample(rowBuf, x, 0);
        out[dst + 1] = readSample(rowBuf, x, 1);
        out[dst + 2] = readSample(rowBuf, x, 2);
        out[dst + 3] = readSample(rowBuf, x, 3);
      } else if (colorType === 2) {
        // RGB
        const r = readSample(rowBuf, x, 0);
        const g = readSample(rowBuf, x, 1);
        const b = readSample(rowBuf, x, 2);
        let a = 255;
        if (trns && trns.length >= 6) {
          const tr = trns.readUInt16BE(0) & 0xff;
          const tg = trns.readUInt16BE(2) & 0xff;
          const tb = trns.readUInt16BE(4) & 0xff;
          if (r === tr && g === tg && b === tb) a = 0;
        }
        out[dst] = r;
        out[dst + 1] = g;
        out[dst + 2] = b;
        out[dst + 3] = a;
      } else if (colorType === 3) {
        // Indexed
        if (!plte) throw new Error('PNG colorType 3 missing PLTE chunk');
        const idx = readSample(rowBuf, x, 0);
        out[dst] = plte[idx * 3] ?? 0;
        out[dst + 1] = plte[idx * 3 + 1] ?? 0;
        out[dst + 2] = plte[idx * 3 + 2] ?? 0;
        out[dst + 3] = trns && idx < trns.length ? trns[idx] : 255;
      } else if (colorType === 0) {
        // Grayscale
        const rawG = readSample(rowBuf, x, 0);
        const g = scaleTo8(rawG);
        let a = 255;
        if (trns && trns.length >= 2) {
          const tg = trns.readUInt16BE(0);
          if (rawG === tg) a = 0;
        }
        out[dst] = g;
        out[dst + 1] = g;
        out[dst + 2] = g;
        out[dst + 3] = a;
      } else if (colorType === 4) {
        // Grayscale + Alpha
        const g = readSample(rowBuf, x, 0);
        const a = readSample(rowBuf, x, 1);
        out[dst] = g;
        out[dst + 1] = g;
        out[dst + 2] = g;
        out[dst + 3] = a;
      } else {
        throw new Error(`Unsupported PNG colorType: ${colorType}`);
      }
    }
  }
  return out;
}

/**
 * Full zero-dependency PNG decoder returning a canvas ({ width, height, data, ... }).
 * Supports color types 0, 2, 3, 4, 6; bit depths 1, 2, 4, 8, 16; all 5 PNG filters; Adam7 interlacing.
 */
export function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error(`Not a valid PNG file: ${filePath}`);
  }

  let offset = 8;
  let ihdr = null;
  let plte = null;
  let trns = null;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`Truncated PNG chunk ${type} in ${filePath}`);
    }
    const chunkData = buf.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      ihdr = {
        width: chunkData.readUInt32BE(0),
        height: chunkData.readUInt32BE(4),
        bitDepth: chunkData[8],
        colorType: chunkData[9],
        compression: chunkData[10],
        filter: chunkData[11],
        interlace: chunkData[12],
      };
    } else if (type === 'PLTE') {
      plte = chunkData;
    } else if (type === 'tRNS') {
      trns = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4;
  }

  if (!ihdr) throw new Error(`PNG missing IHDR: ${filePath}`);
  const { width, height, bitDepth, colorType, interlace } = ihdr;
  const samplesPerPixel =
    colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4;
  const bpp = Math.max(1, Math.ceil((samplesPerPixel * bitDepth) / 8));

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const canvas = createCanvas(width, height);

  if (interlace === 0) {
    const rowBytes = Math.ceil((width * samplesPerPixel * bitDepth) / 8);
    const scanlines = [];
    let pos = 0;
    let prev = null;
    for (let y = 0; y < height; y++) {
      const filterType = inflated[pos++];
      const rawLine = inflated.subarray(pos, pos + rowBytes);
      pos += rowBytes;
      const outLine = new Uint8Array(rowBytes);
      unfilterScanline(filterType, rawLine, prev, outLine, bpp);
      scanlines.push(outLine);
      prev = outLine;
    }
    const rgba = decodePassPixels(width, height, scanlines, bitDepth, colorType, plte, trns);
    canvas.data.set(rgba);
  } else if (interlace === 1) {
    // Adam7 interlacing
    const passes = [
      [0, 0, 8, 8],
      [4, 0, 8, 8],
      [0, 4, 4, 8],
      [2, 0, 4, 4],
      [0, 2, 2, 4],
      [1, 0, 2, 2],
      [0, 1, 1, 2],
    ];
    let pos = 0;
    for (const [xStart, yStart, xStep, yStep] of passes) {
      const passW = Math.ceil((width - xStart) / xStep);
      const passH = Math.ceil((height - yStart) / yStep);
      if (passW <= 0 || passH <= 0) continue;
      const rowBytes = Math.ceil((passW * samplesPerPixel * bitDepth) / 8);
      const scanlines = [];
      let prev = null;
      for (let py = 0; py < passH; py++) {
        const filterType = inflated[pos++];
        const rawLine = inflated.subarray(pos, pos + rowBytes);
        pos += rowBytes;
        const outLine = new Uint8Array(rowBytes);
        unfilterScanline(filterType, rawLine, prev, outLine, bpp);
        scanlines.push(outLine);
        prev = outLine;
      }
      const passRgba = decodePassPixels(passW, passH, scanlines, bitDepth, colorType, plte, trns);
      for (let py = 0; py < passH; py++) {
        for (let px = 0; px < passW; px++) {
          const sx = (py * passW + px) * 4;
          const dx = ((yStart + py * yStep) * width + (xStart + px * xStep)) * 4;
          canvas.data[dx] = passRgba[sx];
          canvas.data[dx + 1] = passRgba[sx + 1];
          canvas.data[dx + 2] = passRgba[sx + 2];
          canvas.data[dx + 3] = passRgba[sx + 3];
        }
      }
    }
  } else {
    throw new Error(`Unsupported PNG interlace method: ${interlace}`);
  }

  canvas.meta = ihdr;
  return canvas;
}

/**
 * Encode and write an 8-bit RGBA PNG file, creating parent directories if needed.
 */
export function savePng(filePath, canvas) {
  const { width, height, data } = canvas;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc(height * (1 + stride));
  const rgbaBuf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + stride);
    raw[rowStart] = 0; // Filter type 0 (None)
    rgbaBuf.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const pngBuf = Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, pngBuf);
  return filePath;
}
