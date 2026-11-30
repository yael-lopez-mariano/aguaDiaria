export type TileKind = 'empty' | 'rock' | 'source' | 'house' | 'straight' | 'curve' | 'tee';
export type Direction = 0 | 1 | 2 | 3;

export interface VillageTile {
  kind: TileKind;
  initialRotation: Direction;
  solutionRotation: Direction;
}

export interface VillageLevel {
  id: number;
  name: string;
  subtitle: string;
  gridSize: number;
  /** Mínimo de movimientos para resolverlo (calculado probando todas las combinaciones). */
  parMoves: number;
  accent: string;
  sky: string;
  ground: string;
  tiles: VillageTile[];
}

export interface BoardAnalysis {
  connected: boolean[];
  connectedPorts: Direction[][];
  leaks: Array<{ index: number; direction: Direction }>;
  housesConnected: number;
  houseCount: number;
  isComplete: boolean;
}

const tile = (kind: TileKind, initialRotation: Direction = 0, solutionRotation = initialRotation): VillageTile => ({
  kind,
  initialRotation,
  solutionRotation: solutionRotation as Direction,
});

const empty = () => tile('empty');
const rock = () => tile('rock');
const source = () => tile('source');
const house = (initialRotation: Direction, solutionRotation = initialRotation) =>
  tile('house', initialRotation, solutionRotation);
const straight = (initialRotation: Direction, solutionRotation: Direction) =>
  tile('straight', initialRotation, solutionRotation);
const curve = (initialRotation: Direction, solutionRotation: Direction) =>
  tile('curve', initialRotation, solutionRotation);
const tee = (initialRotation: Direction, solutionRotation: Direction) => tile('tee', initialRotation, solutionRotation);

/**
 * Direcciones: 0 norte, 1 este, 2 sur, 3 oeste.
 * La rotación de cada pieza se guarda como cuartos de vuelta de 90 grados.
 */
export const DIRECTIONS: Direction[] = [0, 1, 2, 3];

export const LEVELS: VillageLevel[] = [
  {
    id: 1,
    name: 'Primera conexión',
    subtitle: 'Lleva el agua hasta una casa',
    gridSize: 4,
    parMoves: 7,
    accent: '#2F9BFF',
    sky: '#DFF6FF',
    ground: '#B7E8C6',
    // Solución: fuente → recta → curva → recta → curva → casa.
    tiles: [
      source(), straight(0, 1), curve(3, 2), empty(),
      empty(), empty(), straight(1, 0), empty(),
      empty(), empty(), curve(2, 0), house(3),
      empty(), empty(), empty(), empty(),
    ],
  },
  {
    id: 2,
    name: 'Camino entre rocas',
    subtitle: 'Rodea los obstáculos del pueblo',
    gridSize: 5,
    parMoves: 9,
    accent: '#0EA5E9',
    sky: '#E0F2FE',
    ground: '#CDE9B5',
    // Solución verificada alrededor de las rocas: fuente → norte → casa.
    tiles: [
      empty(), empty(), curve(0, 1), straight(0, 1), curve(0, 2),
      rock(), rock(), straight(1, 0), empty(), straight(1, 0),
      source(), straight(0, 1), curve(1, 3), rock(), house(0),
      empty(), empty(), rock(), rock(), empty(),
      empty(), empty(), empty(), empty(), empty(),
    ],
  },
  {
    id: 3,
    name: 'Dos casas',
    subtitle: 'Divide el flujo con una tubería en T',
    gridSize: 5,
    parMoves: 11,
    accent: '#14B8A6',
    sky: '#DDFBF7',
    ground: '#BDE7BA',
    // La T del centro alimenta una casa por arriba y otra por abajo.
    tiles: [
      empty(), empty(), curve(0, 1), straight(0, 1), house(3),
      empty(), empty(), straight(1, 0), empty(), empty(),
      source(), straight(0, 1), tee(0, 3), empty(), empty(),
      empty(), empty(), straight(1, 0), empty(), empty(),
      empty(), empty(), curve(2, 0), straight(0, 1), house(3),
    ],
  },
  {
    id: 4,
    name: 'El barrio con fugas',
    subtitle: 'Cierra todos los extremos antes de celebrar',
    gridSize: 5,
    parMoves: 7,
    accent: '#6366F1',
    sky: '#EEF2FF',
    ground: '#C7E9BA',
    // Dos ramificaciones conectan tres casas y no dejan extremos abiertos.
    tiles: [
      empty(), empty(), house(2), empty(), empty(),
      empty(), empty(), straight(1, 0), empty(), empty(),
      source(), straight(0, 1), tee(1, 3), empty(), empty(),
      empty(), empty(), tee(3, 1), straight(0, 1), house(3),
      empty(), empty(), house(0), empty(), empty(),
    ],
  },
  {
    id: 5,
    name: 'El pueblo conectado',
    subtitle: 'Tres casas, varias bifurcaciones y una gran celebración',
    gridSize: 6,
    parMoves: 16,
    accent: '#8B5CF6',
    sky: '#F3E8FF',
    ground: '#CDEBBF',
    // Solución verificada: dos T llevan agua a tres casas.
    tiles: [
      empty(), empty(), curve(0, 1), straight(0, 1), house(3), empty(),
      empty(), empty(), straight(1, 0), empty(), curve(3, 1), house(3),
      source(), straight(0, 1), tee(2, 0), straight(0, 1), tee(1, 3), empty(),
      empty(), empty(), empty(), empty(), straight(1, 0), empty(),
      empty(), empty(), house(1), straight(0, 1), curve(0, 3), empty(),
      empty(), empty(), empty(), empty(), empty(), empty(),
    ],
  },
];

