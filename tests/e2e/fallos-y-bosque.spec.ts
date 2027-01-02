import { expect, test, type Page } from '@playwright/test';
import { onboard, shot } from './helpers';

/** tres palabras del mazo: una con muchos fallos, otra con algunos y otra que siempre acierta */
const seed = (page: Page) =>
  page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res) => {
      const r = indexedDB.open('lingo-lab');
      r.onsuccess = () => res(r.result);
    });
    const now = Date.now();
    const words: [string, string][] = [
      ['de-a1-0091', 'xxxox'],
      ['de-a1-0094', 'xox'],
      ['de-a1-0101', 'oooo'],
    ];
    const tx = db.transaction(['cards', 'reviewLogs'], 'readwrite');
    for (const [termId, marks] of words) {
      const id = `de:${termId}`;
      tx.objectStore('cards').put({
        id,
        langId: 'de',
        termId,
        createdAt: now - 20 * 864e5,
        due: now + 5 * 864e5,
        stability: 5,
        difficulty: 6,
        elapsed_days: 0,
        scheduled_days: 5,
        learning_steps: 0,
        reps: 5,
        lapses: 0,
        state: 2,
        last_review: now - 864e5,
      });
      [...marks].forEach((m, i) =>
        tx.objectStore('reviewLogs').add({
          cardId: id,
          langId: 'de',
          rating: m === 'x' ? 1 : 3,
          reviewedAt: now - (9 - i) * 864e5,
          elapsedMs: 2000,
        }),
      );
    }
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });

test('repasar: las que más fallas salen de tus repasos y se repasan aparte', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/repasar');
  await expect(page.getByRole('heading', { name: 'Las que más fallas' })).toHaveCount(0);
  await seed(page);
  await page.reload();
  const card = page.getByRole('region', { name: 'Las que más fallas' });
  await expect(card.getByRole('listitem')).toHaveCount(2);
  await expect(card.getByRole('listitem').first()).toContainText('4 fallos');
  await shot(page, 'fallos');

  await card.getByRole('button', { name: 'Repasar 2 tarjetas' }).click();
  await expect(page.getByText('Las que más fallas · ')).toBeVisible();
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
    await page.getByRole('button', { name: /^Bien/ }).click();
  }
  await expect(page.getByRole('heading', { name: 'Repaso terminado' })).toBeVisible();
});

test('ajustes: el tema Bosque se elige junto a Claro y Oscuro, y al salir vuelve tu paleta', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/ajustes');
  const html = page.locator('html');
  // la paleta se pone al arrancar la app: en WebKit se llegaba a leer antes y salía null
  await expect(html).toHaveAttribute('data-palette', /.+/);
  const before = await html.getAttribute('data-palette');
  await page.getByRole('radio', { name: 'Bosque', exact: true }).first().click();
  await expect(html).toHaveAttribute('data-palette', 'bosque');
  await expect(html).toHaveClass(/dark/);
  await shot(page, 'bosque-ajustes');
  // se conserva al recargar y se ve en toda la app
  await page.goto('/perfil');
  await expect(html).toHaveAttribute('data-palette', 'bosque');
  await shot(page, 'bosque-perfil');
  await page.goto('/');
  await shot(page, 'bosque-hoy');
  await page.goto('/ajustes');
  await page.getByRole('radio', { name: 'Claro', exact: true }).click();
  await expect(html).toHaveAttribute('data-palette', before!);
  await expect(html).not.toHaveClass(/dark/);
});

test('legal: los documentos se leen sin cuenta y, sin responsable, se ven como borrador', async ({ page }) => {
  await page.goto('/legal');
  await page.getByRole('link', { name: /Política de reembolsos/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Política de reembolsos' })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('Borrador');
  await expect(page.getByText(/5 días hábiles desde el día de la compra/)).toBeVisible();
  await shot(page, 'legal');
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByRole('link', { name: /Privacidad/ })).toBeVisible();
});
