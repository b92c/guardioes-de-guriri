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
// Frame Composition Helpers (Isolated Frame -> #332014 Outline -> Drop Shadow)
// ---------------------------------------------------------------------------

function buildSpriteFrame(w, h, drawFn, shadowOpts = null) {
  const cv = createCanvas(w, h);
  drawFn(cv);
  cv.outlineSilhouette(C.textDark, {
    bounds: { x: 0, y: 0, w, h },
    alphaThreshold: 200,
    diagonal: false,
  });
  if (shadowOpts) {
    cv.addDropShadow(shadowOpts.cx, shadowOpts.cy, shadowOpts.rx, shadowOpts.ry, {
      color: C.textDark,
      alpha: shadowOpts.alpha ?? 0x4c,
      underlayOnly: true,
    });
  }
  return cv;
}

function packHorizontalSheet(frameW, frameH, frames) {
  const sheet = createCanvas(frameW * frames.length, frameH);
  for (let i = 0; i < frames.length; i++) {
    if (!frames[i]) continue;
    sheet.blit(frames[i], i * frameW, 0, 0, 0, frameW, frameH, { alphaBlend: false });
  }
  quantizeToPalette(sheet, PALETTE_HEX);
  return sheet;
}

function packGridSheet(cols, rows, frameW, frameH, frames) {
  const sheet = createCanvas(cols * frameW, rows * frameH);
  for (let i = 0; i < frames.length; i++) {
    if (!frames[i]) continue;
    const col = i % cols;
    const row = Math.floor(i / cols);
    sheet.blit(frames[i], col * frameW, row * frameH, 0, 0, frameW, frameH, { alphaBlend: false });
  }
  quantizeToPalette(sheet, PALETTE_HEX);
  return sheet;
}

// ---------------------------------------------------------------------------
// 1. Tall Vegetation (vegetation_32x48.png: 5 frames of 32x48)
// ---------------------------------------------------------------------------

function drawPalmFrond(cv, ox, oy, dx, dy, len, droop = 0.25) {
  for (let step = 0; step <= len; step++) {
    const t = step / len;
    const px = Math.round(ox + dx * step);
    const py = Math.round(oy + dy * step + droop * step * step * 0.14);
    const col =
      t < 0.35
        ? C.palmHighlight
        : t < 0.72
          ? C.guririPalm
          : C.coconutLeaf;
    cv.setPx(px, py, col);
    // Leaflet pinnate barbs hanging slightly downward
    if (step >= 2 && step <= len - 1) {
      cv.setPx(px, py + 1, t < 0.5 ? C.coconutLeaf : C.pineBosque);
      if (step % 2 === 0 && step < len - 2) {
        cv.setPx(px, py + 2, C.pineBosque);
      }
      if (dy <= 0 && step < len - 2) {
        cv.setPx(px, py - 1, C.palmHighlight);
      }
    }
  }
}

function drawTallCoconutPalm(variant) {
  return buildSpriteFrame(
    32,
    48,
    (cv) => {
      const lean = variant === 0 ? 1 : -1;
      const baseX = 15 - lean * 2;
      const topX = 16 + lean * 2;
      const topY = 10;

      // Segmented curved palm trunk
      for (let y = 44; y >= topY; y--) {
        const t = (44 - y) / (44 - topY);
        const curve = Math.sin(t * Math.PI * 0.7) * lean * 2.5 + t * lean * 1.5;
        const cx = Math.round(baseX + curve);
        const halfW = y > 35 ? 2 : 1;
        for (let wx = -halfW; wx <= halfW; wx++) {
          const isLeft = wx < 0;
          const isRing = y % 3 === 0;
          const col = isRing
            ? C.barkShadow
            : isLeft
              ? C.woodLight
              : wx === halfW
                ? C.barkShadow
                : C.woodTrunk;
          cv.setPx(cx + wx, y, col);
        }
      }

      // Coconuts nestled beneath crown
      cv.fillEllipse(topX - 1, topY + 2, 1.4, 1.4, C.barkShadow);
      cv.fillEllipse(topX + 2, topY + 2, 1.4, 1.4, C.woodTrunk);
      cv.setPx(topX - 1, topY + 1, C.woodLight);

      // Lush radiating pinnate fronds
      drawPalmFrond(cv, topX, topY, -1.0, -0.55, 11, 0.32);
      drawPalmFrond(cv, topX, topY, -1.05, 0.05, 12, 0.25);
      drawPalmFrond(cv, topX, topY, -0.75, 0.45, 9, 0.25);
      drawPalmFrond(cv, topX, topY, 0.15, -0.85, 8, 0.38);
      drawPalmFrond(cv, topX, topY, 1.0, -0.5, 11, 0.32);
      drawPalmFrond(cv, topX, topY, 1.05, 0.1, 12, 0.25);
      drawPalmFrond(cv, topX, topY, 0.7, 0.5, 9, 0.25);

      // Central sunlit crown heart
      cv.fillEllipse(topX, topY - 1, 2.5, 2.0, C.guririPalm);
      cv.setPx(topX - 1, topY - 2, C.palmHighlight);
    },
    { cx: 15.5, cy: 45.5, rx: 7.5, ry: 2.0 },
  );
}

function drawCasuarinaPine(variant) {
  return buildSpriteFrame(
    32,
    48,
    (cv) => {
      const ox = variant === 0 ? 15 : 16;
      // Tall straight dark trunk
      cv.fillRect(ox - 1, 24, 3, 21, C.woodTrunk);
      cv.fillRect(ox - 1, 24, 1, 21, C.woodLight);
      cv.fillRect(ox + 1, 24, 1, 21, C.barkShadow);

      // Layered feathery casuarina tiers (top-left lighting)
      const tiers =
        variant === 0
          ? [
              [ox, 8, 4, 5],
              [ox, 14, 7, 5],
              [ox - 1, 21, 9, 6],
              [ox, 29, 11, 6],
              [ox, 36, 9, 4],
            ]
          : [
              [ox, 7, 4, 5],
              [ox + 1, 13, 6, 5],
              [ox, 20, 9, 6],
              [ox - 1, 27, 10, 6],
              [ox, 35, 11, 5],
            ];

      for (const [cx, cy, rx, ry] of tiers) {
        cv.fillEllipse(cx, cy, rx, ry, C.pineBosque);
        cv.fillEllipse(cx - 1, cy - 1, Math.max(2, rx - 2), Math.max(2, ry - 1), C.coconutLeaf);
        cv.fillEllipse(cx - 2, cy - 2, Math.max(1, rx - 4), Math.max(1, ry - 2), C.restingaAlive);
        // Deep shadow along bottom-right edge of tier
        for (let x = cx - rx + 2; x <= cx + rx - 1; x++) {
          const sy = cy + ry - 1;
          if (cv.inBounds(x, sy) && cv.getPx(x, sy)[3] > 0 && x > cx - 2) {
            cv.setPx(x, sy, C.mangroveDeep);
          }
        }
      }
    },
    { cx: 15.5, cy: 45.5, rx: 9.0, ry: 2.2 },
  );
}

