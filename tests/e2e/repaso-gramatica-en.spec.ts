import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson, shot } from './helpers';

test('inglés: la unidad 0 repasa la gramática de los niveles anteriores sin jefe ni bloqueo', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Inglés');

  // la unidad 0 aparece al principio de A2 a C1 y no ofrece jefe de unidad
  await page.goto('/ruta');
  await page.getByRole('radio', { name: 'B1' }).click();
  await expect(page.getByText('Repaso de gramática').first()).toBeVisible();
  await expect(page.getByText('Repaso de gramática: A1 (1 de 3)')).toBeVisible();
  await expect(page.getByText('Repaso de gramática: A2 (1 de 3)')).toBeVisible();
  await shot(page, 'ingles-repaso-gramatica-ruta');

  // se puede jugar sin haber hecho nada antes: una pregunta por punto de gramática
  await page.goto('/leccion/en-b1-u00-g1-1');
  await expect(
    page
      .locator('footer')
      .getByRole('button', { name: /Comprobar|Entendido/ })
      .first(),
  ).toBeVisible();
  await shot(page, 'ingles-repaso-gramatica-pregunta');
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();
  expect(errors).toEqual([]);
});
