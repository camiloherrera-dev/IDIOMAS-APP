import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { onboard, playLesson, shot } from './helpers';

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

/** XP de un día pasado y la clase Aprendiz ya vista: la próxima sesión sube de clase */
const aboutToClassUp = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open('lingo-lab');
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['achievements', 'dailyStats'], 'readwrite');
          tx.objectStore('achievements').put({ id: 'class:de:0', unlockedAt: Date.now(), cls: 0 });
          tx.objectStore('dailyStats').put({
            key: '2026-01-05:de',
            date: '2026-01-05',
            langId: 'de',
            xp: 6000,
            ms: 0,
            reviews: 0,
            answered: 0,
            correct: 0,
          });
          tx.oncomplete = () => {
            r.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );

test('compartir la subida de clase: la hoja queda encima y se puede enviar', async ({ page }) => {
  // el menú de compartir del teléfono, simulado: anota lo que se envía
  await page.addInitScript(() => {
    const sent: { name: string; type: string }[] = [];
    Object.assign(window, { __sent: sent });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => void sent.push(...(d.files ?? []).map((f) => ({ name: f.name, type: f.type }))),
    });
  });
  await onboard(page, 'Alemán');
  await aboutToClassUp(page);
  await page.reload();
  await page.getByRole('button', { name: 'Empezar la primera lección' }).click();
  await playLesson(page);

  const classUp = page.getByRole('dialog', { name: /Ahora eres/ });
  await expect(classUp).toBeVisible();
  await classUp.getByRole('button', { name: 'Compartir' }).click();
  const sheet = page.getByRole('dialog', { name: 'Compartir sello' });
  await expect(sheet.getByRole('img', { name: 'Compartir sello' })).toBeVisible({ timeout: 30_000 });
  await shot(page, 'compartir-clase');

  // Playwright solo toca un botón si nada lo tapa
  await sheet.getByRole('checkbox', { name: /Agregar mi nombre/ }).check();
  await sheet.getByRole('button', { name: 'Compartir' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __sent: unknown[] }).__sent))
    .toEqual([{ name: 'seki-clase-de.png', type: 'image/png' }]);

  // Escape cierra la hoja y deja la subida de clase; otra vez, la cierra
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(classUp).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(classUp).toHaveCount(0);
});

test('compartir desde «Ver rangos»: Escape cierra solo la hoja de compartir', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/perfil');
  await page.getByRole('button', { name: /Ver rangos/ }).click();
  await page.getByRole('button', { name: 'Compartir sello' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Compartir sello' });
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /Rangos/ })).toBeVisible();
});
