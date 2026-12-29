import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

/** A1 abre con la unidad de pronunciación: pares que se comparan al comprobar, dictados y fuerza de la sílaba */
test('alemán: la unidad de pronunciación de A1 se puede estudiar', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Alemán');
  await page.goto('/ruta');
  await expect(page.getByRole('heading', { name: 'Pronunciación: sonidos y letras' })).toBeVisible();

  // el repaso empieza directo por un par: antes de comprobar no se ve el texto, después se comparan las dos
  await page.goto('/leccion/de-a1-u00-p8');
  await page.locator('main').getByRole('group', { name: 'Opciones' }).getByRole('button').first().click();
  await expect(page.getByRole('region', { name: 'Compáralas' })).toHaveCount(0);
  await page.locator('footer').getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('region', { name: 'Compáralas' }).getByRole('button')).toHaveCount(3);

  for (const id of ['p1', 'p7', 'p8']) {
    await page.goto(`/leccion/de-a1-u00-${id}`);
    await playLesson(page);
  }
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
