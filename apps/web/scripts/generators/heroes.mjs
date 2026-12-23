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
// 16x32 Stardew-Style Sprite Frame Builder
// ---------------------------------------------------------------------------

/**
 * Paint a 16x32 character frame on an isolated canvas, apply a crisp #332014
 * silhouette outline around the opaque character, and add a translucent #332014
 * drop shadow underneath the feet.
 */
function buildFrameCanvas(drawFn) {
  const frame = createCanvas(16, 32);
  drawFn(frame);
  frame.outlineSilhouette(C.textDark, {
    bounds: { x: 0, y: 0, w: 16, h: 32 },
    alphaThreshold: 200,
    diagonal: false,
  });
  frame.addDropShadow(7.5, 30.5, 5.0, 1.3, {
    color: C.textDark,
    alpha: 0x4c,
    underlayOnly: true,
  });
  return frame;
}

function getHeroColors(hero) {
  if (hero === 'noah') {
    return {
      isNoah: true,
      hairBase: C.woodFrame,
      hairHi: C.woodLight,
      hairShade: C.hairDark,
      shirtBase: C.turquoiseGuriri,
      shirtHi: C.surfGreen,
      shirtShade: C.oceanMid,
      shirtTrim: C.oceanDeep,
      shortsBase: C.goldenSand,
      shortsHi: C.duneLight,
      shortsShade: C.sandShadow,
      shoeUpper: C.limeWhite,
      shoeAccent: C.woodFrame,
      shoeSole: C.sandShadow,
      packBase: C.restingaAlive,
      packHi: C.guririPalm,
      packShade: C.coconutLeaf,
      packDeep: C.pineBosque,
    };
  }
  return {
    isNoah: false,
    hairBase: C.hairDark,
    hairHi: C.woodFrame,
    hairShade: C.textDark,
    shirtBase: C.goldAchievement,
    shirtHi: C.duneLight,
    shirtShade: C.invertedOchre,
    shirtTrim: C.blushCoral,
    shortsBase: C.restingaAlive,
    shortsHi: C.guririPalm,
    shortsShade: C.coconutLeaf,
    shoeUpper: C.blushCoral,
    shoeAccent: C.limeWhite,
    shoeSole: C.limeWhite,
    packBase: C.coconutLeaf,
    packHi: C.restingaAlive,
    packShade: C.pineBosque,
    packDeep: C.mangroveDeep,
  };
}

function drawLegsFrontOrBack(cv, p, opt) {
  const { isBack = false, stepL = 0, stepR = 0, dy = 0, wide = 0 } = opt;
  const lx = 5 - wide;
  const rx = 9 + wide;
  const shortsY = 22 + dy;

  // Shorts
  cv.fillRect(lx, shortsY, 6 + wide * 2, 3, p.shortsBase);
  cv.fillRect(lx, shortsY, 3 + wide, 2, p.shortsHi);
  cv.fillRect(lx + 4 + wide, shortsY + 1, 2 + wide, 2, p.shortsShade);
  cv.setPx(7, shortsY + 2, p.shortsShade);
  cv.setPx(8, shortsY + 2, p.shortsShade);

  // Legs + Sneakers
  const drawSingleLeg = (x, step, isLeftSide) => {
    const legTop = 25 + dy;
    const footY = 28 + dy + step;
    const legColor = isLeftSide && !isBack ? C.skinLight : C.skinShade;
    const legH = Math.max(2, footY - legTop);
    cv.fillRect(x, legTop, 2, legH, legColor);

    cv.fillRect(x, footY, 2, 2, p.shoeUpper);
    cv.setPx(x + 1, footY + 1, p.shoeAccent);
    if (step < 0) {
      cv.fillRect(x, footY + 1, 2, 1, p.shoeSole);
    } else {
      cv.setPx(x, footY, p.shoeAccent === C.limeWhite ? C.limeWhite : p.shoeUpper);
    }
  };

  drawSingleLeg(lx, stepL, true);
  drawSingleLeg(rx, stepR, false);
}

