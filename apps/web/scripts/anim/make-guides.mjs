import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blit, createImage, savePng } from '../lib/imgproc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GUIDES_DIR = path.resolve(__dirname, '../../assets-raw/anim/guides');

function setPx(img, x, y, rgba) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= img.width || iy >= img.height) return;
  const idx = (iy * img.width + ix) * 4;
  img.data[idx] = rgba[0];
  img.data[idx + 1] = rgba[1];
  img.data[idx + 2] = rgba[2];
  img.data[idx + 3] = rgba[3];
}

function drawLine(img, x0, y0, x1, y1, rgba, thickness = 1) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  const half = Math.floor(thickness / 2);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (let dy = -half; dy <= half; dy++) {
      for (let dx = -half; dx <= half; dx++) {
        if (dx * dx + dy * dy <= (thickness * thickness) / 3 + 0.5) {
          setPx(img, x + dx, y + dy, rgba);
        }
      }
    }
  }
}

function drawCircle(img, cx, cy, r, rgba, filled = false) {
  const r2 = r * r;
  for (let dy = -r - 1; dy <= r + 1; dy++) {
    for (let dx = -r - 1; dx <= r + 1; dx++) {
      const d2 = dx * dx + dy * dy;
      if (filled) {
        if (d2 <= r2) setPx(img, cx + dx, cy + dy, rgba);
      } else if (d2 <= r2 + r && d2 >= r2 - r * 1.5) {
        setPx(img, cx + dx, cy + dy, rgba);
      }
    }
  }
}

function drawRect(img, x, y, w, h, rgba) {
  drawLine(img, x, y, x + w - 1, y, rgba, 1);
  drawLine(img, x, y + h - 1, x + w - 1, y + h - 1, rgba, 1);
  drawLine(img, x, y, x, y + h - 1, rgba, 1);
  drawLine(img, x + w - 1, y, x + w - 1, y + h - 1, rgba, 1);
}

function drawStickCell(pose) {
  const cellW = 256;
  const cellH = 320;
  const cell = createImage(cellW, cellH, [248, 248, 250, 255]);

  // Grid border, vertical center axis (x=128), ground baseline (y=308)
  drawRect(cell, 0, 0, cellW, cellH, [195, 200, 210, 255]);
  for (let y = 8; y < cellH - 8; y += 8) {
    drawLine(cell, 128, y, 128, Math.min(cellH - 8, y + 3), [175, 195, 225, 255], 1);
  }
  drawLine(cell, 16, 308, cellW - 16, 308, [225, 65, 65, 255], 2);

  const cx = 128;
  const bob = pose.bob ?? 0;
  const lean = pose.lean ?? 0;

  const headY = 96 + bob;
  const neckY = 128 + bob;
  const shoulderY = 136 + bob;
  const hipY = 212 + bob;

  // Torso & head
  drawCircle(cell, cx + lean, headY, 28, [55, 65, 85, 255], false);
  drawLine(cell, cx + lean, neckY, cx, hipY, [45, 55, 75, 255], 6);
  drawLine(cell, cx - 22 + lean, shoulderY, cx + 22 + lean, shoulderY, [45, 55, 75, 255], 5);
  drawLine(cell, cx - 16, hipY, cx + 16, hipY, [45, 55, 75, 255], 5);

  // Legs: back leg first (purple), front leg second (blue)
  const [lxKnee, lyKnee, lxFoot, lyFoot] = pose.leftLeg;
  const [rxKnee, ryKnee, rxFoot, ryFoot] = pose.rightLeg;

  drawLine(cell, cx - 12, hipY, cx + lxKnee, lyKnee, [130, 80, 175, 255], 6);
  drawLine(cell, cx + lxKnee, lyKnee, cx + lxFoot, lyFoot, [130, 80, 175, 255], 6);
  drawCircle(cell, cx + lxFoot, lyFoot, 6, [130, 80, 175, 255], true);

  drawLine(cell, cx + 12, hipY, cx + rxKnee, ryKnee, [40, 120, 210, 255], 6);
  drawLine(cell, cx + rxKnee, ryKnee, cx + rxFoot, ryFoot, [40, 120, 210, 255], 6);
  drawCircle(cell, cx + rxFoot, ryFoot, 6, [40, 120, 210, 255], true);

  // Arms: left (orange) & right (teal)
  const [lxElbow, lyElbow, lxHand, lyHand] = pose.leftArm;
  const [rxElbow, ryElbow, rxHand, ryHand] = pose.rightArm;

  drawLine(cell, cx - 22 + lean, shoulderY, cx + lxElbow, lyElbow, [220, 120, 40, 255], 5);
  drawLine(cell, cx + lxElbow, lyElbow, cx + lxHand, lyHand, [220, 120, 40, 255], 5);
  drawCircle(cell, cx + lxHand, lyHand, 5, [220, 120, 40, 255], true);

  drawLine(cell, cx + 22 + lean, shoulderY, cx + rxElbow, ryElbow, [35, 165, 145, 255], 5);
  drawLine(cell, cx + rxElbow, ryElbow, cx + rxHand, ryHand, [35, 165, 145, 255], 5);
  drawCircle(cell, cx + rxHand, ryHand, 5, [35, 165, 145, 255], true);

  return cell;
}

