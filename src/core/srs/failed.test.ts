import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { LingoDB, type CardRow } from '@/db';
import { mostFailed } from './failed';
import { Rating, State } from './index';

const NOW = new Date('2026-12-29T12:00:00').getTime();
const DAY = 86_400_000;
let db: LingoDB;
let n = 0;
beforeEach(() => {
  db = new LingoDB(`fallos-${++n}`);
});

const card = (id: string, over: Partial<CardRow> = {}): CardRow => ({
  id: `zh:${id}`,
  langId: 'zh',
  termId: id,
  createdAt: 0,
  due: NOW,
  stability: 5,
  difficulty: 5,
  elapsed_days: 0,
  scheduled_days: 3,
  learning_steps: 0,
  reps: 5,
  lapses: 0,
  state: State.Review,
  ...over,
});
/** repasos de más viejo a más nuevo: x = falló, o = acertó */
const logs = (id: string, marks: string, daysAgo = 10) =>
  db.reviewLogs.bulkAdd(
    [...marks].map((m, i) => ({
      cardId: `zh:${id}`,
      langId: 'zh',
      rating: m === 'x' ? Rating.Again : Rating.Good,
      reviewedAt: NOW - daysAgo * DAY + i * 3_600_000,
      elapsedMs: 1000,
    })),
  );
const ids = async (limit?: number) => (await mostFailed('zh', { now: NOW, database: db, limit })).map((f) => f.card.termId);

describe('las tarjetas que más fallas', () => {
  it('ordena por fallos, con más peso en los recientes', async () => {
    await db.cards.bulkAdd([card('poco'), card('mucho'), card('viejo', { lapses: 4 }), card('bien')]);
    await logs('poco', 'xox');
    await logs('mucho', 'xxxox');
    await logs('bien', 'ooo');
    expect(await ids()).toEqual(['mucho', 'poco', 'viejo']);
    expect(await ids(1)).toEqual(['mucho']);
    expect((await mostFailed('zh', { now: NOW, database: db }))[0].fails).toBe(4);
  });

  it('un fallo suelto no cuenta y una tarjeta recuperada sale de la lista', async () => {
    await db.cards.bulkAdd([card('suelto'), card('recuperada'), card('antigua', { lapses: 5, stability: 40 }), card('casi')]);
    await logs('suelto', 'oxo');
    await logs('recuperada', 'xxxoooo');
    await logs('antigua', 'xxx', 90);
    await logs('casi', 'xxooo');
    expect(await ids()).toEqual(['casi']);
  });

  it('no trae apartadas, nuevas, de escribir a mano ni de otro idioma', async () => {
    await db.cards.bulkAdd([
      card('apartada', { suspended: true, lapses: 6 }),
      card('nueva', { state: State.New, lapses: 3 }),
      card('mano', { kind: 'hand', lapses: 3 }),
      { ...card('otra', { lapses: 3 }), id: 'de:otra', langId: 'de' },
    ]);
    expect(await ids()).toEqual([]);
  });
});
