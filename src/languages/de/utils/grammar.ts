import type { Term, WordGrammar } from '@/core/types';

const ARTICLE = /^(der|die|das) (.+)$/;

/** clase de color de cada artículo; el artículo siempre va escrito, el color solo ayuda */
const TONE: Record<string, string> = { der: 'text-der', die: 'text-die', das: 'text-das' };

const GENDER: Record<string, string> = { m: 'Masculino', f: 'Femenino', n: 'Neutro', pl: 'Solo plural' };

/**
 * Artículo, plural y género de un sustantivo alemán para Vocabulario.
 * Los sustantivos se guardan como «der Tisch» con `extra.gender` (m, f, n, pl) y `extra.plural`
 * («die Tische», «sin plural» o «solo plural»).
 */
export function germanWordGrammar(term: Pick<Term, 'term' | 'pos' | 'extra'>): WordGrammar | undefined {
  if (term.pos !== 'sustantivo') return undefined;
  const m = ARTICLE.exec(term.term);
  if (!m) return undefined;
  const [, article, base] = m;
  const x = (term.extra ?? {}) as { gender?: string; plural?: string };
  const plural = x.plural?.startsWith('die ') ? x.plural : undefined;
  const facts = [GENDER[x.gender ?? ''], plural ? `Plural: ${plural}` : x.plural === 'sin plural' ? 'Sin plural' : undefined];
  return {
    lead: { text: article, className: TONE[article] },
    base,
    aside: plural,
    facts: [...new Set(facts.filter((f): f is string => Boolean(f)))],
    forms: plural ? [plural] : [],
    group: article,
  };
}