function drawFrontHeadAndHair(cv, p, dy, blink = false, mouthOpen = false) {
  const y = dy;

  // Ears
  cv.fillRect(2, 9 + y, 1, 2, C.skinLight);
  cv.fillRect(13, 9 + y, 1, 2, C.skinShade);

  // Rounded face base (x=3..12, y=6..14)
  cv.fillRect(4, 6 + y, 8, 8, C.skinLight);
  cv.fillRect(3, 7 + y, 10, 6, C.skinLight);
  cv.fillRect(5, 14 + y, 6, 1, C.skinShade);
  cv.fillRect(12, 8 + y, 1, 5, C.skinShade);
  cv.setPx(11, 13 + y, C.skinShade);
  cv.setPx(4, 13 + y, C.skinShade);

  if (p.isNoah) {
    // Noah messy medium-brown hair + cowlick tufts + choppy bangs
    cv.fillRect(3, 3 + y, 10, 4, p.hairBase);
    cv.fillRect(4, 2 + y, 3, 1, p.hairBase);
    cv.fillRect(8, 2 + y, 3, 1, p.hairBase);
    cv.setPx(5, 2 + y, p.hairHi);
    cv.setPx(9, 2 + y, p.hairHi);
    cv.fillRect(2, 5 + y, 1, 3, p.hairBase);
    cv.fillRect(13, 5 + y, 1, 3, p.hairShade);
    // Top-left sunlit hair highlights
    cv.fillRect(4, 3 + y, 4, 2, p.hairHi);
    cv.setPx(8, 3 + y, p.hairHi);
    // Right/lower hair shadow
    cv.fillRect(10, 4 + y, 3, 2, p.hairShade);
    // Choppy bangs on forehead
    cv.setPx(4, 7 + y, p.hairBase);
    cv.setPx(6, 7 + y, p.hairHi);
    cv.setPx(7, 7 + y, p.hairBase);
    cv.setPx(9, 7 + y, p.hairBase);
    cv.setPx(11, 7 + y, p.hairShade);

    // Dark rectangular eyeglasses (frame in hairDark, clear lens + pupil)
    cv.fillRect(3, 8 + y, 4, 1, C.hairDark);
    cv.fillRect(9, 8 + y, 4, 1, C.hairDark);
    cv.fillRect(3, 10 + y, 4, 1, C.hairDark);
    cv.fillRect(9, 10 + y, 4, 1, C.hairDark);
    cv.setPx(3, 9 + y, C.hairDark);
    cv.setPx(6, 9 + y, C.hairDark);
    cv.setPx(7, 9 + y, C.hairDark);
    cv.setPx(8, 9 + y, C.hairDark);
    cv.setPx(9, 9 + y, C.hairDark);
    cv.setPx(12, 9 + y, C.hairDark);

    if (blink) {
      cv.setPx(4, 9 + y, C.skinShade);
      cv.setPx(5, 9 + y, C.skinShade);
      cv.setPx(10, 9 + y, C.skinShade);
      cv.setPx(11, 9 + y, C.skinShade);
    } else {
      cv.setPx(4, 9 + y, C.dangerWhiteLight);
      cv.setPx(5, 9 + y, C.textDark);
      cv.setPx(10, 9 + y, C.dangerWhiteLight);
      cv.setPx(11, 9 + y, C.textDark);
    }

    // Smile
    if (mouthOpen) {
      cv.fillRect(6, 12 + y, 4, 1, C.limeWhite);
      cv.fillRect(7, 13 + y, 2, 1, C.blushCoral);
    } else {
      cv.setPx(6, 12 + y, C.skinShade);
      cv.fillRect(7, 12 + y, 2, 1, C.limeWhite);
      cv.setPx(9, 12 + y, C.skinShade);
    }
  } else {
    // Isis: Loose shoulder-length dark hair with parted side bangs (NO headband, NO ponytail)
    cv.fillRect(2, 6 + y, 2, 11, p.hairBase);
    cv.fillRect(12, 6 + y, 2, 11, p.hairBase);
    cv.setPx(2, 8 + y, p.hairHi);
    cv.setPx(2, 12 + y, p.hairHi);
    cv.setPx(13, 14 + y, p.hairShade);
    cv.setPx(3, 16 + y, p.hairHi);
    cv.setPx(12, 16 + y, p.hairShade);

    // Crown & parted bangs
    cv.fillRect(3, 3 + y, 10, 4, p.hairBase);
    cv.fillRect(4, 2 + y, 8, 1, p.hairBase);
    cv.fillRect(4, 3 + y, 4, 2, p.hairHi);
    cv.setPx(9, 4 + y, p.hairHi);
    // Parted side bangs leaving small forehead peek at x=6..7
    cv.fillRect(3, 6 + y, 3, 2, p.hairBase);
    cv.setPx(4, 7 + y, p.hairHi);
    cv.fillRect(8, 6 + y, 5, 2, p.hairBase);
    cv.setPx(10, 7 + y, p.hairHi);
    cv.setPx(5, 8 + y, p.hairBase);
    cv.setPx(11, 8 + y, p.hairBase);

    // Expressive dark eyes (2px tall)
    if (blink) {
      cv.fillRect(4, 9 + y, 2, 1, C.textDark);
      cv.fillRect(10, 9 + y, 2, 1, C.textDark);
    } else {
      cv.setPx(4, 9 + y, C.skinLight);
      cv.setPx(5, 9 + y, C.textDark);
      cv.setPx(5, 10 + y, C.hairDark);
      cv.setPx(10, 9 + y, C.textDark);
      cv.setPx(10, 10 + y, C.hairDark);
      cv.setPx(11, 9 + y, C.skinLight);
    }

    // Soft rosy cheeks (#EE8372)
    cv.setPx(4, 11 + y, C.blushCoral);
    cv.setPx(11, 11 + y, C.blushCoral);

    // Warm smile
    if (mouthOpen) {
      cv.fillRect(6, 12 + y, 4, 1, C.limeWhite);
      cv.fillRect(7, 13 + y, 2, 1, C.blushCoral);
    } else {
      cv.setPx(7, 12 + y, C.blushCoral);
      cv.setPx(8, 12 + y, C.blushCoral);
    }
  }
}

