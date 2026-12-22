import { describe, expect, it } from 'vitest';
import { buildLessonSession } from '@/core/lessons';
import { checkGapWrite } from '@/core/exercises/GapWrite';
import german from '@/languages/de/language.config';

const content = await german.loadContent();
const lessons = content.units.filter((u) => u.id.endsWith('-u00')).flatMap((u) => u.lessons);
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('repaso de gramática del alemán', () => {
  it('hay una lección por nivel anterior en A2, B1 y B2', () => {
    expect(lessons.map((l) => l.id)).toEqual([
      'de-a2-u00-a1',
      'de-b1-u00-a1',
      'de-b1-u00-a2',
      'de-b2-u00-a1',
      'de-b2-u00-a2',
      'de-b2-u00-b1',
    ]);
  });

  it('cada sesión pregunta dos veces por punto, escribiendo al menos una, y no repite la anterior', () => {
    for (const lesson of lessons)
      for (let seed = 1; seed <= 20; seed++) {
        const run = (avoid: Set<string>, s: number) =>
          buildLessonSession(lesson, content, { lang: german, introduce: false, rand: seeded(s), avoid }).flatMap((i) =>
            i.kind === 'exercise' ? [i] : [],
          );
        const first = run(new Set(), seed);
        expect(first).toHaveLength(lesson.questions!);
        const typed = first.filter((i) => i.data.type === 'gap-write');
        expect(new Set(typed.map((i) => i.data.skill)).size).toBe(lesson.questions! / 2);
        const seen = new Set(first.map((i) => i.source!));
        expect(run(seen, seed + 99).filter((i) => seen.has(i.source!))).toEqual([]);
      }
  });

  it('al escribir, la diéresis cuenta y ae, oe, ue valen', () => {
    const data = { type: 'gap-write' as const, instruction: 'x', text: '___', answers: ['könnte'], strict: true };
    expect(checkGapWrite(data, 'könnte', german).correct).toBe(true);
    expect(checkGapWrite(data, 'Koennte', german).correct).toBe(true);
    expect(checkGapWrite(data, 'konnte', german).correct).toBe(false);
  });
});
