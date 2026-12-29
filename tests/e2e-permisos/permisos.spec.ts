import { expect, test, type Page } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from '../e2e/helpers';

const CODES: Record<string, string> = { 'iphone-webkit': 'PRUE-BA22-WEBK-IT22', 'desktop-chromium': 'PRUE-BA22-CHRO-MIUM' };
const PASSWORD = 'clave-segura-123';

async function pickSecondLevel(page: Page) {
  await page.goto('/ruta');
  await page.getByRole('radiogroup', { name: 'Nivel' }).getByRole('radio').nth(1).click();
}
/** cuántos archivos de niveles cerrados tiene la app a mano: en la caché y en el paquete */
const cachedLocked = (page: Page) =>
  page.evaluate(async () => {
    let n = 0;
    for (const name of await caches.keys())
      for (const r of await (await caches.open(name)).keys()) if (/assets\/(a2|b1|b2|c1|h[2-5]|hsk[2-5])[-.]/.test(r.url)) n++;
    return n;
  });

test('niveles cerrados: sin permiso no llegan; con un código se abren, funcionan sin conexión y salen al cerrar sesión', async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await onboard(page, 'Alemán');
  await expect(page.getByTestId('trial-card')).toBeVisible();
  await pickSecondLevel(page);
  await expect(page.getByTestId('trial-lock')).toBeVisible();
  await expect(page.getByText(/Aquí seguirían \d+ lecciones más/)).toBeVisible();
  await shot(page, 'permisos-01-cerrado');
  // enlaces directos a cosas de otros niveles
  for (const path of ['/leccion/de-u08-l01', '/prueba/A2', '/jefe/de-u08', '/ascenso', '/ielts', '/ielts/e1/reading']) {
    await page.goto(path);
    await expect(page.getByTestId('trial-lock'), path).toBeVisible();
  }
  // cambiar los datos del dispositivo no abre nada
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('lingo-lab');
        open.onsuccess = () => {
          const tx = open.result.transaction(['meta', 'profile'], 'readwrite');
          tx.objectStore('meta').put({
            key: 'access',
            value: { user: 'yo', full: true, expiresAt: null, checkedAt: Date.now() },
          });
          const get = tx.objectStore('profile').get('me');
          get.onsuccess = () => tx.objectStore('profile').put({ ...get.result, plan: 'full' });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      }),
  );
  await page.goto('/ruta');
  await expect(page.locator('a[href*="/leccion/de-u08"]')).toHaveCount(0);
  expect(await page.evaluate(async () => (await fetch('/api/content?lang=de&part=A2')).status)).toBe(401);
  expect(await cachedLocked(page)).toBe(0);

  // cuenta nueva: sigue sin permiso
  await page.goto('/cuenta');
  await page.getByRole('radio', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Correo').fill(`permisos-${info.project.name}-${Date.now()}@example.com`);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  // sin autorizar el uso de los datos no se crea la cuenta
  const consent = page.getByRole('checkbox', { name: /autorizo el tratamiento de mis datos/ });
  await expect(consent).not.toBeChecked();
  await page.getByRole('button', { name: 'Crear cuenta' }).last().click();
  await expect(page.getByRole('alert')).toContainText('Marca la casilla');
  await consent.check();
  await shot(page, 'legal-registro');
  await page.getByRole('button', { name: 'Crear cuenta' }).last().click();
  await expect(page).toHaveURL(/localhost:\d+\/$/, { timeout: 30_000 });
  await expect(page.getByTestId('trial-card')).toBeVisible();
  expect(await page.evaluate(async () => (await fetch('/api/content?lang=de&part=A2')).status)).toBe(403);

  // código malo y código bueno
  await page.getByTestId('trial-card').click();
  await page.getByLabel('Código').fill('AAAA-BBBB-CCCC-DDDD');
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(page.getByRole('alert')).toContainText('no es válido');
  await page.getByLabel('Código').fill(CODES[info.project.name]);
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(page.getByText('Versión completa desbloqueada')).toBeVisible();
  await expect(page.getByTestId('trial-card')).toHaveCount(0);

  await pickSecondLevel(page);
  await expect(page.getByTestId('trial-lock')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible({ timeout: 20_000 });
  const title = await page.getByRole('heading', { level: 2 }).first().textContent();
  await shot(page, 'permisos-02-abierto');

  // el simulacro del IELTS llega del servidor
  await page.goto('/ielts');
  await expect(page.getByRole('button', { name: /^Reading/ }).first()).toBeVisible({ timeout: 20_000 });
  await pickSecondLevel(page);

  // sin conexión con el servidor: el nivel sigue en el dispositivo
  await context.route('**/api/**', (r) => r.abort());
  await page.reload();
  await page.getByRole('radiogroup', { name: 'Nivel' }).getByRole('radio').nth(1).click();
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(title!);
  await page.goto('/leccion/de-u08-l01');
  await expect(page.getByTestId('trial-lock')).toHaveCount(0);
  await expect(page.locator('footer').getByRole('button').first()).toBeVisible();
  await context.unroute('**/api/**');

  // al cerrar la sesión, el contenido sale del dispositivo
  await page.goto('/cuenta');
  await page.getByRole('button', { name: /Cerrar sesión/ }).click();
  await page.getByRole('button', { name: 'Dejarlo en este dispositivo' }).click();
  await expect(page).toHaveURL(/ajustes/, { timeout: 20_000 });
  await pickSecondLevel(page);
  await expect(page.getByTestId('trial-lock')).toBeVisible();
  const left = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open('seki-cursos');
        open.onsuccess = () => {
          const q = open.result.transaction('parts').objectStore('parts').count();
          q.onsuccess = () => resolve(q.result);
        };
      }),
  );
  expect(left).toBe(0);
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});