function drawBroadleafTree() {
  return buildSpriteFrame(
    32,
    48,
    (cv) => {
      // Trunk + flared roots
      cv.fillRect(14, 28, 4, 16, C.woodTrunk);
      cv.fillRect(14, 28, 1, 16, C.woodLight);
      cv.fillRect(17, 28, 1, 16, C.barkShadow);
      cv.fillRect(12, 42, 2, 2, C.woodTrunk);
      cv.fillRect(18, 42, 2, 2, C.barkShadow);

      // Lush Stardew-style multi-lobe canopy
      const lobes = [
        [15, 22, 11, 9, C.pineBosque],
        [10, 19, 7, 7, C.coconutLeaf],
        [20, 20, 7, 7, C.pineBosque],
        [15, 13, 9, 8, C.coconutLeaf],
        [12, 12, 6, 5, C.restingaAlive],
        [10, 10, 4, 3, C.guririPalm],
        [18, 16, 5, 4, C.restingaAlive],
      ];
      for (const [cx, cy, rx, ry, col] of lobes) {
        cv.fillEllipse(cx, cy, rx, ry, col);
      }
      // Crisp top-left leaf highlights
      for (const [hx, hy] of [
        [9, 9], [10, 8], [13, 7], [14, 8], [7, 15], [8, 14], [11, 13], [16, 11],
      ]) {
        cv.setPx(hx, hy, C.palmHighlight);
      }
      // Warm bottom canopy shading
      cv.fillEllipse(19, 25, 5, 3, C.mangroveDeep);
    },
    { cx: 15.5, cy: 45.5, rx: 10.5, ry: 2.3 },
  );
}

// ---------------------------------------------------------------------------
// 2. Low Vegetation (vegetation_32x32.png: 6 frames of 32x32)
// ---------------------------------------------------------------------------

function drawGuririDwarfPalm(variant) {
  return buildSpriteFrame(
    32,
    32,
    (cv) => {
      const cx = 15 + (variant === 1 ? -1 : 0);
      const cy = 22;

      // Low woody/sandy subterranean stem rosette
      cv.fillEllipse(cx, cy + 3, 3.2, 2.2, C.woodTrunk);
      cv.setPx(cx - 1, cy + 2, C.woodLight);

      // Radiating pinnate fronds (Allagoptera arenaria)
      const fronds =
        variant === 0
          ? [
              [-1.0, -0.7, 9],
              [-1.0, -0.1, 10],
              [-0.7, 0.45, 7],
              [-0.2, -1.0, 8],
              [0.35, -0.95, 8],
              [1.0, -0.55, 9],
              [1.0, 0.1, 10],
              [0.7, 0.5, 7],
            ]
          : variant === 1
            ? [
                [-1.1, -0.4, 10],
                [-0.85, 0.25, 8],
                [-0.5, -0.95, 9],
                [0.05, -1.0, 7],
                [0.65, -0.85, 9],
                [1.1, -0.25, 10],
                [0.9, 0.35, 8],
              ]
            : [
                [-1.0, -0.6, 8],
                [-1.05, 0.05, 9],
                [-0.35, -1.0, 9],
                [0.25, -1.0, 9],
                [0.95, -0.55, 9],
                [1.05, 0.1, 9],
                [0.5, 0.5, 7],
              ];

      for (const [dx, dy, len] of fronds) {
        drawPalmFrond(cv, cx, cy, dx, dy, len, 0.22);
      }

      if (variant === 2) {
        // Golden guriri fruit spike at center
        cv.fillRect(cx, cy - 3, 2, 4, C.goldAchievement);
        cv.setPx(cx, cy - 3, C.duneLight);
      }

      cv.fillEllipse(cx, cy, 2.5, 1.8, C.guririPalm);
      cv.setPx(cx - 1, cy - 1, C.palmHighlight);
    },
    { cx: 15.5, cy: 28.5, rx: 9.5, ry: 2.2 },
  );
}

function drawMangroveTree(variant) {
  return buildSpriteFrame(
    32,
    32,
    (cv) => {
      const cx = 15;
      // Arching stilt/prop roots dipping to y=28
      const roots =
        variant === 0
          ? [
              [13, 18, 8, 28],
              [14, 19, 12, 28],
              [16, 19, 16, 28],
              [17, 18, 22, 28],
              [19, 20, 24, 27],
            ]
          : [
              [12, 18, 6, 27],
              [14, 19, 11, 28],
              [16, 18, 17, 28],
              [18, 19, 22, 28],
              [19, 18, 26, 27],
            ];
      for (const [x0, y0, x1, y1] of roots) {
        cv.drawLine(x0, y0, x1, y1, C.woodTrunk);
        cv.drawLine(x0 + 1, y0, x1 + 1, y1, C.barkShadow);
      }
      cv.fillRect(13, 16, 5, 5, C.woodTrunk);

      // Dense mangrove deep green canopy
      cv.fillEllipse(cx, 12, 11, 7, C.mangroveDeep);
      cv.fillEllipse(cx - 3, 10, 7, 5, C.pineBosque);
      cv.fillEllipse(cx + 4, 11, 6, 5, C.pineBosque);
      cv.fillEllipse(cx - 2, 9, 5, 3, C.coconutLeaf);
      cv.setPx(cx - 5, 7, C.restingaAlive);
      cv.setPx(cx - 4, 7, C.restingaAlive);
      cv.setPx(cx + 1, 8, C.coconutLeaf);
    },
    { cx: 15.5, cy: 29.0, rx: 10.5, ry: 2.0 },
  );
}

