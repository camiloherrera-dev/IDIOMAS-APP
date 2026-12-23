/**
 * Better Auth: registro, inicio de sesión, Google, sesión y cierre.
 *
 * Vercel no tiene rutas "catch-all" en /api fuera de Next.js, así que vercel.json reescribe
 * /api/auth/<ruta> a /api/auth?__auth=<ruta> y aquí se reconstruye la URL original.
 */
import { accountsEnabled, getAuth } from './_lib/auth.js';
import { asDb, getPool } from './_lib/db.js';
import { fail, HttpError, json, readBytes } from './_lib/http.js';
import { hit, RULES } from './_lib/limits.js';
import { ensureSchema } from './_lib/schema.js';

/** un registro o un inicio de sesión caben de sobra */
const MAX_BODY = 20_000;

async function restore(request: Request): Promise<Request> {
  const url = new URL(request.url);
  const path = url.searchParams.get('__auth');
  if (path !== null) {
    url.searchParams.delete('__auth');
    url.pathname = `/api/auth/${path.replace(/^\/+/, '')}`;
  }
  const { method, headers } = request;
  const body = method === 'GET' || method === 'HEAD' ? undefined : await readBytes(request, MAX_BODY);
  return new Request(url, { method, headers, body: body?.byteLength ? body : undefined });
}

async function handle(request: Request): Promise<Response> {
  if (!accountsEnabled()) return json(503, { error: 'Las cuentas no están configuradas en este servidor.' });
  try {
    await ensureSchema();
    const restored = await restore(request);
    if (request.method === 'POST' && new URL(restored.url).pathname.includes('/sign-up/')) {
      // además del límite por IP de Better Auth: tope de cuentas nuevas al día para toda la app
      if (!(await hit(asDb(getPool()), 'signup:total', RULES.signUpTotal)))
        throw new HttpError(429, 'Hoy se crearon muchas cuentas. Inténtalo mañana.');
    }
    return await getAuth().handler(restored);
  } catch (err) {
    return fail(err);
  }
}

export const GET = handle;
export const POST = handle;
