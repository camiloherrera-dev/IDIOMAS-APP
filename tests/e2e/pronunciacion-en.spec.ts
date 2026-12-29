import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

/** inglés A1 abre con la unidad de pronunciación: parejas de palabras, dictado, reglas y sílaba fuerte */
test('inglés: la unidad de pronunciación se puede estudiar', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Inglés');
  await page.goto('/ruta');
  await expect(page.getByRole('heading', { name: 'Pronunciación: sonidos y letras' })).toBeVisible();

  // al comprobar una pareja se ven los significados y se puede oír cada palabra
  await page.goto('/leccion/en-a1-u00-p1');
  await expect(page.getByRole('heading', { name: 'Pronunciación 1: vocales largas y cortas' })).toBeVisible();
  await page.locator('footer').getByRole('button').first().click();
  await expect(page.getByRole('heading', { name: '¿Cuál oyes?' })).toBeVisible();
  const options = page.getByRole('group', { name: 'Opciones' });
  await expect(options.getByText('oveja')).toHaveCount(0);
  await options.getByRole('button', { name: 'ship' }).click();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(options.getByText('oveja')).toBeVisible();
  await expect(options.getByRole('button', { name: /Escuchar/ })).toHaveCount(2);

  // entre las dos salen todos los tipos de ejercicio; con más, Safari no termina a tiempo
  for (const id of ['p7', 'p8']) {
    await page.goto(`/leccion/en-a1-u00-${id}`);
    await playLesson(page);
  }
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