function drawRestingaShrub() {
  return buildSpriteFrame(
    32,
    32,
    (cv) => {
      cv.fillEllipse(15.5, 22, 10, 6.5, C.coconutLeaf);
      cv.fillEllipse(12, 20, 6, 5, C.restingaAlive);
      cv.fillEllipse(19, 21, 5.5, 4.5, C.restingaAlive);
      cv.fillEllipse(15, 18, 6.5, 4, C.guririPalm);
      cv.setPx(12, 16, C.palmHighlight);
      cv.setPx(13, 15, C.palmHighlight);
      cv.setPx(17, 17, C.palmHighlight);
      // Tiny coastal blossoms
      cv.setPx(10, 20, C.limeWhite);
      cv.setPx(11, 20, C.goldAchievement);
      cv.setPx(20, 22, C.blushCoral);
      cv.setPx(16, 23, C.limeWhite);
    },
    { cx: 15.5, cy: 28.5, rx: 9.5, ry: 2.0 },
  );
}

// ---------------------------------------------------------------------------
// 3. Fences (fences_16x16.png: 6 frames of 16x16)
// ---------------------------------------------------------------------------

function drawFencePost(cv, x, y0, y1) {
  cv.fillRect(x, y0, 4, y1 - y0 + 1, C.woodTrunk);
  cv.fillRect(x, y0, 1, y1 - y0 + 1, C.woodLight);
  cv.fillRect(x + 3, y0, 1, y1 - y0 + 1, C.barkShadow);
  // Beveled top cap
  cv.fillRect(x, y0, 4, 1, C.parchmentShadow);
}

function drawFencesSheet() {
  const frames = [
    // 0: vertical_mid
    buildSpriteFrame(16, 16, (cv) => {
      // Narrower vertical rail spanning y=0..15 with central post
      cv.fillRect(7, 0, 2, 16, C.walkwayWood);
      cv.fillRect(7, 0, 1, 16, C.parchmentShadow);
      drawFencePost(cv, 6, 4, 12);
    }),
    // 1: vertical_post_top
    buildSpriteFrame(16, 16, (cv) => {
      cv.fillRect(7, 7, 2, 9, C.walkwayWood);
      cv.fillRect(7, 7, 1, 9, C.parchmentShadow);
      drawFencePost(cv, 6, 3, 10);
    }),
    // 2: vertical_post_bot
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillRect(7, 0, 2, 12, C.walkwayWood);
        cv.fillRect(7, 0, 1, 12, C.parchmentShadow);
        drawFencePost(cv, 6, 4, 13);
      },
      { cx: 7.5, cy: 14.5, rx: 3.0, ry: 1.0 },
    ),
    // 3: horizontal
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        // Continuous horizontal rails x=0..15
        cv.fillRect(0, 6, 16, 2, C.walkwayWood);
        cv.fillRect(0, 6, 16, 1, C.parchmentShadow);
        cv.fillRect(0, 10, 16, 2, C.woodTrunk);
        cv.fillRect(0, 10, 16, 1, C.woodLight);
        // Central vertical post
        drawFencePost(cv, 6, 3, 13);
      },
      { cx: 7.5, cy: 14.5, rx: 6.5, ry: 1.0 },
    ),
    // 4: corner_tl (connects right & down)
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillRect(8, 6, 8, 2, C.walkwayWood);
        cv.fillRect(8, 6, 8, 1, C.parchmentShadow);
        cv.fillRect(8, 10, 8, 2, C.woodTrunk);
        cv.fillRect(7, 8, 2, 8, C.walkwayWood);
        cv.fillRect(7, 8, 1, 8, C.parchmentShadow);
        drawFencePost(cv, 6, 3, 13);
      },
      { cx: 8.5, cy: 14.5, rx: 5.0, ry: 1.0 },
    ),
    // 5: corner_bl (connects right & up)
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillRect(8, 6, 8, 2, C.walkwayWood);
        cv.fillRect(8, 6, 8, 1, C.parchmentShadow);
        cv.fillRect(8, 10, 8, 2, C.woodTrunk);
        cv.fillRect(7, 0, 2, 12, C.walkwayWood);
        cv.fillRect(7, 0, 1, 12, C.parchmentShadow);
        drawFencePost(cv, 6, 3, 13);
      },
      { cx: 8.5, cy: 14.5, rx: 5.0, ry: 1.0 },
    ),
  ];

  return packHorizontalSheet(16, 16, frames);
}

// ---------------------------------------------------------------------------
// 4. Entities (entities_16x16.png: 8x2 of 16x16)
// ---------------------------------------------------------------------------

