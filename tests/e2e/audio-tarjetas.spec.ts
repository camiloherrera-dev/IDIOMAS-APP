import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

test('hablar: se puede valorar y seguir sin grabarse', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h4-xo1');
  await expect(page.getByRole('heading', { name: 'Lee en voz alta' })).toBeVisible();
  // sin tocar el micrófono ya están las dos valoraciones
  const ok = page.locator('[data-rate="ok"]');
  await expect(ok).toBeVisible();
  await ok.click();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible();
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
