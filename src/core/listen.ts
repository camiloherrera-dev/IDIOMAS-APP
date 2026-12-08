import type { LanguageContent, LanguagePack, Term } from '@/core/types';
import { db, type LingoDB } from '@/db';

/**
 * Qué suena en una tarjeta de escuchar.
 * - `word`: la palabra sola (en chino, las de 2 caracteres o más casi nunca suenan igual que otra).
 * - `sentence`: palabras chinas de un solo carácter: muchas comparten sonido (bù: 不, 步, 部),
 *   así que suena la frase de ejemplo para dar contexto.
 * - `none`: de un carácter y sin frase de ejemplo: no tienen tarjeta de escuchar.
 */
export type ListenMode = 'word' | 'sentence' | 'none';

export function listenMode(term: Pick<Term, 'term' | 'examples'>, lang: Pick<LanguagePack, 'script'>): ListenMode {
  if (lang.script !== 'hanzi' || [...term.term].length > 1) return 'word';
  return term.examples?.length ? 'sentence' : 'none';
}

/** texto que suena en la tarjeta de escuchar */
export function listenText(term: Pick<Term, 'term' | 'examples'>, lang: Pick<LanguagePack, 'script'>): string {
  return listenMode(term, lang) === 'sentence' ? term.examples[0].text : term.term;
}

/**
 * Retira (aparta sin que cuente como sanguijuela) las tarjetas de escuchar que ya no tienen sentido:
 * palabras de un carácter sin frase de ejemplo. Idempotente. Devuelve cuántas retiró.
 */
export async function retireListenCards(lang: LanguagePack, content: LanguageContent, database: LingoDB = db): Promise<number> {
  if (lang.script !== 'hanzi') return 0;
  const terms = new Map(content.vocab.map((t) => [t.id, t]));
  const cards = await database.cards
    .where('langId')
    .equals(lang.id)
    .filter((c) => c.kind === 'listen' && !c.retired)
    .toArray();
  const retire = cards.filter((c) => {
    const t = terms.get(c.termId);
    return t && listenMode(t, lang) === 'none';
  });
  if (retire.length) await database.cards.bulkPut(retire.map((c) => ({ ...c, suspended: true, retired: true })));
  return retire.length;
}
