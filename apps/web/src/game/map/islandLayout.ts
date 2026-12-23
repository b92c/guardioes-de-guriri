import {
  MAP_HEIGHT_TILES,
  MAP_WIDTH_TILES,
  TAMAR_SPAWN_POS,
  TILE_SIZE,
  type TrashType,
} from '@guriri/shared';

// Exact tileset IDs for apps/web/public/assets/tileset_guriri.png (16 cols x 8 rows = 256x128)
export const TILES = {
  // Row 0: Water, surf & rivers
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

  // Row 1: Sand, dunes & shoreline transitions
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

  // Row 2: Restinga, grass & dirt paths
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

  // Row 3: Riverbanks, mangrove mud & coastal flowers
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

  // Row 4: Urban orla, roads, decks & walkways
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
} as const;

export const SURF_SEQUENCE = [TILES.SURF_0, TILES.SURF_1, TILES.SURF_2] as const;

export const RESTINGA_TILES = new Set<number>([
  TILES.RESTINGA_0,
  TILES.RESTINGA_1,
  TILES.RESTINGA_2,
  TILES.TRANS_RESTINGA_W,
  TILES.TRANS_RESTINGA_E,
]);

export const BLOCKED_TILES = new Set<number>([
  TILES.OCEAN_DEEP_0,
  TILES.OCEAN_DEEP_1,
  TILES.SURF_0,
  TILES.SURF_1,
  TILES.SURF_2,
  TILES.OCEAN_MID_0,
  TILES.OCEAN_MID_1,
  TILES.SHALLOWS_0,
  TILES.SHALLOWS_1,
  TILES.RIVER_MARIRICU_0,
  TILES.RIVER_MARIRICU_1,
  TILES.RIVER_CRICARE_0,
  TILES.RIVER_CRICARE_1,
  TILES.BARRA_BLEND_0,
  TILES.BARRA_BLEND_1,
  TILES.MANGROVE_MUD_0,
  TILES.MANGROVE_MUD_1,
  TILES.RESTINGA_0,
  TILES.RESTINGA_1,
  TILES.RESTINGA_2,
  TILES.TRANS_RESTINGA_W,
  TILES.TRANS_RESTINGA_E,
]);

export interface ColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
  isRestingaFence?: boolean;
}

export interface LandmarkPlacement {
  key: string;
  frame?: number;
  x: number;
  y: number;
  depth?: number;
}

export interface SpritePlacement {
  texture: 'vegetation_32x48' | 'vegetation_32x32' | 'fences_16x16' | 'entities_16x16' | 'props_32x32';
  frame: number;
  x: number;
  y: number;
  depth?: number;
}

export interface MuralSpot {
  id: string;
  tx: number;
  ty: number;
  label: string;
}

export interface BinSpot {
  id: string;
  tx: number;
  ty: number;
}

export interface SaveSpot {
  type: 'TAMAR' | 'Ninho';
  tx: number;
  ty: number;
  label: string;
  showNestProp?: boolean;
}

export interface TrashSpot {
  tx: number;
  ty: number;
  type: TrashType;
  frame: number;
}

export interface NpcSpot {
  id: string;
  tx: number;
  ty: number;
  animKey: string;
  initialFrame: number;
  speaker: string;
  text: string;
  prompt: string;
}

export interface AmberLightSpot {
  x: number;
  y: number;
  radius: number;
  maxAlpha: number;
  pulse?: boolean;
  phase?: number;
}

export interface IslandLayout {
  groundGrid: number[][];
  surfGrid: number[][];
  surfCoords: Array<{ x: number; y: number }>;
  colliders: ColliderBox[];
  landmarks: LandmarkPlacement[];
  decorations: SpritePlacement[];
  murals: MuralSpot[];
  bins: BinSpot[];
  savePoints: SaveSpot[];
  trashSpots: TrashSpot[];
  djSpot: { tx: number; ty: number; boomboxTx: number; boomboxTy: number };
  npcs: NpcSpot[];
  amberLights: AmberLightSpot[];
}

function hash2d(x: number, y: number): number {
  const n = (x * 73856093) ^ (y * 19349663);
  return Math.abs(n) % 100;
}

function pickGrass(x: number, y: number): number {
  const h = hash2d(x, y);
  if (h < 5) return TILES.GRASS_FLOWER_0;
  if (h < 9) return TILES.GRASS_FLOWER_1;
  if (h < 40) return TILES.GRASS_1;
  if (h < 70) return TILES.GRASS_2;
  return TILES.GRASS_0;
}

function pickSand(x: number, y: number): number {
  const h = hash2d(x, y);
  if (h < 4) return TILES.SAND_SHELLS;
  if (h < 36) return TILES.SAND_GOLDEN_1;
  if (h < 68) return TILES.SAND_GOLDEN_2;
  return TILES.SAND_GOLDEN_0;
}

function pickDune(x: number, y: number): number {
  return hash2d(x, y) < 45 ? TILES.SAND_DUNE_1 : TILES.SAND_DUNE_0;
}

function pickRestinga(x: number, y: number): number {
  const h = hash2d(x, y);
  if (h < 34) return TILES.RESTINGA_1;
  if (h < 68) return TILES.RESTINGA_2;
  return TILES.RESTINGA_0;
}

function pickChevron(x: number, y: number): number {
  return (x + y) % 2 === 0 ? TILES.CHEVRON_0 : TILES.CHEVRON_1;
}

function tileBox(tx: number, ty: number, wTiles: number, hTiles: number, isRestingaFence = false): ColliderBox {
  return {
    x: tx * TILE_SIZE,
    y: ty * TILE_SIZE,
    width: wTiles * TILE_SIZE,
    height: hTiles * TILE_SIZE,
    isRestingaFence,
  };
}