function drawEntitiesSheet() {
  const frames = [
    // 0: pet_bottle
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(3, 4, [
          '......BB.',
          '.....BLLB',
          '....BLLSB',
          '...BLLLBS',
          '..BLLLBS.',
          '..BLLBS..',
          '..RRBS...',
          '..RR.....',
        ], {
          B: C.portalBlue,
          L: C.seaFoam,
          S: C.portalBlueDark,
          R: C.lighthouseRed,
          '.': null,
        });
      },
      { cx: 7.5, cy: 13.0, rx: 4.5, ry: 1.2 },
    ),

    // 1: plastic_bag
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(3, 3, [
          '..WW..WW.',
          '..W....W.',
          '.WWWWWWWW',
          '.WWLLLLWW',
          'WWWWLLWWWW',
          'WWLLBBLLWW',
          '.WWBBBBWW.',
          '..WWWWWW..',
        ], {
          W: C.limeWhite,
          L: C.dangerWhiteLight,
          B: C.boardwalkGrey,
          '.': null,
        });
      },
      { cx: 8.0, cy: 12.5, rx: 4.5, ry: 1.2 },
    ),

    // 2: can
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(4, 5, [
          '.GGGGGG.',
          'GRRRRRRG',
          'GRWWRRRG',
          'GRRRRRRG',
          'GRSSRRRG',
          '.GGGGGG.',
        ], {
          G: C.boardwalkGrey,
          R: C.lighthouseRed,
          W: C.limeWhite,
          S: C.pillarWine,
          '.': null,
        });
      },
      { cx: 8.0, cy: 12.5, rx: 4.0, ry: 1.1 },
    ),

    // 3: cigarette
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(3, 7, [
          '.......OO.',
          '.....WWWW.',
          '...WWWWOO.',
          '..AAWW....',
        ], {
          W: C.limeWhite,
          O: C.invertedOchre,
          A: C.asphaltGraphite,
          '.': null,
        });
      },
      { cx: 7.5, cy: 12.0, rx: 4.0, ry: 1.0 },
    ),

    // 4: fishing_net
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(2, 4, [
          '..OO..GG..',
          '.GGGGGGGG.',
          'GGSSGGSSGG',
          'GSSSSSSSSG',
          '.GGSSGGGO.',
          '..GGGGGG..',
        ], {
          G: C.surfGreen,
          S: C.coconutLeaf,
          O: C.terracottaTile,
          '.': null,
        });
      },
      { cx: 7.5, cy: 12.0, rx: 5.0, ry: 1.2 },
    ),

    // 5: hatchling_turtle (dark Dermochelys/Caretta baby with long flippers)
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(2, 4, [
          '....DD....',
          '.DDDDDDDD.',
          'DD.SSSS.DD',
          '...SSSS...',
          '..SSSSSS..',
          '.DD.SS.DD.',
          '....DD....',
        ], {
          D: C.asphaltShadow,
          S: C.turtleShell,
          '.': null,
        });
        cv.setPx(9, 6, C.woodLight);
        cv.setPx(10, 5, C.limeWhite); // tiny eye highlight
      },
      { cx: 7.5, cy: 12.0, rx: 4.5, ry: 1.2 },
    ),

    // 6: adult_turtle (Caretta caretta loggerhead)
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(1, 3, [
          '..GG......GG..',
          '.GGGG.SS.GGGG.',
          '....SSSSSS....',
          '...SSLLLSSS...',
          '...SSLTTSSS...',
          '....SSSSSS....',
          '..GG.SSSS.GG..',
          '..G........G..',
        ], {
          S: C.turtleShell,
          L: C.woodLight,
          T: C.turtleGreen,
          G: C.turtleGreen,
          '.': null,
        });
        // Head facing right
        cv.fillRect(11, 6, 3, 3, C.turtleGreen);
        cv.setPx(13, 6, C.goldAchievement);
      },
      { cx: 8.0, cy: 12.5, rx: 5.5, ry: 1.4 },
    ),

    // 7: golden_sparkle (no dark shadow blob)
    buildSpriteFrame(16, 16, (cv) => {
      cv.drawPattern(2, 2, [
        '.....Y.....',
        '.....Y.....',
        '....YYY....',
        '....YLY....',
        '..YYLLLYY..',
        'YYLLLLLLLYY',
        '..YYLLLYY..',
        '....YLY....',
        '....YYY....',
        '.....Y.....',
        '.....Y.....',
      ], {
        Y: C.goldAchievement,
        L: C.duneLight,
        '.': null,
      });
      cv.setPx(3, 3, C.goldAchievement);
      cv.setPx(12, 12, C.goldAchievement);
    }),

    // 8: crab
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(2, 4, [
          '.RR......RR.',
          'R..R....R..R',
          '.R.RRRRRR.R.',
          '..RRRRRRRR..',
          '.TRRRRRRRRT.',
          'T..RRRRRR..T',
          '..T......T..',
        ], {
          R: C.lighthouseRed,
          T: C.terracottaTile,
          '.': null,
        });
        cv.setPx(5, 6, C.limeWhite);
        cv.setPx(10, 6, C.limeWhite);
      },
      { cx: 7.5, cy: 12.5, rx: 5.0, ry: 1.2 },
    ),

    // 9: seashell
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawPattern(3, 5, [
          '...PPPP...',
          '.PPPLLLPP.',
          'PPBBPPBBPP',
          '.PPBBBBPP.',
          '..PPPPPP..',
          '....SS....',
        ], {
          P: C.parchmentLight,
          L: C.limeWhite,
          B: C.blushCoral,
          S: C.sandShadow,
          '.': null,
        });
      },
      { cx: 8.0, cy: 12.5, rx: 4.0, ry: 1.1 },
    ),

    // 10: amber_lantern_off
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillRect(6, 2, 4, 2, C.asphaltGraphite);
        cv.fillRect(6, 4, 4, 4, C.boardwalkGrey);
        cv.fillRect(7, 5, 2, 2, C.wallShadow);
        cv.fillRect(7, 8, 2, 6, C.woodTrunk);
        cv.fillRect(6, 13, 4, 1, C.barkShadow);
      },
      { cx: 7.5, cy: 14.5, rx: 3.0, ry: 1.0 },
    ),

    // 11: amber_lantern_on
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillRect(6, 2, 4, 2, C.asphaltGraphite);
        cv.fillRect(6, 4, 4, 4, C.safeAmberLight);
        cv.fillRect(7, 5, 2, 2, C.duneLight);
        cv.fillRect(7, 8, 2, 6, C.woodTrunk);
        cv.fillRect(6, 13, 4, 1, C.barkShadow);
      },
      { cx: 7.5, cy: 14.5, rx: 3.0, ry: 1.0 },
    ),

    // 12: sign_post
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillRect(7, 8, 2, 6, C.woodTrunk);
        cv.fillRect(3, 3, 10, 6, C.woodLight);
        cv.fillRect(4, 4, 8, 4, C.parchmentLight);
        cv.drawLine(5, 5, 10, 5, C.woodFrame);
        cv.drawLine(5, 7, 9, 7, C.woodFrame);
      },
      { cx: 7.5, cy: 14.5, rx: 3.5, ry: 1.0 },
    ),

    // 13: life_ring
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.drawEllipse(7.5, 7.5, 5.2, 5.2, C.limeWhite, true);
        cv.fillRect(6, 2, 4, 3, C.lighthouseRed);
        cv.fillRect(6, 11, 4, 3, C.lighthouseRed);
        cv.fillRect(2, 6, 3, 4, C.lighthouseRed);
        cv.fillRect(11, 6, 3, 4, C.lighthouseRed);
        // Punch transparent center hole
        cv.fillEllipse(7.5, 7.5, 2.2, 2.2, [0, 0, 0, 0]);
      },
      { cx: 7.5, cy: 13.5, rx: 4.5, ry: 1.1 },
    ),

    // 14: bucket_spade
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        // Bucket
        cv.fillRect(4, 6, 6, 7, C.portalBlue);
        cv.fillRect(3, 5, 8, 2, C.portalBlueDark);
        cv.fillRect(5, 6, 4, 1, C.goldenSand);
        cv.setPx(5, 8, C.limeWhite);
        // Spade leaning beside bucket
        cv.drawLine(10, 12, 12, 5, C.woodLight);
        cv.fillRect(9, 11, 3, 3, C.lighthouseRed);
      },
      { cx: 7.5, cy: 14.0, rx: 5.0, ry: 1.2 },
    ),

    // 15: flowers_coastal
    buildSpriteFrame(
      16,
      16,
      (cv) => {
        cv.fillEllipse(7.5, 10.5, 5.0, 3.0, C.restingaAlive);
        cv.fillEllipse(6.5, 9.5, 3.0, 2.0, C.guririPalm);
        cv.setPx(5, 8, C.goldAchievement);
        cv.setPx(6, 7, C.limeWhite);
        cv.setPx(9, 8, C.blushCoral);
        cv.setPx(10, 9, C.limeWhite);
        cv.setPx(7, 10, C.goldAchievement);
      },
      { cx: 7.5, cy: 13.5, rx: 5.0, ry: 1.2 },
    ),
  ];

  return packGridSheet(8, 2, 16, 16, frames);
}

