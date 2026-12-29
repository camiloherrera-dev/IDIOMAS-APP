import { Tx, useT } from '@/i18n/Tx';
import { BookBookmark, BookOpenText, CaretRight, Cards, CheckCircle, Shuffle, Target } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { CoverageCard } from '@/components/CoverageCard';
import { TermText } from '@/components/TermText';
import { termMap } from '@/core/lessons';
import { useCoverage } from '@/hooks/useCoverage';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/components/ui/cn';
import {
  estimateMs,
  formatDuration,
  formatNextAt,
  nextAvailable,
  reviewPace,
  setSuspended,
  State,
  DEFAULT_EXTRA_PER_DAY,
} from '@/core/srs';
import { mostFailed } from '@/core/srs/failed';
import { db } from '@/db';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { HandwritingCard } from '@/features/handwriting/HandwritingCard';
import { useStudyState } from '@/hooks/useStudyState';

export function ReviewHome() {
  const tr = useT();
  const { lang, profile, content } = useActiveLanguage();
  const coverage = useCoverage(lang, content);
  const state = useStudyState(lang?.id, profile);
  const navigate = useNavigate();

  const stats = useLiveQuery(async () => {
    if (!lang) return undefined;
    const everything = (await db.cards.where('langId').equals(lang.id).toArray()).filter((c) => c.kind !== 'hand');
    const cards = everything.filter((c) => !c.suspended);
    const now = Date.now();
    const next = nextAvailable(cards, new Date(now), profile?.nextDayNew ?? true);
    return {
      deck: cards.map((c) => ({ termId: c.termId, kind: c.kind })),
      newCount: cards.filter((c) => c.state === State.New).length,
      // tarjetas de escucha y escritura que esperan su cupo diario
      waitingExtra: cards.filter((c) => c.state === State.New && (c.kind === 'listen' || c.kind === 'produce')).length,
      learning: cards.filter((c) => c.state === State.Learning || c.state === State.Relearning).length,
      mature: cards.filter((c) => c.state === State.Review && c.scheduled_days >= 21).length,
      young: cards.filter((c) => c.state === State.Review && c.scheduled_days < 21).length,
      nextIn: next ? formatNextAt(next, new Date(now)) : null,
      apart: everything.filter((c) => c.suspended && !c.retired).sort((a, b) => b.lapses - a.lapses),
    };
  }, [lang?.id, profile?.nextDayNew]);

  const failed = useLiveQuery(() => (lang ? mostFailed(lang.id) : undefined), [lang?.id]);

  // tu ritmo real: mediana de lo que tardas por tarjeta en los últimos repasos
  const pace = useLiveQuery(() => (lang ? reviewPace(lang.id) : undefined), [lang?.id, state?.dueCount]);

  // repaso libre: tarjetas del mazo por nivel
  const byLevel = useMemo(() => {
    if (!stats || !content || !lang) return [];
    const terms = termMap(content);
    const byId = new Map<string, { kind?: (typeof stats.deck)[number]['kind'] }[]>();
    for (const c of stats.deck) {
      const level = terms.get(c.termId)?.level;
      if (level) byId.set(level, [...(byId.get(level) ?? []), c]);
    }
    return lang.levels.filter((l) => byId.has(l.id)).map((l) => ({ ...l, deck: byId.get(l.id)!, cards: byId.get(l.id)!.length }));
  }, [stats, content, lang]);
  const [picked, setPicked] = useState<string[] | null>(null);
  const chosen = picked ?? byLevel.map((l) => l.id);
  const freeDeck = byLevel.filter((l) => chosen.includes(l.id)).flatMap((l) => l.deck);
  const freeCount = freeDeck.length;
  const own = (pace?.samples ?? 0) > 0;

  if (!lang || !profile || !state || !stats) return <ScreenSkeleton />;

  const empty = state.deckSize === 0;

  return (
    <div>
      <PageHeader title={tr('Repasar')} right={<LanguageSwitcher lang={lang} profile={profile} />} />

      <div className="px-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-5">
        <div>
          <section className="card mt-4 flex flex-col items-start p-6">
            <span className="flex size-12 items-center justify-center rounded-[0.9rem] bg-accent-soft text-accent">
              {state.dueCount > 0 ? <Cards size={26} weight="fill" /> : <CheckCircle size={26} weight="fill" />}
            </span>
            {empty ? (
              <>
                <h2 className="mt-4 text-2xl font-bold tracking-tight">
                  <Tx k="Tu mazo está vacío" />
                </h2>
                <p className="mt-1 text-ink-2">
                  <Tx k="Las palabras de cada lección que completes entran aquí para repasarlas en el momento justo." />
                </p>
                <Button size="lg" className="mt-6" onClick={() => navigate('/ruta')}>
                  <Tx k="Ir a la ruta" />
                </Button>
              </>
            ) : state.dueCount > 0 ? (
              <>
                <h2 className="mt-4 text-2xl font-bold tracking-tight tabular-nums">
                  <Tx k={state.dueCount === 1 ? '1 tarjeta para hoy' : '{n} tarjetas para hoy'} vars={{ n: state.dueCount }} />
                </h2>
                <p className="mt-1 text-ink-2">
                  Unos {formatDuration(estimateMs(state.dueCards, pace))}
                  {own ? ' a tu ritmo' : ''}. Repasar justo antes de olvidar es lo que fija la memoria.
                </p>
                <Button size="lg" className="mt-6" onClick={() => navigate('/repasar/sesion')}>
                  <Tx k="Empezar repaso" />
                </Button>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-2xl font-bold tracking-tight">
                  <Tx k="Todo al día" />
                </h2>
                <p className="mt-1 text-ink-2">
                  {stats.nextIn ? `El próximo repaso llega ${stats.nextIn}.` : 'No hay repasos programados.'}{' '}
                  <Tx k="Mientras tanto puedes practicar." />
                </p>
                <Button
                  size="lg"
                  variant="secondary"
                  className="mt-6"
                  onClick={() => navigate('/practica')}
                  disabled={state.deckSize < 4}
                >
                  <Tx k="Práctica rápida" />
                </Button>
              </>
            )}
          </section>

          {!empty && (
            <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
              {[
                [tr('Nuevas'), stats.newCount],
                [tr('Aprendiendo'), stats.learning],
                [tr('Jóvenes'), stats.young],
                [tr('Maduras'), stats.mature],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[var(--radius-control)] bg-surface px-1 py-3 hairline">
                  <dd className="text-xl font-bold tabular-nums">{v}</dd>
                  <dt className="text-[0.72rem] font-medium text-ink-3">{k}</dt>
                </div>
              ))}
            </dl>
          )}
          {!empty && stats.waitingExtra > 0 && (
            <p className="mt-2 px-1 text-xs text-ink-3">
              De las nuevas, {stats.waitingExtra} son de escucha y escritura: entran{' '}
              {profile.extraPerDay ?? DEFAULT_EXTRA_PER_DAY} al día (se cambia en Ajustes).
            </p>
          )}

          {lang.id === 'zh' && content && <HandwritingCard langId={lang.id} content={content} profile={profile} />}
        </div>
        <div>
          {content && failed && failed.length > 0 && (
            <section className="card mt-4 p-5" aria-labelledby="failed-h">
              <h2 id="failed-h" className="font-bold tracking-tight">
                <Tx k="Las que más fallas" />
              </h2>
              <p className="text-sm text-ink-3">
                Salen de tus propios repasos. Una tarjeta deja esta lista cuando la aciertas varias veces seguidas.
              </p>
              <ul className="mt-3 divide-y divide-line">
                {failed.slice(0, 4).map(({ card, fails }) => {
                  const term = termMap(content).get(card.termId);
                  if (!term) return null;
                  return (
                    <li key={card.id} className="flex items-center gap-3 py-2.5">
                      <span className="min-w-0 flex-1">
                        <TermText lang={lang} term={term} size="sm" />
                        <span className="block truncate text-sm text-ink-2">{term.meaning.es}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-bad-soft px-2.5 py-1 text-xs font-semibold text-bad tabular-nums">
                        {tr('{n} fallos', { n: fails })}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <Button className="mt-3" variant="secondary" onClick={() => navigate('/repasar/fallos')}>
                <Target size={18} weight="bold" />
                <Tx k={failed.length === 1 ? 'Repasar 1 tarjeta' : 'Repasar {n} tarjetas'} vars={{ n: failed.length }} />
              </Button>
            </section>
          )}

          {byLevel.length > 0 && (
            <section className="card mt-4 p-5" aria-labelledby="free-h">
              <h2 id="free-h" className="font-bold tracking-tight">
                <Tx k="Repaso libre" />
              </h2>
              <p className="text-sm text-ink-3">
                Todas las tarjetas de los niveles que elijas, mezcladas, cuando quieras. Una palabra puede tener hasta tres
                tarjetas (reconocer, escuchar y escribir), que aparecen cuando ya la reconoces bien. Las que no tocaban hoy no
                cambian su programación; si fallas una, vuelve mañana.
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Niveles para el repaso libre">
                {byLevel.map((l) => {
                  const on = chosen.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPicked(on ? chosen.filter((x) => x !== l.id) : [...chosen, l.id])}
                      className={cn(
                        'pressable rounded-full px-3.5 py-1.5 text-sm font-semibold tabular-nums',
                        on ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink-2',
                      )}
                    >
                      {l.name} · {new Set(l.deck.map((c) => (c as { termId: string }).termId)).size} {tr('palabras')}
                    </button>
                  );
                })}
              </div>
              <Button
                className="mt-4"
                variant="secondary"
                disabled={freeCount === 0}
                onClick={() => navigate(`/repasar/libre?niveles=${encodeURIComponent(chosen.join(','))}`)}
              >
                <Shuffle size={18} weight="bold" />
                <Tx k={freeCount === 1 ? 'Repasar 1 tarjeta' : 'Repasar {n} tarjetas'} vars={{ n: freeCount }} />
              </Button>
              {freeCount > 0 && (
                <p className="mt-2 text-sm text-ink-3 tabular-nums" data-testid="estimado-libre">
                  Unos {formatDuration(estimateMs(freeDeck, pace))}
                  {own ? `, según tus últimos ${pace!.samples} repasos.` : '. Se ajustará a tu ritmo cuando lleves 30 repasos.'}
                </p>
              )}
            </section>
          )}

          {coverage && coverage.length > 0 && !empty && (
            <div className="mt-4">
              <CoverageCard rows={coverage} />
            </div>
          )}

          {stats.apart.length > 0 && (
            <section className="card mt-4 p-5" aria-labelledby="apart-h">
              <h2 id="apart-h" className="font-bold tracking-tight">
                Palabras difíciles ({stats.apart.length})
              </h2>
              <p className="text-sm text-ink-3">
                Están apartadas del repaso. Ponles un truco para recordarlas y reactívalas cuando quieras.
              </p>
              <ul className="mt-3 divide-y divide-line">
                {stats.apart.slice(0, 40).map((c) => {
                  const term = content ? termMap(content).get(c.termId) : undefined;
                  return (
                    <li key={c.id} className="flex flex-col gap-2 py-3">
                      <div className="flex items-center gap-3">
                        <span className="min-w-0 flex-1">
                          {term ? <TermText lang={lang} term={term} size="sm" /> : <span className="text-ink-3">{c.termId}</span>}
                          <span className="block text-sm text-ink-2">
                            {term?.meaning.es}
                            {c.lapses > 0 && ` · ${c.lapses} fallos`}
                          </span>
                        </span>
                        <Button size="sm" variant="secondary" onClick={() => void setSuspended(c.id, false)}>
                          <Tx k="Reactivar" />
                        </Button>
                      </div>
                      <input
                        defaultValue={c.note ?? ''}
                        placeholder="Tu truco para recordarla"
                        aria-label={`Truco para ${term?.term ?? c.termId}`}
                        onBlur={(e) => {
                          const note = e.target.value.trim();
                          if (note !== (c.note ?? '')) void db.cards.update(c.id, { note: note || undefined });
                        }}
                        className="w-full rounded-[0.7rem] bg-sunken px-3 py-2 text-sm text-ink outline-none placeholder:text-ink-3"
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <Link to="/lecturas" className="card pressable mt-4 flex items-center gap-3.5 px-4 py-4">
            <span className="flex size-11 items-center justify-center rounded-[0.85rem] bg-accent-soft text-accent">
              <BookOpenText size={22} weight="fill" />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">
                <Tx k="Lecturas" />
              </span>
              <span className="block text-sm text-ink-3">
                <Tx k="Textos con preguntas y escritura, cuando quieras" />
              </span>
            </span>
            <CaretRight size={18} weight="bold" className="text-ink-3" />
          </Link>

          <Link to="/palabras" className="card pressable mt-4 flex items-center gap-3.5 px-4 py-4">
            <span className="flex size-11 items-center justify-center rounded-[0.85rem] bg-accent-soft text-accent">
              <BookBookmark size={22} weight="fill" />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">
                <Tx k="Vocabulario" />
              </span>
              <span className="block text-sm text-ink-3">
                <Tx k="Palabras por nivel y tema, con su estado, y palabras propias" />
              </span>
            </span>
            <CaretRight size={18} weight="bold" className="text-ink-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
