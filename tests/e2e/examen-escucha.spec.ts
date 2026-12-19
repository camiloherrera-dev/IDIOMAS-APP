import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

test('chino: el examen de escucha de HSK 4 muestra la pregunta antes de escuchar y limita a una escucha', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h4-x1');
  await expect(page.getByText(/Se puede escuchar una sola vez/)).toBeVisible();
  // la pregunta está a la vista antes de pulsar el audio
  await expect(page.locator('p.font-han').first()).toBeVisible();
  await expect(page.locator('p.font-han').first()).not.toHaveClass(/invisible/);
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();
  expect(errors).toEqual([]);
});
