/**
 * "Botellas brillantes": juego de combinar 3 (o más) botellas de agua del
 * mismo color en línea, contra reloj.
 *
 * Todo lo de este archivo es lógica pura (sin React), así se puede probar
 * y simular aparte. El tablero es una matriz de filas × columnas donde cada
 * casilla tiene una botella (o queda vacía un instante mientras caen las nuevas).
 *
 * Reglas:
 * - Intercambia dos piezas vecinas; solo vale si forma una línea de 3+
 *   (o si usas un dulce especial, ver abajo).
 * - Cada pieza eliminada da puntos; las cascadas multiplican los puntos.
 * - Las combinaciones grandes dejan un DULCE ESPECIAL en su lugar:
 *   · 4 en línea → Paleta del mismo color: al combinarse limpia toda su
 *     fila (si se formó en horizontal) o su columna (si fue en vertical).
 *   · Forma de L o T → Bombón del mismo color: explota y limpia un 3×3.
 *   · 5 en línea → Gomita arcoíris (sin color): intercámbiala con cualquier
 *     pieza para borrar todas las de ese color.
 * - Intercambiar dos dulces especiales entre sí los activa a los dos.
 * - Los dulces alcanzados por otra explosión también se activan (cadena).
 * - Si no quedan movimientos posibles, el tablero se revuelve solo.
 */

export interface BottleColor {
  name: string;
  /** Agua de la botella. */
  water: string;
  /** Borde y tapa (tono oscuro). */
  dark: string;
  /** Tono claro (reflejos y dulces). */
  glow: string;
}

export const BOTTLE_COLORS: BottleColor[] = [
  { name: 'Azul', water: '#2F9BFF', dark: '#0B4F8A', glow: '#9AD7FF' },
  { name: 'Rojo', water: '#F43F5E', dark: '#881337', glow: '#FDA4AF' },
  { name: 'Verde', water: '#22C55E', dark: '#14532D', glow: '#86EFAC' },
  { name: 'Amarillo', water: '#FACC15', dark: '#854D0E', glow: '#FEF08A' },
  { name: 'Morado', water: '#A855F7', dark: '#581C87', glow: '#D8B4FE' },
];

/** Dulces especiales que se forman con combinaciones grandes. */
export type SpecialKind = 'lollipopRow' | 'lollipopCol' | 'bonbon' | 'rainbow';

/** La gomita arcoíris no tiene color: nunca forma líneas por sí sola. */
export const RAINBOW_COLOR = -1;

export const SPECIAL_INFO: Record<SpecialKind, { name: string; effect: string }> = {
  lollipopRow: { name: 'Paleta', effect: 'limpia su fila' },
  lollipopCol: { name: 'Paleta', effect: 'limpia su columna' },
  bonbon: { name: 'Bombón', effect: 'explota en 3×3' },
  rainbow: { name: 'Gomita arcoíris', effect: 'borra un color completo' },
};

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
 * Diez niveles cada vez más difíciles: los primeros cinco recortan el
 * tiempo y los últimos cinco dan un poco más de tiempo pero piden muchos más
 * puntos. Las metas se calibraron simulando cientos de partidas.
 */
export const BOTTLE_LEVELS: BottleLevel[] = [
  { id: 1, name: 'Manantial', seconds: 90, target: 2000, colors: 5, size: 7, gradient: ['#075985', '#0284C7', '#38BDF8'] },
  { id: 2, name: 'Río', seconds: 80, target: 2400, colors: 5, size: 7, gradient: ['#134E4A', '#0F766E', '#14B8A6'] },
  { id: 3, name: 'Cascada', seconds: 70, target: 2500, colors: 5, size: 7, gradient: ['#312E81', '#4338CA', '#6366F1'] },
  { id: 4, name: 'Lago helado', seconds: 65, target: 2900, colors: 5, size: 8, gradient: ['#164E63', '#0E7490', '#06B6D4'] },
  { id: 5, name: 'Océano', seconds: 55, target: 3000, colors: 5, size: 8, gradient: ['#1E1B4B', '#1E3A8A', '#2563EB'] },
  { id: 6, name: 'Arrecife', seconds: 90, target: 4600, colors: 5, size: 8, gradient: ['#831843', '#BE185D', '#F472B6'] },
  { id: 7, name: 'Lluvia de verano', seconds: 95, target: 5100, colors: 5, size: 8, gradient: ['#14532D', '#15803D', '#4ADE80'] },
  { id: 8, name: 'Glaciar', seconds: 90, target: 5300, colors: 5, size: 8, gradient: ['#0C4A6E', '#0369A1', '#7DD3FC'] },
  { id: 9, name: 'Tormenta', seconds: 85, target: 5300, colors: 5, size: 8, gradient: ['#1F2937', '#374151', '#6B7280'] },
  { id: 10, name: 'Abismo', seconds: 80, target: 5400, colors: 5, size: 8, gradient: ['#020617', '#1E1B4B', '#4C1D95'] },
];

