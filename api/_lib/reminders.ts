/**
 * Recordatorio diario: quién lo pidió, a qué hora y si hoy toca enviarlo.
 *
 * Cada dispositivo guarda su suscripción de Web Push con la hora y la zona horaria. Vercel llama a
 * `/api/reminders` una vez por hora (`crons` en vercel.json) y aquí se decide a quién avisar.
 */
import * as webpush from 'web-push';
import { computeStreak, streakDay } from '../../src/core/gamification/streak.js';
import { OPCIONES } from '../../src/core/opciones.js';
import type { DailyStatRow } from '../../src/db/index.js';
import { HttpError } from './http.js';
import type { Sql } from './rowstore.js';

const R = OPCIONES.recordatorio;

export const REMINDERS_DDL = [
  `CREATE TABLE IF NOT EXISTS lingo_reminders (
     endpoint   text        PRIMARY KEY,
     user_id    text        NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
     p256dh     text        NOT NULL,
     auth       text        NOT NULL,
     hour       smallint    NOT NULL,
     tz         text        NOT NULL,
     last_sent  text,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS lingo_reminders_user ON lingo_reminders (user_id)`,
];

/** clave pública para suscribirse, o null si el servidor no tiene las claves o la función está apagada */
export const pushKey = (env: Record<string, string | undefined> = process.env): string | null =>
  R.activo && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.CRON_SECRET ? env.VAPID_PUBLIC_KEY : null;

/** servicios de avisos de los navegadores: el servidor no llama a ninguna otra dirección */
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
];
const DEVICES_PER_USER = 10;

export interface Subscription {
  endpoint: string;
  p256dh: string;
  auth: string;
  hour: number;
  tz: string;
}

export function validEndpoint(raw: unknown): string {
  try {
    const url = new URL(String(raw));
    if (url.protocol === 'https:' && !url.port && !url.username && url.href.length <= 1000)
      if (PUSH_HOSTS.some((h) => h.test(url.hostname))) return url.href;
  } catch {
    /* sigue abajo */
  }
  throw new HttpError(400, 'Este navegador no admite los avisos.');
}

export function parseSubscription(body: Record<string, unknown>): Subscription {
  const endpoint = validEndpoint(body.endpoint);
  const key = (v: unknown, bytes: number) => {
    if (typeof v === 'string' && /^[A-Za-z0-9_-]+={0,2}$/.test(v) && Buffer.from(v, 'base64url').length === bytes) return v;
    throw new HttpError(400, 'Suscripción inválida.');
  };
  const hour = Number(body.hour);
  if (!Number.isInteger(hour) || hour < R.primeraHora || hour > R.ultimaHora) throw new HttpError(400, 'Hora inválida.');
  const tz = String(body.tz);
  try {
    if (tz.length > 60) throw new RangeError();
    localParts(new Date(), tz);
  } catch {
    throw new HttpError(400, 'Zona horaria inválida.');
  }
  return { endpoint, p256dh: key(body.p256dh, 65), auth: key(body.auth, 16), hour, tz };
}

/** fecha (YYYY-MM-DD) y hora en la zona de la persona */
export function localParts(now: Date, tz: string): { date: string; hour: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

export async function saveReminder(db: Sql, userId: string, s: Subscription) {
  // al cambiar la hora se puede volver a avisar hoy; si solo se refresca la suscripción, no
  await db.query(
    `INSERT INTO lingo_reminders AS r (endpoint, user_id, p256dh, auth, hour, tz) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (endpoint) DO UPDATE SET user_id = $2, p256dh = $3, auth = $4, hour = $5, tz = $6,
       last_sent = CASE WHEN r.hour = $5 AND r.user_id = $2 THEN r.last_sent END`,
    [s.endpoint, userId, s.p256dh, s.auth, s.hour, s.tz],
  );
  await db.query(
    `DELETE FROM lingo_reminders WHERE user_id = $1 AND endpoint NOT IN
       (SELECT endpoint FROM lingo_reminders WHERE user_id = $1 ORDER BY (endpoint = $2) DESC, created_at DESC LIMIT ${DEVICES_PER_USER})`,
    [userId, s.endpoint],
  );
}

export const removeReminder = (db: Sql, userId: string, endpoint: string) =>
  db.query(`DELETE FROM lingo_reminders WHERE user_id = $1 AND endpoint = $2`, [userId, endpoint]);

// ---------- qué decir y a quién ----------

/** mediodía de una fecha, para calcular la racha con el calendario de la persona y no con el del servidor */
const noon = (date: string) => new Date(`${date}T12:00:00`);
const dayDiff = (a: string, b: string) => Math.round((noon(a).getTime() - noon(b).getTime()) / 86_400_000);

type Stat = Pick<DailyStatRow, 'date' | 'xp' | 'goalMet' | 'reviewsCleared' | 'counts'>;

/**
 * El aviso de hoy, o undefined si no toca: ya estudió (o cumplió la meta, según `noAvisarSi`),
 * o lleva demasiados días sin venir. `since`: el día en que activó el recordatorio.
 */
export function reminderFor(
  stats: Stat[],
  today: string,
  since: string,
  dailyLessons = 0,
): { title: string; body: string } | undefined {
  const rows = stats as DailyStatRow[];
  const todays = rows.filter((r) => r.date === today);
  if (todays.some((r) => (R.noAvisarSi === 'meta' ? r.goalMet : streakDay(r)))) return undefined;
  const last = rows
    .filter((r) => r.xp > 0)
    .map((r) => r.date)
    .concat(since)
    .sort()
    .at(-1)!;
  if (dayDiff(today, last) > R.pausaTrasDias) return undefined;

  const streak = computeStreak(
    rows.filter(streakDay).map((r) => r.date),
    noon(today),
  ).current;
  const texts = streak >= 2 ? R.conRacha : R.sinRacha;
  const n = Math.abs(dayDiff(today, '2026-01-01')) % texts.length;
  const vars: Record<string, number> = { dias: streak, siguiente: streak + 1, lecciones: dailyLessons };
  const text = texts[n] + (dailyLessons > 1 ? R.meta : '');
  return { title: R.titulo, body: text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) };
}

