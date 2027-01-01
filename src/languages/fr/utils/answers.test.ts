import { describe, expect, it } from 'vitest';
import { checkText } from '@/core/answer-check';
import type { Term } from '@/core/types';
import fr from '../language.config';
import { genderDrill } from './gender';
import { frenchIntroFacts, frenchWordGrammar } from './grammar';

const ok = (input: string, answer: string) => checkText(input, [answer], fr.answerCheck, fr.normalizeAnswer).correct;
const noun = (term: string, gender: 'm' | 'f', meaning: string): Term =>
  ({
    id: 'x',
    term,
    meaning: { es: meaning },
    pos: 'sustantivo',
    examples: [],
    tags: [],
    level: 'A1',
    extra: { gender },
  }) as Term;

describe('respuestas escritas en francés', () => {
  it('œ y æ se pueden escribir separadas', () => {
    expect(ok('soeur', 'sœur')).toBe(true);
    expect(ok('Oeuf', 'œuf')).toBe(true);
    expect(ok('curriculum vitae', 'curriculum vitæ')).toBe(true);
  });

  it('una letra final mal no es una errata', () => {
    expect(ok('étudiant', 'étudiante')).toBe(false);
    expect(ok('parler', 'parlez')).toBe(false);
    expect(ok('mangés', 'mangé')).toBe(false);
  });

  it('acepta la ortografía de 1990 sin circunflejo en i y u', () => {
    for (const [a, b] of [
      ['connaitre', 'connaître'],
      ['plait', 'plaît'],
      ['aout', 'août'],
      ['diner', 'dîner'],
      ['couter', 'coûter'],
    ])
      expect(ok(a, b), a).toBe(true);
  });

  it('el circunflejo se conserva donde distingue palabras', () => {
    for (const [a, b] of [
      ['du', 'dû'],
      ['sur', 'sûr'],
      ['mur', 'mûr'],
      ['jeune', 'jeûne'],
      ['croit', 'croît'],
      ['foret', 'forêt'],
    ])
      expect(ok(a, b), a).toBe(false);
  });
});

describe('género', () => {
  it('no pregunta un / une de nombres propios, siglas ni nombres de los dos géneros', () => {
    expect(genderDrill(noun('la France', 'f', 'Francia'))).toEqual([]);
    expect(genderDrill(noun('le CV', 'm', 'la hoja de vida'))).toEqual([]);
    expect(genderDrill(noun('le collègue', 'm', 'el compañero de trabajo'))).toEqual([]);
  });

  it('calcula la diferencia con el artículo de la traducción', () => {
    expect(genderDrill(noun('la mer', 'f', 'el mar'))[0]).toMatchObject({ article: 'une', differs: true });
    expect(genderDrill(noun('la maison', 'f', 'la casa'))[0]).not.toHaveProperty('differs');
    expect(genderDrill(noun("l'eau", 'f', 'el agua'))[0]).not.toHaveProperty('differs');
  });

  it('muestra el género de los sustantivos sin artículo y el auxiliar être', () => {
    expect(frenchWordGrammar(noun('lundi', 'm', 'lunes'))?.facts).toEqual(['Masculino']);
    expect(frenchWordGrammar(noun('lait', 'm', 'leche'))?.base).toBe('lait');
    const verb = (term: string) => frenchIntroFacts({ term, pos: 'verbo' });
    expect(verb('aller')).toEqual(['Passé composé con être']);
    expect(verb('se lever')).toEqual(['Passé composé con être']);
    expect(verb('manger')).toEqual([]);
    expect(verb('passer un examen')).toEqual([]);
  });
});