export const POINTS_PER_BOTTLE = 10;
/** Puntos extra por formar o activar un dulce especial. */
export const SPECIAL_BONUS = 50;

/** Estrellas: 1 al llegar a la meta, 2 con 1.5× la meta y 3 con 2× la meta. */
export function getScoreStars(level: BottleLevel, score: number): number {
  if (score >= level.target * 2) return 3;
  if (score >= level.target * 1.5) return 2;
  if (score >= level.target) return 1;
  return 0;
}

export interface Bottle {
  /** Identificador único: permite animar cada pieza mientras se mueve. */
  id: number;
  /** Índice en BOTTLE_COLORS, o RAINBOW_COLOR para la gomita arcoíris. */
  color: number;
  special: SpecialKind | null;
}

export type Board = (Bottle | null)[][];

export interface Pos {
  row: number;
  col: number;
}

let nextBottleId = 1;

export function makeBottle(color: number, special: SpecialKind | null = null): Bottle {
  return { id: nextBottleId++, color: special === 'rainbow' ? RAINBOW_COLOR : color, special };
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

/** Color con el que una casilla forma líneas (la gomita arcoíris y los huecos no forman). */
function matchColor(cell: Bottle | null): number | null {
  return cell && cell.special !== 'rainbow' ? cell.color : null;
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

interface Run {
  cells: Pos[];
  horizontal: boolean;
}

export interface MatchGroup {
  color: number;
  cells: Pos[];
  /** Líneas que forman el grupo (para saber qué dulce especial crear). */
  runs: Run[];
}

/**
 * Busca todas las líneas de 3+ piezas del mismo color. Las líneas que
 * comparten casillas (formas de L o T) se unen en un solo grupo.
 */
export function findMatches(board: Board): MatchGroup[] {
  const size = board.length;
  const runs: Run[] = [];

  for (let row = 0; row < size; row++) {
    let start = 0;
    for (let col = 1; col <= size; col++) {
      const color = matchColor(board[row][start]);
      const same = col < size && color !== null && matchColor(board[row][col]) === color;
      if (!same) {
        if (col - start >= 3 && color !== null) {
          runs.push({ horizontal: true, cells: Array.from({ length: col - start }, (_, i) => ({ row, col: start + i })) });
        }
        start = col;
      }
    }
  }
  for (let col = 0; col < size; col++) {
    let start = 0;
    for (let row = 1; row <= size; row++) {
      const color = matchColor(board[start][col]);
      const same = row < size && color !== null && matchColor(board[row][col]) === color;
      if (!same) {
        if (row - start >= 3 && color !== null) {
          runs.push({ horizontal: false, cells: Array.from({ length: row - start }, (_, i) => ({ row: start + i, col })) });
        }
        start = row;
      }
    }
  }

  // Une líneas que se cruzan.
  const groups: { cells: Pos[]; runs: Run[] }[] = [];
  const same = (a: Pos, b: Pos) => a.row === b.row && a.col === b.col;
  for (const run of runs) {
    const touching = groups.filter((group) => group.cells.some((a) => run.cells.some((b) => same(a, b))));
    const merged = { cells: [...run.cells], runs: [run] };
    for (const group of touching) {
      for (const cell of group.cells) {
        if (!merged.cells.some((c) => same(c, cell))) merged.cells.push(cell);
      }
      merged.runs.push(...group.runs);
      groups.splice(groups.indexOf(group), 1);
    }
    groups.push(merged);
  }

  return groups.map((group) => ({
    color: board[group.cells[0].row][group.cells[0].col]!.color,
    cells: group.cells,
    runs: group.runs,
  }));
}

/** Qué dulce deja un grupo: 5 en línea → arcoíris, L/T → bombón, 4 en línea → paleta. */
function specialForGroup(group: MatchGroup): SpecialKind | null {
  const longest = Math.max(...group.runs.map((run) => run.cells.length));
  if (longest >= 5) return 'rainbow';
  const hasHorizontal = group.runs.some((run) => run.horizontal);
  const hasVertical = group.runs.some((run) => !run.horizontal);
  if (hasHorizontal && hasVertical) return 'bonbon';
  if (longest === 4) return group.runs[0].horizontal ? 'lollipopRow' : 'lollipopCol';
  return null;
}

/** Un intercambio activa dulces sin necesidad de línea si usa la gomita o junta dos especiales. */
function isSpecialSwap(board: Board, a: Pos, b: Pos): boolean {
  const pa = board[a.row][a.col];
  const pb = board[b.row][b.col];
  if (!pa || !pb) return false;
  return pa.special === 'rainbow' || pb.special === 'rainbow' || (pa.special !== null && pb.special !== null);
}

/** ¿Este intercambio es una jugada válida? */
export function isValidSwap(board: Board, a: Pos, b: Pos): boolean {
  const swapped = swapCells(board, a, b);
  return isSpecialSwap(swapped, a, b) || findMatches(swapped).length > 0;
}

/** Busca un intercambio válido (para pistas y para saber si hay que revolver). */
export function findPossibleMove(board: Board): [Pos, Pos] | null {
  const size = board.length;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const a = { row, col };
      for (const b of [{ row, col: col + 1 }, { row: row + 1, col }]) {
        if (b.row >= size || b.col >= size) continue;
        if (isValidSwap(board, a, b)) return [a, b];
      }
    }
  }
  return null;
}

