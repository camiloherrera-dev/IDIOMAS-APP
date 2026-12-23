import { afterEach, describe, expect, it } from 'vitest';
import type { LanguageContent, LanguagePack } from '@/core/types';
import { LingoDB } from '@/db';
import pt from '@/languages/pt/language.config';
import { cognateIds, retireCognateCards, withCard } from './cognates';
import { flattenLessons } from './lessons';
import { addTermsToDeck } from './srs';

const dbs: LingoDB[] = [];
const fresh = () => {
  const d = new LingoDB(`cog-${Math.random()}`);
  dbs.push(d);
  return d;
};
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});

const content = {
  units: [],
  guides: [],
  legacy: { viejo: 'casa' },
  vocab: [
    { id: 'casa', term: 'casa', extra: { cognate: true } },
    { id: 'garfo', term: 'garfo' },
  ],
} as unknown as LanguageContent;
const lang = { id: 'pt' } as LanguagePack;

describe('cognados sin tarjeta', () => {
  it('no entran al mazo', () => {
    expect(withCard(content, ['casa', 'garfo'])).toEqual(['garfo']);
  });

  it('retira las que ya estaban (también con el id antiguo), una sola vez, y respeta las agregadas después', async () => {
    const d = fresh();
    await addTermsToDeck('pt', ['viejo', 'garfo'], new Date(), d);
    expect(await retireCognateCards(lang, content, d)).toBe(1);
    const cards = await d.cards.toArray();
    expect(cards.find((c) => c.termId === 'viejo')).toMatchObject({ suspended: true, retired: true });
    expect(cards.find((c) => c.termId === 'garfo')?.retired).toBeFalsy();
    await addTermsToDeck('pt', ['casa'], new Date(), d);
    expect(await retireCognateCards(lang, content, d)).toBe(0);
    expect((await d.cards.where('termId').equals('casa').first())?.retired).toBeFalsy();
  });

  it('en el curso de portugués: hay cognados, ninguno es falso amigo y toda lección de palabras deja alguna tarjeta', async () => {
    const c = await pt.loadContent();
    expect(cognateIds(c).size).toBeGreaterThan(250);
    expect(c.vocab.filter((t) => t.extra?.cognate && t.extra?.falseFriend)).toEqual([]);
    const empty = flattenLessons(c)
      .filter((r) => r.lesson.vocab.length && !withCard(c, r.lesson.vocab).length)
      .map((r) => r.lesson.id);
    expect(empty).toEqual([]);
  });
});
