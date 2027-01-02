import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson, shot } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('chino: HSK 5 se puede estudiar completo (vocabulario, gramática, lectura y exámenes)', async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Chino');
  for (const id of [
    'zh-h5-u02-l1',
    'zh-g-yidan-jiaru',
    'zh-h5-r1',
    'zh-h5-x1',
    'zh-h5-xr1',
    'zh-h5-xr3',
    'zh-h5-r12',
    'zh-h5-e12',
  ]) {
    await page.goto(`/leccion/${id}`);
    await shot(page, `hsk5-${id}`);
    await playLesson(page);
    await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ }), id).toBeVisible();
  }
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
