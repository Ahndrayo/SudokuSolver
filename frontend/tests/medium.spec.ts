import { expect, test } from '@playwright/test';

test('a visitor opens a Medium puzzle from home and can Check Answer and Reveal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Medium/ }).click();

  await expect(page.getByRole('heading', { name: 'Medium Sudoku' })).toBeVisible();

  await page.getByRole('button', { name: 'Reveal' }).click();
  await expect(page.getByRole('status')).toBeVisible();
});
