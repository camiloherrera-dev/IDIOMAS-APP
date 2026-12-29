import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from './helpers';

/** «Repaso rápido» al saltar un nivel: antes solo lo tenía el inglés */
const CASES = [
  { name: 'Chino', lang: 'zh', level: 'HSK1', unit: /^zh-/ },
  { name: 'Alemán', lang: 'de', level: 'A1', unit: /^de-/ },
  { name: 'Portugués', lang: 'pt', level: 'A1', unit: /^pt-/ },
  { name: 'Francés', lang: 'fr', level: 'A1', unit: /^fr-/ },
];

for (const c of CASES) {
  test(`repaso rápido en ${c.name.toLowerCase()}: marcar, control, parar y retomar`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await onboard(page, c.name);
    await page.goto(`/barrido/${c.level}`);
    await expect(page.getByRole('heading', { name: /Repaso rápido de/ })).toBeVisible();
    await shot(page, `barrido-${c.lang}-1`);
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByText('1 de 20', { exact: true })).toBeVisible();
    await shot(page, `barrido-${c.lang}-2`);
    for (let i = 0; i < 20; i++) {
      await expect(page.getByText(`${i + 1} de 20`, { exact: true })).toBeVisible();
      await page.getByRole('button', { name: i < 10 ? 'La sé' : 'No la sé', exact: true }).click();
    }
    // dos controles (uno de cada cinco sabidas)
    for (const n of [1, 2]) {
      await expect(page.getByText(`Control ${n} de 2`)).toBeVisible();
      if (n === 1) await shot(page, `barrido-${c.lang}-3`);
      await page.getByRole('group', { name: 'Opciones' }).getByRole('button').first().click();
    }
    await expect(page.getByText(/grupo 2 de/)).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Terminar por ahora' }).click();
    await expect(page.getByRole('heading', { name: 'Repaso guardado' })).toBeVisible();
    // al volver sigue con las que faltan, y se pueden dar todas por sabidas
    await page.goto(`/barrido/${c.level}`);
    await page.getByRole('button', { name: 'Darlas todas por sabidas' }).click();
    await expect(page.getByRole('heading', { name: 'Repaso guardado' })).toBeVisible({ timeout: 30_000 });
    await page.goto(`/barrido/${c.level}`);
    await expect(page.getByRole('heading', { name: /ya está en tu mazo/ })).toBeVisible();
    expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
  });
}