export function buildIslandLayout(): IslandLayout {
  const groundGrid: number[][] = Array.from({ length: MAP_HEIGHT_TILES }, (_, y) =>
    Array.from({ length: MAP_WIDTH_TILES }, (_, x) => pickGrass(x, y)),
  );
  const surfGrid: number[][] = Array.from({ length: MAP_HEIGHT_TILES }, () =>
    Array(MAP_WIDTH_TILES).fill(-1),
  );
  const surfCoords: Array<{ x: number; y: number }> = [];
  const colliders: ColliderBox[] = [];
  const landmarks: LandmarkPlacement[] = [];
  const decorations: SpritePlacement[] = [];
  const amberLights: AmberLightSpot[] = [];

  const setGround = (x: number, y: number, tileId: number) => {
    if (x >= 0 && x < MAP_WIDTH_TILES && y >= 0 && y < MAP_HEIGHT_TILES) {
      groundGrid[y][x] = tileId;
    }
  };

  const addSurf = (x: number, y: number) => {
    if (x >= 0 && x < MAP_WIDTH_TILES && y >= 0 && y < MAP_HEIGHT_TILES) {
      if (surfGrid[y][x] === -1) {
        surfGrid[y][x] = TILES.SURF_0;
        surfCoords.push({ x, y });
      }
    }
  };

  const fillRect = (x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number) => number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        setGround(x, y, fn(x, y));
      }
    }
  };

  // =========================================================================
  // 1. BASE OCEAN, SHALLOWS, WET SAND, BEACH, RESTINGA & ORLA BANDS
  // =========================================================================
  for (let y = 0; y < MAP_HEIGHT_TILES; y++) {
    for (let x = 0; x < MAP_WIDTH_TILES; x++) {
      if (x >= 70) {
        groundGrid[y][x] = (x + y) % 2 === 0 ? TILES.OCEAN_DEEP_0 : TILES.OCEAN_DEEP_1;
      } else if (x >= 68) {
        groundGrid[y][x] = (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1;
      } else if (x >= 66) {
        groundGrid[y][x] = (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1;
        addSurf(x, y);
      } else if (x === 65) {
        groundGrid[y][x] = (x + y) % 2 === 0 ? TILES.SAND_WET_0 : TILES.SAND_WET_1;
      } else if (x >= 59) {
        groundGrid[y][x] = pickSand(x, y);
      }
    }
  }

  // Northern ocean mouth above Farol (y = 0..2)
  for (let y = 0; y <= 2; y++) {
    for (let x = 44; x < MAP_WIDTH_TILES; x++) {
      if (x >= 70) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.OCEAN_DEEP_0 : TILES.OCEAN_DEEP_1);
      } else if (x >= 52) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1);
        if (y === 2 && x <= 67) addSurf(x, y);
      } else {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.BARRA_BLEND_0 : TILES.BARRA_BLEND_1);
      }
    }
  }

  // Northern Farol sand dunes (x = 36..58, y = 3..13) with soft perimeter transitions
  fillRect(36, 3, 58, 13, (x, y) => {
    if (y <= 10 && x >= 37 && x <= 53) return pickDune(x, y);
    return pickSand(x, y);
  });
  for (let x = 37; x <= 53; x++) {
    setGround(x, 11, TILES.TRANS_SAND_TO_DUNE_N);
  }
  for (let y = 10; y <= 13; y++) {
    setGround(35, y, TILES.TRANS_GRASS_TO_SAND_E);
  }
  for (let x = 36; x <= 44; x++) {
    setGround(x, 13, TILES.TRANS_GRASS_TO_SAND_N);
  }

  // Rio Cricaré (North bend: y = 0..12 across x = 10..44, curving south of x=10..23 down to y=12)
  for (let y = 0; y <= 12; y++) {
    for (let x = 10; x <= 43; x++) {
      const inNorthBend =
        (y <= 2 && x >= 10 && x <= 43) ||
        (y <= 7 && x >= 12 && x <= 35) ||
        (y <= 12 && x >= 14 && x <= 23);
      if (inNorthBend) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.RIVER_CRICARE_0 : TILES.RIVER_CRICARE_1);
      }
    }
  }
  // Smooth diagonal bend edge between Cricaré and Farol dunes
  for (let y = 3; y <= 12; y++) {
    for (let x = 24; x <= 35; x++) {
      if (x + y <= 40) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.RIVER_CRICARE_0 : TILES.RIVER_CRICARE_1);
      } else if (x >= 31 && y >= 10) {
        setGround(x, y, pickDune(x, y));
      }
    }
  }

  // Main Rio Mariricu (x = 15..22, y = 13..91)
  for (let y = 13; y <= 91; y++) {
    for (let x = 15; x <= 22; x++) {
      const isNorthTransition = y <= 20;
      if (isNorthTransition) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.RIVER_CRICARE_0 : TILES.RIVER_CRICARE_1);
      } else {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.RIVER_MARIRICU_0 : TILES.RIVER_MARIRICU_1);
      }
    }
  }

  // Coastal Avenue, Bike Lane, Boardwalk & Restinga Belt
  // North Orla (y = 14..46)
  for (let y = 14; y <= 46; y++) {
    setGround(45, y, TILES.ASPHALT_V);
    setGround(46, y, TILES.ASPHALT_V);
    setGround(47, y, TILES.BIKE_LANE_V);
    for (let x = 48; x <= 50; x++) setGround(x, y, pickChevron(x, y));
    setGround(51, y, TILES.TRANS_RESTINGA_W);
    for (let x = 52; x <= 57; x++) setGround(x, y, pickRestinga(x, y));
    setGround(58, y, TILES.TRANS_RESTINGA_E);
  }

  // Widened Central Esplanade (y = 47..64)
  for (let y = 47; y <= 64; y++) {
    setGround(45, y, TILES.ASPHALT_V);
    setGround(46, y, TILES.ASPHALT_V);
    setGround(47, y, TILES.BIKE_LANE_V);
    for (let x = 48; x <= 53; x++) {
      setGround(x, y, x >= 50 && y >= 57 && y <= 62 ? TILES.PLAZA_CONCRETE : pickChevron(x, y));
    }
    setGround(54, y, TILES.TRANS_RESTINGA_W);
    for (let x = 55; x <= 57; x++) setGround(x, y, pickRestinga(x, y));
    setGround(58, y, TILES.TRANS_RESTINGA_E);
  }

  // Smooth curve of Av. Beira-Mar at y = 65..66 (x=45..46 -> x=47..48) using ASPHALT_CURVE_NE
  setGround(45, 65, TILES.ASPHALT_CURVE_NE);
  setGround(46, 65, TILES.ASPHALT_PLAIN);
  setGround(47, 65, TILES.ASPHALT_PLAIN);
  setGround(48, 65, TILES.ASPHALT_PLAIN);
  setGround(45, 66, pickGrass(45, 66));
  setGround(46, 66, TILES.ASPHALT_CURVE_NE);
  setGround(47, 66, TILES.ASPHALT_PLAIN);
  setGround(48, 66, TILES.ASPHALT_V);
  for (let y = 65; y <= 66; y++) {
    setGround(49, y, TILES.BIKE_LANE_V);
    for (let x = 50; x <= 51; x++) setGround(x, y, pickChevron(x, y));
    setGround(52, y, TILES.TRANS_RESTINGA_W);
    for (let x = 53; x <= 57; x++) setGround(x, y, pickRestinga(x, y));
    setGround(58, y, TILES.TRANS_RESTINGA_E);
  }

  // South Orla (y = 67..90)
  for (let y = 67; y <= 90; y++) {
    setGround(47, y, TILES.ASPHALT_V);
    setGround(48, y, TILES.ASPHALT_V);
    setGround(49, y, TILES.BIKE_LANE_V);
    setGround(50, y, pickChevron(50, y));
    setGround(51, y, pickChevron(51, y));
    setGround(52, y, TILES.TRANS_RESTINGA_W);
    for (let x = 53; x <= 57; x++) setGround(x, y, pickRestinga(x, y));
    setGround(58, y, TILES.TRANS_RESTINGA_E);
  }

  // 4 Wooden Passarelas (Walkways) placed at depth=1 over walkable golden sand so 2px rail margins blend cleanly
  for (const [py, startX] of [
    [26, 51],
    [54, 54],
    [63, 54],
    [85, 52],
  ] as const) {
    for (let x = startX; x <= 58; x++) {
      setGround(x, py, pickSand(x, py));
      surfGrid[py][x] = TILES.WALKWAY_H;
    }
  }

  // =========================================================================
  // 2. CONTINENTE (MAINLAND x = 0..14) & ES-010 THROUGH PORTICO TO PONTE
  // =========================================================================
  // Dirt path on mainland
  for (let y = 6; y <= 104; y++) {
    setGround(4, y, TILES.DIRT_V);
  }
  for (let x = 4; x <= 8; x++) setGround(x, 40, TILES.DIRT_H);

  // ES-010 Asphalt on mainland: enters from West (y=41..42), turns South through Portico (x=8..9, y=43..57),
  // curves East below Portico (y=56..57, x=8..13), joins Ponte ES-010 at x=13..22, y=54..55
  for (let x = 0; x <= 7; x++) {
    setGround(x, 41, TILES.ASPHALT_H);
    setGround(x, 42, TILES.ASPHALT_H);
  }
  for (let y = 41; y <= 57; y++) {
    setGround(8, y, y <= 42 || y >= 56 ? TILES.ASPHALT_PLAIN : TILES.ASPHALT_V);
    setGround(9, y, y <= 42 || y >= 56 ? TILES.ASPHALT_PLAIN : TILES.ASPHALT_V);
  }
  for (let x = 10; x <= 14; x++) {
    if (x <= 13) {
      setGround(x, 56, TILES.ASPHALT_PLAIN);
      setGround(x, 57, TILES.ASPHALT_PLAIN);
    }
    if (x >= 12) {
      setGround(x, 54, TILES.ASPHALT_H);
      setGround(x, 55, TILES.ASPHALT_H);
    }
  }
  // Ponte ES-010 across Rio Mariricu (x=15..22, y=54..55 walkable asphalt deck)
  for (let x = 15; x <= 22; x++) {
    setGround(x, 54, TILES.ASPHALT_H);
    setGround(x, 55, TILES.ASPHALT_H);
  }
  // ES-010 Island Central Axis (x=23..46, y=54..55)
  for (let x = 23; x <= 46; x++) {
    setGround(x, 54, x >= 45 ? TILES.ASPHALT_CROSS : TILES.ASPHALT_H);
    setGround(x, 55, x >= 45 ? TILES.ASPHALT_CROSS : TILES.ASPHALT_H);
  }

  // =========================================================================
  // 3. ISLAND INTERIOR LANDMARKS & PATHS (NORTH -> SOUTH)
  // =========================================================================

  // 3.1 Farol São Mateus (x=40..43, y=3..9)
  landmarks.push({
    key: 'landmark_farol',
    x: 42 * TILE_SIZE,
    y: 10 * TILE_SIZE,
  });
  colliders.push(tileBox(40, 8, 4, 2));
  amberLights.push({
    x: 42 * TILE_SIZE,
    y: 4 * TILE_SIZE,
    radius: 78,
    maxAlpha: 0.42,
    pulse: true,
    phase: 0,
  });

  // 3.2 Meleiras (x=24..34, y=14..21) + Dirt trails + 2 docks into x=21..22
  fillRect(24, 14, 34, 21, (x, y) => (x === 29 || y === 18 ? TILES.DIRT_CROSS : pickGrass(x, y)));
  // Make docks at (21..22, 16..17) and (21..22, 20..21) walkable
  fillRect(21, 16, 22, 17, () => TILES.WOOD_DECK_0);
  fillRect(21, 20, 22, 21, () => TILES.WOOD_DECK_0);
  // Dirt path from Meleiras NE to Farol dunes
  for (let y = 11; y <= 14; y++) setGround(35, y, TILES.DIRT_V);
  for (let x = 31; x <= 36; x++) setGround(x, 14, TILES.DIRT_H);

  // 3 Meleiras houses (48x48 = 3x3 tiles)
  landmarks.push(
    { key: 'landmark_meleiras_house', frame: 0, x: 26.5 * TILE_SIZE, y: 18 * TILE_SIZE },
    { key: 'landmark_meleiras_house', frame: 1, x: 31.5 * TILE_SIZE, y: 18 * TILE_SIZE },
    { key: 'landmark_meleiras_house', frame: 0, x: 27.5 * TILE_SIZE, y: 22 * TILE_SIZE },
  );
  colliders.push(tileBox(25, 16, 3, 2), tileBox(30, 16, 3, 2), tileBox(26, 20, 3, 2));

  // 2 Meleiras docks (32x32 = 2x2 tiles, depth=1 so player walks onto them)
  landmarks.push(
    { key: 'landmark_meleiras_dock', x: 22 * TILE_SIZE, y: 18 * TILE_SIZE, depth: 1 },
    { key: 'landmark_meleiras_dock', x: 22 * TILE_SIZE, y: 22 * TILE_SIZE, depth: 1 },
  );

  // Moored boats by Meleiras docks
  decorations.push(
    { texture: 'props_32x32', frame: 4, x: 19.5 * TILE_SIZE, y: 18 * TILE_SIZE },
    { texture: 'props_32x32', frame: 5, x: 19.5 * TILE_SIZE, y: 22 * TILE_SIZE },
  );

  // 3.3 North-South interior dirt path (1-tile wide at x=29, y=18..53)
  for (let y = 18; y <= 53; y++) {
    setGround(29, y, y === 31 ? TILES.DIRT_CROSS : TILES.DIRT_V);
  }

  // 3.4 Base do Projeto TAMAR (x=33..42, y=22..27) + Plaza (y=28..31)
  fillRect(32, 22, 44, 30, (x, y) => ((x + y) % 2 === 0 ? TILES.WOOD_DECK_0 : TILES.WOOD_DECK_1));
  // Connect TAMAR plaza east to Av. Beira-Mar (x=45) and north to y=26 passarela
  fillRect(43, 26, 44, 30, () => TILES.PLAZA_CONCRETE);
  // Single-tile dirt path between TAMAR & Acqua Park (y=31), with open grass at y=32
  for (let x = 30; x <= 44; x++) {
    setGround(x, 31, TILES.DIRT_H);
  }

  landmarks.push({
    key: 'landmark_tamar',
    x: 38 * TILE_SIZE,
    y: 28 * TILE_SIZE,
  });
  colliders.push(tileBox(33, 23, 10, 5));
  amberLights.push(
    { x: 38 * TILE_SIZE + 8, y: 29 * TILE_SIZE, radius: 52, maxAlpha: 0.32 },
    { x: 41 * TILE_SIZE + 8, y: 29 * TILE_SIZE, radius: 44, maxAlpha: 0.28 },
  );

  // 3.5 Guriri Beach Acqua Park (x=31..41, y=33..39)
  fillRect(31, 33, 43, 40, () => TILES.PLAZA_CONCRETE);
  landmarks.push({
    key: 'landmark_acqua_park',
    x: 36.5 * TILE_SIZE,
    y: 40 * TILE_SIZE,
  });
  colliders.push(tileBox(31, 34, 11, 6));

  // 3.6 Central Town (x=23..44, y=48..61)
  fillRect(24, 48, 44, 53, () => TILES.COBBLE_TOWN);
  fillRect(24, 56, 44, 61, () => TILES.COBBLE_TOWN);
  landmarks.push(
    { key: 'landmark_meleiras_house', frame: 0, x: 27.5 * TILE_SIZE, y: 52 * TILE_SIZE },
    { key: 'landmark_meleiras_house', frame: 1, x: 33.5 * TILE_SIZE, y: 52 * TILE_SIZE },
    { key: 'landmark_meleiras_house', frame: 0, x: 39.5 * TILE_SIZE, y: 52 * TILE_SIZE },
    { key: 'landmark_meleiras_house', frame: 1, x: 38.5 * TILE_SIZE, y: 60 * TILE_SIZE },
  );
  colliders.push(
    tileBox(26, 50, 3, 2),
    tileBox(32, 50, 3, 2),
    tileBox(38, 50, 3, 2),
    tileBox(37, 58, 3, 2),
  );

  // 3.7 Antigo Pórtico Azul (x=6..11, y=52..55) — split base pillars + overhead arch
  const porticoBaseY = 56 * TILE_SIZE;
  landmarks.push(
    { key: 'landmark_portico_pillars', x: 9 * TILE_SIZE, y: porticoBaseY },
    {
      key: 'landmark_portico_arch',
      x: 9 * TILE_SIZE,
      y: porticoBaseY,
      depth: 100 + porticoBaseY + 24,
    },
  );
  // Left & right pillar colliders, leaving center 32px road (x=8..9) completely walkable
  colliders.push(tileBox(6, 54, 2, 2), tileBox(10, 54, 2, 2));

  // 3.8 Ponte ES-010 (x=15..22, y=53..56) — walkable deck y=54..55, parapet colliders top/bottom
  landmarks.push({
    key: 'landmark_ponte',
    x: 19 * TILE_SIZE,
    y: 56.5 * TILE_SIZE,
    depth: 1,
  });
  colliders.push(
    { x: 15 * TILE_SIZE, y: 53 * TILE_SIZE, width: 8 * TILE_SIZE, height: 12 },
    { x: 15 * TILE_SIZE, y: 56 * TILE_SIZE + 4, width: 8 * TILE_SIZE, height: 12 },
  );

  // 3.9 Totem EU ❤️ GURIRI (x=49..53, y=49..50)
  landmarks.push({
    key: 'landmark_totem',
    x: 51.5 * TILE_SIZE,
    y: 51 * TILE_SIZE,
  });
  colliders.push({
    x: 49 * TILE_SIZE + 4,
    y: 49.5 * TILE_SIZE,
    width: 5 * TILE_SIZE - 8,
    height: 20,
  });
  amberLights.push({ x: 51.5 * TILE_SIZE, y: 50.5 * TILE_SIZE, radius: 48, maxAlpha: 0.3 });

  // 3.10 Igrejinha de Guriri (x=49..52, y=58..61) + Wooden Cross & Bench
  landmarks.push({
    key: 'landmark_igrejinha',
    x: 51 * TILE_SIZE,
    y: 62 * TILE_SIZE,
  });
  colliders.push({
    x: 49 * TILE_SIZE + 4,
    y: 59 * TILE_SIZE + 4,
    width: 4 * TILE_SIZE - 8,
    height: 2 * TILE_SIZE + 10,
  });
  decorations.push({
    texture: 'props_32x32',
    frame: 3,
    x: 52.5 * TILE_SIZE,
    y: 62.75 * TILE_SIZE,
  });
  colliders.push({
    x: 52 * TILE_SIZE,
    y: 62 * TILE_SIZE,
    width: 14,
    height: 12,
  });
  amberLights.push({ x: 51 * TILE_SIZE, y: 61.5 * TILE_SIZE, radius: 52, maxAlpha: 0.32 });

  // 3.11 South Island Interior Dirt Road (1-tile wide x=43 & x=33 connecting Central Town -> Pescadores -> Casa Invertida -> Bosque -> Barra Nova)
  for (let y = 61; y <= 92; y++) {
    setGround(43, y, y === 65 || y === 73 || y === 80 ? TILES.DIRT_CROSS : TILES.DIRT_V);
  }
  for (let y = 65; y <= 82; y++) {
    setGround(33, y, y === 65 || y === 73 || y === 80 ? TILES.DIRT_CROSS : TILES.DIRT_V);
  }
  for (let x = 34; x <= 42; x++) {
    setGround(x, 65, TILES.DIRT_H);
    setGround(x, 73, TILES.DIRT_H);
    setGround(x, 80, TILES.DIRT_H);
  }

  // 3.12 Ponto dos Pescadores (x=36..42, y=66..71) + drying nets + colorful boats on beach (x=60..63, y=67..73)
  fillRect(36, 66, 42, 71, (x, y) => pickSand(x, y));
  landmarks.push(
    { key: 'landmark_pescadores_rancho', x: 37.5 * TILE_SIZE, y: 69 * TILE_SIZE },
    { key: 'landmark_pescadores_rancho', x: 38.5 * TILE_SIZE, y: 72 * TILE_SIZE },
  );
  colliders.push(tileBox(36, 67, 3, 2), tileBox(37, 70, 3, 2));
  decorations.push(
    { texture: 'props_32x32', frame: 7, x: 40.5 * TILE_SIZE, y: 68.5 * TILE_SIZE },
    { texture: 'props_32x32', frame: 7, x: 41 * TILE_SIZE, y: 71.5 * TILE_SIZE },
    // Beach colorful fishing boats
    { texture: 'props_32x32', frame: 4, x: 61.5 * TILE_SIZE, y: 68 * TILE_SIZE },
    { texture: 'props_32x32', frame: 5, x: 62 * TILE_SIZE, y: 71 * TILE_SIZE },
    { texture: 'props_32x32', frame: 6, x: 61.5 * TILE_SIZE, y: 73.5 * TILE_SIZE },
  );
  colliders.push(
    { x: 60.5 * TILE_SIZE, y: 67 * TILE_SIZE, width: 28, height: 14 },
    { x: 61 * TILE_SIZE, y: 70 * TILE_SIZE, width: 28, height: 14 },
    { x: 60.5 * TILE_SIZE, y: 72.5 * TILE_SIZE, width: 28, height: 14 },
  );
  amberLights.push({ x: 39 * TILE_SIZE, y: 69 * TILE_SIZE, radius: 46, maxAlpha: 0.28 });

  // 3.13 Casa de Cabeça pra Baixo (x=35..38, y=74..77)
  fillRect(34, 74, 41, 78, () => pickGrass(35, 75));
  landmarks.push({
    key: 'landmark_casa_invertida',
    x: 37 * TILE_SIZE,
    y: 78 * TILE_SIZE,
  });
  colliders.push(tileBox(35, 75, 4, 3));

  // 3.14 Bosque da Praia (x=38..45, y=81..89) strictly west of Av. Beira-Mar (x=47..48)
  fillRect(38, 81, 45, 89, (x, y) => (y === 85 && x >= 41 ? TILES.DIRT_H : pickGrass(x, y)));
  // Connect Bosque east opening at y=85 across Av. Beira-Mar to the y=85 passarela
  setGround(46, 85, TILES.DIRT_H);
  landmarks.push({
    key: 'landmark_bosque_kiosk',
    x: 41.5 * TILE_SIZE,
    y: 86 * TILE_SIZE,
  });
  colliders.push(tileBox(40, 84, 3, 2));
  amberLights.push({ x: 41.5 * TILE_SIZE, y: 85.5 * TILE_SIZE, radius: 48, maxAlpha: 0.3 });

  // Picnic tables & Bosque fence (x=45, y=81..89 with opening at y=85; y=89, x=38..45)
  decorations.push(
    { texture: 'props_32x32', frame: 11, x: 43.5 * TILE_SIZE, y: 84 * TILE_SIZE },
    { texture: 'props_32x32', frame: 11, x: 43.5 * TILE_SIZE, y: 88 * TILE_SIZE },
    // Beach umbrellas paired east of Bosque
    { texture: 'props_32x32', frame: 8, x: 61 * TILE_SIZE, y: 83 * TILE_SIZE },
    { texture: 'props_32x32', frame: 9, x: 62 * TILE_SIZE, y: 85.5 * TILE_SIZE },
    { texture: 'props_32x32', frame: 8, x: 61 * TILE_SIZE, y: 88 * TILE_SIZE },
  );
  // Dense Casuarinas in Bosque da Praia (avoid blocking y=85 entrance and kiosk)
  for (const [cx, cy, f] of [
    [38.5, 82.5, 2],
    [40.5, 82.5, 3],
    [43, 82.5, 2],
    [38.5, 85.5, 3],
    [38.5, 88.5, 2],
    [40.5, 88.8, 3],
  ] as Array<[number, number, number]>) {
    decorations.push({
      texture: 'vegetation_32x48',
      frame: f,
      x: cx * TILE_SIZE,
      y: cy * TILE_SIZE,
    });
    colliders.push({
      x: cx * TILE_SIZE - 8,
      y: cy * TILE_SIZE - 10,
      width: 16,
      height: 10,
    });
  }
  // Bosque wooden fence
  for (let y = 81; y <= 89; y++) {
    if (y === 85) continue; // Walkable east entrance to Av. Beira-Mar & passarela
    const f = y === 81 ? 1 : y === 89 ? 2 : 0;
    decorations.push({
      texture: 'fences_16x16',
      frame: f,
      x: 45.5 * TILE_SIZE,
      y: (y + 1) * TILE_SIZE,
    });
    colliders.push(tileBox(45, y, 1, 1));
  }
  for (let x = 38; x <= 44; x++) {
    decorations.push({
      texture: 'fences_16x16',
      frame: 3,
      x: (x + 0.5) * TILE_SIZE,
      y: 90 * TILE_SIZE,
    });
    colliders.push(tileBox(x, 89, 1, 1));
  }

  // =========================================================================
  // 4. BARRA NOVA (y = 92..111) — RIVER MOUTH, SAND ISLET, STILT HOUSES & SANDBAR
  // =========================================================================
  for (let y = 92; y < MAP_HEIGHT_TILES; y++) {
    for (let x = 15; x < MAP_WIDTH_TILES; x++) {
      if (x >= 70) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.OCEAN_DEEP_0 : TILES.OCEAN_DEEP_1);
      } else if (x >= 68) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1);
      } else if (x >= 66) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1);
        addSurf(x, y);
      } else if (x === 65 && y <= 104) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.SAND_WET_0 : TILES.SAND_WET_1);
      } else if (x >= 59 && y <= 104) {
        setGround(x, y, pickSand(x, y));
      } else if (x >= 47 && y <= 103) {
        // Southern beach taper with soft grass-to-sand transition
        if (x === 51 && y <= 94) setGround(x, y, TILES.TRANS_GRASS_TO_SAND_E);
        else setGround(x, y, x >= 52 ? pickSand(x, y) : pickGrass(x, y));
      } else if (x >= 47 && y >= 104) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1);
        if (y === 104 && x >= 50 && x <= 67) addSurf(x, y);
      } else if (x >= 24 && y >= 107) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.BARRA_BLEND_0 : TILES.BARRA_BLEND_1);
      } else if (x >= 24) {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.SHALLOWS_0 : TILES.SHALLOWS_1);
      } else {
        setGround(x, y, (x + y) % 2 === 0 ? TILES.RIVER_MARIRICU_0 : TILES.RIVER_MARIRICU_1);
      }
    }
  }

  // Southern island tip leading down to Barra Nova docks & sandbar (x=40..46, y=90..95)
  fillRect(40, 90, 46, 95, (x, y) => {
    if (y >= 94) return pickSand(x, y);
    if (y === 93) return TILES.TRANS_GRASS_TO_SAND_S;
    return pickGrass(x, y);
  });
  // Tapered walkable shallow sandbar connecting southern tip (41..42, 95) to the Barra Nova islet (38..39, 98..99)
  for (const [sx, sy] of [
    [41, 95],
    [42, 95],
    [40, 96],
    [41, 96],
    [39, 97],
    [40, 97],
    [41, 97],
    [38, 98],
    [39, 98],
    [40, 98],
    [38, 99],
  ] as const) {
    setGround(sx, sy, TILES.SHALLOW_SANDBAR);
  }

  // Rounded organic sand oval ("Ilhazinha de Areia", x=31..39, y=98..105; sprite renders its own vegetation)
  for (let y = 98; y <= 105; y++) {
    for (let x = 31; x <= 39; x++) {
      const dx = (x - 35) / 4.3;
      const dy = (y - 101.5) / 3.7;
      if (dx * dx + dy * dy <= 1.0) {
        setGround(x, y, pickSand(x, y));
      }
    }
  }
  landmarks.push({
    key: 'landmark_barra_nova_islet',
    x: 35 * TILE_SIZE,
    y: 103 * TILE_SIZE,
  });
  colliders.push(tileBox(33, 101, 4, 2));

  // Barra Nova stilt houses (palafitas) & docks
  landmarks.push(
    { key: 'landmark_barra_nova_stilt', x: 22.5 * TILE_SIZE, y: 99 * TILE_SIZE },
    { key: 'landmark_barra_nova_stilt', x: 21.5 * TILE_SIZE, y: 103 * TILE_SIZE },
    { key: 'landmark_barra_nova_stilt', x: 44.5 * TILE_SIZE, y: 97 * TILE_SIZE },
  );
  colliders.push(tileBox(21, 97, 3, 2), tileBox(20, 101, 3, 2), tileBox(43, 95, 3, 2));
  // Make western stilt bank accessible from Continente grass
  fillRect(14, 96, 20, 102, (x, y) => (x <= 16 ? pickGrass(x, y) : TILES.SHALLOW_SANDBAR));

  // Docks & boats in Barra Nova
  decorations.push(
    { texture: 'props_32x32', frame: 12, x: 42 * TILE_SIZE, y: 96 * TILE_SIZE, depth: 1 },
    { texture: 'props_32x32', frame: 12, x: 24 * TILE_SIZE, y: 99 * TILE_SIZE, depth: 1 },
    { texture: 'props_32x32', frame: 4, x: 25 * TILE_SIZE, y: 102 * TILE_SIZE },
    { texture: 'props_32x32', frame: 5, x: 38 * TILE_SIZE, y: 106 * TILE_SIZE },
    { texture: 'props_32x32', frame: 6, x: 29 * TILE_SIZE, y: 104 * TILE_SIZE },
  );
  amberLights.push(
    { x: 42.5 * TILE_SIZE, y: 95.5 * TILE_SIZE, radius: 48, maxAlpha: 0.3 },
    { x: 23 * TILE_SIZE, y: 98.5 * TILE_SIZE, radius: 44, maxAlpha: 0.28 },
  );

  // =========================================================================
  // 5. CONTINUOUS RESTINGA FENCE, GURIRI PALMS, COCONUT PALMS, MANGROVES & FAUNA
  // =========================================================================
  // Wooden fence separating boardwalk/esplanade from restinga (open at 4 passarelas: y=26, 54, 63, 85)
  for (let y = 14; y <= 90; y++) {
    if (y === 26 || y === 54 || y === 63 || y === 85) continue;
    const fx = y <= 46 ? 51 : y <= 64 ? 54 : 52;
    const frame = y === 14 || y === 47 || y === 67 ? 1 : y === 46 || y === 64 || y === 90 ? 2 : 0;
    decorations.push({
      texture: 'fences_16x16',
      frame,
      x: (fx + 0.5) * TILE_SIZE,
      y: (y + 1) * TILE_SIZE,
    });
    colliders.push(tileBox(fx, y, 1, 1, true));
  }

  // Coqueiro de Guriri clumps (vegetation_32x32 frames 0..2) & low restinga shrubs (frame 5) inside restinga belt
  for (let y = 15; y <= 89; y += 3) {
    if (Math.abs(y - 26) <= 1 || Math.abs(y - 54) <= 1 || Math.abs(y - 63) <= 1 || Math.abs(y - 85) <= 1) continue;
    const startX = y <= 46 ? 53 : y <= 64 ? 56 : 54;
    const gx = startX + (y % 2 === 0 ? 0 : 2);
    decorations.push({
      texture: 'vegetation_32x32',
      frame: (y / 3) % 3,
      x: gx * TILE_SIZE,
      y: (y + 1) * TILE_SIZE,
    });
    if (y % 6 === 0 && startX + 3 <= 57) {
      decorations.push({
        texture: 'vegetation_32x32',
        frame: 5,
        x: (startX + 3.5) * TILE_SIZE,
        y: (y + 2) * TILE_SIZE,
      });
    }
  }

  // Tall Coconut Palms (vegetation_32x48 frames 0, 1) around dunes, TAMAR, Town, Orla & Barra Nova
  const palmSpots: Array<[number, number, number]> = [
    [36, 7, 0],
    [38, 12, 1],
    [47, 7, 0],
    [51, 9, 1],
    [35, 16, 0],
    [25, 25, 1],
    [26, 33, 0],
    [26, 42, 1],
    [43, 35, 0],
    [43, 44, 1],
    [25, 58, 0],
    [32, 62, 1],
    [42, 63, 0],
    [33, 71, 1],
    [31, 79, 0],
    [45, 76, 1],
    [45, 92, 0],
    [37, 102, 1],
  ];
  for (const [px, py, frame] of palmSpots) {
    decorations.push({
      texture: 'vegetation_32x48',
      frame,
      x: px * TILE_SIZE,
      y: py * TILE_SIZE,
    });
    colliders.push({
      x: px * TILE_SIZE - 6,
      y: py * TILE_SIZE - 8,
      width: 12,
      height: 8,
    });
  }

  // Mainland Broadleaf Trees (vegetation_32x48 frame 4)
  for (const [tx, ty] of [
    [2, 10],
    [7, 14],
    [2, 24],
    [9, 28],
    [2, 36],
    [11, 46],
    [2, 64],
    [9, 68],
    [3, 78],
    [10, 84],
    [3, 96],
    [10, 104],
  ]) {
    decorations.push({
      texture: 'vegetation_32x48',
      frame: 4,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
    });
    colliders.push({
      x: tx * TILE_SIZE - 8,
      y: ty * TILE_SIZE - 10,
      width: 16,
      height: 10,
    });
  }

  // Mangroves along Rio Mariricu & Barra Nova banks (vegetation_32x32 frames 3, 4)
  for (const [mx, my, f] of [
    [14.5, 22, 3],
    [14.5, 32, 4],
    [14.5, 44, 3],
    [14.5, 64, 4],
    [14.5, 76, 3],
    [14.5, 88, 4],
    [23.5, 30, 3],
    [23.5, 42, 4],
    [23.5, 66, 3],
    [23.5, 80, 4],
    [25, 92, 3],
    [47, 94, 4],
    [28, 96, 3],
  ] as Array<[number, number, number]>) {
    decorations.push({
      texture: 'vegetation_32x32',
      frame: f,
      x: mx * TILE_SIZE,
      y: my * TILE_SIZE,
    });
    colliders.push({
      x: mx * TILE_SIZE - 8,
      y: my * TILE_SIZE - 10,
      width: 16,
      height: 10,
    });
  }

  // Boardwalk Amber Path Lanterns (props_32x32 frame 13) + Amber Lights
  for (const [lx, ly] of [
    [48, 20],
    [48, 26],
    [48, 36],
    [48, 47],
    [48, 54],
    [53, 62],
    [50, 73],
    [50, 81],
  ]) {
    decorations.push({
      texture: 'props_32x32',
      frame: 13,
      x: lx * TILE_SIZE + 8,
      y: ly * TILE_SIZE + 12,
    });
    amberLights.push({
      x: lx * TILE_SIZE + 8,
      y: ly * TILE_SIZE,
      radius: 40,
      maxAlpha: 0.28,
    });
  }

  // Beach crabs, seashells, coastal flowers & turtles near nests
  for (const [fx, fy, frame] of [
    [63, 15, 8], // crab
    [64, 24, 9], // seashell
    [62, 21, 5], // hatchling near TAMAR nest
    [63, 22, 6], // adult turtle near TAMAR nest
    [63, 39, 8], // crab
    [64, 49, 9], // seashell
    [62, 56, 8], // crab
    [62, 68, 5], // hatchling near South nest
    [63, 70, 5], // hatchling near South nest
    [64, 80, 9], // seashell
    [35, 100, 15], // coastal flowers on Barra Nova islet
    [42, 31, 15], // coastal flowers near TAMAR
    [48, 61, 15], // flowers near Igrejinha
    [38, 29, 7], // golden sparkle at TAMAR save point
  ]) {
    decorations.push({
      texture: 'entities_16x16',
      frame,
      x: fx * TILE_SIZE + 8,
      y: fy * TILE_SIZE + 12,
      depth: frame === 5 || frame === 6 ? undefined : 2,
    });
  }

  // =========================================================================
  // 6. INTERACTABLES: MURALS, BINS, SAVE POINTS, TRASH (14), DJ & FRIENDLY NPCs
  // =========================================================================
  const murals: MuralSpot[] = [
    { id: 'mural_tamar', tx: 41, ty: 29, label: 'Ler Mural do Projeto TAMAR' },
    { id: 'mural_orla', tx: 48, ty: 52, label: 'Ler Mural da Orla e Guriri Beach' },
    { id: 'mural_igrejinha', tx: 48, ty: 62, label: 'Ler Mural da Igrejinha de Guriri' },
    { id: 'mural_restinga', tx: 50, ty: 84, label: 'Ler Mural da Restinga e Coqueiros' },
  ];

  const bins: BinSpot[] = [
    { id: 'bin_north', tx: 43, ty: 29 },
    { id: 'bin_central', tx: 48, ty: 56 },
    { id: 'bin_south', tx: 50, ty: 70 },
  ];

  // Turtle Nest 1 (TAMAR) is decorative/educational + night amber light; Nest 2 (South) is Save Point 'Ninho'
  decorations.push({
    texture: 'props_32x32',
    frame: 0,
    x: 61 * TILE_SIZE + 8,
    y: 22 * TILE_SIZE + 14,
  });
  amberLights.push(
    { x: 61 * TILE_SIZE + 8, y: 22 * TILE_SIZE + 4, radius: 44, maxAlpha: 0.3 },
    { x: 61 * TILE_SIZE + 8, y: 69 * TILE_SIZE + 4, radius: 44, maxAlpha: 0.3 },
  );

  const savePoints: SaveSpot[] = [
    { type: 'TAMAR', tx: 38, ty: 29, label: 'Salvar Progresso no TAMAR' },
    { type: 'Ninho', tx: 61, ty: 69, label: 'Salvar Progresso no Ninho', showNestProp: true },
  ];

  const trashSpots: TrashSpot[] = [
    { tx: 60, ty: 12, type: 'pet_bottle', frame: 0 },
    { tx: 62, ty: 18, type: 'plastic_bag', frame: 1 },
    { tx: 61, ty: 28, type: 'can', frame: 2 },
    { tx: 63, ty: 35, type: 'fishing_net', frame: 4 },
    { tx: 48, ty: 41, type: 'cigarette', frame: 3 },
    { tx: 60, ty: 44, type: 'pet_bottle', frame: 0 },
    { tx: 62, ty: 52, type: 'plastic_bag', frame: 1 },
    { tx: 48, ty: 59, type: 'cigarette', frame: 3 },
    { tx: 61, ty: 61, type: 'can', frame: 2 },
    { tx: 63, ty: 66, type: 'fishing_net', frame: 4 },
    { tx: 60, ty: 77, type: 'pet_bottle', frame: 0 },
    { tx: 50, ty: 79, type: 'can', frame: 2 },
    { tx: 63, ty: 86, type: 'plastic_bag', frame: 1 },
    { tx: 34, ty: 104, type: 'fishing_net', frame: 4 },
  ];

  const djSpot = { tx: 60, ty: 75, boomboxTx: 61, boomboxTy: 75 };

  const npcs: NpcSpot[] = [
    {
      id: 'npc_tamar',
      tx: 36,
      ty: 29,
      animKey: 'npc_tamar_idle',
      initialFrame: 4,
      speaker: 'Pesquisadora do TAMAR',
      prompt: 'Conversar com Pesquisadora do TAMAR',
      text: 'Bem-vindo(a) à Base do Projeto TAMAR em Guriri! Monitoramos 53 km de praia para proteger a tartaruga-cabeçuda e a tartaruga-de-couro. À noite, use apenas luz âmbar segura!',
    },
    {
      id: 'npc_guardian',
      tx: 50,
      ty: 62,
      animKey: 'npc_guardian_idle',
      initialFrame: 8,
      speaker: 'Guardião da Igrejinha',
      prompt: 'Conversar com Guardião da Igrejinha',
      text: 'A Igrejinha de Nossa Senhora dos Navegantes foi erguida em 1975 pelas famílias locais. Todos os dias às 18h o sino toca lembrando nossa união com o mar de Guriri.',
    },
    {
      id: 'npc_fisherman',
      tx: 42,
      ty: 69,
      animKey: 'npc_fisherman_idle',
      initialFrame: 6,
      speaker: 'Pescador Caiçara',
      prompt: 'Conversar com Pescador',
      text: 'Aqui no Ponto dos Pescadores cuidamos das redes para que nenhum pedaço vá parar no oceano. Tartaruga presa em rede é perigo na certa — recolha qualquer resto na areia!',
    },
    {
      id: 'npc_barqueiro',
      tx: 42,
      ty: 94,
      animKey: 'npc_guardian_idle',
      initialFrame: 8,
      speaker: 'Barqueiro de Barra Nova',
      prompt: 'Conversar com Barqueiro',
      text: 'Em Barra Nova o Rio Mariricu encontra o Oceano Atlântico! Na maré baixa dá para atravessar pelo banco de areia raso até a ilhazinha e recolher o lixo levado pela corrente.',
    },
  ];

  return {
    groundGrid,
    surfGrid,
    surfCoords,
    colliders,
    landmarks,
    decorations,
    murals,
    bins,
    savePoints,
    trashSpots,
    djSpot,
    npcs,
    amberLights,
  };
}