// ---------------------------------------------------------------------------
// 5. Props (props_32x32.png: 8x2 of 32x32, frames 0..13)
// ---------------------------------------------------------------------------

function drawFishingBoat(hullBase, hullHi, hullDark, stripeColor) {
  return buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Hull shape (3/4 angled boat pointing right)
      cv.fillEllipse(15.5, 18.5, 11.5, 5.5, hullDark);
      cv.fillEllipse(15.0, 17.5, 11.0, 4.8, hullBase);
      cv.fillEllipse(14.0, 16.5, 9.5, 3.5, hullHi);
      // Pointed bow prow on right
      cv.fillRect(24, 15, 4, 4, hullBase);
      cv.setPx(28, 16, hullHi);
      cv.setPx(28, 17, hullDark);
      // Gunwale & interior wooden deck
      cv.fillEllipse(15.0, 15.8, 8.5, 2.6, C.barkShadow);
      cv.fillEllipse(15.0, 15.5, 7.5, 2.1, C.walkwayWood);
      // Wooden benches (thwarts)
      cv.fillRect(10, 14, 2, 3, C.woodLight);
      cv.fillRect(15, 14, 2, 3, C.woodLight);
      cv.fillRect(20, 14, 2, 3, C.woodLight);
      // Decorative hull stripe
      cv.drawLine(7, 18, 25, 18, stripeColor);
      // Oar resting diagonally inside
      cv.drawLine(8, 12, 18, 16, C.parchmentShadow);
    },
    { cx: 16.0, cy: 24.0, rx: 12.0, ry: 2.6 },
  );
}

function drawBeachUmbrella(colorA, colorB) {
  return buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Wooden pole angled slightly
      cv.fillRect(15, 14, 2, 14, C.woodTrunk);
      cv.fillRect(15, 14, 1, 14, C.woodLight);
      // Striped dome canopy
      for (let py = 5; py <= 15; py++) {
        const t = (py - 5) / 10;
        const halfW = Math.round(2 + Math.sin(t * Math.PI * 0.52) * 10);
        for (let px = 16 - halfW; px <= 15 + halfW; px++) {
          const slice = Math.floor(((px - (16 - halfW)) / Math.max(1, halfW * 2)) * 4);
          const isA = slice % 2 === 0;
          const base = isA ? colorA : colorB;
          const shade = py > 13 ? (isA ? C.wallShadow : C.boardwalkGrey) : base;
          cv.setPx(px, py, shade);
        }
      }
      // Top finial knob
      cv.fillRect(15, 4, 2, 1, C.woodLight);
    },
    { cx: 16.0, cy: 27.5, rx: 8.5, ry: 2.2 },
  );
}

