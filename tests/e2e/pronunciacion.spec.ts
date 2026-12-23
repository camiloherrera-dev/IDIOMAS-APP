import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

/** HSK 1 abre con la unidad de pronunciación: guía con sus recomendaciones y ejercicios de oído que se pueden terminar */
test('chino: la unidad de pronunciación de HSK 1 se puede estudiar', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Chino');
  await page.goto('/ruta');
  await expect(page.getByRole('heading', { name: 'Pronunciación: tonos y sílabas' })).toBeVisible();

  await page.goto('/leccion/zh-h1-p1');
  await expect(page.getByRole('heading', { name: 'Pronunciación 1: los tonos' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrenador de tonos' })).toHaveAttribute('href', '/herramientas/tonos');
  await expect(page.getByRole('link', { name: /Buscar el video/ })).toBeVisible();

  for (const id of ['zh-h1-p1', 'zh-h1-p2', 'zh-h1-p5', 'zh-h1-p6']) {
    await page.goto(`/leccion/${id}`);
    await playLesson(page);
  }

  // desde la guía suelta, el enlace lleva al entrenador dentro de la app
  await page.goto('/guias/pron-tonos');
  await page.getByRole('link', { name: 'Entrenador de tonos' }).click();
  await expect(page).toHaveURL(/\/herramientas\/tonos$/);
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
