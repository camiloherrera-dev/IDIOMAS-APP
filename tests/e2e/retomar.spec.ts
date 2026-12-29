import { expect, test, type Page } from '@playwright/test';
import { answerCurrent, onboard, playLesson, shot } from './helpers';

const URL = '/leccion/de-u01-l01';
const modal = (page: Page) => page.getByRole('dialog', { name: '¿Retomar la lección?' });
const saved = (page: Page) =>
  page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res) => {
      const r = indexedDB.open('lingo-lab');
      r.onsuccess = () => res(r.result);
    });
    const g = db.transaction('meta').objectStore('meta').getAll();
    await new Promise((r) => (g.onsuccess = r));
    db.close();
    const row = g.result.find((m: { key: string }) => m.key.startsWith('lesson:'));
    return row?.value as { progress: { pos: number; answered: number; queue: unknown[] }; items: unknown[] } | undefined;
  });

async function step(page: Page) {
  const ok = page.getByRole('button', { name: 'Entendido' });
  if (await ok.isVisible()) await ok.click();
  else {
    await answerCurrent(page);
    const check = page.getByRole('button', { name: 'Comprobar' });
    if (await check.isVisible()) await check.click();
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  await page.waitForTimeout(500);
}

test('lección: al volver pregunta si retomar o empezar de nuevo', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/ruta');
  await page.goto(URL);
  await expect(page.getByRole('progressbar', { name: 'Progreso de la sesión' })).toBeVisible();
  await expect(modal(page), 'la primera vez no pregunta').toHaveCount(0);

  // hasta haber respondido algún ejercicio
  for (let i = 0; i < 30 && ((await saved(page))?.progress.answered ?? 0) < 3; i++) await step(page);
  const before = (await saved(page))!;
  const card = await page.locator('main').innerText();

  // salir por la X y volver
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await expect(page.getByText('Tu avance queda guardado')).toBeVisible();
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page).toHaveURL(/ruta/);
  await page.goto(URL);
  await expect(modal(page)).toContainText(`Ibas en la tarjeta ${before.progress.pos + 1} de ${before.progress.queue.length}`);
  await shot(page, 'retomar');

  // cerrar la hoja sin elegir vuelve atrás y no borra nada
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/ruta/);
  await page.goto(URL);

  // retomar: la misma tarjeta, con la misma cola
  await page.getByRole('button', { name: 'Retomar donde iba' }).click();
  await expect(modal(page)).toHaveCount(0);
  expect(await page.locator('main').innerText()).toBe(card);
  expect((await saved(page))!.progress).toMatchObject({ pos: before.progress.pos, answered: before.progress.answered });

  // cerrar la app de golpe con una tarjeta ya corregida: no se responde dos veces
  for (let i = 0; i < 20 && !(await page.getByRole('button', { name: 'Comprobar' }).isVisible()); i++) await step(page);
  await answerCurrent(page);
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible();
  const mid = (await saved(page))!.progress;
  await page.reload();
  await expect(modal(page)).toContainText(`Ibas en la tarjeta ${mid.pos + 1} de ${mid.queue.length}`);

  // empezar de nuevo: desde la primera tarjeta
  await page.getByRole('button', { name: 'Empezar de nuevo' }).click();
  await expect(page.getByRole('progressbar', { name: 'Progreso de la sesión' })).toHaveAttribute('aria-valuenow', '0');
  expect(await saved(page)).toBeUndefined();

  // a medias otra vez, retomar y terminar: queda completada y ya no pregunta
  await step(page);
  await step(page);
  await page.reload();
  await page.getByRole('button', { name: 'Retomar donde iba' }).click();
  await playLesson(page);
  await expect(page.getByText(/Lección (completada|perfecta)/)).toBeVisible();
  expect(await saved(page)).toBeUndefined();
  await page.goto(URL);
  await expect(page.getByRole('progressbar', { name: 'Progreso de la sesión' })).toBeVisible();
  await expect(modal(page)).toHaveCount(0);
});