function drawPropsSheet() {
  const frames = new Array(16).fill(null);

  // 0: Turtle Nest (sand mound + 4 wooden stakes + green/amber ribbon)
  frames[0] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Sand nest mound
      cv.fillEllipse(15.5, 21.5, 9.5, 4.5, C.goldenSand);
      cv.fillEllipse(14.5, 20.0, 6.5, 2.8, C.duneLight);
      cv.drawLine(9, 23, 22, 23, C.sandShadow);
      // 4 perimeter stakes
      const stakes = [
        [7, 13, 21],
        [23, 13, 21],
        [10, 16, 25],
        [20, 16, 25],
      ];
      for (const [sx, sy0, sy1] of stakes) {
        cv.fillRect(sx, sy0, 2, sy1 - sy0 + 1, C.woodTrunk);
        cv.setPx(sx, sy0, C.woodLight);
      }
      // Conservation ribbon connecting stakes
      cv.drawLine(8, 15, 23, 15, C.guririPalm);
      cv.drawLine(8, 18, 11, 20, C.safeAmberLight);
      cv.drawLine(11, 20, 20, 20, C.safeAmberLight);
      cv.drawLine(20, 20, 23, 18, C.safeAmberLight);
      // Mini TAMAR marker sign in center
      cv.fillRect(14, 15, 4, 4, C.parchmentLight);
      cv.setPx(15, 16, C.turtleGreen);
      cv.setPx(16, 17, C.turtleGreen);
    },
    { cx: 15.5, cy: 26.5, rx: 10.5, ry: 2.3 },
  );

  // 1: Educational Mural (wooden frame + parchment + turtle drawing + amber hood light)
  frames[1] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Twin support legs
      cv.fillRect(6, 20, 3, 8, C.woodTrunk);
      cv.fillRect(23, 20, 3, 8, C.woodTrunk);
      cv.fillRect(6, 20, 1, 8, C.woodLight);
      cv.fillRect(23, 20, 1, 8, C.woodLight);
      // Outer wooden frame & pitched hood
      cv.fillRect(4, 6, 24, 16, C.woodFrame);
      cv.fillRect(4, 6, 24, 2, C.woodLight);
      cv.fillRect(3, 5, 26, 2, C.barkShadow);
      // Parchment poster interior
      cv.fillRect(6, 9, 20, 11, C.parchmentLight);
      cv.fillRect(6, 18, 20, 2, C.parchmentShadow);
      // Mini sea turtle illustration on left
      cv.fillEllipse(11, 14, 3.0, 2.2, C.turtleGreen);
      cv.setPx(10, 13, C.guririPalm);
      cv.setPx(14, 14, C.turtleGreen);
      // Text lines on right
      cv.drawLine(16, 11, 23, 11, C.textDark);
      cv.drawLine(16, 13, 22, 13, C.woodFrame);
      cv.drawLine(16, 15, 23, 15, C.woodFrame);
      cv.drawLine(16, 17, 21, 17, C.oceanDeep);
      // Top amber hood lamp
      cv.fillRect(13, 4, 6, 2, C.asphaltGraphite);
      cv.fillRect(14, 6, 4, 2, C.safeAmberLight);
    },
    { cx: 16.0, cy: 28.0, rx: 11.5, ry: 2.2 },
  );

  // 2: Selective Recycling Station (4 color bins + icons)
  frames[2] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Base platform
      cv.fillRect(3, 23, 26, 4, C.boardwalkGrey);
      cv.fillRect(3, 23, 26, 1, C.limeWhite);
      const bins = [
        { x: 4, col: C.portalBlue, hi: C.seaFoam, dark: C.portalBlueDark },
        { x: 10, col: C.lighthouseRed, hi: C.blushCoral, dark: C.pillarWine },
        { x: 16, col: C.restingaAlive, hi: C.guririPalm, dark: C.coconutLeaf },
        { x: 22, col: C.goldAchievement, hi: C.duneLight, dark: C.invertedOchre },
      ];
      for (const b of bins) {
        // Bin body
        cv.fillRect(b.x, 12, 5, 12, b.col);
        cv.fillRect(b.x, 12, 1, 12, b.hi);
        cv.fillRect(b.x + 4, 12, 1, 12, b.dark);
        // Dark lid rim
        cv.fillRect(b.x, 11, 5, 2, C.asphaltGraphite);
        // Crisp 3x3 recycling symbol in white
        cv.setPx(b.x + 2, 16, C.limeWhite);
        cv.setPx(b.x + 1, 17, C.limeWhite);
        cv.setPx(b.x + 3, 17, C.limeWhite);
        cv.setPx(b.x + 2, 18, C.limeWhite);
      }
      // Small wooden signboard header
      cv.fillRect(9, 7, 14, 3, C.woodLight);
      cv.drawLine(11, 8, 20, 8, C.parchmentLight);
    },
    { cx: 16.0, cy: 27.5, rx: 13.0, ry: 2.2 },
  );

  // 3: Wooden Cross & Bench (standalone esplanade prop beside Igrejinha)
  frames[3] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Stone/concrete plinth & white coastal bench on left
      cv.fillRect(4, 21, 11, 3, C.limeWhite);
      cv.fillRect(4, 23, 11, 1, C.wallShadow);
      cv.fillRect(5, 24, 2, 3, C.boardwalkGrey);
      cv.fillRect(12, 24, 2, 3, C.boardwalkGrey);
      // Bench backrest
      cv.fillRect(4, 17, 11, 2, C.limeWhite);
      cv.fillRect(5, 19, 1, 2, C.wallShadow);
      cv.fillRect(13, 19, 1, 2, C.wallShadow);

      // Tall wooden cross on right
      cv.fillRect(19, 23, 8, 4, C.boardwalkGrey);
      cv.fillRect(19, 23, 8, 1, C.limeWhite);
      cv.fillRect(22, 4, 2, 20, C.woodTrunk);
      cv.fillRect(22, 4, 1, 20, C.woodLight);
      cv.fillRect(18, 9, 10, 2, C.woodTrunk);
      cv.fillRect(18, 9, 10, 1, C.woodLight);
    },
    { cx: 15.5, cy: 27.5, rx: 12.0, ry: 2.2 },
  );

  // 4..6: Colorful Wooden Fishing Boats
  frames[4] = drawFishingBoat(C.goldAchievement, C.duneLight, C.invertedOchre, C.limeWhite);
  frames[5] = drawFishingBoat(C.portalBlue, C.seaFoam, C.portalBlueDark, C.limeWhite);
  frames[6] = drawFishingBoat(C.woodFrame, C.woodLight, C.barkShadow, C.turtleGreen);

  // 7: Drying Fishing Nets on Wooden Stakes
  frames[7] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Two A-frame wooden stakes
      cv.drawLine(5, 26, 8, 8, C.woodTrunk);
      cv.drawLine(11, 26, 8, 8, C.barkShadow);
      cv.drawLine(21, 26, 24, 8, C.woodTrunk);
      cv.drawLine(27, 26, 24, 8, C.barkShadow);
      // Crossbeam pole
      cv.fillRect(6, 9, 20, 2, C.woodLight);
      // Draped net mesh
      for (let py = 11; py <= 22; py++) {
        const sag = Math.round(Math.sin(((py - 11) / 11) * Math.PI) * 2);
        for (let px = 8; px <= 24; px++) {
          if (py > 18 + Math.round(Math.cos(((px - 16) / 8) * 1.4) * 3)) continue;
          if ((px + py + sag) % 2 === 0) {
            cv.setPx(px, py, (px + py) % 4 === 0 ? C.parchmentShadow : C.walkwayWood);
          }
        }
      }
      // Colorful net floats
      cv.setPx(10, 11, C.terracottaTile);
      cv.setPx(16, 11, C.surfGreen);
      cv.setPx(22, 11, C.terracottaTile);
    },
    { cx: 16.0, cy: 26.5, rx: 11.0, ry: 2.0 },
  );

  // 8..9: Beach Umbrellas
  frames[8] = drawBeachUmbrella(C.lighthouseRed, C.limeWhite);
  frames[9] = drawBeachUmbrella(C.portalBlue, C.goldAchievement);

  // 10: Boombox / Paredão de Som
  frames[10] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Main dual speaker cabinet
      cv.fillRect(6, 10, 20, 17, C.asphaltGraphite);
      cv.fillRect(7, 11, 18, 2, C.asphaltShadow);
      // Handle
      cv.fillRect(12, 7, 8, 3, C.boardwalkGrey);
      cv.fillRect(13, 8, 6, 2, [0, 0, 0, 0]);
      // Left & right woofers
      cv.fillEllipse(11, 20, 3.5, 3.5, C.asphaltShadow);
      cv.drawEllipse(11, 20, 3.2, 3.2, C.boardwalkGrey, false);
      cv.fillEllipse(11, 20, 1.3, 1.3, C.lighthouseRed);

      cv.fillEllipse(21, 20, 3.5, 3.5, C.asphaltShadow);
      cv.drawEllipse(21, 20, 3.2, 3.2, C.boardwalkGrey, false);
      cv.fillEllipse(21, 20, 1.3, 1.3, C.lighthouseRed);
      // Control equalizer bar
      cv.fillRect(8, 13, 16, 2, C.boardwalkGrey);
      cv.setPx(10, 13, C.lighthouseRed);
      cv.setPx(13, 13, C.goldAchievement);
      cv.setPx(16, 13, C.lighthouseRed);
      // Red noise / soundwave arcs above
      cv.drawLine(3, 13, 4, 15, C.lighthouseRed);
      cv.drawLine(2, 17, 3, 20, C.lighthouseRed);
      cv.drawLine(28, 13, 27, 15, C.lighthouseRed);
      cv.drawLine(29, 17, 28, 20, C.lighthouseRed);
    },
    { cx: 16.0, cy: 27.5, rx: 10.5, ry: 2.0 },
  );

  // 11: Wooden Picnic Table & Bench
  frames[11] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Back bench
      cv.fillRect(6, 13, 20, 2, C.woodLight);
      // Table legs
      cv.drawLine(8, 17, 6, 26, C.barkShadow);
      cv.drawLine(23, 17, 25, 26, C.barkShadow);
      // Tabletop planks
      cv.fillRect(4, 16, 24, 5, C.woodTrunk);
      cv.fillRect(4, 16, 24, 2, C.woodLight);
      cv.drawLine(4, 18, 27, 18, C.barkShadow);
      // Front bench
      cv.fillRect(5, 22, 22, 3, C.woodLight);
      cv.fillRect(5, 24, 22, 1, C.woodTrunk);
      cv.fillRect(7, 25, 2, 2, C.barkShadow);
      cv.fillRect(23, 25, 2, 2, C.barkShadow);
    },
    { cx: 16.0, cy: 27.5, rx: 12.0, ry: 2.2 },
  );

  // 12: Wooden Trapiche / Dock
  frames[12] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Pilings
      for (const px of [4, 25]) {
        cv.fillRect(px, 12, 3, 15, C.woodTrunk);
        cv.fillRect(px, 12, 1, 15, C.woodLight);
        cv.fillRect(px, 11, 3, 1, C.parchmentShadow);
      }
      // Pier planks
      cv.fillRect(3, 15, 26, 10, C.walkwayWood);
      for (let y = 15; y <= 23; y += 3) {
        cv.drawLine(3, y, 28, y, C.barkShadow);
        cv.drawLine(3, y + 1, 28, y + 1, C.parchmentShadow);
      }
      // Front support pilings
      cv.fillRect(5, 22, 3, 6, C.barkShadow);
      cv.fillRect(24, 22, 3, 6, C.barkShadow);
    },
    { cx: 16.0, cy: 28.0, rx: 12.5, ry: 2.0 },
  );

  // 13: Amber Path Lantern (16x32 centered in 32x32 bottom-aligned)
  frames[13] = buildSpriteFrame(
    32,
    32,
    (cv) => {
      // Post
      cv.fillRect(15, 11, 2, 17, C.woodTrunk);
      cv.fillRect(15, 11, 1, 17, C.woodLight);
      cv.fillRect(14, 26, 4, 2, C.barkShadow);
      // Lantern bracket & hood
      cv.fillRect(12, 4, 8, 2, C.asphaltGraphite);
      cv.fillRect(14, 3, 4, 1, C.asphaltShadow);
      // Warm turtle-safe amber glass glow
      cv.fillRect(13, 6, 6, 5, C.safeAmberLight);
      cv.fillRect(14, 7, 4, 3, C.goldAchievement);
      cv.setPx(15, 8, C.duneLight);
      cv.fillRect(13, 11, 6, 1, C.asphaltGraphite);
    },
    { cx: 16.0, cy: 28.5, rx: 3.5, ry: 1.2 },
  );

  return packGridSheet(8, 2, 32, 32, frames);
}

