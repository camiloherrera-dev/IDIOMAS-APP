import { levelLocked, TRIAL_CAP_NOTICE, TRIAL_LESSONS_PER_DAY } from '@/core/plan';
import { TrialLock } from '@/features/trial/TrialLock';
import { Button } from '@/components/ui/Button';
import { useTrial } from '@/hooks/useTrial';
import { useContentStore } from '@/stores/content';
import {
  Crown,
  BookOpenText,
  Check,
  Compass,
  Ear,
  Exam,
  Lightning,
  LockSimple,
  PuzzlePiece,
  Repeat,
  Star,
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { PageHeader } from '@/components/PageHeader';
import { cn } from '@/components/ui/cn';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { Segmented } from '@/components/ui/Segmented';
import { flattenLessons, isUnlocked, levelsOf, nextLesson } from '@/core/lessons';
import { placementLevels } from '@/core/exams';
import { sweepPendingLevels } from '@/core/sweep';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useStudyState } from '@/hooks/useStudyState';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { Tx, levelWord, useImmersionLang, useT } from '@/i18n/Tx';
import { ContentError } from '../ContentError';
import { useDesktop } from '@/hooks/useMediaQuery';
import type { Icon } from '@phosphor-icons/react';

/** icono y nombre de cada tipo de lección (vista de escritorio) */
const KIND_ICON: Partial<Record<string, Icon>> = { grammar: PuzzlePiece, listening: Ear, reading: BookOpenText, review: Repeat };
const KIND_LABEL: Partial<Record<string, string>> = {
  vocab: 'Vocabulario',
  grammar: 'Gramática',
  listening: 'Escucha',
  reading: 'Lectura',
  review: 'Repaso',
};

/** desplazamiento horizontal de cada nodo para que la ruta serpentee */
const OFFSETS = [0, 44, 64, 44, 0, -44, -64, -44];

