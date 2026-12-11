import { describe, expect, it } from 'vitest';
import { State } from 'ts-fsrs';
import type { CardRow } from '@/db';
import { LOAD_LIMITS, newWordsToday, reviewBacklog, studyLoad } from './load';

const now = new Date('2026-12-11T15:00:00');
const today = new Date('2026-12-11T09:00:00').getTime();
const yesterday = new Date('2026-12-10T09:00:00').getTime();

function card(termId: string, x: Partial<CardRow> = {}): CardRow {
  return {
    id: `pt:${termId}`,
    langId: 'pt',
    termId,
    createdAt: today,
    due: today,
    stability: 0,
    difficulty: 0,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: 0,
    lapses: 0,
    state: State.New,
    ...x,
  };
}

describe('carga de estudio', () => {
  it('cuenta las palabras nuevas de hoy una sola vez por palabra', () => {
    const cards = [card('a'), card('a', { id: 'pt:a#listen', kind: 'listen' }), card('b'), card('c', { createdAt: yesterday })];
    expect(newWordsToday(cards, now)).toBe(2);
  });
  it('no cuenta las palabras que agregó una prueba de nivel', () => {
    const cards = [card('a', { state: State.Review, reps: 1, last_review: today }), card('b')];
    expect(newWordsToday(cards, now)).toBe(1);
  });
  it('los repasos atrasados no cuentan las nuevas ni las apartadas', () => {
    const due = { state: State.Review, due: yesterday, createdAt: yesterday - 1 };
    const cards = [
      card('a', due),
      card('b', { ...due, suspended: true }),
      card('c'),
      card('d', { ...due, due: now.getTime() + 3_600_000 }),
    ];
    expect(reviewBacklog(cards, now)).toBe(1);
  });
  it('avisa solo desde los límites y dice por qué', () => {
    const many = Array.from({ length: LOAD_LIMITS.newWords }, (_, i) => card(`w${i}`));
    const few = many.slice(1);
    const late = Array.from({ length: LOAD_LIMITS.backlog }, (_, i) =>
      card(`r${i}`, { state: State.Review, due: yesterday, createdAt: yesterday - 1 }),
    );
    expect(studyLoad(few, now).reason).toBeNull();
    expect(studyLoad(many, now).reason).toBe('new');
    expect(studyLoad(late, now).reason).toBe('backlog');
    expect(studyLoad([...many, ...late], now).reason).toBe('both');
  });
});
