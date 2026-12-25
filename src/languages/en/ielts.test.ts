import { describe, expect, it } from 'vitest';
import { ieltsExam, partSets } from '@/core/exams/ielts-schema';

const raw = import.meta.glob('./content/ielts/*.json', { eager: true, import: 'default' });
const exams = Object.values(raw).map((j) => ieltsExam.parse(j));

const squash = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ');

describe('simulacros IELTS (contenido propio)', () => {
  it('hay al menos un examen', () => expect(exams.length).toBeGreaterThan(0));
  for (const e of exams) {
    describe(e.id, () => {
      it('cada hueco escrito tiene su respuesta en el guion o en el texto', () => {
        for (const part of [...e.listening, ...e.reading]) {
          const audio = 'transcript' in part;
          const source = squash(audio ? part.transcript : part.passage.paragraphs.map((p) => p.text).join(' ')).replace(
            /(\d) (\d{3})\b/g,
            '$1$2',
          );
          for (const q of part.sets.flatMap((s) => s.questions)) {
            if (q.kind !== 'fill') continue;
            const wordsOnly = audio ? q.answers.filter((a) => !/\d/.test(a)) : q.answers.map((a) => a.replace(/,/g, ''));
            if (!wordsOnly.length) continue; // en audio las cifras se dicen con letras
            expect(
              wordsOnly.some((a) => source.includes(squash(a))),
              `pregunta ${q.n}`,
            ).toBe(true);
          }
        }
      });
      it('la primera respuesta de cada hueco cabe en el límite de palabras', () => {
        for (const q of [...partSets(e.listening), ...partSets(e.reading)].flatMap((s) => s.questions))
          if (q.kind === 'fill') expect(q.answers[0].split(/\s+/).length, `pregunta ${q.n}`).toBeLessThanOrEqual(q.maxWords);
      });
      it('las lecturas suman entre 2150 y 2750 palabras', () => {
        const words = e.reading.flatMap((p) => p.passage.paragraphs).reduce((n, p) => n + p.text.split(/\s+/).length, 0);
        expect(words).toBeGreaterThanOrEqual(2150);
        expect(words).toBeLessThanOrEqual(2750);
      });
      it('ninguna pregunta de elección deja la respuesta correcta siempre en la misma posición', () => {
        const mcs = [...partSets(e.listening), ...partSets(e.reading)].flatMap((s) => s.questions).filter((q) => q.kind === 'mc');
        const counts = [0, 0, 0];
        for (const q of mcs) if (q.kind === 'mc') counts[q.answer] += 1;
        expect(Math.max(...counts)).toBeLessThanOrEqual(Math.ceil(mcs.length * 0.5));
      });
    });
  }
});
