import { expect, test, type Page } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from './helpers';

/** una tarjeta de escuchar de 差 (un carácter, con frase de ejemplo), lista para el repaso libre */
async function seedDictation(page: Page) {
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res) => {
      const r = indexedDB.open('lingo-lab');
      r.onsuccess = () => res(r.result);
    });
    const tx = db.transaction('cards', 'readwrite');
    tx.objectStore('cards').put({
      id: 'zh:zh-w-0551#listen',
      langId: 'zh',
      termId: 'zh-w-0551',
      kind: 'listen',
      due: 0,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      learning_steps: 0,
      reps: 0,
      lapses: 0,
      state: 0,
      createdAt: Date.now(),
    });
    await new Promise((r) => (tx.oncomplete = r));
  });
}

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));
  await onboard(page, 'Chino');
  await seedDictation(page);
  await page.goto('/repasar/libre?palabras=zh-w-0551');
  await expect(page.getByText(/Dictado · 1 restante/)).toBeVisible();
  return errors;
}

test('dictado: la frase sale con el carácter tapado y sin traducción', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByTestId('dictado-frase')).toHaveText('我的数学比较＿。');
  await expect(page.getByText('Las matemáticas no se me dan muy bien.')).toBeHidden();
  await expect(page.getByLabel(/Escribe el carácter que falta/)).toBeVisible();
  await shot(page, 'dictado-frente');
  expect(errors).toEqual([]);
});

test('dictado: un error muestra la respuesta y sugiere «Otra vez»; no se acepta pinyin', async ({ page }) => {
  const errors = await open(page);
  const input = page.getByLabel(/Escribe el carácter que falta/);
  await input.fill('cha4');
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByText('Escribiste: cha4')).toBeVisible();
  await expect(page.getByText('Escribe el carácter, no el pinyin.')).toBeVisible();
  // la sugerida (marcada con borde) es «Otra vez»
  await expect(
    page
      .getByRole('group', { name: /recordaste/ })
      .getByRole('button')
      .first(),
  ).toHaveClass(/shadow-\[inset/);
  await expect(page.getByText('我的数学比较差。')).toBeVisible();
  await shot(page, 'dictado-reverso-error');
  expect(errors).toEqual([]);
});

test('dictado: acertar sugiere «Bien» y se califica con Enter', async ({ page }) => {
  const errors = await open(page);
  const input = page.getByLabel(/Escribe el carácter que falta/);
  await input.fill('差');
  await input.press('Enter');
  await expect(page.getByText('Correcto')).toBeVisible();
  await expect(
    page
      .getByRole('group', { name: /recordaste/ })
      .getByRole('button')
      .nth(2),
  ).toHaveClass(/shadow-\[inset/);
  await page.keyboard.press('Enter');
  // una tarjeta nueva vuelve a salir en esta sesión (se repite en menos de 20 min): campo limpio y sin resultado
  await expect(page.getByText('Correcto')).toBeHidden();
  await expect(page.getByLabel(/Escribe el carácter que falta/)).toHaveValue('');
  expect(errors).toEqual([]);
});
