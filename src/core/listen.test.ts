import { describe, expect, it } from 'vitest';
import { LingoDB } from '@/db';
import { listenMode, listenText, retireListenCards } from './listen';
import type { LanguageContent, LanguagePack } from './types';

const zh = { id: 'zh', script: 'hanzi' } as LanguagePack;
const de = { id: 'de', script: 'latin' } as LanguagePack;
const ex = [{ text: '我们走了三千步。', translation: 'Caminamos tres mil pasos.' }];

describe('tarjetas de escuchar', () => {
  it('palabras de un carácter suenan en su frase; las demás, solas', () => {
    expect(listenMode({ term: '电影', examples: [] }, zh)).toBe('word');
    expect(listenMode({ term: '步', examples: ex }, zh)).toBe('sentence');
    expect(listenText({ term: '步', examples: ex }, zh)).toBe('我们走了三千步。');
    expect(listenMode({ term: '部', examples: [] }, zh)).toBe('none');
    expect(listenMode({ term: 'Haus', examples: [] }, de)).toBe('word');
  });

  it('retira solo las de un carácter sin frase, sin marcarlas como sanguijuela', async () => {
    const db = new LingoDB('listen-retire');
    const content = {
      vocab: [
        { id: 'a', term: '部', examples: [] },
        { id: 'b', term: '步', examples: ex },
        { id: 'c', term: '电影', examples: [] },
      ],
    } as unknown as LanguageContent;
    const base = {
      langId: 'zh',
      kind: 'listen' as const,
      due: 0,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      learning_steps: 0,
      reps: 0,
      lapses: 0,
      state: 0,
      createdAt: 0,
    };
    await db.cards.bulkPut(['a', 'b', 'c'].map((t) => ({ ...base, id: `zh:${t}#listen`, termId: t })));
    expect(await retireListenCards(zh, content, db)).toBe(1);
    expect(await retireListenCards(zh, content, db)).toBe(0);
    expect(await db.cards.get('zh:a#listen')).toMatchObject({ suspended: true, retired: true });
    expect((await db.cards.get('zh:b#listen'))?.suspended).toBeUndefined();
  });
});
