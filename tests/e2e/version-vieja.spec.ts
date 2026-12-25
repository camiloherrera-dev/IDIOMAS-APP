import { expect, test } from '@playwright/test';
import { onboard, shot } from './helpers';

// sin service worker: así las peticiones de los trozos pasan por la prueba
test.use({ serviceWorkers: 'block' });

const UNIT = /\/assets\/a1-u\d\d-[\w-]+\.js$/;

test('un trozo del curso que ya no existe: se actualiza sola y, si sigue faltando, lo dice sin error técnico', async ({
  page,
}) => {
  await onboard(page, 'Alemán');
  let missing = true;
  await page.route(UNIT, (route) =>
    missing ? route.fulfill({ status: 404, contentType: 'text/plain', body: 'NOT_FOUND' }) : route.continue(),
  );

  // falta siempre: recarga una vez sola y luego se queda en el aviso
  let loads = 0;
  page.on('load', () => loads++);
  await page.goto('/ruta');
  await expect.poll(() => loads, { timeout: 20_000 }).toBe(2);
  await expect(page.getByText('Hay una versión nueva de Seki')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Failed to fetch|dynamically imported/)).toHaveCount(0);
  await page.waitForTimeout(2500);
  expect(loads, 'no entra en un ciclo de recargas').toBe(2);
  await shot(page, 'version-nueva');

  // el botón carga la versión buena y el progreso sigue
  missing = false;
  await page.getByRole('button', { name: 'Actualizar' }).click();
  await expect(page.getByText('Hay una versión nueva de Seki')).toHaveCount(0, { timeout: 15_000 });
  await expect(page).toHaveURL(/ruta/);
  await expect(page.getByRole('heading').first()).toBeVisible();
});

test('el favicon es el sello de Seki', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page.locator('link[rel="icon"]').evaluateAll((els) => els.map((e) => (e as HTMLLinkElement).href));
  expect(hrefs).toHaveLength(2);
  for (const href of [...hrefs, new URL('/favicon.ico', page.url()).href]) {
    const r = await request.get(href);
    expect(r.ok(), href).toBe(true);
    expect(r.headers()['content-type'], href).toMatch(/image|icon/);
  }
  const svg = await (await request.get(hrefs.find((h) => h.endsWith('.svg'))!)).text();
  expect(svg).toContain('<title>Seki</title>');
});
