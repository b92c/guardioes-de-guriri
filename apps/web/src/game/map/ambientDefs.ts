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
  coqueiro: { p: 28, g: 40 },
  coqueirinho: { p: 0, g: 0 },
  mangue: { p: 12, g: 16 },
  copa_redonda: { p: 22, g: 30 },
  casuarina: { p: 24, g: 34 },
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
    foliage: [],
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
    foliage: [],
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
    foliage: [],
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
    foliage: [],
    clouds: { alpha: 0.22, speed: 12 },
    particles: 'both',
  },
};