function drawFrontTorsoAndArms(cv, p, opt) {
  const { dy = 0, armL = 0, armR = 0, armRaiseR = 0 } = opt;
  const y = dy;

  // Shirt core (x=4..11, y=15..21)
  cv.fillRect(4, 15 + y, 8, 7, p.shirtBase);
  if (p.isNoah) {
    cv.fillRect(4, 15 + y, 4, 4, p.shirtHi);
  } else {
    // Keep Isis sunny yellow crisp, with subtle top-left highlight
    cv.fillRect(4, 15 + y, 2, 2, p.shirtHi);
  }
  cv.fillRect(10, 17 + y, 2, 5, p.shirtShade);
  cv.fillRect(5, 21 + y, 7, 1, p.shirtShade);

  // Neck + Collar
  cv.fillRect(7, 15 + y, 2, 1, C.skinShade);
  cv.setPx(6, 15 + y, p.shirtTrim);
  cv.setPx(9, 15 + y, p.shirtTrim);
  cv.fillRect(7, 16 + y, 2, 1, p.shirtTrim);

  // Olive backpack straps on shoulders
  cv.fillRect(5, 15 + y, 1, 5, p.packBase);
  cv.fillRect(10, 15 + y, 1, 5, p.packShade);

  // Small green sea-turtle emblem on chest
  cv.setPx(8, 18 + y, C.turtleGreen);
  cv.setPx(9, 18 + y, C.guririPalm);
  cv.setPx(9, 19 + y, C.turtleGreen);

  // Isis shoulder-length hair locks sitting naturally over shoulders (drawn before raised arm so pointing hand stays clearly visible)
  if (!p.isNoah) {
    cv.fillRect(2, 14 + y, 2, 3, p.hairBase);
    cv.fillRect(12, 14 + y, 2, armRaiseR > 0 ? 1 : 3, p.hairBase);
    cv.setPx(3, 16 + y, p.hairHi);
    if (armRaiseR === 0) cv.setPx(12, 16 + y, p.hairShade);
  }

  // Left arm (viewer's left, x=2..3)
  const ayL = 15 + y + armL;
  cv.fillRect(2, ayL, 2, 3, p.isNoah ? p.shirtHi : p.shirtBase);
  cv.fillRect(2, ayL + 2, 2, 1, p.shirtTrim);
  cv.fillRect(2, ayL + 3, 2, 3, C.skinLight);
  if (p.isNoah) {
    cv.fillRect(2, ayL + 4, 2, 1, C.portalBlue);
  }

  // Right arm (viewer's right, x=12..14)
  if (armRaiseR > 0) {
    cv.fillRect(12, 15 + y, 2, 2, p.shirtBase);
    cv.setPx(12, 16 + y, p.shirtTrim);
    if (armRaiseR === 1) {
      cv.fillRect(12, 13 + y, 2, 2, C.skinLight);
    } else {
      // Pointing / waving diagonally up-right, clearly in front of hair/head outline
      cv.fillRect(13, 13 + y, 2, 2, C.skinLight);
      cv.fillRect(13, 11 + y, 2, 2, C.skinLight);
      cv.setPx(14, 10 + y, C.skinLight);
    }
  } else {
    const ayR = 15 + y + armR;
    cv.fillRect(12, ayR, 2, 3, p.shirtShade);
    cv.fillRect(12, ayR + 2, 2, 1, p.shirtTrim);
    cv.fillRect(12, ayR + 3, 2, 3, C.skinShade);
  }
}

function drawBackHeadAndBody(cv, p, opt) {
  const { dy = 0, legDy = dy, armL = 0, armR = 0, stepL = 0, stepR = 0, wide = 0 } = opt;
  const y = dy;

  // Back of head + hair
  cv.fillRect(3, 3 + y, 10, 11, p.hairBase);
  cv.fillRect(4, 2 + y, 8, 2, p.hairBase);
  cv.fillRect(4, 3 + y, 5, 3, p.hairHi);
  cv.fillRect(10, 6 + y, 3, 7, p.hairShade);
  if (p.isNoah) {
    cv.fillRect(4, 2 + y, 3, 1, p.hairBase);
    cv.fillRect(8, 2 + y, 3, 1, p.hairBase);
    cv.setPx(5, 2 + y, p.hairHi);
    cv.setPx(9, 2 + y, p.hairHi);
    cv.fillRect(2, 5 + y, 1, 4, p.hairBase);
    cv.fillRect(13, 5 + y, 1, 4, p.hairShade);
    cv.fillRect(4, 13 + y, 8, 2, C.skinShade);
  } else {
    // Isis loose shoulder-length hair down back (NO ponytail, NO headband)
    cv.fillRect(2, 6 + y, 12, 10, p.hairBase);
    cv.fillRect(4, 3 + y, 4, 3, p.hairHi);
    cv.fillRect(5, 9 + y, 2, 5, p.hairHi);
    cv.fillRect(9, 8 + y, 2, 6, p.hairHi);
    cv.fillRect(11, 7 + y, 3, 8, p.hairShade);
    cv.setPx(3, 16 + y, p.hairBase);
    cv.setPx(4, 16 + y, p.hairHi);
    cv.setPx(11, 16 + y, p.hairBase);
    cv.setPx(12, 16 + y, p.hairShade);
  }

  // Arms
  const ayL = 15 + y + armL;
  const ayR = 15 + y + armR;
  cv.fillRect(2, ayL, 2, 3, p.shirtBase);
  cv.fillRect(2, ayL + 2, 2, 1, p.shirtTrim);
  cv.fillRect(2, ayL + 3, 2, 3, C.skinShade);

  cv.fillRect(12, ayR, 2, 3, p.shirtShade);
  cv.fillRect(12, ayR + 2, 2, 1, p.shirtTrim);
  cv.fillRect(12, ayR + 3, 2, 3, C.skinLight);
  if (p.isNoah) {
    cv.fillRect(12, ayR + 4, 2, 1, C.portalBlue);
  }

  // Shirt & Olive-green backpack
  cv.fillRect(4, 15 + y, 8, 7, p.shirtBase);
  cv.fillRect(4, 15 + y, 8, 7, p.packBase);
  cv.fillRect(5, 15 + y, 4, 2, p.packHi);
  cv.fillRect(4, 18 + y, 8, 1, p.packDeep);
  cv.fillRect(6, 17 + y, 4, 1, C.woodFrame);
  cv.fillRect(5, 19 + y, 6, 3, p.packShade);
  cv.fillRect(10, 16 + y, 2, 5, p.packDeep);

  if (!p.isNoah) {
    cv.fillRect(3, 14 + y, 10, 2, p.hairBase);
    cv.setPx(5, 15 + y, p.hairHi);
    cv.setPx(10, 15 + y, p.hairShade);
  }

  drawLegsFrontOrBack(cv, p, { isBack: true, stepL, stepR, dy: legDy, wide });
}

