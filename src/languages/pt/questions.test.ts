import { beforeAll, describe, expect, it } from 'vitest';
import { buildLessonSession, contentIndex, drillFor, flattenLessons, sentenceExercise, termMap } from '@/core/lessons';
import { sameSense } from '@/core/lessons/hard';
import type { LanguageContent, Term } from '@/core/types';
import pt from './language.config';

let content: LanguageContent;
let terms: Map<string, Term>;
beforeAll(async () => {
  content = await pt.loadContent();
  terms = termMap(content);
}, 60_000);

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe('preguntas del curso de portugués', () => {
  it('no ofrece dos opciones con el mismo sentido en las lecciones de palabras', () => {
    const byMeaning = new Map([...terms.values()].map((t) => [t.meaning.es, t]));
    const byTerm = new Map([...terms.values()].map((t) => [t.term, t]));
    const bad: string[] = [];
    for (const { lesson } of flattenLessons(content)) {
      if (!lesson.drill) continue;
      for (const it of buildLessonSession(lesson, content, { introduce: false, lang: pt, rand: rng(7) })) {
        if (
          it.kind !== 'exercise' ||
          it.data.context ||
          !['¿Qué significa?', '¿Cómo se dice?'].includes(String(it.data.question))
        )
          continue;
        const map = it.data.question === '¿Cómo se dice?' ? byTerm : byMeaning;
        const opts = (it.data.options as string[]).map((o) => map.get(o));
        const right = opts[it.data.answer as number];
        opts.forEach(
          (o) => o && right && o !== right && sameSense(right, o) && bad.push(`${lesson.id}: ${right.term} / ${o.term}`),
        );
      }
    }
    expect(bad).toEqual([]);
  }, 60_000);

  it('la mayúscula no delata la respuesta de un hueco', () => {
    const ctx = { lang: pt, others: [], fillers: ['Mesmo', 'ainda', 'Depois', 'Natal'], showReading: false, rand: rng(3) };
    const natal = [...terms.values()].find((t) => t.term === 'Natal')!;
    const withTerms = { ...ctx, termByWord: new Map([['Natal', natal]]) };
    const start = sentenceExercise('cloze', { text: '[Embora] chova, eu vou.', tr: 'x' }, withTerms)!;
    expect((start.options as string[]).every((o) => /^\p{Lu}/u.test(o))).toBe(true);
    const middle = sentenceExercise('cloze', { text: 'Eu vou [embora] agora.', tr: 'x' }, withTerms)!;
    expect((middle.options as string[]).filter((o) => /^\p{Lu}/u.test(o) && o !== 'Natal')).toEqual([]);
  });

  it('acepta escribir un sinónimo del curso, pero no la palabra de otro país', () => {
    const pool = [...contentIndex(content).byLevel.values()].flat();
    const find = (w: string) => pool.find((t) => t.term === w)!;
    expect(drillFor('write', find('rodovia'), pool, pt)!.answers).toContain('estrada');
    expect(drillFor('write', find('autocarro'), pool, pt)!.answers).toEqual(['autocarro']);
  });
});
