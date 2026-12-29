// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/** las funciones de verdad (Better Auth incluido) contra una base PGlite */
const ORIGIN = 'http://localhost:4999';
const dir = mkdtempSync(join(tmpdir(), 'cuentas-'));
const OUTBOX = join(dir, 'correos.jsonl');
let pg: PGlite;
let socket: PGLiteSocketServer;
let auth: typeof import('./auth');
let rows: typeof import('./rows');
let content: typeof import('./content');
let entitlement: typeof import('./entitlement');
let legal: typeof import('./legal');

beforeAll(async () => {
  pg = await PGlite.create();
  socket = new PGLiteSocketServer({ db: pg, port: 54_899, host: '127.0.0.1' });
  await socket.start();
  vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@127.0.0.1:54899/postgres?sslmode=disable');
  vi.stubEnv('PG_POOL_MAX', '1');
  vi.stubEnv('BETTER_AUTH_SECRET', 'solo-para-pruebas-0123456789abcdefghij');
  vi.stubEnv('BETTER_AUTH_URL', ORIGIN);
  vi.stubEnv('MAIL_OUTBOX', OUTBOX);
  auth = await import('./auth');
  rows = await import('./rows');
  content = await import('./content');
  entitlement = await import('./entitlement');
  legal = await import('./legal');
}, 60_000);

afterAll(async () => {
  await (await import('./_lib/db')).getPool().end();
  await socket.stop();
  await pg.close();
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

const post = (path: string, body: unknown, cookie = '') =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'x-real-ip': '203.0.113.7', cookie },
    body: JSON.stringify(body),
  });
async function signUp(email: string, name = 'Ana') {
  const res = await auth.POST(post('/api/auth/sign-up/email', { name, email, password: 'clave-segura-123' }));
  expect(res.status).toBe(200);
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  return { cookie, user: ((await res.json()) as { user: { id: string; name: string } }).user };
}
const askReset = (email: string) =>
  auth.POST(post('/api/auth/request-password-reset', { email, redirectTo: `${ORIGIN}/restablecer` }));
const reset = (token: string, newPassword: string) => auth.POST(post('/api/auth/reset-password', { token, newPassword }));
const mails = (to: string) => {
  try {
    return readFileSync(OUTBOX, 'utf8')
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as { to: string; text: string; url: string })
      .filter((m) => m.to === to);
  } catch {
    return [];
  }
};
const tokenOf = (url: string) => new URL(url).pathname.split('/').pop()!;

