import { describe, expect, it } from 'vitest';
import { LingoDB, type DailyStatRow } from '@/db';
import { mergeRow } from '@/db/sync/merge';
import { markReviewsCleared } from './actions';
import { dayKey, getStreak, recordActivity, STREAK_RULE_SINCE, streakDay } from './index';

const row = (date: string, patch: Partial<DailyStatRow> = {}): DailyStatRow => ({
  key: `${date}:zh`,
  date,
  langId: 'zh',
  xp: 0,
  ms: 0,
  reviews: 0,
  answered: 0,
  correct: 0,
  ...patch,
});

describe('qué días cuentan para la racha', () => {
  const day = '2026-12-20';

  it('cuenta con una lección nueva, la meta cumplida o el repaso terminado', () => {
    expect(streakDay(row(day, { xp: 40, counts: { newLesson: 1, lesson: 1 } }))).toBe(true);
    expect(streakDay(row(day, { goalMet: true }))).toBe(true);
    expect(streakDay(row(day, { xp: 12, reviewsCleared: true }))).toBe(true);
  });

  it('no cuenta con XP suelto: repetir una lección, misiones o unas pocas tarjetas', () => {
    expect(streakDay(row(day, { xp: 60, counts: { lesson: 1 } }))).toBe(false);
    expect(streakDay(row(day, { xp: 25, missions: ['m1'] }))).toBe(false);
    expect(streakDay(row(day, { xp: 8, reviews: 4 }))).toBe(false);
  });

  it('respeta los días anteriores al cambio de regla (cualquier XP)', () => {
    expect(STREAK_RULE_SINCE > '2026-12-16').toBe(true);
    expect(streakDay(row('2026-12-10', { xp: 5 }))).toBe(true);
    expect(streakDay(row('2026-12-10'))).toBe(false);
  });
});

describe('getStreak con la regla nueva', () => {
  it('una racha vieja sigue viva y solo crece con días de esfuerzo', async () => {
    const database = new LingoDB(`racha-${Math.random()}`);
    const today = new Date(2026, 11, 22); // 22 de diciembre
    const d = (n: number) => dayKey(new Date(2026, 11, 22 - n));
    await database.dailyStats.bulkPut([
      row('2026-12-15', { xp: 10 }), // regla antigua
      row('2026-12-16', { xp: 10 }), // regla antigua
      row(d(5), { counts: { newLesson: 1 }, xp: 30 }), // 17
      row(d(4), { goalMet: true, xp: 30 }), // 18
      row(d(3), { reviewsCleared: true, xp: 5 }), // 19
      row(d(2), { counts: { newLesson: 1 }, xp: 30 }), // 20
      row(d(1), { goalMet: true, xp: 40 }), // 21
    ]);
    const before = await getStreak(today, database);
    expect(before.current).toBe(7);
    expect(before.activeToday).toBe(false);

    // hoy: solo XP de una lección repetida → no suma todavía
    await recordActivity('zh', { xp: 50, counts: { lesson: 1 } }, today, database);
    expect((await getStreak(today, database)).activeToday).toBe(false);

    // terminar el repaso sí
    await markReviewsCleared('zh', today, database);
    const after = await getStreak(today, database);
    expect(after.activeToday).toBe(true);
    expect(after.current).toBe(8);
    database.close();
  });
});

describe('sincronización de las marcas del día', () => {
  it('une las marcas de dos dispositivos sin importar el orden', () => {
    const a = row('2026-12-20', { xp: 30, goalMet: true, counts: { lesson: 2 }, missions: ['a'] });
    const b = row('2026-12-20', { xp: 20, reviewsCleared: true, counts: { lesson: 1, newLesson: 1 }, missions: ['b'] });
    const rec = (x: DailyStatRow) => x as unknown as Record<string, unknown>;
    for (const m of [
      mergeRow('dailyStats', rec(a), rec(b)),
      mergeRow('dailyStats', rec(b), rec(a)),
    ] as unknown as DailyStatRow[]) {
      expect(m.xp).toBe(30);
      expect(m.goalMet).toBe(true);
      expect(m.reviewsCleared).toBe(true);
      expect(m.counts).toEqual({ lesson: 2, newLesson: 1 });
      expect(m.missions).toEqual(['a', 'b']);
      expect(streakDay(m)).toBe(true);
    }
  });
});
