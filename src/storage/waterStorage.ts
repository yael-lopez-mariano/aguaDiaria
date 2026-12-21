import AsyncStorage from '@react-native-async-storage/async-storage';
import { WaterEntry } from '../types/water';
import { formatDate, formatTime } from '../utils/date';

/**
 * Toda la app guarda sus registros bajo esta única llave en AsyncStorage,
 * como una lista de WaterEntry en formato JSON.
 */
const ENTRIES_STORAGE_KEY = '@aguadiaria:entries';

/**
 * Cola de escrituras: cada cambio (agregar, borrar, limpiar) espera a que
 * termine el anterior. Sin ella, dos toques rápidos en "250 ml" leían la
 * misma lista al mismo tiempo y el segundo guardado borraba al primero.
 */
let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.catch(() => undefined).then(task);
  writeQueue = run.catch(() => undefined);
  return run;
}

function isWaterEntry(value: unknown): value is WaterEntry {
  const entry = value as Partial<WaterEntry> | null;
  return (
    !!entry &&
    typeof entry.id === 'string' &&
    typeof entry.amountMl === 'number' &&
    Number.isFinite(entry.amountMl) &&
    typeof entry.date === 'string' &&
    typeof entry.time === 'string'
  );
}

/** Lee todos los registros guardados en el celular, sin importar la fecha. */
export async function getAllEntries(): Promise<WaterEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    // Si algo se guardó mal (o a medias), lo ignoramos en lugar de romper la pantalla.
    return Array.isArray(parsed) ? parsed.filter(isWaterEntry) : [];
  } catch (error) {
    console.warn('No se pudieron leer los registros de agua guardados:', error);
    return [];
  }
}

async function saveEntries(entries: WaterEntry[], errorMessage: string): Promise<void> {
  try {
    await AsyncStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    console.warn(errorMessage, error);
  }
}

/**
 * Crea un nuevo registro con la cantidad indicada, lo guarda junto con los
 * existentes y devuelve la lista actualizada para refrescar la pantalla.
 */
export function addWaterEntry(amountMl: number): Promise<WaterEntry[]> {
  return enqueueWrite(async () => {
    const now = new Date();
    const newEntry: WaterEntry = {
      // El sufijo aleatorio evita ids repetidos si se registran dos en el mismo milisegundo.
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      amountMl,
      date: formatDate(now),
      time: formatTime(now),
      timestamp: now.getTime(),
    };

    const updatedEntries = [newEntry, ...(await getAllEntries())];
    await saveEntries(updatedEntries, 'No se pudo guardar el registro de agua:');
    return updatedEntries;
  });
}

/**
 * Elimina un registro por su id (por ejemplo, si el usuario se equivocó al
 * tocar un botón rápido), guarda la lista resultante y la devuelve para que
 * la pantalla de Historial recalcule sus totales al instante.
 */
export function deleteWaterEntry(entryId: string): Promise<WaterEntry[]> {
  return enqueueWrite(async () => {
    const updatedEntries = (await getAllEntries()).filter((entry) => entry.id !== entryId);
    await saveEntries(updatedEntries, 'No se pudo eliminar el registro de agua:');
    return updatedEntries;
  });
}

/** Borra todos los registros guardados (usado al "borrar todos los datos" en Configuración). */
export function clearAllEntries(): Promise<void> {
  return enqueueWrite(async () => {
    try {
      await AsyncStorage.removeItem(ENTRIES_STORAGE_KEY);
    } catch (error) {
      console.warn('No se pudieron borrar los registros guardados:', error);
    }
  });
}

/** Filtra, de una lista de registros, solo los que pertenecen a una fecha dada. */
export function filterEntriesByDate(entries: WaterEntry[], dateKey: string): WaterEntry[] {
  return entries.filter((entry) => entry.date === dateKey);
}
