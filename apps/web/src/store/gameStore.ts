import { create } from 'zustand';
import { computeLevelFromXp, MURALS, QUESTS, TRASH_XP, type SavePayload, type TrashType, type UserProfile } from '@guriri/shared';
import type { ZoneId } from '../game/map/hdZones';
import { api } from '../services/api';
import { sfx } from '../game/audio/sfx';

export interface DialogueState {
  speaker: string;
  text: string;
  portrait?: string;
}

interface GameStore {
  user: UserProfile | null;
  save: SavePayload | null;
  activeZone: ZoneId;
  pendingTeleport: { zoneId: ZoneId; x?: number; y?: number } | null;
  currentArea: string;
  activeMuralId: string | null;
  diaryOpen: boolean;
  mapOpen: boolean;
  dialogue: DialogueState | null;
  isNight: boolean;
  largeText: boolean;
  muted: boolean;
  reducedMotion: boolean;
  toast: string | null;
  virtualInput: { up: boolean; down: boolean; left: boolean; right: boolean; action: boolean };

  setAuth: (user: UserProfile, save: SavePayload) => void;
  clearAuth: () => void;
  setActiveZone: (zoneId: ZoneId, areaName: string) => void;
  requestTeleport: (zoneId: ZoneId, x?: number, y?: number) => void;
  clearPendingTeleport: () => void;
  setArea: (area: string) => void;
  openMural: (muralId: string | null) => void;
  setDiaryOpen: (open: boolean) => void;
  setMapOpen: (open: boolean) => void;
  setDialogue: (dialogue: DialogueState | null) => void;
  toggleNight: () => void;
  toggleLargeText: () => void;
  toggleMuted: () => void;
  toggleReducedMotion: () => void;
  showToast: (msg: string) => void;
  setVirtualInput: (patch: Partial<GameStore['virtualInput']>) => void;

  collectTrash: (type: TrashType) => boolean;
  recycleBackpack: () => number;
  completeMuralQuiz: (muralId: string) => void;
  convertVillain: (villainId: string) => void;
  syncSavePoint: (savePointType: 'TAMAR' | 'Ninho', x: number, y: number) => Promise<void>;
}

