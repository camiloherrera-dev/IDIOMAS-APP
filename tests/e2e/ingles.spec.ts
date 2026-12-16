import { expect, test } from '@playwright/test';

/**
 * El inglés está en preparación (`draft: true` en src/languages/en/language.config.ts): la app publicada no
 * lo muestra hasta que A1 esté completo. Al abrirlo a los usuarios, esta prueba se cambia por la del curso.
 * Con VITE_BORRADORES=1 (compilación de revisión) sí aparece, así que la prueba no aplica.
 */
test.skip(process.env.VITE_BORRADORES === '1', 'compilación con borradores visibles');

test('inglés en preparación: no aparece al elegir idioma', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/bienvenida/);
  await page.getByLabel(/cómo te llamas/i).fill('Camilo');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('button', { name: /Portugués/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Alemán/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Inglés|English/ })).toHaveCount(0);
});