/** Revuelve las piezas existentes hasta que no haya líneas hechas y sí haya movimientos. */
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
  return createBoard(size, Math.max(colors, 3), random);
}

export interface ActivatedSpecial {
  pos: Pos;
  kind: SpecialKind;
}

export interface ClearStep {
  /** Casillas que desaparecen en este paso. */
  cleared: Pos[];
  /** Dulces especiales que se activaron. */
  activated: ActivatedSpecial[];
  /** Dulces nuevos que se forman (no desaparecen). */
  created: { pos: Pos; bottle: Bottle }[];
  points: number;
  /** Tablero después de quitar y crear piezas, antes de que caigan. */
  board: Board;
}

/** Color más común del tablero (lo que borra una gomita alcanzada por una explosión). */
function mostCommonColor(board: Board): number {
  const counts = new Map<number, number>();
  for (const cell of board.flat()) {
    const color = matchColor(cell);
    if (color !== null) counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  let best = 0;
  let bestCount = -1;
  counts.forEach((count, color) => {
    if (count > bestCount) {
      best = color;
      bestCount = count;
    }
  });
  return best;
}

/**
 * Quita las casillas indicadas y activa en cadena los dulces que haya entre
 * ellas. `rainbowTargets` dice qué color borra cada gomita (si no se indica,
 * borra el color más común).
 */
function clearWithSpecials(
  board: Board,
  initial: Pos[],
  created: { pos: Pos; bottle: Bottle }[],
  chain: number,
  rainbowTargets: Map<number, number> = new Map(),
): ClearStep {
  const size = board.length;
  const key = (p: Pos) => p.row * size + p.col;
  const createdKeys = new Set(created.map(({ pos }) => key(pos)));
  const toClear = new Map<number, Pos>();
  const queue: Pos[] = [];

  const add = (cell: Pos) => {
    if (cell.row < 0 || cell.col < 0 || cell.row >= size || cell.col >= size) return;
    const k = key(cell);
    if (createdKeys.has(k) || toClear.has(k) || !board[cell.row][cell.col]) return;
    toClear.set(k, cell);
    if (board[cell.row][cell.col]?.special) queue.push(cell);
  };
  initial.forEach(add);

  const activated: ActivatedSpecial[] = [];
  while (queue.length > 0) {
    const center = queue.shift()!;
    const kind = board[center.row][center.col]!.special!;
    activated.push({ pos: center, kind });
    if (kind === 'lollipopRow') {
      for (let col = 0; col < size; col++) add({ row: center.row, col });
    } else if (kind === 'lollipopCol') {
      for (let row = 0; row < size; row++) add({ row, col: center.col });
    } else if (kind === 'bonbon') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add({ row: center.row + dr, col: center.col + dc });
    } else {
      const target = rainbowTargets.get(key(center)) ?? mostCommonColor(board);
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (matchColor(board[row][col]) === target) add({ row, col });
        }
      }
    }
  }

  const next = cloneBoard(board);
  for (const cell of toClear.values()) next[cell.row][cell.col] = null;
  for (const { pos, bottle } of created) next[pos.row][pos.col] = bottle;

  const multiplier = Math.min(chain, 5);
  const points =
    (toClear.size * POINTS_PER_BOTTLE + (created.length + activated.length) * SPECIAL_BONUS) * multiplier;

  return { cleared: [...toClear.values()], activated, created, points, board: next };
}

