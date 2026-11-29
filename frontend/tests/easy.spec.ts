import { expect, test, type Page } from '@playwright/test';

const knownSolution = [
  '534678912', '672195348', '198342567',
  '859761423', '426853791', '713924856',
  '961537284', '287419635', '345286179',
];

function cell(page: Page, row: number, column: number) {
  return page.getByRole('grid', { name: 'Sudoku board' })
    .getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}, `) });
}

test('a visitor opens the Easy starter puzzle from home', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  const board = page.getByRole('grid', { name: 'Sudoku board' });
  await expect(board.getByRole('gridcell')).toHaveCount(81);
  await expect(board.getByRole('button', { name: 'Row 1, column 1, clue 5' })).toHaveText('5');
  await expect(board.getByRole('button', { name: 'Row 1, column 3, empty' })).toBeEmpty();
});

test('keyboard players can navigate, enter, and erase digits without changing clues', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  await expect(cell(page, 1, 3)).toBeFocused();
  await page.keyboard.press('4');
  await expect(cell(page, 1, 3)).toHaveText('4');

  await page.keyboard.press('ArrowLeft');
  await expect(cell(page, 1, 2)).toBeFocused();
  await page.keyboard.press('9');
  await page.keyboard.press('Delete');
  await expect(cell(page, 1, 2)).toHaveText('3');

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Backspace');
  await expect(cell(page, 1, 3)).toBeEmpty();
});

test.describe('on a narrow touch screen', () => {
  test.use({ viewport: { width: 320, height: 760 }, isMobile: true, hasTouch: true });

  test('a player can select, enter, and erase with the keypad', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Easy', exact: true }).tap();

    await cell(page, 1, 4).tap();
    await page.getByRole('button', { name: '6', exact: true }).tap();
    await expect(cell(page, 1, 4)).toHaveText('6');

    await cell(page, 1, 1).tap();
    await page.getByRole('button', { name: '6', exact: true }).tap();
    await expect(cell(page, 1, 1)).toHaveText('5');

    await cell(page, 1, 4).tap();
    await page.getByRole('button', { name: 'Erase' }).tap();
    await expect(cell(page, 1, 4)).toBeEmpty();
    expect(await page.locator('html').evaluate((element) => element.scrollWidth)).toBe(320);
  });
});

test('Check Answer distinguishes correct and incorrect Player Entries without moving digits', async ({ page }) => {
  await page.goto('/');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.keyboard.press('4');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('2');

  await page.getByRole('button', { name: 'Check Answer' }).click();

  await expect(page.getByRole('status')).toContainText('1 correct, 1 incorrect, 49 empty');
  await expect(page.getByRole('button', { name: 'Row 1, column 3, entry 4, correct' })).toHaveText('4');
  await expect(page.getByRole('button', { name: 'Row 1, column 4, entry 2, incorrect' })).toHaveText('2');
  await expect(cell(page, 1, 6)).toBeEmpty();

  await page.keyboard.press('6');
  await expect(cell(page, 1, 4)).toHaveText('6');
});

test('Reveal displays the verified complete solution while offline', async ({ page }) => {
  await page.goto('/');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.keyboard.press('9');

  await page.getByRole('button', { name: 'Reveal', exact: true }).click();

  await expect(page.getByRole('grid', { name: 'Sudoku board' }).getByRole('row')).toHaveText(knownSolution);
  await expect(page.getByRole('status')).toHaveText('Solution revealed.');
});

test('completing the puzzle with valid Player Entries wins the game', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  for (const [rowIndex, row] of knownSolution.entries()) {
    for (const [columnIndex, digit] of Array.from(row).entries()) {
      const empty = page.getByRole('button', {
        name: `Row ${rowIndex + 1}, column ${columnIndex + 1}, empty`,
        exact: true,
      });
      if (await empty.isVisible()) await empty.press(digit);
    }
  }

  await expect(page.getByRole('status')).toHaveText('Puzzle solved.');
});

test('Pencil Mode toggles manual Pencil Marks without making Player Entries', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await cell(page, 1, 3).click();
  await page.getByRole('button', { name: '4', exact: true }).click();

  await expect(cell(page, 1, 3)).toHaveAccessibleName('Row 1, column 3, pencil marks 4');
  await expect(cell(page, 1, 4)).toBeEmpty();

  await page.getByRole('button', { name: '4', exact: true }).click();
  await expect(cell(page, 1, 3)).toBeEmpty();
});

test('Pencil Marks remain hidden under Player Entries and return after erasing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await page.getByRole('button', { name: '5', exact: true }).click();
  await expect(cell(page, 1, 3)).toHaveText('5');
  await page.getByRole('button', { name: 'Erase' }).click();
  await expect(cell(page, 1, 3)).toHaveAccessibleName('Row 1, column 3, pencil marks 4');
});

test('undo and redo restore Pencil Marks and Player Entries', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await cell(page, 1, 3).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await cell(page, 1, 3).click();
  await page.getByRole('button', { name: '5', exact: true }).click();
  await cell(page, 1, 3).click();
  await page.getByRole('button', { name: 'Erase' }).click();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(cell(page, 1, 3)).toHaveText('5');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(cell(page, 1, 3)).toHaveAccessibleName('Row 1, column 3, pencil marks 4');
  await page.getByRole('button', { name: 'Redo' }).click();
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(cell(page, 1, 3)).toHaveAccessibleName('Row 1, column 3, pencil marks 4');
});

test('conflicts, related cells, and remaining digit counts update after a placement', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  await expect(page.getByLabel('Remaining digit counts').getByText('1')).toBeVisible();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await cell(page, 1, 3).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Pencil Mode' }).click();
  await expect(cell(page, 1, 4).locator('..')).toHaveClass(/related/);
  await cell(page, 1, 4).click();
  await page.getByRole('button', { name: '7', exact: true }).click();

  await expect(page.getByRole('button', { name: 'Row 1, column 4, entry 7' })).toHaveAttribute('aria-invalid', 'true');
  await expect(cell(page, 1, 3)).toHaveAccessibleName('Row 1, column 3, pencil marks 4');
  await expect(page.getByLabel('Remaining digit counts').locator('span').nth(6)).toContainText('7');
});

test('Reveal clears conflict highlights and remaining counts even after conflicting entries', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await cell(page, 1, 4).click();
  await page.getByRole('button', { name: '7', exact: true }).click();
  await expect(cell(page, 1, 4)).toHaveAttribute('aria-invalid', 'true');

  await page.getByRole('button', { name: 'Reveal', exact: true }).click();

  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
  await expect(page.getByLabel('Remaining digit counts').getByText('7 0')).toBeVisible();
});
