import path from 'node:path';
import {
  PALETTE,
  PALETTE_HEX,
  createCanvas,
  quantizeToPalette,
  savePng,
} from '../lib/png.mjs';

const C = PALETTE;

// ---------------------------------------------------------------------------
// Shared 3/4 Stardew Pixel-Art Architectural & Natural Helpers
// ---------------------------------------------------------------------------

function finalizeCanvas(cv, shadows = []) {
  cv.outlineSilhouette(C.textDark, { alphaThreshold: 200, diagonal: false });
  for (const s of shadows) {
    if (s.type === 'rect') {
      for (let py = s.y; py < s.y + s.h; py++) {
        for (let px = s.x; px < s.x + s.w; px++) {
          if (!cv.inBounds(px, py)) continue;
          if (cv.getPx(px, py)[3] > 0) continue;
          cv.setPx(px, py, C.textDark, s.alpha ?? 0x4c);
        }
      }
    } else {
      cv.addDropShadow(s.cx, s.cy, s.rx, s.ry, {
        color: C.textDark,
        alpha: s.alpha ?? 0x4c,
        underlayOnly: true,
      });
    }
  }
  quantizeToPalette(cv, PALETTE_HEX);
  return cv;
}

/**
 * Draw staggered 3/4 terracotta tile rows inside a rectangle.
 */
function drawTerracottaSurface(cv, x, y, w, h, options = {}) {
  const {
    base = C.terracottaTile,
    dark = C.terracottaDark,
    highlight = C.invertedOchre,
    shadeRight = true,
  } = options;
  for (let py = y; py < y + h; py++) {
    const row = py - y;
    for (let px = x; px < x + w; px++) {
      const col = px - x;
      let color = base;
      if (row === 0 || (col === 0 && row < h - 1)) {
        color = highlight;
      } else if (shadeRight && col >= w - Math.max(2, Math.floor(w * 0.22))) {
        color = dark;
      } else if (row % 4 === 3) {
        color = dark;
      } else if ((row % 4 === 1 || row % 4 === 2) && (col + (Math.floor(row / 4) % 2) * 2) % 4 === 0) {
        color = dark;
      }
      cv.setPx(px, py, color);
    }
  }
}

/**
 * Draw a 3/4 pitched gable roof (front-facing trapezoid/gable).
 */
function drawPitchedRoof(cv, x, y, w, h, options = {}) {
  const {
    base = C.terracottaTile,
    dark = C.terracottaDark,
    highlight = C.invertedOchre,
    eaveColor = C.textDark,
  } = options;
  for (let row = 0; row < h; row++) {
    const inset = Math.floor(((h - 1 - row) * Math.min(6, Math.floor(w * 0.16))) / Math.max(1, h - 1));
    const lx = x + inset;
    const rx = x + w - 1 - inset;
    for (let px = lx; px <= rx; px++) {
      const relX = px - lx;
      const span = rx - lx + 1;
      let color = base;
      if (row <= 1 || relX <= 1) {
        color = highlight;
      } else if (relX >= span - Math.max(3, Math.floor(span * 0.22))) {
        color = dark;
      } else if (row % 4 === 3) {
        color = dark;
      } else if ((px + Math.floor(row / 4) * 2) % 4 === 0 && row % 4 !== 0) {
        color = dark;
      }
      cv.setPx(px, y + row, color);
    }
  }
  cv.drawLine(x, y + h - 1, x + w - 1, y + h - 1, eaveColor);
}

/**
 * Draw horizontal wood planks with grain and nail accents.
 */
function drawWoodPlanks(cv, x, y, w, h, options = {}) {
  const {
    base = C.walkwayWood,
    light = C.woodLight,
    seam = C.woodTrunk,
    dark = C.barkShadow,
    plankHeight = 3,
  } = options;
  for (let row = 0; row < h; row++) {
    const py = y + row;
    const isSeam = row % plankHeight === plankHeight - 1;
    const isHighlight = row % plankHeight === 0;
    for (let col = 0; col < w; col++) {
      const px = x + col;
      let color = isSeam ? seam : isHighlight ? light : base;
      if (!isSeam && (col + Math.floor(row / plankHeight) * 5) % 11 === 0) {
        color = dark;
      }
      cv.setPx(px, py, color);
    }
  }
}

/**
 * Draw a pixel-art foliage cluster with top-left sunlight and bottom-right shade.
 */
function drawFoliageBlob(cv, cx, cy, rx, ry, palette = {}) {
  const {
    hi = C.palmHighlight,
    mid = C.restingaAlive,
    deep = C.coconutLeaf,
    shadow = C.pineBosque,
  } = palette;
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const nx = (px - cx) / Math.max(0.5, rx);
      const ny = (py - cy) / Math.max(0.5, ry);
      const d = nx * nx + ny * ny;
      if (d > 1.0) continue;
      let color = mid;
      if (nx + ny < -0.45) {
        color = hi;
      } else if (nx + ny > 0.55 || ny > 0.45) {
        color = shadow;
      } else if (nx > 0.15 || ny > 0.15) {
        color = deep;
      }
      cv.setPx(px, py, color);
    }
  }
}

/**
 * Draw a miniature coconut/guriri palm with curved trunk and radiating fronds.
 */
function drawMiniPalm(cv, baseX, baseY, height = 13, lean = 1) {
  for (let i = 0; i < height; i++) {
    const t = i / height;
    const tx = Math.round(baseX + Math.sin(t * Math.PI * 0.7) * lean);
    const ty = baseY - i;
    cv.setPx(tx, ty, C.woodTrunk);
    if (i % 2 === 0) cv.setPx(tx + 1, ty, C.barkShadow);
  }
  const topX = Math.round(baseX + Math.sin(0.7 * Math.PI) * lean);
  const topY = baseY - height;
  const fronds = [
    [-6, -2], [-5, 1], [-4, -4], [0, -5], [4, -4], [6, -1], [5, 2], [-2, 3], [2, 3],
  ];
  for (const [fx, fy] of fronds) {
    cv.drawLine(topX, topY, topX + fx, topY + fy, fx < 0 || fy < -2 ? C.guririPalm : C.coconutLeaf);
    cv.setPx(topX + Math.round(fx * 0.5), topY + Math.round(fy * 0.5) - 1, C.palmHighlight);
  }
  cv.fillRect(topX - 1, topY - 1, 3, 2, C.coconutLeaf);
  cv.setPx(topX, topY, C.palmHighlight);
}

function drawWindow(cv, x, y, w, h, frame = C.woodFrame, glass = C.oceanDeep) {
  cv.fillRect(x, y, w, h, frame);
  if (w > 2 && h > 2) {
    cv.fillRect(x + 1, y + 1, w - 2, h - 2, glass);
    cv.setPx(x + 1, y + 1, C.dangerWhiteLight);
    if (w >= 5 && h >= 5) {
      cv.setPx(x + 2, y + 2, C.seaFoam);
    }
  }
}