export type Send = (s: { endpoint: string; p256dh: string; auth: string }, payload: string) => Promise<void>;
/** el navegador ya no quiere avisos en esa dirección (desinstaló la app o quitó el permiso) */
export class GoneError extends Error {}

export const sendPush: Send = async (s, payload) => {
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
      vapidDetails: {
        subject: process.env.BETTER_AUTH_URL?.startsWith('https://')
          ? process.env.BETTER_AUTH_URL
          : 'https://idiomas-app-xi.vercel.app',
        publicKey: process.env.VAPID_PUBLIC_KEY!,
        privateKey: process.env.VAPID_PRIVATE_KEY!,
      },
      TTL: R.margenHoras * 3600,
      timeout: 10_000,
    });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) throw new GoneError();
    throw err;
  }
};

export const payloadOf = (m: { title: string; body: string }) => JSON.stringify({ ...m, tag: 'recordatorio' });

interface Row {
  endpoint: string;
  user_id: string;
  p256dh: string;
  auth: string;
  hour: number;
  tz: string;
  last_sent: string | null;
  created_at: Date | string;
}

/** envía los avisos que tocan ahora. Se puede llamar varias veces por hora: cada persona recibe uno al día. */
export async function sendDue(db: Sql, now: Date, send: Send = sendPush) {
  const { rows } = await db.query<Row>(`SELECT * FROM lingo_reminders`);
  const due = rows
    .map((r) => ({ ...r, ...{ local: localParts(now, r.tz) } }))
    .filter((r) => r.last_sent !== r.local.date && r.local.hour >= r.hour && r.local.hour < r.hour + R.margenHoras);
  const result = { due: due.length, sent: 0, skipped: 0, gone: 0, failed: 0 };
  if (!due.length) return result;

  const found = await db.query<{ user_id: string; tbl: string; data: Record<string, unknown> | null }>(
    `SELECT user_id, tbl, data FROM lingo_rows WHERE user_id = ANY($1::text[]) AND tbl IN ('dailyStats', 'profile') AND NOT deleted`,
    [[...new Set(due.map((r) => r.user_id))]],
  );
  const stats = new Map<string, Stat[]>();
  const lessons = new Map<string, number>();
  for (const f of found.rows) {
    if (f.tbl === 'profile') lessons.set(f.user_id, Number(f.data?.dailyLessons) || 0);
    else if (f.data) stats.set(f.user_id, [...(stats.get(f.user_id) ?? []), f.data as unknown as Stat]);
  }

  const one = async (r: (typeof due)[number]) => {
    const since = localParts(new Date(r.created_at), r.tz).date;
    const message = reminderFor(stats.get(r.user_id) ?? [], r.local.date, since, lessons.get(r.user_id));
    if (!message) return void result.skipped++;
    // se aparta antes de enviar: si dos llamadas coinciden, solo una lo manda
    const mine = await db.query(
      `UPDATE lingo_reminders SET last_sent = $2 WHERE endpoint = $1 AND last_sent IS DISTINCT FROM $2 RETURNING endpoint`,
      [r.endpoint, r.local.date],
    );
    if (!mine.rows.length) return;
    try {
      await send(r, payloadOf(message));
      result.sent++;
    } catch (err) {
      if (err instanceof GoneError) {
        await db.query(`DELETE FROM lingo_reminders WHERE endpoint = $1`, [r.endpoint]);
        result.gone++;
      } else {
        // se intenta de nuevo en la próxima llamada, mientras no pase el margen
        await db.query(`UPDATE lingo_reminders SET last_sent = $2 WHERE endpoint = $1`, [r.endpoint, r.last_sent]);
        console.error('recordatorio no enviado:', err instanceof Error ? err.message : err);
        result.failed++;
      }
    }
  };
  for (let i = 0; i < due.length; i += 20) await Promise.all(due.slice(i, i + 20).map(one));
  return result;
}
