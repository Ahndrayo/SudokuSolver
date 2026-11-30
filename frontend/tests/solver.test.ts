import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Node native ESM requires .ts extension
import { analyzeBoard, suggestFixes } from '../src/solver.ts';

// A known valid unique Sudoku puzzle
const UNIQUE_BOARD = [
  5, 3, 0, 0, 7, 0, 0, 0, 0,
  6, 0, 0, 1, 9, 5, 0, 0, 0,
  0, 9, 8, 0, 0, 0, 0, 6, 0,
  8, 0, 0, 0, 6, 0, 0, 0, 3,
  4, 0, 0, 8, 0, 3, 0, 0, 1,
  7, 0, 0, 0, 2, 0, 0, 0, 6,
  0, 6, 0, 0, 0, 0, 2, 8, 0,
  0, 0, 0, 4, 1, 9, 0, 0, 5,
  0, 0, 0, 0, 8, 0, 0, 7, 9,
];

test('suggestFixes resolves a duplicate conflict and verifies resultingStatus', () => {
  const board = [...UNIQUE_BOARD];
  // Introduce a duplicate 5 at (0, 2)
  board[2] = 5;
  assert.equal(analyzeBoard(board).status, 'none');

  const suggestions = suggestFixes(board);
  assert.ok(suggestions.length > 0, 'Expected at least one fix suggestion');

  for (const s of suggestions) {
    const patched = [...board];
    for (const edit of s.edits) {
      patched[edit.index] = edit.to;
    }
    const check = analyzeBoard(patched);
    assert.equal(s.resultingStatus, check.status);
    assert.notEqual(s.resultingStatus, 'none');
  }

  // At least one suggestion should restore the unique solution
  assert.ok(suggestions.some((s) => s.resultingStatus === 'one'));
});

test('suggestFixes resolves a duplicate-free unsolvable board', () => {
  const board = [...UNIQUE_BOARD];
  // Cell 2 is 0 in UNIQUE_BOARD. Setting it to 1 has no immediate duplicate in row 0, col 2, or box 0,
  // but makes the board unsolvable.
  board[2] = 1;
  assert.equal(analyzeBoard(board).status, 'none');

  const suggestions = suggestFixes(board);
  assert.ok(suggestions.length > 0, 'Expected at least one fix suggestion for duplicate-free unsolvable board');

  for (const s of suggestions) {
    const patched = [...board];
    for (const edit of s.edits) {
      patched[edit.index] = edit.to;
    }
    const check = analyzeBoard(patched);
    assert.equal(s.resultingStatus, check.status);
    assert.notEqual(s.resultingStatus, 'none');
  }

  assert.ok(suggestions.some((s) => s.resultingStatus === 'one'));
});

test('suggestFixes proposes differentiating clues on an ambiguous board', () => {
  const board = [...UNIQUE_BOARD];
  // Remove a few clues to make the board ambiguous
  board[0] = 0;
  board[1] = 0;
  board[4] = 0;
  assert.equal(analyzeBoard(board).status, 'multiple');

  const suggestions = suggestFixes(board);
  assert.ok(suggestions.length > 0, 'Expected at least one suggestion for ambiguous board');

  for (const s of suggestions) {
    assert.ok(s.edits.length >= 1);
    const patched = [...board];
    for (const edit of s.edits) {
      assert.equal(board[edit.index], 0, 'Ambiguous board suggestion should fill an empty cell');
      patched[edit.index] = edit.to;
    }
    const check = analyzeBoard(patched);
    assert.equal(s.resultingStatus, check.status);
  }
});

test('suggestFixes returns empty array when no single-edit fix exists', () => {
  const board = [...UNIQUE_BOARD];
  // Two separate duplicate conflicts: removing any single clue still leaves a conflict
  board[2] = 5; // conflicts with 5 at (0,0)
  board[80 - 1] = 9; // conflicts with 9 at (8,8)
  assert.equal(analyzeBoard(board).status, 'none');

  const suggestions = suggestFixes(board);
  assert.deepEqual(suggestions, []);
});
