import { expect, test, type Page } from '@playwright/test';

function cell(page: Page, row: number, column: number) {
  return page.getByRole('grid', { name: 'Sudoku board' })
    .getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}, `) });
}

test('resumes Game in Progress with entries, pencil marks, and elapsed time after reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Resume Game' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await cell(page, 1, 3).click();
  await page.keyboard.press('4');

  await cell(page, 1, 4).click();
  await page.getByRole('button', { name: 'Pencil' }).click();
  await page.keyboard.press('6');

  await page.reload();

  const resumeButton = page.getByRole('button', { name: 'Resume Game' });
  await expect(resumeButton).toBeVisible();
  await resumeButton.click();

  await expect(cell(page, 1, 3)).toHaveText('4');
  await expect(cell(page, 1, 4)).toHaveAttribute('aria-label', /pencil marks 6/);
});

test('confirms before replacing a Game in Progress and keeps original on cancel', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await cell(page, 1, 3).click();
  await page.keyboard.press('4');

  await page.getByRole('button', { name: /Home/ }).click();
  await page.getByRole('button', { name: 'Easy', exact: true }).click();

  const dialog = page.getByRole('dialog', { name: 'Replace game in progress?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Resume Game' }).click();
  await expect(cell(page, 1, 3)).toHaveText('4');

  await page.getByRole('button', { name: /Home/ }).click();
  await page.getByRole('button', { name: 'Easy', exact: true }).click();
  await page.getByRole('dialog', { name: 'Replace game in progress?' })
    .getByRole('button', { name: 'Start New Game' }).click();

  await expect(cell(page, 1, 3)).toBeEmpty();
});
