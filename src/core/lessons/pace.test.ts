import { describe, expect, it } from 'vitest';
import { lessonPace, lessonsToday, playerLevel, projectFinish, studiedLessons } from './pace';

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