function drawProfileFrame(cv, p, facingRight, opt) {
  const { dy = 0, legDy = dy, leanX = 0, stride = 0, armSwing = 0, blink = false } = opt;
  // Convert local "facing-right" (rx, width) to frame x
  const fx = (rx, w = 1) => {
    const shifted = rx + leanX;
    return facingRight ? shifted : 16 - shifted - w;
  };
  const y = dy;

  // --- Legs & Shoes in profile ---
  const backX = 6 - stride;
  const frontX = 7 + stride;
  const backLift = stride !== 0 ? -1 : 0;

  // Shorts
  cv.fillRect(fx(5, 6), 22 + legDy, 6, 3, p.shortsBase);
  cv.fillRect(fx(5, 3), 22 + legDy, 3, 2, p.shortsHi);
  cv.fillRect(fx(8, 3), 23 + legDy, 3, 2, p.shortsShade);

  // Back leg
  cv.fillRect(fx(backX, 2), 25 + legDy, 2, 3 + backLift, C.skinShade);
  cv.fillRect(fx(backX, 3), 28 + legDy + backLift, 3, 2, p.shoeSole);
  cv.setPx(fx(backX + 1, 1), 28 + legDy + backLift, p.shoeUpper);

  // Front leg
  cv.fillRect(fx(frontX, 2), 25 + legDy, 2, 3, C.skinLight);
  cv.fillRect(fx(frontX, 3), 28 + legDy, 3, 2, p.shoeUpper);
  cv.setPx(fx(frontX + 2, 1), 29 + legDy, p.shoeAccent);

  // --- Backpack behind torso ---
  cv.fillRect(fx(2, 3), 15 + y, 3, 6, p.packBase);
  cv.fillRect(fx(2, 2), 15 + y, 2, 2, p.packHi);
  cv.fillRect(fx(2, 2), 18 + y, 2, 3, p.packShade);

  // --- Torso ---
  cv.fillRect(fx(5, 6), 15 + y, 6, 7, p.shirtBase);
  if (p.isNoah) {
    cv.fillRect(fx(5, 3), 15 + y, 3, 4, p.shirtHi);
  } else {
    cv.fillRect(fx(5, 2), 15 + y, 2, 2, p.shirtHi);
  }
  cv.fillRect(fx(8, 3), 19 + y, 3, 3, p.shirtShade);
  cv.fillRect(fx(9, 2), 15 + y, 2, 1, p.shirtTrim);
  cv.setPx(fx(10, 1), 18 + y, C.turtleGreen);

  // --- Head & Smooth Profile Face ---
  cv.fillRect(fx(4, 8), 6 + y, 8, 8, C.skinLight);
  cv.fillRect(fx(9, 3), 8 + y, 3, 5, C.skinLight);
  cv.fillRect(fx(5, 6), 14 + y, 6, 1, C.skinShade);

  if (p.isNoah) {
    cv.fillRect(fx(3, 9), 3 + y, 9, 4, p.hairBase);
    cv.fillRect(fx(4, 3), 2 + y, 3, 1, p.hairBase);
    cv.fillRect(fx(8, 3), 2 + y, 3, 1, p.hairBase);
    cv.setPx(fx(5, 1), 2 + y, p.hairHi);
    cv.setPx(fx(9, 1), 2 + y, p.hairHi);
    cv.fillRect(fx(4, 4), 3 + y, 4, 2, p.hairHi);
    cv.fillRect(fx(3, 3), 6 + y, 3, 6, p.hairBase);
    cv.fillRect(fx(3, 2), 9 + y, 2, 3, p.hairShade);
    cv.setPx(fx(6, 1), 9 + y, C.skinLight); // ear peek
    // Bangs over forehead
    cv.setPx(fx(9, 1), 7 + y, p.hairBase);
    cv.setPx(fx(11, 1), 7 + y, p.hairHi);

    // Dark rectangular eyeglasses in profile
    cv.fillRect(fx(8, 4), 8 + y, 4, 1, C.hairDark);
    cv.fillRect(fx(8, 4), 10 + y, 4, 1, C.hairDark);
    cv.setPx(fx(8, 1), 9 + y, C.hairDark);
    cv.setPx(fx(11, 1), 9 + y, C.hairDark);
    cv.fillRect(fx(6, 2), 9 + y, 2, 1, C.hairDark);
    if (blink) {
      cv.fillRect(fx(9, 2), 9 + y, 2, 1, C.skinShade);
    } else {
      cv.setPx(fx(9, 1), 9 + y, C.dangerWhiteLight);
      cv.setPx(fx(10, 1), 9 + y, C.textDark);
    }
    // Smile
    cv.setPx(fx(10, 1), 12 + y, C.limeWhite);
    cv.setPx(fx(11, 1), 12 + y, C.skinShade);
  } else {
    // Isis: Loose shoulder-length dark hair draping down back (NO ponytail, NO headband)
    cv.fillRect(fx(3, 9), 3 + y, 9, 4, p.hairBase);
    cv.fillRect(fx(4, 7), 2 + y, 7, 1, p.hairBase);
    cv.fillRect(fx(4, 4), 3 + y, 4, 2, p.hairHi);
    cv.fillRect(fx(2, 4), 6 + y, 4, 11, p.hairBase);
    cv.fillRect(fx(3, 2), 9 + y, 2, 6, p.hairHi);
    cv.setPx(fx(5, 1), 15 + y, p.hairShade);
    // Side bang framing forehead
    cv.fillRect(fx(8, 3), 6 + y, 3, 2, p.hairBase);
    cv.setPx(fx(10, 1), 7 + y, p.hairHi);
    cv.setPx(fx(6, 1), 9 + y, C.skinLight); // ear peek

    // Eye, rosy cheek, smile
    if (blink) {
      cv.setPx(fx(10, 1), 9 + y, C.textDark);
    } else {
      cv.setPx(fx(10, 1), 9 + y, C.textDark);
      cv.setPx(fx(10, 1), 10 + y, C.hairDark);
    }
    cv.setPx(fx(9, 1), 11 + y, C.blushCoral);
    cv.setPx(fx(10, 1), 12 + y, C.blushCoral);
  }

  // --- Front Arm swinging ---
  const ax = 7 + armSwing;
  cv.fillRect(fx(ax, 2), 15 + y, 2, 3, p.shirtBase);
  cv.fillRect(fx(ax, 2), 17 + y, 2, 1, p.shirtTrim);
  cv.fillRect(fx(ax, 2), 18 + y, 2, 3, C.skinLight);
  if (p.isNoah) {
    cv.setPx(fx(ax, 1), 19 + y, C.portalBlue);
    cv.setPx(fx(ax + 1, 1), 19 + y, C.portalBlueDark);
  }
}

