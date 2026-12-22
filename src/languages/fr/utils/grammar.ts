import type { Term, WordGrammar } from '@/core/types';

const ARTICLE = /^(le|la|les|l')\s?(.+)$/;

/** color del artículo: el mismo azul y rojo que der y die en alemán (masculino y femenino) */
const TONE: Record<string, string> = { m: 'text-der', f: 'text-die' };
const GENDER: Record<string, string> = { m: 'Masculino', f: 'Femenino' };

/**
 * Artículo, género y plural de un sustantivo francés para Vocabulario y la ficha.
 * Los sustantivos se guardan con su artículo («la maison», «l'école») y `extra.gender` (m o f); con l' y les
 * el género no se ve en el artículo y por eso la ficha lo dice. `extra.plural` solo existe si es irregular.
 */
export function frenchWordGrammar(term: Pick<Term, 'term' | 'pos' | 'extra'>): WordGrammar | undefined {
  if (term.pos !== 'sustantivo') return undefined;
  const m = ARTICLE.exec(term.term.replace('’', "'"));
  if (!m) return undefined;
  const [, article, base] = m;
  const x = (term.extra ?? {}) as { gender?: string; plural?: string; feminine?: string };
  const gender = x.gender ?? '';
  const plural = x.plural && x.plural !== 'solo plural' ? `les ${x.plural}` : undefined;
  const hidden = article === "l'" || article === 'les';
  const facts = [
    GENDER[gender] ? (hidden ? `${GENDER[gender]} (no se ve en «${article}»)` : GENDER[gender]) : undefined,
    plural ? `Plural: ${plural}` : x.plural === 'solo plural' ? 'Solo plural' : undefined,
    x.feminine ? `Femenino: ${x.feminine}` : undefined,
  ];
  return {
    lead: { text: article, className: TONE[gender] ?? '' },
    base,
    aside: plural,
    facts: facts.filter((f): f is string => Boolean(f)),
    forms: [plural, x.feminine].filter((f): f is string => Boolean(f)),
    group: gender || undefined,
  };
}

/** datos de la tarjeta de palabra nueva: género cuando el artículo no lo muestra, auxiliar del passé composé */
export function frenchIntroFacts(term: Pick<Term, 'term' | 'pos' | 'extra'>): string[] {
  const g = frenchWordGrammar(term);
  if (g) return g.facts.filter((f) => f.includes('no se ve') || f.startsWith('Plural') || f.startsWith('Femenino'));
  return [];
}
