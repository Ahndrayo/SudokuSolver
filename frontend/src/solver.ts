export type SolutionStatus = 'none' | 'one' | 'multiple';

export type BoardAnalysis = {
  status: SolutionStatus;
  solution: number[] | null;
};

const SIZE = 9;
const ALL_DIGITS_MASK = 0b1111111110; // bits 1..9

function boxIndex(row: number, col: number): number {
  return Math.floor(row / 3) * 3 + Math.floor(col / 3);
}

/**
 * Analyzes a 9x9 Sudoku board (81-element array, 0 for empty, 1..9 for clues)
 * and determines whether it has 0, 1, or multiple solutions.
 * Returns the first valid solution found when at least one exists.
 */
export function analyzeBoard(clues: number[]): BoardAnalysis {
  if (clues.length !== SIZE * SIZE) {
    return { status: 'none', solution: null };
  }

  const rowMask = new Int32Array(SIZE);
  const colMask = new Int32Array(SIZE);
  const boxMask = new Int32Array(SIZE);
  const board = new Int32Array(SIZE * SIZE);

  for (let i = 0; i < SIZE * SIZE; i++) {
    const val = clues[i];
    if (val === 0) continue;
    if (val < 1 || val > 9 || !Number.isInteger(val)) {
      return { status: 'none', solution: null };
    }
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    const b = boxIndex(r, c);
    const bit = 1 << val;

    if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
      return { status: 'none', solution: null };
    }
    rowMask[r] |= bit;
    colMask[c] |= bit;
    boxMask[b] |= bit;
    board[i] = val;
  }

  let count = 0;
  let firstSolution: number[] | null = null;

  function search(): void {
    if (count >= 2) return;

    // MRV: find empty cell with fewest candidates
    let bestIdx = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let i = 0; i < SIZE * SIZE; i++) {
      if (board[i] !== 0) continue;
      const r = Math.floor(i / SIZE);
      const c = i % SIZE;
      const b = boxIndex(r, c);
      const used = rowMask[r] | colMask[c] | boxMask[b];
      const avail = ALL_DIGITS_MASK & ~used;
      if (avail === 0) return; // dead end

      // popcount for bits 1..9
      let n = 0;
      let m = avail;
      while (m) {
        m &= m - 1;
        n++;
      }
      if (n < bestCount) {
        bestCount = n;
        bestIdx = i;
        bestMask = avail;
        if (n === 1) break;
      }
    }

    if (bestIdx === -1) {
      count++;
      if (!firstSolution) {
        firstSolution = Array.from(board);
      }
      return;
    }

    const r = Math.floor(bestIdx / SIZE);
    const c = bestIdx % SIZE;
    const b = boxIndex(r, c);

    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      if ((bestMask & bit) === 0) continue;

      board[bestIdx] = d;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;

      search();

      board[bestIdx] = 0;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;

      if (count >= 2) return;
    }
  }

  search();

  if (count === 0) return { status: 'none', solution: null };
  if (count === 1) return { status: 'one', solution: firstSolution };
  return { status: 'multiple', solution: firstSolution };
}

/**
 * Checks whether a completed 9x9 board obeys all Sudoku rules and preserves
 * all given clues.
 */
export function isValidCompletedBoard(values: number[], clues: number[]): boolean {
  if (values.length !== SIZE * SIZE || clues.length !== SIZE * SIZE) {
    return false;
  }

  const rowMask = new Int32Array(SIZE);
  const colMask = new Int32Array(SIZE);
  const boxMask = new Int32Array(SIZE);

  for (let i = 0; i < SIZE * SIZE; i++) {
    const val = values[i];
    if (val < 1 || val > 9 || !Number.isInteger(val)) return false;
    if (clues[i] > 0 && val !== clues[i]) return false;

    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    const b = boxIndex(r, c);
    const bit = 1 << val;

    if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
      return false;
    }
    rowMask[r] |= bit;
    colMask[c] |= bit;
    boxMask[b] |= bit;
  }

  return true;
}