/**
 * Si el intercambio usó la gomita arcoíris o juntó dos dulces, los activa.
 * `board` es el tablero YA intercambiado. Devuelve null si fue un intercambio normal.
 */
export function resolveSpecialSwap(board: Board, a: Pos, b: Pos): ClearStep | null {
  if (!isSpecialSwap(board, a, b)) return null;
  const size = board.length;
  const pa = board[a.row][a.col]!;
  const pb = board[b.row][b.col]!;
  const targets = new Map<number, number>();

  if (pa.special === 'rainbow' && pb.special === 'rainbow') {
    // Dos gomitas juntas: ¡se limpia todo el tablero!
    const all: Pos[] = [];
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) all.push({ row, col });
    return clearWithSpecials(board, all, [], 1);
  }
  if (pa.special === 'rainbow') targets.set(a.row * size + a.col, pb.color);
  if (pb.special === 'rainbow') targets.set(b.row * size + b.col, pa.color);
  return clearWithSpecials(board, [a, b], [], 1, targets);
}

/**
 * Resuelve las líneas actuales del tablero.
 * `preferred` son las casillas que movió el jugador: si una combinación
 * grande las incluye, el dulce aparece ahí (si no, en medio de la línea).
 */
export function resolveMatches(board: Board, chain: number, preferred: Pos[] = []): ClearStep | null {
  const groups = findMatches(board);
  if (groups.length === 0) return null;

  const created: { pos: Pos; bottle: Bottle }[] = [];
  const initial: Pos[] = [];

  for (const group of groups) {
    const special = specialForGroup(group);
    let spot: Pos | undefined;
    if (special) {
      // El dulce nuevo no puede ocupar el lugar de otro dulce (ese se activa).
      const candidates = group.cells.filter((cell) => !board[cell.row][cell.col]?.special);
      spot =
        candidates.find((cell) => preferred.some((p) => p.row === cell.row && p.col === cell.col)) ??
        candidates[Math.floor(candidates.length / 2)];
      if (spot) created.push({ pos: spot, bottle: makeBottle(group.color, special) });
    }
    for (const cell of group.cells) {
      if (!spot || cell.row !== spot.row || cell.col !== spot.col) initial.push(cell);
    }
  }

  return clearWithSpecials(board, initial, created, chain);
}

export interface FallResult {
  board: Board;
  /** Para cada pieza nueva, cuántas filas "arriba" del tablero empieza (para animar la caída). */
  spawnOffsets: Record<number, number>;
}

/** Hace caer las piezas a los huecos y rellena desde arriba con botellas nuevas. */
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
