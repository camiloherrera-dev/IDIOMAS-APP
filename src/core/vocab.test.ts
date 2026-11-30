import { describe, expect, it } from 'vitest';
import type { CardRow } from '@/db';
import { State } from './srs';
import { isHard, wordStatus } from './vocab';

const card = (over: Partial<CardRow>): CardRow =>
  ({
    id: 'zh:a',
    langId: 'zh',
    termId: 'a',
    createdAt: 0,
    due: 0,
    stability: 0,
    difficulty: 5,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: 0,
    lapses: 0,
    state: State.New,
    ...over,
  }) as CardRow;

describe('estado de una palabra', () => {
  it('sin tarjeta es sin ver; con tarjeta, aprendiendo; con memoria de tres semanas, sabida', () => {
    expect(wordStatus(undefined)).toBe('new');
    expect(wordStatus(card({}))).toBe('learning');
    expect(wordStatus(card({ state: State.Review, stability: 5 }))).toBe('learning');
    expect(wordStatus(card({ state: State.Review, stability: 30 }))).toBe('known');
  });

  it('es difícil con 3 fallos o más, o si se apartó', () => {
    expect(isHard(card({ lapses: 2 }))).toBe(false);
    expect(isHard(card({ lapses: 3 }))).toBe(true);
    expect(isHard(card({ leech: true }))).toBe(true);
    expect(isHard(undefined)).toBe(false);
  });
});
