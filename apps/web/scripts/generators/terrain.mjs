import path from 'node:path';
import {
  PALETTE,
  PALETTE_HEX,
  createCanvas,
  quantizeToPalette,
  savePng,
} from '../lib/png.mjs';

const C = PALETTE;

export const TILE_IDS = Object.freeze({
  // Row 0 (0..15): Ocean, Surf, Rivers, Barra Blend & Sandbar
  OCEAN_DEEP_0: 0,
  OCEAN_DEEP_1: 1,
  SURF_0: 2,
  SURF_1: 3,
  SURF_2: 4,
  OCEAN_MID_0: 5,
  OCEAN_MID_1: 6,
  SHALLOWS_0: 7,
  SHALLOWS_1: 8,
  RIVER_MARIRICU_0: 9,
  RIVER_MARIRICU_1: 10,
  RIVER_CRICARE_0: 11,
  RIVER_CRICARE_1: 12,
  BARRA_BLEND_0: 13,
  BARRA_BLEND_1: 14,
  SHALLOW_SANDBAR: 15,

  // Row 1 (16..31): Sand, Dunes, Wet Sand & Shoreline/Grass Transitions
  SAND_GOLDEN_0: 16,
  SAND_GOLDEN_1: 17,
  SAND_GOLDEN_2: 18,
  SAND_DUNE_0: 19,
  SAND_DUNE_1: 20,
  SAND_WET_0: 21,
  SAND_WET_1: 22,
  TRANS_SAND_TO_WET_E: 23,
  TRANS_WET_TO_SURF_E: 24,
  TRANS_SAND_TO_DUNE_N: 25,
  TRANS_SAND_TO_DUNE_S: 26,
  TRANS_GRASS_TO_SAND_E: 27,
  TRANS_GRASS_TO_SAND_W: 28,
  TRANS_GRASS_TO_SAND_N: 29,
  TRANS_GRASS_TO_SAND_S: 30,
  SAND_SHELLS: 31,

  // Row 2 (32..47): Restinga, Grass & Dirt Footpaths
  RESTINGA_0: 32,
  RESTINGA_1: 33,
  RESTINGA_2: 34,
  TRANS_RESTINGA_W: 35,
  TRANS_RESTINGA_E: 36,
  GRASS_0: 37,
  GRASS_1: 38,
  GRASS_2: 39,
  DIRT_V: 40,
  DIRT_H: 41,
  DIRT_CROSS: 42,
  DIRT_CORNER_NE: 43,
  DIRT_CORNER_NW: 44,
  DIRT_CORNER_SE: 45,
  DIRT_CORNER_SW: 46,
  DIRT_T_JUNCTION: 47,

  // Row 3 (48..63): Riverbanks, Mangrove Mud & Wildflowers
  BANK_E: 48,
  BANK_W: 49,
  BANK_N: 50,
  BANK_S: 51,
  BANK_CORNER_NW: 52,
  BANK_CORNER_NE: 53,
  BANK_CORNER_SW: 54,
  BANK_CORNER_SE: 55,
  SAND_BANK_E: 56,
  SAND_BANK_W: 57,
  SAND_BANK_N: 58,
  SAND_BANK_S: 59,
  MANGROVE_MUD_0: 60,
  MANGROVE_MUD_1: 61,
  GRASS_FLOWER_0: 62,
  GRASS_FLOWER_1: 63,

  // Row 4 (64..79): Urban Orla, Bike Lane, Chevron Boardwalk, Decks & Walkways
  ASPHALT_V: 64,
  ASPHALT_H: 65,
  ASPHALT_CROSS: 66,
  ASPHALT_CURVE_NE: 67,
  ASPHALT_CURVE_SE: 68,
  ASPHALT_PLAIN: 69,
  BIKE_LANE_V: 70,
  BIKE_LANE_H: 71,
  CHEVRON_0: 72,
  CHEVRON_1: 73,
  PLAZA_CONCRETE: 74,
  WOOD_DECK_0: 75,
  WOOD_DECK_1: 76,
  WALKWAY_H: 77,
  WALKWAY_V: 78,
  COBBLE_TOWN: 79,
});

// ---------------------------------------------------------------------------
// Deterministic Hash & Seamless Tile Noise Helpers
// ---------------------------------------------------------------------------

function hash2d(x, y, seed = 0) {
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519) ^ Math.imul(seed + 1, 3266489917);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Periodic 2D value noise on a 16x16 torus so patterns wrap cleanly across tile borders.
 */
function periodicNoise(x, y, period = 4, seed = 0) {
  const gx = (((x / 16) * period) % period + period) % period;
  const gy = (((y / 16) * period) % period + period) % period;
  const ix0 = Math.floor(gx);
  const iy0 = Math.floor(gy);
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const fx = gx - ix0;
  const fy = gy - iy0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const v00 = hash2d(ix0, iy0, seed);
  const v10 = hash2d(ix1, iy0, seed);
  const v01 = hash2d(ix0, iy1, seed);
  const v11 = hash2d(ix1, iy1, seed);

  const vx0 = v00 + (v10 - v00) * sx;
  const vx1 = v01 + (v11 - v01) * sx;
  return vx0 + (vx1 - vx0) * sy;
}

function makeTile(drawFn) {
  const t = createCanvas(16, 16);
  drawFn(t);
  return t;
}

function forEachPx(tile, fn) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      fn(x, y);
    }
  }
}

/**
 * Seamless wavy edge X coordinate (wraps vertically on y=0..15).
 */
function waveEdgeX(y, baseX, amp = 1.4, phase = 0) {
  return baseX + Math.sin(((y + phase) / 16) * Math.PI * 2) * amp;
}

/**
 * Seamless wavy edge Y coordinate (wraps horizontally on x=0..15).
 */
function waveEdgeY(x, baseY, amp = 1.4, phase = 0) {
  return baseY + Math.sin(((x + phase) / 16) * Math.PI * 2) * amp;
}

