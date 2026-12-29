import { expect, test, type Page } from '@playwright/test';
import { answerCurrent, onboard, playLesson } from './helpers';

// tableta apaisada y baja: las tarjetas no caben enteras
test.use({ viewport: { width: 1024, height: 460 } });

const scrollY = (page: Page) => page.evaluate(() => Math.round(document.scrollingElement!.scrollTop));
/** baja hasta el final, como quien acaba de leer la tarjeta; devuelve cuánto bajó */
const toBottom = async (page: Page) => {
  await page.evaluate(() => (document.scrollingElement!.scrollTop = 1e6));
  return scrollY(page);
};

test('lección: cada tarjeta nueva empieza arriba', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/');
  await toBottom(page);
  await page.getByRole('button', { name: 'Empezar la primera lección' }).click();
  await expect(page.getByRole('progressbar', { name: 'Progreso de la sesión' })).toBeVisible();
  expect(await scrollY(page), 'la lección abre arriba').toBe(0);

  let moved = 0;
  for (let i = 0; i < 8; i++) {
    const ok = page.getByRole('button', { name: 'Entendido' });
    if (await ok.isVisible()) {
      if ((await toBottom(page)) > 0) moved++;
      await ok.click();
    } else {
      await answerCurrent(page);
      const check = page.getByRole('button', { name: 'Comprobar' });
      if (await check.isVisible()) await check.click();
      const next = page.getByRole('button', { name: 'Continuar' });
      await expect(next).toBeVisible();
      if ((await toBottom(page)) > 0) moved++;
      await next.click();
    }
    await page.waitForTimeout(600);
    expect(await scrollY(page), `tarjeta ${i + 2}`).toBe(0);
  }
  expect(moved, 'alguna tarjeta no cabía (si no, la prueba no prueba nada)').toBeGreaterThan(0);
});

test('repaso: al calificar, la siguiente tarjeta empieza arriba; el resumen de la lección también', async ({ page }) => {
  await onboard(page, 'Portugués');
  // la primera de la ruta es de pronunciación y no deja tarjetas
  await page.goto('/leccion/pt-u01-l01');
  await playLesson(page);
  expect(await scrollY(page), 'el resumen abre arriba').toBe(0);

  await page.goto('/repasar');
  await page.getByRole('button', { name: /^Repasar \d+ tarjetas?/ }).click();
  let moved = 0;
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click();
    const good = page.getByRole('button', { name: /^Bien/ });
    await expect(good).toBeVisible();
    if ((await toBottom(page)) > 0) moved++;
    await good.click();
    await expect(good).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(await scrollY(page), `tarjeta ${i + 2}`).toBe(0);
  }
  expect(moved).toBeGreaterThan(0);
});
