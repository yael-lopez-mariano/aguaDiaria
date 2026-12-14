import AsyncStorage from '@react-native-async-storage/async-storage';

import { BOTTLE_LEVELS, getScoreStars } from '../constants/bottleGame';

/** Todo lo que "Botellas brillantes" guarda en el dispositivo. */
export interface BottleGameData {
  /** Mejor puntuación de cada nivel. */
  bestScores: Record<number, number>;
  /** Mejores estrellas (0-3) de cada nivel; con 1 o más el nivel está superado. */
  levelStars: Record<number, number>;
  gamesPlayed: number;
}

export const BOTTLE_GAME_STORAGE_KEY = '@aguadiaria:bottle-match';

export const EMPTY_BOTTLE_DATA: BottleGameData = { bestScores: {}, levelStars: {}, gamesPlayed: 0 };

function readRecord(value: unknown, max: number): Record<number, number> {
  const record: Record<number, number> = {};
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      const level = Number(key);
      if (level >= 1 && level <= BOTTLE_LEVELS.length && typeof entry === 'number' && entry >= 0) {
        record[level] = Math.min(entry, max);
      }
    }
  }
  return record;
}

export async function getBottleGameData(): Promise<BottleGameData> {
  try {
    const raw = await AsyncStorage.getItem(BOTTLE_GAME_STORAGE_KEY);
    if (!raw) return EMPTY_BOTTLE_DATA;
    const stored = JSON.parse(raw) as Partial<BottleGameData>;
    return {
      bestScores: readRecord(stored.bestScores, Number.MAX_SAFE_INTEGER),
      levelStars: readRecord(stored.levelStars, 3),
      gamesPlayed: typeof stored.gamesPlayed === 'number' && stored.gamesPlayed >= 0 ? stored.gamesPlayed : 0,
    };
  } catch (error) {
    console.warn('No se pudo leer el progreso de Botellas brillantes:', error);
    return EMPTY_BOTTLE_DATA;
  }
}

/** Guarda el resultado de una partida: solo mejora récords y estrellas, nunca los baja. */
export async function saveBottleGameResult(levelId: number, score: number): Promise<BottleGameData> {
  const current = await getBottleGameData();
  const level = BOTTLE_LEVELS.find((candidate) => candidate.id === levelId);
  if (!level) return current;
  const stars = getScoreStars(level, score);
  const updated: BottleGameData = {
    bestScores: { ...current.bestScores, [levelId]: Math.max(current.bestScores[levelId] ?? 0, score) },
    levelStars: { ...current.levelStars, [levelId]: Math.max(current.levelStars[levelId] ?? 0, stars) },
    gamesPlayed: current.gamesPlayed + 1,
  };
  try {
    await AsyncStorage.setItem(BOTTLE_GAME_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.warn('No se pudo guardar el progreso de Botellas brillantes:', error);
  }
  return updated;
}

/** Un nivel está disponible si es el primero o si el anterior ya se superó. */
export function isBottleLevelUnlocked(data: BottleGameData, levelId: number): boolean {
  return levelId === 1 || (data.levelStars[levelId - 1] ?? 0) >= 1;
}
