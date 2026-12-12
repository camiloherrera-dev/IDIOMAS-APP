import type { LanguageContent, LanguagePack, Term } from '@/core/types';
import { db, type LingoDB } from '@/db';

/**
 * Qué suena en una tarjeta de escuchar.
 * - `word`: la palabra sola (en chino, las de 2 caracteres o más casi nunca suenan igual que otra).
 * - `dictation`: palabras chinas de un solo carácter: muchas comparten sonido (bù: 不, 步, 部),
 *   así que suena la frase de ejemplo y hay que escribir el carácter que falta (dictado con hueco).
 * - `none`: de un carácter y sin frase de ejemplo: no tienen tarjeta de escuchar.
 */
export type ListenMode = 'word' | 'dictation' | 'none';

export function listenMode(term: Pick<Term, 'term' | 'examples'>, lang: Pick<LanguagePack, 'script'>): ListenMode {
  if (lang.script !== 'hanzi' || [...term.term].length > 1) return 'word';
  return term.examples?.length ? 'dictation' : 'none';
}

/** texto que suena en la tarjeta de escuchar */
export function listenText(term: Pick<Term, 'term' | 'examples'>, lang: Pick<LanguagePack, 'script'>): string {
  return listenMode(term, lang) === 'dictation' ? term.examples[0].text : term.term;
}

/** carácter que tapa el hueco del dictado */
export const GAP = '＿';

export interface Dictation {
  /** frase original */
  text: string;
  /** frase con el carácter tapado en cada aparición */
  masked: string;
  /** el carácter que hay que escribir */
  answer: string;
}

/** frase del dictado con hueco: tapa todas las apariciones del carácter */
export function dictationGap(term: Pick<Term, 'term' | 'examples'>): Dictation {
  const text = term.examples[0]?.text ?? '';
  return { text, masked: text.split(term.term).join(GAP), answer: term.term };
}

export interface DictationCheck {
  ok: boolean;
  /** qué le falta o sobra, para mostrarlo en el reverso */
  feedback?: string;
}

const PUNCT = /[\s\p{P}\p{S}]/gu;

/**
 * Corrige el dictado: solo vale el carácter exacto. No se acepta pinyin (lo que se mide es elegir
 * el carácter entre los que suenan igual) ni la palabra completa que lo contiene.
 */
export function checkDictation(typed: string, term: Pick<Term, 'term'>): DictationCheck {
  const t = typed.replace(PUNCT, '');
  if (t === term.term) return { ok: true };
  if (/^[a-züv]+[1-5]?$/i.test(t)) return { ok: false, feedback: 'Escribe el carácter, no el pinyin.' };
  if (t.includes(term.term)) return { ok: false, feedback: `Solo falta un carácter: ${term.term}.` };
  return { ok: false };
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
