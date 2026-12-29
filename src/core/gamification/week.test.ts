import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { LingoDB, type AchievementRow, type DailyStatRow } from '@/db';
import { mergeRow } from '@/db/sync/merge';
import { claimFirstSeal, firstSealId } from './firstSeal';
import { loadWeek, markWeekSeen, newWords, pendingWeek, summarizeWeek, weekDue } from './week';

const row = (date: string, langId = 'de', p: Partial<DailyStatRow> = {}): DailyStatRow => ({
  key: `${date}:${langId}`,
  date,
  langId,
  xp: 50,
  ms: 600_000,
  reviews: 10,
  answered: 12,
  correct: 10,
  counts: { lesson: 1, newLesson: 1 },
  ...p,
});
const sum = (monday: string, stats: DailyStatRow[], marks: AchievementRow[] = []) =>
  summarizeWeek(monday, { stats, cards: [], marks });

describe('resumen de la semana', () => {
  it('cuenta bien una semana que cambia de mes y de año', () => {
    const w = sum('2026-12-28', [
      row('2026-12-27'), // domingo anterior
      row('2026-12-28'),
      row('2026-12-31'),
      row('2027-01-01', 'zh', { ms: 1_800_000 }),
      row('2027-01-03'),
      row('2027-01-04'), // lunes siguiente
    ]);
    expect(w.days).toEqual([true, false, false, true, true, false, true]);
    expect(w.total).toMatchObject({ minutes: 60, lessons: 4, reviews: 40 });
    expect(w.best).toEqual({ day: 4, minutes: 30 });
    expect(w.byLang.map((l) => [l.langId, l.days, l.minutes])).toEqual([
      ['de', 3, 30],
      ['zh', 1, 30],
    ]);
    expect(w.nextGoal).toBe(5);
  });

  it('en cero o con un solo día no hay mejor día, y un escudo no cuenta como estudio', () => {
    const zero = sum('2026-12-21', [row('2026-12-22', 'de', { xp: 0, ms: 0, reviews: 0, answered: 0, shielded: true })]);
    expect(zero.days.some(Boolean)).toBe(false);
    expect(zero.nextGoal).toBe(1);
    const one = sum('2026-12-21', [row('2026-12-22')]);
    expect(one.best).toBeUndefined();
    expect(
      sum(
        '2026-12-21',
        Array.from({ length: 7 }, (_, i) => row(`2026-12-${21 + i}`)),
      ).nextGoal,
    ).toBe(7);
  });

  it('solo compara con la semana anterior cuando fue mejor', () => {
    const before = [row('2026-12-14'), row('2026-12-15')];
    expect(sum('2026-12-21', [...before, row('2026-12-21')]).more).toBeUndefined();
    expect(sum('2026-12-21', [...before, row('2026-12-21', 'de', { ms: 1_800_000 })]).more).toEqual({ minutes: 10 });
    expect(sum('2026-12-21', [...before, ...[21, 22, 23].map((d) => row(`2026-12-${d}`, 'de', { ms: 300_000 }))]).more).toEqual({
      days: 1,
    });
    expect(sum('2026-12-21', [row('2026-12-21')]).more).toBeUndefined();
  });

  it('trae los sellos y clases de esa semana, y nada de otra', () => {
    const at = (d: string) => new Date(`${d}T20:00:00`).getTime();
    const w = sum(
      '2026-12-21',
      [row('2026-12-21')],
      [
        { id: 'seal:de', unlockedAt: at('2026-12-21') },
        { id: 'rank:zh:2', unlockedAt: at('2026-12-27'), cls: 3 },
        { id: 'class:zh:2', unlockedAt: at('2026-12-27'), cls: 0 },
        { id: 'class:de:0', unlockedAt: at('2026-12-23'), cls: 1 },
        { id: 'rank:zh:1', unlockedAt: at('2026-12-20') },
        { id: 'week:2026-12-14', unlockedAt: at('2026-12-21') },
      ],
    );
    expect(w.prizes.map((p) => `${p.kind}:${p.langId}`)).toEqual(['first:de', 'class:de', 'rank:zh']);
    expect(w.rank).toBe(2);
  });

  it('las palabras que mete de golpe una prueba de nivel no son palabras nuevas', () => {
    const cards = [
      ...Array.from({ length: 150 }, () => ({ langId: 'zh', createdAt: 1000 })),
      ...Array.from({ length: 8 }, () => ({ langId: 'zh', createdAt: 2000 })),
      { langId: 'zh', createdAt: 2000, kind: 'listen' as const },
      { langId: 'zh', createdAt: 9000 },
    ];
    expect(newWords(cards, 0, 5000)).toEqual({ zh: 8 });
  });
});

