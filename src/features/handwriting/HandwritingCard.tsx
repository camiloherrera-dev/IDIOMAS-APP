import { CaretRight, PencilSimpleLine } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  DEFAULT_HAND_PER_DAY,
  HAND_LEVEL_NAME,
  buildHandQueue,
  handChars,
  handStats,
  unlockedHand,
  type HandListEntry,
} from '@/core/handwriting';
import { flattenLessons } from '@/core/lessons';
import type { LanguageContent } from '@/core/types';
import { db, type Profile } from '@/db';

/** tarjeta de Repasar: avance en la lista oficial de escritura y lo que toca hoy */
export function HandwritingCard({ langId, content, profile }: { langId: string; content: LanguageContent; profile: Profile }) {
  const [list, setList] = useState<HandListEntry[] | null>(null);
  useEffect(() => {
    void import('@/languages/zh/content/handwriting.json').then((m) => setList(m.default.chars as HandListEntry[]));
  }, []);
  const chars = useMemo(() => (list ? handChars(list, content) : null), [list, content]);
  const perDay = profile.handPerDay ?? DEFAULT_HAND_PER_DAY;

  const data = useLiveQuery(async () => {
    if (!chars) return undefined;
    const done = new Set((await db.lessonProgress.where('langId').equals(langId).toArray()).map((p) => p.lessonId));
    const all = flattenLessons(content);
    const unlocked = unlockedHand(chars, done, all.length > 0 && all.every((r) => done.has(r.lesson.id)));
    const cards = await db.cards
      .where('langId')
      .equals(langId)
      .filter((c) => c.kind === 'hand')
      .toArray();
    const q = await buildHandQueue(langId, unlocked, perDay);
    return { stats: handStats(chars, unlocked, cards), today: q.due.length + q.fresh.length, due: q.due.length };
  }, [chars, langId, perDay, content]);

  if (perDay === 0 || !data) return null;
  const current = data.stats.find((s) => s.known < s.total) ?? data.stats[data.stats.length - 1];

  return (
    <Link to="/escritura" className="card pressable mt-4 block px-4 py-4" aria-label="Escribir a mano">
      <div className="flex items-center gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[0.85rem] bg-accent-soft text-accent">
          <PencilSimpleLine size={22} weight="fill" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Escribir a mano</span>
          <span className="block text-sm text-ink-3">
            {data.today > 0
              ? `${data.today} ${data.today === 1 ? 'carácter' : 'caracteres'} para hoy${data.due ? ` (${data.due} de repaso)` : ''}`
              : 'Nada para hoy: se abren al terminar sus lecciones'}
          </span>
        </span>
        <CaretRight size={18} weight="bold" className="shrink-0 text-ink-3" />
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {data.stats.map((s) => (
          <li key={s.level} className={`rounded-[0.7rem] bg-sunken px-2 py-1.5 ${s.level === current.level ? 'hairline' : ''}`}>
            <span className="block text-[0.72rem] font-medium text-ink-3">{HAND_LEVEL_NAME[s.level]}</span>
            <span className="block text-sm font-bold tabular-nums">
              {s.known}
              <span className="font-medium text-ink-3">/{s.total}</span>
            </span>
            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-surface" aria-hidden>
              <span className="block h-full rounded-full bg-accent" style={{ width: `${(s.known / s.total) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-3">Sabidos de la lista oficial de escritura del HSK.</p>
    </Link>
  );
}
