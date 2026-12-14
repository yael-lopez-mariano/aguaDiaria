import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

/**
 * Efectos de sonido de la Zona de juegos.
 *
 * Los archivos de `assets/sounds` son originales: se sintetizaron con
 * `scripts/generate-sounds.js` (tonos y ruido filtrado), así que no tienen licencias de
 * terceros. Siguiendo la recomendación de expo-audio para efectos cortos,
 * se crea un reproductor por sonido y se reutiliza (seekTo(0) + play()).
 * Los sonidos que suenan muy seguido (atrapar gotas, girar tuberías, combinar botellas) usan
 * un pequeño grupo de reproductores para que puedan encimarse.
 */

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  catch: require('../../assets/sounds/catch.wav'),
  star: require('../../assets/sounds/star.wav'),
  bomb: require('../../assets/sounds/bomb.wav'),
  gameover: require('../../assets/sounds/gameover.wav'),
  levelup: require('../../assets/sounds/levelup.wav'),
  rotate: require('../../assets/sounds/rotate.wav'),
  flow: require('../../assets/sounds/flow.wav'),
  win: require('../../assets/sounds/win.wav'),
  unlock: require('../../assets/sounds/unlock.wav'),
  dance: require('../../assets/sounds/dance.wav'),
  spin: require('../../assets/sounds/spin.wav'),
  jump: require('../../assets/sounds/jump.wav'),
  wave: require('../../assets/sounds/wave.wav'),
  match: require('../../assets/sounds/match.wav'),
  shine: require('../../assets/sounds/shine.wav'),
  blast: require('../../assets/sounds/blast.wav'),
  nope: require('../../assets/sounds/nope.wav'),
  tick: require('../../assets/sounds/tick.wav'),
} as const;

export type GameSound = keyof typeof SOURCES;

const POOL_SIZE: Partial<Record<GameSound, number>> = { catch: 3, rotate: 3, tap: 2, match: 3 };
const VOLUME: Partial<Record<GameSound, number>> = { tap: 0.5, rotate: 0.7, dance: 0.8, tick: 0.6 };

const pools: Partial<Record<GameSound, { players: AudioPlayer[]; next: number }>> = {};
let enabled = true;
let audioModeReady = false;

function getPool(name: GameSound) {
  let pool = pools[name];
  if (!pool) {
    const size = POOL_SIZE[name] ?? 1;
    const players = Array.from({ length: size }, () => {
      const player = createAudioPlayer(SOURCES[name]);
      player.volume = VOLUME[name] ?? 1;
      return player;
    });
    pool = { players, next: 0 };
    pools[name] = pool;
  }
  return pool;
}

/** Activa o silencia todos los efectos (la preferencia se guarda en arcadeStorage). */
export function setGameSoundEnabled(value: boolean): void {
  enabled = value;
  if (!value) stopAllGameSounds();
}

export function isGameSoundEnabled(): boolean {
  return enabled;
}

/** Reproduce un efecto desde el inicio. Nunca lanza errores: el sonido es un extra. */
export function playGameSound(name: GameSound): void {
  if (!enabled) return;
  try {
    if (!audioModeReady) {
      audioModeReady = true;
      // En iPhone, que suene aunque el interruptor de silencio esté activado
      // (igual que la mayoría de juegos casuales).
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    }
    const pool = getPool(name);
    const player = pool.players[pool.next];
    pool.next = (pool.next + 1) % pool.players.length;
    player.seekTo(0).catch(() => {});
    player.play();
  } catch (error) {
    console.warn('No se pudo reproducir el sonido', name, error);
  }
}

export function stopAllGameSounds(): void {
  for (const pool of Object.values(pools)) {
    pool?.players.forEach((player) => {
      try {
        player.pause();
      } catch {
        // ignorado
      }
    });
  }
}