export function PathPage() {
  const tr = useT();
  const immersion = useImmersionLang();
  const { lang, profile, content, error } = useActiveLanguage();
  const state = useStudyState(lang?.id, profile);
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const currentRef = useRef<HTMLDivElement & HTMLLIElement>(null);
  const desk = useDesktop();
  const trial = useTrial() ?? false;
  const reload = useContentStore((s) => s.reload);
  const ready = Boolean(content && state);
  const [picked, setPicked] = useState<string | null>(null);
  const bosses = useLiveQuery(
    async () => new Set((await db.achievements.toArray()).filter((a) => a.id.startsWith('boss:')).map((a) => a.id.slice(5))),
    [],
  );

  const sweeps = useLiveQuery(
    async (): Promise<string[]> => (lang ? sweepPendingLevels(lang.id, content) : []),
    [lang?.id, content],
  );

  useEffect(() => {
    if (ready) currentRef.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [ready, reduce, picked]);

  if (error) return <ContentError message={error} />;
  if (!lang || !profile || !content || !state) return <ScreenSkeleton />;

  const all = flattenLessons(content);
  const current = nextLesson(content, state.completed, state.lastCompletedId);
  const currentId = current?.lesson.id;
  const guideIds = new Set(content.guides.map((g) => g.id));
  // también los niveles que no están cargados: se ven con candado, o con «reintentar» si faltó bajarlos
  const loadedLevels = levelsOf(content);
  const levels = content.missing
    ? lang.levels.map((l) => l.id).filter((l) => loadedLevels.includes(l) || l in content.missing!)
    : loadedLevels;
  const level = picked ?? current?.lesson.level ?? levels[0];
  const levelName = (id: string) => levelWord(lang.levels.find((l) => l.id === id)?.name ?? id, immersion);
  const levelRefs = all.filter((r) => r.lesson.level === level);
  const levelTotal = levelRefs.length || (content.missing?.[level] ?? 0);
  const levelDone = levelRefs.filter((r) => state.completed.has(r.lesson.id)).length;
  const locked = levelLocked(lang, level, trial);
  const capLeft = trial ? Math.max(0, TRIAL_LESSONS_PER_DAY - state.lessonsToday) : undefined;

  return (
    <div>
      <PageHeader title={tr('Ruta')} right={<LanguageSwitcher lang={lang} profile={profile} />} />

      {levels.length > 1 && (
        <div className="px-5 pt-1 lg:max-w-xl">
          <Segmented
            label={tr('Nivel')}
            value={level}
            onChange={setPicked}
            options={levels.map((l) => ({
              value: l,
              label: levelLocked(lang, l, trial) ? (
                <span className="inline-flex items-center gap-1">
                  {levelName(l)}
                  <LockSimple size={13} weight="fill" aria-label="bloqueado" />
                </span>
              ) : (
                levelName(l)
              ),
            }))}
          />
          <div className="mt-3 flex items-center justify-between gap-3 px-1">
            <p className="text-sm text-ink-2 tabular-nums">
              <Tx k="{a} de {b} lecciones" vars={{ a: levelDone, b: levelTotal }} />
            </p>
            {levelDone < levelRefs.length && !locked && (
              <Link to={`/prueba/${level}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                <Exam size={16} weight="bold" />
                <Tx k="Ya lo sé: hacer la prueba" />
              </Link>
            )}
          </div>
          {sweeps?.includes(level) && !locked && (
            <Link
              to={`/barrido/${level}`}
              className="mt-1 inline-flex items-center gap-1.5 px-1 text-sm font-semibold text-accent"
            >
              <Lightning size={16} weight="bold" />
              <Tx k="Te falta el repaso rápido de {n}" vars={{ n: levelName(level) }} />
            </Link>
          )}
          {placementLevels(content).length > 0 && !trial && (
            <Link to="/ubicacion" className="mt-1 inline-flex items-center gap-1.5 px-1 text-sm font-medium text-ink-2">
              <Compass size={16} weight="bold" />
              <Tx k="¿No sabes por dónde empezar? Prueba de ubicación" />
            </Link>
          )}
          {lang?.id === 'en' && !trial && (
            <Link to="/ielts" className="mt-1 inline-flex items-center gap-1.5 px-1 text-sm font-medium text-ink-2">
              <Exam size={16} weight="bold" />
              Simulacro con el formato del IELTS Academic
            </Link>
          )}
        </div>
      )}

      {capLeft !== undefined && capLeft <= TRIAL_CAP_NOTICE && !locked && (
        <p className="mx-5 mt-3 rounded-[0.9rem] bg-sunken px-4 py-2.5 text-sm text-ink-2 lg:max-w-xl" data-testid="trial-cap">
          <span className="font-semibold text-ink">Versión de prueba.</span>{' '}
          {capLeft > 0
            ? `Hoy te ${capLeft === 1 ? 'queda 1 lección nueva' : `quedan ${capLeft} lecciones nuevas`}.`
            : 'Ya hiciste las lecciones nuevas de hoy; mañana sigues.'}
        </p>
      )}

      {lang.preparing?.note && (
        <p
          className="mx-5 mt-3 rounded-[0.9rem] bg-sunken px-4 py-2.5 text-sm text-ink-2 lg:max-w-xl"
          data-testid="path-preparing"
        >
          <span className="font-semibold text-ink">{lang.name}: en preparación.</span> {lang.preparing.note}
        </p>
      )}

      {locked && (
        <TrialLock
          title={`${levelName(level)} está en la versión completa`}
          body={`La versión de prueba incluye ${levelName(levels[0])} completo. Aquí seguirían ${levelTotal} lecciones más.`}
        />
      )}

      {!locked && content.missing?.[level] !== undefined && (
        <div className="mx-5 mt-4 rounded-[0.9rem] bg-sunken px-4 py-3.5 lg:max-w-xl" role="status">
          <p className="font-semibold">No se pudo bajar {levelName(level)}</p>
          <p className="mt-0.5 text-sm text-ink-2">Revisa tu conexión. Una vez descargado, queda en este dispositivo.</p>
          <Button className="mt-3" onClick={() => void reload()}>
            <Tx k="Reintentar" />
          </Button>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-10 px-5 pb-6">
        {content.units.map((unit, ui) => {
          if (locked) return null;
          if (levels.length > 1 && unit.level !== level) return null;
          const refs = all.filter((r) => r.unitIndex === ui);
          const doneCount = refs.filter((r) => state.completed.has(r.lesson.id)).length;
          const guide = unit.lessons.find((l) => l.intro && guideIds.has(l.intro))?.intro;
          return (
            <section
              key={unit.id}
              aria-labelledby={`unit-${unit.id}`}
              className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-6"
            >
              <div className="rounded-[var(--radius-card)] bg-accent-soft px-5 py-4 lg:sticky lg:top-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id={`unit-${unit.id}`} className="text-lg leading-snug font-bold tracking-tight">
                    {unit.title}
                  </h2>
                  <span className="shrink-0 text-sm font-semibold text-accent tabular-nums">
                    {doneCount}/{refs.length}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-2">{unit.description}</p>
                <div className="flex flex-wrap gap-x-5">
                  {guide && (
                    <Link
                      to={`/guias/${guide}`}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent"
                    >
                      <BookOpenText size={16} weight="bold" />
                      <Tx k="Leer la guía" />
                    </Link>
                  )}
                  {unit.boss && refs.length > 0 && doneCount === refs.length && (
                    <Link
                      to={`/jefe/${unit.id}`}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent"
                    >
                      <Crown size={16} weight={bosses?.has(unit.id) ? 'fill' : 'bold'} />
                      {bosses?.has(unit.id) ? tr('Medalla ganada') : <Tx k="Jefe de unidad" />}
                    </Link>
                  )}
                </div>
              </div>

              {desk ? (
                <ol className="grid grid-cols-2 gap-2 xl:grid-cols-3">
                  {refs.map((ref) => {
                    const done = state.completed.has(ref.lesson.id);
                    const unlocked = isUnlocked(ref, all, state.completed);
                    const current = ref.lesson.id === currentId;
                    const KindIcon = done ? Check : !unlocked ? LockSimple : (KIND_ICON[ref.lesson.kind] ?? Star);
                    return (
                      <li key={ref.lesson.id} ref={current ? currentRef : undefined}>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => navigate(`/leccion/${ref.lesson.id}`)}
                          aria-label={`${ref.lesson.title}${done ? ', completada' : unlocked ? '' : ', bloqueada'}`}
                          className={cn(
                            'flex h-full w-full items-center gap-3 rounded-[0.9rem] px-3 py-2.5 text-left transition-colors',
                            current ? 'bg-surface shadow-[inset_0_0_0_2px_var(--c-accent)]' : 'bg-surface hairline',
                            unlocked ? 'hover:bg-sunken' : 'cursor-not-allowed opacity-60',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-9 shrink-0 items-center justify-center rounded-full',
                              done || current
                                ? 'bg-accent text-accent-ink'
                                : unlocked
                                  ? 'bg-accent-soft text-accent'
                                  : 'bg-sunken text-ink-3',
                            )}
                          >
                            <KindIcon size={18} weight={done ? 'bold' : 'fill'} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 block text-sm leading-snug font-semibold">{ref.lesson.title}</span>
                            <span className="block text-xs text-ink-3">
                              {tr(KIND_LABEL[ref.lesson.kind] ?? 'Lección')}
                              {current && !done && ` · ${tr('siguiente')}`}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <ol className="mt-6 flex flex-col items-center gap-7">
                  {refs.map((ref) => {
                    const done = state.completed.has(ref.lesson.id);
                    const unlocked = isUnlocked(ref, all, state.completed);
                    const current = ref.lesson.id === currentId;
                    const offset = OFFSETS[ref.order % OFFSETS.length];
                    return (
                      <li
                        key={ref.lesson.id}
                        style={{ transform: `translateX(${offset}px)` }}
                        className="flex flex-col items-center"
                      >
                        <div ref={current ? currentRef : undefined} className="relative">
                          {current && !reduce && (
                            <motion.span
                              aria-hidden
                              className="absolute -inset-2 rounded-full border-2 border-accent"
                              animate={{ opacity: [0.55, 0.15, 0.55] }}
                              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                            />
                          )}
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => navigate(`/leccion/${ref.lesson.id}`)}
                            aria-label={`${ref.lesson.title}${done ? ', completada' : unlocked ? '' : ', bloqueada'}`}
                            className={cn(
                              'pressable relative flex size-[4.5rem] items-center justify-center rounded-full',
                              done && 'bg-accent text-accent-ink shadow-[0_5px_0_color-mix(in_oklab,var(--c-accent)_70%,black)]',
                              current &&
                                !done &&
                                'bg-accent text-accent-ink shadow-[0_5px_0_color-mix(in_oklab,var(--c-accent)_70%,black)]',
                              !unlocked && 'bg-sunken text-ink-3 shadow-[0_5px_0_var(--c-line)]',
                              unlocked && !done && !current && 'bg-surface text-accent shadow-[0_5px_0_var(--c-line)] hairline',
                            )}
                          >
                            {done ? (
                              <Check size={30} weight="bold" />
                            ) : unlocked ? (
                              ref.lesson.kind === 'grammar' ? (
                                <PuzzlePiece size={30} weight="fill" />
                              ) : ref.lesson.kind === 'listening' ? (
                                <Ear size={30} weight="fill" />
                              ) : ref.lesson.kind === 'reading' ? (
                                <BookOpenText size={30} weight="fill" />
                              ) : ref.lesson.kind === 'review' ? (
                                <Repeat size={30} weight="bold" />
                              ) : (
                                <Star size={30} weight="fill" />
                              )
                            ) : (
                              <LockSimple size={26} weight="fill" />
                            )}
                          </button>
                        </div>
                        <p
                          className={cn(
                            'mt-3 max-w-[11rem] text-center text-sm leading-snug font-semibold',
                            unlocked ? 'text-ink' : 'text-ink-3',
                          )}
                        >
                          {ref.lesson.title}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}

        {lang.preparing && lang.preparing.upcoming.length > 0 && !locked && level === levels[levels.length - 1] && (
          <section aria-labelledby="proximamente" className="lg:max-w-xl" data-testid="path-upcoming">
            <h2 id="proximamente" className="text-lg font-bold">
              Próximos niveles
            </h2>
            <ul className="mt-3 grid gap-2">
              {lang.preparing.upcoming.map((id) => (
                <li key={id} className="flex items-center gap-3 rounded-[var(--radius-control)] bg-sunken px-4 py-3 text-ink-2">
                  <LockSimple size={16} weight="fill" aria-hidden />
                  <span className="flex-1 font-semibold">{id}</span>
                  <span className="text-sm">Próximamente</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
