// @vitest-environment node
import { readFileSync } from 'node:fs';
import { createECDH, randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as webpush from 'web-push';
import { OPCIONES } from '../src/core/opciones';
import {
  GoneError,
  localParts,
  parseSubscription,
  pushKey,
  REMINDERS_DDL,
  reminderFor,
  saveReminder,
  sendDue,
} from './_lib/reminders';
import { pgliteDb } from './_lib/pglite';
import { pushRows, ROWS_DDL, type Db } from './_lib/rowstore';

const device = (id: string) => {
  const ecdh = createECDH('prime256v1');
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${id}`,
    p256dh: ecdh.generateKeys('base64url'),
    auth: randomBytes(16).toString('base64url'),
  };
};
const sub = (id: string, hour = 20, tz = 'America/Bogota') => ({ ...device(id), hour, tz });
const stat = (date: string, p: object = {}) => ({
  key: `${date}:de`,
  date,
  langId: 'de',
  xp: 40,
  ms: 1,
  reviews: 0,
  answered: 1,
  correct: 1,
  counts: { newLesson: 1 },
  ...p,
});

describe('qué aviso toca', () => {
  const T = '2027-01-02';
  it('no avisa si hoy ya estudió', () => {
    expect(reminderFor([stat(T)], T, T)).toBeUndefined();
    expect(reminderFor([stat(T, { counts: {}, goalMet: true })], T, T)).toBeUndefined();
    // abrir la app o repetir una lección no cuenta para la racha: sí avisa
    expect(reminderFor([stat(T, { counts: { lesson: 1 } })], T, T)).toBeDefined();
  });
  it('dice la racha de verdad, también al cambiar de año, y la meta si la eligió', () => {
    const m = reminderFor([stat('2026-12-30'), stat('2026-12-31'), stat('2027-01-01')], T, T, 3)!;
    expect(m.body).toMatch(/\b[34]\b/);
    expect(m.body).toContain('3 lecciones');
    expect(m.body).not.toMatch(/[{}]/);
  });
  it('sin racha no la menciona, y se pausa si lleva mucho sin venir', () => {
    expect(OPCIONES.recordatorio.sinRacha).toContain(reminderFor([stat('2026-12-28')], T, '2026-12-01')!.body);
    expect(reminderFor([stat('2026-12-18')], T, '2026-12-01')).toBeUndefined();
    expect(reminderFor([], T, '2026-12-30')).toBeDefined();
  });
  it('usa la fecha y la hora de la persona', () => {
    const now = new Date('2027-01-01T01:30:00Z');
    expect(localParts(now, 'America/Bogota')).toEqual({ date: '2026-12-31', hour: 20 });
    expect(localParts(new Date('2027-01-01T05:10:00Z'), 'America/Bogota')).toEqual({ date: '2027-01-01', hour: 0 });
  });
});

describe('suscripciones', () => {
  it('solo acepta los servicios de avisos de los navegadores, horas y zonas válidas', () => {
    expect(parseSubscription(sub('a'))).toMatchObject({ hour: 20 });
    expect(parseSubscription({ ...sub('a'), endpoint: 'https://web.push.apple.com/abc' })).toBeTruthy();
    for (const endpoint of [
      'http://fcm.googleapis.com/x',
      'https://evil.com/fcm.googleapis.com',
      'https://fcm.googleapis.com.evil.com/x',
      'https://169.254.169.254/',
      'https://fcm.googleapis.com:8443/x',
      '',
    ])
      expect(() => parseSubscription({ ...sub('a'), endpoint }), endpoint).toThrow();
    for (const bad of [{ hour: 24 }, { hour: 2 }, { hour: 7.5 }, { tz: 'Marte/Base' }, { p256dh: 'abc' }, { auth: '' }])
      expect(() => parseSubscription({ ...sub('a'), ...bad })).toThrow();
  });
  it('sin las tres variables la función está apagada', () => {
    expect(pushKey({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b' })).toBeNull();
    expect(pushKey({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', CRON_SECRET: 'c' })).toBe('a');
  });
  it('Vercel llama las 24 horas y cada tarea es una vez al día (límite del plan gratis)', () => {
    const { crons } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { crons: { path: string; schedule: string }[] };
    expect(crons.map((c) => c.schedule)).toEqual(Array.from({ length: 24 }, (_, h) => `0 ${h} * * *`));
    expect(crons.every((c) => c.path.startsWith('/api/reminders'))).toBe(true);
  });
});

describe('envío', () => {
  let pg: PGlite;
  let db: Db;
  const NOW = new Date('2027-01-02T01:20:00Z'); // 1 de enero, 8:20 p. m. en Bogotá
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(`CREATE TABLE "user" (id text PRIMARY KEY, "createdAt" timestamptz NOT NULL DEFAULT now())`);
    for (const q of [...ROWS_DDL, ...REMINDERS_DDL]) await pg.exec(q);
    db = pgliteDb(pg);
  });
  beforeEach(async () => {
    await pg.exec(
      `DELETE FROM lingo_reminders; DELETE FROM lingo_rows; DELETE FROM "user"; INSERT INTO "user" (id) VALUES ('ana'), ('beto')`,
    );
  });
  const run = async (now: Date, fail?: () => Error) => {
    const sent: string[] = [];
    const r = await sendDue(db, now, async (s) => {
      if (fail) throw fail();
      sent.push(s.endpoint.split('/').pop()!);
    });
    return { ...r, to: sent.sort() };
  };
  const at = async (created: string) => pg.query(`UPDATE lingo_reminders SET created_at = $1`, [created]);

  it('avisa a su hora, una vez al día, y a nadie más', async () => {
    await saveReminder(db, 'ana', sub('ocho', 20));
    await saveReminder(db, 'ana', sub('nueve', 21));
    await saveReminder(db, 'beto', sub('madrid', 20, 'Europe/Madrid'));
    await at('2026-12-31T12:00:00Z');
    expect((await run(new Date('2027-01-02T00:59:00Z'))).to).toEqual([]);
    expect((await run(NOW)).to).toEqual(['ocho']);
    expect((await run(new Date('2027-01-02T01:50:00Z'))).to).toEqual([]);
    expect((await run(new Date('2027-01-02T02:05:00Z'))).to).toEqual(['nueve']);
    expect((await run(new Date('2027-01-03T01:05:00Z'))).to).toEqual(['ocho']);
  });
  it('si el servidor se atrasa avisa dentro del margen; después, no', async () => {
    await saveReminder(db, 'ana', sub('tarde', 18));
    await at('2026-12-31T12:00:00Z');
    expect((await run(new Date('2027-01-02T02:10:00Z'))).to).toEqual([]); // 9:10 p. m., margen de 3 h ya pasado
    expect((await run(NOW)).to).toEqual(['tarde']);
  });
  it('no avisa a quien ya estudió ese día en su calendario', async () => {
    await saveReminder(db, 'ana', sub('ana'));
    await saveReminder(db, 'beto', sub('beto'));
    await at('2026-12-31T12:00:00Z');
    const d = stat('2027-01-01');
    await pushRows(db, 'ana', null, [{ tbl: 'dailyStats', id: d.key, data: d }]);
    expect(await run(NOW)).toMatchObject({ to: ['beto'], skipped: 1 });
  });
  it('borra las suscripciones vencidas y reintenta los fallos pasajeros', async () => {
    await saveReminder(db, 'ana', sub('a'));
    await at('2026-12-31T12:00:00Z');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await run(NOW, () => new Error('sin red'))).toMatchObject({ failed: 1 });
    expect((await run(NOW)).to).toEqual(['a']);
    await saveReminder(db, 'ana', sub('b', 19));
    await at('2026-12-31T12:00:00Z');
    expect(await run(NOW, () => new GoneError())).toMatchObject({ gone: 1 });
    expect((await pg.query(`SELECT 1 FROM lingo_reminders`)).rows).toHaveLength(1);
  });
  it('dos llamadas a la vez no mandan dos avisos, y hay un tope de dispositivos', async () => {
    await saveReminder(db, 'ana', sub('uno'));
    await at('2026-12-31T12:00:00Z');
    const [x, y] = await Promise.all([run(NOW), run(NOW)]);
    expect(x.sent + y.sent).toBe(1);
    for (let i = 0; i < 14; i++) await saveReminder(db, 'ana', sub(`d${i}`));
    const { rows } = await pg.query<{ endpoint: string }>(`SELECT endpoint FROM lingo_reminders`);
    expect(rows).toHaveLength(10);
    expect(rows.some((r) => r.endpoint.endsWith('/d13'))).toBe(true);
  });
});

describe('la función completa', () => {
  const ORIGIN = 'http://localhost:4998';
  let pg: PGlite;
  let socket: PGLiteSocketServer;
  let api: typeof import('./reminders');
  let auth: typeof import('./auth');
  beforeAll(async () => {
    pg = await PGlite.create();
    socket = new PGLiteSocketServer({ db: pg, port: 54_898, host: '127.0.0.1' });
    await socket.start();
    const keys = webpush.generateVAPIDKeys();
    for (const [k, v] of Object.entries({
      DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54898/postgres?sslmode=disable',
      PG_POOL_MAX: '1',
      BETTER_AUTH_SECRET: 'solo-para-pruebas-0123456789abcdefghij',
      BETTER_AUTH_URL: ORIGIN,
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
      CRON_SECRET: 'secreto-del-cron',
    }))
      vi.stubEnv(k, v);
    api = await import('./reminders');
    auth = await import('./auth');
  }, 60_000);
  afterAll(async () => {
    await (await import('./_lib/db')).getPool().end();
    await socket.stop();
    await pg.close();
    vi.unstubAllEnvs();
  });
  const req = (method: string, body?: unknown, headers: Record<string, string> = {}) =>
    new Request(`${ORIGIN}/api/reminders`, {
      method,
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'x-real-ip': '203.0.113.8', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });

  it('el envío solo lo dispara quien tiene el secreto', async () => {
    expect((await api.GET(req('GET'))).status).toBe(401);
    expect((await api.GET(req('GET', undefined, { authorization: 'Bearer otro' }))).status).toBe(401);
    const ok = await api.GET(req('GET', undefined, { authorization: 'Bearer secreto-del-cron' }));
    expect(await ok.json()).toMatchObject({ due: 0, sent: 0 });
  });

  it('pide sesión y mismo origen; nadie borra ni prueba el aviso de otra persona', async () => {
    const enter = async (email: string) => {
      const r = await auth.POST(
        new Request(`${ORIGIN}/api/auth/sign-up/email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'x-real-ip': '203.0.113.8' },
          body: JSON.stringify({ name: 'Ana', email, password: 'clave-segura-123' }),
        }),
      );
      return r.headers
        .getSetCookie()
        .map((c) => c.split(';')[0])
        .join('; ');
    };
    const s = sub('real');
    expect((await api.POST(req('POST', s))).status).toBe(401);
    const ana = await enter('ana@example.com');
    const beto = await enter('beto@example.com');
    expect((await api.POST(req('POST', s, { cookie: ana, Origin: 'https://evil.com' }))).status).toBe(403);
    expect((await api.POST(req('POST', s, { cookie: ana }))).status).toBe(200);
    const count = async () => (await pg.query(`SELECT 1 FROM lingo_reminders`)).rows.length;
    expect((await api.POST(req('POST', { endpoint: s.endpoint, test: true }, { cookie: beto }))).status).toBe(404);
    await api.DELETE(req('DELETE', { endpoint: s.endpoint }, { cookie: beto }));
    expect(await count()).toBe(1);
    await api.DELETE(req('DELETE', { endpoint: s.endpoint }, { cookie: ana }));
    expect(await count()).toBe(0);
  });

  it('el aviso se cifra con las claves del dispositivo', () => {
    const d = device('x');
    const r = webpush.generateRequestDetails({ endpoint: d.endpoint, keys: d }, '{"title":"Seki"}', {
      vapidDetails: {
        subject: 'https://idiomas-app-xi.vercel.app',
        publicKey: process.env.VAPID_PUBLIC_KEY!,
        privateKey: process.env.VAPID_PRIVATE_KEY!,
      },
    });
    expect(r.headers['Content-Encoding']).toBe('aes128gcm');
    expect(String(r.body)).not.toContain('Seki');
  });
});
