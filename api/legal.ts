/**
 * Aceptación de los términos y de la política de datos.
 *   GET  /api/legal              → { version }   la última que aceptó la cuenta, o null
 *   POST /api/legal { version }  → { version }
 */
import { accountsEnabled, sessionUser } from './_lib/auth.js';
import { asDb, getPool } from './_lib/db.js';
import { fail, HttpError, json, readJson, sameOrigin } from './_lib/http.js';
import { acceptedVersion, acceptVersion, isVersion } from './_lib/legal.js';
import { enforce, RULES } from './_lib/limits.js';
import { ensureSchema } from './_lib/schema.js';

async function userOf(request: Request) {
  if (!accountsEnabled()) throw new HttpError(503, 'Las cuentas no están configuradas en este servidor.');
  await ensureSchema();
  const user = await sessionUser(request);
  if (!user) throw new HttpError(401, 'Inicia sesión primero.');
  return user;
}

export async function GET(request: Request) {
  try {
    const user = await userOf(request);
    return json(200, { version: await acceptedVersion(asDb(getPool()), user.id) });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) throw new HttpError(403, 'Origen no permitido.');
    const user = await userOf(request);
    const db = asDb(getPool());
    await enforce(db, `legal:${user.id}`, RULES.legal);
    const { version } = await readJson(request, 200);
    if (!isVersion(version)) throw new HttpError(400, 'Versión no válida.');
    await acceptVersion(db, user.id, version);
    return json(200, { version: await acceptedVersion(db, user.id) });
  } catch (err) {
    return fail(err);
  }
}
