export type ZoneId = 'norte' | 'centro' | 'sul' | 'barra_nova';

export interface RectZone {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: 'solid' | 'restinga' | 'water';
}

export interface ZoneMuralDef {
  id: string;
  x: number;
  y: number;
  label: string;
}

export interface ZoneTrashDef {
  x: number;
  y: number;
  type: 'pet_bottle' | 'plastic_bag' | 'can' | 'cigarette' | 'fishing_net';
  frame: number;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  shortLabel: string;
  textureKey: string;
  width: number;
  height: number;
  defaultSpawn: { x: number; y: number };
  mapPin: { xPct: number; yPct: number; desc: string };
  exits: {
    north?: { target: ZoneId; spawnX: number; spawnY: number };
    south?: { target: ZoneId; spawnX: number; spawnY: number };
  };
  colliders: RectZone[];
  murals: ZoneMuralDef[];
  bins: Array<{ x: number; y: number }>;
  savePoints: Array<{ x: number; y: number; type: 'TAMAR' | 'Ninho'; label: string }>;
  trash: ZoneTrashDef[];
  villain?: { x: number; y: number };
  turtles: Array<{ x: number; y: number; frame: number }>;
  amberLights: Array<{ x: number; y: number; radius: number }>;
}

export const WORLD_W = 1344;
export const WORLD_H = 756;

