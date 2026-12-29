/** Prueba de la autorización de datos y de los términos: qué versión aceptó cada cuenta y cuándo. */
import type { Sql } from './rowstore.js';

export const LEGAL_DDL = [
  `CREATE TABLE IF NOT EXISTS legal_acceptances (
     user_id     text        NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
     version     text        NOT NULL,
     accepted_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, version)
   )`,
];

/** las versiones son fechas: AAAA-MM-DD */
export const isVersion = (v: unknown): v is string => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v);

export async function acceptedVersion(db: Sql, userId: string): Promise<string | null> {
  const { rows } = await db.query<{ version: string }>(
    `SELECT version FROM legal_acceptances WHERE user_id = $1 ORDER BY version DESC LIMIT 1`,
    [userId],
  );
  return rows[0]?.version ?? null;
}

/** la primera aceptación de cada versión es la que vale: no se reescribe su fecha */
export async function acceptVersion(db: Sql, userId: string, version: string): Promise<void> {
  await db.query(`INSERT INTO legal_acceptances (user_id, version) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, version]);
}