export function normalizeRotation(rotation: number): Direction {
  return ((rotation % 4) + 4) % 4 as Direction;
}

export function isRotatable(kind: TileKind): boolean {
  return kind === 'straight' || kind === 'curve' || kind === 'tee';
}

export function getPorts(tileData: VillageTile, rotation?: number): Direction[] {
  const r = normalizeRotation(rotation ?? tileData.solutionRotation);
  switch (tileData.kind) {
    case 'source':
      return [1];
    case 'house':
      return [r];
    case 'straight':
      return r % 2 === 0 ? [0, 2] : [1, 3];
    case 'curve':
      return [r, normalizeRotation(r + 1)];
    case 'tee':
      return [r, normalizeRotation(r + 1), normalizeRotation(r + 3)];
    default:
      return [];
  }
}

function neighborIndex(index: number, direction: Direction, gridSize: number): number | null {
  const row = Math.floor(index / gridSize);
  const column = index % gridSize;
  if (direction === 0 && row > 0) return index - gridSize;
  if (direction === 1 && column < gridSize - 1) return index + 1;
  if (direction === 2 && row < gridSize - 1) return index + gridSize;
  if (direction === 3 && column > 0) return index - 1;
  return null;
}

function opposite(direction: Direction): Direction {
  return normalizeRotation(direction + 2);
}

export function analyzeBoard(level: VillageLevel, rotations: number[]): BoardAnalysis {
  const connected = Array(level.tiles.length).fill(false) as boolean[];
  const connectedPorts = level.tiles.map(() => [] as Direction[]);
  const leaks: Array<{ index: number; direction: Direction }> = [];
  const sourceIndex = level.tiles.findIndex((candidate) => candidate.kind === 'source');
  const queue: number[] = sourceIndex >= 0 ? [sourceIndex] : [];

  if (sourceIndex >= 0) connected[sourceIndex] = true;

  while (queue.length > 0) {
    const index = queue.shift() as number;
    const tileData = level.tiles[index];
    const ports = getPorts(tileData, rotations[index]);

    for (const direction of ports) {
      const nextIndex = neighborIndex(index, direction, level.gridSize);
      const nextPorts = nextIndex === null ? [] : getPorts(level.tiles[nextIndex], rotations[nextIndex]);
      const fits = nextIndex !== null && nextPorts.includes(opposite(direction));

      if (!fits) {
        leaks.push({ index, direction });
        continue;
      }

      connectedPorts[index].push(direction);
      if (!connected[nextIndex as number]) {
        connected[nextIndex as number] = true;
        queue.push(nextIndex as number);
      }
    }
  }

  const houseCount = level.tiles.filter((candidate) => candidate.kind === 'house').length;
  const housesConnected = level.tiles.reduce(
    (count, candidate, index) => count + (candidate.kind === 'house' && connected[index] ? 1 : 0),
    0,
  );

  return {
    connected,
    connectedPorts,
    leaks,
    housesConnected,
    houseCount,
    isComplete: housesConnected === houseCount && leaks.length === 0,
  };
}

/** Se ejecuta también como contrato de diseño: cada nivel debe tener una solución sin fugas. */
export function hasVerifiedSolution(level: VillageLevel): boolean {
  // Las piezas fijas (fuente, casas, rocas) no se pueden girar: se comprueban
  // con su rotación inicial, que es la que el jugador verá siempre.
  const playableRotations = level.tiles.map((candidate) =>
    isRotatable(candidate.kind) ? candidate.solutionRotation : candidate.initialRotation,
  );
  return analyzeBoard(level, playableRotations).isComplete;
}

/**
 * Estrellas según los movimientos: 3 si se iguala el mínimo (con un pequeño
 * margen), 2 si se usa hasta el doble y 1 por completar el nivel.
 */
export function getMoveStars(level: VillageLevel, moves: number): 1 | 2 | 3 {
  if (moves <= level.parMoves + 2) return 3;
  if (moves <= level.parMoves * 2) return 2;
  return 1;
}

export const ALL_LEVELS_HAVE_VERIFIED_SOLUTIONS = LEVELS.every(hasVerifiedSolution);

