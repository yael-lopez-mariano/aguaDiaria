/**
 * "Botellas brillantes": juego de combinar 3 (o más) botellas de agua del
 * mismo color en línea, contra reloj.
 *
 * Todo lo de este archivo es lógica pura (sin React), así se puede probar
 * y simular aparte. El tablero es una matriz de filas × columnas donde cada
 * casilla tiene una botella (o queda vacía un instante mientras caen las nuevas).
 *
 * Reglas:
 * - Intercambia dos botellas vecinas; solo vale si forma una línea de 3+.
 * - Cada botella eliminada da puntos; las cascadas multiplican los puntos.
 * - Una línea de 4 o más deja en su lugar una botella BRILLANTE del mismo
 *   color. Cuando una brillante se combina, explota y limpia su fila y su columna.
 * - Si no quedan movimientos posibles, el tablero se revuelve solo.
 */

export interface BottleColor {
  name: string;
  /** Agua de la botella. */
  water: string;
  /** Borde y tapa (tono oscuro). */
  dark: string;
  /** Agua de la versión brillante. */
  glow: string;
}

export const BOTTLE_COLORS: BottleColor[] = [
  { name: 'Azul', water: '#2F9BFF', dark: '#0B4F8A', glow: '#9AD7FF' },
  { name: 'Rojo', water: '#F43F5E', dark: '#881337', glow: '#FDA4AF' },
  { name: 'Verde', water: '#22C55E', dark: '#14532D', glow: '#86EFAC' },
  { name: 'Amarillo', water: '#FACC15', dark: '#854D0E', glow: '#FEF08A' },
  { name: 'Morado', water: '#A855F7', dark: '#581C87', glow: '#D8B4FE' },
];

export interface BottleLevel {
  id: number;
  name: string;
  /** Segundos para jugar. */
  seconds: number;
  /** Puntos mínimos para superar el nivel. */
  target: number;
  /** Cuántos colores distintos aparecen. */
  colors: number;
  size: number;
  /** Fondo del nivel: tonos profundos para que el texto blanco y las botellas resalten. */
  gradient: readonly [string, string, string];
}

/**
 * Cada nivel da menos tiempo y pide más puntos; los dos últimos usan un
 * tablero de 8×8. Las metas se calibraron simulando cientos de partidas.
 */
export const BOTTLE_LEVELS: BottleLevel[] = [
  { id: 1, name: 'Manantial', seconds: 90, target: 1500, colors: 5, size: 7, gradient: ['#075985', '#0284C7', '#38BDF8'] },
  { id: 2, name: 'Río', seconds: 80, target: 2200, colors: 5, size: 7, gradient: ['#134E4A', '#0F766E', '#14B8A6'] },
  { id: 3, name: 'Cascada', seconds: 70, target: 2600, colors: 5, size: 7, gradient: ['#312E81', '#4338CA', '#6366F1'] },
  { id: 4, name: 'Lago helado', seconds: 65, target: 3000, colors: 5, size: 8, gradient: ['#164E63', '#0E7490', '#06B6D4'] },
  { id: 5, name: 'Océano', seconds: 55, target: 3300, colors: 5, size: 8, gradient: ['#1E1B4B', '#1E3A8A', '#2563EB'] },
];

export const POINTS_PER_BOTTLE = 10;
export const SHINY_BONUS = 50;

/** Estrellas: 1 al llegar a la meta, 2 con 1.5× la meta y 3 con 2× la meta. */
export function getScoreStars(level: BottleLevel, score: number): number {
  if (score >= level.target * 2) return 3;
  if (score >= level.target * 1.5) return 2;
  if (score >= level.target) return 1;
  return 0;
}

export interface Bottle {
  /** Identificador único: permite animar cada botella mientras se mueve. */
  id: number;
  color: number;
  shiny: boolean;
}

export type Board = (Bottle | null)[][];

export interface Pos {
  row: number;
  col: number;
}

let nextBottleId = 1;

export function makeBottle(color: number, shiny = false): Bottle {
  return { id: nextBottleId++, color, shiny };
}

function randomColor(colors: number, random: () => number) {
  return Math.floor(random() * colors);
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice());
}

