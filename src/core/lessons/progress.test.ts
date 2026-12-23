import { describe, expect, it } from 'vitest';
import type { LanguageContent } from '@/core/types';
import { courseProgress } from './progress';

const unit = (level: string, ids: string[]) => ({ id: `u-${level}`, level, lessons: ids.map((id) => ({ id, level })) });
const content = { units: [unit('A1', ['a', 'b']), unit('A2', ['c', 'd', 'e', 'f'])] } as unknown as LanguageContent;

describe('avance del curso', () => {
  it('cuenta lecciones por nivel y el nivel en curso', () => {
    const p = courseProgress(content, new Set(['a', 'b', 'c']));
    expect(p.levels).toEqual([
      { id: 'A1', done: 2, total: 2 },
      { id: 'A2', done: 1, total: 4 },
    ]);
    expect([p.done, p.total, p.current, p.leftInCurrent]).toEqual([3, 6, 'A2', 3]);
  });
  it('sin nada hecho, el primer nivel; con todo hecho, el último sin lecciones pendientes', () => {
    expect(courseProgress(content, new Set()).current).toBe('A1');
    const all = courseProgress(content, new Set(['a', 'b', 'c', 'd', 'e', 'f']));
    expect([all.current, all.leftInCurrent, all.done]).toEqual(['A2', 0, 6]);
  });
  it('el nivel en curso es el de la ruta si se empezó más arriba', () => {
    const p = courseProgress(content, new Set(['c']), 'A2');
    expect([p.current, p.leftInCurrent, p.done]).toEqual(['A2', 3, 1]);
  });
});
