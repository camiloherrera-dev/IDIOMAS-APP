/**
 * Permiso de versión completa de la cuenta.
 *   GET  /api/entitlement           → { full, expiresAt }
 *   POST /api/entitlement { code }  → { full, expiresAt }   canjea un código de un solo uso
 */
import { accountsEnabled, sessionUser } from './_lib/auth.js';
import { asDb, getPool } from './_lib/db.js';
import { entitlementOf, redeemCode } from './_lib/entitlements.js';
import { fail, HttpError, json, readJson, sameOrigin } from './_lib/http.js';
import { clientIp, enforce, RULES } from './_lib/limits.js';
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
    return json(200, await entitlementOf(asDb(getPool()), user.id));
  } catch (err) {
    return fail(err);
  }
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) throw new HttpError(403, 'Origen no permitido.');
    const user = await userOf(request);
    const db = asDb(getPool());
    await enforce(db, `canje:${user.id}`, RULES.redeemUser);
    await enforce(db, `canje-ip:${clientIp(request)}`, RULES.redeemIp);
    const { code } = await readJson(request, 1000);
    const result = await redeemCode(db, user.id, typeof code === 'string' ? code : '');
    if (result === 'invalid') throw new HttpError(404, 'Ese código no es válido o ya se usó.');
    return json(200, await entitlementOf(db, user.id));
  } catch (err) {
    return fail(err);
  }
}
