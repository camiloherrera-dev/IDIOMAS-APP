import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { shot } from '../e2e/helpers';

/** el servidor local (scripts/dev-server.ts) guarda los correos en este archivo en vez de enviarlos */
const OUTBOX = process.env.MAIL_OUTBOX ?? join(tmpdir(), 'hanko-correos-4175.jsonl');

function lastLinkFor(email: string): string | undefined {
  let lines: string[] = [];
  try {
    lines = readFileSync(OUTBOX, 'utf8').trim().split('\n');
  } catch {
    return undefined;
  }
  const mails = lines.map((l) => JSON.parse(l) as { to: string; url: string }).filter((m) => m.to === email);
  return mails.at(-1)?.url;
}

test('recuperar la contraseña: correo con enlace, contraseña nueva y entrar con ella', async ({ page }, info) => {
  const email = `olvido+${info.project.name}-${Date.now()}@example.com`;
  const old = 'clave-vieja-123';
  const nueva = 'clave-nueva-456';

  await page.goto('/cuenta');
  await page.getByRole('radio', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(old);
  await page.getByRole('button', { name: 'Crear cuenta' }).last().click();
  await expect(page).toHaveURL(/bienvenida/, { timeout: 30_000 });

  // otro dispositivo: sin la sesión
  await page.context().clearCookies();
  await page.goto('/cuenta');
  await expect(page.getByRole('radio', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 20_000 });

  // pedir el enlace (un correo que no existe responde igual: no revela cuentas)
  await page.getByLabel('Correo').fill(email);
  await page.getByRole('button', { name: '¿Olvidaste tu contraseña?' }).click();
  const sheet = page.getByRole('dialog', { name: 'Recuperar contraseña' });
  await expect(sheet.getByLabel('Correo')).toHaveValue(email);
  await shot(page, 'recuperar-01-pedir');
  await sheet.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(sheet.getByRole('status')).toContainText('te enviamos un correo');
  await expect.poll(() => lastLinkFor(email), { timeout: 15_000 }).toBeTruthy();

  // abrir el enlace del correo: lleva a /restablecer?token=…
  await page.goto(lastLinkFor(email)!);
  await expect(page).toHaveURL(/\/restablecer\?token=/);
  await page.getByLabel('Contraseña nueva').fill(nueva);
  await page.getByLabel('Repítela').fill('otra-distinta');
  await page.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(page.getByRole('alert')).toContainText('no coinciden');
  await page.getByLabel('Repítela').fill(nueva);
  await shot(page, 'recuperar-02-nueva');
  await page.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(page).toHaveURL(/\/cuenta/);

  // el mismo enlace no sirve dos veces
  const used = lastLinkFor(email)!;
  await page.goto(used);
  await expect(page.getByText(/venció o ya se usó/)).toBeVisible();

  // la vieja ya no entra; la nueva sí
  await page.goto('/cuenta');
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(old);
  await page.getByRole('button', { name: 'Iniciar sesión' }).last().click();
  await expect(page.getByRole('alert')).toContainText('no coinciden');
  await page.getByLabel('Contraseña', { exact: true }).fill(nueva);
  await page.getByRole('button', { name: 'Iniciar sesión' }).last().click();
  await expect(page).not.toHaveURL(/\/cuenta$/, { timeout: 30_000 });
});