export function getAreaName(tx: number, ty: number): string {
  if (tx >= 35 && tx <= 54 && ty <= 13) return 'Farol São Mateus';
  if (tx >= 20 && tx <= 35 && ty >= 13 && ty <= 22) return 'Comunidade das Meleiras';
  if (tx >= 32 && tx <= 45 && ty >= 21 && ty <= 31) return 'Base do Projeto TAMAR';
  if (tx >= 29 && tx <= 44 && ty >= 32 && ty <= 41) return 'Guriri Beach Acqua Park';
  if (tx >= 4 && tx <= 13 && ty >= 49 && ty <= 57) return 'Antigo Pórtico Azul';
  if (tx >= 14 && tx <= 23 && ty >= 51 && ty <= 58) return 'Ponte ES-010 (Rio Mariricu)';
  if (tx <= 14) return 'Continente (ES-010)';
  if (tx >= 47 && tx <= 55 && ty >= 57 && ty <= 64) return 'Igrejinha de Guriri (Sul do Centro)';
  if (tx >= 34 && tx <= 45 && ty >= 65 && ty <= 72) return 'Ponto dos Pescadores';
  if (tx >= 33 && tx <= 42 && ty >= 73 && ty <= 79) return 'Casa de Cabeça pra Baixo';
  if (tx >= 36 && tx <= 46 && ty >= 80 && ty <= 90) return 'Bosque da Praia';
  if (ty >= 91) return 'Barra Nova (Foz do Rio Mariricu)';
  if (
    (ty >= 14 && ty <= 46 && tx >= 51 && tx <= 58) ||
    (ty >= 47 && ty <= 64 && tx >= 54 && tx <= 58) ||
    (ty >= 65 && ty <= 90 && tx >= 52 && tx <= 58)
  ) {
    return 'Restinga e Coqueiros de Guriri';
  }
  if (tx >= 59) return 'Praia de Guriri';
  return 'Orla Central e Calçadão';
}

