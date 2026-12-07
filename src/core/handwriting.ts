import { createEmptyCard, State } from 'ts-fsrs';
import { flattenLessons } from '@/core/lessons';
import { availableAt, cardId, cardToRow, newSeenToday } from '@/core/srs';
import type { LanguageContent, Term } from '@/core/types';
import { db, type CardRow, type LingoDB } from '@/db';

/** grupos de la lista oficial de escritura (书写字) que cubre la app */
export const HAND_LEVELS = ['1-2', '3', '4', '5'] as const;
export type HandLevel = (typeof HAND_LEVELS)[number];
export const HAND_LEVEL_NAME: Record<HandLevel, string> = { '1-2': 'HSK 1–2', '3': 'HSK 3', '4': 'HSK 4', '5': 'HSK 5' };
export const DEFAULT_HAND_PER_DAY = 10;

export interface HandListEntry {
  c: string;
  lv: HandLevel;
  /** palabra de ejemplo cuando el carácter no sale en el curso (HSK 5) */
  ex?: { w: string; py: string; en: string };
}

export interface HandChar {
  char: string;
  level: HandLevel;
  /** palabra del curso donde aparece por primera vez */
  term?: Term;
  example?: HandListEntry['ex'];
  /** lección que lo desbloquea; sin lección: se abre al terminar todo el curso (HSK 5) */
  unlockLesson?: string;
}

export const handTermId = (char: string) => `hz-${char}`;
export const handCardId = (langId: string, char: string) => cardId(langId, handTermId(char), 'hand');
export const charOfHandCard = (c: Pick<CardRow, 'termId'>) => c.termId.slice(3);

/** une la lista oficial con el curso: palabra de ejemplo y lección que lo desbloquea */
export function handChars(list: HandListEntry[], content: LanguageContent): HandChar[] {
  const terms = new Map(content.vocab.map((t) => [t.id, t]));
  const first = new Map<string, { term: Term; lesson: string }>();
  for (const { lesson } of flattenLessons(content)) {
    for (const id of lesson.vocab) {
      const t = terms.get(id);
      if (!t) continue;
      for (const ch of t.term) if (!first.has(ch)) first.set(ch, { term: t, lesson: lesson.id });
    }
  }
  return list.map((e) => {
    const f = first.get(e.c);
    return { char: e.c, level: e.lv, term: f?.term, example: e.ex, unlockLesson: f?.lesson };
  });
}

/** desbloqueados: su lección está hecha; los que no salen en el curso, al terminar todas las lecciones */
export function unlockedHand(chars: HandChar[], completed: Set<string>, courseDone: boolean): HandChar[] {
  return chars.filter((c) => (c.unlockLesson ? completed.has(c.unlockLesson) : courseDone));
}

export interface HandQueue {
  /** tarjetas que tocan hoy (ya vistas antes) */
  due: CardRow[];
  /** caracteres nuevos de hoy, en el orden de la lista */
  fresh: HandChar[];
}

/** sesión de escritura de hoy: vencidas primero y luego nuevas hasta el cupo diario */
export async function buildHandQueue(
  langId: string,
  unlocked: HandChar[],
  perDay: number,
  now = new Date(),
  database: LingoDB = db,
): Promise<HandQueue> {
  const cards = await database.cards
    .where('langId')
    .equals(langId)
    .filter((c) => c.kind === 'hand')
    .toArray();
  const have = new Set(cards.map(charOfHandCard));
  const t = now.getTime();
  const due = cards.filter((c) => !c.suspended && c.state !== State.New && availableAt(c) <= t).sort((a, b) => a.due - b.due);
  const seen = (await newSeenToday(langId, now, database)).hand ?? 0;
  const room = Math.max(0, perDay - seen);
  const fresh = unlocked.filter((c) => !have.has(c.char)).slice(0, room);
  return { due, fresh };
}

/** crea la tarjeta de un carácter nuevo (si no existe) y devuelve su id */
export async function ensureHandCard(langId: string, char: string, now = new Date(), database: LingoDB = db) {
  const id = handCardId(langId, char);
  if (!(await database.cards.get(id)))
    await database.cards.put({
      ...cardToRow(createEmptyCard(now), { id, langId, termId: handTermId(char), createdAt: now.getTime() }),
      kind: 'hand',
    });
  return id;
}

export interface HandStats {
  level: HandLevel;
  total: number;
  unlocked: number;
  /** con tarjeta (ya practicados alguna vez) */
  started: number;
  /** sostenidos en la memoria (estabilidad de 21 días o más) */
  known: number;
}

/** avance por grupo de la lista oficial */
export function handStats(chars: HandChar[], unlocked: HandChar[], cards: CardRow[]): HandStats[] {
  const byChar = new Map(cards.filter((c) => c.kind === 'hand').map((c) => [charOfHandCard(c), c]));
  const open = new Set(unlocked.map((c) => c.char));
  return HAND_LEVELS.map((level) => {
    const list = chars.filter((c) => c.level === level);
    return {
      level,
      total: list.length,
      unlocked: list.filter((c) => open.has(c.char)).length,
      started: list.filter((c) => byChar.has(c.char)).length,
      known: list.filter((c) => {
        const card = byChar.get(c.char);
        return card && card.state === State.Review && card.stability >= 21;
      }).length,
    };
  });
}

/** calificación según los fallos de trazo al escribir de memoria */
export function handRating(mistakes: number, usedHint: boolean): 1 | 2 | 3 {
  if (usedHint || mistakes >= 3) return 1; // Otra vez
  if (mistakes >= 1) return 2; // Difícil
  return 3; // Bien
}