// ---------------------------------------------------------------------------
// Surface Builders (Pure Ground / Water / Path Surfaces — Zero Props)
// ---------------------------------------------------------------------------

function drawWaterSurface(t, baseColor, lightColor, darkColor, seed, foamColor = null) {
  t.fillRect(0, 0, 16, 16, baseColor);
  forEachPx(t, (x, y) => {
    const n = periodicNoise(x, y, 4, seed);
    const wave = Math.sin(((x + y * 0.5) / 16) * Math.PI * 2 + seed);
    if (n > 0.72 && wave > 0.25) {
      t.setPx(x, y, lightColor);
    } else if (n < 0.24 && wave < -0.2) {
      t.setPx(x, y, darkColor);
    }
  });
  // Crisp 2-3px horizontal pixel-art wave glints
  const glints = [
    [2 + (seed % 3), 3],
    [9 + (seed % 2), 10],
    [5, 14 - (seed % 2)],
  ];
  for (const [gx, gy] of glints) {
    t.setPx(gx % 16, gy % 16, lightColor);
    t.setPx((gx + 1) % 16, gy % 16, foamColor || lightColor);
    if (seed % 2 === 0) {
      t.setPx((gx + 2) % 16, gy % 16, lightColor);
    }
  }
}

function drawSurfFrame(t, frameIndex) {
  // Smooth coastal surf zone: soft surfGreen & turquoiseGuriri undulating bands
  const phase = (frameIndex / 3) * Math.PI * 2;
  forEachPx(t, (x, y) => {
    const wave = Math.sin((y / 16) * Math.PI * 2 + phase) * 1.4;
    const n = periodicNoise(x, y, 4, 20 + frameIndex * 7);
    const band = x + wave + (n - 0.5) * 1.6;
    if (band > 10.5) {
      t.setPx(x, y, C.turquoiseGuriri);
    } else if (band > 6.5) {
      t.setPx(x, y, C.surfGreen);
    } else {
      t.setPx(x, y, n > 0.72 ? C.turquoiseGuriri : C.surfGreen);
    }
  });

  // Gentle organic coastal seaFoam wisps (1px curved ripples, zero harsh zigzags)
  const shift = frameIndex === 0 ? 0 : frameIndex === 1 ? -1 : 1;
  for (let y = 0; y < 16; y++) {
    const primaryX = Math.round(5.5 + shift + Math.sin(((y + frameIndex * 2) / 16) * Math.PI * 2) * 1.2);
    const wisp = (y + frameIndex * 3) % 5;
    if (wisp !== 0) {
      t.setPx((primaryX + 16) % 16, y, C.seaFoam);
    }
    if (y % 4 === frameIndex % 4) {
      const secX = Math.round(11.5 - shift * 0.5 + Math.cos((y / 16) * Math.PI * 2) * 1.0);
      t.setPx((secX + 16) % 16, y, C.seaFoam);
      t.setPx((secX + 17) % 16, y, C.surfGreen);
    }
  }
}

function drawGoldenSand(t, variant) {
  t.fillRect(0, 0, 16, 16, C.goldenSand);
  forEachPx(t, (x, y) => {
    const n = periodicNoise(x, y, 4, 100 + variant * 17);
    if (n > 0.72) {
      t.setPx(x, y, C.duneLight);
    } else if (n < 0.2) {
      t.setPx(x, y, C.wetSand);
    }
  });
  // Organic soft wind ripples (no repetitive dot grid)
  if (variant === 1) {
    t.drawLine(3, 5, 6, 5, C.duneLight);
    t.drawLine(9, 11, 12, 11, C.wetSand);
    t.setPx(10, 12, C.sandShadow);
  } else if (variant === 2) {
    t.drawLine(4, 3, 7, 3, C.wetSand);
    t.setPx(6, 4, C.duneLight);
    t.drawLine(8, 13, 11, 13, C.duneLight);
  } else {
    t.setPx(5, 7, C.duneLight);
    t.setPx(6, 7, C.duneLight);
    t.setPx(11, 4, C.wetSand);
  }
}

function drawDuneSand(t, variant) {
  t.fillRect(0, 0, 16, 16, C.duneLight);
  forEachPx(t, (x, y) => {
    const n = periodicNoise(x, y, 4, 200 + variant * 29);
    const fine = hash2d(x, y, 240 + variant);
    if (n < 0.20 || (n < 0.34 && fine < 0.25)) {
      t.setPx(x, y, C.goldenSand);
    }
  });
  // Very gentle 1-2px horizontal wind ripples inside tile bounds (zero checkerboard)
  if (variant === 0) {
    t.setPx(4, 5, C.goldenSand);
    t.setPx(5, 5, C.goldenSand);
    t.setPx(10, 11, C.goldenSand);
    t.setPx(11, 11, C.goldenSand);
  } else {
    t.setPx(6, 4, C.goldenSand);
    t.setPx(7, 4, C.goldenSand);
    t.setPx(9, 12, C.goldenSand);
    t.setPx(10, 12, C.goldenSand);
  }
}

function drawWetSand(t, variant) {
  t.fillRect(0, 0, 16, 16, C.wetSand);
  forEachPx(t, (x, y) => {
    const n = periodicNoise(x, y, 4, 300 + variant * 13);
    if (n > 0.74) {
      t.setPx(x, y, C.goldenSand);
    } else if (n < 0.25) {
      t.setPx(x, y, C.sandShadow);
    }
  });
  // Subtle tide moisture streaks
  const yOff = variant * 3;
  t.drawLine(2, (4 + yOff) % 16, 4, (6 + yOff) % 16, C.sandShadow);
  t.drawLine(10, (10 + yOff) % 16, 12, (12 + yOff) % 16, C.sandShadow);
}

