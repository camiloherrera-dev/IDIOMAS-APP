import { describe, expect, it } from 'vitest';
import fr from '../language.config';
import { checkGender, type FrGenderData } from './Gender';

describe('fr-gender', () => {
  const ecole: FrGenderData = { type: 'fr-gender', noun: 'école', meaning: 'la escuela', article: 'une', shown: "l'école" };
  it('acierta y falla según el artículo', () => {
    expect(checkGender(ecole, 'une').correct).toBe(true);
    expect(checkGender(ecole, 'un').correct).toBe(false);
    expect(checkGender(ecole, 'une').solution).toBe('une école');
    expect(checkGender(ecole, 'un').feedback).toContain("l'école");
  });
  it('los sustantivos generan su ejercicio y los de solo plural no', () => {
    const t = {
      id: 'x',
      term: 'la mer',
      pos: 'sustantivo',
      meaning: { es: 'el mar' },
      examples: [],
      extra: { gender: 'f' },
      notes: 'En francés es femenino: la mer.',
    };
    expect(fr.drills?.(t as never)).toEqual([
      { type: 'fr-gender', noun: 'mer', meaning: 'el mar', article: 'une', shown: 'la mer', differs: true },
    ]);
    const gens = { ...t, term: 'les gens', extra: { gender: 'm', plural: 'solo plural' } };
    expect(fr.drills?.(gens as never)).toEqual([]);
  });
});
