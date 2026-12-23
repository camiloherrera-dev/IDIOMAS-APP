// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { ENTITLEMENTS_DDL, entitlementOf, hashCode, keepEarlierAccounts, redeemCode } from './entitlements';
import { pgliteDb } from './pglite';
import type { Db } from './rowstore';

let pg: PGlite;
let db: Db;
const DAY = 86_400_000;
const CODE = 'ABCD-EFGH-JKLM-NPQR';
const addCode = (code: string, days: number | null = null, expires: string | null = null) =>
  pg.query(`INSERT INTO unlock_codes (hash, days, expires_at) VALUES ($1, $2, $3)`, [hashCode(code), days, expires]);

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`CREATE TABLE "user" (id text PRIMARY KEY)`);
  // las tablas se pueden crear otra vez sin problema
  for (const sql of [...ENTITLEMENTS_DDL, ...ENTITLEMENTS_DDL]) await pg.exec(sql);
  await pg.exec(`INSERT INTO "user" (id) VALUES ('ana'), ('beto')`);
  db = pgliteDb(pg);
});

describe('permiso de versión completa', () => {
  it('nadie lo tiene por defecto', async () => {
    expect(await entitlementOf(db, 'ana')).toEqual({ full: false, expiresAt: null });
  });

  it('un código vale una sola vez, aunque lo canjeen dos a la vez', async () => {
    await addCode(CODE);
    const results = await Promise.all([redeemCode(db, 'ana', 'abcd efgh jklm npqr'), redeemCode(db, 'beto', CODE)]);
    expect(results.sort()).toEqual(['invalid', 'ok']);
    const full = [(await entitlementOf(db, 'ana')).full, (await entitlementOf(db, 'beto')).full];
    expect(full.filter(Boolean)).toHaveLength(1);
  });

  it('rechaza los inventados, cortos y vencidos, y no gasta un código si ya lo tenía', async () => {
    await addCode('VENC-VENC-VENC-VENC', null, '2020-01-01');
    for (const c of ['VENC-VENC-VENC-VENC', 'ZZZZ-ZZZZ-ZZZZ-ZZZZ', '', "'; DROP TABLE entitlements; --"])
      expect(await redeemCode(db, 'ana', c)).toBe('invalid');
    await addCode(CODE);
    await addCode('OTRO-OTRO-OTRO-OTRO');
    expect(await redeemCode(db, 'ana', CODE)).toBe('ok');
    expect(await redeemCode(db, 'ana', 'OTRO-OTRO-OTRO-OTRO')).toBe('already');
    expect(await redeemCode(db, 'beto', 'OTRO-OTRO-OTRO-OTRO')).toBe('ok');
  });

  it('con días vence, y otro código suma', async () => {
    await addCode(CODE, 30);
    await addCode('MASD-MASD-MASD-MASD', 10);
    await redeemCode(db, 'ana', CODE);
    await redeemCode(db, 'ana', 'MASD-MASD-MASD-MASD');
    const { expiresAt } = await entitlementOf(db, 'ana');
    expect(Math.round((expiresAt! - Date.now()) / DAY)).toBe(40);
    await pg.exec(`UPDATE entitlements SET expires_at = now() - interval '1 minute'`);
    expect((await entitlementOf(db, 'ana')).full).toBe(false);
  });

  it('borrar la cuenta no deja el código libre', async () => {
    await addCode(CODE);
    await redeemCode(db, 'ana', CODE);
    await pg.exec(`DELETE FROM "user" WHERE id = 'ana'`);
    expect(await redeemCode(db, 'beto', CODE)).toBe('invalid');
  });

  it('las cuentas anteriores conservan todo, una sola vez y nunca desde una vista previa', async () => {
    expect(await keepEarlierAccounts(db, {})).toBe(0);
    expect(await keepEarlierAccounts(db, { VITE_LOCKED: '1', VERCEL_ENV: 'preview' })).toBe(0);
    expect(await keepEarlierAccounts(db, { VITE_LOCKED: '1', VERCEL_ENV: 'production' })).toBe(2);
    await pg.exec(`INSERT INTO "user" (id) VALUES ('nueva')`);
    expect(await keepEarlierAccounts(db, { VITE_LOCKED: '1', VERCEL_ENV: 'production' })).toBe(0);
    expect((await entitlementOf(db, 'ana')).full).toBe(true);
    expect((await entitlementOf(db, 'nueva')).full).toBe(false);
  });
});
