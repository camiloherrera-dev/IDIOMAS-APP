/**
 * Recordatorio diario.
 *
 *   GET    /api/reminders                → lo llama Vercel cada hora (Authorization: Bearer CRON_SECRET) y envía los avisos
 *   POST   /api/reminders  { endpoint, p256dh, auth, hour, tz }  → activa o cambia la hora en este dispositivo
 *   POST   /api/reminders  { endpoint, test: true }              → manda un aviso de prueba a este dispositivo
 *   DELETE /api/reminders  { endpoint }                          → lo apaga en este dispositivo
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { accountsEnabled, sessionUser } from './_lib/auth.js';
import { asDb, getPool } from './_lib/db.js';
import { fail, HttpError, json, readJson, sameOrigin } from './_lib/http.js';
import { enforce, RULES } from './_lib/limits.js';
import {
  GoneError,
  parseSubscription,
  payloadOf,
  pushKey,
  removeReminder,
  saveReminder,
  sendDue,
  sendPush,
  validEndpoint,
} from './_lib/reminders.js';
import { ensureSchema } from './_lib/schema.js';

const digest = (s: string) => createHash('sha256').update(s).digest();

export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    const given = request.headers.get('authorization') ?? '';
    if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) throw new HttpError(401, 'No autorizado.');
    if (!accountsEnabled() || !pushKey()) return json(200, { off: true });
    await ensureSchema();
    const result = await sendDue(asDb(getPool()), new Date());
    console.log('recordatorios', JSON.stringify(result));
    return json(200, result);
  } catch (err) {
    return fail(err);
  }
}

async function userAndBody(request: Request) {
  if (!sameOrigin(request)) throw new HttpError(403, 'Origen no permitido.');
  if (!accountsEnabled() || !pushKey()) throw new HttpError(503, 'El recordatorio no está configurado en este servidor.');
  await ensureSchema();
  const user = await sessionUser(request);
  if (!user) throw new HttpError(401, 'Inicia sesión para usar el recordatorio.');
  const db = asDb(getPool());
  await enforce(db, `reminders:${user.id}`, RULES.reminders);
  return { user, db, body: await readJson(request, 4000) };
}

export async function POST(request: Request) {
  try {
    const { user, db, body } = await userAndBody(request);
    if (body.test) {
      const endpoint = validEndpoint(body.endpoint);
      const { rows } = await db.query<{ endpoint: string; p256dh: string; auth: string }>(
        `SELECT endpoint, p256dh, auth FROM lingo_reminders WHERE user_id = $1 AND endpoint = $2`,
        [user.id, endpoint],
      );
      if (!rows[0]) throw new HttpError(404, 'Activa primero el recordatorio en este dispositivo.');
      try {
        await sendPush(rows[0], payloadOf({ title: 'Seki', body: 'Así te va a llegar el recordatorio.' }));
      } catch (err) {
        if (!(err instanceof GoneError)) throw new HttpError(502, 'No se pudo enviar el aviso. Inténtalo más tarde.');
        await removeReminder(db, user.id, endpoint);
        throw new HttpError(410, 'Este dispositivo dejó de aceptar avisos. Apaga y vuelve a activar el recordatorio.');
      }
      return json(200, { ok: true });
    }
    await saveReminder(db, user.id, parseSubscription(body));
    return json(200, { ok: true });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user, db, body } = await userAndBody(request);
    await removeReminder(db, user.id, validEndpoint(body.endpoint));
    return json(200, { ok: true });
  } catch (err) {
    return fail(err);
  }
}
