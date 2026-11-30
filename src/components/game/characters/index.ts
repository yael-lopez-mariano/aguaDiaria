import React from 'react';

import CapitanGota from './CapitanGota';
import GotaGalactica from './GotaGalactica';
import MedusaNeon from './MedusaNeon';
import NinjaSplash from './NinjaSplash';
import ReyTsunami from './ReyTsunami';
import RoboH2O from './RoboH2O';
import { ArcadeProgress, CharacterId, EmoteId, Rarity } from './types';

export * from './types';

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  description: string;
  rarity: Rarity;
  /** Color de fondo del escenario y de la tarjeta. */
  stage: readonly [string, string];
  Component: React.ComponentType;
  unlockText: string;
  /** Avance hacia el desbloqueo (actual / meta). */
  progress: (p: ArcadeProgress) => { current: number; target: number };
}

/**
 * Personajes de la Zona de juegos. Son puramente visuales (no cambian las
 * reglas) y se desbloquean jugando a los dos juegos, para dar motivos de
 * volver a cada uno.
 */
export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'capitan',
    name: 'Capitán Gota',
    description: 'El superhéroe de la hidratación, con capa al viento.',
    rarity: 'Común',
    stage: ['#1D4ED8', '#60A5FA'],
    Component: CapitanGota,
    unlockText: 'Disponible desde el inicio',
    progress: () => ({ current: 1, target: 1 }),
  },
  {
    id: 'ninja',
    name: 'Ninja Splash',
    description: 'Rápido y silencioso, con su shuriken de agua.',
    rarity: 'Rara',
    stage: ['#1E1B4B', '#4338CA'],
    Component: NinjaSplash,
    unlockText: 'Gana 5 ⭐ en Llena el termo',
    progress: (p) => ({ current: p.thermosTotalStars, target: 5 }),
  },
  {
    id: 'robo',
    name: 'Robo-H2O',
    description: 'Robot purificador que flota con propulsores.',
    rarity: 'Rara',
    stage: ['#334155', '#0EA5E9'],
    Component: RoboH2O,
    unlockText: 'Completa 2 niveles de El pueblo sin agua',
    progress: (p) => ({ current: p.villageCompletedLevels, target: 2 }),
  },
  {
    id: 'medusa',
    name: 'Medusa Neón',
    description: 'Brilla en las profundidades con su aura de neón.',
    rarity: 'Épica',
    stage: ['#4A044E', '#A21CAF'],
    Component: MedusaNeon,
    unlockText: 'Gana 15 ⭐ en Llena el termo',
    progress: (p) => ({ current: p.thermosTotalStars, target: 15 }),
  },
  {
    id: 'tsunami',
    name: 'Rey Tsunami',
    description: 'Soberano de las olas, con corona y capa real.',
    rarity: 'Legendaria',
    stage: ['#134E4A', '#0D9488'],
    Component: ReyTsunami,
    unlockText: 'Completa los 5 niveles de El pueblo sin agua',
    progress: (p) => ({ current: p.villageCompletedLevels, target: 5 }),
  },
  {
    id: 'galaxia',
    name: 'Gota Galáctica',
    description: 'Llegó del espacio con su luna y su anillo planetario.',
    rarity: 'Legendaria',
    stage: ['#020617', '#6D28D9'],
    Component: GotaGalactica,
    unlockText: 'Completa el nivel 3 de Llena el termo (10 ⭐ en Selva lluviosa)',
    progress: (p) => ({ current: p.thermosLevelStars[3] ?? 0, target: 10 }),
  },
];

export const RARITY_COLORS: Record<Rarity, { bg: string; text: string }> = {
  Común: { bg: '#E2E8F0', text: '#334155' },
  Rara: { bg: '#DBEAFE', text: '#1D4ED8' },
  Épica: { bg: '#F3E8FF', text: '#7E22CE' },
  Legendaria: { bg: '#FEF3C7', text: '#B45309' },
};

export interface EmoteDefinition {
  id: EmoteId;
  label: string;
  emoji: string;
  durationMs: number;
}

export const EMOTES: EmoteDefinition[] = [
  { id: 'dance', label: 'Bailar', emoji: '💃', durationMs: 2000 },
  { id: 'spin', label: 'Girar', emoji: '🌀', durationMs: 800 },
  { id: 'jump', label: 'Saltar', emoji: '🦘', durationMs: 750 },
  { id: 'wave', label: 'Saludar', emoji: '👋', durationMs: 1200 },
  { id: 'party', label: 'Fiesta', emoji: '🎉', durationMs: 1600 },
];

export function getCharacter(id: CharacterId): CharacterDefinition {
  return CHARACTERS.find((character) => character.id === id) ?? CHARACTERS[0];
}

export function isCharacterUnlocked(character: CharacterDefinition, progress: ArcadeProgress): boolean {
  const { current, target } = character.progress(progress);
  return current >= target;
}
