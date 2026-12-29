import type { ZoneId } from './hdZones';

export type Species = 'coqueiro' | 'coqueirinho' | 'mangue' | 'copa_redonda' | 'casuarina';

export interface WaterLayerDef {
  kind: 'sea' | 'river';
  mask: string;
  flow: { x: number; y: number };
  alpha: number;
}

export interface FoamDef {
  x: number;
  y: number;
  /** Clockwise rotation in degrees along the local surf tangent (Phaser setAngle). */
  angle: number;
}

export interface FoliageDef {
  species: Species;
  size: 'p' | 'g';
  x: number;
  baseY: number;
  canopyOffsetY?: number;
  flip?: boolean;
}

/**
 * Vertical distance in px from ground trunk base (`baseY`) to the bottom of the
 * tightly cropped canopy frame (`origin(0.5, 1)`).
 */
export const CANOPY_OFFSET_Y: Record<Species, Record<'p' | 'g', number>> = {
  coqueiro: { p: 25, g: 34 },
  coqueirinho: { p: 0, g: 0 },
  mangue: { p: 12, g: 16 },
  copa_redonda: { p: 16, g: 22 },
  casuarina: { p: 18, g: 24 },
};

export interface AmbientDef {
  water: WaterLayerDef[];
  foam: FoamDef[];
  foliage: FoliageDef[];
  clouds: { alpha: number; speed: number };
  particles: 'leaf' | 'sand' | 'both';
}

