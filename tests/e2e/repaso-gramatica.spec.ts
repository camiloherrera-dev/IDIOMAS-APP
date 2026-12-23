import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

test('chino: la unidad 0 repasa la gramática de los niveles anteriores sin jefe ni bloqueo', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Chino');

  // la unidad 0 aparece al principio de HSK 2, 3 y 4 y no ofrece jefe de unidad
  await page.goto('/ruta');
  await page.getByRole('radio', { name: 'HSK 3' }).click();
  await expect(page.getByText('Repaso de gramática').first()).toBeVisible();
  await expect(page.getByText('Repaso de gramática: HSK 1')).toBeVisible();
  await expect(page.getByText('Repaso de gramática: HSK 2')).toBeVisible();

  // se puede jugar sin haber hecho nada antes: una pregunta por punto de gramática de HSK 1
  await page.goto('/leccion/zh-h2-u00-g1');
  await expect(
    page
      .locator('footer')
      .getByRole('button', { name: /Comprobar|Entendido/ })
      .first(),
  ).toBeVisible();
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('alemán: el repaso de A1 se juega desde A2 y pide escribir formas', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Alemán');
  await page.goto('/ruta');
  await page.getByRole('radio', { name: 'A2' }).click();
  await expect(page.getByText('Repaso de gramática: A1')).toBeVisible();

  await page.goto('/leccion/de-a2-u00-a1');
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();
  expect(errors).toEqual([]);
});
