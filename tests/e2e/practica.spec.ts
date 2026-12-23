import { expect, test } from '@playwright/test';
import { onboard, playLesson } from './helpers';

test('práctica rápida con un mazo grande (varias tarjetas por palabra)', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await onboard(page, 'Chino');
  // la primera unidad es de pronunciación y no trae palabras: se juega la primera lección con vocabulario
  await page.goto('/leccion/zh-h1-u01-l1');
  await playLesson(page);
  await page.goto('/');
  // clona las tarjetas como hermanas nuevas y añade de escritura a mano
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res) => {
      const r = indexedDB.open('lingo-lab');
      r.onsuccess = () => res(r.result);
    });
    const all: { id: string }[] = await new Promise((res) => {
      const q = db.transaction('cards').objectStore('cards').getAll();
      q.onsuccess = () => res(q.result);
    });
    const tx = db.transaction('cards', 'readwrite');
    for (const c of all) {
      for (const k of ['listen', 'produce'])
        tx.objectStore('cards').put({ ...c, id: `${c.id}#${k}`, kind: k, state: 0, difficulty: 0 });
    }
    tx.objectStore('cards').put({ ...all[0], id: 'zh:hz-你#hand', termId: 'hz-你', kind: 'hand' });
    await new Promise((r) => (tx.oncomplete = r));
  });
  await page.reload();
  await page.getByRole('link', { name: /Práctica rápida/ }).click();
  await expect(page.getByText('Aún no hay qué practicar')).toHaveCount(0);
  await expect(page.getByRole('progressbar').first()).toBeVisible();
  expect(errors).toEqual([]);
});