// ---------------------------------------------------------------------------
// 1. Farol São Mateus (64 x 112)
// ---------------------------------------------------------------------------
function drawFarol(outPath) {
  const cv = createCanvas(64, 112);

  // Back 2 concrete pillars (behind gap, higher y baseline in 3/4 view)
  const drawPillar = (x, y, w, h, lit) => {
    cv.fillRect(x, y, w, h, lit ? C.limeWhite : C.wallShadow);
    cv.fillRect(x + w - 1, y, 1, h, lit ? C.wallShadow : C.boardwalkGrey);
    cv.fillRect(x - 1, y + h - 2, w + 2, 2, lit ? C.boardwalkGrey : C.asphaltGraphite);
    cv.drawRectOutline(x, y, w, h, C.textDark, 1);
  };

  // Back pillars first
  drawPillar(16, 75, 4, 22, false);
  drawPillar(44, 75, 4, 22, false);

  // Under-deck shadow beam connecting pillars
  cv.fillRect(14, 74, 36, 4, C.wallShadow);
  cv.fillRect(14, 76, 36, 2, C.boardwalkGrey);
  cv.drawLine(14, 77, 49, 77, C.textDark);

  // Elevated square concrete platform (3/4 perspective slab)
  cv.fillRect(10, 64, 44, 11, C.limeWhite);
  cv.fillRect(10, 72, 44, 3, C.boardwalkGrey);
  cv.fillRect(46, 64, 8, 11, C.wallShadow);
  cv.fillRect(46, 72, 8, 3, C.asphaltGraphite);
  cv.drawRectOutline(10, 64, 44, 11, C.textDark, 1);

  // Subtle floor slab bevel lines
  cv.drawLine(12, 66, 51, 66, C.wallShadow);
  cv.drawLine(12, 71, 51, 71, C.wallShadow);

  // Front 2 concrete pillars (extending lower for 3/4 elevation & clear open gap)
  drawPillar(12, 75, 5, 31, true);
  drawPillar(47, 75, 5, 31, false);

  // Platform safety railing posts
  for (let rx = 12; rx <= 52; rx += 6) {
    cv.fillRect(rx, 60, 1, 4, C.asphaltGraphite);
  }
  cv.drawLine(11, 61, 52, 61, C.boardwalkGrey);
  cv.drawLine(11, 60, 52, 60, C.textDark);

  // Cylindrical red-and-white striped tower (y=22..69)
  const towerTop = 22;
  const towerBot = 69;
  for (let py = towerTop; py <= towerBot; py++) {
    const t = (py - towerTop) / (towerBot - towerTop);
    const halfW = 6.5 + t * 4.0;
    const x0 = Math.round(31.5 - halfW);
    const x1 = Math.round(31.5 + halfW);

    for (let px = x0; px <= x1; px++) {
      const nx = (px - 31.5) / halfW; // -1..1
      // Slight 3/4 cylindrical curve on stripe boundaries
      const curve = Math.round((1 - nx * nx) * 1.4);
      const stripeIdx = Math.floor((py - towerTop + curve) / 8);
      const isRed = stripeIdx % 2 === 0;

      let color;
      if (isRed) {
        if (nx < -0.55) color = C.blushCoral;
        else if (nx < 0.25) color = C.lighthouseRed;
        else if (nx < 0.65) color = C.terracottaDark;
        else color = C.pillarWine;
      } else {
        if (nx < 0.15) color = C.limeWhite;
        else if (nx < 0.6) color = C.wallShadow;
        else color = C.boardwalkGrey;
      }
      cv.setPx(px, py, color);
    }
    cv.setPx(x0 - 1, py, C.textDark);
    cv.setPx(x1 + 1, py, C.textDark);
  }

  // Maintenance door at tower base & slit windows
  cv.fillRect(29, 61, 5, 9, C.asphaltShadow);
  cv.fillRect(30, 62, 3, 7, C.asphaltGraphite);
  cv.drawRectOutline(29, 61, 5, 9, C.textDark, 1);
  cv.drawLine(21, 70, 42, 70, C.textDark);
  cv.fillRect(31, 35, 2, 4, C.asphaltShadow);
  cv.fillRect(31, 49, 2, 4, C.asphaltShadow);

  // Upper gallery balcony
  cv.fillRect(22, 18, 20, 4, C.limeWhite);
  cv.fillRect(22, 20, 20, 2, C.boardwalkGrey);
  cv.drawRectOutline(22, 18, 20, 4, C.textDark, 1);
  for (let rx = 23; rx <= 40; rx += 3) {
    cv.fillRect(rx, 15, 1, 3, C.asphaltGraphite);
  }
  cv.drawLine(22, 15, 41, 15, C.textDark);

  // Amber beacon glass lantern room
  cv.fillRect(25, 10, 14, 8, C.safeAmberLight);
  cv.fillRect(26, 11, 5, 5, C.dangerWhiteLight);
  cv.fillRect(35, 11, 3, 6, C.goldAchievement);
  cv.drawRectOutline(25, 10, 14, 8, C.textDark, 1);
  cv.fillRect(29, 10, 1, 8, C.asphaltShadow);
  cv.fillRect(34, 10, 1, 8, C.asphaltShadow);

  // Red lantern dome & finial
  for (let py = 4; py <= 9; py++) {
    const t = (py - 4) / 5;
    const hw = 1 + t * 6;
    const lx = Math.round(31.5 - hw);
    const rx = Math.round(31.5 + hw);
    for (let px = lx; px <= rx; px++) {
      const nx = (px - 31.5) / hw;
      cv.setPx(px, py, nx < -0.2 ? C.blushCoral : nx < 0.45 ? C.lighthouseRed : C.pillarWine);
    }
  }
  cv.fillRect(31, 2, 2, 2, C.asphaltGraphite);

  // Shadow under the elevated 4-pillar platform (inside the open gap!)
  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 32, cy: 102, rx: 18, ry: 5, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 2. Meleiras Houses (96 x 48, 2 frames of 48 x 48) + Dock (32 x 32)
// ---------------------------------------------------------------------------
function drawMeleirasHouseFrame(variant) {
  const cv = createCanvas(48, 48);

  if (variant === 0) {
    // Frame 0: Classic riverside lime-white cottage with front terracotta roof
    cv.fillRect(7, 39, 34, 4, C.boardwalkGrey);
    cv.fillRect(35, 39, 6, 4, C.wallShadow);
    cv.drawRectOutline(7, 39, 34, 4, C.textDark, 1);

    // Walls
    cv.fillRect(8, 23, 32, 17, C.limeWhite);
    cv.fillRect(33, 23, 7, 17, C.wallShadow);
    cv.fillRect(8, 23, 32, 2, C.wallShadow);
    cv.drawRectOutline(8, 23, 32, 17, C.textDark, 1);

    // Door & Window
    cv.fillRect(13, 29, 7, 11, C.woodFrame);
    cv.fillRect(14, 30, 5, 9, C.woodLight);
    cv.setPx(18, 35, C.goldAchievement);
    cv.drawRectOutline(13, 29, 7, 11, C.textDark, 1);

    drawWindow(cv, 25, 27, 7, 6, C.portalBlue, C.oceanDeep);
    cv.drawRectOutline(25, 27, 7, 6, C.textDark, 1);
    // Flower box
    cv.fillRect(24, 33, 9, 2, C.woodTrunk);
    cv.fillRect(25, 32, 7, 1, C.restingaAlive);
    cv.setPx(26, 32, C.blushCoral);
    cv.setPx(30, 32, C.goldAchievement);

    // Roof
    drawPitchedRoof(cv, 5, 9, 38, 15);
    cv.drawLine(5, 23, 42, 23, C.textDark);
  } else {
    // Frame 1: Riverside cottage with chimney & shaded side veranda
    cv.fillRect(5, 39, 38, 4, C.boardwalkGrey);
    cv.fillRect(37, 39, 6, 4, C.wallShadow);
    cv.drawRectOutline(5, 39, 38, 4, C.textDark, 1);

    // Chimney
    cv.fillRect(9, 7, 5, 9, C.terracottaDark);
    cv.fillRect(9, 7, 2, 8, C.terracottaTile);
    cv.drawRectOutline(9, 7, 5, 9, C.textDark, 1);

    // Walls
    cv.fillRect(6, 24, 36, 16, C.limeWhite);
    cv.fillRect(35, 24, 7, 16, C.wallShadow);
    cv.fillRect(6, 24, 36, 2, C.wallShadow);
    cv.drawRectOutline(6, 24, 36, 16, C.textDark, 1);

    // Left veranda post & bench
    cv.fillRect(8, 25, 2, 15, C.woodTrunk);
    cv.fillRect(10, 36, 8, 3, C.walkwayWood);

    // Window & Door
    drawWindow(cv, 13, 27, 7, 6, C.woodFrame, C.turquoiseGuriri);
    cv.drawRectOutline(13, 27, 7, 6, C.textDark, 1);

    cv.fillRect(27, 29, 7, 11, C.woodFrame);
    cv.fillRect(28, 30, 5, 9, C.woodLight);
    cv.setPx(29, 35, C.goldAchievement);
    cv.drawRectOutline(27, 29, 7, 11, C.textDark, 1);

    // Roof
    drawPitchedRoof(cv, 4, 11, 40, 14);
  }

  return finalizeCanvas(cv, [
    { type: 'ellipse', cx: 24, cy: 43, rx: 19, ry: 2.5, alpha: 0x4c },
  ]);
}

function drawMeleirasHouses(outPath) {
  const sheet = createCanvas(96, 48);
  sheet.blit(drawMeleirasHouseFrame(0), 0, 0);
  sheet.blit(drawMeleirasHouseFrame(1), 48, 0);
  quantizeToPalette(sheet, PALETTE_HEX);
  savePng(outPath, sheet);
}

function drawMeleirasDock(outPath) {
  const cv = createCanvas(32, 32);

  // Submerged wooden pilings
  for (const px of [4, 14, 24]) {
    cv.fillRect(px, 19, 3, 9, C.woodTrunk);
    cv.fillRect(px + 2, 19, 1, 9, C.barkShadow);
    cv.drawRectOutline(px, 19, 3, 9, C.textDark, 1);
    cv.drawLine(px - 1, 27, px + 3, 27, C.seaFoam);
  }

  // White wooden trapiche deck planks
  for (let row = 0; row < 10; row++) {
    const py = 10 + row;
    const isSeam = row % 3 === 2;
    for (let col = 0; col < 26; col++) {
      const px = 3 + col;
      cv.setPx(px, py, isSeam ? C.wallShadow : C.limeWhite);
    }
  }
  // Front edge beam
  cv.fillRect(3, 19, 26, 2, C.boardwalkGrey);
  cv.drawRectOutline(3, 10, 26, 11, C.textDark, 1);

  // Mooring bollards (left & right)
  for (const bx of [4, 25]) {
    cv.fillRect(bx, 8, 3, 5, C.limeWhite);
    cv.fillRect(bx + 2, 8, 1, 5, C.wallShadow);
    cv.drawRectOutline(bx, 8, 3, 5, C.textDark, 1);
  }

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 16, cy: 27, rx: 12, ry: 2.2, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 3. Base do Projeto TAMAR (160 x 96)
// ---------------------------------------------------------------------------
function drawTamar(outPath) {
  const cv = createCanvas(160, 96);

  // Continuous raised wooden boardwalk deck supporting museum & tanks
  drawWoodPlanks(cv, 6, 48, 146, 40, {
    base: C.walkwayWood,
    light: C.woodLight,
    seam: C.woodTrunk,
    dark: C.barkShadow,
    plankHeight: 3,
  });
  // Cut away top-right corner of deck behind upper tank for organic shape
  cv.clear(96, 48, 56, 4);
  cv.fillRect(6, 85, 146, 4, C.woodTrunk);
  cv.drawRectOutline(6, 52, 146, 37, C.textDark, 1);
  cv.drawRectOutline(6, 48, 90, 40, C.textDark, 1);

  // Deck railing posts along bottom
  for (let rx = 10; rx <= 148; rx += 12) {
    if (rx >= 42 && rx <= 58) continue; // front deck stairs gap
    cv.fillRect(rx, 83, 2, 6, C.woodTrunk);
  }
  // Wooden front stairs
  cv.fillRect(43, 84, 14, 7, C.woodLight);
  cv.drawLine(43, 86, 56, 86, C.woodTrunk);
  cv.drawLine(43, 88, 56, 88, C.woodTrunk);
  cv.drawRectOutline(43, 84, 14, 7, C.textDark, 1);

  // Visitor center ochre & timber walls (x=10..88, y=24..57)
  cv.fillRect(10, 26, 78, 30, C.parchmentShadow);
  cv.fillRect(10, 26, 44, 28, C.parchmentLight);
  cv.fillRect(78, 26, 10, 30, C.walkwayWood);
  // Timber posts & beams
  for (const px of [10, 32, 64, 86]) {
    cv.fillRect(px, 26, 2, 30, C.woodTrunk);
  }
  cv.fillRect(10, 26, 78, 2, C.woodFrame);
  cv.drawRectOutline(10, 26, 78, 30, C.textDark, 1);

  // Museum double doors + windows
  cv.fillRect(43, 38, 12, 18, C.woodFrame);
  cv.fillRect(44, 39, 4, 16, C.turquoiseGuriri);
  cv.fillRect(50, 39, 4, 16, C.turquoiseGuriri);
  cv.setPx(45, 41, C.dangerWhiteLight);
  cv.setPx(51, 41, C.dangerWhiteLight);
  cv.drawRectOutline(43, 38, 12, 18, C.textDark, 1);

  drawWindow(cv, 16, 36, 12, 10, C.woodFrame, C.oceanMid);
  drawWindow(cv, 68, 36, 14, 10, C.woodFrame, C.oceanMid);

  // Main terracotta/timber gable roof (x=6..92, y=6..28)
  drawPitchedRoof(cv, 6, 8, 86, 20, {
    base: C.terracottaTile,
    dark: C.terracottaDark,
    highlight: C.invertedOchre,
  });

  // Green turtle emblem banner centered on facade/gable
  cv.fillRect(36, 17, 26, 14, C.parchmentLight);
  cv.drawRectOutline(36, 17, 26, 14, C.woodFrame, 1);
  cv.drawRectOutline(35, 16, 28, 16, C.textDark, 1);
  // Crisp sea turtle emblem inside banner
  cv.fillEllipse(49, 24, 5.2, 3.6, C.turtleGreen);
  cv.fillEllipse(49, 24, 3.2, 2.2, C.guririPalm);
  cv.fillRect(54, 23, 3, 2, C.turtleGreen); // head
  cv.fillRect(49, 19, 3, 2, C.coconutLeaf); // top flipper
  cv.fillRect(49, 27, 3, 2, C.coconutLeaf); // bottom flipper
  cv.fillRect(43, 20, 2, 2, C.coconutLeaf);
  cv.fillRect(43, 26, 2, 2, C.coconutLeaf);

  // Small shaded timber research booth on left deck (x=12..34, y=60..81)
  cv.fillRect(13, 66, 20, 14, C.parchmentShadow);
  cv.fillRect(13, 66, 20, 2, C.woodTrunk);
  cv.drawRectOutline(13, 66, 20, 14, C.textDark, 1);
  drawPitchedRoof(cv, 10, 58, 26, 9, {
    base: C.woodLight,
    dark: C.woodFrame,
    highlight: C.parchmentShadow,
  });
  drawWindow(cv, 17, 70, 12, 6, C.woodTrunk, C.turquoiseGuriri);

  // 2 Circular Turquoise Observation Tanks (right side of deck)
  const drawTank = (cx, cy) => {
    const rx = 23;
    const ry = 13;
    // Outer stone wall cylinder depth
    for (let dy = 0; dy <= 5; dy++) {
      cv.fillEllipse(cx, cy + dy, rx, ry, dy >= 3 ? C.boardwalkGrey : C.wallShadow);
    }
    // Top stone/white rim
    cv.fillEllipse(cx, cy, rx, ry, C.limeWhite);
    cv.drawEllipse(cx, cy, rx, ry, C.textDark, false);
    // Inner turquoise water pool
    cv.fillEllipse(cx, cy, rx - 4, ry - 3, C.turquoiseGuriri);
    cv.fillEllipse(cx + 1, cy + 1, rx - 8, ry - 5, C.oceanMid);
    cv.drawEllipse(cx, cy, rx - 4, ry - 3, C.portalBlueDark, false);
    // Specular water glints
    cv.drawLine(cx - 10, cy - 4, cx - 5, cy - 4, C.seaFoam);
    cv.drawLine(cx + 6, cy + 3, cx + 10, cy + 3, C.surfGreen);
    // Swimming baby/adult sea turtles inside tank
    cv.fillEllipse(cx - 4, cy + 1, 3, 2, C.turtleShell);
    cv.setPx(cx - 1, cy + 1, C.turtleGreen);
    cv.setPx(cx - 5, cy - 1, C.turtleGreen);
    cv.setPx(cx - 5, cy + 3, C.turtleGreen);

    cv.fillEllipse(cx + 7, cy - 3, 2.2, 1.5, C.turtleGreen);
    cv.setPx(cx + 9, cy - 3, C.guririPalm);
  };

  drawTank(124, 38);
  drawTank(124, 68);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 50, cy: 90, rx: 42, ry: 3, alpha: 0x4c },
    { type: 'ellipse', cx: 124, cy: 87, rx: 28, ry: 3.5, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 4. Guriri Beach Acqua Park (176 x 112)
// ---------------------------------------------------------------------------
function drawAcquaPark(outPath) {
  const cv = createCanvas(176, 112);

  // Park concrete courtyard inside blue perimeter wall
  cv.fillRect(8, 26, 160, 78, C.boardwalkGrey);
  cv.fillRect(8, 26, 160, 14, C.wallShadow);
  // Subtle paving tile lines
  for (let py = 32; py < 100; py += 8) {
    cv.drawLine(10, py, 164, py, C.wallShadow);
  }

  // Blue perimeter wall (portalBlue top + portalBlueDark face)
  // Back wall
  cv.fillRect(6, 22, 164, 7, C.portalBlue);
  cv.fillRect(6, 26, 164, 3, C.portalBlueDark);
  cv.drawRectOutline(6, 22, 164, 7, C.textDark, 1);
  // Left & Right walls
  cv.fillRect(6, 22, 5, 83, C.portalBlue);
  cv.fillRect(9, 22, 2, 83, C.portalBlueDark);
  cv.drawRectOutline(6, 22, 5, 83, C.textDark, 1);

  cv.fillRect(165, 22, 5, 83, C.portalBlue);
  cv.fillRect(168, 22, 2, 83, C.portalBlueDark);
  cv.drawRectOutline(165, 22, 5, 83, C.textDark, 1);

  // Front wall with entrance gate gap (x=24..44)
  cv.fillRect(6, 98, 18, 7, C.portalBlue);
  cv.fillRect(6, 102, 18, 3, C.portalBlueDark);
  cv.drawRectOutline(6, 98, 18, 7, C.textDark, 1);

  cv.fillRect(44, 98, 126, 7, C.portalBlue);
  cv.fillRect(44, 102, 126, 3, C.portalBlueDark);
  cv.drawRectOutline(44, 98, 126, 7, C.textDark, 1);

  // Entrance gate pillars
  cv.fillRect(22, 93, 4, 13, C.limeWhite);
  cv.drawRectOutline(22, 93, 4, 13, C.textDark, 1);
  cv.fillRect(42, 93, 4, 13, C.limeWhite);
  cv.drawRectOutline(42, 93, 4, 13, C.textDark, 1);

  // Large Turquoise Pool (left side, x=15..73, y=35..89)
  cv.fillRect(15, 35, 58, 54, C.limeWhite);
  cv.fillRect(16, 36, 56, 52, C.wallShadow);
  cv.fillRect(18, 38, 52, 48, C.turquoiseGuriri);
  cv.fillRect(22, 42, 44, 38, C.oceanMid);
  cv.drawRectOutline(15, 35, 58, 54, C.textDark, 1);
  cv.drawRectOutline(18, 38, 52, 48, C.portalBlueDark, 1);
  // Water ripples & lane markers
  cv.drawLine(24, 48, 38, 48, C.seaFoam);
  cv.drawLine(44, 62, 62, 62, C.surfGreen);
  cv.drawLine(26, 74, 40, 74, C.seaFoam);

  // Two cute poolside umbrellas
  const drawMiniUmbrella = (ux, uy, c1, c2) => {
    cv.fillEllipse(ux, uy, 5, 4, c1);
    cv.fillRect(ux - 1, uy - 3, 2, 6, C.limeWhite);
    cv.setPx(ux, uy - 4, c2);
    cv.drawEllipse(ux, uy, 5, 4, C.textDark, false);
  };
  drawMiniUmbrella(24, 33, C.lighthouseRed, C.limeWhite);
  drawMiniUmbrella(56, 33, C.goldAchievement, C.portalBlue);

  // Curved Stone Lazy-River Loop around Central Mini Palm Island (cx=114, cy=69)
  const lcx = 114;
  const lcy = 69;
  // Outer stone loop wall
  cv.fillEllipse(lcx, lcy, 37, 25, C.wallShadow);
  cv.fillEllipse(lcx, lcy - 1, 36, 24, C.boardwalkGrey);
  cv.drawEllipse(lcx, lcy, 37, 25, C.textDark, false);
  // Water channel
  cv.fillEllipse(lcx, lcy, 32, 20, C.turquoiseGuriri);
  cv.fillEllipse(lcx, lcy, 29, 17, C.oceanMid);
  cv.drawEllipse(lcx, lcy, 32, 20, C.portalBlueDark, false);
  // Current highlights
  cv.drawLine(92, 57, 102, 55, C.seaFoam);
  cv.drawLine(126, 82, 136, 79, C.seaFoam);
  cv.drawLine(88, 72, 90, 78, C.surfGreen);
  // Central mini palm island
  cv.fillEllipse(lcx, lcy, 15, 10, C.boardwalkGrey);
  cv.drawEllipse(lcx, lcy, 15, 10, C.textDark, false);
  cv.fillEllipse(lcx, lcy, 13, 8, C.goldenSand);
  cv.fillEllipse(lcx, lcy - 1, 10, 6, C.restingaAlive);
  drawMiniPalm(cv, lcx, lcy - 1, 11, 2);

  // Elevated Slide Tower (upper-right, x=134..162, y=5..50)
  // Support pillars
  for (const tx of [137, 157]) {
    cv.fillRect(tx, 26, 3, 24, C.woodTrunk);
    cv.drawRectOutline(tx, 26, 3, 24, C.textDark, 1);
  }
  // Tower deck
  cv.fillRect(134, 18, 28, 10, C.walkwayWood);
  cv.fillRect(134, 24, 28, 4, C.woodFrame);
  cv.drawRectOutline(134, 18, 28, 10, C.textDark, 1);
  // Tower pagoda roof
  drawPitchedRoof(cv, 132, 4, 32, 13, {
    base: C.terracottaTile,
    dark: C.terracottaDark,
    highlight: C.invertedOchre,
  });
  cv.drawRectOutline(132, 4, 32, 13, C.textDark, 1);

  // Secondary orange-gold slide on right side
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const sx = Math.round(154 + Math.sin(t * Math.PI) * 6);
    const sy = Math.round(24 + t * 28);
    cv.fillRect(sx - 2, sy, 5, 3, C.goldAchievement);
    cv.setPx(sx + 2, sy + 1, C.invertedOchre);
    cv.setPx(sx - 3, sy, C.textDark);
    cv.setPx(sx + 3, sy, C.textDark);
  }

  // Prominent Curved Red Waterslide (lighthouseRed) sweeping S-curve to pool/river!
  const steps = 72;
  const slidePts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let sx;
    if (t < 0.45) {
      const u = t / 0.45;
      sx = 142 - Math.sin(u * Math.PI * 0.65) * 32;
    } else {
      const u = (t - 0.45) / 0.55;
      sx = 113 + Math.sin(u * Math.PI) * 18 - u * 20;
    }
    const sy = 22 + t * 32;
    slidePts.push([Math.round(sx), Math.round(sy)]);
  }
  // Dark outline pass under the red flume so it pops cleanly over concrete & water
  for (const [ix, iy] of slidePts) {
    cv.fillEllipse(ix, iy, 5.1, 4.1, C.textDark);
  }
  for (const [ix, iy] of slidePts) {
    cv.fillEllipse(ix, iy, 4.0, 3.0, C.lighthouseRed);
    cv.fillRect(ix - 2, iy - 2, 2, 2, C.blushCoral);
    cv.fillRect(ix + 1, iy + 1, 2, 2, C.pillarWine);
  }
  // Splash foam where red slide enters water
  cv.fillEllipse(92, 55, 5, 3, C.seaFoam);
  cv.setPx(89, 53, C.seaFoam);
  cv.setPx(95, 53, C.seaFoam);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 88, cy: 106, rx: 80, ry: 3, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 5. Antigo Pórtico Azul: Pillars (96 x 64) + Overhead Arch (96 x 64)
// ---------------------------------------------------------------------------
function drawPorticoPillars(outPath) {
  const cv = createCanvas(96, 64);

  const drawSidePillar = (x) => {
    // Stepped stone footing
    cv.fillRect(x - 1, 52, 24, 7, C.boardwalkGrey);
    cv.fillRect(x + 17, 52, 6, 7, C.wallShadow);
    cv.drawRectOutline(x - 1, 52, 24, 7, C.textDark, 1);

    // Cream limeWhite main pillar shaft
    cv.fillRect(x + 1, 18, 20, 35, C.limeWhite);
    cv.fillRect(x + 16, 18, 5, 35, C.wallShadow);
    cv.drawRectOutline(x + 1, 18, 20, 35, C.textDark, 1);

    // Two distinct square cutouts (transparent inside + shaded inner bevel)
    for (const cy of [24, 38]) {
      cv.clear(x + 6, cy, 10, 9);
      cv.drawRectOutline(x + 6, cy, 10, 9, C.textDark, 1);
      cv.drawLine(x + 7, cy + 1, x + 14, cy + 1, C.wallShadow);
      cv.drawLine(x + 7, cy + 1, x + 7, cy + 7, C.wallShadow);
    }
  };

  drawSidePillar(7);   // Left pillar: x=6..29
  drawSidePillar(67);  // Right pillar: x=66..89
  // Center 32px road (x=32..63) remains 100% transparent!

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 18, cy: 60, rx: 12, ry: 2, alpha: 0x4c },
    { type: 'ellipse', cx: 78, cy: 60, rx: 12, ry: 2, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

function drawPorticoArch(outPath) {
  const cv = createCanvas(96, 64);

  // Overhead portalBlue arch spanning x=8..88
  for (let px = 8; px <= 88; px++) {
    const t = (px - 48) / 40; // -1..1
    const archTop = Math.round(10 + t * t * 9);
    const archBot = archTop + 8;
    cv.setPx(px, archTop - 1, C.textDark);
    for (let py = archTop; py <= archBot; py++) {
      let color = C.portalBlue;
      if (py === archTop) color = C.seaFoam;
      else if (py >= archBot - 2) color = C.portalBlueDark;
      cv.setPx(px, py, color);
    }
    cv.setPx(px, archBot + 1, C.textDark);
  }

  // Pillar cap collars (connecting cleanly at top of pillars)
  for (const cx of [7, 67]) {
    cv.fillRect(cx, 18, 22, 5, C.limeWhite);
    cv.fillRect(cx + 17, 18, 5, 5, C.wallShadow);
    cv.drawRectOutline(cx, 18, 22, 5, C.textDark, 1);
  }

  // Green sea-turtle sculpture (top-left of arch, x=16..38, y=4..17)
  cv.fillEllipse(27, 11, 6, 4, C.turtleShell);
  cv.fillEllipse(27, 10, 4, 2.5, C.turtleGreen);
  cv.fillRect(32, 9, 4, 3, C.guririPalm); // head
  cv.setPx(34, 10, C.textDark); // eye
  cv.fillRect(22, 13, 3, 3, C.guririPalm); // flipper
  cv.fillRect(28, 13, 3, 3, C.guririPalm);

  // Black-and-white orca sculpture (top-right of arch, x=56..80, y=2..17)
  cv.fillEllipse(68, 11, 9, 4, C.asphaltShadow);
  // Dorsal fin
  cv.fillRect(67, 4, 3, 4, C.asphaltShadow);
  cv.setPx(68, 3, C.asphaltShadow);
  // White belly, chin, and iconic oval eye patch
  cv.fillRect(61, 12, 9, 2, C.limeWhite);
  cv.fillRect(62, 9, 3, 2, C.limeWhite); // eye patch
  cv.fillRect(76, 10, 3, 3, C.asphaltShadow); // tail fluke
  cv.setPx(78, 9, C.asphaltShadow);
  cv.setPx(78, 13, C.asphaltShadow);

  finalizeCanvas(cv, []);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 6. Ponte ES-010 (128 x 48)
// ---------------------------------------------------------------------------
function drawPonte(outPath) {
  const cv = createCanvas(128, 48);

  // Under-bridge piers & shadow piers
  for (const px of [18, 48, 78, 106]) {
    cv.fillRect(px, 37, 6, 7, C.boardwalkGrey);
    cv.fillRect(px + 4, 37, 2, 7, C.wallShadow);
    cv.drawRectOutline(px, 37, 6, 7, C.textDark, 1);
  }

  // Main concrete deck underside lip
  cv.fillRect(2, 35, 124, 4, C.wallShadow);
  cv.fillRect(2, 37, 124, 2, C.asphaltGraphite);

  // Asphalt road surface (y=14..31)
  cv.fillRect(2, 14, 124, 18, C.asphaltGraphite);
  cv.fillRect(2, 14, 124, 2, C.asphaltShadow);
  cv.fillRect(2, 30, 124, 2, C.asphaltShadow);
  // Center dashed lane markings
  for (let dx = 6; dx < 120; dx += 12) {
    cv.fillRect(dx, 22, 6, 2, C.goldAchievement);
  }

  // Top & Bottom concrete parapets
  const drawParapet = (y) => {
    cv.fillRect(2, y, 124, 7, C.boardwalkGrey);
    cv.fillRect(2, y, 124, 2, C.limeWhite);
    cv.fillRect(2, y + 5, 124, 2, C.wallShadow);
    for (let px = 4; px <= 122; px += 16) {
      cv.fillRect(px, y - 1, 4, 8, C.limeWhite);
      cv.fillRect(px + 3, y - 1, 1, 8, C.wallShadow);
      cv.drawRectOutline(px, y - 1, 4, 8, C.textDark, 1);
    }
    cv.drawRectOutline(2, y, 124, 7, C.textDark, 1);
  };

  drawParapet(7);
  drawParapet(31);

  finalizeCanvas(cv, [
    { type: 'rect', x: 6, y: 40, w: 116, h: 4, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 7. Totem EU ❤️ GURIRI (80 x 32)
// ---------------------------------------------------------------------------
function drawTotem(outPath) {
  const cv = createCanvas(80, 32);

  // Wooden/stone plinth
  cv.fillRect(4, 22, 72, 6, C.boardwalkGrey);
  cv.fillRect(4, 25, 72, 3, C.walkwayWood);
  cv.drawLine(5, 22, 74, 22, C.limeWhite);
  cv.drawRectOutline(4, 22, 72, 6, C.textDark, 1);

  const drawGlyph = (ox, oy, rows, mainColor, shadeColor, hiColor = null) => {
    // 1px 3D right extrusion first
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        if (rows[r][c] !== '#') continue;
        cv.setPx(ox + c + 1, oy + r, shadeColor);
      }
    }
    // Front face
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const ch = rows[r][c];
        if (ch === '#') {
          cv.setPx(ox + c, oy + r, mainColor);
        } else if (ch === '+' && hiColor) {
          cv.setPx(ox + c, oy + r, hiColor);
        }
      }
    }
  };

  const E = [
    '#####',
    '##...',
    '####.',
    '##...',
    '##...',
    '#####',
  ];
  const U = [
    '##.##',
    '##.##',
    '##.##',
    '##.##',
    '##.##',
    '.###.',
  ];
  const R = [
    '####.',
    '##.##',
    '####.',
    '##.#.',
    '##.##',
    '##.##',
  ];
  const I = [
    '###',
    '.#.',
    '.#.',
    '.#.',
    '.#.',
    '###',
  ];
  const HEART = [
    '.++.##.',
    '+##+###',
    '#######',
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ];
  // Golden spiral sun G (8x8)
  const SUN_G = [
    '.++++++.',
    '+######.',
    '##..+...',
    '##..###.',
    '##.#..#.',
    '##..###.',
    '.######.',
    '..++++..',
  ];

  // EU (centered cleanly on plinth: span x=8..71)
  drawGlyph(8, 15, E, C.limeWhite, C.wallShadow);
  drawGlyph(14, 15, U, C.limeWhite, C.wallShadow);
  // Heart
  drawGlyph(21, 14, HEART, C.lighthouseRed, C.pillarWine, C.blushCoral);
  // Golden spiral sun G + small sun rays
  drawGlyph(31, 13, SUN_G, C.goldAchievement, C.invertedOchre, C.duneLight);
  cv.setPx(30, 12, C.goldAchievement);
  cv.setPx(39, 12, C.goldAchievement);
  cv.setPx(30, 20, C.goldAchievement);
  cv.setPx(39, 20, C.goldAchievement);
  // URIRI
  drawGlyph(41, 15, U, C.limeWhite, C.wallShadow);
  drawGlyph(48, 15, R, C.limeWhite, C.wallShadow);
  drawGlyph(55, 15, I, C.limeWhite, C.wallShadow);
  drawGlyph(60, 15, R, C.limeWhite, C.wallShadow);
  drawGlyph(67, 15, I, C.limeWhite, C.wallShadow);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 40, cy: 28, rx: 36, ry: 2.2, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 8. Igrejinha de Guriri (64 x 64) — NO cross or bench baked in!
// ---------------------------------------------------------------------------
function drawIgrejinha(outPath) {
  const cv = createCanvas(64, 64);

  // Front concrete step
  cv.fillRect(14, 54, 36, 4, C.boardwalkGrey);
  cv.fillRect(42, 54, 8, 4, C.wallShadow);
  cv.drawRectOutline(14, 54, 36, 4, C.textDark, 1);

  // Smooth limeWhite chapel body + shaded right wall
  cv.fillRect(15, 29, 34, 26, C.limeWhite);
  cv.fillRect(42, 29, 7, 26, C.wallShadow);
  cv.drawRectOutline(15, 29, 34, 26, C.textDark, 1);

  // Terracotta pitched roof behind pediment
  drawPitchedRoof(cv, 12, 16, 40, 14);

  // Triangular front pediment in smooth limeWhite
  for (let row = 0; row < 12; row++) {
    const hw = Math.round(2 + (row / 11) * 14);
    cv.fillRect(32 - hw, 18 + row, hw * 2, 1, C.limeWhite);
    cv.setPx(32 - hw - 1, 18 + row, C.terracottaTile);
    cv.setPx(32 + hw, 18 + row, C.terracottaDark);
  }
  cv.drawLine(17, 29, 47, 29, C.wallShadow);

  // Central arched bell gable (campanário) with brass bell
  cv.fillRect(26, 6, 12, 13, C.limeWhite);
  cv.fillRect(35, 6, 3, 13, C.wallShadow);
  cv.fillRect(25, 5, 14, 2, C.terracottaTile);
  cv.drawRectOutline(26, 6, 12, 13, C.textDark, 1);
  // Arch opening + brass bell
  cv.fillRect(29, 9, 6, 8, C.asphaltShadow);
  cv.fillRect(30, 8, 4, 1, C.asphaltShadow);
  cv.fillRect(30, 11, 4, 4, C.goldAchievement);
  cv.fillRect(31, 10, 2, 1, C.invertedOchre);
  cv.setPx(32, 15, C.invertedOchre);

  // Grey arched iron gate door (center)
  cv.fillRect(26, 37, 12, 18, C.asphaltShadow);
  cv.fillRect(28, 35, 8, 2, C.asphaltShadow);
  cv.drawRectOutline(26, 37, 12, 18, C.asphaltGraphite, 1);
  // Iron vertical bars
  for (let gx = 28; gx <= 36; gx += 2) {
    cv.fillRect(gx, 36, 1, 19, C.boardwalkGrey);
  }
  cv.drawLine(27, 45, 36, 45, C.asphaltGraphite);

  // Side arched windows
  drawWindow(cv, 19, 39, 4, 7, C.asphaltGraphite, C.asphaltShadow);
  drawWindow(cv, 41, 39, 4, 7, C.asphaltGraphite, C.asphaltShadow);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 32, cy: 58, rx: 19, ry: 2.8, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 9. Ponto dos Pescadores Rancho (48 x 48)
// ---------------------------------------------------------------------------
function drawPescadoresRancho(outPath) {
  const cv = createCanvas(48, 48);

  // Rustic wooden base & timber walls
  cv.fillRect(8, 38, 32, 3, C.woodTrunk);
  drawWoodPlanks(cv, 9, 24, 30, 15, {
    base: C.walkwayWood,
    light: C.parchmentShadow,
    seam: C.woodTrunk,
    dark: C.barkShadow,
    plankHeight: 3,
  });
  cv.fillRect(33, 24, 6, 15, C.woodTrunk);
  // Corner timber posts
  cv.fillRect(9, 24, 2, 15, C.barkShadow);
  cv.fillRect(37, 24, 2, 15, C.barkShadow);
  cv.drawRectOutline(9, 24, 30, 15, C.textDark, 1);

  // Open fishing gear doorway
  cv.fillRect(19, 28, 10, 11, C.barkShadow);
  cv.fillRect(20, 29, 8, 10, C.asphaltShadow);
  cv.drawRectOutline(19, 28, 10, 11, C.textDark, 1);

  // Window with hanging net
  drawWindow(cv, 12, 28, 5, 5, C.woodFrame, C.asphaltShadow);
  // Draped net on right wall
  for (let py = 27; py <= 35; py += 2) {
    for (let px = 31; px <= 37; px += 2) {
      cv.setPx(px, py, C.boardwalkGrey);
      cv.setPx(px + 1, py + 1, C.sandShadow);
    }
  }

  // Terracotta gable roof
  drawPitchedRoof(cv, 5, 9, 38, 16);

  // Coiled fishing rope & wooden crate outside
  cv.fillRect(11, 37, 5, 4, C.woodLight);
  cv.drawRectOutline(11, 37, 5, 4, C.textDark, 1);
  cv.fillEllipse(34, 39, 3, 2, C.goldenSand);
  cv.setPx(34, 39, C.sandShadow);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 24, cy: 42, rx: 17, ry: 2.5, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 10. Casa de Cabeça pra Baixo (64 x 64)
// ---------------------------------------------------------------------------
function drawCasaInvertida(outPath) {
  const cv = createCanvas(64, 64);

  // Upside-down roof FIRST (V-shaped terracotta roof resting on grass, y=38..56)
  for (let row = 0; row < 18; row++) {
    // Inverted trapezoid tapering DOWN to center peak at y=55
    const inset = Math.floor((row * 16) / 17);
    const lx = 6 + inset;
    const rx = 44 - inset;
    for (let px = lx; px <= rx; px++) {
      let color = C.terracottaTile;
      if (px >= 30) color = C.terracottaDark;
      if (row % 4 === 0) color = C.terracottaDark;
      else if ((px + Math.floor(row / 4) * 2) % 4 === 0) color = C.terracottaDark;
      else if (row % 4 === 1 && px < 14) color = C.invertedOchre;
      cv.setPx(px, 38 + row, color);
    }
  }
  cv.drawLine(6, 38, 44, 38, C.textDark);

  // Inverted ochre walls above roof (x=8..42, y=13..39)
  cv.fillRect(8, 13, 34, 26, C.invertedOchre);
  cv.fillRect(34, 13, 8, 26, C.terracottaDark);
  cv.drawRectOutline(8, 13, 34, 26, C.textDark, 1);

  // PillarWine corner pillars
  for (const px of [8, 32, 39]) {
    cv.fillRect(px, 13, 3, 26, C.pillarWine);
    cv.drawRectOutline(px, 13, 3, 26, C.textDark, 1);
  }

  // Dark asphaltGraphite upper foundation trim (at TOP of inverted house!)
  cv.fillRect(6, 8, 38, 5, C.asphaltGraphite);
  cv.fillRect(6, 11, 38, 2, C.asphaltShadow);
  cv.drawRectOutline(6, 8, 38, 5, C.textDark, 1);

  // Upside-down door (hanging from top floor, threshold at top!)
  cv.fillRect(13, 13, 8, 12, C.limeWhite);
  cv.fillRect(14, 14, 6, 10, C.woodFrame);
  cv.fillRect(15, 14, 4, 9, C.woodLight);
  cv.setPx(18, 18, C.goldAchievement);
  cv.drawRectOutline(13, 13, 8, 12, C.textDark, 1);

  // Inverted white-framed windows (sill at top of window!)
  const drawInvertedWindow = (wx, wy) => {
    cv.fillRect(wx, wy, 7, 7, C.limeWhite);
    cv.fillRect(wx + 1, wy + 2, 5, 4, C.oceanDeep);
    cv.setPx(wx + 2, wy + 3, C.dangerWhiteLight);
    cv.fillRect(wx - 1, wy, 9, 1, C.limeWhite); // top sill
    cv.drawRectOutline(wx, wy, 7, 7, C.textDark, 1);
  };
  drawInvertedWindow(23, 15);
  drawInvertedWindow(15, 29);

  // Inverted blue water tank beside the house on the right (x=47..59, y=35..56)
  cv.fillRect(48, 38, 11, 16, C.portalBlue);
  cv.fillRect(55, 38, 4, 16, C.portalBlueDark);
  cv.fillRect(49, 40, 2, 12, C.seaFoam);
  // Lid resting on ground
  cv.fillRect(47, 53, 13, 3, C.portalBlueDark);
  // Inverted base legs pointing UP!
  cv.fillRect(48, 35, 2, 3, C.portalBlueDark);
  cv.fillRect(57, 35, 2, 3, C.portalBlueDark);
  cv.drawRectOutline(48, 38, 11, 18, C.textDark, 1);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 25, cy: 56, rx: 14, ry: 2.5, alpha: 0x4c },
    { type: 'ellipse', cx: 53, cy: 56, rx: 7, ry: 2, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 11. Bosque da Praia Kiosk (48 x 48)
// ---------------------------------------------------------------------------
function drawBosqueKiosk(outPath) {
  const cv = createCanvas(48, 48);

  // Shaded timber deck floor
  drawWoodPlanks(cv, 7, 35, 34, 6, {
    base: C.walkwayWood,
    light: C.woodLight,
    seam: C.woodTrunk,
    dark: C.barkShadow,
    plankHeight: 2,
  });
  cv.drawRectOutline(7, 35, 34, 6, C.textDark, 1);

  // Timber support posts
  for (const px of [9, 37]) {
    cv.fillRect(px, 21, 2, 16, C.woodTrunk);
    cv.setPx(px + 1, 25, C.barkShadow);
  }
  // Shaded back timber screen
  cv.fillRect(11, 23, 26, 9, C.barkShadow);
  cv.fillRect(12, 24, 24, 6, C.woodTrunk);

  // Serving counter + coconuts
  cv.fillRect(11, 29, 26, 6, C.woodLight);
  cv.fillRect(11, 32, 26, 3, C.woodFrame);
  cv.drawRectOutline(11, 29, 26, 6, C.textDark, 1);
  // Green coconuts & juice cup on counter
  cv.fillRect(15, 26, 3, 3, C.coconutLeaf);
  cv.setPx(16, 26, C.guririPalm);
  cv.fillRect(20, 26, 3, 3, C.coconutLeaf);
  cv.fillRect(30, 26, 2, 3, C.goldAchievement);

  // Steep coastal thatch roof with pineBosque dappled shade
  for (let row = 0; row < 16; row++) {
    const inset = Math.floor(((15 - row) * 14) / 15);
    const lx = 4 + inset;
    const rx = 43 - inset;
    for (let px = lx; px <= rx; px++) {
      let color = C.goldenSand;
      if (px > 28) color = C.sandShadow;
      if (row % 3 === 2) color = C.sandShadow;
      if (row <= 2 || px - lx <= 1) color = C.duneLight;
      if ((px + row) % 7 === 0 && px > 24) color = C.pineBosque;
      cv.setPx(px, 7 + row, color);
    }
  }
  cv.drawLine(4, 22, 43, 22, C.woodTrunk);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 24, cy: 42, rx: 18, ry: 2.5, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// 12. Barra Nova Stilt House (48 x 48) + Vegetated Sand Islet (64 x 48)
// ---------------------------------------------------------------------------
function drawBarraNovaStilt(outPath) {
  const cv = createCanvas(48, 48);

  // Wooden stilts down into water
  for (const sx of [9, 19, 29, 37]) {
    cv.fillRect(sx, 31, 2, 13, C.woodTrunk);
    cv.fillRect(sx + 1, 31, 1, 13, C.barkShadow);
    cv.drawRectOutline(sx, 31, 2, 13, C.textDark, 1);
    cv.drawLine(sx - 1, 43, sx + 2, 43, C.seaFoam);
  }

  // Elevated wooden stilt deck + ladder
  drawWoodPlanks(cv, 6, 29, 36, 5, {
    base: C.walkwayWood,
    light: C.woodLight,
    seam: C.woodTrunk,
    dark: C.barkShadow,
    plankHeight: 2,
  });
  cv.drawRectOutline(6, 29, 36, 5, C.textDark, 1);

  // Ladder on left side
  cv.fillRect(7, 33, 1, 10, C.woodTrunk);
  cv.fillRect(10, 33, 1, 10, C.woodTrunk);
  for (let ly = 35; ly <= 41; ly += 3) {
    cv.drawLine(7, ly, 10, ly, C.woodLight);
  }

  // Deck front railing
  for (let rx = 14; rx <= 39; rx += 5) {
    cv.fillRect(rx, 26, 1, 3, C.woodFrame);
  }
  cv.drawLine(14, 26, 40, 26, C.woodLight);

  // Cabin body
  cv.fillRect(12, 15, 26, 14, C.parchmentShadow);
  cv.fillRect(31, 15, 7, 14, C.walkwayWood);
  cv.drawRectOutline(12, 15, 26, 14, C.textDark, 1);

  // Cabin door & window
  cv.fillRect(16, 19, 6, 10, C.woodFrame);
  cv.fillRect(17, 20, 4, 8, C.woodLight);
  cv.drawRectOutline(16, 19, 6, 10, C.textDark, 1);
  drawWindow(cv, 26, 19, 6, 5, C.woodFrame, C.turquoiseGuriri);

  // Terracotta roof
  drawPitchedRoof(cv, 9, 4, 32, 12);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 24, cy: 44, rx: 16, ry: 2, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

function drawBarraNovaIslet(outPath) {
  const cv = createCanvas(64, 48);

  // Crescent/oval vegetated sand islet (ilhazinha de areia)
  cv.fillEllipse(32, 30, 27, 11, C.wetSand);
  cv.fillEllipse(31, 29, 24, 9.5, C.goldenSand);
  cv.fillEllipse(28, 27, 17, 6.5, C.duneLight);
  cv.fillEllipse(43, 31, 9, 4, C.goldenSand);

  // Lush mangrove & restinga vegetation on center-west of islet
  drawFoliageBlob(cv, 25, 24, 8, 5, {
    hi: C.restingaAlive,
    mid: C.coconutLeaf,
    deep: C.pineBosque,
    shadow: C.mangroveDeep,
  });
  drawFoliageBlob(cv, 37, 25, 7, 4.5, {
    hi: C.guririPalm,
    mid: C.restingaAlive,
    deep: C.coconutLeaf,
    shadow: C.pineBosque,
  });
  drawFoliageBlob(cv, 31, 21, 7, 5, {
    hi: C.palmHighlight,
    mid: C.guririPalm,
    deep: C.coconutLeaf,
    shadow: C.pineBosque,
  });

  // Two dwarf Guriri palms rising from the islet
  drawMiniPalm(cv, 22, 23, 12, -2);
  drawMiniPalm(cv, 39, 23, 10, 2);

  finalizeCanvas(cv, [
    { type: 'ellipse', cx: 32, cy: 36, rx: 25, ry: 6, alpha: 0x4c },
  ]);
  savePng(outPath, cv);
}

// ---------------------------------------------------------------------------
// Public Entry Point
// ---------------------------------------------------------------------------
export function generateLandmarks(assetsDir) {
  const landmarksDir = path.join(assetsDir, 'landmarks');
  const outputs = {
    farol: path.join(landmarksDir, 'landmark_farol.png'),
    meleirasHouse: path.join(landmarksDir, 'landmark_meleiras_house.png'),
    meleirasDock: path.join(landmarksDir, 'landmark_meleiras_dock.png'),
    tamar: path.join(landmarksDir, 'landmark_tamar.png'),
    acquaPark: path.join(landmarksDir, 'landmark_acqua_park.png'),
    porticoPillars: path.join(landmarksDir, 'landmark_portico_pillars.png'),
    porticoArch: path.join(landmarksDir, 'landmark_portico_arch.png'),
    ponte: path.join(landmarksDir, 'landmark_ponte.png'),
    totem: path.join(landmarksDir, 'landmark_totem.png'),
    igrejinha: path.join(landmarksDir, 'landmark_igrejinha.png'),
    pescadoresRancho: path.join(landmarksDir, 'landmark_pescadores_rancho.png'),
    casaInvertida: path.join(landmarksDir, 'landmark_casa_invertida.png'),
    bosqueKiosk: path.join(landmarksDir, 'landmark_bosque_kiosk.png'),
    barraNovaStilt: path.join(landmarksDir, 'landmark_barra_nova_stilt.png'),
    barraNovaIslet: path.join(landmarksDir, 'landmark_barra_nova_islet.png'),
  };

  drawFarol(outputs.farol);
  drawMeleirasHouses(outputs.meleirasHouse);
  drawMeleirasDock(outputs.meleirasDock);
  drawTamar(outputs.tamar);
  drawAcquaPark(outputs.acquaPark);
  drawPorticoPillars(outputs.porticoPillars);
  drawPorticoArch(outputs.porticoArch);
  drawPonte(outputs.ponte);
  drawTotem(outputs.totem);
  drawIgrejinha(outputs.igrejinha);
  drawPescadoresRancho(outputs.pescadoresRancho);
  drawCasaInvertida(outputs.casaInvertida);
  drawBosqueKiosk(outputs.bosqueKiosk);
  drawBarraNovaStilt(outputs.barraNovaStilt);
  drawBarraNovaIslet(outputs.barraNovaIslet);

  return outputs;
}
