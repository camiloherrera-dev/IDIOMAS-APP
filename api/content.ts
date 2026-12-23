/**
 * Contenido de la versión completa: un nivel de un curso, o lo que no es de un nivel (glosario y lista de audios).
 *   GET /api/content?lang=de&part=A2     GET /api/content?lang=de&part=extra
 * Pide sesión y permiso. Los archivos van con la función (includeFiles en vercel.json), no con la web.
 */
import { createHash } from 'node:crypto';
import { accountsEnabled, sessionUser } from './_lib/auth.js';
import { courseIds, readCourse, readExtra } from './_lib/course-files.js';
import { asDb, getPool } from './_lib/db.js';
import { entitlementOf } from './_lib/entitlements.js';
import { fail, HttpError } from './_lib/http.js';
import { enforce, RULES } from './_lib/limits.js';
import { ensureSchema } from './_lib/schema.js';

const ready = new Map<string, { body: string; etag: string }>();

function readLevel(root: string, lang: string, level: string) {
  const { levels, parts } = readCourse(root, lang);
  return levels.includes(level) ? parts[level] : undefined;
}

function partOf(lang: string, part: string) {
  const key = `${lang}:${part}`;
  const hit = ready.get(key);
  if (hit) return hit;
  const root = process.cwd();
  if (!courseIds(root).includes(lang)) throw new HttpError(404, 'Ese curso no existe.');
  const data = part === 'extra' ? readExtra(root, lang) : readLevel(root, lang, part);
  if (!data) throw new HttpError(404, 'Ese nivel no existe.');
  const body = JSON.stringify(data);
  const out = { body, etag: `"${createHash('sha256').update(body).digest('hex').slice(0, 24)}"` };
  ready.set(key, out);
  return out;
}

export async function GET(request: Request) {
  try {
    if (!accountsEnabled()) throw new HttpError(503, 'Las cuentas no están configuradas en este servidor.');
    await ensureSchema();
    const user = await sessionUser(request);
    if (!user) throw new HttpError(401, 'Inicia sesión primero.');
    const db = asDb(getPool());
    if (!(await entitlementOf(db, user.id)).full) throw new HttpError(403, 'Este nivel está en la versión completa.');
    await enforce(db, `contenido:${user.id}`, RULES.content);
    const params = new URL(request.url).searchParams;
    const lang = params.get('lang') ?? '';
    const part = params.get('part') ?? '';
    if (!/^[a-z]{2}$/.test(lang) || !/^[A-Za-z0-9]{2,8}$/.test(part)) throw new HttpError(400, 'Petición inválida.');
    const { body, etag } = partOf(lang, part);
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-cache', ETag: etag, Vary: 'Cookie' };
    if (request.headers.get('if-none-match')?.replace(/^W\//, '') === etag) return new Response(null, { status: 304, headers });
    return new Response(body, { status: 200, headers });
  } catch (err) {
    return fail(err);
  }
}
