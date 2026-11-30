import { isKnown } from './srs';
import { flattenLessons } from './lessons';
import type { LanguageContent, Lesson } from './types';
import type { CardRow } from '@/db';

export type WordStatus = 'new' | 'learning' | 'known';

/** fallos a partir de los cuales una palabra cuenta como difícil */
export const HARD_LAPSES = 3;

export function wordStatus(card: CardRow | undefined): WordStatus {
  if (!card) return 'new';
  return isKnown(card) ? 'known' : 'learning';
}

export const isHard = (card: CardRow | undefined) => Boolean(card && (card.lapses >= HARD_LAPSES || card.leech));

export interface WordPlace {
  /** tema: el título de la unidad en la que se enseña */
  topic: string;
  /** primera lección de vocabulario que la enseña */
  lesson: Lesson;
  /** posición en la ruta, para ordenar */
  order: number;
}

const placeCache = new WeakMap<LanguageContent, Map<string, WordPlace>>();

/** dónde se enseña cada palabra del curso (tema, lección y orden en la ruta) */
export function wordPlaces(content: LanguageContent): Map<string, WordPlace> {
  const hit = placeCache.get(content);
  if (hit) return hit;
  const units = new Map(content.units.map((u) => [u.id, u.title]));
  const out = new Map<string, WordPlace>();
  for (const ref of flattenLessons(content)) {
    for (const id of ref.lesson.vocab)
      if (!out.has(id)) out.set(id, { topic: units.get(ref.lesson.unit) ?? '', lesson: ref.lesson, order: ref.order });
  }
  placeCache.set(content, out);
  return out;
}
