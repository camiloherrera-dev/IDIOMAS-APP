import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

test('chino: el examen de lectura de HSK 4 se completa con huecos y recuadro de opciones', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h4-xr1');
  await expect(page.locator('[data-blank]')).toHaveCount(5);
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();
  expect(errors).toEqual([]);
});
