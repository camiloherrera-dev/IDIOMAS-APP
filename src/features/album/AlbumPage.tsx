import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { State } from 'ts-fsrs';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LibraryTabs } from '@/components/LibraryTabs';
import { PageHeader } from '@/components/PageHeader';
import { Sheet } from '@/components/ui/Sheet';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/components/ui/cn';
import { isKnown, termsInDeck } from '@/core/srs';
import type { Term } from '@/core/types';
import type { CardRow } from '@/db';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { Tx, useT } from '@/i18n/Tx';
import { StrokeCanvas } from '@/languages/zh/tools/StrokeTool';

type CharStatus = 0 | 1 | 2 | 3;
/** estabilidad (días) a partir de la cual un carácter cuenta como dominado */
const MASTERED_DAYS = 60;

const STATUS = [
  { label: 'Sin ver', cls: 'bg-sunken text-ink-3' },
  { label: 'Aprendiendo', cls: 'bg-[color-mix(in_oklab,var(--c-accent)_22%,var(--c-surface))] text-ink' },
  { label: 'Sabido', cls: 'bg-[color-mix(in_oklab,var(--c-accent)_58%,var(--c-surface))] text-ink' },
  { label: 'Dominado', cls: 'bg-accent text-accent-ink' },
] as const;

function cardStatus(c: CardRow | undefined): CharStatus {
  if (!c) return 0;
  if (c.state === State.Review && c.stability >= MASTERED_DAYS) return 3;
  return isKnown(c) ? 2 : 1;
}

const isHan = (ch: string) => /\p{Script=Han}/u.test(ch);

interface CharInfo {
  char: string;
  level: string;
  words: Term[];
}

/** álbum de caracteres: todos los caracteres del curso por nivel, coloreados según lo bien que los sabes */
export function AlbumPage() {
  const tr = useT();
  const { lang, profile, content } = useActiveLanguage();
  const deck = useLiveQuery(() => (lang && content ? termsInDeck(lang.id, content.legacy) : undefined), [lang?.id, content]);
  const [selected, setSelected] = useState<CharInfo | null>(null);

  const chars = useMemo(() => {
    if (!content) return [];
    const map = new Map<string, CharInfo>();
    for (const t of content.vocab) {
      for (const ch of t.term) {
        if (!isHan(ch)) continue;
        const cur = map.get(ch);
        if (cur) cur.words.push(t);
        else map.set(ch, { char: ch, level: t.level ?? '', words: [t] });
      }
    }
    return [...map.values()];
  }, [content]);

  if (!lang || !content || !deck) return <ScreenSkeleton />;

  // un carácter vale lo que la mejor palabra que lo contiene
  const statusOf = (c: CharInfo) => Math.max(0, ...c.words.map((w) => cardStatus(deck.get(w.id)))) as CharStatus;
  const groups = lang.levels
    .map((l) => ({ ...l, items: chars.filter((c) => c.level === l.id) }))
    .filter((g) => g.items.length > 0);
  const counts = [0, 0, 0, 0];
  for (const c of chars) counts[statusOf(c)]++;
  const seen = chars.length - counts[0];

  return (
    <div>
      <PageHeader title={tr('Biblioteca')} right={profile ? <LanguageSwitcher lang={lang} profile={profile} /> : undefined} />
      <LibraryTabs />
      <div className="px-5 pb-8">
        <section className="card mt-3 p-5" aria-labelledby="album-h">
          <h2 id="album-h" className="font-bold tracking-tight">
            <Tx k="Álbum de caracteres" />
          </h2>
          <p className="mt-1 text-sm text-ink-3">
            {seen} de {chars.length} caracteres vistos · {counts[3]} dominados
          </p>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
            {[3, 2, 1].map((s) => (
              <div key={s} className={STATUS[s].cls} style={{ width: `${(counts[s] / Math.max(1, chars.length)) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
            {STATUS.map((s, i) => (
              <li key={s.label} className="flex items-center gap-1.5">
                <span className={cn('size-3 rounded-[0.25rem]', s.cls)} />
                {s.label} <span className="text-ink-3 tabular-nums">{counts[i]}</span>
              </li>
            ))}
          </ul>
        </section>

        {groups.map((g) => {
          const done = g.items.filter((c) => statusOf(c) >= 2).length;
          return (
            <section key={g.id} className="mt-6" aria-labelledby={`alb-${g.id}`}>
              <h2 id={`alb-${g.id}`} className="flex items-baseline justify-between font-bold tracking-tight">
                {g.name}
                <span className="text-sm font-medium text-ink-3 tabular-nums">
                  {done}/{g.items.length} sabidos
                </span>
              </h2>
              <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.6rem,1fr))] gap-1.5">
                {g.items.map((c) => {
                  const s = statusOf(c);
                  return (
                    <li key={c.char}>
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        aria-label={`${c.char}: ${STATUS[s].label}`}
                        className={cn(
                          'pressable flex aspect-square w-full items-center justify-center rounded-[0.6rem] text-[1.35rem] leading-none',
                          STATUS[s].cls,
                        )}
                        lang="zh"
                      >
                        {c.char}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <Sheet open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Carácter ${selected.char}` : ''}>
        {selected && (
          <div className="grid gap-4 pb-4">
            <p className="text-sm text-ink-2">
              {STATUS[statusOf(selected)].label} · aparece en {selected.words.length}{' '}
              {selected.words.length === 1 ? 'palabra' : 'palabras'}
            </p>
            <ul className="grid gap-1.5">
              {selected.words.slice(0, 8).map((w) => (
                <li key={w.id} className="flex items-center gap-3 rounded-[0.8rem] bg-sunken px-3 py-2">
                  <span className={cn('size-2.5 shrink-0 rounded-full', STATUS[cardStatus(deck.get(w.id))].cls)} />
                  <span className="text-lg" lang="zh">
                    {w.term}
                  </span>
                  <span className="text-sm text-ink-3">{w.reading}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-sm text-ink-2">{w.meaning.es}</span>
                </li>
              ))}
            </ul>
            <StrokeCanvas char={selected.char} size={200} />
          </div>
        )}
      </Sheet>
    </div>
  );
}
