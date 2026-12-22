import { expect, test } from '@playwright/test';
import { onboard, playLesson, shot } from './helpers';

/**
 * El francés está en borrador (`draft: true`): solo aparece al compilar con VITE_BORRADORES=1.
 * Para correr estas pruebas: VITE_BORRADORES=1 npm run build && npx playwright test frances
 */
test.skip(!process.env.VITE_BORRADORES, 'el francés solo se ve con VITE_BORRADORES=1');

test('francés: primera lección completa y ruta de A1', async ({ page }) => {
  await onboard(page, 'Francés');
  await shot(page, 'fr-01-hoy');
  await page.getByRole('link', { name: /Ruta/ }).first().click();
  await expect(page.getByText('Bonjour ! Saludos y presentaciones').first()).toBeVisible();
  await shot(page, 'fr-02-ruta');
  await page.getByText('Saludos y despedidas').first().click();
  await playLesson(page);
  await shot(page, 'fr-03-fin');
});

test('francés: herramienta de conjugación', async ({ page }) => {
  await onboard(page, 'Francés');
  await page.goto('/herramientas/conjugacion');
  await expect(page.getByRole('heading', { name: 'être' })).toBeVisible();
  await expect(page.getByText('suis', { exact: false }).first()).toBeVisible();
  await shot(page, 'fr-04-conjugacion');
});