// ---------------------------------------------------------------------------
// 6. NPCs (npcs_16x32.png: 10 frames of 16x32)
// ---------------------------------------------------------------------------

function drawNpcFrame(cfg, idleFrame) {
  const dy = idleFrame === 1 ? 1 : 0;
  return buildSpriteFrame(
    16,
    32,
    (cv) => {
      // Shorts / Pants (stay grounded cleanly) + separated legs & shoes
      cv.fillRect(5, 22 + dy, 6, 3 - dy, cfg.pants);
      cv.fillRect(5, 25, 2, 3, C.skinLight);
      cv.fillRect(9, 25, 2, 3, C.skinShade);
      cv.fillRect(5, 28, 2, 2, cfg.shoes);
      cv.fillRect(9, 28, 2, 2, cfg.shoes);

      // Torso / Shirt / Vest (subtle 1px breathing bob)
      cv.fillRect(4, 16 + dy, 8, 6, cfg.shirt);
      cv.fillRect(4, 16 + dy, 2, 6, cfg.shirtHi);
      cv.fillRect(10, 16 + dy, 2, 6, cfg.shirtShade);
      if (cfg.stripe) {
        cv.drawLine(4, 18 + dy, 11, 18 + dy, cfg.stripe);
        cv.drawLine(4, 20 + dy, 11, 20 + dy, cfg.stripe);
      }
      if (cfg.vest) {
        cv.fillRect(4, 16 + dy, 2, 6, cfg.vest);
        cv.fillRect(10, 16 + dy, 2, 6, cfg.vest);
      }

      // Arms
      cv.fillRect(3, 17 + dy, 1, 4, C.skinLight);
      cv.fillRect(12, 17 + dy, 1, 4, C.skinShade);
      cv.setPx(3, 21 + dy, C.skinShade);
      cv.setPx(12, 21 + dy, C.skinShade);

      // Held prop (clipboard or recycle bag)
      if (cfg.clipboard) {
        cv.fillRect(11, 18 + dy, 3, 4, C.woodFrame);
        cv.fillRect(12, 19 + dy, 2, 2, C.parchmentLight);
      }
      if (cfg.recycleBag) {
        cv.fillRect(11, 20 + dy, 3, 5, C.guririPalm);
        cv.setPx(12, 22 + dy, C.limeWhite);
      }

      // Neck
      cv.fillRect(7, 15 + dy, 2, 1, C.skinShade);

      // Rounded Stardew-style Head & Ears
      cv.fillRect(2, 10 + dy, 1, 2, C.skinLight);
      cv.fillRect(13, 10 + dy, 1, 2, C.skinShade);
      cv.fillRect(4, 7 + dy, 8, 7, C.skinLight);
      cv.fillRect(5, 14 + dy, 6, 1, C.skinShade);
      cv.fillRect(10, 8 + dy, 2, 6, C.skinShade);

      // Eyes / Sunglasses & Smile
      if (cfg.sunglasses) {
        cv.fillRect(5, 10 + dy, 6, 2, C.textDark);
        cv.setPx(6, 10 + dy, C.boardwalkGrey);
        cv.setPx(9, 10 + dy, C.boardwalkGrey);
        cv.drawLine(7, 13 + dy, 8, 13 + dy, C.skinShade);
      } else {
        cv.setPx(5, 11 + dy, C.textDark);
        cv.setPx(10, 11 + dy, C.textDark);
        cv.setPx(7, 13 + dy, C.blushCoral);
        cv.setPx(8, 13 + dy, C.blushCoral);
      }

      // Rounded Hair Cap + Side Locks
      cv.fillRect(4, 5 + dy, 8, 2, cfg.hair);
      cv.fillRect(5, 4 + dy, 6, 1, cfg.hair);
      cv.fillRect(3, 6 + dy, 10, 2, cfg.hair);
      cv.setPx(4, 8 + dy, cfg.hair);
      cv.setPx(11, 8 + dy, cfg.hair);
      cv.setPx(5, 8 + dy, cfg.hair);

      if (cfg.cap) {
        cv.fillRect(4, 4 + dy, 8, 2, cfg.cap);
        cv.fillRect(2, 6 + dy, 4, 1, cfg.capAccent || cfg.cap);
        // Headphones
        cv.fillRect(3, 9 + dy, 1, 3, C.boardwalkGrey);
        cv.fillRect(12, 9 + dy, 1, 3, C.boardwalkGrey);
      }
      if (cfg.strawHat) {
        cv.fillRect(2, 6 + dy, 12, 2, C.goldenSand);
        cv.fillRect(4, 3 + dy, 8, 3, C.duneLight);
        cv.drawLine(4, 5 + dy, 11, 5 + dy, C.terracottaTile);
      }
      if (cfg.sunHat) {
        cv.fillRect(2, 6 + dy, 12, 1, C.duneLight);
        cv.fillRect(5, 4 + dy, 6, 2, C.parchmentShadow);
      }
    },
    { cx: 7.5, cy: 30.0, rx: 5.0, ry: 1.3 },
  );
}

