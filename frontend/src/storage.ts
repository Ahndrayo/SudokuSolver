export type Puzzle = {
  id: string;
  difficulty: string;
  clues: string[];
  solution: string[];
};

export type GameInProgress = {
  puzzle: Puzzle;
  entries: number[];
  marks: number[][];
  elapsedSeconds: number;
};

export type PuzzleHistory = Record<string, string[]>;

const GAME_STORAGE_KEY = 'sudoku:game-in-progress';
const HISTORY_STORAGE_KEY = 'sudoku:puzzle-history';
const CUSTOM_PUZZLES_STORAGE_KEY = 'sudoku:custom-puzzles';

export function loadCustomPuzzles(): Puzzle[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PUZZLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPuzzle(puzzle: Puzzle): Puzzle[] {
  const existing = loadCustomPuzzles();
  const next = [...existing, puzzle];
  try {
    window.localStorage.setItem(CUSTOM_PUZZLES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or access errors.
  }
  return next;
}

export function loadGameInProgress(): GameInProgress | null {
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameInProgress;
    if (!parsed?.puzzle?.clues || !Array.isArray(parsed.entries) || !Array.isArray(parsed.marks)) {
      return null;
    }
    return {
      puzzle: parsed.puzzle,
      entries: parsed.entries,
      marks: parsed.marks,
      elapsedSeconds: typeof parsed.elapsedSeconds === 'number' ? parsed.elapsedSeconds : 0,
    };
  } catch {
    return null;
  }
}

export function saveGameInProgress(game: GameInProgress | null): void {
  try {
    if (!game) {
      window.localStorage.removeItem(GAME_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(game));
  } catch {
    // Ignore storage quota or access errors.
  }
}

export function loadPuzzleHistory(): PuzzleHistory {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePuzzleHistory(history: PuzzleHistory): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota or access errors.
  }
}

export function selectPuzzleFromPool(
  pool: Puzzle[],
  difficulty: string,
  history: PuzzleHistory,
): Puzzle | null {
  const candidates = pool.filter((puzzle) => puzzle.difficulty === difficulty);
  if (candidates.length === 0) return null;

  const seen = history[difficulty] ?? [];
  const unseen = candidates.find((puzzle) => !seen.includes(puzzle.id));
  if (unseen) return unseen;

  let best = candidates[0];
  let bestIndex = seen.indexOf(best.id);
  for (const candidate of candidates.slice(1)) {
    const index = seen.indexOf(candidate.id);
    if (index < bestIndex) {
      best = candidate;
      bestIndex = index;
    }
  }
  return best;
}

export function recordOpenedPuzzle(
  difficulty: string,
  puzzleId: string,
  history: PuzzleHistory,
): PuzzleHistory {
  const existing = history[difficulty] ?? [];
  const next = [...existing.filter((id) => id !== puzzleId), puzzleId];
  return { ...history, [difficulty]: next };
}

export function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
