import { expect, test, type Page } from '@playwright/test';

function cell(page: Page, row: number, col: number) {
  return page.getByRole('gridcell', { name: `Row ${row} Column ${col}` });
}

function gameCell(page: Page, row: number, col: number) {
  return page.getByRole('grid', { name: 'Sudoku board' })
    .getByRole('button', { name: new RegExp(`^Row ${row}, column ${col}, `) });
}

async function enterBoard(page: Page, rows: string[]) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const ch = rows[r][c];
      if (ch !== '0' && ch !== '.') {
        await cell(page, r + 1, c + 1).click();
        await page.keyboard.press(ch);
      }
    }
  }
}

test('a player reaches Custom Puzzle from home and sees immediate duplicate highlights', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  await expect(page.getByRole('grid', { name: 'Custom Sudoku board' })).toBeVisible();

  await cell(page, 1, 1).click();
  await page.keyboard.press('5');
  await cell(page, 1, 2).click();
  await page.keyboard.press('5');

  await expect(cell(page, 1, 1)).toHaveAttribute('data-conflict', 'true');
  await expect(cell(page, 1, 2)).toHaveAttribute('data-conflict', 'true');
  await expect(page.getByRole('status')).toContainText('No solution');
});

test('repeatable boards produce No solution, One solution, and Multiple solutions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  // Empty board -> Multiple solutions
  await expect(page.getByRole('status')).toContainText('Multiple solutions');

  // Unsolvable board with no immediate duplicates:
  // Row 1 has 1..8 in cols 1..8, and col 9 has 9 in row 2, leaving no valid digit for (1,9)
  await cell(page, 1, 1).click();
  for (let c = 1; c <= 8; c++) {
    await cell(page, 1, c).click();
    await page.keyboard.press(String(c));
  }
  await cell(page, 2, 9).click();
  await page.keyboard.press('9');

  await expect(cell(page, 1, 1)).not.toHaveAttribute('data-conflict', 'true');
  await expect(page.getByRole('status')).toContainText('No solution');

  // Clear and enter a valid unique-solution puzzle
  await page.getByRole('button', { name: 'Clear Board' }).click();
  await expect(page.getByRole('status')).toContainText('Multiple solutions');

  const uniqueClues = [
    '530070000',
    '600195000',
    '098000060',
    '800060003',
    '400803001',
    '700020006',
    '060000280',
    '000419005',
    '000080079',
  ];
  await enterBoard(page, uniqueClues);
  await expect(page.getByRole('status')).toContainText('One solution');
});

test('Play Without Saving keeps unsolvable board editable and starts solvable board with fixed clues', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  // Make board unsolvable via duplicate
  await cell(page, 1, 1).click();
  await page.keyboard.press('1');
  await cell(page, 1, 2).click();
  await page.keyboard.press('1');

  await page.getByRole('button', { name: 'Play Without Saving' }).click();
  // Still in editor
  await expect(page.getByRole('grid', { name: 'Custom Sudoku board' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('No solution');

  // Fix duplicate so board has multiple solutions
  await cell(page, 1, 2).click();
  await page.keyboard.press('2');
  await expect(page.getByRole('status')).toContainText('Multiple solutions');

  await page.getByRole('button', { name: 'Play Without Saving' }).click();
  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toBeVisible();

  // Submitted clues are fixed
  await gameCell(page, 1, 1).click();
  await page.keyboard.press('9');
  await expect(gameCell(page, 1, 1)).toHaveText('1');

  // Empty cell is editable
  await gameCell(page, 1, 3).click();
  await page.keyboard.press('3');
  await expect(gameCell(page, 1, 3)).toHaveText('3');
});

test('completing a Custom Puzzle wins even when completion differs from first worker solution', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  // Leave only (1,1) and (1,2) empty in row 1? No, leave a 2-solution puzzle:
  // Classic 2-solution board: almost full, swapping 1 and 2 in two rows/cols
  const twoSolutionClues = [
    '003456789',
    '456789123',
    '789123456',
    '004365897',
    '365897214',
    '897214365',
    '531642978',
    '642978531',
    '978531642',
  ];
  // Wait: in row 1: 1,2 missing. In row 4: 1,2 missing.
  // Col 1 has 4,7,3,8,5,6,9 (missing 1,2). Col 2 has 5,8,6,9,3,4,7 (missing 1,2).
  // So (1,1)=1,(1,2)=2,(4,1)=2,(4,2)=1 OR (1,1)=2,(1,2)=1,(4,1)=1,(4,2)=2!
  await enterBoard(page, twoSolutionClues);
  await expect(page.getByRole('status')).toContainText('Multiple solutions');

  await page.getByRole('button', { name: 'Play Without Saving' }).click();
  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toBeVisible();

  // Fill the second solution (2, 1, 1, 2) instead of the first (1, 2, 2, 1)
  await gameCell(page, 1, 1).click();
  await page.keyboard.press('2');
  await gameCell(page, 1, 2).click();
  await page.keyboard.press('1');
  await gameCell(page, 4, 1).click();
  await page.keyboard.press('1');
  await gameCell(page, 4, 2).click();
  await page.keyboard.press('2');

  await expect(page.getByRole('status')).toContainText('Puzzle solved.');
});

test('Check Answer on an ambiguous Custom Puzzle checks feasibility of current entries', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  const twoSolutionClues = [
    '003456789',
    '456789123',
    '789123456',
    '004365897',
    '365897214',
    '897214365',
    '531642978',
    '642978531',
    '978531642',
  ];
  await enterBoard(page, twoSolutionClues);
  await expect(page.getByRole('status')).toContainText('Multiple solutions');

  await page.getByRole('button', { name: 'Play Without Saving' }).click();
  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toBeVisible();

  // Enter (1,1)=2, consistent only with the second solution (2,1,1,2)
  await gameCell(page, 1, 1).click();
  await page.keyboard.press('2');
  await page.getByRole('button', { name: 'Check Answer' }).click();
  await expect(page.getByRole('status')).toContainText(/valid|solvable|on track/i);
  await expect(gameCell(page, 1, 1)).toHaveText('2');

  // Change to (1,1)=1 and (4,2)=2: no immediate duplicate, but no valid completion
  await gameCell(page, 1, 1).click();
  await page.keyboard.press('1');
  await gameCell(page, 4, 2).click();
  await page.keyboard.press('2');
  await page.getByRole('button', { name: 'Check Answer' }).click();
  await expect(page.getByRole('status')).toContainText(/no valid completion|unsolvable|conflict/i);
});

