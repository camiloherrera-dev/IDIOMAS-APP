import { expect, test } from '@playwright/test';

test('inglés: aparece al elegir idioma y se puede empezar el curso', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/bienvenida/);
  await page.getByLabel(/cómo te llamas/i).fill('Camilo');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('button', { name: /Portugués/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Alemán/ })).toBeVisible();
  await page.getByRole('button', { name: /Inglés/ }).click();
  await expect(page.getByText(/A1/).first()).toBeVisible();
});
