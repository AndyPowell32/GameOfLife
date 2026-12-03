export const GRID_COLS = 64;
export const GRID_ROWS = 44;

export interface PatternPreset {
  id: string;
  name: string;
  category: 'Spaceship' | 'Oscillator' | 'Gun' | 'Methuselah';
  /** Intrinsic period in generations, or null for non-periodic methuselahs */
  period: number | null;
  summary: string;
  /** [col, row] offsets relative to pattern top-left */
  cells: ReadonlyArray<readonly [number, number]>;
}

export const PATTERN_PRESETS: ReadonlyArray<PatternPreset> = [
  {
    id: 'gosper-gun',
    name: 'Gosper Glider Gun',
    category: 'Gun',
    period: 30,
    summary: 'Fires a continuous stream of gliders every 30 generations.',
    cells: [
      [24, 0],
      [22, 1], [24, 1],
      [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
      [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
      [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4],
      [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
      [10, 6], [16, 6], [24, 6],
      [11, 7], [15, 7],
      [12, 8], [13, 8],
    ],
  },
  {
    id: 'pulsar',
    name: 'Pulsar',
    category: 'Oscillator',
    period: 3,
    summary: 'Symmetric period-3 oscillator with 48 initial cells.',
    cells: [
      // Horizontal bars
      [2, 0], [3, 0], [4, 0], [8, 0], [9, 0], [10, 0],
      [2, 5], [3, 5], [4, 5], [8, 5], [9, 5], [10, 5],
      [2, 7], [3, 7], [4, 7], [8, 7], [9, 7], [10, 7],
      [2, 12], [3, 12], [4, 12], [8, 12], [9, 12], [10, 12],
      // Vertical bars
      [0, 2], [0, 3], [0, 4], [0, 8], [0, 9], [0, 10],
      [5, 2], [5, 3], [5, 4], [5, 8], [5, 9], [5, 10],
      [7, 2], [7, 3], [7, 4], [7, 8], [7, 9], [7, 10],
      [12, 2], [12, 3], [12, 4], [12, 8], [12, 9], [12, 10],
    ],
  },
  {
    id: 'glider',
    name: 'Glider',
    category: 'Spaceship',
    period: 4,
    summary: 'Smallest spaceship; travels diagonally across the grid.',
    cells: [
      [1, 0],
      [2, 1],
      [0, 2], [1, 2], [2, 2],
    ],
  },
  {
    id: 'lwss',
    name: 'Lightweight Spaceship',
    category: 'Spaceship',
    period: 4,
    summary: 'Moves horizontally by two cells every four generations.',
    cells: [
      [1, 0], [4, 0],
      [0, 1],
      [0, 2], [4, 2],
      [0, 3], [1, 3], [2, 3], [3, 3],
    ],
  },
  {
    id: 'r-pentomino',
    name: 'R-Pentomino',
    category: 'Methuselah',
    period: null,
    summary: 'Five cells that evolve chaotically for over 1,100 generations.',
    cells: [
      [1, 0], [2, 0],
      [0, 1], [1, 1],
      [1, 2],
    ],
  },
  {
    id: 'pentadecathlon',
    name: 'Pentadecathlon',
    category: 'Oscillator',
    period: 15,
    summary: 'A 10-cell row that settles into a period-15 oscillator.',
    cells: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0],
      [5, 0], [6, 0], [7, 0], [8, 0], [9, 0],
    ],
  },
  {
    id: 'acorn',
    name: 'Acorn',
    category: 'Methuselah',
    period: null,
    summary: 'Seven cells that expand into hundreds before stabilizing.',
    cells: [
      [1, 0],
      [3, 1],
      [0, 2], [1, 2], [4, 2], [5, 2], [6, 2],
    ],
  },
  {
    id: 'caterer',
    name: 'Caterer',
    category: 'Oscillator',
    period: 3,
    summary: 'Compact 12-cell period-3 oscillator discovered in 1989.',
    cells: [
      [2, 0],
      [0, 1], [4, 1], [5, 1], [6, 1], [7, 1],
      [0, 2], [4, 2],
      [0, 3],
      [3, 4],
      [1, 5], [2, 5],
    ],
  },
];

export function createEmptyGrid(cols = GRID_COLS, rows = GRID_ROWS): Uint8Array {
  return new Uint8Array(cols * rows);
}

export function createRandomGrid(
  density = 0.26,
  cols = GRID_COLS,
  rows = GRID_ROWS
): Uint8Array {
  const grid = new Uint8Array(cols * rows);
  for (let i = 0; i < grid.length; i++) {
    grid[i] = Math.random() < density ? 1 : 0;
  }
  return grid;
}

export function createGridFromPreset(
  preset: PatternPreset,
  cols = GRID_COLS,
  rows = GRID_ROWS
): Uint8Array {
  const grid = new Uint8Array(cols * rows);
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of preset.cells) {
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  // Offset slightly left/up for Gosper Gun so gliders have space to travel down-right
  const offsetX =
    preset.id === 'gosper-gun'
      ? Math.max(2, Math.floor((cols - (maxX + 1)) / 3))
      : Math.floor((cols - (maxX + 1)) / 2);
  const offsetY =
    preset.id === 'gosper-gun'
      ? Math.max(2, Math.floor((rows - (maxY + 1)) / 4))
      : Math.floor((rows - (maxY + 1)) / 2);

  for (const [x, y] of preset.cells) {
    const gx = offsetX + x;
    const gy = offsetY + y;
    if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
      grid[gy * cols + gx] = 1;
    }
  }
  return grid;
}

