/**
 * Permiso de versión completa. Vive aquí y solo aquí: lo que diga la app sobre su plan no cuenta.
 * Se consigue con un código de un solo uso (npm run unlock-code) o por haber tenido cuenta antes de cerrar los niveles.
 */
import { createHash } from 'node:crypto';
import type { Db, Sql } from './rowstore.js';

export const ENTITLEMENTS_DDL = [
  `CREATE TABLE IF NOT EXISTS entitlements (
     user_id    text        PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
     plan       text        NOT NULL CHECK (plan = 'full'),
     source     text        NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now(),
     expires_at timestamptz
   )`,
  `CREATE TABLE IF NOT EXISTS unlock_codes (
     hash       text        PRIMARY KEY,
     note       text,
     days       integer     CHECK (days > 0),
     created_at timestamptz NOT NULL DEFAULT now(),
     expires_at timestamptz,
     used_by    text        REFERENCES "user"(id) ON DELETE SET NULL,
     used_at    timestamptz
   )`,
  `CREATE TABLE IF NOT EXISTS lingo_migrations (id text PRIMARY KEY, done_at timestamptz NOT NULL DEFAULT now())`,
];

/** los niveles después del primero piden permiso (la misma variable quita su contenido de la compilación) */
export const levelsLocked = (env: Record<string, string | undefined> = process.env) => env.VITE_LOCKED === '1';

/**
 * Una sola vez, al cerrar los niveles: quien ya tenía cuenta conserva todo. Las vistas previas no la corren, porque
 * pueden compartir la base con producción y dejarían fuera a quien se registre entre una cosa y otra.
 */
export async function keepEarlierAccounts(db: Db, env: Record<string, string | undefined> = process.env): Promise<number> {
  if (!levelsLocked(env) || env.VERCEL_ENV === 'preview') return 0;
  return db.tx(async (q) => {
    const first = await q.query(
      `INSERT INTO lingo_migrations (id) VALUES ('cuentas-anteriores') ON CONFLICT DO NOTHING RETURNING id`,
    );
    if (!first.rows.length) return 0;
    const { rows } = await q.query(
      `INSERT INTO entitlements (user_id, plan, source) SELECT id, 'full', 'cuenta-anterior' FROM "user"
       ON CONFLICT DO NOTHING RETURNING user_id`,
    );
    return rows.length;
  });
}

export interface Entitlement {
  full: boolean;
  /** epoch ms; null = no vence */
  expiresAt: number | null;
}

export async function entitlementOf(db: Sql, userId: string): Promise<Entitlement> {
  const { rows } = await db.query<{ expires_at: string | Date | null }>(
    `SELECT expires_at FROM entitlements WHERE user_id = $1 AND plan = 'full' AND (expires_at IS NULL OR expires_at > now())`,
    [userId],
  );
  if (!rows.length) return { full: false, expiresAt: null };
  return { full: true, expiresAt: rows[0].expires_at ? new Date(rows[0].expires_at).getTime() : null };
}

export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const hashCode = (code: string) =>
  createHash('sha256')
    .update(`seki:${normalizeCode(code)}`)
    .digest('hex');

/** canjea un código. `invalid` no distingue entre uno inventado, vencido o ya usado. */
export async function redeemCode(db: Db, userId: string, code: string): Promise<'ok' | 'already' | 'invalid'> {
  if (normalizeCode(code).length < 12) return 'invalid';
  return db.tx(async (q) => {
    // dos canjes a la vez de la misma cuenta no gastan dos códigos
    await q.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`canje:${userId}`]);
    const now = await entitlementOf(q, userId);
    if (now.full && now.expiresAt === null) return 'already';
    const used = await q.query<{ days: number | null }>(
      `UPDATE unlock_codes SET used_by = $2, used_at = now()
       WHERE hash = $1 AND used_at IS NULL AND (expires_at IS NULL OR expires_at > now()) RETURNING days`,
      [hashCode(code), userId],
    );
    if (!used.rows.length) return 'invalid';
    // con días, se suman a lo que le quedaba; sin días, no vence
    await q.query(
      `INSERT INTO entitlements AS e (user_id, plan, source, expires_at)
       VALUES ($1, 'full', 'codigo', now() + make_interval(days => $2::int))
       ON CONFLICT (user_id) DO UPDATE SET plan = 'full', source = 'codigo',
         expires_at = greatest(e.expires_at, now()) + make_interval(days => $2::int)`,
      [userId, used.rows[0].days],
    );
    return 'ok';
  });
}
