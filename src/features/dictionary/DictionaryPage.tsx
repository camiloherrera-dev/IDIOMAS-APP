import { useT } from '@/i18n/Tx';
import { BookBookmark, CaretRight, MagnifyingGlass, Plus, Shuffle, Trash } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LibraryTabs } from '@/components/LibraryTabs';
import { PageHeader } from '@/components/PageHeader';
import { SpeakButton } from '@/components/SpeakButton';
import { TermText } from '@/components/TermText';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { useDesktop } from '@/hooks/useMediaQuery';
import { isTyping } from '@/core/keys';
import { ScreenSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { isCognate } from '@/core/cognates';
import { addTermsToDeck, cardId, termsInDeck } from '@/core/srs';
import { isHard, wordMatches, wordPlaces, wordStatus, type WordPlace, type WordStatus } from '@/core/vocab';
import type { LanguagePack, Term } from '@/core/types';
import { recordDeletion } from '@/db/sync';
import { db, type CardRow } from '@/db';
import { useActiveLanguage } from '@/hooks/useLanguage';

type Status = 'all' | WordStatus | 'hard';
const MINE = 'mias';

interface Entry extends Term {
  custom?: boolean;
}

const STATUS_LABEL: Record<WordStatus, string> = { new: 'Sin ver', learning: 'Aprendiendo', known: 'Sabida' };
const STATUS_DOT: Record<WordStatus, string> = { new: 'bg-line', learning: 'bg-warn', known: 'bg-ok' };

/**
 * Vocabulario: todas las palabras del curso por nivel y por tema, con su estado (sin ver,
 * aprendiendo, sabida), ficha, búsqueda, palabras propias y botones para practicar.
 */
export function DictionaryPage() {
  const tr = useT();
  const { lang, profile, content } = useActiveLanguage();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [hide, setHide] = useState(false);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Entry | null>(null);
  const [adding, setAdding] = useState(false);
  const desk = useDesktop();
  const [group, setGroup] = useState('');

  const levels = lang?.levels ?? [];
  const wanted = params.get('nivel') ?? '';
  const level = wanted === MINE || levels.some((l) => l.id === wanted) ? wanted : '';
  const setLevel = (v: string) => {
    setShown(new Set());
    setParams(v ? { nivel: v } : {}, { replace: true });
  };

  const custom = useLiveQuery(() => (lang ? db.customTerms.where('langId').equals(lang.id).toArray() : []), [lang?.id]);
  const deck = useLiveQuery(
    () => (lang && content ? termsInDeck(lang.id, content.legacy) : Promise.resolve(new Map<string, CardRow>())),
    [lang?.id, content],
  );

  const places = useMemo(() => (content ? wordPlaces(content) : new Map<string, WordPlace>()), [content]);

  const entries: Entry[] = useMemo(() => {
    const mine: Entry[] = (custom ?? []).map((c) => ({
      id: c.id,
      term: c.term,
      reading: c.reading,
      meaning: { es: c.meaning },
      notes: c.notes,
      tags: c.tags,
      examples: [],
      custom: true,
    }));
    // las del curso en el orden de la ruta
    const course = [...(content?.vocab ?? [])].sort(
      (a, b) => (places.get(a.id)?.order ?? 1e9) - (places.get(b.id)?.order ?? 1e9),
    );
    return [...mine, ...course];
  }, [custom, content, places]);

  const inLevel = useMemo(
    () => entries.filter((e) => (level === MINE ? e.custom : !level || e.level === level)),
    [entries, level],
  );

  const counts = useMemo(() => {
    const c = { new: 0, learning: 0, known: 0, hard: 0 };
    for (const e of inLevel) {
      const card = deck?.get(e.id);
      c[wordStatus(card)]++;
      if (isHard(card)) c.hard++;
    }
    return c;
  }, [inLevel, deck]);

  const list = useMemo(() => {
    return inLevel.filter((e) => {
      const card = deck?.get(e.id);
      if (status === 'hard' ? !isHard(card) : status !== 'all' && wordStatus(card) !== status) return false;
      // el filtro del idioma (der, die, das) solo cuenta donde se muestra
      if (group && lang?.wordFilter && level !== MINE && lang.wordGrammar?.(e)?.group !== group) return false;
      return wordMatches(e, q, lang);
    });
  }, [inLevel, q, status, deck, group, lang, level]);

  // con un nivel elegido y sin búsqueda, por tema
  const groups = useMemo(() => {
    if (!level || level === MINE || q) return [{ topic: '', items: list }];
    const out: { topic: string; items: Entry[] }[] = [];
    for (const e of list) {
      const topic = places.get(e.id)?.topic ?? 'Otras';
      const last = out[out.length - 1];
      if (last?.topic === topic) last.items.push(e);
      else out.push({ topic, items: [e] });
    }
    return out;
  }, [list, level, q, places]);

  // escritorio: ↑ ↓ (o ← →) recorren la lista y la ficha sigue a la palabra; R la escucha; Esc cierra la ficha
  useEffect(() => {
    if (!desk) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const el = e.target as HTMLElement | null;
      const typing = isTyping(el);
      const vertical = e.key === 'ArrowDown' || e.key === 'ArrowUp';
      const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (dir) {
        // en el buscador ← → siguen moviendo el cursor del texto; ↑ ↓ bajan a la lista
        if (typing && !(vertical && el?.getAttribute('type') === 'search')) return;
        if (!list.length) return;
        e.preventDefault();
        const i = selected ? list.findIndex((x) => x.id === selected.id) : -1;
        const next = list[i < 0 ? (dir > 0 ? 0 : list.length - 1) : Math.min(list.length - 1, Math.max(0, i + dir))];
        setSelected(next);
        requestAnimationFrame(() => {
          const row = document.querySelector<HTMLElement>(`[data-word="${CSS.escape(next.id)}"]`);
          if (!row) return;
          if (typing) row.scrollIntoView({ block: 'nearest' });
          else row.focus();
        });
        return;
      }
      if (typing || !selected) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelected(null);
      } else if (e.key.toLowerCase() === 'r') {
        const speak = document.querySelector<HTMLButtonElement>(
          'aside[aria-label="Ficha de palabra"] [data-speak]:not(:disabled)',
        );
        if (speak) {
          e.preventDefault();
          speak.click();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desk, list, selected]);

  if (!lang || !content || !deck || !profile) return <ScreenSkeleton />;

  const practice = (items: Entry[]) => {
    const ids = items.filter((e) => deck.has(e.id)).map((e) => e.id);
    if (ids.length) navigate(`/repasar/libre?palabras=${encodeURIComponent(ids.join(','))}`);
  };
  const unseen = inLevel.filter((e) => !e.custom && !deck.has(e.id));
  const levelName = levels.find((l) => l.id === level)?.name;

  return (
    <div>
      <PageHeader title={tr('Biblioteca')} right={<LanguageSwitcher lang={lang} profile={profile} />} />
      <LibraryTabs />
      {/* en escritorio: lista a la izquierda y la ficha de la palabra elegida a la derecha */}
      <div className="px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-start lg:gap-6">
        <div className="min-w-0">
          <div className="mt-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">Vocabulario</h2>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={16} weight="bold" />
              Agregar palabra
            </Button>
          </div>

          <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label="Nivel">
            {[{ id: '', name: 'Todas' }, ...levels, { id: MINE, name: 'Mías' }].map((l) => (
              <button
                key={l.id || 'todas'}
                type="button"
                role="radio"
                aria-checked={level === l.id}
                onClick={() => setLevel(l.id)}
                className={cn(
                  'pressable shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap',
                  level === l.id ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink-2',
                )}
              >
                {l.name}
              </button>
            ))}
          </div>

          {level !== MINE && (
            <section className="card mt-4 p-4" aria-label="Resumen">
              <p className="text-sm text-ink-2 tabular-nums">
                {levelName ?? 'Todo el curso'}: <strong className="text-ink">{counts.known}</strong> sabidas ·{' '}
                <strong className="text-ink">{counts.learning}</strong> aprendiendo · {counts.new} sin ver
              </p>
              <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
                <span className="bg-ok" style={{ width: `${(counts.known / Math.max(1, inLevel.length)) * 100}%` }} />
                <span className="bg-warn" style={{ width: `${(counts.learning / Math.max(1, inLevel.length)) * 100}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" disabled={counts.known + counts.learning === 0} onClick={() => practice(inLevel)}>
                  <Shuffle size={16} weight="bold" />
                  Practicar {levelName ?? 'todo'}
                </Button>
                {level && unseen.some((e) => !isCognate(e)) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const n = await addTermsToDeck(
                        lang.id,
                        unseen.filter((e) => !isCognate(e)).map((e) => e.id),
                        new Date(),
                        db,
                        content.legacy,
                      );
                      toast.success(`${n} palabras agregadas a tu mazo`, {
                        description:
                          profile.nextDayNew === false
                            ? 'Entran al repaso poco a poco, según tus palabras nuevas por día.'
                            : 'Te saldrán en el repaso desde mañana.',
                      });
                    }}
                  >
                    <Plus size={16} weight="bold" />
                    Agregar las {unseen.filter((e) => !isCognate(e)).length} sin ver
                  </Button>
                )}
              </div>
            </section>
          )}

          <label className="relative mt-4 block">
            <span className="sr-only">Buscar palabra</span>
            <MagnifyingGlass size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={lang.features.romanization === 'pinyin' ? 'Hanzi, pinyin o español' : 'Palabra o significado'}
              autoCapitalize="off"
              autoCorrect="off"
              className="h-12 w-full rounded-[var(--radius-control)] bg-surface pr-4 pl-11 text-ink outline-none hairline placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--c-accent)]"
            />
          </label>

          <div className="mt-3 flex items-center gap-2">
            <Segmented
              className="min-w-0 flex-1"
              label="Estado"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'all', label: 'Todas' },
                { value: 'new', label: `Sin ver` },
                { value: 'learning', label: `Aprendiendo` },
                { value: 'known', label: `Sabidas` },
                { value: 'hard', label: `Difíciles${counts.hard ? ` (${counts.hard})` : ''}` },
              ]}
            />
          </div>
          {lang.wordFilter && level !== MINE && (
            <Segmented
              className="mt-2"
              label={lang.wordFilter.label}
              value={group}
              onChange={setGroup}
              options={[{ value: '', label: `${lang.wordFilter.label}: todos` }, ...lang.wordFilter.options]}
            />
          )}
          <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-2">
            <input
              type="checkbox"
              checked={hide}
              onChange={(e) => setHide(e.target.checked)}
              className="size-4 accent-[var(--c-accent)]"
            />
            Ocultar significados para ponerme a prueba
          </label>

          {list.length === 0 ? (
            <EmptyState
              icon={<BookBookmark size={26} weight="fill" />}
              title={level === MINE && !q ? 'Aún no agregaste palabras' : 'Sin resultados'}
              body={
                level === MINE && !q
                  ? 'Guarda aquí palabras que encuentres en series, canciones o conversaciones.'
                  : 'Prueba con otra palabra o cambia el filtro.'
              }
              action={
                level === MINE && !q ? (
                  <Button onClick={() => setAdding(true)}>
                    <Plus size={16} weight="bold" /> Agregar palabra
                  </Button>
                ) : undefined
              }
            />
          ) : (
            groups.map((g) => (
              <section key={g.topic || 'lista'} className="mt-5 mb-2" aria-label={g.topic || 'Palabras'}>
                {g.topic && (
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h3 className="font-bold tracking-tight">
                      {g.topic} <span className="font-medium text-ink-3 tabular-nums">· {g.items.length}</span>
                    </h3>
                    {g.items.some((e) => deck.has(e.id)) && (
                      <button type="button" className="text-sm font-semibold text-accent" onClick={() => practice(g.items)}>
                        Practicar
                      </button>
                    )}
                  </div>
                )}
                <ul className="card divide-y divide-line overflow-hidden">
                  {g.items.map((e) => {
                    const card = deck.get(e.id);
                    const st = wordStatus(card);
                    const veiled = hide && !shown.has(e.id);
                    return (
                      <li key={e.id} className="flex items-center">
                        <button
                          type="button"
                          onClick={() => setSelected(e)}
                          data-word={e.id}
                          aria-current={desk && selected?.id === e.id ? 'true' : undefined}
                          className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sunken active:bg-sunken aria-[current=true]:bg-accent-soft"
                        >
                          <span className={cn('size-2.5 shrink-0 rounded-full', STATUS_DOT[st])} aria-label={STATUS_LABEL[st]} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <WordLabel lang={lang} entry={e} />
                              {e.reading && !veiled && <span className="truncate text-sm text-ink-3">{e.reading}</span>}
                            </span>
                            {!veiled && <span className="block truncate text-sm text-ink-2">{e.meaning.es}</span>}
                          </span>
                          {isHard(card) && (
                            <span className="shrink-0 rounded-full bg-bad-soft px-2 py-0.5 text-xs font-semibold text-bad">
                              difícil
                            </span>
                          )}
                        </button>
                        {veiled && (
                          <button
                            type="button"
                            className="mr-3 shrink-0 rounded-full bg-sunken px-3 py-1.5 text-sm font-semibold text-ink-2"
                            onClick={() => setShown((s) => new Set(s).add(e.id))}
                            aria-label={`Ver el significado de ${e.term}`}
                          >
                            Ver
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
          <div className="h-4" />
        </div>
        {desk && (
          <aside aria-label="Ficha de palabra" className="card sticky top-6 mt-4 max-h-[calc(100dvh-3rem)] overflow-y-auto p-3">
            {selected ? (
              <>
                <h2 className="px-3 pt-2 pb-3 text-lg font-bold tracking-tight">Ficha de palabra</h2>
                <TermDetail
                  entry={selected}
                  lang={lang}
                  card={deck.get(selected.id)}
                  place={places.get(selected.id)}
                  legacy={content.legacy}
                  onDone={() => setSelected(null)}
                  onOpen={(to) => {
                    setSelected(null);
                    navigate(to);
                  }}
                />
              </>
            ) : (
              <p className="px-3 py-10 text-center text-sm text-ink-3">
                Elige una palabra de la lista para ver su ficha, ejemplos y audio. Con las flechas ↑ ↓ recorres la lista.
              </p>
            )}
          </aside>
        )}
      </div>

      <Sheet open={!desk && Boolean(selected)} onClose={() => setSelected(null)} title={selected ? 'Ficha de palabra' : ''}>
        {selected && (
          <TermDetail
            entry={selected}
            lang={lang}
            card={deck.get(selected.id)}
            place={places.get(selected.id)}
            legacy={content.legacy}
            onDone={() => setSelected(null)}
            onOpen={(to) => {
              setSelected(null);
              navigate(to);
            }}
          />
        )}
      </Sheet>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Agregar palabra">
        <AddTermForm lang={lang} onDone={() => setAdding(false)} />
      </Sheet>
    </div>
  );
}

/** la palabra en la lista: con artículo de color y plural en gris si el idioma lo define */
function WordLabel({ lang, entry }: { lang: LanguagePack; entry: Entry }) {
  const g = lang.wordGrammar?.(entry);
  if (!g) {
    return (
      <span lang={lang.locale} className={cn('font-semibold', lang.script === 'hanzi' && 'font-han text-xl')}>
        {entry.term}
      </span>
    );
  }
  return (
    <span lang={lang.locale} className="min-w-0 truncate">
      {g.lead && <span className={cn('font-bold', g.lead.className)}>{g.lead.text} </span>}
      <span className="font-semibold">{g.base}</span>
      {g.aside && <span className="text-sm text-ink-3"> · {g.aside}</span>}
    </span>
  );
}

function TermDetail({
  entry,
  lang,
  card,
  place,
  legacy,
  onDone,
  onOpen,
}: {
  entry: Entry;
  lang: LanguagePack;
  card: CardRow | undefined;
  place: WordPlace | undefined;
  legacy?: Record<string, string>;
  onDone: () => void;
  onOpen: (to: string) => void;
}) {
  const inDeck = Boolean(card);
  const st = wordStatus(card);
  const grammar = lang.wordGrammar?.(entry);
  return (
    <div className="flex flex-col gap-5 px-2 pb-3">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-2.5 py-1 font-semibold">
          <span className={cn('size-2 rounded-full', STATUS_DOT[st])} aria-hidden />
          {STATUS_LABEL[st]}
        </span>
        {entry.level && (
          <span className="rounded-full bg-sunken px-2.5 py-1 font-semibold text-ink-2">
            {lang.levels.find((l) => l.id === entry.level)?.name ?? entry.level}
          </span>
        )}
        {grammar?.facts.map((f) => (
          <span key={f} className="rounded-full bg-sunken px-2.5 py-1 font-semibold text-ink-2">
            {f}
          </span>
        ))}
        {card && card.lapses > 0 && <span className="text-ink-3">{card.lapses} fallos</span>}
      </p>
      <div className="flex items-center gap-4">
        <SpeakButton text={entry.term} reading={entry.reading} locale={lang.locale} />
        <TermText lang={lang} term={entry} size="lg" />
      </div>
      <div>
        <p className="text-xl font-semibold">{entry.meaning.es}</p>
        {entry.pos && <p className="text-sm text-ink-3">{entry.pos}</p>}
        {entry.notes && <p className="mt-2 text-ink-2">{entry.notes}</p>}
      </div>

      {entry.examples.length > 0 && (
        <ul className="grid gap-2">
          {entry.examples.map((ex, i) => (
            <li key={i} className="flex items-start gap-3 rounded-[var(--radius-control)] bg-sunken p-3">
              <SpeakButton text={ex.text} locale={lang.locale} size="sm" />
              <div>
                <p lang={lang.locale} className="font-medium">
                  {ex.text}
                </p>
                {ex.reading && <p className="text-sm text-ink-2">{ex.reading}</p>}
                <p className="text-sm text-ink-2">{ex.translation}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {place && (
        <button
          type="button"
          onClick={() => onOpen(`/leccion/${place.lesson.id}`)}
          className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-sunken px-4 py-3 text-left"
        >
          <span>
            <span className="block text-xs font-semibold text-ink-3">Se enseña en</span>
            <span className="block font-semibold">{place.lesson.title}</span>
            <span className="block text-sm text-ink-2">{place.topic}</span>
          </span>
          <CaretRight size={18} weight="bold" className="shrink-0 text-ink-3" />
        </button>
      )}

      {lang.termDetail && (
        <Suspense fallback={<Skeleton className="h-40" />}>
          <lang.termDetail term={entry} />
        </Suspense>
      )}

      {entry.custom ? (
        <Button
          variant="danger"
          size="lg"
          onClick={async () => {
            const card = cardId(lang.id, entry.id);
            await db.transaction('rw', db.customTerms, db.cards, db.tombstones, async () => {
              await db.customTerms.delete(entry.id);
              await db.cards.delete(card);
              // avisa a la cuenta para que no reaparezca en otros dispositivos
              await db.tombstones.bulkPut([
                { key: `customTerms:${entry.id}`, tbl: 'customTerms', id: entry.id },
                { key: `cards:${card}`, tbl: 'cards', id: card },
              ]);
            });
            recordDeletion(`customTerms:${entry.id}`, `cards:${card}`);
            toast('Palabra eliminada');
            onDone();
          }}
        >
          <Trash size={18} weight="bold" /> Eliminar palabra
        </Button>
      ) : inDeck ? (
        <Button size="lg" variant="secondary" onClick={() => onOpen(`/repasar/libre?palabras=${encodeURIComponent(entry.id)}`)}>
          <Shuffle size={18} weight="bold" /> Practicar esta palabra
        </Button>
      ) : (
        <Button
          size="lg"
          onClick={async () => {
            await addTermsToDeck(lang.id, [entry.id], new Date(), db, legacy);
            toast.success('Agregada a tu mazo');
            onDone();
          }}
        >
          <Plus size={18} weight="bold" /> Agregar al mazo
        </Button>
      )}
    </div>
  );
}

function AddTermForm({ lang, onDone }: { lang: LanguagePack; onDone: () => void }) {
  const [term, setTerm] = useState('');
  const [reading, setReading] = useState('');
  const [meaning, setMeaning] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const needsReading = lang.features.romanization === 'pinyin';

  const field =
    'h-12 w-full rounded-[var(--radius-control)] bg-sunken px-4 text-ink outline-none placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--c-accent)]';

  return (
    <form
      className="flex flex-col gap-4 px-2 pb-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!term.trim() || !meaning.trim()) {
          setError('Escribe la palabra y su significado.');
          return;
        }
        const id = `custom-${Date.now().toString(36)}`;
        const finalReading =
          needsReading && reading.trim()
            ? (lang.normalizeAnswer?.(reading.trim()) ?? reading.trim())
            : reading.trim() || undefined;
        await db.customTerms.add({
          id,
          langId: lang.id,
          term: term.trim(),
          reading: finalReading,
          meaning: meaning.trim(),
          notes: notes.trim() || undefined,
          tags: ['propia'],
          createdAt: Date.now(),
        });
        await addTermsToDeck(lang.id, [id]);
        toast.success('Palabra agregada a tu mazo');
        onDone();
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-ink-2">Palabra en {lang.name.toLowerCase()}</span>
        <input lang={lang.locale} value={term} onChange={(e) => setTerm(e.target.value)} autoCapitalize="off" className={field} />
      </label>
      {needsReading && (
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink-2">Pinyin (opcional)</span>
          <input
            value={reading}
            onChange={(e) => setReading(e.target.value)}
            placeholder="ni3 hao3"
            autoCapitalize="off"
            className={field}
          />
        </label>
      )}
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-ink-2">Significado en español</span>
        <input value={meaning} onChange={(e) => setMeaning(e.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-ink-2">Nota (opcional)</span>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dónde la viste, un ejemplo..."
          className={field}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-bad">
          {error}
        </p>
      )}
      <Button type="submit" size="lg">
        Guardar
      </Button>
    </form>
  );
}
