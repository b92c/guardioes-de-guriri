export const PALETTE = {
  // Mar & Rios (8)
  oceanDeep: '#126B82',
  oceanMid: '#198696',
  turquoiseGuriri: '#24A19C',
  surfGreen: '#4BB39A',
  seaFoam: '#EDF6F9',
  amberMariricu: '#8C5A32',
  oliveCricare: '#6E633D',
  riverShadow: '#5C3B21',

  // Areia & Dunas (4)
  duneLight: '#F5E6C4',
  goldenSand: '#E6C78A',
  wetSand: '#B8935A',
  sandShadow: '#947143',

  // Vegetação (8)
  palmHighlight: '#A8DB56',
  guririPalm: '#85C441',
  restingaAlive: '#5FA846',
  coconutLeaf: '#3E7D3B',
  pineBosque: '#2B543A',
  mangroveDeep: '#1D3B2C',
  woodTrunk: '#6B4C35',
  barkShadow: '#4A3222',

  // Arquitetura (13)
  limeWhite: '#F7F4ED',
  wallShadow: '#D6D2C7',
  boardwalkGrey: '#C4C7CE',
  asphaltGraphite: '#4A4E5A',
  asphaltShadow: '#363944',
  terracottaTile: '#D96B38',
  terracottaDark: '#A84E24',
  invertedOchre: '#E07A2E',
  pillarWine: '#7D292B',
  lighthouseRed: '#D63434',
  portalBlue: '#3CA4D8',
  portalBlueDark: '#2474A8',
  walkwayWood: '#8E7B68',

  // Noite & Tartarugas (5)
  nightSky: '#141B33',
  safeAmberLight: '#FFB347',
  dangerWhiteLight: '#E8F8FF',
  turtleShell: '#594A2F',
  turtleGreen: '#497D4C',

  // UI Stardew (6)
  woodFrame: '#734222',
  woodLight: '#A66838',
  parchmentLight: '#F2E2C4',
  parchmentShadow: '#DFC59B',
  textDark: '#332014',
  goldAchievement: '#F2B705',

  // Personagens (4)
  skinLight: '#FAD2B4',
  skinShade: '#E0AC88',
  blushCoral: '#EE8372',
  hairDark: '#3F271B',
} as const;

export type PaletteKey = keyof typeof PALETTE;

export const STYLE_GUIDE = {
  outline: PALETTE.textDark,
  tileSize: 16,
  internalResolution: { width: 480, height: 270 },
  lightDirection: 'top-left',
  portraitSize: 64,
  heroFrame: { width: 16, height: 32 },
  heroSheetGrid: { cols: 4, rows: 12, width: 64, height: 384 },
  tilesetGrid: { cols: 16, rows: 8, width: 256, height: 128 },
  dropShadowAlphaRange: { min: 0x44, max: 0x55 },
  forbiddenPureColors: ['#000000', '#FFFFFF'],
} as const;
