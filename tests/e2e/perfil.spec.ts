import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

/** tres idiomas estudiados; en chino y portugués ya se ascendió al Sello de Bambú */
const seed = () =>
  new Promise<void>((ok, ko) => {
    const r = indexedDB.open('lingo-lab');
    r.onsuccess = () => {
      const tx = r.result.transaction(['achievements', 'profile'], 'readwrite');
      const ps = tx.objectStore('profile');
      const g = ps.getAll();
      g.onsuccess = () => ps.put({ ...g.result[0], name: 'Camilo', langs: ['zh', 'de', 'pt'] });
      tx.objectStore('achievements').put({ id: 'rank:zh:1', unlockedAt: Date.now() - 86400000 * 5, cls: 3 });
      tx.objectStore('achievements').put({ id: 'rank:pt:1', unlockedAt: Date.now() - 86400000 * 9, cls: 2 });
      tx.oncomplete = () => ok();
      tx.onerror = () => ko(tx.error);
    };
    r.onerror = () => ko(r.error);
  });

test('perfil de Seki: rango, título y sellos por idioma', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await onboard(page, 'Chino');
  await page.evaluate(seed);
  await page.goto('/perfil');

  const card = page.getByRole('region', { name: 'Tu rango' });
  await expect(card.getByText('Sello de Bambú · 竹印')).toBeVisible({ timeout: 20_000 });
  await expect(card.getByText(/de Bambú$/).first()).toBeVisible();
  await expect(card.getByRole('img', { name: 'Sello de Seki' })).toBeVisible();

  await page.getByRole('button', { name: 'Deutsch', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Deutsch', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(card.getByText('Sello de Madera', { exact: true })).toBeVisible();
  await expect(card.getByText(/^Holz-/)).toBeVisible();
  await expect(card.getByText(/Alemán · A1 en curso/)).toBeVisible();

  await page.getByRole('button', { name: 'Português', exact: true }).click();
  await expect(card.getByText('Sello de Bambú', { exact: true })).toBeVisible();
  await expect(card.getByText(/ de Bambu$/)).toBeVisible();

  await page.getByRole('button', { name: 'Ver rangos' }).click();
  const sheet = page.getByRole('dialog', { name: /Rangos · Portugués/ });
  await expect(sheet.getByText('Ascendiste como Escriba', { exact: false })).toBeVisible();

  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});

test('con todos los niveles del curso, el siguiente sello es de maestría', async ({ page }) => {
  await onboard(page, 'Chino');
  await page.evaluate(
    () =>
      new Promise<void>((ok, ko) => {
        const r = indexedDB.open('lingo-lab');
        r.onsuccess = () => {
          const tx = r.result.transaction('achievements', 'readwrite');
          const s = tx.objectStore('achievements');
          for (let n = 1; n <= 5; n++) s.put({ id: `rank:zh:${n}`, unlockedAt: Date.now() - 86400000 * (10 - n), cls: 4 });
          tx.oncomplete = () => ok();
          tx.onerror = () => ko(tx.error);
        };
      }),
  );
  await page.goto('/perfil');
  const card = page.getByRole('region', { name: 'Tu rango' });
  await expect(card.getByText('Sello de Oro · 金印')).toBeVisible({ timeout: 20_000 }); // espera el curso completo
  await expect(card.getByText(/Maestría del curso/)).toBeVisible();
  await page.getByRole('button', { name: 'Ver rangos' }).click();
  const sheet = page.getByRole('dialog', { name: /Rangos/ });
  await expect(sheet.getByText('Siguiente sello: Jade (maestría)')).toBeVisible();
  await expect(sheet.getByText(/jefes de unidad/).first()).toBeVisible();
  await expect(sheet.getByRole('button', { name: /Sellar/ })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/maestria-rangos.png' });

  await page.goto('/ascenso');
  await expect(page.getByRole('heading', { name: 'Sello de Jade (maestría)' })).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: 'test-results/maestria-ascenso.png' });
});
