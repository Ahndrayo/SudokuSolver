import { fileURLToPath } from 'node:url';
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

async function openStarter(page: Page) {
  const path = fileURLToPath(new URL('./fixtures/easy.json', import.meta.url));
  await page.route('**/puzzles/easy.json', (route) => route.fulfill({ path }));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Easy', exact: true })).toBeEnabled();
}

test('a visitor opens the Easy starter puzzle from home', async ({ page }) => {
  await openStarter(page);

  await expect(page.getByRole('grid', { name: 'Sudoku board' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  const board = page.getByRole('grid', { name: 'Sudoku board' });
  await expect(board.getByRole('gridcell')).toHaveCount(81);
  await expect(board.getByRole('button', { name: 'Row 1, column 1, clue 5' })).toHaveText('5');
  await expect(board.getByRole('button', { name: 'Row 1, column 3, empty' })).toBeEmpty();
});

test('the browser opens and checks a puzzle from the generated Easy batch', async ({ page, request }) => {
  const response = await request.get('/puzzles/easy.json');
  expect(response.ok()).toBe(true);
  const generatedBatch: { clues: string[]; solution: string[] }[] = await response.json();

  await page.addInitScript(() => { Math.random = () => 1 - Number.EPSILON; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  const puzzle = generatedBatch.at(-1)!;
  const firstBlank = puzzle.clues.join('').indexOf('0');
  const row = Math.floor(firstBlank / 9) + 1;
  const column = firstBlank % 9 + 1;
  const digit = puzzle.solution[row - 1][column - 1];
  await expect(cell(page, row, column)).toBeFocused();
  await page.context().setOffline(true);
  await page.keyboard.press(digit);
  await page.getByRole('button', { name: 'Check Answer' }).click();
  await expect(cell(page, row, column)).toHaveAccessibleName(`Row ${row}, column ${column}, entry ${digit}, correct`);
});

test('keyboard players can navigate, enter, and erase digits without changing clues', async ({ page }) => {
  await openStarter(page);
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
    await openStarter(page);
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
  await openStarter(page);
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
  await openStarter(page);
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.keyboard.press('9');

  await page.getByRole('button', { name: 'Reveal', exact: true }).click();

  await expect(page.getByRole('grid', { name: 'Sudoku board' }).getByRole('row')).toHaveText(knownSolution);
  await expect(page.getByRole('status')).toHaveText('Solution revealed.');
});

test('completing the puzzle with valid Player Entries wins the game', async ({ page }) => {
  await openStarter(page);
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
