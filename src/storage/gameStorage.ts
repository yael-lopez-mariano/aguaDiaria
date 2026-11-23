import AsyncStorage from '@react-native-async-storage/async-storage';

import { LEVELS } from '../constants/villageGame';

export type VillageAvatarId = 'gotita' | 'burbuja' | 'ola' | 'hielo' | 'nube';

export interface GameData {
  completedLevels: number[];
  unlockedAvatars: VillageAvatarId[];
  equippedAvatar: VillageAvatarId;
  selectedLevel: number;
}
const GAME_STORAGE_KEY = '@aguadiaria:water-village';

export const EMPTY_GAME_DATA: GameData = {
  completedLevels: [],
  unlockedAvatars: ['gotita'],
  equippedAvatar: 'gotita',
  selectedLevel: 1,
};

function isAvatarId(value: unknown): value is VillageAvatarId {
  return value === 'gotita' || value === 'burbuja' || value === 'ola' || value === 'hielo' || value === 'nube';
}

async function writeGameData(data: GameData): Promise<void> {
  try {
    await AsyncStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('No se pudo guardar el progreso de El pueblo sin agua:', error);
  }
}
export async function getGameData(): Promise<GameData> {
  try {
    const raw = await AsyncStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return EMPTY_GAME_DATA;

    const stored = JSON.parse(raw) as Partial<GameData>;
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

    return {
      completedLevels: [...new Set(completedLevels)].sort((a, b) => a - b),
      unlockedAvatars: [...new Set(['gotita', ...unlockedAvatars])] as VillageAvatarId[],
      equippedAvatar: isAvatarId(stored.equippedAvatar) ? stored.equippedAvatar : 'gotita',
      selectedLevel,
    };
  } catch (error) {
    console.warn('No se pudo leer el progreso de El pueblo sin agua:', error);
    return EMPTY_GAME_DATA;
  }
}

const AVATAR_BY_LEVEL: VillageAvatarId[] = ['gotita', 'burbuja', 'ola', 'hielo', 'nube'];

/** Completa un nivel una sola vez y agrega la recompensa correspondiente. */
export async function saveLevelCompletion(levelId: number): Promise<GameData> {
  const current = await getGameData();
  const completedLevels = current.completedLevels.includes(levelId)
    ? current.completedLevels
    : [...current.completedLevels, levelId].sort((a, b) => a - b);
  const reward = AVATAR_BY_LEVEL[levelId - 1];
  const unlockedAvatars = reward && !current.unlockedAvatars.includes(reward)
    ? [...current.unlockedAvatars, reward]
    : current.unlockedAvatars;
  const updated = { ...current, completedLevels, unlockedAvatars };
  await writeGameData(updated);
  return updated;
}

export async function saveGameSelection(
  selection: Partial<Pick<GameData, 'selectedLevel' | 'equippedAvatar'>>,
): Promise<GameData> {
  const current = await getGameData();
  const updated: GameData = {
    ...current,
    ...(typeof selection.selectedLevel === 'number' ? { selectedLevel: selection.selectedLevel } : {}),
    ...(selection.equippedAvatar && isAvatarId(selection.equippedAvatar)
      ? { equippedAvatar: selection.equippedAvatar }
      : {}),
  };
  await writeGameData(updated);
  return updated;
}

export async function clearGameData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([GAME_STORAGE_KEY, '@aguadiaria:game']);
  } catch (error) {
    console.warn('No se pudo borrar el progreso del juego:', error);
  }
}