export interface CycleInfo {
  period: number;
  cycleStartGen: number;
  detectedAtGen: number;
  isExtinct: boolean;
}

/**
 * Serializes binary cell occupancy (alive vs dead, ignoring cell age) into
 * a compact 16-bit-per-char string for exact O(1) cycle detection.
 */
export function serializeBoardState(grid: Uint8Array): string {
  const len = grid.length;
  let key = '';
  for (let i = 0; i < len; i += 16) {
    let mask = 0;
    const limit = Math.min(16, len - i);
    for (let b = 0; b < limit; b++) {
      if (grid[i + b] > 0) {
        mask |= 1 << b;
      }
    }
    key += String.fromCharCode(mask);
  }
  return key;
}

export function countAliveCells(grid: Uint8Array): number {
  let count = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] > 0) count++;
  }
  return count;
}

/**
 * Computes the next generation using Conway's B3/S23 rule.
 * Returns both the new grid and the live cell count in a single pass.
 */
export function stepGrid(
  current: Uint8Array,
  wrapEdges: boolean,
  cols = GRID_COLS,
  rows = GRID_ROWS
): { next: Uint8Array; population: number } {
  const next = new Uint8Array(cols * rows);
  let population = 0;

  for (let y = 0; y < rows; y++) {
    const rowOffset = y * cols;
    for (let x = 0; x < cols; x++) {
      let neighbors = 0;

      for (let dy = -1; dy <= 1; dy++) {
        let ny = y + dy;
        if (wrapEdges) {
          if (ny < 0) ny += rows;
          else if (ny >= rows) ny -= rows;
        } else if (ny < 0 || ny >= rows) {
          continue;
        }

        const nRowOffset = ny * cols;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          let nx = x + dx;
          if (wrapEdges) {
            if (nx < 0) nx += cols;
            else if (nx >= cols) nx -= cols;
          } else if (nx < 0 || nx >= cols) {
            continue;
          }

          if (current[nRowOffset + nx] > 0) {
            neighbors++;
          }
        }
      }

      const idx = rowOffset + x;
      const age = current[idx];
      if (age > 0) {
        if (neighbors === 2 || neighbors === 3) {
          next[idx] = age < 255 ? age + 1 : 255;
          population++;
        }
      } else if (neighbors === 3) {
        next[idx] = 1;
        population++;
      }
    }
  }

  return { next, population };
}
