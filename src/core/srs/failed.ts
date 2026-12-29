import { db, type CardRow, type LingoDB } from '@/db';
import { isHand, Rating, State } from './index';

const DAY = 86_400_000;
/** hasta dónde se mira atrás en los repasos */
export const FAILED_DAYS = 60;
/** aciertos seguidos después del último fallo con los que una tarjeta deja de contar como difícil */
export const RECOVERED_AFTER = 4;
/** un fallo suelto no es un patrón */
const MIN_FAILS = 2;
export const FAILED_LIMIT = 20;

export interface FailedCard {
  card: CardRow;
  /** veces que la falló en los últimos 60 días (o en total, si son más antiguas) */
  fails: number;
}

/**
 * Las tarjetas que más falla la persona, de más a menos. Salen de sus repasos de verdad: los fallos recientes pesan más
 * que los viejos, y una tarjeta sale de la lista cuando la acierta varias veces seguidas. No incluye las apartadas, que
 * tienen su propia lista («Palabras difíciles»), ni las de escribir a mano.
 */
export async function mostFailed(
  langId: string,
  { limit = FAILED_LIMIT, now = Date.now(), database = db }: { limit?: number; now?: number; database?: LingoDB } = {},
): Promise<FailedCard[]> {
  const since = now - FAILED_DAYS * DAY;
  const [cards, logs] = await Promise.all([
    database.cards.where('langId').equals(langId).toArray(),
    database.reviewLogs.where('langId').equals(langId).toArray(),
  ]);
  const recent = new Map<string, { wrong: number; streak: number; last: number }>();
  for (const l of logs.filter((x) => x.reviewedAt >= since).sort((a, b) => a.reviewedAt - b.reviewedAt)) {
    const r = recent.get(l.cardId) ?? { wrong: 0, streak: 0, last: 0 };
    if (l.rating === Rating.Again) recent.set(l.cardId, { wrong: r.wrong + 1, streak: 0, last: l.reviewedAt });
    else recent.set(l.cardId, { ...r, streak: r.streak + 1 });
  }
  return cards
    .filter((c) => !c.suspended && !isHand(c) && c.state !== State.New)
    .flatMap((card) => {
      const r = recent.get(card.id) ?? { wrong: 0, streak: 0, last: 0 };
      const fails = Math.max(r.wrong, card.lapses);
      if (fails < MIN_FAILS || r.streak >= RECOVERED_AFTER) return [];
      // sin fallos recientes y con memoria de semanas: ya la recuperó
      if (!r.wrong && card.stability >= 21) return [];
      return [{ card, fails, score: r.wrong * 2 + card.lapses, last: r.last }];
    })
    .sort((a, b) => b.score - a.score || b.last - a.last || a.card.id.localeCompare(b.card.id))
    .slice(0, limit)
    .map(({ card, fails }) => ({ card, fails }));
}