export function areNeighbors(a: Pos, b: Pos): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function swapCells(board: Board, a: Pos, b: Pos): Board {
  const next = cloneBoard(board);
  const temp = next[a.row][a.col];
  next[a.row][a.col] = next[b.row][b.col];
  next[b.row][b.col] = temp;
  return next;
}

/** Tablero inicial sin líneas ya formadas y con al menos un movimiento posible. */
export function createBoard(size: number, colors: number, random: () => number = Math.random): Board {
  for (;;) {
    const board: Board = [];
    for (let row = 0; row < size; row++) {
      board.push([]);
      for (let col = 0; col < size; col++) {
        let color: number;
        do {
          color = randomColor(colors, random);
        } while (
          (col >= 2 && board[row][col - 1]?.color === color && board[row][col - 2]?.color === color) ||
          (row >= 2 && board[row - 1][col]?.color === color && board[row - 2][col]?.color === color)
        );
        board[row].push(makeBottle(color));
      }
    }
    if (findPossibleMove(board)) return board;
  }
}

export interface MatchGroup {
  color: number;
  cells: Pos[];
}

/**
 * Busca todas las líneas de 3+ botellas del mismo color. Las líneas que
 * comparten casillas (formas de L o T) se unen en un solo grupo.
 */
export function findMatches(board: Board): MatchGroup[] {
  const size = board.length;
  const runs: Pos[][] = [];

  for (let row = 0; row < size; row++) {
    let start = 0;
    for (let col = 1; col <= size; col++) {
      const same = col < size && board[row][col] && board[row][col]?.color === board[row][start]?.color;
      if (!same) {
        if (col - start >= 3 && board[row][start]) {
          runs.push(Array.from({ length: col - start }, (_, i) => ({ row, col: start + i })));
        }
        start = col;
      }
    }
  }
  for (let col = 0; col < size; col++) {
    let start = 0;
    for (let row = 1; row <= size; row++) {
      const same = row < size && board[row][col] && board[row][col]?.color === board[start][col]?.color;
      if (!same) {
        if (row - start >= 3 && board[start][col]) {
          runs.push(Array.from({ length: row - start }, (_, i) => ({ row: start + i, col })));
        }
        start = row;
      }
    }
  }

  // Une líneas que se cruzan.
  const groups: Pos[][] = [];
  for (const run of runs) {
    const touching = groups.filter((group) => group.some((a) => run.some((b) => a.row === b.row && a.col === b.col)));
    const merged = [...run];
    for (const group of touching) {
      for (const cell of group) {
        if (!merged.some((c) => c.row === cell.row && c.col === cell.col)) merged.push(cell);
      }
      groups.splice(groups.indexOf(group), 1);
    }
    groups.push(merged);
  }

  return groups.map((cells) => ({ color: board[cells[0].row][cells[0].col]!.color, cells }));
}

/** Busca un intercambio que forme una línea (para pistas y para saber si hay que revolver). */
export function findPossibleMove(board: Board): [Pos, Pos] | null {
  const size = board.length;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const a = { row, col };
      for (const b of [{ row, col: col + 1 }, { row: row + 1, col }]) {
        if (b.row >= size || b.col >= size) continue;
        if (findMatches(swapCells(board, a, b)).length > 0) return [a, b];
      }
    }
  }
  return null;
}

/** Revuelve las botellas existentes hasta que no haya líneas hechas y sí haya movimientos. */
export function shuffleBoard(board: Board, random: () => number = Math.random): Board {
  const size = board.length;
  const bottles = board.flat().filter((cell): cell is Bottle => cell !== null);
  for (let attempt = 0; attempt < 200; attempt++) {
    for (let i = bottles.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bottles[i], bottles[j]] = [bottles[j], bottles[i]];
    }
    const next: Board = Array.from({ length: size }, (_, row) => bottles.slice(row * size, row * size + size));
    if (findMatches(next).length === 0 && findPossibleMove(next)) return next;
  }
  // Muy improbable: si no se logró, se crea un tablero nuevo con los mismos colores.
  const colors = Math.max(...bottles.map((bottle) => bottle.color)) + 1;
  return createBoard(size, colors, random);
}