function drawCollectPose(cv, p, stage) {
  if (stage === 0) {
    drawLegsFrontOrBack(cv, p, { dy: 1, stepL: 0, stepR: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 2, armL: 1, armR: 2 });
    drawFrontHeadAndHair(cv, p, 2, false, false);
  } else if (stage === 1) {
    // Deep kneel/crouch down to beach sand
    cv.fillRect(4, 24, 8, 3, p.shortsBase);
    cv.fillRect(4, 24, 4, 2, p.shortsHi);
    cv.fillRect(9, 25, 3, 2, p.shortsShade);
    cv.fillRect(4, 27, 2, 2, C.skinLight);
    cv.fillRect(4, 29, 3, 1, p.shoeUpper);
    cv.fillRect(9, 27, 2, 2, C.skinShade);
    cv.fillRect(9, 28, 3, 2, p.shoeUpper);

    cv.fillRect(4, 18, 8, 6, p.shirtBase);
    if (p.isNoah) cv.fillRect(4, 18, 4, 3, p.shirtHi);
    cv.fillRect(5, 18, 1, 4, p.packBase);
    cv.fillRect(10, 18, 1, 4, p.packShade);
    cv.setPx(8, 21, C.turtleGreen);
    cv.setPx(9, 21, C.guririPalm);

    // Reaching arms down to sand
    cv.fillRect(2, 19, 2, 2, p.shirtBase);
    cv.fillRect(2, 21, 2, 4, C.skinLight);
    if (p.isNoah) cv.fillRect(2, 23, 2, 1, C.portalBlue);
    cv.fillRect(11, 20, 2, 2, p.shirtShade);
    cv.fillRect(11, 22, 2, 5, C.skinLight);
    cv.setPx(12, 27, C.skinLight);

    drawFrontHeadAndHair(cv, p, 4, false, true);
  } else if (stage === 2) {
    drawLegsFrontOrBack(cv, p, { dy: 1, stepL: 0, stepR: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 2, armL: 0, armRaiseR: 1 });
    drawFrontHeadAndHair(cv, p, 2, false, true);
  } else {
    drawLegsFrontOrBack(cv, p, { dy: 0, stepL: 0, stepR: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 1, armL: 0, armR: 0 });
    drawFrontHeadAndHair(cv, p, 1, false, true);
  }
}

function drawInteractPose(cv, p, stage) {
  if (stage === 0) {
    drawLegsFrontOrBack(cv, p, { dy: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 0, armR: -1, armRaiseR: 1 });
    drawFrontHeadAndHair(cv, p, 0, false, true);
  } else if (stage === 1) {
    drawLegsFrontOrBack(cv, p, { dy: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 0, armRaiseR: 2 });
    drawFrontHeadAndHair(cv, p, 0, false, true);
  } else if (stage === 2) {
    drawLegsFrontOrBack(cv, p, { dy: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: -1, armRaiseR: 2 });
    drawFrontHeadAndHair(cv, p, -1, false, true);
  } else {
    drawLegsFrontOrBack(cv, p, { dy: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 0, armRaiseR: 1 });
    drawFrontHeadAndHair(cv, p, 0, false, false);
  }
}

