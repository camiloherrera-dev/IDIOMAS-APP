import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

test('portugués: el repaso de gramática está abierto y cada vez pregunta algo distinto', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await onboard(page, 'Portugués');

  await page.goto('/ruta');
  await page.getByRole('radio', { name: 'B1' }).click();
  await expect(page.getByText('Repaso de gramática: A1')).toBeVisible();
  await expect(page.getByText('Repaso de gramática: A2')).toBeVisible();

  const seen = () => page.evaluate(() => JSON.parse(localStorage.getItem('hanko-repaso-pt-b1-u00-a2') ?? '{}') as object);
  await page.goto('/leccion/pt-b1-u00-a2');
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();
  const first = Object.keys(await seen()).length;
  expect(first).toBe(12);

  await page.goto('/leccion/pt-b1-u00-a2');
  await expect(page.locator('footer').getByRole('button').first()).toBeVisible();
  expect(Object.keys(await seen()).length).toBe(first * 2);
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
