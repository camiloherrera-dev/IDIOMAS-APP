/**
 * Correo saliente (por ahora solo para recuperar la contraseña), por SMTP.
 *
 * Lo más sencillo y gratis sin dominio propio es una cuenta de Gmail con una «contraseña de aplicación»
 * (Cuenta de Google → Seguridad → Verificación en dos pasos → Contraseñas de aplicaciones). Gmail permite
 * unos 500 correos al día. Con dominio propio sirve cualquier SMTP (Resend, Brevo, Zoho…).
 *
 * Variables de entorno (tipo Secret en Vercel las dos primeras):
 *   SMTP_USER   la cuenta que envía, p. ej. hanko.soporte@gmail.com
 *   SMTP_PASS   la contraseña de aplicación (16 letras, sin espacios)
 *   SMTP_HOST   opcional, por defecto smtp.gmail.com
 *   SMTP_PORT   opcional, por defecto 465 (TLS)
 *   MAIL_FROM   opcional, p. ej. "Hanko <hanko.soporte@gmail.com>" (por defecto, Hanko <SMTP_USER>)
 * Sin SMTP_USER y SMTP_PASS la app no ofrece «¿Olvidaste tu contraseña?».
 *
 * Solo en local y en las pruebas (nunca en Vercel): MAIL_OUTBOX=<archivo> guarda cada correo como una línea JSON
 * en ese archivo en vez de enviarlo (lo usa scripts/dev-server.ts).
 */
import { appendFile } from 'node:fs/promises';
import nodemailer from 'nodemailer';

const env = (name: string) => process.env[name]?.trim() || undefined;

/** buzón local de pruebas: nunca en Vercel */
const outbox = () => (process.env.VERCEL_ENV ? undefined : env('MAIL_OUTBOX'));

export const mailEnabled = () => Boolean((env('SMTP_USER') && env('SMTP_PASS')) || outbox());

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;
function getTransport() {
  const port = Number(env('SMTP_PORT') ?? 465);
  transport ??= nodemailer.createTransport({
    host: env('SMTP_HOST') ?? 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
  });
  return transport;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** correo con el enlace para elegir una contraseña nueva (vale una hora y se usa una vez) */
export async function sendPasswordReset(to: string, name: string | undefined, url: string): Promise<void> {
  const hello = name?.trim() ? `Hola, ${name.trim()}:` : 'Hola:';
  const text = [
    hello,
    '',
    'Alguien pidió cambiar la contraseña de tu cuenta de Hanko. Para elegir una nueva, abre este enlace:',
    url,
    '',
    'El enlace vale una hora y solo se puede usar una vez. Si no fuiste tú, ignora este correo: tu contraseña sigue igual.',
  ].join('\n');
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:16px;line-height:1.5;color:#1c1c22;max-width:480px">
<p>${escapeHtml(hello)}</p>
<p>Alguien pidió cambiar la contraseña de tu cuenta de Hanko. Para elegir una nueva, toca el botón:</p>
<p><a href="${escapeHtml(url)}" style="display:inline-block;background:#c8382a;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:12px">Elegir contraseña nueva</a></p>
<p style="color:#5c5c66;font-size:14px">El enlace vale una hora y solo se puede usar una vez. Si no fuiste tú, ignora este correo: tu contraseña sigue igual.</p>
</div>`;
  const mail = {
    from: env('MAIL_FROM') ?? `Hanko <${env('SMTP_USER') ?? 'local'}>`,
    to,
    subject: 'Cambia tu contraseña de Hanko',
    text,
    html,
  };
  const file = outbox();
  if (file && !(env('SMTP_USER') && env('SMTP_PASS'))) {
    await appendFile(file, `${JSON.stringify({ to, subject: mail.subject, url, at: Date.now() })}\n`);
    return;
  }
  await getTransport().sendMail(mail);
}