describe('cuentas', () => {
  it('cada cuenta ve solo sus filas y sin sesión no se ve nada', async () => {
    const a = await signUp('ana@example.com');
    const b = await signUp('beto@example.com');
    const card = { tbl: 'cards', id: 'zh:a', data: { id: 'zh:a', note: 'de Ana', due: 1, reps: 0 }, user_id: b.user.id };
    expect((await rows.POST(post('/api/rows', { rows: [card] }, a.cookie))).status).toBe(200);
    const read = async (cookie: string) => rows.GET(new Request(`${ORIGIN}/api/rows?since=0`, { headers: { cookie } }));
    expect(await (await read(a.cookie)).text()).toContain('de Ana');
    expect(await (await read(b.cookie)).json()).toMatchObject({ rows: [] });
    expect((await read('')).status).toBe(401);
  });

  it('al cambiar la contraseña con un enlace, los enlaces anteriores y las sesiones dejan de valer', async () => {
    const { cookie } = await signUp('carla@example.com');
    await askReset('carla@example.com');
    await askReset('carla@example.com');
    await vi.waitFor(() => expect(mails('carla@example.com')).toHaveLength(2));
    const [first, second] = mails('carla@example.com').map((m) => tokenOf(m.url));
    expect((await reset(second, 'clave-nueva-456')).status).toBe(200);
    expect((await reset(first, 'clave-ajena-789')).status).toBe(400);
    expect((await reset(second, 'clave-ajena-789')).status).toBe(400);
    expect((await rows.GET(new Request(`${ORIGIN}/api/rows`, { headers: { cookie } }))).status).toBe(401);
    // abrir el enlace demuestra que el correo es suyo
    const u = await pg.query<{ v: boolean }>(`SELECT "emailVerified" AS v FROM "user" WHERE email = 'carla@example.com'`);
    expect(u.rows[0].v).toBe(true);
  });

  it('el correo no lleva texto de quien creó la cuenta y hay un tope por destinatario', async () => {
    await signUp('diana@example.com', 'Entra a http://otro-sitio.example');
    const answers = [];
    for (let i = 0; i < 6; i++) answers.push(await (await askReset('diana@example.com')).text());
    await vi.waitFor(() => expect(mails('diana@example.com')).toHaveLength(3));
    await new Promise((r) => setTimeout(r, 200));
    expect(mails('diana@example.com')).toHaveLength(3);
    expect(mails('diana@example.com')[0].text).not.toContain('otro-sitio');
    // la respuesta es idéntica exista o no la cuenta, y también al pasar el tope
    answers.push(await (await askReset('nadie@example.com')).text());
    expect(new Set(answers).size).toBe(1);
  });

  it('acota el nombre y la foto', async () => {
    const { cookie, user } = await signUp('eva@example.com', `Eva\n${'x'.repeat(5000)}`);
    expect(user.name.length).toBeLessThanOrEqual(80);
    await auth.POST(post('/api/auth/update-user', { name: 'y'.repeat(5000), image: `data:${'z'.repeat(3000)}` }, cookie));
    const { rows: r } = await pg.query<{ name: string; image: string | null }>(
      `SELECT name, image FROM "user" WHERE email = 'eva@example.com'`,
    );
    expect(r[0].name.length).toBe(80);
    expect(r[0].image).toBeNull();
  });

  it('corta los cuerpos enormes y las ráfagas de peticiones', async () => {
    const { cookie } = await signUp('fabio@example.com');
    const big = await auth.POST(
      post('/api/auth/sign-up/email', { name: 'x'.repeat(50_000), email: 'g@example.com', password: 'x' }),
    );
    expect(big.status).toBe(413);
    const { user } = { user: await pg.query<{ id: string }>(`SELECT id FROM "user" WHERE email = 'fabio@example.com'`) };
    await pg.query(`INSERT INTO lingo_limits VALUES ($1, 300, now() + interval '1 minute')`, [`rows:${user.rows[0].id}`]);
    expect((await rows.GET(new Request(`${ORIGIN}/api/rows`, { headers: { cookie } }))).status).toBe(429);
  });

  it('los niveles cerrados solo salen con permiso, y el permiso solo sale de un código', async () => {
    const { cookie } = await signUp('gina@example.com');
    const get = (query: string, c = cookie, headers = {}) =>
      content.GET(new Request(`${ORIGIN}/api/content?${query}`, { headers: { cookie: c, ...headers } }));
    expect((await get('lang=de&part=B1', '')).status).toBe(401);
    expect((await get('lang=de&part=B1')).status).toBe(403);
    // decir que se tiene el plan no sirve
    const me = { id: 'me', plan: 'full', langs: ['de'], activeLang: 'de', createdAt: 1 };
    await rows.POST(post('/api/rows', { rows: [{ tbl: 'profile', id: 'me', data: me }] }, cookie));
    await entitlement.POST(post('/api/entitlement', { full: true, plan: 'full' }, cookie));
    expect((await get('lang=de&part=B1')).status).toBe(403);
    expect((await get('lang=de&part=extra')).status).toBe(403);

    const { hashCode } = await import('./_lib/entitlements');
    await pg.query(`INSERT INTO unlock_codes (hash) VALUES ($1)`, [hashCode('ABCD-EFGH-JKLM-NPQR')]);
    expect((await entitlement.POST(post('/api/entitlement', { code: 'ABCD-EFGH-JKLM-NPQX' }, cookie))).status).toBe(404);
    const ok = await entitlement.POST(post('/api/entitlement', { code: 'abcd-efgh-jklm-npqr' }, cookie));
    expect(await ok.json()).toEqual({ full: true, expiresAt: null });

    const res = await get('lang=de&part=B1');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('private');
    expect(Object.keys(((await res.json()) as { units: object }).units).length).toBeGreaterThan(5);
    expect((await get('lang=de&part=B1', cookie, { 'if-none-match': res.headers.get('etag')! })).status).toBe(304);
    // no se puede salir de la carpeta de los cursos ni pedir partes raras
    for (const q of [
      'lang=..&part=B1',
      'lang=de&part=../../package',
      'lang=xx&part=A1',
      'lang=de&part=Z9',
      'lang=de&part=constructor',
      '',
    ])
      expect([400, 404], q).toContain((await get(q)).status);
  });

  it('frena a quien prueba códigos', async () => {
    const { cookie } = await signUp('hugo@example.com');
    const status = [];
    for (let i = 0; i < 11; i++)
      status.push((await entitlement.POST(post('/api/entitlement', { code: `MALO-MALO-MALO-${1000 + i}` }, cookie))).status);
    expect(status.slice(0, 10).every((s) => s === 404)).toBe(true);
    expect(status[10]).toBe(429);
  });
});

describe('aceptación de los términos y de la política de datos', () => {
  const get = async (cookie = '') => legal.GET(new Request(`${ORIGIN}/api/legal`, { headers: { cookie } }));

  it('guarda qué versión aceptó cada cuenta y conserva la fecha de la primera vez', async () => {
    expect((await get()).status).toBe(401);
    const { cookie, user } = await signUp('legal@example.com');
    expect(await (await get(cookie)).json()).toEqual({ version: null });
    expect((await legal.POST(post('/api/legal', { version: 'cualquiera' }, cookie))).status).toBe(400);
    expect((await legal.POST(post('/api/legal', { version: '2026-12-29' }, cookie))).status).toBe(200);
    const when = async () =>
      (await pg.query<{ accepted_at: Date }>('SELECT accepted_at FROM legal_acceptances WHERE user_id = $1', [user.id])).rows;
    const first = await when();
    await legal.POST(post('/api/legal', { version: '2026-12-29' }, cookie));
    expect(await when()).toEqual(first);
    await legal.POST(post('/api/legal', { version: '2027-03-01' }, cookie));
    expect(await (await get(cookie)).json()).toEqual({ version: '2027-03-01' });
  });

  it('se borra con la cuenta', async () => {
    const { cookie, user } = await signUp('legal-borrar@example.com');
    await legal.POST(post('/api/legal', { version: '2026-12-29' }, cookie));
    await pg.query('DELETE FROM "user" WHERE id = $1', [user.id]);
    expect((await pg.query('SELECT 1 FROM legal_acceptances WHERE user_id = $1', [user.id])).rows).toEqual([]);
  });
});
