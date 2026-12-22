import { describe, expect, it } from 'vitest';
import { checkText } from '@/core/answer-check';
import { englishWordGrammar } from './grammar';
import { normalizeEnglish } from './normalize';

const check = (input: string, answer: string) =>
  checkText(input, [answer], { diacritics: 'lenient', typoTolerance: true }, normalizeEnglish);

describe('respuestas en inglés', () => {
  it('acepta las dos ortografías', () => {
    expect(check('My favourite colour is grey', 'My favorite color is gray').correct).toBe(true);
    expect(check('the city centre', 'the city center').correct).toBe(true);
    expect(check('We travelled to London', 'We traveled to London').correct).toBe(true);
    expect(check('They organised a party', 'They organized a party').correct).toBe(true);
    expect(check('I analysed the data', 'I analyzed the data').correct).toBe(true);
    expect(check('the theatre', 'the theater').correct).toBe(true);
  });

  it('no confunde palabras que se escriben con s en los dos (advise, exercise, rise)', () => {
    expect(normalizeEnglish('advise exercise rise surprise promise')).toBe('advise exercise rise surprise promise');
  });

  it('expande las contracciones sin ambigüedad', () => {
    expect(check("I don't know", 'I do not know').correct).toBe(true);
    expect(check('I do not know', "I don't know").correct).toBe(true);
    expect(check("She won't come", 'She will not come').correct).toBe(true);
    expect(check("I can't swim", 'I cannot swim').correct).toBe(true);
    expect(check("I'm tired", 'I am tired').correct).toBe(true);
    expect(check('They’re here', 'They are here').correct).toBe(true);
    expect(check("We've finished", 'We have finished').correct).toBe(true);
  });

  it("deja 's y 'd como están (is, has, posesivo; had, would)", () => {
    expect(normalizeEnglish('it s ana s book')).toBe('it s ana s book');
    expect(normalizeEnglish('she d like it')).toBe('she d like it');
  });

  it('la «l» doble: solo se quita en los verbos británicos (travelled), no en recalled, controlled…', () => {
    expect(normalizeEnglish('recalled enrolled fulfilled installed compelled rebelled')).toBe(
      'recalled enrolled fulfilled installed compelled rebelled',
    );
    expect(normalizeEnglish('controlled patrolled refilled')).toBe('controlled patrolled refilled');
    expect(normalizeEnglish('travelled cancelled labelling')).toBe('traveled canceled labeling');
    expect(check('She recalled it', 'She recalled it').correct).toBe(true);
    expect(normalizeEnglish('recaled')).not.toBe(normalizeEnglish('recalled'));
  });

  it('centred y centring se aceptan como centered y centering', () => {
    expect(normalizeEnglish('centred metred theatres')).toBe('centered metered theaters');
    expect(normalizeEnglish('centring')).toBe('centering');
    expect(check('a centred text', 'a centered text').correct).toBe(true);
    expect(normalizeEnglish('centre metre')).toBe('center meter');
  });

  it('«a.m.» y «p.m.» no se expanden como contracciones', () => {
    expect(normalizeEnglish('at 7 a m')).toBe('at 7 am');
    expect(normalizeEnglish('at 7 p m')).toBe('at 7 pm');
    expect(check('at 7 a.m.', 'at 7 am').correct).toBe(true);
    expect(normalizeEnglish('re read it')).toBe('re read it');
    expect(normalizeEnglish('i m sure they re here and we ll go')).toBe('i am sure they are here and we will go');
  });

  it('una palabra distinta sigue siendo un error', () => {
    expect(check('I am tired', 'I am hungry').correct).toBe(false);
  });
});

describe('ficha de una palabra en inglés', () => {
  it('verbo irregular: AFI, pasado y participio', () => {
    const g = englishWordGrammar({ term: 'go', pos: 'verbo', extra: { ipa: 'ɡoʊ', past: 'went', pp: 'gone' } });
    expect(g).toMatchObject({ base: 'go', aside: 'went, gone', facts: ['/ɡoʊ/', 'Pasado: went', 'Participio: gone'] });
    expect(g?.forms).toEqual(['went', 'gone']);
  });

  it('variantes: muestra la primera en la lista y busca todas', () => {
    const g = englishWordGrammar({ term: 'learn', pos: 'verbo', extra: { past: 'learned / learnt', pp: 'learned / learnt' } });
    expect(g?.aside).toBe('learned, learned');
    expect(g?.forms).toContain('learnt');
  });

  it('sustantivos: plural irregular e incontables', () => {
    expect(englishWordGrammar({ term: 'child', pos: 'sustantivo', extra: { plural: 'children' } })).toMatchObject({
      aside: 'children',
      facts: ['Plural: children'],
    });
    expect(englishWordGrammar({ term: 'advice', pos: 'sustantivo', extra: { uncountable: true } })?.facts).toEqual([
      'Incontable',
    ]);
  });

  it('falso amigo y ortografía británica', () => {
    const g = englishWordGrammar({ term: 'favorite', pos: 'adjetivo', extra: { falseFriend: true, uk: 'favourite' } });
    expect(g?.facts).toEqual(['Falso amigo', 'Británico: favourite']);
    expect(g?.forms).toEqual(['favourite']);
  });

  it('sin datos no hay ficha extra', () => {
    expect(englishWordGrammar({ term: 'kitchen', pos: 'sustantivo', extra: {} })).toBeUndefined();
  });
});
