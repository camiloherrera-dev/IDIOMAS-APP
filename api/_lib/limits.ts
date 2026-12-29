/**
 * Límite de peticiones por clave (usuario o IP), guardado en Postgres para que valga entre instancias.
 * Better Auth tiene el suyo para /api/auth; este cubre las demás funciones.
 */
import { HttpError } from './http.js';
import type { Sql } from './rowstore.js';

export const LIMITS_DDL = [
  `CREATE TABLE IF NOT EXISTS lingo_limits (
     key      text        PRIMARY KEY,
     count    integer     NOT NULL,
     reset_at timestamptz NOT NULL
   )`,
];

export interface Rule {
  /** segundos */
  window: number;
  max: number;
}

export const RULES = {
  // una primera subida grande son unos cientos de lotes; si se pasa, la app sigue en el próximo intento
  rows: { window: 60, max: 300 },
  legacyImport: { window: 3600, max: 10 },
  legacySync: { window: 60, max: 30 },
  redeemUser: { window: 3600, max: 10 },
  redeemIp: { window: 3600, max: 30 },
  // un idioma completo son 5 o 6 partes
  content: { window: 3600, max: 150 },
  // cambiar la hora, activar o pedir un aviso de prueba
  reminders: { window: 3600, max: 40 },
  legal: { window: 3600, max: 20 },
  mailTo: { window: 3600, max: 3 },
  mailTotal: { window: 24 * 3600, max: 200 },
  signUpTotal: { window: 24 * 3600, max: 200 },
} as const satisfies Record<string, Rule>;

/** cuenta una petición; devuelve false si ya pasó el máximo de la ventana */
export async function hit(db: Sql, key: string, rule: Rule): Promise<boolean> {
  const { rows } = await db.query<{ count: number }>(
    `INSERT INTO lingo_limits AS l (key, count, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (key) DO UPDATE SET
       count    = CASE WHEN l.reset_at <= now() THEN 1 ELSE l.count + 1 END,
       reset_at = CASE WHEN l.reset_at <= now() THEN EXCLUDED.reset_at ELSE l.reset_at END
     RETURNING count`,
    [key.slice(0, 300), rule.window],
  );
  if (Math.random() < 0.01) await db.query(`DELETE FROM lingo_limits WHERE reset_at < now() - interval '1 hour'`);
  return Number(rows[0].count) <= rule.max;
}

export async function enforce(db: Sql, key: string, rule: Rule): Promise<void> {
  if (!(await hit(db, key, rule))) throw new HttpError(429, 'Demasiadas peticiones. Espera un poco y vuelve a intentarlo.');
}

/** IP del cliente. Vercel escribe x-real-ip y descarta la que mande el cliente. */
export const clientIp = (request: Request): string => request.headers.get('x-real-ip')?.trim() || 'sin-ip';
