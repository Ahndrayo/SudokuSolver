import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatElapsedTime,
  recordOpenedPuzzle,
  selectPuzzleFromPool,
  type Puzzle,
  type PuzzleHistory,
// @ts-expect-error Node --experimental-strip-types requires .ts extension
} from '../src/storage.ts';

function makePuzzle(id: string, difficulty = 'Easy'): Puzzle {
  return {
    id,
    difficulty,
    clues: ['0'.repeat(9)],
    solution: ['1'.repeat(9)],
  };
}

test('prefers unseen puzzles for the selected difficulty', () => {
  const pool = [makePuzzle('easy-1'), makePuzzle('easy-2'), makePuzzle('medium-1', 'Medium')];
  let history: PuzzleHistory = {};

  const first = selectPuzzleFromPool(pool, 'Easy', history);
  assert.equal(first?.id, 'easy-1');
  history = recordOpenedPuzzle('Easy', first!.id, history);

  const second = selectPuzzleFromPool(pool, 'Easy', history);
  assert.equal(second?.id, 'easy-2');
});

test('falls back to least recently opened puzzle once all available IDs are seen', () => {
  const pool = [makePuzzle('easy-1'), makePuzzle('easy-2'), makePuzzle('easy-3')];
  let history: PuzzleHistory = {};

  history = recordOpenedPuzzle('Easy', 'easy-1', history);
  history = recordOpenedPuzzle('Easy', 'easy-2', history);
  history = recordOpenedPuzzle('Easy', 'easy-3', history);

  const next = selectPuzzleFromPool(pool, 'Easy', history);
  assert.equal(next?.id, 'easy-1');

  history = recordOpenedPuzzle('Easy', next!.id, history);
  const after = selectPuzzleFromPool(pool, 'Easy', history);
  assert.equal(after?.id, 'easy-2');
});

test('after a batch refresh, retained IDs stay seen and new IDs are selected as unseen', () => {
  let history: PuzzleHistory = {};
  history = recordOpenedPuzzle('Easy', 'easy-1', history);
  history = recordOpenedPuzzle('Easy', 'easy-2', history);

  const refreshedPool = [makePuzzle('easy-2'), makePuzzle('easy-3')];
  const selected = selectPuzzleFromPool(refreshedPool, 'Easy', history);
  assert.equal(selected?.id, 'easy-3');
});

test('formats elapsed seconds as MM:SS', () => {
  assert.equal(formatElapsedTime(0), '00:00');
  assert.equal(formatElapsedTime(65), '01:05');
});
