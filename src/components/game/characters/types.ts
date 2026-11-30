/** Identificadores de los personajes (skins) de la Zona de juegos. */
export type CharacterId = 'capitan' | 'ninja' | 'robo' | 'medusa' | 'tsunami' | 'galaxia';

/** Emotes que puede hacer cualquier personaje. */
export type EmoteId = 'dance' | 'spin' | 'jump' | 'wave' | 'party';

export type Rarity = 'Común' | 'Rara' | 'Épica' | 'Legendaria';

/**
 * Todos los personajes se dibujan en un lienzo de 100×100 puntos;
 * `CharacterStage` lo escala al tamaño pedido.
 */
export const CHARACTER_CANVAS = 100;

/** Progreso de los dos juegos que decide qué personajes están desbloqueados. */
export interface ArcadeProgress {
  thermosTotalStars: number;
  thermosLevelStars: Record<number, number>;
  villageCompletedLevels: number;
}