export function isWalkableWorldPos(x: number, y: number, layout: IslandLayout): boolean {
  const maxW = MAP_WIDTH_TILES * TILE_SIZE;
  const maxH = MAP_HEIGHT_TILES * TILE_SIZE;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  if (x < 8 || x > maxW - 8 || y < 16 || y > maxH - 8) return false;

  // Player body box around feet (12x10 centered horizontally, bottom at y)
  const bodyLeft = x - 6;
  const bodyRight = x + 6;
  const bodyTop = y - 10;
  const bodyBottom = y;

  const minTx = Math.floor(bodyLeft / TILE_SIZE);
  const maxTx = Math.floor(bodyRight / TILE_SIZE);
  const minTy = Math.floor(bodyTop / TILE_SIZE);
  const maxTy = Math.floor(bodyBottom / TILE_SIZE);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx < 0 || tx >= MAP_WIDTH_TILES || ty < 0 || ty >= MAP_HEIGHT_TILES) return false;
      const tileId = layout.groundGrid[ty][tx];
      if (BLOCKED_TILES.has(tileId)) return false;
    }
  }

  for (const box of layout.colliders) {
    if (
      bodyLeft < box.x + box.width &&
      bodyRight > box.x &&
      bodyTop < box.y + box.height &&
      bodyBottom > box.y
    ) {
      return false;
    }
  }

  return true;
}

export { TAMAR_SPAWN_POS };
