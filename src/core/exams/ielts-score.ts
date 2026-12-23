import type { IeltsQuestion, IeltsSet } from './ielts-schema';

/** respuesta de la persona a una pregunta: texto escrito, índice de opción, 'T'/'F'/'N' o letra */
export type IeltsAnswer = string | number | undefined;

const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”"]/g, '')
    .replace(/[.,;:!?()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const wordCount = (s: string) => clean(s).split(' ').filter(Boolean).length;

/** corrección estricta: sin tolerancia de erratas y con el límite de palabras de la instrucción */
export function isFillCorrect(q: Extract<IeltsQuestion, { kind: 'fill' }>, given: IeltsAnswer): boolean {
  if (typeof given !== 'string' || !given.trim()) return false;
  if (wordCount(given) > q.maxWords) return false;
  const g = clean(given);
  return q.answers.some((a) => clean(a) === g);
}

export function isCorrect(q: IeltsQuestion, given: IeltsAnswer): boolean {
  switch (q.kind) {
    case 'mc':
      return given === q.answer;
    case 'tfng':
    case 'match':
      return typeof given === 'string' && given.toUpperCase() === q.answer;
    case 'fill':
      return isFillCorrect(q, given);
  }
}

export const questionSolution = (q: IeltsQuestion, set: IeltsSet): string => {
  switch (q.kind) {
    case 'mc':
      return `${String.fromCharCode(65 + q.answer)}. ${q.options[q.answer]}`;
    case 'tfng':
      return q.answer === 'N'
        ? 'Not Given'
        : q.variant === 'tf'
          ? q.answer === 'T'
            ? 'True'
            : 'False'
          : q.answer === 'T'
            ? 'Yes'
            : 'No';
    case 'match':
      return `${q.answer}. ${set.pool?.find((p) => p.id === q.answer)?.text ?? ''}`;
    case 'fill':
      return q.answers[0];
  }
};

export interface IeltsPartScore {
  correct: number;
  total: number;
  byKind: Record<string, { correct: number; total: number }>;
  results: { n: number; ok: boolean }[];
}

export function scoreIeltsPart(sets: IeltsSet[], answers: Record<number, IeltsAnswer>): IeltsPartScore {
  const results: IeltsPartScore['results'] = [];
  const byKind: IeltsPartScore['byKind'] = {};
  for (const q of sets.flatMap((s) => s.questions)) {
    const ok = isCorrect(q, answers[q.n]);
    results.push({ n: q.n, ok });
    const k = (byKind[q.kind === 'tfng' ? (q.variant === 'tf' ? 'True/False/Not Given' : 'Yes/No/Not Given') : q.kind] ??= {
      correct: 0,
      total: 0,
    });
    k.total += 1;
    if (ok) k.correct += 1;
  }
  return { correct: results.filter((r) => r.ok).length, total: results.length, byKind, results };
}
