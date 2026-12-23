import { beforeEach, describe, expect, it } from 'vitest';
import { importData } from './backup';
import { db } from './index';

const backup = (tables: Record<string, unknown[]>) => ({
  app: 'hanko',
  version: 3,
  exportedAt: '2026-12-22',
  tables: {
    profile: [],
    cards: [],
    reviewLogs: [],
    lessonProgress: [],
    customTerms: [],
    dailyStats: [],
    achievements: [],
    ...tables,
  },
});

describe('importar un respaldo modificado', () => {
  beforeEach(async () => {
    await db.profile.clear();
    await db.cards.clear();
  });

  it('no trae el plan ni un perfil que la app no podría abrir', async () => {
    await importData(backup({ profile: [{ id: 'otro', plan: 'full', activeLang: 'zh', langs: ['zh', 5], createdAt: 1 }] }));
    const p = await db.profile.toArray();
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ id: 'me', langs: ['zh'] });
    expect(p[0]).not.toHaveProperty('plan');
    await importData(backup({ profile: [{ id: 'me', langs: 'zh' }] }));
    expect(await db.profile.count()).toBe(0);
  });

  it('descarta filas sin clave o enormes y no toca los prototipos', async () => {
    const rows = JSON.parse('[{"id":"zh:a","__proto__":{"hack":1}},{"due":1},{"id":""}]') as unknown[];
    rows.push({ id: 'zh:b', note: 'x'.repeat(40_000) });
    expect(await importData(backup({ cards: rows }))).toEqual({ cards: 1 });
    expect(({} as Record<string, unknown>).hack).toBeUndefined();
  });
});
