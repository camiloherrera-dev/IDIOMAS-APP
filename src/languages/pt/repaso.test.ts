import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { checkText } from '@/core/answer-check';
import { translateWritePlugin } from '@/core/exercises/TranslateWrite';
import { buildLessonSession, flattenLessons } from '@/core/lessons';
import { REVIEW_KINDS, reviewExercise } from '@/core/lessons/review';
import { markSeen, seenCounts } from '@/core/lessons/seen';
import type { ExerciseContext, LanguageContent, Lesson } from '@/core/types';
import pt from './language.config';

let content: LanguageContent;
let reviews: Lesson[];
beforeAll(async () => {
  content = await pt.loadContent();
  reviews = flattenLessons(content)
    .map((r) => r.lesson)
    .filter((l) => l.sampleBySkill);
}, 60_000);
beforeEach(() => localStorage.clear());

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe('repaso de gramática en portugués', () => {
  it('abre A2, B1 y B2 con un repaso por cada nivel anterior', () => {
    expect(reviews.map((l) => `${l.level}: ${l.title.split(': ')[1]}`)).toEqual([
      'A2: A1',
      'B1: A1',
      'B1: A2',
      'B2: A1',
      'B2: A2',
      'B2: B1',
    ]);
    expect(reviews.every((l) => l.optional)).toBe(true);
  });

  it('pregunta una vez cada punto del nivel y mezcla los cuatro formatos', () => {
    for (const l of reviews) {
      const items = buildLessonSession(l, content, { introduce: false, lang: pt, rand: rng(9) });
      const data = items.flatMap((i) => (i.kind === 'exercise' ? [i.data] : []));
      const points = new Set(l.sentences.map((s) => s.skill));
      expect(data).toHaveLength(points.size);
      expect(new Set(data.map((d) => d.skill))).toEqual(points);
      expect(new Set(data.map((d) => d.question ?? d.type)).size).toBe(REVIEW_KINDS.length);
    }
  });

  it('seis evaluaciones seguidas no repiten ninguna pregunta', () => {
    for (const l of reviews) {
      const all: string[] = [];
      for (let k = 0; k < 6; k++)
        buildLessonSession(l, content, {
          introduce: false,
          lang: pt,
          rand: rng(k + 1),
          seen: seenCounts(l.id),
          onChosen: (texts) => {
            all.push(...texts);
            markSeen(l.id, texts);
          },
        });
      expect(new Set(all).size, l.id).toBe(all.length);
    }
  });

  it('las opciones son distintas y al escribir no se perdona otra forma del verbo', () => {
    for (const s of reviews.flatMap((l) => l.sentences)) {
      const gap = reviewExercise('gap', s, pt, rng(4))!;
      const options = gap.options as string[];
      expect(new Set(options.map((o) => o.toLowerCase())).size, s.text).toBe(4);
      const write = reviewExercise('write', s, pt, rng(4));
      if (!write) continue;
      const right = options[gap.answer as number];
      const check = (a: string) =>
        translateWritePlugin.check(write as never, a, { lang: pt } as unknown as ExerciseContext).correct;
      expect(check(right), s.text).toBe(true);
      // una opción que solo se distingue por la tilde pasa con aviso, como en el resto del curso
      const lenient = (w: string) => checkText(w, [right], { diacritics: 'lenient', typoTolerance: false }).correct;
      for (const w of s.wrong!.filter((x) => !lenient(x))) expect(check(w), `${s.text} ← ${w}`).toBe(false);
    }
  });
});