function buildWalkGuide() {
  const sheet = createImage(768, 640);
  // 6 distinct walk poses: contact, down, passing, high/up, opposite contact, opposite passing
  const poses = [
    // 0: Contact (left leg forward, right leg back)
    {
      bob: 2,
      lean: 4,
      leftLeg: [-24, 258, -42, 304],
      rightLeg: [20, 260, 42, 300],
      leftArm: [-30, 174, -44, 206],
      rightArm: [34, 172, 48, 198],
    },
    // 1: Down / Recoil (weight drops onto front leg)
    {
      bob: 10,
      lean: 5,
      leftLeg: [-14, 260, -18, 304],
      rightLeg: [26, 266, 52, 294],
      leftArm: [-24, 180, -32, 214],
      rightArm: [32, 178, 42, 208],
    },
    // 2: Passing (left leg vertical, right leg swings forward)
    {
      bob: 0,
      lean: 3,
      leftLeg: [-8, 258, -8, 304],
      rightLeg: [20, 246, 4, 286],
      leftArm: [-22, 176, -18, 210],
      rightArm: [24, 174, 18, 206],
    },
    // 3: High-point / Up (push off, knee lifted)
    {
      bob: -8,
      lean: 4,
      leftLeg: [-24, 250, -34, 296],
      rightLeg: [28, 238, 16, 276],
      leftArm: [-32, 164, -42, 194],
      rightArm: [36, 162, 48, 188],
    },
    // 4: Opposite Contact (mirror of pose 0: right leg planted, left leg stepping, left arm forward, right arm back)
    {
      bob: 2,
      lean: -4,
      leftLeg: [-20, 260, -42, 300],
      rightLeg: [24, 258, 42, 304],
      leftArm: [-34, 172, -48, 198],
      rightArm: [30, 174, 44, 206],
    },
    // 5: Opposite Passing (mirror of pose 2: right leg vertical, left leg swings forward)
    {
      bob: 0,
      lean: -3,
      leftLeg: [-20, 246, -4, 286],
      rightLeg: [8, 258, 8, 304],
      leftArm: [-24, 174, -18, 206],
      rightArm: [22, 176, 18, 210],
    },
  ];

  poses.forEach((pose, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    blit(sheet, drawStickCell(pose), col * 256, row * 320);
  });

  savePng(path.join(GUIDES_DIR, 'guide_walk_3x2.png'), sheet);
}

function buildIdleGuide() {
  const sheet = createImage(768, 640);
  const idlePoses = [
    // 0: Neutral stance
    {
      bob: 0,
      lean: 0,
      leftLeg: [-14, 260, -16, 304],
      rightLeg: [14, 260, 16, 304],
      leftArm: [-26, 174, -28, 212],
      rightArm: [26, 174, 28, 212],
    },
    // 1: Slight inhale (-3px shoulders/head)
    {
      bob: -3,
      lean: 0,
      leftLeg: [-14, 260, -16, 304],
      rightLeg: [14, 260, 16, 304],
      leftArm: [-27, 171, -30, 209],
      rightArm: [27, 171, 30, 209],
    },
    // 2: Peak breath / gentle breeze sway (-5px)
    {
      bob: -5,
      lean: 1,
      leftLeg: [-14, 260, -16, 304],
      rightLeg: [14, 260, 16, 304],
      leftArm: [-28, 169, -31, 207],
      rightArm: [28, 169, 31, 207],
    },
    // 3: Relaxed return (-2px)
    {
      bob: -2,
      lean: 0,
      leftLeg: [-14, 260, -16, 304],
      rightLeg: [14, 260, 16, 304],
      leftArm: [-26, 172, -29, 210],
      rightArm: [26, 172, 29, 210],
    },
  ];

  idlePoses.forEach((pose, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    blit(sheet, drawStickCell(pose), col * 256, row * 320);
  });

  // Cells 4 and 5 explicitly marked empty
  for (const idx of [4, 5]) {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const empty = createImage(256, 320, [235, 235, 238, 255]);
    drawRect(empty, 0, 0, 256, 320, [195, 200, 210, 255]);
    drawLine(empty, 24, 24, 232, 296, [180, 180, 190, 255], 3);
    drawLine(empty, 232, 24, 24, 296, [180, 180, 190, 255], 3);
    blit(sheet, empty, col * 256, row * 320);
  }

  savePng(path.join(GUIDES_DIR, 'guide_idle_3x2.png'), sheet);
}

