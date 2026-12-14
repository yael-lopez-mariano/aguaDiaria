import AsyncStorage from '@react-native-async-storage/async-storage';

import { CharacterId } from '../components/game/characters/types';
import { BOTTLE_GAME_STORAGE_KEY } from './bottleGameStorage';
import { THERMOS_GAME_STORAGE_KEY } from './thermosGameStorage';
import { VILLAGE_GAME_STORAGE_KEY } from './villageGameStorage';

/**
 * Preferencias compartidas de la Zona de juegos: el personaje equipado
 * (skins con animaciones y emotes) y si los efectos de sonido están activos.
 * Qué personajes están desbloqueados NO se guarda aquí: se calcula a partir
 * del progreso real de cada juego, así nunca hay recompensas duplicadas.
 */
export interface ArcadeData {
  equippedCharacter: CharacterId;
  soundEnabled: boolean;
  /** Personajes que el jugador ya vio desbloqueados (para mostrar "¡NUEVO!" una sola vez). */
  seenCharacters: CharacterId[];
}

const ARCADE_STORAGE_KEY = '@aguadiaria:arcade';

export const DEFAULT_ARCADE_DATA: ArcadeData = {
  equippedCharacter: 'capitan',
  soundEnabled: true,
  seenCharacters: ['capitan'],
};

export async function getArcadeData(): Promise<ArcadeData> {
  try {
    const raw = await AsyncStorage.getItem(ARCADE_STORAGE_KEY);
    if (!raw) return DEFAULT_ARCADE_DATA;
    const stored = JSON.parse(raw) as Partial<ArcadeData>;
    return {
      equippedCharacter: stored.equippedCharacter ?? DEFAULT_ARCADE_DATA.equippedCharacter,
      soundEnabled: stored.soundEnabled ?? DEFAULT_ARCADE_DATA.soundEnabled,
      seenCharacters: Array.isArray(stored.seenCharacters) ? stored.seenCharacters : DEFAULT_ARCADE_DATA.seenCharacters,
    };
  } catch (error) {
    console.warn('No se pudieron leer las preferencias de la Zona de juegos:', error);
    return DEFAULT_ARCADE_DATA;
  }
}

export async function saveArcadeData(changes: Partial<ArcadeData>): Promise<ArcadeData> {
  const updated = { ...(await getArcadeData()), ...changes };
  try {
    await AsyncStorage.setItem(ARCADE_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.warn('No se pudieron guardar las preferencias de la Zona de juegos:', error);
  }
  return updated;
}

/** Borra el progreso de los tres juegos y las preferencias de la Zona de juegos. */
export async function clearAllGameData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      ARCADE_STORAGE_KEY,
      THERMOS_GAME_STORAGE_KEY,
      VILLAGE_GAME_STORAGE_KEY,
      BOTTLE_GAME_STORAGE_KEY,
    ]);
  } catch (error) {
    console.warn('No se pudo borrar el progreso de los juegos:', error);
  }
}
