import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { onboard } from './helpers';

/** ancho y alto de un PNG, leídos de su cabecera (IHDR) */
const pngSize = (file: string) => {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

test('compartir un sello: la tarjeta se dibuja a 1080 × 1920 y se puede guardar', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/perfil');
  await page.getByRole('button', { name: /Ver rangos/ }).click();
  await page.getByRole('button', { name: 'Compartir sello' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Compartir sello' });
  // la vista previa es la imagen real, ya dibujada con las fuentes y la mascota
  await expect(sheet.getByRole('img', { name: 'Compartir sello' })).toBeVisible({ timeout: 30_000 });
  // el nombre no va por defecto
  await expect(sheet.getByRole('checkbox', { name: /Agregar mi nombre/ })).not.toBeChecked();
  const download = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Guardar imagen' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('seki-sello-de.png');
  expect(pngSize(await file.path())).toEqual({ width: 1080, height: 1920 });
  await expect(sheet.getByText('La imagen se guardó. Súbela a tu historia desde la galería.')).toBeVisible();
});