let toastTimer: number | undefined;

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem('guriri_reduced_motion');
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export const useGameStore = create<GameStore>((set, get) => ({
  user: null,
  save: null,
  activeZone: 'centro',
  pendingTeleport: null,
  currentArea: 'Orla Central — Totem e Igrejinha de Guriri',
  activeMuralId: null,
  diaryOpen: false,
  mapOpen: false,
  dialogue: null,
  isNight: false,
  largeText: false,
  muted: false,
  reducedMotion: getInitialReducedMotion(),
  toast: null,
  virtualInput: { up: false, down: false, left: false, right: false, action: false },

  setAuth: (user, save) => set({ user, save, currentArea: save.lastArea }),
  clearAuth: () =>
    set({
      user: null,
      save: null,
      activeMuralId: null,
      diaryOpen: false,
      mapOpen: false,
      dialogue: null,
      pendingTeleport: null,
    }),
  setActiveZone: (activeZone, currentArea) => set({ activeZone, currentArea }),
  requestTeleport: (zoneId, x, y) => set({ pendingTeleport: { zoneId, x, y }, mapOpen: false }),
  clearPendingTeleport: () => set({ pendingTeleport: null }),
  setArea: (currentArea) => set({ currentArea }),
  openMural: (activeMuralId) => set({ activeMuralId }),
  setDiaryOpen: (diaryOpen) => set({ diaryOpen }),
  setMapOpen: (mapOpen) => set({ mapOpen }),
  setDialogue: (dialogue) => set({ dialogue }),
  toggleNight: () => set((s) => ({ isNight: !s.isNight })),
  toggleLargeText: () => set((s) => ({ largeText: !s.largeText })),
  toggleMuted: () =>
    set((s) => {
      const next = !s.muted;
      sfx.muted = next;
      return { muted: next };
    }),
  toggleReducedMotion: () =>
    set((s) => {
      const next = !s.reducedMotion;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('guriri_reduced_motion', String(next));
      }
      return { reducedMotion: next };
    }),
  showToast: (toast) => {
    set({ toast });
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => set({ toast: null }), 2800);
  },
  setVirtualInput: (patch) => set((s) => ({ virtualInput: { ...s.virtualInput, ...patch } })),

  collectTrash: (type) => {
    const { save, showToast } = get();
    if (!save) return false;
    const currentCount = Object.values(save.backpackItems).reduce((a, b) => a + b, 0);
    if (currentCount >= save.backpackCapacity) {
      sfx.warn();
      showToast('Mochila cheia! Esvazie na lixeira seletiva.');
      return false;
    }

    const gainedXp = TRASH_XP[type];
    const nextXp = save.xp + gainedXp;
    const prevLevel = save.level;
    const lvlInfo = computeLevelFromXp(nextXp);

    const nextCleanup = {
      ...save.cleanupStats,
      [type]: (save.cleanupStats[type] ?? 0) + 1,
    };
    const totalCleaned = Object.values(nextCleanup).reduce((a, b) => a + b, 0);
    const questsCompleted = [...save.questsCompleted];
    if (totalCleaned >= 5 && !questsCompleted.includes('quest_clean_beach')) {
      questsCompleted.push('quest_clean_beach');
    }

    set({
      save: {
        ...save,
        xp: nextXp,
        level: lvlInfo.level,
        backpackCapacity: lvlInfo.backpackCapacity,
        backpackItems: {
          ...save.backpackItems,
          [type]: (save.backpackItems[type] ?? 0) + 1,
        },
        cleanupStats: nextCleanup,
        questsCompleted,
      },
    });

    if (lvlInfo.level > prevLevel) {
      sfx.levelUp();
      showToast(`Subiu para o Nível ${lvlInfo.level}: ${lvlInfo.title}!`);
    } else {
      sfx.collect();
    }
    return true;
  },

  recycleBackpack: () => {
    const { save, showToast } = get();
    if (!save) return 0;
    const total = Object.values(save.backpackItems).reduce((a, b) => a + b, 0);
    if (total === 0) {
      showToast('Sua mochila está vazia! Recolha lixo na praia.');
      return 0;
    }

    const bonusXp = total * 8;
    const nextXp = save.xp + bonusXp;
    const lvlInfo = computeLevelFromXp(nextXp);

    set({
      save: {
        ...save,
        xp: nextXp,
        level: lvlInfo.level,
        backpackCapacity: lvlInfo.backpackCapacity,
        backpackItems: {
          pet_bottle: 0,
          plastic_bag: 0,
          can: 0,
          cigarette: 0,
          fishing_net: 0,
        },
      },
    });

    sfx.recycle();
    showToast(`Reciclou ${total} itens! +${bonusXp} XP bônus!`);
    return total;
  },

  completeMuralQuiz: (muralId) => {
    const { save, showToast } = get();
    if (!save) return;
    const mural = MURALS.find((m) => m.id === muralId);
    if (!mural) return;

    const muralsRead = save.muralsRead.includes(muralId) ? save.muralsRead : [...save.muralsRead, muralId];
    const alreadyDone = save.quizzesCompleted.includes(muralId);
    const quizzesCompleted = alreadyDone ? save.quizzesCompleted : [...save.quizzesCompleted, muralId];
    const nextXp = alreadyDone ? save.xp : save.xp + mural.xpReward;
    const lvlInfo = computeLevelFromXp(nextXp);

    const questsCompleted = [...save.questsCompleted];
    if (muralId === 'mural_tamar' && !questsCompleted.includes('quest_tamar_welcome')) {
      const quest = QUESTS.find((q) => q.id === 'quest_tamar_welcome');
      questsCompleted.push('quest_tamar_welcome');
      const finalXp = nextXp + (quest?.xpReward ?? 0);
      const finalLvl = computeLevelFromXp(finalXp);
      set({
        save: {
          ...save,
          xp: finalXp,
          level: finalLvl.level,
          backpackCapacity: finalLvl.backpackCapacity,
          muralsRead,
          quizzesCompleted,
          questsCompleted,
        },
      });
      sfx.levelUp();
      showToast(`Quest concluída: ${quest?.title}! +${mural.xpReward + (quest?.xpReward ?? 0)} XP`);
      return;
    }

    set({
      save: {
        ...save,
        xp: nextXp,
        level: lvlInfo.level,
        backpackCapacity: lvlInfo.backpackCapacity,
        muralsRead,
        quizzesCompleted,
        questsCompleted,
      },
    });

    if (!alreadyDone) {
      sfx.recycle();
      showToast(`Mural concluído! +${mural.xpReward} XP`);
    }
  },

  convertVillain: (villainId) => {
    const { save, showToast } = get();
    if (!save || save.villainsConverted.includes(villainId)) return;

    const questsCompleted = save.questsCompleted.includes('quest_silence_shore')
      ? save.questsCompleted
      : [...save.questsCompleted, 'quest_silence_shore'];
    const rareItems = save.rareItems.includes('Medalha do Projeto TAMAR')
      ? save.rareItems
      : [...save.rareItems, 'Medalha do Projeto TAMAR'];

    const nextXp = save.xp + 120;
    const lvlInfo = computeLevelFromXp(nextXp);

    set({
      save: {
        ...save,
        xp: nextXp,
        level: lvlInfo.level,
        backpackCapacity: lvlInfo.backpackCapacity,
        villainsConverted: [...save.villainsConverted, villainId],
        questsCompleted,
        rareItems,
      },
    });

    sfx.levelUp();
    showToast('DJ Poluidor conscientizado! +120 XP e Medalha do TAMAR!');
  },

  syncSavePoint: async (savePointType, posX, posY) => {
    const { save, currentArea, showToast } = get();
    if (!save) return;
    const payload: SavePayload = {
      ...save,
      savePointType,
      lastArea: currentArea,
      posX: Math.round(posX),
      posY: Math.round(posY),
      updatedAt: new Date().toISOString(),
    };
    const res = await api.saveProgress(payload);
    set({ save: res.save });
    sfx.save();
    showToast(`Progresso salvo no ponto (${savePointType})!`);
  },
}));