function drawRestingaGround(t, variant) {
  // Continuous organic restinga groundcover — zero checkerboard!
  t.fillRect(0, 0, 16, 16, C.restingaAlive);
  forEachPx(t, (x, y) => {
    const n = periodicNoise(x, y, 4, 400 + variant * 31);
    const fine = hash2d(x, y, 450 + variant);
    if (n < 0.30) {
      t.setPx(x, y, C.coconutLeaf);
    } else if (n > 0.74) {
      t.setPx(x, y, C.guririPalm);
    } else if (fine > 0.93) {
      t.setPx(x, y, C.palmHighlight);
    }
  });

  // Soft interior sandy pocket & organic leaf tuft (kept inside tile bounds so borders stay seamless)
  if (variant === 0) {
    t.fillRect(4, 10, 3, 2, C.goldenSand);
    t.setPx(5, 9, C.duneLight);
    t.setPx(11, 4, C.palmHighlight);
    t.setPx(12, 5, C.guririPalm);
  } else if (variant === 1) {
    t.fillRect(9, 6, 3, 2, C.goldenSand);
    t.setPx(10, 7, C.wetSand);
    t.setPx(4, 4, C.palmHighlight);
    t.setPx(5, 3, C.guririPalm);
    t.setPx(3, 12, C.coconutLeaf);
  } else {
    t.setPx(6, 5, C.palmHighlight);
    t.setPx(7, 4, C.guririPalm);
    t.fillRect(5, 11, 2, 1, C.goldenSand);
    t.setPx(11, 10, C.coconutLeaf);
    t.setPx(12, 9, C.palmHighlight);
  }
}

function drawGrassGround(t, variant) {
  t.fillRect(0, 0, 16, 16, C.restingaAlive);
  forEachPx(t, (x, y) => {
    const n = periodicNoise(x, y, 4, 500 + variant * 19);
    if (n < 0.25) {
      t.setPx(x, y, C.coconutLeaf);
    } else if (n > 0.78) {
      t.setPx(x, y, C.guririPalm);
    }
  });
  // Stardew-style subtle 3px grass blade clusters (interior only, seamless)
  const clusters =
    variant === 0
      ? [[4, 5], [11, 11]]
      : variant === 1
        ? [[9, 4], [4, 12]]
        : [[6, 8], [12, 4]];
  for (const [cx, cy] of clusters) {
    t.setPx(cx, cy, C.coconutLeaf);
    t.setPx(cx - 1, cy - 1, C.guririPalm);
    t.setPx(cx + 1, cy - 1, C.palmHighlight);
  }
}

function drawDirtSurface(t, x, y, seed = 600) {
  const n = periodicNoise(x, y, 4, seed);
  const fine = hash2d(x, y, seed + 5);
  if (n < 0.24) return C.sandShadow;
  if (n > 0.76 || fine > 0.92) return C.goldenSand;
  return C.wetSand;
}

function drawDirtPathTile(t, maskN, maskS, maskW, maskE) {
  // Base grass around path
  drawGrassGround(t, 0);
  // Paint organic dirt corridor inside mask directions (path width ~8px centered at 4..11)
  forEachPx(t, (x, y) => {
    const jitter = (hash2d(x, y, 610) - 0.5) * 0.8;
    const inCenter = x >= 4 && x <= 11 && y >= 4 && y <= 11;
    const inN = maskN && y < 4 && x >= 4 && x <= 11;
    const inS = maskS && y > 11 && x >= 4 && x <= 11;
    const inW = maskW && x < 4 && y >= 4 && y <= 11;
    const inE = maskE && x > 11 && y >= 4 && y <= 11;
    if (inCenter || inN || inS || inW || inE) {
      // Soft rounded edge at outer path border
      const distEdge =
        Math.min(
          maskW ? 9 : x - 4,
          maskE ? 9 : 11 - x,
          maskN ? 9 : y - 4,
          maskS ? 9 : 11 - y,
        ) + jitter;
      if (distEdge >= 0.4) {
        t.setPx(x, y, drawDirtSurface(t, x, y));
      } else if (distEdge >= -0.3) {
        t.setPx(x, y, C.sandShadow);
      }
    }
  });
}

function drawChevronBoardwalk(t, variant) {
  // Seamless 16x16 chevron pattern (repeats cleanly horizontally & vertically)
  forEachPx(t, (x, y) => {
    const dx = x < 8 ? x : 15 - x;
    const band = (dx + y) % 8;
    if (band < 4) {
      t.setPx(x, y, band === 0 ? C.wallShadow : C.boardwalkGrey);
    } else {
      t.setPx(x, y, band === 4 ? C.wallShadow : C.limeWhite);
    }
  });
  // Subtle joint speckle on variant 1 without breaking chevron alignment
  if (variant === 1) {
    t.setPx(3, 6, C.wallShadow);
    t.setPx(12, 13, C.wallShadow);
  }
}

function drawAsphaltBase(t, x, y) {
  const n = hash2d(x, y, 700);
  if (n < 0.14) return C.asphaltShadow;
  return C.asphaltGraphite;
}

// ---------------------------------------------------------------------------
// Complete 80-Tile Generator (Rows 0..4 of 16x8 = 256x128)
// ---------------------------------------------------------------------------

