import { expect, test } from '@playwright/test';
import { onboard, playLesson, shot } from './helpers';

/** El francés está publicado «en preparación»: A1 a B2 con contenido y sin audio grabado. */

test('francés: aparece en preparación en la bienvenida', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continuar' }).click();
  const fr = page.getByRole('button', { name: /Francés/ });
  await expect(fr).toBeVisible();
  await expect(fr.getByText('En preparación')).toBeVisible();
  await shot(page, 'fr-00-bienvenida');
});

test('francés: primera lección completa y ruta de A1', async ({ page }) => {
  test.setTimeout(300_000); // en WebKit la lección completa pasa de dos minutos
  await onboard(page, 'Francés');
  await shot(page, 'fr-01-hoy');
  await page.getByRole('link', { name: /Ruta/ }).first().click();
  await expect(page.getByText('Bonjour ! Saludos y presentaciones').first()).toBeVisible();
  await expect(page.getByTestId('path-preparing')).toContainText('en preparación');
  await shot(page, 'fr-02-ruta');
  await page.getByRole('button', { name: /Saludos y despedidas/ }).click();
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
