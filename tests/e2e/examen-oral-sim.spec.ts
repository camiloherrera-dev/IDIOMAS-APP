import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

test('chino: examen oral y simulacro con formato de examen de HSK 4', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h4-xo1');
  await expect(page.getByRole('heading', { name: 'Lee en voz alta' })).toBeVisible();
  await playLesson(page);
  await expect(page.getByRole('heading', { name: /Lección (perfecta|completada)/ })).toBeVisible();

  await page.goto('/prueba/HSK4?simulacro=1');
  await expect(page.getByRole('heading', { name: 'Simulacro de HSK 4' })).toBeVisible();
  await expect(page.getByText('听力 · Escucha')).toBeVisible();
  await expect(page.getByText('阅读 · Completar con el recuadro')).toBeVisible();
  await expect(page.getByText(/no marca lecciones/)).toBeVisible();
  await page.getByRole('button', { name: 'Empezar el simulacro' }).click();
  await expect(page.getByText(/Parte 1 de 3/)).toBeVisible();
  expect(errors).toEqual([]);
});
