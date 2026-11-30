import AsyncStorage from '@react-native-async-storage/async-storage';

import { LEVELS } from '../constants/villageGame';

export type VillageAvatarId = 'gotita' | 'burbuja' | 'ola' | 'hielo' | 'nube';

/** Todo lo que "El pueblo sin agua" guarda en el dispositivo. */
export interface VillageGameData {
  completedLevels: number[];
  /** Menor número de movimientos con que se completó cada nivel. */
  bestMoves: Record<number, number>;
  unlockedAvatars: VillageAvatarId[];
  equippedAvatar: VillageAvatarId;
  selectedLevel: number;
}
export const VILLAGE_GAME_STORAGE_KEY = '@aguadiaria:water-village';

export const EMPTY_VILLAGE_DATA: VillageGameData = {
  completedLevels: [],
  bestMoves: {},
  unlockedAvatars: ['gotita'],
  equippedAvatar: 'gotita',
  selectedLevel: 1,
};

function isAvatarId(value: unknown): value is VillageAvatarId {
  return value === 'gotita' || value === 'burbuja' || value === 'ola' || value === 'hielo' || value === 'nube';
}

async function writeVillageGameData(data: VillageGameData): Promise<void> {
  try {
    await AsyncStorage.setItem(VILLAGE_GAME_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('No se pudo guardar el progreso de El pueblo sin agua:', error);
  }
}
export async function getVillageGameData(): Promise<VillageGameData> {
  try {
    const raw = await AsyncStorage.getItem(VILLAGE_GAME_STORAGE_KEY);
    if (!raw) return EMPTY_VILLAGE_DATA;

    const stored = JSON.parse(raw) as Partial<VillageGameData>;
    const completedLevels = Array.isArray(stored.completedLevels)
      ? stored.completedLevels.filter(
          (level): level is number => typeof level === 'number' && level >= 1 && level <= LEVELS.length,
        )
      : [];
    const unlockedAvatars = Array.isArray(stored.unlockedAvatars)
      ? stored.unlockedAvatars.filter(isAvatarId)
      : [];
    const selectedLevel =
      typeof stored.selectedLevel === 'number' && stored.selectedLevel >= 1 && stored.selectedLevel <= LEVELS.length
        ? stored.selectedLevel
        : 1;

    const bestMoves: Record<number, number> = {};
    if (stored.bestMoves && typeof stored.bestMoves === 'object') {
      for (const [key, value] of Object.entries(stored.bestMoves)) {
        if (typeof value === 'number' && value > 0) bestMoves[Number(key)] = value;
      }
    }

    return {
      completedLevels: [...new Set(completedLevels)].sort((a, b) => a - b),
      bestMoves,
      unlockedAvatars: [...new Set(['gotita', ...unlockedAvatars])] as VillageAvatarId[],
      equippedAvatar: isAvatarId(stored.equippedAvatar) ? stored.equippedAvatar : 'gotita',
      selectedLevel,
    };
  } catch (error) {
    console.warn('No se pudo leer el progreso de El pueblo sin agua:', error);
    return EMPTY_VILLAGE_DATA;
  }
}

const AVATAR_BY_LEVEL: VillageAvatarId[] = ['gotita', 'burbuja', 'ola', 'hielo', 'nube'];

/**
 * Completa un nivel: lo marca una sola vez, agrega su avatar solo la primera
 * vez (sin duplicar recompensas) y guarda el menor número de movimientos.
 */
export async function saveLevelCompletion(levelId: number, moves: number): Promise<VillageGameData> {
  const current = await getVillageGameData();
  const completedLevels = current.completedLevels.includes(levelId)
    ? current.completedLevels
    : [...current.completedLevels, levelId].sort((a, b) => a - b);
  const reward = AVATAR_BY_LEVEL[levelId - 1];
  const unlockedAvatars = reward && !current.unlockedAvatars.includes(reward)
    ? [...current.unlockedAvatars, reward]
    : current.unlockedAvatars;
  const previousBest = current.bestMoves[levelId];
  const bestMoves = {
    ...current.bestMoves,
    [levelId]: previousBest === undefined ? moves : Math.min(previousBest, moves),
  };
  const updated = { ...current, completedLevels, unlockedAvatars, bestMoves };
  await writeVillageGameData(updated);
  return updated;
}

export async function saveVillageSelection(
  selection: Partial<Pick<VillageGameData, 'selectedLevel' | 'equippedAvatar'>>,
): Promise<VillageGameData> {
  const current = await getVillageGameData();
  const updated: VillageGameData = {
    ...current,
    ...(typeof selection.selectedLevel === 'number' ? { selectedLevel: selection.selectedLevel } : {}),
    ...(selection.equippedAvatar && isAvatarId(selection.equippedAvatar)
      ? { equippedAvatar: selection.equippedAvatar }
      : {}),
  };
  await writeVillageGameData(updated);
  return updated;
}


