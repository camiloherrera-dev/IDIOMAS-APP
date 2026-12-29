import { expect, test } from '@playwright/test';
import { onboard } from '../e2e/helpers';

/**
 * El navegador de pruebas no puede hablar con los servidores de avisos de Google o Apple: la suscripción se simula,
 * con claves de verdad. El guardado, la hora y el apagado van contra el servidor local completo.
 */
test('recordatorio: pide cuenta, se activa con su hora y se apaga', async ({ page, context }, info) => {
  test.skip(info.project.name.includes('webkit'), 'los avisos en iPhone solo existen en la app instalada: se prueba a mano');
  await context.grantPermissions(['notifications']);
  await page.addInitScript(() => {
    let current: unknown = null;
    const make = async () => {
      const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
      const url = (b: ArrayBuffer | Uint8Array) =>
        btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');
      const keys = {
        p256dh: url(await crypto.subtle.exportKey('raw', pair.publicKey)),
        auth: url(crypto.getRandomValues(new Uint8Array(16))),
      };
      const endpoint = `https://fcm.googleapis.com/fcm/send/${Math.random().toString(36).slice(2)}`;
      current = { endpoint, options: {}, toJSON: () => ({ endpoint, keys }), unsubscribe: async () => ((current = null), true) };
      return current;
    };
    PushManager.prototype.subscribe = make as never;
    PushManager.prototype.getSubscription = (async () => current) as never;
  });
  await onboard(page, 'Alemán');
  await page.goto('/ajustes');
  await expect(page.getByText('Para avisarte aunque la app esté cerrada hace falta una cuenta.')).toBeVisible();

  await page.goto('/cuenta');
  await page.getByRole('radio', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Correo').fill(`aviso-${info.project.name}-${Date.now()}@example.com`);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura-123');
  await page.getByRole('button', { name: 'Crear cuenta' }).last().click();
  await expect(page).toHaveURL(/localhost:\d+\/$/, { timeout: 30_000 });

  await page.goto('/ajustes');
  const toggle = page.getByRole('switch', { name: /Recordatorio diario/ });
  await expect(toggle).not.toBeChecked();
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/reminders') && r.request().method() === 'POST');
  await toggle.click({ force: true });
  expect((await saved).status()).toBe(200);
  await expect(toggle).toBeChecked();
  await expect(page.getByLabel('Hora')).toHaveValue('20');
  await page.getByLabel('Hora').scrollIntoViewIfNeeded();
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/${info.project.name}-recordatorio.png` });

  const changed = page.waitForRequest((r) => r.url().endsWith('/api/reminders') && r.method() === 'POST');
  await page.getByLabel('Hora').selectOption('7');
  expect((await changed).postDataJSON()).toMatchObject({ hour: 7 });
  await expect(page.getByText('Te avisamos cada día a las 7 a. m.')).toBeVisible();

  const off = page.waitForResponse((r) => r.url().endsWith('/api/reminders') && r.request().method() === 'DELETE');
  await toggle.click({ force: true });
  expect((await off).status()).toBe(200);
  await expect(toggle).not.toBeChecked();
  await expect(page.getByLabel('Hora')).toHaveCount(0);
});

test('recordatorio: el aviso que llega se muestra con su texto', async ({ page, context }, info) => {
  test.skip(info.project.name.includes('webkit'), 'Playwright solo deja entrar al service worker en Chromium');
  await context.grantPermissions(['notifications']);
  await onboard(page, 'Alemán');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  const worker = context.serviceWorkers()[0];
  const shown = await worker.evaluate(async () => {
    const sw = self as unknown as {
      dispatchEvent(e: Event): boolean;
      registration: ServiceWorkerRegistration;
      PushEvent: new (type: string, init: { data: string }) => Event;
    };
    const data = JSON.stringify({ title: 'Seki', body: 'Tu racha va en 5 días.', tag: 'recordatorio' });
    sw.dispatchEvent(new sw.PushEvent('push', { data }));
    await new Promise((r) => setTimeout(r, 800));
    return (await sw.registration.getNotifications()).map((n) => `${n.title}: ${n.body}`);
  });
  expect(shown).toEqual(['Seki: Tu racha va en 5 días.']);
});