test('Reveal on an ambiguous Custom Puzzle preserves compatible entries', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  const twoSolutionClues = [
    '003456789',
    '456789123',
    '789123456',
    '004365897',
    '365897214',
    '897214365',
    '531642978',
    '642978531',
    '978531642',
  ];
  await enterBoard(page, twoSolutionClues);
  await page.getByRole('button', { name: 'Play Without Saving' }).click();
  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toBeVisible();

  // Enter (1,1)=2 (compatible with second solution 2,1,1,2)
  await gameCell(page, 1, 1).click();
  await page.keyboard.press('2');

  await page.getByRole('button', { name: 'Reveal' }).click();
  await expect(page.getByRole('status')).toContainText('Solution revealed.');
  await expect(gameCell(page, 1, 1)).toHaveText('2');
  await expect(gameCell(page, 1, 2)).toHaveText('1');
  await expect(gameCell(page, 4, 1)).toHaveText('1');
  await expect(gameCell(page, 4, 2)).toHaveText('2');
});

test('Reveal asks before replacing incompatible entries on ambiguous and unique Custom Puzzles', async ({ page }) => {
  // 1. Ambiguous Custom Puzzle
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  const twoSolutionClues = [
    '003456789',
    '456789123',
    '789123456',
    '004365897',
    '365897214',
    '897214365',
    '531642978',
    '642978531',
    '978531642',
  ];
  await enterBoard(page, twoSolutionClues);
  await page.getByRole('button', { name: 'Play Without Saving' }).click();

  await gameCell(page, 1, 1).click();
  await page.keyboard.press('1');
  await gameCell(page, 4, 2).click();
  await page.keyboard.press('2');

  // Dismiss confirmation -> entries stay intact
  const dismissAmbiguous = page.waitForEvent('dialog').then((d) => d.dismiss());
  await page.getByRole('button', { name: 'Reveal' }).click();
  await dismissAmbiguous;
  await expect(gameCell(page, 1, 1)).toHaveText('1');
  await expect(gameCell(page, 4, 2)).toHaveText('2');
  await expect(page.getByRole('status')).not.toContainText('Solution revealed.');

  // Accept confirmation -> reveals valid solution to original clues
  const acceptAmbiguous = page.waitForEvent('dialog').then((d) => d.accept());
  await page.getByRole('button', { name: 'Reveal' }).click();
  await acceptAmbiguous;
  await expect(page.getByRole('status')).toContainText('Solution revealed.');

  // 2. Unique Custom Puzzle (only 1 empty cell: (1,1) must be 1)
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();
  const uniqueClues = [
    '023456789',
    '456789123',
    '789123456',
    '214365897',
    '365897214',
    '897214365',
    '531642978',
    '642978531',
    '978531642',
  ];
  await enterBoard(page, uniqueClues);
  await expect(page.getByRole('status')).toContainText('One solution');
  await page.getByRole('button', { name: 'Play Without Saving' }).click();

  await gameCell(page, 1, 1).click();
  await page.keyboard.press('9');

  const dismissUnique = page.waitForEvent('dialog').then((d) => d.dismiss());
  await page.getByRole('button', { name: 'Reveal' }).click();
  await dismissUnique;
  await expect(gameCell(page, 1, 1)).toHaveText('9');
  await expect(page.getByRole('status')).not.toContainText('Solution revealed.');

  const acceptUnique = page.waitForEvent('dialog').then((d) => d.accept());
  await page.getByRole('button', { name: 'Reveal' }).click();
  await acceptUnique;
  await expect(page.getByRole('status')).toContainText('Solution revealed.');
  await expect(gameCell(page, 1, 1)).toHaveText('1');
});