function drawNpcsSheet() {
  const configs = [
    // 0..1: DJ Poluidor
    {
      shirt: C.lighthouseRed,
      shirtHi: C.blushCoral,
      shirtShade: C.pillarWine,
      pants: C.asphaltGraphite,
      shoes: C.asphaltShadow,
      hair: C.hairDark,
      sunglasses: true,
      cap: C.asphaltGraphite,
      capAccent: C.lighthouseRed,
    },
    // 2..3: Ex-DJ Aliado
    {
      shirt: C.restingaAlive,
      shirtHi: C.guririPalm,
      shirtShade: C.coconutLeaf,
      pants: C.asphaltGraphite,
      shoes: C.limeWhite,
      hair: C.hairDark,
      sunglasses: false,
      recycleBag: true,
    },
    // 4..5: Pesquisador(a) TAMAR
    {
      shirt: C.goldenSand,
      shirtHi: C.duneLight,
      shirtShade: C.sandShadow,
      vest: C.portalBlue,
      pants: C.woodFrame,
      shoes: C.woodTrunk,
      hair: C.woodFrame,
      sunHat: true,
      clipboard: true,
    },
    // 6..7: Pescador Caiçara
    {
      shirt: C.portalBlueDark,
      shirtHi: C.portalBlue,
      shirtShade: C.nightSky,
      stripe: C.limeWhite,
      pants: C.sandShadow,
      shoes: C.barkShadow,
      hair: C.hairDark,
      strawHat: true,
    },
    // 8..9: Guardião da Igrejinha / Barqueiro
    {
      shirt: C.parchmentLight,
      shirtHi: C.limeWhite,
      shirtShade: C.parchmentShadow,
      vest: C.turquoiseGuriri,
      pants: C.woodFrame,
      shoes: C.woodTrunk,
      hair: C.woodLight,
    },
  ];

  const frames = [];
  for (const cfg of configs) {
    frames.push(drawNpcFrame(cfg, 0));
    frames.push(drawNpcFrame(cfg, 1));
  }
  return packHorizontalSheet(16, 32, frames);
}

// ---------------------------------------------------------------------------
// Public Entry Point
// ---------------------------------------------------------------------------

export function generateProps(assetsDir) {
  const vegetationTall = packHorizontalSheet(32, 48, [
    drawTallCoconutPalm(0),
    drawTallCoconutPalm(1),
    drawCasuarinaPine(0),
    drawCasuarinaPine(1),
    drawBroadleafTree(),
  ]);

  const vegetationLow = packHorizontalSheet(32, 32, [
    drawGuririDwarfPalm(0),
    drawGuririDwarfPalm(1),
    drawGuririDwarfPalm(2),
    drawMangroveTree(0),
    drawMangroveTree(1),
    drawRestingaShrub(),
  ]);

  const fences = drawFencesSheet();
  const entities = drawEntitiesSheet();
  const props = drawPropsSheet();
  const npcs = drawNpcsSheet();

  const outPaths = {
    vegetationTall: path.join(assetsDir, 'vegetation_32x48.png'),
    vegetationLow: path.join(assetsDir, 'vegetation_32x32.png'),
    fences: path.join(assetsDir, 'fences_16x16.png'),
    entities: path.join(assetsDir, 'entities_16x16.png'),
    props: path.join(assetsDir, 'props_32x32.png'),
    npcs: path.join(assetsDir, 'npcs_16x32.png'),
  };

  savePng(outPaths.vegetationTall, vegetationTall);
  savePng(outPaths.vegetationLow, vegetationLow);
  savePng(outPaths.fences, fences);
  savePng(outPaths.entities, entities);
  savePng(outPaths.props, props);
  savePng(outPaths.npcs, npcs);

  return outPaths;
}