test('demo: el primer nivel funciona y los demás no están ni con ?demo=0', async ({ page }) => {
  await page.goto('http://localhost:4177/?demo=0');
  const go = page.goto.bind(page);
  page.goto = (url, o) => go(new URL(url, 'http://localhost:4177').toString(), o);
  await onboard(page, 'Inglés');
  await page.getByRole('button', { name: 'Empezar la primera lección' }).click();
  await expect(page.locator('footer').getByRole('button').first()).toBeVisible();
  await pickSecondLevel(page);
  await expect(page.getByTestId('trial-lock')).toBeVisible();
  await page.getByRole('button', { name: 'Tengo un código' }).click();
  await expect(page.getByText(/Esta es la demo/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir la app completa' })).toBeVisible();
  await shot(page, 'permisos-03-demo');
  expect(await cachedLocked(page)).toBe(0);
  const audio = await page.evaluate(async () => Object.keys(await (await fetch('/audio/en/manifest.json')).json()).length);
  expect(audio).toBeLessThan(4000);
});

test('legal: una cuenta que no ha aceptado la versión vigente ve el aviso una sola vez', async ({ page }, info) => {
  await onboard(page, 'Alemán');
  // cuenta creada sin pasar por la casilla, como las que entran con Google o las anteriores a los documentos
  const status = await page.evaluate(
    async ([email, password]) =>
      (
        await fetch('/api/auth/sign-up/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Ana', email, password }),
        })
      ).status,
    [`legal-${info.project.name}-${Date.now()}@example.com`, PASSWORD],
  );
  expect(status).toBe(200);
  await page.goto('/');
  const notice = page.getByRole('dialog', { name: 'Términos y privacidad' });
  await expect(notice).toBeVisible();
  await shot(page, 'legal-aviso');
  // los documentos se pueden leer antes de decidir
  await notice.getByRole('link', { name: 'Política de privacidad' }).click();
  await expect(page.getByText('Responsable: Persona de Prueba')).toBeVisible();
  await expect(page.getByRole('note')).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver' }).click();
  await notice.getByRole('button', { name: 'Aceptar y continuar' }).click();
  await expect(notice).toHaveCount(0);
  expect(await page.evaluate(async () => (await fetch('/api/legal')).json())).toHaveProperty('version');
  await page.reload();
  await expect(page.getByRole('navigation').first()).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(notice).toHaveCount(0);
});