test('Save Puzzle saves a unique board to My Puzzles and replays after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  const uniqueClues = [
    '023456789',
    '456789123',
    '789123456',
    '214365897',
    '365897214',
    '897214365',
    '531642978',
    '642978531',
    '978531642',
  ];
  await enterBoard(page, uniqueClues);

  await page.getByRole('button', { name: 'Save Puzzle' }).click();

  await expect(page.getByRole('heading', { name: 'My Puzzles' })).toBeVisible();
  const savedCard = page.getByRole('button', { name: /Custom Puzzle 1/i });
  await expect(savedCard).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'My Puzzles' })).toBeVisible();
  await page.getByRole('button', { name: /Custom Puzzle 1/i }).click();

  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toBeVisible();
  await expect(gameCell(page, 1, 1)).toHaveText('');
  await expect(gameCell(page, 1, 2)).toHaveText('2');
});

test('Save Puzzle rejects zero or multiple solutions and Play Without Saving leaves My Puzzles unchanged', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  // Multiple solutions (empty board) -> rejected with Multiple solutions, clues stay editable
  await page.getByRole('button', { name: 'Save Puzzle' }).click();
  await expect(page.getByRole('status')).toContainText('Multiple solutions');
  await expect(page.getByRole('grid', { name: 'Custom Sudoku board' })).toBeVisible();

  // Zero solutions (conflict) -> rejected immediately even if check is pending, clues stay editable
  await cell(page, 1, 1).click();
  await page.keyboard.press('5');
  await cell(page, 1, 2).click();
  await page.keyboard.press('5');
  await page.getByRole('button', { name: 'Save Puzzle' }).click();
  await expect(page.getByRole('status')).toContainText('No solution');
  await expect(cell(page, 1, 1)).toHaveText('5');
  await expect(cell(page, 1, 2)).toHaveText('5');

  // Fix conflict so board is solvable (multiple solutions) and Play Without Saving
  await cell(page, 1, 2).click();
  await page.keyboard.press('6');
  await page.getByRole('button', { name: 'Play Without Saving' }).click();
  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toBeVisible();

  await page.getByRole('button', { name: /Home/ }).click();
  await expect(page.getByRole('heading', { name: 'My Puzzles' })).toHaveCount(0);
});

test('Suggest a Fix verifies edits, leaves clues unchanged on dismiss, invalidates on edit, and re-checks on apply', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Custom Puzzle' }).click();

  // Create a duplicate conflict: 5 at R1C1 and 5 at R1C2
  await cell(page, 1, 1).click();
  await page.keyboard.press('5');
  await cell(page, 1, 2).click();
  await page.keyboard.press('5');
  await expect(page.getByRole('status')).toContainText('No solution');

  // Request Suggest a Fix -> shows verified suggestion, clues unchanged
  await page.getByRole('button', { name: 'Suggest a Fix' }).click();
  const suggestionsRegion = page.getByRole('region', { name: 'Fix suggestions' });
  await expect(suggestionsRegion).toBeVisible();
  await expect(suggestionsRegion).toContainText('Multiple solutions');
  await expect(cell(page, 1, 1)).toHaveText('5');
  await expect(cell(page, 1, 2)).toHaveText('5');

  // Dismiss leaves clues unchanged
  await suggestionsRegion.getByRole('button', { name: 'Dismiss' }).click();
  await expect(suggestionsRegion).toHaveCount(0);
  await expect(cell(page, 1, 1)).toHaveText('5');
  await expect(cell(page, 1, 2)).toHaveText('5');

  // Request again, then edit a clue -> invalidates suggestions
  await page.getByRole('button', { name: 'Suggest a Fix' }).click();
  await expect(suggestionsRegion).toBeVisible();
  await cell(page, 1, 3).click();
  await page.keyboard.press('4');
  await expect(suggestionsRegion).toHaveCount(0);

  // Request again and Apply -> updates board and re-checks Solution Status
  await expect(page.getByRole('status')).toContainText('No solution');
  await page.getByRole('button', { name: 'Suggest a Fix' }).click();
  await expect(suggestionsRegion).toBeVisible();
  await suggestionsRegion.getByRole('button', { name: 'Apply' }).first().click();
  await expect(suggestionsRegion).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Multiple solutions');
});