export interface ClearStep {
  /** Casillas que desaparecen en este paso. */
  cleared: Pos[];
  /** Botellas brillantes que explotaron (limpian su fila y su columna). */
  exploded: Pos[];
  /** Botellas brillantes nuevas que se forman (no desaparecen). */
  created: { pos: Pos; bottle: Bottle }[];
  points: number;
  /** Tablero después de quitar y crear botellas, antes de que caigan. */
  board: Board;
}

/**
 * Resuelve las líneas actuales del tablero.
 * `preferred` son las casillas que movió el jugador: si una línea de 4+ las
 * incluye, la botella brillante aparece ahí (como en los clásicos de combinar 3).
 */
export function resolveMatches(board: Board, chain: number, preferred: Pos[] = []): ClearStep | null {
  const groups = findMatches(board);
  if (groups.length === 0) return null;

  const size = board.length;
  const key = (p: Pos) => p.row * size + p.col;
  const toClear = new Map<number, Pos>();
  const created: { pos: Pos; bottle: Bottle }[] = [];
  const createdKeys = new Set<number>();

  for (const group of groups) {
    if (group.cells.length >= 4) {
      const candidates = group.cells.filter((cell) => !board[cell.row][cell.col]?.shiny);
      const spot =
        candidates.find((cell) => preferred.some((p) => p.row === cell.row && p.col === cell.col)) ??
        candidates[Math.floor(candidates.length / 2)];
      if (spot) {
        created.push({ pos: spot, bottle: makeBottle(group.color, true) });
        createdKeys.add(key(spot));
      }
    }
    for (const cell of group.cells) {
      if (!createdKeys.has(key(cell))) toClear.set(key(cell), cell);
    }
  }

  // Las brillantes que se limpian explotan en cruz; pueden encadenar a otras brillantes.
  const exploded: Pos[] = [];
  const queue = [...toClear.values()].filter((cell) => board[cell.row][cell.col]?.shiny);
  const seenExplosions = new Set<number>();
  while (queue.length > 0) {
    const center = queue.shift()!;
    if (seenExplosions.has(key(center))) continue;
    seenExplosions.add(key(center));
    exploded.push(center);
    for (let i = 0; i < size; i++) {
      for (const cell of [{ row: center.row, col: i }, { row: i, col: center.col }]) {
        if (createdKeys.has(key(cell)) || !board[cell.row][cell.col]) continue;
        if (!toClear.has(key(cell))) {
          toClear.set(key(cell), cell);
          if (board[cell.row][cell.col]?.shiny) queue.push(cell);
        }
      }
    }
  }

  const next = cloneBoard(board);
  for (const cell of toClear.values()) next[cell.row][cell.col] = null;
  for (const { pos, bottle } of created) next[pos.row][pos.col] = bottle;

  const multiplier = Math.min(chain, 5);
  const points =
    (toClear.size * POINTS_PER_BOTTLE + created.length * SHINY_BONUS + exploded.length * SHINY_BONUS) * multiplier;

  return { cleared: [...toClear.values()], exploded, created, points, board: next };
}

export interface FallResult {
  board: Board;
  /** Para cada botella nueva, cuántas filas "arriba" del tablero empieza (para animar la caída). */
  spawnOffsets: Record<number, number>;
}

/** Hace caer las botellas a los huecos y rellena desde arriba con botellas nuevas. */
export function applyGravity(board: Board, colors: number, random: () => number = Math.random): FallResult {
  const size = board.length;
  const next: Board = Array.from({ length: size }, () => Array<Bottle | null>(size).fill(null));
  const spawnOffsets: Record<number, number> = {};

  for (let col = 0; col < size; col++) {
    let writeRow = size - 1;
    for (let row = size - 1; row >= 0; row--) {
      const bottle = board[row][col];
      if (bottle) {
        next[writeRow][col] = bottle;
        writeRow--;
      }
    }
    const missing = writeRow + 1;
    for (let row = writeRow; row >= 0; row--) {
      const bottle = makeBottle(randomColor(colors, random));
      next[row][col] = bottle;
      spawnOffsets[bottle.id] = missing;
    }
  }

  return { board: next, spawnOffsets };
}
