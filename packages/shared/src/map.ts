export const TILE_SIZE = 16;
export const MAP_WIDTH_TILES = 72;
export const MAP_HEIGHT_TILES = 112;
export const MAP_WIDTH_PX = TILE_SIZE * MAP_WIDTH_TILES;
export const MAP_HEIGHT_PX = TILE_SIZE * MAP_HEIGHT_TILES;

export const TAMAR_SPAWN_TILE = {
  x: 38,
  y: 30,
} as const;

export const TAMAR_SPAWN_POS = {
  x: TAMAR_SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2,
  y: TAMAR_SPAWN_TILE.y * TILE_SIZE,
} as const;

export type LandmarkKind = 'official' | 'supporting';

export type LandmarkId =
  | 'farol_sao_mateus'
  | 'meleiras'
  | 'projeto_tamar'
  | 'acqua_park'
  | 'antigo_portico'
  | 'ponte_es010'
  | 'totem_eu_amo_guriri'
  | 'igrejinha_guriri'
  | 'ponto_pescadores'
  | 'casa_invertida'
  | 'bosque_da_praia'
  | 'barra_nova';

export interface LandmarkMeta {
  id: LandmarkId;
  kind: LandmarkKind;
  name: string;
  tileX: number;
  tileY: number;
  widthTiles: number;
  heightTiles: number;
  areaName: string;
}

export const LANDMARKS: readonly LandmarkMeta[] = [
  {
    id: 'farol_sao_mateus',
    kind: 'official',
    name: 'Farol São Mateus',
    tileX: 40,
    tileY: 3,
    widthTiles: 4,
    heightTiles: 7,
    areaName: 'Farol São Mateus',
  },
  {
    id: 'meleiras',
    kind: 'official',
    name: 'Meleiras',
    tileX: 24,
    tileY: 14,
    widthTiles: 11,
    heightTiles: 8,
    areaName: 'Comunidade das Meleiras',
  },
  {
    id: 'projeto_tamar',
    kind: 'official',
    name: 'Base do Projeto TAMAR',
    tileX: 33,
    tileY: 22,
    widthTiles: 10,
    heightTiles: 6,
    areaName: 'Base do Projeto TAMAR',
  },
  {
    id: 'acqua_park',
    kind: 'official',
    name: 'Guriri Beach Acqua Park',
    tileX: 31,
    tileY: 33,
    widthTiles: 11,
    heightTiles: 7,
    areaName: 'Guriri Beach Acqua Park',
  },
  {
    id: 'antigo_portico',
    kind: 'official',
    name: 'Antigo Pórtico Azul',
    tileX: 6,
    tileY: 52,
    widthTiles: 6,
    heightTiles: 4,
    areaName: 'Antigo Pórtico Azul',
  },
  {
    id: 'ponte_es010',
    kind: 'supporting',
    name: 'Ponte ES-010',
    tileX: 15,
    tileY: 53,
    widthTiles: 8,
    heightTiles: 4,
    areaName: 'Ponte ES-010 (Rio Mariricu)',
  },
  {
    id: 'totem_eu_amo_guriri',
    kind: 'official',
    name: 'Totem EU ❤️ GURIRI',
    tileX: 49,
    tileY: 49,
    widthTiles: 5,
    heightTiles: 2,
    areaName: 'Orla Central e Calçadão',
  },
  {
    id: 'igrejinha_guriri',
    kind: 'official',
    name: 'Igrejinha de Guriri',
    tileX: 49,
    tileY: 58,
    widthTiles: 4,
    heightTiles: 4,
    areaName: 'Igrejinha de Guriri (Sul do Centro)',
  },
  {
    id: 'ponto_pescadores',
    kind: 'official',
    name: 'Ponto dos Pescadores',
    tileX: 36,
    tileY: 66,
    widthTiles: 7,
    heightTiles: 6,
    areaName: 'Ponto dos Pescadores',
  },
  {
    id: 'casa_invertida',
    kind: 'official',
    name: 'Casa de Cabeça pra Baixo',
    tileX: 35,
    tileY: 74,
    widthTiles: 4,
    heightTiles: 4,
    areaName: 'Casa de Cabeça pra Baixo',
  },
  {
    id: 'bosque_da_praia',
    kind: 'official',
    name: 'Bosque da Praia',
    tileX: 38,
    tileY: 81,
    widthTiles: 8,
    heightTiles: 9,
    areaName: 'Bosque da Praia',
  },
  {
    id: 'barra_nova',
    kind: 'official',
    name: 'Barra Nova',
    tileX: 21,
    tileY: 92,
    widthTiles: 26,
    heightTiles: 20,
    areaName: 'Barra Nova (Foz do Rio Mariricu)',
  },
] as const;

export const OFFICIAL_LANDMARKS: readonly LandmarkMeta[] = LANDMARKS.filter(
  (landmark) => landmark.kind === 'official',
);