export function generateTerrain(assetsDir) {
  const sheet = createCanvas(256, 128);
  const tiles = new Array(80);

  // --- Row 0 (0..15): Water, Surf, Rivers, Barra Blend, Sandbar ---
  tiles[TILE_IDS.OCEAN_DEEP_0] = makeTile((t) =>
    drawWaterSurface(t, C.oceanDeep, C.oceanMid, C.nightSky, 10),
  );
  tiles[TILE_IDS.OCEAN_DEEP_1] = makeTile((t) =>
    drawWaterSurface(t, C.oceanDeep, C.oceanMid, C.nightSky, 23),
  );
  tiles[TILE_IDS.SURF_0] = makeTile((t) => drawSurfFrame(t, 0));
  tiles[TILE_IDS.SURF_1] = makeTile((t) => drawSurfFrame(t, 1));
  tiles[TILE_IDS.SURF_2] = makeTile((t) => drawSurfFrame(t, 2));
  tiles[TILE_IDS.OCEAN_MID_0] = makeTile((t) =>
    drawWaterSurface(t, C.oceanMid, C.turquoiseGuriri, C.oceanDeep, 31),
  );
  tiles[TILE_IDS.OCEAN_MID_1] = makeTile((t) =>
    drawWaterSurface(t, C.oceanMid, C.turquoiseGuriri, C.oceanDeep, 44),
  );
  tiles[TILE_IDS.SHALLOWS_0] = makeTile((t) =>
    drawWaterSurface(t, C.turquoiseGuriri, C.surfGreen, C.oceanMid, 52, C.seaFoam),
  );
  tiles[TILE_IDS.SHALLOWS_1] = makeTile((t) =>
    drawWaterSurface(t, C.turquoiseGuriri, C.surfGreen, C.oceanMid, 67, C.seaFoam),
  );
  tiles[TILE_IDS.RIVER_MARIRICU_0] = makeTile((t) =>
    drawWaterSurface(t, C.amberMariricu, C.wetSand, C.riverShadow, 71),
  );
  tiles[TILE_IDS.RIVER_MARIRICU_1] = makeTile((t) =>
    drawWaterSurface(t, C.amberMariricu, C.wetSand, C.riverShadow, 83),
  );
  tiles[TILE_IDS.RIVER_CRICARE_0] = makeTile((t) =>
    drawWaterSurface(t, C.oliveCricare, C.sandShadow, C.riverShadow, 91),
  );
  tiles[TILE_IDS.RIVER_CRICARE_1] = makeTile((t) =>
    drawWaterSurface(t, C.oliveCricare, C.sandShadow, C.riverShadow, 103),
  );
  tiles[TILE_IDS.BARRA_BLEND_0] = makeTile((t) => {
    // Seamless brackish estuarine water mixing amberMariricu, oceanMid & turquoiseGuriri
    forEachPx(t, (x, y) => {
      const n = periodicNoise(x, y, 4, 111);
      const ripple = Math.sin(((y * 2 + Math.sin((x / 16) * Math.PI * 2)) / 16) * Math.PI * 2);
      const mix = n + ripple * 0.14;
      if (mix < 0.34) {
        t.setPx(x, y, C.amberMariricu);
      } else if (mix < 0.56) {
        t.setPx(x, y, C.oliveCricare);
      } else if (mix < 0.78) {
        t.setPx(x, y, C.oceanMid);
      } else {
        t.setPx(x, y, C.turquoiseGuriri);
      }
    });
    t.drawLine(3, 4, 5, 4, C.turquoiseGuriri);
    t.drawLine(9, 11, 11, 11, C.surfGreen);
  });
  tiles[TILE_IDS.BARRA_BLEND_1] = makeTile((t) => {
    // Seamless brackish variant with gentle horizontal estuarine ripples
    forEachPx(t, (x, y) => {
      const n = periodicNoise(x, y, 4, 127);
      const ripple = Math.cos(((y * 2 + Math.cos((x / 16) * Math.PI * 2)) / 16) * Math.PI * 2);
      const mix = n + ripple * 0.14;
      if (mix < 0.32) {
        t.setPx(x, y, C.amberMariricu);
      } else if (mix < 0.52) {
        t.setPx(x, y, C.oliveCricare);
      } else if (mix < 0.76) {
        t.setPx(x, y, C.turquoiseGuriri);
      } else {
        t.setPx(x, y, C.oceanMid);
      }
    });
    t.drawLine(5, 6, 7, 6, C.surfGreen);
    t.drawLine(10, 12, 12, 12, C.turquoiseGuriri);
  });
  tiles[TILE_IDS.SHALLOW_SANDBAR] = makeTile((t) => {
    // Gentle seamless shallow sandbar (wetSand with soft surfGreen/turquoiseGuriri ripples)
    t.fillRect(0, 0, 16, 16, C.wetSand);
    forEachPx(t, (x, y) => {
      const n = periodicNoise(x, y, 4, 140);
      const ripple = Math.sin((y / 16) * Math.PI * 4) * 0.08;
      const v = n + ripple;
      if (v > 0.76) {
        t.setPx(x, y, C.surfGreen);
      } else if (v > 0.65) {
        t.setPx(x, y, C.turquoiseGuriri);
      } else if (v < 0.24) {
        t.setPx(x, y, C.goldenSand);
      }
    });
    t.drawLine(4, 5, 6, 5, C.surfGreen);
    t.setPx(5, 4, C.turquoiseGuriri);
    t.drawLine(9, 11, 11, 11, C.surfGreen);
    t.setPx(10, 10, C.turquoiseGuriri);
  });

  // --- Row 1 (16..31): Sand, Dunes, Wet Sand & Transitions ---
  tiles[TILE_IDS.SAND_GOLDEN_0] = makeTile((t) => drawGoldenSand(t, 0));
  tiles[TILE_IDS.SAND_GOLDEN_1] = makeTile((t) => drawGoldenSand(t, 1));
  tiles[TILE_IDS.SAND_GOLDEN_2] = makeTile((t) => drawGoldenSand(t, 2));
  tiles[TILE_IDS.SAND_DUNE_0] = makeTile((t) => drawDuneSand(t, 0));
  tiles[TILE_IDS.SAND_DUNE_1] = makeTile((t) => drawDuneSand(t, 1));
  tiles[TILE_IDS.SAND_WET_0] = makeTile((t) => drawWetSand(t, 0));
  tiles[TILE_IDS.SAND_WET_1] = makeTile((t) => drawWetSand(t, 1));

  tiles[TILE_IDS.TRANS_SAND_TO_WET_E] = makeTile((t) => {
    drawWetSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 7.5, 1.5, 2);
      if (x < edge - 1) {
        t.setPx(x, y, C.goldenSand);
      } else if (x < edge + 0.5) {
        t.setPx(x, y, C.duneLight);
      }
    });
  });

  tiles[TILE_IDS.TRANS_WET_TO_SURF_E] = makeTile((t) => {
    drawWetSand(t, 1);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 8.0, 1.4, 5);
      if (x > edge + 1.4) {
        t.setPx(x, y, C.surfGreen);
      } else if (x >= edge - 0.3) {
        t.setPx(x, y, C.seaFoam);
      }
    });
  });

  tiles[TILE_IDS.TRANS_SAND_TO_DUNE_N] = makeTile((t) => {
    drawGoldenSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 7.5, 1.3, 1);
      if (y < edge) t.setPx(x, y, C.duneLight);
    });
  });

  tiles[TILE_IDS.TRANS_SAND_TO_DUNE_S] = makeTile((t) => {
    drawGoldenSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 8.0, 1.3, 4);
      if (y > edge) t.setPx(x, y, C.duneLight);
    });
  });

  tiles[TILE_IDS.TRANS_GRASS_TO_SAND_E] = makeTile((t) => {
    drawGoldenSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 8.0, 1.5, 0);
      if (x < edge - 0.8) {
        t.setPx(x, y, hash2d(x, y, 211) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (x < edge + 0.4) {
        t.setPx(x, y, C.guririPalm);
      }
    });
  });

  tiles[TILE_IDS.TRANS_GRASS_TO_SAND_W] = makeTile((t) => {
    drawGoldenSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 8.0, 1.5, 3);
      if (x > edge + 0.8) {
        t.setPx(x, y, hash2d(x, y, 212) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (x > edge - 0.4) {
        t.setPx(x, y, C.guririPalm);
      }
    });
  });

  tiles[TILE_IDS.TRANS_GRASS_TO_SAND_N] = makeTile((t) => {
    drawGoldenSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 8.0, 1.5, 2);
      if (y > edge + 0.8) {
        t.setPx(x, y, hash2d(x, y, 213) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (y > edge - 0.4) {
        t.setPx(x, y, C.guririPalm);
      }
    });
  });

  tiles[TILE_IDS.TRANS_GRASS_TO_SAND_S] = makeTile((t) => {
    drawGoldenSand(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 8.0, 1.5, 6);
      if (y < edge - 0.8) {
        t.setPx(x, y, hash2d(x, y, 214) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (y < edge + 0.4) {
        t.setPx(x, y, C.guririPalm);
      }
    });
  });

  tiles[TILE_IDS.SAND_SHELLS] = makeTile((t) => {
    drawGoldenSand(t, 0);
    // Tiny scattered pale shell flecks & one small spiral shell imprint (pure surface detail)
    t.drawPattern(4, 4, [
      '.LP.',
      'LPP.',
      '.S..',
    ], { L: C.limeWhite, P: C.parchmentLight, S: C.sandShadow, '.': null });
    t.setPx(11, 11, C.limeWhite);
    t.setPx(12, 11, C.blushCoral);
    t.setPx(11, 12, C.sandShadow);
  });

  // --- Row 2 (32..47): Restinga, Grass & Dirt Footpaths ---
  tiles[TILE_IDS.RESTINGA_0] = makeTile((t) => drawRestingaGround(t, 0));
  tiles[TILE_IDS.RESTINGA_1] = makeTile((t) => drawRestingaGround(t, 1));
  tiles[TILE_IDS.RESTINGA_2] = makeTile((t) => drawRestingaGround(t, 2));

  tiles[TILE_IDS.TRANS_RESTINGA_W] = makeTile((t) => {
    drawRestingaGround(t, 0);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 5.5, 1.4, 2);
      if (x < edge) {
        t.setPx(x, y, x < 2 ? C.duneLight : C.goldenSand);
      } else if (x < edge + 1.2) {
        t.setPx(x, y, C.guririPalm);
      }
    });
  });

  tiles[TILE_IDS.TRANS_RESTINGA_E] = makeTile((t) => {
    drawRestingaGround(t, 1);
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 10.5, 1.4, 4);
      if (x > edge) {
        t.setPx(x, y, x > 13 ? C.goldenSand : C.duneLight);
      } else if (x > edge - 1.2) {
        t.setPx(x, y, C.guririPalm);
      }
    });
  });

  tiles[TILE_IDS.GRASS_0] = makeTile((t) => drawGrassGround(t, 0));
  tiles[TILE_IDS.GRASS_1] = makeTile((t) => drawGrassGround(t, 1));
  tiles[TILE_IDS.GRASS_2] = makeTile((t) => drawGrassGround(t, 2));

  tiles[TILE_IDS.DIRT_V] = makeTile((t) => drawDirtPathTile(t, true, true, false, false));
  tiles[TILE_IDS.DIRT_H] = makeTile((t) => drawDirtPathTile(t, false, false, true, true));
  tiles[TILE_IDS.DIRT_CROSS] = makeTile((t) => {
    // Full-bleed seamless dirt courtyard/junction tile (zero interior grass seams)
    forEachPx(t, (x, y) => {
      t.setPx(x, y, drawDirtSurface(t, x, y, 600));
    });
    t.setPx(4, 5, C.goldenSand);
    t.setPx(5, 5, C.sandShadow);
    t.setPx(11, 10, C.goldenSand);
    t.setPx(10, 11, C.sandShadow);
  });
  tiles[TILE_IDS.DIRT_CORNER_NE] = makeTile((t) => drawDirtPathTile(t, true, false, false, true));
  tiles[TILE_IDS.DIRT_CORNER_NW] = makeTile((t) => drawDirtPathTile(t, true, false, true, false));
  tiles[TILE_IDS.DIRT_CORNER_SE] = makeTile((t) => drawDirtPathTile(t, false, true, false, true));
  tiles[TILE_IDS.DIRT_CORNER_SW] = makeTile((t) => drawDirtPathTile(t, false, true, true, false));
  tiles[TILE_IDS.DIRT_T_JUNCTION] = makeTile((t) => drawDirtPathTile(t, false, true, true, true));

  // --- Row 3 (48..63): Riverbanks, Mangrove Mud & Grass Flowers ---
  tiles[TILE_IDS.BANK_E] = makeTile((t) => {
    // Land left -> river right
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 8.5, 1.3, 1);
      if (x < edge - 1) {
        t.setPx(x, y, hash2d(x, y, 801) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (x < edge + 0.8) {
        t.setPx(x, y, C.barkShadow);
      } else if (x < edge + 1.8) {
        t.setPx(x, y, C.riverShadow);
      } else {
        t.setPx(x, y, C.amberMariricu);
      }
    });
  });

  tiles[TILE_IDS.BANK_W] = makeTile((t) => {
    // River left -> land right
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 7.5, 1.3, 3);
      if (x > edge + 1) {
        t.setPx(x, y, hash2d(x, y, 802) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (x > edge - 0.8) {
        t.setPx(x, y, C.barkShadow);
      } else if (x > edge - 1.8) {
        t.setPx(x, y, C.riverShadow);
      } else {
        t.setPx(x, y, C.amberMariricu);
      }
    });
  });

  tiles[TILE_IDS.BANK_N] = makeTile((t) => {
    // River top -> land bottom
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 7.5, 1.3, 2);
      if (y > edge + 1) {
        t.setPx(x, y, hash2d(x, y, 803) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (y > edge - 0.8) {
        t.setPx(x, y, C.barkShadow);
      } else if (y > edge - 1.8) {
        t.setPx(x, y, C.riverShadow);
      } else {
        t.setPx(x, y, C.amberMariricu);
      }
    });
  });

  tiles[TILE_IDS.BANK_S] = makeTile((t) => {
    // Land top -> river bottom
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 8.5, 1.3, 5);
      if (y < edge - 1) {
        t.setPx(x, y, hash2d(x, y, 804) < 0.25 ? C.coconutLeaf : C.restingaAlive);
      } else if (y < edge + 0.8) {
        t.setPx(x, y, C.barkShadow);
      } else if (y < edge + 1.8) {
        t.setPx(x, y, C.riverShadow);
      } else {
        t.setPx(x, y, C.amberMariricu);
      }
    });
  });

  const makeBankCorner = (riverN, riverW) =>
    makeTile((t) => {
      forEachPx(t, (x, y) => {
        const dx = riverW ? 15 - x : x;
        const dy = riverN ? 15 - y : y;
        const dist = Math.hypot(dx, dy);
        if (dist < 7.2) {
          t.setPx(x, y, hash2d(x, y, 810) < 0.25 ? C.coconutLeaf : C.restingaAlive);
        } else if (dist < 8.6) {
          t.setPx(x, y, C.barkShadow);
        } else if (dist < 9.8) {
          t.setPx(x, y, C.riverShadow);
        } else {
          t.setPx(x, y, C.amberMariricu);
        }
      });
    });

  tiles[TILE_IDS.BANK_CORNER_NW] = makeBankCorner(true, true);
  tiles[TILE_IDS.BANK_CORNER_NE] = makeBankCorner(true, false);
  tiles[TILE_IDS.BANK_CORNER_SW] = makeBankCorner(false, true);
  tiles[TILE_IDS.BANK_CORNER_SE] = makeBankCorner(false, false);

  tiles[TILE_IDS.SAND_BANK_E] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 8.5, 1.3, 1);
      if (x < edge - 1.2) t.setPx(x, y, C.goldenSand);
      else if (x < edge + 0.6) t.setPx(x, y, C.wetSand);
      else if (x < edge + 1.6) t.setPx(x, y, C.riverShadow);
      else t.setPx(x, y, C.amberMariricu);
    });
  });

  tiles[TILE_IDS.SAND_BANK_W] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      const edge = waveEdgeX(y, 7.5, 1.3, 4);
      if (x > edge + 1.2) t.setPx(x, y, C.goldenSand);
      else if (x > edge - 0.6) t.setPx(x, y, C.wetSand);
      else if (x > edge - 1.6) t.setPx(x, y, C.riverShadow);
      else t.setPx(x, y, C.amberMariricu);
    });
  });

  tiles[TILE_IDS.SAND_BANK_N] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 7.5, 1.3, 3);
      if (y > edge + 1.2) t.setPx(x, y, C.goldenSand);
      else if (y > edge - 0.6) t.setPx(x, y, C.wetSand);
      else if (y > edge - 1.6) t.setPx(x, y, C.riverShadow);
      else t.setPx(x, y, C.amberMariricu);
    });
  });

  tiles[TILE_IDS.SAND_BANK_S] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      const edge = waveEdgeY(x, 8.5, 1.3, 6);
      if (y < edge - 1.2) t.setPx(x, y, C.goldenSand);
      else if (y < edge + 0.6) t.setPx(x, y, C.wetSand);
      else if (y < edge + 1.6) t.setPx(x, y, C.riverShadow);
      else t.setPx(x, y, C.amberMariricu);
    });
  });

  tiles[TILE_IDS.MANGROVE_MUD_0] = makeTile((t) => {
    t.fillRect(0, 0, 16, 16, C.riverShadow);
    forEachPx(t, (x, y) => {
      const n = periodicNoise(x, y, 4, 850);
      if (n > 0.72) t.setPx(x, y, C.oliveCricare);
      else if (n < 0.22) t.setPx(x, y, C.barkShadow);
    });
    t.drawLine(4, 11, 7, 11, C.amberMariricu);
  });

  tiles[TILE_IDS.MANGROVE_MUD_1] = makeTile((t) => {
    t.fillRect(0, 0, 16, 16, C.riverShadow);
    forEachPx(t, (x, y) => {
      const n = periodicNoise(x, y, 4, 863);
      if (n > 0.68) t.setPx(x, y, C.amberMariricu);
      else if (n < 0.24) t.setPx(x, y, C.barkShadow);
    });
    t.fillRect(9, 4, 3, 2, C.oliveCricare);
  });

  tiles[TILE_IDS.GRASS_FLOWER_0] = makeTile((t) => {
    drawGrassGround(t, 0);
    t.setPx(4, 5, C.goldAchievement);
    t.setPx(5, 5, C.limeWhite);
    t.setPx(4, 6, C.coconutLeaf);
    t.setPx(11, 10, C.limeWhite);
    t.setPx(12, 10, C.goldAchievement);
    t.setPx(11, 11, C.coconutLeaf);
  });

  tiles[TILE_IDS.GRASS_FLOWER_1] = makeTile((t) => {
    drawGrassGround(t, 1);
    t.setPx(5, 10, C.blushCoral);
    t.setPx(6, 10, C.limeWhite);
    t.setPx(5, 11, C.coconutLeaf);
    t.setPx(10, 4, C.blushCoral);
    t.setPx(10, 5, C.coconutLeaf);
  });

  // --- Row 4 (64..79): Asphalt, Bike Lane, Chevron Boardwalk, Plaza, Decks, Walkways, Cobble ---
  tiles[TILE_IDS.ASPHALT_V] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      if (x === 0 || x === 15) t.setPx(x, y, C.asphaltShadow);
      else if (x === 1 || x === 14) t.setPx(x, y, C.boardwalkGrey);
      else t.setPx(x, y, drawAsphaltBase(t, x, y));
    });
    t.fillRect(7, 2, 2, 5, C.limeWhite);
    t.fillRect(7, 10, 2, 5, C.limeWhite);
  });

  tiles[TILE_IDS.ASPHALT_H] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      if (y === 0 || y === 15) t.setPx(x, y, C.asphaltShadow);
      else if (y === 1 || y === 14) t.setPx(x, y, C.boardwalkGrey);
      else t.setPx(x, y, drawAsphaltBase(t, x, y));
    });
    t.fillRect(2, 7, 5, 2, C.limeWhite);
    t.fillRect(10, 7, 5, 2, C.limeWhite);
  });

  tiles[TILE_IDS.ASPHALT_CROSS] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      t.setPx(x, y, drawAsphaltBase(t, x, y));
    });
    // Subtle corner curb dots & crosswalk ticks
    for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [15, 0], [14, 0], [15, 1], [0, 15], [1, 15], [0, 14], [15, 15], [14, 15], [15, 14]]) {
      t.setPx(cx, cy, C.boardwalkGrey);
    }
    t.fillRect(7, 2, 2, 2, C.limeWhite);
    t.fillRect(7, 12, 2, 2, C.limeWhite);
    t.fillRect(2, 7, 2, 2, C.limeWhite);
    t.fillRect(12, 7, 2, 2, C.limeWhite);
  });

  tiles[TILE_IDS.ASPHALT_CURVE_NE] = makeTile((t) => {
    // Connects North & East: top-right inside corner curb, bottom-left outside curb
    forEachPx(t, (x, y) => {
      const dist = Math.hypot(x - 15, y);
      if (dist < 2.2) {
        t.setPx(x, y, C.boardwalkGrey);
      } else if (dist > 14.5) {
        t.setPx(x, y, C.asphaltShadow);
      } else if (dist > 13.4) {
        t.setPx(x, y, C.boardwalkGrey);
      } else {
        t.setPx(x, y, drawAsphaltBase(t, x, y));
      }
    });
    t.fillRect(7, 2, 2, 3, C.limeWhite);
    t.fillRect(8, 5, 2, 2, C.limeWhite);
    t.fillRect(11, 7, 3, 2, C.limeWhite);
  });

  tiles[TILE_IDS.ASPHALT_CURVE_SE] = makeTile((t) => {
    // Connects South & East
    forEachPx(t, (x, y) => {
      const dist = Math.hypot(x - 15, y - 15);
      if (dist < 2.2) {
        t.setPx(x, y, C.boardwalkGrey);
      } else if (dist > 14.5) {
        t.setPx(x, y, C.asphaltShadow);
      } else if (dist > 13.4) {
        t.setPx(x, y, C.boardwalkGrey);
      } else {
        t.setPx(x, y, drawAsphaltBase(t, x, y));
      }
    });
    t.fillRect(7, 11, 2, 3, C.limeWhite);
    t.fillRect(8, 9, 2, 2, C.limeWhite);
    t.fillRect(11, 7, 3, 2, C.limeWhite);
  });

  tiles[TILE_IDS.ASPHALT_PLAIN] = makeTile((t) => {
    forEachPx(t, (x, y) => {
      t.setPx(x, y, drawAsphaltBase(t, x, y));
    });
  });

  tiles[TILE_IDS.BIKE_LANE_V] = makeTile((t) => {
    t.fillRect(0, 0, 16, 16, C.limeWhite);
    t.fillRect(0, 0, 1, 16, C.asphaltShadow);
    t.fillRect(1, 0, 1, 16, C.boardwalkGrey);
    t.fillRect(14, 0, 1, 16, C.boardwalkGrey);
    t.fillRect(15, 0, 1, 16, C.wallShadow);
    t.fillRect(7, 2, 2, 4, C.boardwalkGrey);
    t.fillRect(7, 10, 2, 4, C.boardwalkGrey);
  });

  tiles[TILE_IDS.BIKE_LANE_H] = makeTile((t) => {
    t.fillRect(0, 0, 16, 16, C.limeWhite);
    t.fillRect(0, 0, 16, 1, C.asphaltShadow);
    t.fillRect(0, 1, 16, 1, C.boardwalkGrey);
    t.fillRect(0, 14, 16, 1, C.boardwalkGrey);
    t.fillRect(0, 15, 16, 1, C.wallShadow);
    t.fillRect(2, 7, 4, 2, C.boardwalkGrey);
    t.fillRect(10, 7, 4, 2, C.boardwalkGrey);
  });

  tiles[TILE_IDS.CHEVRON_0] = makeTile((t) => drawChevronBoardwalk(t, 0));
  tiles[TILE_IDS.CHEVRON_1] = makeTile((t) => drawChevronBoardwalk(t, 1));

  tiles[TILE_IDS.PLAZA_CONCRETE] = makeTile((t) => {
    t.fillRect(0, 0, 16, 16, C.boardwalkGrey);
    t.drawLine(0, 0, 15, 0, C.wallShadow);
    t.drawLine(0, 0, 0, 15, C.wallShadow);
    t.drawLine(0, 8, 15, 8, C.wallShadow);
    t.drawLine(8, 0, 8, 15, C.wallShadow);
    t.setPx(3, 3, C.limeWhite);
    t.setPx(11, 11, C.limeWhite);
  });

  const drawWoodDeck = (t, offset) => {
    t.fillRect(0, 0, 16, 16, C.walkwayWood);
    for (let py = 0; py < 16; py += 4) {
      t.drawLine(0, py, 15, py, C.barkShadow);
      t.drawLine(0, py + 1, 15, py + 1, C.woodLight);
      const seamX = (py * 3 + offset) % 16;
      t.drawLine(seamX, py + 1, seamX, py + 3, C.barkShadow);
      t.setPx((seamX + 1) % 16, py + 2, C.woodTrunk);
    }
  };
  tiles[TILE_IDS.WOOD_DECK_0] = makeTile((t) => drawWoodDeck(t, 3));
  tiles[TILE_IDS.WOOD_DECK_1] = makeTile((t) => drawWoodDeck(t, 10));

  tiles[TILE_IDS.WALKWAY_H] = makeTile((t) => {
    // Transparent margins at y=0..1 and y=14..15 so restinga/sand peeks cleanly behind passarela
    t.fillRect(0, 2, 16, 12, C.walkwayWood);
    // Top wooden rail (lit)
    t.fillRect(0, 2, 16, 1, C.textDark);
    t.fillRect(0, 3, 16, 1, C.woodLight);
    t.fillRect(0, 4, 16, 1, C.barkShadow);
    // Vertical plank boards
    for (let px = 0; px < 16; px += 4) {
      t.drawLine(px, 5, px, 11, C.barkShadow);
      t.drawLine(px + 1, 5, px + 1, 11, C.parchmentShadow);
    }
    // Bottom wooden rail + shadow
    t.fillRect(0, 11, 16, 1, C.woodTrunk);
    t.fillRect(0, 12, 16, 1, C.barkShadow);
    t.fillRect(0, 13, 16, 1, C.textDark);
    // Post caps at x=2..3 & x=10..11
    t.fillRect(2, 2, 2, 2, C.woodTrunk);
    t.fillRect(10, 2, 2, 2, C.woodTrunk);
    t.fillRect(2, 11, 2, 2, C.woodTrunk);
    t.fillRect(10, 11, 2, 2, C.woodTrunk);
  });

  tiles[TILE_IDS.WALKWAY_V] = makeTile((t) => {
    // Transparent margins at x=0..1 and x=14..15
    t.fillRect(2, 0, 12, 16, C.walkwayWood);
    // Left rail
    t.fillRect(2, 0, 1, 16, C.textDark);
    t.fillRect(3, 0, 1, 16, C.woodLight);
    t.fillRect(4, 0, 1, 16, C.barkShadow);
    // Horizontal planks
    for (let py = 0; py < 16; py += 4) {
      t.drawLine(5, py, 11, py, C.barkShadow);
      t.drawLine(5, py + 1, 11, py + 1, C.parchmentShadow);
    }
    // Right rail
    t.fillRect(11, 0, 1, 16, C.woodTrunk);
    t.fillRect(12, 0, 1, 16, C.barkShadow);
    t.fillRect(13, 0, 1, 16, C.textDark);
    t.fillRect(2, 3, 2, 2, C.woodTrunk);
    t.fillRect(2, 11, 2, 2, C.woodTrunk);
    t.fillRect(11, 3, 2, 2, C.woodTrunk);
    t.fillRect(11, 11, 2, 2, C.woodTrunk);
  });

  tiles[TILE_IDS.COBBLE_TOWN] = makeTile((t) => {
    t.fillRect(0, 0, 16, 16, C.wallShadow);
    const stones = [
      [1, 1, 6, 4, C.boardwalkGrey],
      [8, 1, 7, 4, C.limeWhite],
      [0, 6, 4, 4, C.limeWhite],
      [5, 6, 6, 4, C.boardwalkGrey],
      [12, 6, 4, 4, C.boardwalkGrey],
      [1, 11, 7, 4, C.boardwalkGrey],
      [9, 11, 6, 4, C.limeWhite],
    ];
    for (const [sx, sy, sw, sh, col] of stones) {
      t.fillRect(sx, sy, sw, sh, col);
      t.drawLine(sx, sy, sx + sw - 1, sy, C.limeWhite);
      t.drawLine(sx, sy + sh - 1, sx + sw - 1, sy + sh - 1, C.asphaltGraphite);
    }
  });

  // Blit every tile into its 16x16 slot in the 16x8 atlas
  for (let id = 0; id < tiles.length; id++) {
    if (!tiles[id]) continue;
    const col = id % 16;
    const row = Math.floor(id / 16);
    sheet.blit(tiles[id], col * 16, row * 16, 0, 0, 16, 16, { alphaBlend: false });
  }

  quantizeToPalette(sheet, PALETTE_HEX);
  const outPath = path.join(assetsDir, 'tileset_guriri.png');
  savePng(outPath, sheet);
  return outPath;
}