function buildTileGuide() {
  const sheet = createImage(1024, 128, [242, 247, 250, 255]);
  for (let col = 0; col < 8; col++) {
    const x0 = col * 128;
    drawRect(sheet, x0, 0, 128, 128, [160, 185, 205, 255]);
    // Seamless wrap flow hints
    const offset = col * 16;
    for (let k = 0; k < 3; k++) {
      const y = 24 + k * 36;
      const sx = x0 + ((offset + k * 28) % 96) + 8;
      drawLine(sheet, sx, y, sx + 22, y - 4, [90, 165, 195, 255], 2);
    }
  }
  savePng(path.join(GUIDES_DIR, 'guide_tile_128.png'), sheet);
}

function buildFoamGuide() {
  const sheet = createImage(256, 288, [245, 248, 250, 255]);
  const offsets = [0, 5, 10, 12, 8, 3];
  for (let row = 0; row < 6; row++) {
    const y0 = row * 48;
    drawRect(sheet, 0, y0, 256, 48, [175, 195, 210, 255]);
    const waveY = y0 + 26 - offsets[row];
    for (let x = 8; x < 248; x += 2) {
      const dy = Math.round(Math.sin((x / 256) * Math.PI * 6 + row * 0.4) * 4);
      setPx(sheet, x, waveY + dy, [60, 150, 185, 255]);
      setPx(sheet, x, waveY + dy + 1, [60, 150, 185, 255]);
    }
  }
  savePng(path.join(GUIDES_DIR, 'guide_foam_1x6.png'), sheet);
}

function buildParticleGuide() {
  const sheet = createImage(128, 32, [246, 246, 248, 255]);
  const radii = [3, 6, 9, 4];
  for (let col = 0; col < 4; col++) {
    const x0 = col * 32;
    drawRect(sheet, x0, 0, 32, 32, [190, 195, 205, 255]);
    drawCircle(sheet, x0 + 16, 16, radii[col], [95, 145, 190, 255], false);
  }
  savePng(path.join(GUIDES_DIR, 'guide_particle_4x1.png'), sheet);
}

function buildFoliageGuide() {
  const sheet = createImage(1024, 640, [246, 248, 244, 255]);
  const swayShifts = [-8, 0, 8, 2];
  for (let row = 0; row < 2; row++) {
    const r = row === 0 ? 64 : 88;
    const cyBase = row === 0 ? 180 : 160;
    for (let col = 0; col < 4; col++) {
      const x0 = col * 256;
      const y0 = row * 320;
      drawRect(sheet, x0, y0, 256, 320, [185, 198, 180, 255]);
      // Vertical center axis & bottom-center canopy anchor line
      for (let y = y0 + 12; y < y0 + 308; y += 8) {
        drawLine(sheet, x0 + 128, y, x0 + 128, Math.min(y0 + 308, y + 3), [175, 195, 170, 255], 1);
      }
      drawLine(sheet, x0 + 24, y0 + 300, x0 + 232, y0 + 300, [215, 70, 70, 255], 2);
      drawCircle(sheet, x0 + 128 + swayShifts[col], y0 + cyBase, r, [65, 145, 75, 255], false);
      drawCircle(sheet, x0 + 128, y0 + 300, 4, [215, 70, 70, 255], true);
    }
  }
  savePng(path.join(GUIDES_DIR, 'guide_foliage_4x2.png'), sheet);
}

buildWalkGuide();
buildIdleGuide();
buildTileGuide();
buildFoamGuide();
buildParticleGuide();
buildFoliageGuide();

console.log(`Guias gerados em ${GUIDES_DIR}`);