export const HD_ZONES: Record<ZoneId, ZoneDef> = {
  norte: {
    id: 'norte',
    name: 'Guriri Norte — Farol, Meleiras e TAMAR',
    shortLabel: 'Norte • TAMAR & Farol',
    textureKey: 'zone_norte',
    width: WORLD_W,
    height: WORLD_H,
    defaultSpawn: { x: 865, y: 405 },
    mapPin: { xPct: 62, yPct: 24, desc: 'Farol São Mateus, Meleiras, Base TAMAR e Guriri Beach' },
    exits: {
      south: { target: 'centro', spawnX: 855, spawnY: 75 },
    },
    colliders: [
      { x: 1120, y: 0, w: 224, h: 756, kind: 'water' }, // Oceano
      { x: 0, y: 0, w: 350, h: 350, kind: 'water' }, // Rio Cricaré norte
      { x: 515, y: 448, w: 320, h: 120, kind: 'solid' }, // Guriri Beach Acqua Park
      // Restinga com abertura na passarela do TAMAR (y=340..395)
      { x: 935, y: 270, w: 62, h: 70, kind: 'restinga' },
      { x: 935, y: 396, w: 62, h: 360, kind: 'restinga' },
    ],
    murals: [
      { id: 'mural_farol', x: 865, y: 235, label: 'Ler Mural do Farol São Mateus e Meleiras' },
      { id: 'mural_tamar', x: 645, y: 410, label: 'Ler Mural do Projeto TAMAR' },
    ],
    bins: [{ x: 830, y: 395 }],
    savePoints: [
      { x: 760, y: 360, type: 'TAMAR', label: 'Salvar Progresso no Projeto TAMAR' },
      { x: 1030, y: 470, type: 'Ninho', label: 'Salvar Progresso no Ninho' },
    ],
    trash: [
      { x: 1045, y: 320, type: 'pet_bottle', frame: 0 },
      { x: 1065, y: 410, type: 'plastic_bag', frame: 1 },
      { x: 1035, y: 560, type: 'can', frame: 2 },
      { x: 895, y: 520, type: 'cigarette', frame: 3 },
      { x: 1070, y: 650, type: 'fishing_net', frame: 4 },
    ],
    turtles: [
      { x: 1025, y: 315, frame: 5 },
      { x: 1055, y: 495, frame: 6 },
    ],
    amberLights: [
      { x: 865, y: 95, radius: 130 }, // Luz do Farol
      { x: 705, y: 360, radius: 115 }, // Base TAMAR
      { x: 1030, y: 470, radius: 85 }, // Ninho
    ],
  },

  centro: {
    id: 'centro',
    name: 'Orla Central — Totem e Igrejinha de Guriri',
    shortLabel: 'Centro • Totem & Igrejinha',
    textureKey: 'zone_centro',
    width: WORLD_W,
    height: WORLD_H,
    defaultSpawn: { x: 865, y: 418 },
    mapPin: { xPct: 58, yPct: 48, desc: 'Pórtico antes da ponte, Totem EU ❤️ GURIRI e Igrejinha' },
    exits: {
      north: { target: 'norte', spawnX: 865, spawnY: 675 },
      south: { target: 'sul', spawnX: 830, spawnY: 75 },
    },
    colliders: [
      { x: 1170, y: 0, w: 174, h: 756, kind: 'water' }, // Oceano
      // Rio Mariricu com abertura na ponte (y=375..438)
      { x: 265, y: 0, w: 175, h: 375, kind: 'water' },
      { x: 265, y: 438, w: 175, h: 318, kind: 'water' },
      // Restinga com abertura na passarela central (y=385..438)
      { x: 990, y: 0, w: 60, h: 382, kind: 'restinga' },
      { x: 990, y: 438, w: 60, h: 318, kind: 'restinga' },
      { x: 868, y: 465, w: 58, h: 70, kind: 'solid' }, // Igrejinha
    ],
    murals: [
      { id: 'mural_orla', x: 925, y: 318, label: 'Ler Mural do Totem e da Orla' },
      { id: 'mural_igrejinha', x: 835, y: 540, label: 'Ler Mural da Igrejinha de Guriri' },
    ],
    bins: [{ x: 832, y: 335 }],
    savePoints: [{ x: 1095, y: 410, type: 'Ninho', label: 'Salvar Progresso na Praia Central' }],
    trash: [
      { x: 1105, y: 265, type: 'pet_bottle', frame: 0 },
      { x: 1120, y: 475, type: 'plastic_bag', frame: 1 },
      { x: 1085, y: 615, type: 'can', frame: 2 },
      { x: 940, y: 560, type: 'cigarette', frame: 3 },
      { x: 1135, y: 345, type: 'fishing_net', frame: 4 },
    ],
    villain: { x: 1095, y: 545 },
    turtles: [{ x: 1125, y: 225, frame: 5 }],
    amberLights: [
      { x: 905, y: 355, radius: 100 }, // Totem
      { x: 895, y: 500, radius: 120 }, // Igrejinha
      { x: 135, y: 310, radius: 105 }, // Pórtico
    ],
  },

  sul: {
    id: 'sul',
    name: 'Guriri Sul — Pescadores, Casa Invertida e Bosque',
    shortLabel: 'Sul • Pescadores & Bosque',
    textureKey: 'zone_sul',
    width: WORLD_W,
    height: WORLD_H,
    defaultSpawn: { x: 840, y: 120 },
    mapPin: { xPct: 58, yPct: 68, desc: 'Ponto dos Pescadores, Casa de Cabeça pra Baixo e Bosque' },
    exits: {
      north: { target: 'centro', spawnX: 865, spawnY: 675 },
      south: { target: 'barra_nova', spawnX: 985, spawnY: 85 },
    },
    colliders: [
      { x: 1105, y: 0, w: 239, h: 756, kind: 'water' }, // Oceano
      { x: 145, y: 0, w: 205, h: 756, kind: 'water' }, // Rio Mariricu oeste
      { x: 470, y: 345, w: 125, h: 120, kind: 'solid' }, // Casa de Cabeça pra Baixo
      // Restinga com abertura na passarela (y=305..365)
      { x: 908, y: 0, w: 60, h: 302, kind: 'restinga' },
      { x: 908, y: 365, w: 60, h: 391, kind: 'restinga' },
    ],
    murals: [
      { id: 'mural_casa_invertida', x: 540, y: 495, label: 'Ler Mural da Casa de Cabeça pra Baixo' },
      { id: 'mural_restinga', x: 825, y: 615, label: 'Ler Mural do Bosque da Praia e Restinga' },
    ],
    bins: [{ x: 860, y: 325 }],
    savePoints: [{ x: 1030, y: 335, type: 'Ninho', label: 'Salvar Progresso na Praia Sul' }],
    trash: [
      { x: 1035, y: 245, type: 'fishing_net', frame: 4 },
      { x: 1020, y: 445, type: 'pet_bottle', frame: 0 },
      { x: 1055, y: 555, type: 'plastic_bag', frame: 1 },
      { x: 880, y: 525, type: 'can', frame: 2 },
      { x: 1030, y: 660, type: 'cigarette', frame: 3 },
    ],
    turtles: [{ x: 1045, y: 375, frame: 6 }],
    amberLights: [
      { x: 745, y: 210, radius: 105 }, // Ponto dos Pescadores
      { x: 525, y: 410, radius: 110 }, // Casa de Cabeça pra Baixo
      { x: 825, y: 615, radius: 110 }, // Bosque da Praia
    ],
  },

  barra_nova: {
    id: 'barra_nova',
    name: 'Barra Nova — Encontro do Rio com o Mar',
    shortLabel: 'Barra Nova • Ilhazinha',
    textureKey: 'zone_barra_nova',
    width: WORLD_W,
    height: WORLD_H,
    defaultSpawn: { x: 965, y: 180 },
    mapPin: { xPct: 48, yPct: 88, desc: 'Encontro do Rio Mariricu com o mar e ilhazinha de areia' },
    exits: {
      north: { target: 'sul', spawnX: 920, spawnY: 675 },
    },
    colliders: [
      { x: 1185, y: 0, w: 159, h: 756, kind: 'water' }, // Oceano leste
      { x: 0, y: 0, w: 300, h: 420, kind: 'water' }, // Rio oeste norte
      { x: 960, y: 615, w: 384, h: 141, kind: 'water' }, // Água sul-leste
    ],
    murals: [
      { id: 'mural_barra_nova', x: 640, y: 455, label: 'Ler Mural de Barra Nova (Canal de 1866)' },
    ],
    bins: [{ x: 905, y: 295 }],
    savePoints: [{ x: 745, y: 545, type: 'Ninho', label: 'Salvar Progresso na Ilhazinha' }],
    trash: [
      { x: 1075, y: 225, type: 'pet_bottle', frame: 0 },
      { x: 1105, y: 365, type: 'plastic_bag', frame: 1 },
      { x: 805, y: 450, type: 'can', frame: 2 },
      { x: 565, y: 545, type: 'fishing_net', frame: 4 },
      { x: 670, y: 590, type: 'cigarette', frame: 3 },
    ],
    turtles: [
      { x: 595, y: 565, frame: 5 },
      { x: 1085, y: 430, frame: 6 },
    ],
    amberLights: [
      { x: 635, y: 535, radius: 130 }, // Ilhazinha de areia
      { x: 710, y: 375, radius: 95 }, // Palafitas
    ],
  },
};
