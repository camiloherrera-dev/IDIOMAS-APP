import { describe, expect, it } from 'vitest';
import { buildPracticeSession } from './index';
import type { LanguagePack, Term } from '@/core/types';

const lang = { id: 'zh', script: 'hanzi', locale: 'zh-CN', features: { romanization: 'pinyin' } } as unknown as LanguagePack;
const term = (i: number) =>
  ({
    id: `t${i}`,
    term: ['爸爸', '妈妈', '你好', '谢谢', '再见'][i],
    reading: 'x',
    meaning: { es: `m${i}` },
    examples: [],
  }) as unknown as Term;

describe('práctica rápida', () => {
  it('no repite palabras aunque lleguen repetidas (varias tarjetas por palabra)', () => {
    const dupes = [term(0), term(0), term(1), term(1), term(2), term(2), term(3), term(3)];
    const items = buildPracticeSession(dupes, lang, 10, () => 0.3);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      const opts = (it as { data?: { options?: unknown[] } }).data?.options;
      if (opts) expect(new Set(opts.map((o) => JSON.stringify(o))).size).toBe(opts.length);
    }
  });
});
