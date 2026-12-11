import { State } from 'ts-fsrs';
import type { CardRow } from '@/db';
import { startOfDay } from './index';

/**
 * Aviso de carga de estudio: cuándo conviene parar de meter palabras nuevas.
 * Solo avisa; nunca impide hacer más lecciones.
 *
 * - Palabras nuevas de hoy: unas 8 por lección de vocabulario. A partir de 3 lecciones (24 palabras)
 *   el repaso de los días siguientes se carga mucho (cada palabra trae varios repasos).
 * - Repasos atrasados: con 100 o más tarjetas vencidas, lo que más rinde es ponerse al día.
 */
export const LOAD_LIMITS = { newWords: 24, backlog: 100 };

export interface StudyLoad {
  newWordsToday: number;
  backlog: number;
  /** por qué avisa; null = no hace falta avisar */
  reason: 'new' | 'backlog' | 'both' | null;
}

/** palabras distintas que entraron hoy al mazo por una lección (no las que marcó una prueba de nivel) */
export function newWordsToday(cards: CardRow[], now = new Date()): number {
  const from = startOfDay(now);
  const terms = new Set<string>();
  for (const c of cards) {
    if ((c.kind ?? 'recog') !== 'recog' || c.retired || c.createdAt < from) continue;
    // una prueba de nivel las agrega ya repasadas, en el mismo instante en que las crea
    if (c.last_review !== undefined && c.last_review === c.createdAt) continue;
    terms.add(c.termId);
  }
  return terms.size;
}

/** tarjetas ya estudiadas que están vencidas (sin contar las nuevas ni las apartadas) */
export function reviewBacklog(cards: CardRow[], now = new Date()): number {
  const t = now.getTime();
  return cards.filter((c) => !c.suspended && !c.retired && c.kind !== 'hand' && c.state !== State.New && c.due <= t).length;
}

export function studyLoad(cards: CardRow[], now = new Date(), limits = LOAD_LIMITS): StudyLoad {
  const fresh = newWordsToday(cards, now);
  const backlog = reviewBacklog(cards, now);
  const many = fresh >= limits.newWords;
  const late = backlog >= limits.backlog;
  return { newWordsToday: fresh, backlog, reason: many && late ? 'both' : many ? 'new' : late ? 'backlog' : null };
}
