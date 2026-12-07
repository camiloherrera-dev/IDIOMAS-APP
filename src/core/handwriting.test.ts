import { beforeEach, describe, expect, it } from 'vitest';
import { LingoDB } from '@/db';
import list from '@/languages/zh/content/handwriting.json';
import { buildReviewQueue, gradeCard, Rating } from '@/core/srs';
import {
  buildHandQueue,
  ensureHandCard,
  handCardId,
  handChars,
  handRating,
  handStats,
  unlockedHand,
  type HandListEntry,
} from './handwriting';
import type { LanguageContent } from './types';

const entries = list.chars as HandListEntry[];

const content = {
  vocab: [
    { id: 'w1', term: '爸爸', reading: 'bàba', meaning: { es: 'papá' }, level: 'HSK1' },
    { id: 'w2', term: '八', reading: 'bā', meaning: { es: 'ocho' }, level: 'HSK1' },
    { id: 'w3', term: '爱', reading: 'ài', meaning: { es: 'amar' }, level: 'HSK1' },
  ],
  units: [
    {
      id: 'u1',
      title: 'U1',
      level: 'HSK1',
      lessons: [
        { id: 'l1', title: 'L1', vocab: ['w1', 'w2'], sentences: [], exercises: [] },
        { id: 'l2', title: 'L2', vocab: ['w3'], sentences: [], exercises: [] },
      ],
    },
  ],
} as unknown as LanguageContent;

describe('lista oficial de escritura', () => {
  it('trae 100 + 150 + 150 + 150 caracteres sin repetir', () => {
    const by = (lv: string) => entries.filter((e) => e.lv === lv).length;
    expect([by('1-2'), by('3'), by('4'), by('5')]).toEqual([100, 150, 150, 150]);
    expect(new Set(entries.map((e) => e.c)).size).toBe(550);
    expect(entries.filter((e) => e.lv === '5').every((e) => e.ex)).toBe(true);
  });

  it('cada carácter se abre con la primera lección donde sale', () => {
    const chars = handChars(entries, content);
    expect(chars.find((c) => c.char === '爸')).toMatchObject({ unlockLesson: 'l1', term: { id: 'w1' } });
    expect(chars.find((c) => c.char === '爱')?.unlockLesson).toBe('l2');
    const open = unlockedHand(chars, new Set(['l1']), false).map((c) => c.char);
    expect(open).toEqual(expect.arrayContaining(['爸', '八']));
    expect(open).not.toContain('爱');
    // los de HSK 5 (sin lección en el curso) se abren al terminar el curso
    expect(unlockedHand(chars, new Set(['l1', 'l2']), true).some((c) => c.level === '5')).toBe(true);
  });

  it('califica por fallos de trazo', () => {
    expect(handRating(0, false)).toBe(Rating.Good);
    expect(handRating(2, false)).toBe(Rating.Hard);
    expect(handRating(3, false)).toBe(Rating.Again);
    expect(handRating(0, true)).toBe(Rating.Again);
  });
});

let db: LingoDB;
let n = 0;
beforeEach(() => {
  db = new LingoDB(`hand-${n++}`);
});

describe('sesión de escritura', () => {
  it('respeta el cupo de nuevos y queda fuera del repaso normal', async () => {
    const chars = handChars(entries, content);
    const open = unlockedHand(chars, new Set(['l1', 'l2']), false);
    const now = new Date(2026, 11, 6, 10);
    let q = await buildHandQueue('zh', open, 2, now, db);
    expect(q.fresh.map((c) => c.char)).toHaveLength(2);
    const id = await ensureHandCard('zh', q.fresh[0].char, now, db);
    expect(id).toBe(handCardId('zh', q.fresh[0].char));
    await gradeCard(id, Rating.Good, 5000, now, db);
    q = await buildHandQueue('zh', open, 2, now, db);
    expect(q.fresh).toHaveLength(1);
    // el repaso normal no ve tarjetas de escritura
    const normal = await buildReviewQueue('zh', { reviewCap: 100, newPerDay: 10, seen: 0 }, new Date(2026, 11, 20), db);
    expect(normal.some((c) => c.kind === 'hand')).toBe(false);
    // más adelante vuelve como repaso de escritura
    const later = await buildHandQueue('zh', open, 2, new Date(2026, 11, 20), db);
    expect(later.due.map((c) => c.id)).toContain(id);
    expect(handStats(chars, open, await db.cards.toArray())[0]).toMatchObject({ level: '1-2', total: 100, started: 1 });
  });
});
