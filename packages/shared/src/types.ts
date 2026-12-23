export type HeroId = 'noah' | 'isis';

export type TrashType =
  | 'pet_bottle'
  | 'plastic_bag'
  | 'can'
  | 'cigarette'
  | 'fishing_net';

export const TRASH_LABELS: Record<TrashType, string> = {
  pet_bottle: 'Garrafa PET',
  plastic_bag: 'Sacola Plástica',
  can: 'Lata de Alumínio',
  cigarette: 'Bituca de Cigarro',
  fishing_net: 'Resto de Rede de Pesca',
};

export const TRASH_XP: Record<TrashType, number> = {
  cigarette: 10,
  can: 12,
  pet_bottle: 15,
  plastic_bag: 18,
  fishing_net: 25,
};

export const LEVEL_THRESHOLDS: readonly { level: number; minXp: number; backpackCapacity: number; title: string }[] = [
  { level: 1, minXp: 0, backpackCapacity: 10, title: 'Aprendiz da Orla' },
  { level: 2, minXp: 100, backpackCapacity: 14, title: 'Amigo da Restinga' },
  { level: 3, minXp: 250, backpackCapacity: 20, title: 'Protetor dos Ninhos' },
  { level: 4, minXp: 450, backpackCapacity: 24, title: 'Guardião de Guriri' },
  { level: 5, minXp: 700, backpackCapacity: 28, title: 'Defensor das Tartarugas' },
  { level: 10, minXp: 2800, backpackCapacity: 35, title: 'Mestre Guardião de Guriri' },
];

export function computeLevelFromXp(xp: number): { level: number; backpackCapacity: number; title: string; nextLevelXp: number | null } {
  let current = LEVEL_THRESHOLDS[0];
  let nextLevelXp: number | null = LEVEL_THRESHOLDS[1]?.minXp ?? null;

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      nextLevelXp = LEVEL_THRESHOLDS[i + 1]?.minXp ?? null;
    }
  }

  return {
    level: current.level,
    backpackCapacity: current.backpackCapacity,
    title: current.title,
    nextLevelXp,
  };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MuralData {
  id: string;
  areaName: string;
  title: string;
  summary: string;
  facts: string[];
  quiz: QuizQuestion[];
  xpReward: number;
}

export interface QuestData {
  id: string;
  title: string;
  type: 'Principal' | 'Secundária' | 'Diária';
  areaName: string;
  description: string;
  targetCount: number;
  xpReward: number;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  hero: HeroId;
  guardianConsent: boolean;
}

export interface SavePayload {
  hero: HeroId;
  displayName: string;
  level: number;
  xp: number;
  backpackCapacity: number;
  backpackItems: Record<TrashType, number>;
  cleanupStats: Record<TrashType, number>;
  muralsRead: string[];
  quizzesCompleted: string[];
  questsCompleted: string[];
  villainsConverted: string[];
  rareItems: string[];
  lastArea: string;
  savePointType: 'TAMAR' | 'Ninho';
  posX: number;
  posY: number;
  updatedAt: string;
}

export interface AuthResponse {
  user: UserProfile;
  save: SavePayload;
}
