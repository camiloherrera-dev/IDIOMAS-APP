import { describe, expect, it } from 'vitest';
import { lessonPace, lessonsToday, playerLevel, projectFinish, requiredUpTo, studiedLessons, wordsUpTo } from './pace';

const day = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();

describe('ritmo de lecciones', () => {
  it('ignora las lecciones marcadas en bloque por una prueba de nivel', () => {
    const t = day(1);
    const rows = [t, t + 1, t + 2, t + 3, day(2), day(3)].map((completedAt) => ({ completedAt }));
    expect(studiedLessons(rows)).toEqual([day(2), day(3)]);
  });

  it('calcula lecciones por día desde que empezaste si llevas menos de 14 días', () => {
    const rows = [day(1), day(1, 13), day(2), day(3), day(4), day(4, 13), day(4, 14), day(4, 15)].map((completedAt) => ({
      completedAt,
    }));
    expect(lessonPace(rows, new Date(2026, 11, 4, 20))).toBe(2);
    expect(lessonsToday(rows, new Date(2026, 11, 4, 20))).toBe(4);
  });

  it('usa solo los últimos 14 días', () => {
    const rows = [
      new Date(2026, 10, 1).getTime(),
      ...Array.from({ length: 28 }, (_, i) => day(1 + (i % 14), 9 + Math.floor(i / 14))),
    ].map((completedAt) => ({ completedAt }));
    expect(lessonPace(rows, new Date(2026, 11, 14, 22))).toBe(2);
  });

  it('un día a medias no baja el ritmo, pero un día sin estudiar sí', () => {
    const rows = [1, 2, 3, 4].flatMap((d) => [9, 10, 11, 12].map((h) => ({ completedAt: day(d, h) })));
    // día 5 por la mañana, con 0 y con 1 lección hecha: sigue en 4
    expect(lessonPace(rows, new Date(2026, 11, 5, 9))).toBe(4);
    expect(lessonPace([...rows, { completedAt: day(5, 9) }], new Date(2026, 11, 5, 10))).toBe(4);
    // al día siguiente, el 5 vacío ya cuenta
    expect(lessonPace(rows, new Date(2026, 11, 6, 9))).toBeCloseTo(16 / 5);
    // y un día mejor que el promedio lo sube
    const many = Array.from({ length: 9 }, (_, i) => ({ completedAt: day(5, 8 + i) }));
    expect(lessonPace([...rows, ...many], new Date(2026, 11, 5, 20))).toBe(5);
  });

  it('para terminar un nivel cuentan los anteriores y no las lecciones opcionales', () => {
    const levels = ['HSK1', 'HSK2', 'HSK3'];
    const l = (level: string, optional = false) => ({ lesson: { level, optional } });
    const all = [l('HSK1', true), l('HSK1'), l('HSK2', true), l('HSK2'), l('HSK2'), l('HSK3')];
    expect(requiredUpTo(all, levels, 'HSK2')).toHaveLength(3);
    expect(requiredUpTo(all, levels, 'HSK3')).toHaveLength(4);
  });

  it('suma las palabras de todos los niveles hasta la meta', () => {
    const cov = [
      { level: 'HSK1', known: 305, total: 305 },
      { level: 'HSK2', known: 201, total: 202 },
      { level: 'HSK3', known: 152, total: 500 },
      { level: 'HSK4', known: 0, total: 1000 },
      { level: 'HSK5', known: 0, total: 1600 },
    ];
    const levels = cov.map((c) => c.level);
    expect(wordsUpTo(cov, levels, 'HSK4')).toEqual({ known: 658, total: 2007 });
    expect(wordsUpTo(cov, levels, 'HSK1')).toEqual({ known: 305, total: 305 });
  });

  it('proyecta la fecha de fin', () => {
    const now = new Date(2026, 11, 4, 20);
    expect(projectFinish(60, 10, now)?.getDate()).toBe(10);
    expect(projectFinish(10, 0, now)).toBeUndefined();
  });

  it('niveles por XP total', () => {
    expect(playerLevel(0)).toMatchObject({ level: 1, into: 0, span: 50 });
    expect(playerLevel(5000).level).toBe(11);
    expect(playerLevel(4999).level).toBe(10);
  });
});