function generateHeroSpritesheet(hero, outPath) {
  const p = getHeroColors(hero);
  const sheet = createCanvas(64, 384);

  const putFrame = (col, row, drawFn) => {
    const frame = buildFrameCanvas(drawFn);
    sheet.blit(frame, col * 16, row * 32);
  };

  // Row 0 (0..3): walk_down & Row 1 (4..7): walk_up
  const walkSteps = [
    { dy: 0, stepL: 0, stepR: -1, armL: 1, armR: -1 },
    { dy: -1, stepL: 0, stepR: 0, armL: 0, armR: 0 },
    { dy: 0, stepL: -1, stepR: 0, armL: -1, armR: 1 },
    { dy: -1, stepL: 0, stepR: 0, armL: 0, armR: 0 },
  ];
  for (let c = 0; c < 4; c++) {
    const s = walkSteps[c];
    putFrame(c, 0, (cv) => {
      drawLegsFrontOrBack(cv, p, { dy: s.dy, stepL: s.stepL, stepR: s.stepR });
      drawFrontTorsoAndArms(cv, p, { dy: s.dy, armL: s.armL, armR: s.armR });
      drawFrontHeadAndHair(cv, p, s.dy);
    });
    putFrame(c, 1, (cv) => drawBackHeadAndBody(cv, p, s));
  }

  // Row 2 (8..11): walk_left & Row 3 (12..15): walk_right
  const profileWalk = [
    { dy: 0, stride: 2, armSwing: -1, leanX: 0 },
    { dy: -1, stride: 0, armSwing: 0, leanX: 0 },
    { dy: 0, stride: -2, armSwing: 1, leanX: 0 },
    { dy: -1, stride: 0, armSwing: 0, leanX: 0 },
  ];
  for (let c = 0; c < 4; c++) {
    putFrame(c, 2, (cv) => drawProfileFrame(cv, p, false, profileWalk[c]));
    putFrame(c, 3, (cv) => drawProfileFrame(cv, p, true, profileWalk[c]));
  }

  // Row 4 (16..19): idle_down (16,17), idle_up (18,19) — feet stay planted while chest/head breathe
  putFrame(0, 4, (cv) => {
    drawLegsFrontOrBack(cv, p, { dy: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 0 });
    drawFrontHeadAndHair(cv, p, 0, false, false);
  });
  putFrame(1, 4, (cv) => {
    drawLegsFrontOrBack(cv, p, { dy: 0 });
    drawFrontTorsoAndArms(cv, p, { dy: 1 });
    drawFrontHeadAndHair(cv, p, 1, true, false);
  });
  putFrame(2, 4, (cv) => drawBackHeadAndBody(cv, p, { dy: 0, legDy: 0 }));
  putFrame(3, 4, (cv) => drawBackHeadAndBody(cv, p, { dy: 1, legDy: 0 }));

  // Row 5 (20..23): idle_left (20,21), idle_right (22,23)
  putFrame(0, 5, (cv) => drawProfileFrame(cv, p, false, { dy: 0, legDy: 0 }));
  putFrame(1, 5, (cv) => drawProfileFrame(cv, p, false, { dy: 1, legDy: 0, blink: true }));
  putFrame(2, 5, (cv) => drawProfileFrame(cv, p, true, { dy: 0, legDy: 0 }));
  putFrame(3, 5, (cv) => drawProfileFrame(cv, p, true, { dy: 1, legDy: 0, blink: true }));

  // Row 6 (24..27): run_down & Row 7 (28..31): run_up
  const runSteps = [
    { dy: 0, stepL: 0, stepR: -2, armL: 1, armR: -2, wide: 1 },
    { dy: -1, stepL: -1, stepR: -1, armL: 0, armR: 0, wide: 0 },
    { dy: 0, stepL: -2, stepR: 0, armL: -2, armR: 1, wide: 1 },
    { dy: -1, stepL: -1, stepR: -1, armL: 0, armR: 0, wide: 0 },
  ];
  for (let c = 0; c < 4; c++) {
    const s = runSteps[c];
    putFrame(c, 6, (cv) => {
      drawLegsFrontOrBack(cv, p, { dy: s.dy, stepL: s.stepL, stepR: s.stepR, wide: s.wide });
      drawFrontTorsoAndArms(cv, p, { dy: s.dy, armL: s.armL, armR: s.armR });
      drawFrontHeadAndHair(cv, p, s.dy, false, true);
    });
    putFrame(c, 7, (cv) => drawBackHeadAndBody(cv, p, s));
  }

  // Row 8 (32..35): run_left & Row 9 (36..39): run_right
  const profileRun = [
    { dy: 0, stride: 3, armSwing: -2, leanX: 1 },
    { dy: -1, stride: 1, armSwing: 0, leanX: 1 },
    { dy: 0, stride: -3, armSwing: 2, leanX: 1 },
    { dy: -1, stride: -1, armSwing: 0, leanX: 1 },
  ];
  for (let c = 0; c < 4; c++) {
    putFrame(c, 8, (cv) => drawProfileFrame(cv, p, false, profileRun[c]));
    putFrame(c, 9, (cv) => drawProfileFrame(cv, p, true, profileRun[c]));
  }

  // Row 10 (40..43): collect
  for (let c = 0; c < 4; c++) {
    putFrame(c, 10, (cv) => drawCollectPose(cv, p, c));
  }

  // Row 11 (44..47): interact
  for (let c = 0; c < 4; c++) {
    putFrame(c, 11, (cv) => drawInteractPose(cv, p, c));
  }

  quantizeToPalette(sheet, PALETTE_HEX);
  savePng(outPath, sheet);
}

// ---------------------------------------------------------------------------
// 64x64 Stardew-Style Character Portraits
// ---------------------------------------------------------------------------

function drawPortraitFrameAndParchment(cv) {
  cv.fillRect(5, 5, 54, 54, C.parchmentLight);
  cv.drawRectOutline(5, 5, 54, 54, C.parchmentShadow, 2);
  cv.drawRectOutline(7, 7, 50, 50, C.parchmentShadow, 1);
  cv.fillRect(5, 5, 4, 3, C.parchmentShadow);
  cv.fillRect(55, 5, 4, 4, C.parchmentShadow);
  cv.setPx(54, 8, C.duneLight);
  cv.setPx(56, 10, C.sandShadow);
  cv.setPx(10, 11, C.parchmentShadow);
  cv.setPx(49, 14, C.parchmentShadow);

  // Stardew wooden bevel frame
  cv.drawRectOutline(0, 0, 64, 64, C.textDark, 1);
  cv.drawRectOutline(1, 1, 62, 62, C.woodFrame, 3);
  cv.fillRect(1, 1, 61, 1, C.woodLight);
  cv.fillRect(1, 1, 1, 61, C.woodLight);
  cv.fillRect(2, 2, 16, 1, C.woodLight);
  cv.fillRect(2, 2, 1, 16, C.woodLight);
  cv.fillRect(2, 62, 61, 1, C.barkShadow);
  cv.fillRect(62, 2, 1, 61, C.barkShadow);
  cv.fillRect(4, 4, 56, 1, C.barkShadow);
  cv.fillRect(4, 4, 1, 56, C.barkShadow);
  cv.fillRect(4, 59, 56, 1, C.woodLight);
  cv.fillRect(59, 4, 1, 56, C.woodLight);
  cv.drawRectOutline(4, 4, 56, 56, C.textDark, 1);

  for (const [px, py] of [
    [2, 2],
    [60, 2],
    [2, 60],
    [60, 60],
  ]) {
    cv.fillRect(px, py, 2, 2, C.barkShadow);
    cv.setPx(px, py, C.woodLight);
  }
  cv.fillRect(20, 2, 6, 1, C.barkShadow);
  cv.fillRect(38, 2, 5, 1, C.woodLight);
  cv.fillRect(24, 61, 7, 1, C.woodLight);
  cv.fillRect(2, 22, 1, 5, C.barkShadow);
  cv.fillRect(61, 34, 1, 6, C.woodLight);
}

function drawTurtleEmblemPortrait(cv, cx, cy) {
  cv.fillRect(cx - 1, cy, 3, 3, C.turtleGreen);
  cv.setPx(cx, cy + 1, C.guririPalm);
  cv.setPx(cx, cy - 1, C.guririPalm);
  cv.setPx(cx - 2, cy, C.guririPalm);
  cv.setPx(cx + 2, cy, C.guririPalm);
  cv.setPx(cx - 1, cy + 3, C.turtleGreen);
  cv.setPx(cx + 1, cy + 3, C.turtleGreen);
}

