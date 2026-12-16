import type { Term, WordGrammar } from '@/core/types';

interface EnglishExtra {
  ipa?: string;
  past?: string;
  pp?: string;
  plural?: string;
  uncountable?: boolean;
  pattern?: string;
  falseFriend?: boolean;
  uk?: string;
  def?: string;
  collocation?: string;
}

/**
 * Datos de la ficha de una palabra en inglés (decisión 6 del plan): AFI, pasado y participio de los
 * irregulares, plural irregular, si es incontable, patrón del verbo, falso amigo y ortografía británica.
 * En la lista se ve al lado lo que más se olvida: «go · went, gone», «child · children».
 */
export function englishWordGrammar(term: Pick<Term, 'term' | 'pos' | 'extra'>): WordGrammar | undefined {
  const x = (term.extra ?? {}) as EnglishExtra;
  const irregular = term.pos === 'verbo' && x.past && x.pp ? { past: x.past, pp: x.pp } : undefined;
  const plural = term.pos === 'sustantivo' && x.plural ? x.plural : undefined;
  const facts = [
    x.ipa ? `/${x.ipa}/` : undefined,
    irregular ? `Pasado: ${irregular.past}` : undefined,
    irregular ? `Participio: ${irregular.pp}` : undefined,
    plural ? `Plural: ${plural}` : undefined,
    x.uncountable ? 'Incontable' : undefined,
    x.pattern ? `Patrón: ${x.pattern}` : undefined,
    x.falseFriend ? 'Falso amigo' : undefined,
    x.uk ? `Británico: ${x.uk}` : undefined,
    x.collocation ? `Colocación: ${x.collocation}` : undefined,
    x.def ? `En inglés: ${x.def}` : undefined,
  ].filter((f): f is string => Boolean(f));
  if (!facts.length) return undefined;
  const split = (s: string) => s.split(' / ');
  return {
    base: term.term,
    aside: irregular ? `${split(irregular.past)[0]}, ${split(irregular.pp)[0]}` : plural,
    facts,
    forms: [
      ...(irregular ? [...split(irregular.past), ...split(irregular.pp)] : []),
      ...(plural ? [plural] : []),
      ...(x.uk ? [x.uk] : []),
    ],
  };
}
