import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson, shot } from './helpers';

test('escritura a mano: se abre con la lección y queda fuera del repaso normal', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await onboard(page, 'Chino');

  // sin lecciones hechas no hay nada que escribir
  await page.goto('/repasar');
  await expect(page.getByRole('link', { name: 'Escribir a mano' })).toBeVisible();
  await page.goto('/escritura');
  await expect(page.getByText('Nada que escribir por ahora')).toBeVisible();

  // primera lección: abre los caracteres de la lista oficial que trae
  // la primera unidad es de pronunciación y no trae palabras: se juega la primera lección con vocabulario
  await page.goto('/leccion/zh-h1-u01-l1');
  await playLesson(page);
  await page.goto('/repasar');
  const card = page.getByRole('link', { name: 'Escribir a mano' });
  await expect(card).toContainText(/\d+ caracteres? para hoy/);
  await shot(page, 'escritura-01-repasar');

  await card.click();
  await expect(page.getByText('Mira el orden de los trazos')).toBeVisible();
  await expect(page.getByText(/lista oficial de escritura/)).toBeVisible();
  // modo papel: ver y calificarse
  await page.getByRole('button', { name: 'Modo papel' }).click();
  await expect(page.getByText('Escríbelo en papel')).toBeVisible();
  await page.getByRole('button', { name: 'Ver el carácter' }).click();
  await page.getByRole('button', { name: 'Bien' }).click();
  await shot(page, 'escritura-02-sesion');

  // ajustes: los dos cupos nuevos
  await page.goto('/ajustes');
  await expect(page.getByRole('radiogroup', { name: 'Escucha y escritura nuevas por día' })).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Caracteres a mano nuevos por día' })).toBeVisible();

  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
