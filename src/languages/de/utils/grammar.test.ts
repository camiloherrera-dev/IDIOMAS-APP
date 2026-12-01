import { describe, expect, it } from 'vitest';
import { wordMatches } from '@/core/vocab';
import type { Term } from '@/core/types';
import de from '../language.config';
import { germanWordGrammar } from './grammar';

const noun = (term: string, gender: string, plural: string, es = ''): Term => ({
  id: term,
  term,
  meaning: { es },
  pos: 'sustantivo',
  tags: [],
  examples: [],
  extra: { gender, plural },
});

describe('gramática de las palabras alemanas', () => {
  it('separa el artículo, colorea por artículo y muestra el plural', () => {
    const g = germanWordGrammar(noun('der Tisch', 'm', 'die Tische'));
    expect(g).toMatchObject({ lead: { text: 'der', className: 'text-der' }, base: 'Tisch', aside: 'die Tische', group: 'der' });
    expect(g?.facts).toEqual(['Masculino', 'Plural: die Tische']);
    expect(germanWordGrammar(noun('das Kind', 'n', 'die Kinder'))?.lead?.className).toBe('text-das');
    expect(germanWordGrammar(noun('die Lampe', 'f', 'die Lampen'))?.lead?.className).toBe('text-die');
  });

  it('sustantivos sin plural o solo en plural', () => {
    expect(germanWordGrammar(noun('die Milch', 'f', 'sin plural'))).toMatchObject({
      aside: undefined,
      facts: ['Femenino', 'Sin plural'],
    });
    expect(germanWordGrammar(noun('die Eltern', 'pl', 'solo plural'))).toMatchObject({ group: 'die', facts: ['Solo plural'] });
  });

  it('no toca lo que no es un sustantivo con artículo', () => {
    expect(germanWordGrammar({ term: 'gehen', pos: 'verbo' })).toBeUndefined();
    expect(germanWordGrammar({ term: 'Deutschland', pos: 'sustantivo', extra: {} })).toBeUndefined();
  });

  it('la búsqueda encuentra la palabra por su forma, su plural y su significado, sin diéresis', () => {
    const tisch = noun('der Tisch', 'm', 'die Tische', 'la mesa');
    for (const q of ['tisch', 'Tisch', 'tische', 'mesa', 'der tisch']) expect(wordMatches(tisch, q, de), q).toBe(true);
    expect(wordMatches(tisch, 'stuhl', de)).toBe(false);
    const schoen: Term = { id: 'x', term: 'schön', meaning: { es: 'bonito' }, pos: 'adjetivo', tags: [], examples: [] };
    expect(wordMatches(schoen, 'schon', de)).toBe(true);
  });
});
