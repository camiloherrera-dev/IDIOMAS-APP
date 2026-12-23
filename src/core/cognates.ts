import type { LanguageContent, LanguagePack, Term } from '@/core/types';
import { db, type LingoDB } from '@/db';

/**
 * Cognados obvios (portugués: «casa», «família», «decidir»): se enseñan en las lecciones, pero no gastan una
 * tarjeta de repaso ni cuentan en el vocabulario por saber. Los marca el generador del curso con `extra.cognate`
 * (content-src/pt/sin-tarjeta.txt). Quien quiera repasar uno lo agrega a mano desde Palabras.
 */
export const isCognate = (t: Pick<Term, 'extra'> | undefined) => t?.extra?.cognate === true;

const cache = new WeakMap<LanguageContent, Set<string>>();

/** ids del curso que no llevan tarjeta */
export function cognateIds(content: LanguageContent): Set<string> {
  let ids = cache.get(content);
  if (!ids) cache.set(content, (ids = new Set(content.vocab.filter(isCognate).map((t) => t.id))));
  return ids;
}

/** de estas palabras, las que sí llevan tarjeta */
export function withCard(content: LanguageContent, termIds: string[]): string[] {
  const skip = cognateIds(content);
  return skip.size ? termIds.filter((id) => !skip.has(id)) : termIds;
}

const DONE = (langId: string) => `cognates-retired:${langId}`;

/**
 * Retira del repaso las tarjetas de cognados que ya estaban en el mazo (sin borrar su historial). Una sola vez por
 * dispositivo: si después alguien agrega uno a mano, se respeta. Devuelve cuántas retiró.
 */
export async function retireCognateCards(lang: LanguagePack, content: LanguageContent, database: LingoDB = db): Promise<number> {
  const skip = cognateIds(content);
  if (!skip.size || (await database.meta.get(DONE(lang.id)))) return 0;
  const cards = await database.cards
    .where('langId')
    .equals(lang.id)
    .filter((c) => c.kind !== 'hand' && !c.retired && skip.has(content.legacy?.[c.termId] ?? c.termId))
    .toArray();
  if (cards.length) await database.cards.bulkPut(cards.map((c) => ({ ...c, suspended: true, retired: true })));
  await database.meta.put({ key: DONE(lang.id), value: Date.now() });
  return cards.length;
}