function drawPortraitBust(hero) {
  const cv = createCanvas(64, 64);
  drawPortraitFrameAndParchment(cv);

  const bust = createCanvas(64, 64);
  const p = getHeroColors(hero);

  // 1. Backpack behind shoulders
  if (p.isNoah) {
    bust.fillEllipse(44, 44, 6, 4, p.packBase);
    bust.fillEllipse(43, 42, 4, 2, p.packHi);
    bust.fillEllipse(20, 44, 5, 3, p.packShade);
  } else {
    bust.fillEllipse(20, 45, 5, 3, p.packBase);
    bust.fillEllipse(44, 45, 5, 3, p.packShade);
  }

  // 2. Isis back hair layer (loose shoulder-length waves, NO headband/ponytail)
  if (!p.isNoah) {
    bust.fillEllipse(32, 31, 17, 17, p.hairBase);
    bust.fillRect(15, 31, 34, 19, p.hairBase);
    bust.fillEllipse(17, 46, 4, 6, p.hairBase);
    bust.fillEllipse(47, 46, 4, 6, p.hairBase);
    bust.fillEllipse(19, 50, 3, 3, p.hairHi);
    bust.fillEllipse(45, 50, 3, 3, p.hairShade);
  }

  // 3. Shoulders & T-shirt
  for (let y = 43; y <= 58; y++) {
    const t = (y - 43) / 15;
    const halfW = Math.round(9 + 11 * Math.pow(t, 0.55));
    for (let x = 32 - halfW; x <= 32 + halfW; x++) {
      let col = p.shirtBase;
      if (p.isNoah) {
        if (x < 28 && y < 53) col = p.shirtHi;
        else if (x > 39 || y > 55) col = p.shirtShade;
      } else {
        // Keep sunny yellow vibrant; subtle 1px top-left shoulder highlight
        if (x < 22 && y <= 46) col = p.shirtHi;
        else if (x > 40 || y > 56) col = p.shirtShade;
      }
      bust.setPx(x, y, col);
    }
  }

  // Curved collar trim
  for (let x = 24; x <= 40; x++) {
    const dy = Math.round(3.5 * Math.cos(((x - 32) / 8) * (Math.PI / 2)));
    bust.fillRect(x, 42 + dy, 1, 2, p.shirtTrim);
  }

  if (!p.isNoah) {
    // Coral sleeve trims on Isis's sunny-yellow tee
    bust.drawLine(14, 53, 18, 57, p.shirtTrim);
    bust.drawLine(14, 54, 17, 57, p.shirtTrim);
    bust.drawLine(50, 53, 46, 57, p.shirtTrim);
    bust.drawLine(50, 54, 47, 57, p.shirtTrim);
  }

  // Olive backpack straps curving over shoulders
  for (let y = 44; y <= 58; y++) {
    const t = (y - 44) / 14;
    const lx = Math.round(23 - t * 2);
    const rx = Math.round(39 + t * 2);
    bust.fillRect(lx, y, 3, 1, p.packBase);
    bust.setPx(lx, y, p.packHi);
    bust.setPx(lx + 2, y, p.packDeep);
    bust.fillRect(rx, y, 3, 1, p.packShade);
    bust.setPx(rx, y, p.packBase);
    bust.setPx(rx + 2, y, p.packDeep);
  }

  drawTurtleEmblemPortrait(bust, 36, 53);

  // 4. Neck & chin shadow
  bust.fillRect(27, 38, 10, 7, C.skinLight);
  bust.fillRect(27, 38, 10, 4, C.skinShade);
  bust.fillRect(34, 38, 3, 7, C.skinShade);
  bust.drawLine(27, 44, 31, 46, C.skinShade);
  bust.drawLine(32, 46, 36, 44, C.skinShade);

  // 5. Ears
  bust.fillEllipse(19, 29, 2.2, 3.5, C.skinLight);
  bust.setPx(19, 29, C.skinShade);
  bust.fillEllipse(45, 29, 2.2, 3.5, C.skinShade);
  bust.setPx(44, 29, C.woodFrame);

  // 6. Smooth face oval
  for (let y = 17; y <= 41; y++) {
    let hw;
    if (y < 24) hw = 10 + Math.round(((y - 17) / 7) * 2.5);
    else if (y <= 31) hw = 12;
    else {
      const k = (y - 31) / 10;
      hw = Math.round(12 * Math.sqrt(Math.max(0, 1 - k * k * 0.88)));
    }
    for (let x = 32 - hw; x <= 32 + hw; x++) {
      let col = C.skinLight;
      if (x >= 32 + hw - 2 || y >= 39) col = C.skinShade;
      bust.setPx(x, y, col);
    }
  }
  bust.fillRect(31, 30, 2, 2, C.skinShade);

  // 7. Hero-specific hair, eyes, glasses, cheeks, smile
  if (p.isNoah) {
    bust.fillEllipse(32, 16.5, 13.5, 6.8, p.hairBase);
    bust.fillEllipse(27, 14.5, 7.5, 3.5, p.hairHi);
    bust.fillRect(18, 18, 3, 7, p.hairBase);
    bust.fillRect(43, 18, 3, 7, p.hairBase);
    bust.fillRect(44, 20, 2, 5, p.hairShade);
    bust.setPx(19, 20, p.hairHi);
    // Messy top cowlick tufts
    bust.drawPattern(26, 8, [
      '....HH..BB..',
      '...HHH..H...',
      '.HHHHHH.HH..',
      'HHHHHHHHHHH.',
    ], {
      H: p.hairHi,
      B: p.hairBase,
      '.': null,
    });
    bust.fillRect(23, 11, 5, 3, p.hairHi);
    bust.fillRect(38, 12, 4, 2, p.hairShade);

    // Wispy diagonal messy bangs across forehead
    bust.drawPattern(20, 17, [
      'HBBBBBBBBBBBBBBBBBBBBBBB',
      'HHBB.HBBBB.BBBBBB.BBBBBS',
      '.HBB..BBBB..BBBBB..BBBSS',
      '..B....BB....BBB....B..S',
      '........B.....B.........',
    ], {
      B: p.hairBase,
      H: p.hairHi,
      S: p.hairShade,
      '.': null,
    });

    // Eyebrows
    bust.fillRect(22, 23, 6, 1, C.hairDark);
    bust.fillRect(36, 23, 6, 1, C.hairDark);

    // Dark rectangular eyeglasses with subtle sky reflection + expressive eyes
    const drawLens = (lx) => {
      bust.drawRectOutline(lx, 24, 10, 7, C.hairDark, 1);
      bust.fillRect(lx + 1, 25, 8, 5, C.parchmentLight);
      bust.fillRect(lx + 1, 25, 4, 2, C.dangerWhiteLight);
      bust.setPx(lx + 5, 25, C.dangerWhiteLight);
      bust.fillEllipse(lx + 4.5, 27.5, 1.8, 1.8, C.woodFrame);
      bust.fillRect(lx + 4, 27, 2, 2, C.textDark);
      bust.setPx(lx + 3, 26, C.limeWhite);
    };
    drawLens(20);
    drawLens(34);
    bust.fillRect(30, 26, 4, 2, C.hairDark);
    bust.fillRect(19, 26, 1, 2, C.hairDark);
    bust.fillRect(44, 26, 1, 2, C.hairDark);

    // Cheerful open smile curving up at corners
    bust.setPx(27, 34, C.textDark);
    bust.drawLine(28, 35, 35, 35, C.textDark);
    bust.setPx(36, 34, C.textDark);
    bust.fillRect(29, 35, 6, 1, C.limeWhite);
    bust.fillRect(30, 36, 4, 1, C.blushCoral);
    bust.drawLine(30, 37, 33, 37, C.skinShade);
  } else {
    // Isis: Loose shoulder-length dark hair with parted side bangs (NO headband, NO ponytail)
    bust.fillEllipse(32, 16.5, 14, 6.5, p.hairBase);
    // Flowing curved hair highlights
    bust.drawLine(22, 13, 29, 13, p.hairHi);
    bust.drawLine(20, 14, 28, 14, p.hairHi);
    bust.drawLine(33, 13, 39, 14, p.hairHi);
    bust.drawLine(20, 16, 26, 17, p.hairHi);

    // Center-left parted side bangs sweeping smoothly across forehead
    bust.drawPattern(18, 15, [
      'BBBBBBBBBBBB.BBBBBBBBBBBBBBB',
      'BBBBBBBBBBB...BBBBBBBBBBBBBB',
      'HBBBBBBBBB.....BBBBBBBBBBBBS',
      'HBBBBBBB........BBBBBBBBBBSS',
      'BBBBBB...........BBBBBBBBBSS',
      'BBBB...............BBBBBBBSS',
      'BBB.................BBBBBBSS',
      'BB...................BBBBBSS',
    ], {
      B: p.hairBase,
      H: p.hairHi,
      S: p.hairShade,
      '.': null,
    });
    // Loose wavy side locks framing cheeks down to shoulders
    bust.fillRect(17, 23, 3, 18, p.hairBase);
    bust.fillRect(44, 23, 3, 18, p.hairBase);
    bust.fillRect(18, 25, 1, 11, p.hairHi);
    bust.fillRect(45, 27, 1, 11, p.hairShade);

    // Delicate eyebrows
    bust.fillRect(22, 23, 5, 1, C.textDark);
    bust.fillRect(37, 23, 5, 1, C.textDark);

    // Expressive dark eyes (rounded with catchlights)
    const drawIsisEye = (ex) => {
      bust.fillRect(ex, 25, 5, 1, C.textDark);
      bust.fillRect(ex + 1, 26, 3, 3, C.hairDark);
      bust.setPx(ex, 27, C.limeWhite);
      bust.setPx(ex + 4, 27, C.limeWhite);
      bust.fillRect(ex + 2, 27, 2, 2, C.textDark);
      bust.setPx(ex + 1, 26, C.limeWhite);
      bust.drawLine(ex + 1, 29, ex + 3, 29, C.skinShade);
    };
    drawIsisEye(22);
    drawIsisEye(37);

    // Soft rosy cheeks (#EE8372)
    bust.fillEllipse(21.5, 31, 2.3, 1.1, C.blushCoral);
    bust.fillEllipse(42.5, 31, 2.3, 1.1, C.blushCoral);

    // Warm friendly open smile
    bust.setPx(28, 34, C.textDark);
    bust.drawLine(29, 35, 34, 35, C.textDark);
    bust.setPx(35, 34, C.textDark);
    bust.fillRect(29, 35, 6, 1, C.limeWhite);
    bust.fillRect(30, 36, 4, 1, C.blushCoral);
    bust.drawLine(30, 37, 33, 37, C.skinShade);
  }

  bust.outlineSilhouette(C.textDark, {
    bounds: { x: 5, y: 5, w: 54, h: 54 },
    alphaThreshold: 200,
    diagonal: false,
  });

  cv.blit(bust, 5, 5, 5, 5, 54, 54);
  quantizeToPalette(cv, PALETTE_HEX);
  return cv;
}

export function generateHeroes(assetsDir) {
  const noahSheetPath = path.join(assetsDir, 'noah.png');
  const isisSheetPath = path.join(assetsDir, 'isis.png');
  const noahPortraitPath = path.join(assetsDir, 'noah_portrait.png');
  const isisPortraitPath = path.join(assetsDir, 'isis_portrait.png');

  generateHeroSpritesheet('noah', noahSheetPath);
  generateHeroSpritesheet('isis', isisSheetPath);

  savePng(noahPortraitPath, drawPortraitBust('noah'));
  savePng(isisPortraitPath, drawPortraitBust('isis'));

  return {
    noah: noahSheetPath,
    isis: isisSheetPath,
    noahPortrait: noahPortraitPath,
    isisPortrait: isisPortraitPath,
  };
}