describe('cuándo se abre', () => {
  const at = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
  const old = [row('2026-12-02'), row('2026-12-23')];
  it('el domingo: después de estudiar o desde la tarde', () => {
    expect(weekDue(at('2026-12-27', 9), old, [])).toBeUndefined();
    expect(weekDue(at('2026-12-27', 9), [...old, row('2026-12-27')], [])).toBe('2026-12-21');
    expect(weekDue(at('2026-12-27', 15), old, [])).toBe('2026-12-21');
  });
  it('lunes y martes muestra la que terminó; el miércoles ya no', () => {
    expect(weekDue(at('2026-12-28', 8), old, [])).toBe('2026-12-21');
    expect(weekDue(at('2026-12-29', 8), old, [])).toBe('2026-12-21');
    expect(weekDue(at('2026-12-30', 8), old, [])).toBeUndefined();
    // la semana del 28 de diciembre termina en enero
    expect(weekDue(at('2027-01-04', 8), old, [])).toBe('2026-12-28');
  });
  it('en cero sale una vez, no todas las semanas de una ausencia larga', () => {
    expect(weekDue(at('2026-12-28', 8), [row('2026-12-16')], [])).toBe('2026-12-21');
    expect(weekDue(at('2026-12-28', 8), [row('2026-12-02')], [])).toBeUndefined();
  });
  it('no sale a quien empezó hoy ni de una semana anterior a su comienzo', () => {
    expect(weekDue(at('2026-12-27', 20), [row('2026-12-27')], [])).toBeUndefined();
    expect(weekDue(at('2026-12-29', 20), [row('2026-12-28')], [])).toBeUndefined();
    expect(weekDue(at('2026-12-28', 20), [row('2026-12-27')], [])).toBe('2026-12-21');
    expect(weekDue(at('2026-12-28', 20), [], [])).toBeUndefined();
  });
});

describe('con la base local', () => {
  let db: LingoDB;
  let n = 0;
  beforeEach(() => {
    db = new LingoDB(`semana-${n++}`);
  });

  it('una semana vista no se repite, y la marca se sincroniza', async () => {
    await db.dailyStats.put(row('2026-12-22'));
    const now = new Date('2026-12-28T10:00:00');
    expect(await pendingWeek(now, db)).toBe('2026-12-21');
    await markWeekSeen('2026-12-21', db);
    expect(await pendingWeek(now, db)).toBeUndefined();
    expect((await db.achievements.get('week:2026-12-21')) as { _ts?: number }).toHaveProperty('_ts');
    expect((await loadWeek('2026-12-21', db)).days[1]).toBe(true);
  });

  it('el primer sello se gana una sola vez por idioma', async () => {
    const lesson = (id: string, langId: string, bestScore: number) =>
      db.lessonProgress.put({ lessonId: id, langId, status: 'completed', bestScore, completedAt: 1 });
    expect(await claimFirstSeal('de', db)).toBe(true);
    await lesson('de-1', 'de', 1);
    expect(await claimFirstSeal('de', db)).toBe(false);
    expect(await claimFirstSeal('fr', db)).toBe(true);
    // quien ya estudiaba ese idioma no lo recibe
    await lesson('zh-1', 'zh', 0.8);
    expect(await claimFirstSeal('zh', db)).toBe(false);
    // lecciones marcadas por la prueba de nivel: no se estudiaron aquí, el sello sí sale
    await lesson('pt-1', 'pt', 0);
    expect(await claimFirstSeal('pt', db)).toBe(true);
    expect(await db.dailyStats.count()).toBe(0);
  });

  it('dos dispositivos con el mismo sello conservan la fecha del primero', () => {
    const a = { id: firstSealId('de'), unlockedAt: 100 };
    const b = { id: firstSealId('de'), unlockedAt: 50 };
    expect(mergeRow('achievements', a, b)).toMatchObject({ unlockedAt: 50 });
    expect(mergeRow('achievements', b, a)).toMatchObject({ unlockedAt: 50 });
  });
});
