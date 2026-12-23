import type { LanguageContent } from '@/core/types';
import { flattenLessons, levelsOf } from '.';

export interface CourseProgress {
  levels: { id: string; done: number; total: number }[];
  done: number;
  total: number;
  /** el primer nivel sin terminar (el último si ya está todo) */
  current: string;
  /** lecciones que faltan para terminar `current` */
  leftInCurrent: number;
}

/**
 * avance del curso de un idioma: lecciones completadas por nivel y en total. `currentLevel` es el nivel de la
 * lección que toca en la ruta (quien empezó en B1 sigue en B1 aunque A1 esté sin hacer).
 */
export function courseProgress(content: LanguageContent, completed: ReadonlySet<string>, currentLevel?: string): CourseProgress {
  const all = flattenLessons(content);
  const levels = levelsOf(content).map((id) => {
    const of = all.filter((r) => r.lesson.level === id);
    return { id, done: of.filter((r) => completed.has(r.lesson.id)).length, total: of.length };
  });
  const open = levels.find((l) => l.id === currentLevel) ?? levels.find((l) => l.done < l.total) ?? levels[levels.length - 1];
  return {
    levels,
    done: levels.reduce((n, l) => n + l.done, 0),
    total: levels.reduce((n, l) => n + l.total, 0),
    current: open?.id ?? '',
    leftInCurrent: open ? open.total - open.done : 0,
  };
}
