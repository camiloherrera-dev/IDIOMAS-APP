import { describe, expect, it } from 'vitest';
import { isCorrect, isFillCorrect, scoreIeltsPart } from './ielts-score';
import type { IeltsSet } from './ielts-schema';

const fill = (answers: string[], maxWords = 2) => ({ n: 1, evidence: 'x', kind: 'fill' as const, answers, maxWords });

describe('IELTS: corrección de huecos', () => {
  it('ignora mayúsculas y puntuación, pero no admite erratas', () => {
    expect(isFillCorrect(fill(['library card']), 'Library  card.')).toBe(true);
    expect(isFillCorrect(fill(['library card']), 'libary card')).toBe(false);
  });
  it('respeta el límite de palabras', () => {
    expect(isFillCorrect(fill(['harbour'], 1), 'harbour')).toBe(true);
    expect(isFillCorrect(fill(['harbour'], 1), 'the old harbour')).toBe(false);
    expect(isFillCorrect(fill(['old harbour'], 2), 'old harbour')).toBe(true);
  });
  it('acepta variantes dadas y sin artículos de más', () => {
    expect(isFillCorrect(fill(['colour', 'color'], 1), 'Color')).toBe(true);
    expect(isFillCorrect(fill(['14', 'fourteen'], 1), 'fourteen')).toBe(true);
    expect(isFillCorrect(fill(['harbour'], 2), 'the harbour')).toBe(false);
  });
  it('vacío no vale', () => {
    expect(isFillCorrect(fill(['x']), '')).toBe(false);
    expect(isFillCorrect(fill(['x']), undefined)).toBe(false);
  });
});

describe('IELTS: otras preguntas y puntaje', () => {
  const set = {
    id: 's',
    part: 1,
    title: 't',
    instructions: 'i',
    pool: [
      { id: 'A', text: 'a' },
      { id: 'B', text: 'b' },
    ],
    body: '{4}',
    questions: [
      { n: 1, kind: 'mc', stem: 's', options: ['a', 'b', 'c'], answer: 1, evidence: 'e' },
      { n: 2, kind: 'tfng', variant: 'tf', statement: 's', answer: 'N', evidence: 'e' },
      { n: 3, kind: 'match', item: 'i', answer: 'B', evidence: 'e' },
      { n: 4, kind: 'fill', answers: ['tea'], maxWords: 1, evidence: 'e' },
    ],
  } as unknown as IeltsSet;
  it('cuenta aciertos por tipo', () => {
    const s = scoreIeltsPart([set], { 1: 1, 2: 'n', 3: 'A', 4: 'Tea' });
    expect(s.correct).toBe(3);
    expect(s.byKind['True/False/Not Given']).toEqual({ correct: 1, total: 1 });
    expect(s.results.find((r) => r.n === 3)?.ok).toBe(false);
  });
  it('mc exige el índice exacto', () => {
    expect(isCorrect(set.questions[0], 1)).toBe(true);
    expect(isCorrect(set.questions[0], '1')).toBe(false);
  });
});