export const AMBIENT: Record<ZoneId, AmbientDef> = {
  norte: {
    water: [
      { kind: 'sea', mask: 'mask_norte_sea', flow: { x: -8, y: 4 }, alpha: 0.46 },
      { kind: 'river', mask: 'mask_norte_river', flow: { x: 2, y: 14 }, alpha: 0.4 },
    ],
    foam: [
      { x: 1101, y: 220, angle: 80 },
      { x: 1085, y: 440, angle: 85 },
      { x: 1098, y: 620, angle: 86 },
    ],
    foliage: [
      // Coqueiros (praia, farol, vila, Acqua Park)
      { species: 'coqueiro', size: 'p', x: 668, baseY: 200, canopyOffsetY: 22 },
      { species: 'coqueiro', size: 'p', x: 753, baseY: 192, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 789, baseY: 180, canopyOffsetY: 22 },
      { species: 'coqueiro', size: 'p', x: 827, baseY: 278, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 853, baseY: 276, canopyOffsetY: 24 },
      { species: 'coqueiro', size: 'p', x: 885, baseY: 278, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 478, baseY: 434, canopyOffsetY: 20 },
      { species: 'coqueiro', size: 'p', x: 504, baseY: 444, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 538, baseY: 550, canopyOffsetY: 20 },
      { species: 'coqueiro', size: 'p', x: 686, baseY: 562, canopyOffsetY: 18, flip: true },
      { species: 'coqueiro', size: 'p', x: 714, baseY: 574, canopyOffsetY: 18 },
      { species: 'coqueiro', size: 'p', x: 750, baseY: 562, canopyOffsetY: 18, flip: true },
      { species: 'coqueiro', size: 'p', x: 462, baseY: 348, canopyOffsetY: 22 },
      { species: 'coqueiro', size: 'p', x: 122, baseY: 685, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 266, baseY: 718, canopyOffsetY: 22 },
      // Coqueirinhos (restinga leste e TAMAR)
      { species: 'coqueirinho', size: 'g', x: 938, baseY: 288 },
      { species: 'coqueirinho', size: 'p', x: 960, baseY: 325, flip: true },
      { species: 'coqueirinho', size: 'g', x: 942, baseY: 416 },
      { species: 'coqueirinho', size: 'p', x: 966, baseY: 448, flip: true },
      { species: 'coqueirinho', size: 'g', x: 940, baseY: 492 },
      { species: 'coqueirinho', size: 'p', x: 965, baseY: 532, flip: true },
      { species: 'coqueirinho', size: 'g', x: 942, baseY: 578 },
      { species: 'coqueirinho', size: 'g', x: 958, baseY: 632, flip: true },
      { species: 'coqueirinho', size: 'p', x: 942, baseY: 678 },
      { species: 'coqueirinho', size: 'g', x: 966, baseY: 722, flip: true },
      // Mangues (margens do Rio Cricaré)
      { species: 'mangue', size: 'g', x: 255, baseY: 178 },
      { species: 'mangue', size: 'p', x: 210, baseY: 175, flip: true },
      { species: 'mangue', size: 'g', x: 436, baseY: 134 },
      { species: 'mangue', size: 'g', x: 474, baseY: 138, flip: true },
      { species: 'mangue', size: 'g', x: 345, baseY: 104 },
      { species: 'mangue', size: 'g', x: 532, baseY: 134, flip: true },
      { species: 'mangue', size: 'g', x: 358, baseY: 345 },
      { species: 'mangue', size: 'p', x: 382, baseY: 378, flip: true },
      { species: 'mangue', size: 'g', x: 456, baseY: 534 },
      { species: 'mangue', size: 'g', x: 524, baseY: 620, flip: true },
      { species: 'mangue', size: 'g', x: 672, baseY: 688 },
      // Copas redondas (área rural e bosque oeste)
      { species: 'copa_redonda', size: 'g', x: 95, baseY: 202 },
      { species: 'copa_redonda', size: 'p', x: 42, baseY: 242, flip: true },
      { species: 'copa_redonda', size: 'g', x: 132, baseY: 342 },
      { species: 'copa_redonda', size: 'g', x: 65, baseY: 688, flip: true },
      { species: 'copa_redonda', size: 'g', x: 108, baseY: 718 },
      { species: 'copa_redonda', size: 'p', x: 28, baseY: 728, flip: true },
      { species: 'copa_redonda', size: 'g', x: 630, baseY: 78 },
    ],
    clouds: { alpha: 0.22, speed: 12 },
    particles: 'both',
  },
  centro: {
    water: [
      { kind: 'sea', mask: 'mask_centro_sea', flow: { x: -8, y: 4 }, alpha: 0.46 },
      { kind: 'river', mask: 'mask_centro_river', flow: { x: 0, y: 14 }, alpha: 0.4 },
    ],
    foam: [
      { x: 1175, y: 130, angle: 75 },
      { x: 1228, y: 280, angle: 79 },
      { x: 1241, y: 520, angle: 101 },
      { x: 1225, y: 660, angle: 92 },
    ],
    foliage: [
      // Coqueiros (orla, casas, calçadão)
      { species: 'coqueiro', size: 'p', x: 562, baseY: 166, canopyOffsetY: 30 },
      { species: 'coqueiro', size: 'p', x: 652, baseY: 136, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 617, baseY: 284, canopyOffsetY: 22 },
      { species: 'coqueiro', size: 'p', x: 648, baseY: 304, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 862, baseY: 298, canopyOffsetY: 30 },
      { species: 'coqueiro', size: 'p', x: 492, baseY: 472, canopyOffsetY: 36, flip: true },
      { species: 'coqueiro', size: 'p', x: 620, baseY: 470, canopyOffsetY: 34 },
      { species: 'coqueiro', size: 'p', x: 548, baseY: 640, canopyOffsetY: 26, flip: true },
      { species: 'coqueiro', size: 'p', x: 720, baseY: 598, canopyOffsetY: 36 },
      { species: 'coqueiro', size: 'p', x: 720, baseY: 750, canopyOffsetY: 18, flip: true },
      { species: 'coqueiro', size: 'p', x: 928, baseY: 728, canopyOffsetY: 30 },
      { species: 'coqueiro', size: 'p', x: 1046, baseY: 150, canopyOffsetY: 18, flip: true },
      { species: 'coqueiro', size: 'p', x: 486, baseY: 152, canopyOffsetY: 22 },
      { species: 'coqueiro', size: 'p', x: 866, baseY: 86, canopyOffsetY: 26, flip: true },
      // Coqueirinhos (restinga leste da orla)
      { species: 'coqueirinho', size: 'p', x: 1018, baseY: 108 },
      { species: 'coqueirinho', size: 'g', x: 1015, baseY: 198, flip: true },
      { species: 'coqueirinho', size: 'g', x: 1035, baseY: 252 },
      { species: 'coqueirinho', size: 'p', x: 1028, baseY: 305, flip: true },
      { species: 'coqueirinho', size: 'p', x: 1018, baseY: 360 },
      { species: 'coqueirinho', size: 'g', x: 1025, baseY: 476, flip: true },
      { species: 'coqueirinho', size: 'p', x: 1018, baseY: 548 },
      { species: 'coqueirinho', size: 'g', x: 1030, baseY: 626, flip: true },
      { species: 'coqueirinho', size: 'p', x: 1015, baseY: 696 },
      // Mangues (margens do Rio Mariricu)
      { species: 'mangue', size: 'g', x: 285, baseY: 152 },
      { species: 'mangue', size: 'g', x: 316, baseY: 198, flip: true },
      { species: 'mangue', size: 'g', x: 330, baseY: 260 },
      { species: 'mangue', size: 'p', x: 298, baseY: 338, flip: true },
      { species: 'mangue', size: 'g', x: 448, baseY: 84 },
      { species: 'mangue', size: 'g', x: 502, baseY: 162, flip: true },
      { species: 'mangue', size: 'g', x: 432, baseY: 562 },
      { species: 'mangue', size: 'g', x: 490, baseY: 644, flip: true },
      { species: 'mangue', size: 'g', x: 295, baseY: 650 },
      { species: 'mangue', size: 'g', x: 322, baseY: 695, flip: true },
      // Copas redondas (pórtico oeste e área verde)
      { species: 'copa_redonda', size: 'g', x: 38, baseY: 86 },
      { species: 'copa_redonda', size: 'g', x: 85, baseY: 86, flip: true },
      { species: 'copa_redonda', size: 'g', x: 82, baseY: 222 },
      { species: 'copa_redonda', size: 'g', x: 228, baseY: 495, flip: true },
      { species: 'copa_redonda', size: 'g', x: 115, baseY: 730 },
    ],
    clouds: { alpha: 0.22, speed: 12 },
    particles: 'both',
  },
  sul: {
    water: [
      { kind: 'sea', mask: 'mask_sul_sea', flow: { x: -8, y: 4 }, alpha: 0.46 },
      { kind: 'river', mask: 'mask_sul_river', flow: { x: 0, y: 14 }, alpha: 0.4 },
    ],
    foam: [
      { x: 1137, y: 130, angle: 96 },
      { x: 1121, y: 300, angle: 85 },
      { x: 1173, y: 490, angle: 80 },
      { x: 1233, y: 650, angle: 72 },
    ],
    foliage: [
      // Casuarinas (Bosque da Praia de Guriri Sul)
      { species: 'casuarina', size: 'g', x: 746, baseY: 448, canopyOffsetY: 26 },
      { species: 'casuarina', size: 'g', x: 780, baseY: 440, canopyOffsetY: 24, flip: true },
      { species: 'casuarina', size: 'g', x: 822, baseY: 434, canopyOffsetY: 24 },
      { species: 'casuarina', size: 'g', x: 804, baseY: 488, canopyOffsetY: 22, flip: true },
      { species: 'casuarina', size: 'g', x: 852, baseY: 496, canopyOffsetY: 22 },
      { species: 'casuarina', size: 'g', x: 774, baseY: 536, canopyOffsetY: 24, flip: true },
      { species: 'casuarina', size: 'g', x: 832, baseY: 546, canopyOffsetY: 24 },
      { species: 'casuarina', size: 'g', x: 868, baseY: 546, canopyOffsetY: 24, flip: true },
      { species: 'casuarina', size: 'g', x: 798, baseY: 622, canopyOffsetY: 26 },
      { species: 'casuarina', size: 'g', x: 842, baseY: 608, canopyOffsetY: 24, flip: true },
      { species: 'casuarina', size: 'g', x: 872, baseY: 606, canopyOffsetY: 24 },
      { species: 'casuarina', size: 'p', x: 750, baseY: 706, canopyOffsetY: 20, flip: true },
      { species: 'casuarina', size: 'p', x: 890, baseY: 712, canopyOffsetY: 20 },
      // Coqueiros
      { species: 'coqueiro', size: 'p', x: 544, baseY: 72, canopyOffsetY: 24 },
      { species: 'coqueiro', size: 'p', x: 656, baseY: 136, canopyOffsetY: 38, flip: true },
      { species: 'coqueiro', size: 'p', x: 458, baseY: 208, canopyOffsetY: 34 },
      { species: 'coqueiro', size: 'p', x: 658, baseY: 344, canopyOffsetY: 38, flip: true },
      { species: 'coqueiro', size: 'p', x: 609, baseY: 735, canopyOffsetY: 37 },
      { species: 'coqueiro', size: 'p', x: 964, baseY: 384, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 1032, baseY: 534, canopyOffsetY: 28 },
      { species: 'coqueiro', size: 'p', x: 1074, baseY: 594, canopyOffsetY: 28, flip: true },
      // Coqueirinhos (restinga leste)
      { species: 'coqueirinho', size: 'g', x: 938, baseY: 76 },
      { species: 'coqueirinho', size: 'p', x: 952, baseY: 122, flip: true },
      { species: 'coqueirinho', size: 'g', x: 935, baseY: 186 },
      { species: 'coqueirinho', size: 'p', x: 952, baseY: 236, flip: true },
      { species: 'coqueirinho', size: 'p', x: 938, baseY: 286 },
      { species: 'coqueirinho', size: 'g', x: 935, baseY: 416, flip: true },
      { species: 'coqueirinho', size: 'p', x: 952, baseY: 465 },
      { species: 'coqueirinho', size: 'g', x: 968, baseY: 535, flip: true },
      { species: 'coqueirinho', size: 'p', x: 982, baseY: 625 },
      { species: 'coqueirinho', size: 'g', x: 995, baseY: 692, flip: true },
      // Mangues (Rio Mariricu)
      { species: 'mangue', size: 'g', x: 132, baseY: 134 },
      { species: 'mangue', size: 'g', x: 154, baseY: 198, flip: true },
      { species: 'mangue', size: 'g', x: 184, baseY: 240 },
      { species: 'mangue', size: 'g', x: 176, baseY: 308, flip: true },
      { species: 'mangue', size: 'g', x: 210, baseY: 368 },
      { species: 'mangue', size: 'g', x: 178, baseY: 434, flip: true },
      { species: 'mangue', size: 'g', x: 354, baseY: 128 },
      { species: 'mangue', size: 'g', x: 392, baseY: 186, flip: true },
      { species: 'mangue', size: 'g', x: 436, baseY: 256 },
      { species: 'mangue', size: 'g', x: 440, baseY: 444, flip: true },
      { species: 'mangue', size: 'g', x: 402, baseY: 526 },
      { species: 'mangue', size: 'g', x: 358, baseY: 596, flip: true },
      { species: 'mangue', size: 'g', x: 118, baseY: 636 },
      // Copas redondas
      { species: 'copa_redonda', size: 'g', x: 35, baseY: 646 },
      { species: 'copa_redonda', size: 'g', x: 542, baseY: 712, flip: true },
    ],
    clouds: { alpha: 0.22, speed: 12 },
    particles: 'both',
  },
  barra_nova: {
    water: [
      { kind: 'sea', mask: 'mask_barra_nova_sea', flow: { x: -8, y: 4 }, alpha: 0.48 },
      { kind: 'river', mask: 'mask_barra_nova_river', flow: { x: 3, y: 13 }, alpha: 0.42 },
    ],
    foam: [
      { x: 1228, y: 140, angle: 96 },
      { x: 1261, y: 320, angle: 82 },
      { x: 1085, y: 525, angle: 142 },
      { x: 790, y: 716, angle: 174 },
    ],
    foliage: [
      // Coqueiros (dunas, ilhazinha, vila)
      { species: 'coqueiro', size: 'p', x: 768, baseY: 100, canopyOffsetY: 26 },
      { species: 'coqueiro', size: 'p', x: 788, baseY: 98, canopyOffsetY: 22, flip: true },
      { species: 'coqueiro', size: 'p', x: 903, baseY: 132, canopyOffsetY: 24 },
      { species: 'coqueiro', size: 'p', x: 998, baseY: 152, canopyOffsetY: 24, flip: true },
      { species: 'coqueiro', size: 'p', x: 1024, baseY: 172, canopyOffsetY: 24 },
      { species: 'coqueiro', size: 'p', x: 1074, baseY: 352, canopyOffsetY: 26, flip: true },
      { species: 'coqueiro', size: 'p', x: 538, baseY: 508, canopyOffsetY: 30 },
      { species: 'coqueiro', size: 'p', x: 590, baseY: 564, canopyOffsetY: 30, flip: true },
      { species: 'coqueiro', size: 'p', x: 696, baseY: 558, canopyOffsetY: 28 },
      { species: 'coqueiro', size: 'p', x: 318, baseY: 236, canopyOffsetY: 22, flip: true },
      { species: 'coqueiro', size: 'p', x: 222, baseY: 576, canopyOffsetY: 26 },
      { species: 'coqueiro', size: 'p', x: 384, baseY: 738, canopyOffsetY: 20, flip: true },
      { species: 'coqueiro', size: 'p', x: 1012, baseY: 236, canopyOffsetY: 24 },
      // Coqueirinhos (ilhazinha e restinga leste)
      { species: 'coqueirinho', size: 'p', x: 558, baseY: 542 },
      { species: 'coqueirinho', size: 'g', x: 622, baseY: 536, flip: true },
      { species: 'coqueirinho', size: 'g', x: 672, baseY: 596 },
      { species: 'coqueirinho', size: 'p', x: 725, baseY: 592, flip: true },
      { species: 'coqueirinho', size: 'p', x: 1035, baseY: 292 },
      { species: 'coqueirinho', size: 'g', x: 1048, baseY: 305, flip: true },
      { species: 'coqueirinho', size: 'g', x: 1055, baseY: 416 },
      { species: 'coqueirinho', size: 'p', x: 1075, baseY: 385, flip: true },
      { species: 'coqueirinho', size: 'p', x: 976, baseY: 356 },
      { species: 'coqueirinho', size: 'g', x: 845, baseY: 326, flip: true },
      // Mangues (margens do estuário e palafitas)
      { species: 'mangue', size: 'g', x: 172, baseY: 74 },
      { species: 'mangue', size: 'g', x: 252, baseY: 96, flip: true },
      { species: 'mangue', size: 'g', x: 348, baseY: 126 },
      { species: 'mangue', size: 'g', x: 448, baseY: 164, flip: true },
      { species: 'mangue', size: 'g', x: 344, baseY: 340 },
      { species: 'mangue', size: 'g', x: 554, baseY: 364, flip: true },
      { species: 'mangue', size: 'g', x: 252, baseY: 392 },
      { species: 'mangue', size: 'g', x: 165, baseY: 216, flip: true },
      { species: 'mangue', size: 'g', x: 190, baseY: 296 },
      // Copas redondas (bosque central e sudoeste)
      { species: 'copa_redonda', size: 'g', x: 555, baseY: 66 },
      { species: 'copa_redonda', size: 'g', x: 645, baseY: 86, flip: true },
      { species: 'copa_redonda', size: 'g', x: 685, baseY: 226 },
      { species: 'copa_redonda', size: 'p', x: 724, baseY: 262, flip: true },
      { species: 'copa_redonda', size: 'g', x: 710, baseY: 316 },
      { species: 'copa_redonda', size: 'g', x: 68, baseY: 696 },
      { species: 'copa_redonda', size: 'g', x: 135, baseY: 706, flip: true },
      { species: 'copa_redonda', size: 'g', x: 345, baseY: 712 },
    ],
    clouds: { alpha: 0.22, speed: 12 },
    particles: 'both',
  },
};
