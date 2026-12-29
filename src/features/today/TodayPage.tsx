import { sealName } from '@/core/gamification/ranks';
import { warmCards, warmLesson } from '@/core/audio/warm';
import { useTrial } from '@/hooks/useTrial';
import { TrialCard } from '@/features/trial/TrialCard';
import {
  Barbell,
  CaretRight,
  Cards,
  Flag,
  Flame,
  GraduationCap,
  Snowflake,
  Target,
  type Icon,
  Crown,
} from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { flattenLessons, levelsOf, nextLesson } from '@/core/lessons';
import { playerLevel, projectFinish, requiredUpTo, wordsUpTo } from '@/core/lessons/pace';
import { weakSkills } from '@/core/skills';
import { useCoverage } from '@/hooks/useCoverage';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useStudyState } from '@/hooks/useStudyState';
import { InstallBanner } from '@/app/InstallBanner';
import { markGoalMet, spendShield } from '@/core/gamification/actions';
import { readiness } from '@/core/gamification/missions';
import { useGame } from '@/hooks/useGame';
import { Tx, useT } from '@/i18n/Tx';
import { useEffect } from 'react';
import { ExamCard, MissionsCard } from './GameCards';
import { useRank } from '@/hooks/useRank';
import { ContentError } from '../ContentError';
import { useDesktop } from '@/hooks/useMediaQuery';
import { StudyLoadNotice } from '@/components/StudyLoadNotice';
import { useWeekPrompt } from '@/features/week/useWeekPrompt';
import { useStudyLoad } from '@/hooks/useStudyLoad';

function Greeting({ name }: { name: string }) {
  const h = new Date().getHours();
  const base = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  return (
    <>
      <Tx k={base} />
      {name ? `, ${name}` : ''}
    </>
  );
}

export function TodayPage() {
  const tr = useT();
  const { lang, profile, content, error } = useActiveLanguage();
  const state = useStudyState(lang?.id, profile);
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const weak = useLiveQuery(() => (lang ? weakSkills(lang.id) : []), [lang?.id]);
  const coverage = useCoverage(lang, content);
  const trial = useTrial() ?? false;
  const hasWeak = Boolean(weak && weak.length > 0);
  const game = useGame(lang?.id, content, profile, hasWeak);
  const rank = useRank(lang, content);
  const desk = useDesktop();
  const load = useStudyLoad(lang?.id);
  useWeekPrompt(profile);

  // mientras miras Hoy, deja descargados los audios de lo que viene: el repaso pendiente y la lección siguiente
  const upNext = content && state ? nextLesson(content, state.completed, state.lastCompletedId)?.lesson : undefined;
  const dueIds = state?.dueCards
    .slice(0, 30)
    .map((c) => c.termId)
    .join(' ');
  useEffect(() => {
    if (!lang || !content || dueIds === undefined) return;
    const id = window.setTimeout(() => {
      warmLesson(upNext, content, lang);
      if (dueIds) warmCards(dueIds.split(' '), content, lang);
    }, 1200);
    return () => window.clearTimeout(id);
  }, [lang, content, upNext, dueIds]);

  if (error) return <ContentError message={error} />;
  if (!profile || !lang || !content || !state) return <ScreenSkeleton />;

  const next = nextLesson(content, state.completed, state.lastCompletedId);
  const all = flattenLessons(content);
  const total = all.length;
  const doneCount = all.filter((r) => state.completed.has(r.lesson.id)).length;
  const weakest = weak?.find((w) => all.some((r) => r.lesson.skill === w.skill));
  const weakTitle = weakest ? (content.guides.find((g) => g.id === weakest.skill)?.title ?? weakest.skill) : undefined;

  // meta: terminar un nivel antes de una fecha → ritmo necesario; y a tu ritmo real, cuándo terminas
  const goalCfg = profile.goals?.[lang.id];
  const levels = levelsOf(content);
  const shortDate = (d: Date) =>
    d.toLocaleDateString('es', {
      day: 'numeric',
      month: 'short',
      year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  const pace = (() => {
    const level = goalCfg && levels.includes(goalCfg.level) ? goalCfg.level : next?.lesson.level;
    if (!level) return undefined;
    const left = requiredUpTo(all, levels, level).filter((r) => !state.completed.has(r.lesson.id)).length;
    const words = wordsUpTo(coverage ?? [], levels, level);
    const name = lang.levels.find((l) => l.id === level)?.name ?? level;
    const finish = projectFinish(left, state.pace);
    const deadline = goalCfg?.level === level ? goalCfg.date : undefined;
    const days = deadline ? Math.ceil((new Date(`${deadline}T23:59:59`).getTime() - Date.now()) / 86_400_000) : 0;
    const when = deadline ? shortDate(new Date(`${deadline}T12:00:00`)) : undefined;
    const late = !!(deadline && finish && finish.getTime() > new Date(`${deadline}T23:59:59`).getTime());
    return { left, days, perDay: days > 0 ? Math.ceil(left / days) : left, words, name, when, finish, late, hasGoal: !!deadline };
  })();
  // meta diaria: lecciones (elegidas o las que pide tu meta de nivel) + dejar el repaso al día
  const lessonGoal =
    profile.dailyLessons && profile.dailyLessons > 0
      ? profile.dailyLessons
      : pace?.hasGoal && pace.days > 0
        ? Math.max(1, pace.perDay)
        : 3;
  const lessonPart = Math.min(1, state.lessonsToday / lessonGoal);
  const reviewPart = state.dueCount === 0 ? 1 : state.reviewedToday / (state.reviewedToday + state.dueCount);
  const dayValue = next ? (lessonPart + reviewPart) / 2 : reviewPart;
  const goalMet = dayValue >= 1;
  const lvl = playerLevel(state.totalXp);

  // preparación para el examen de la meta: lecciones y palabras hasta ese nivel, y el mejor simulacro
  const examReady = (() => {
    if (!goalCfg || !levels.includes(goalCfg.level)) return undefined;
    const upTo = requiredUpTo(all, levels, goalCfg.level);
    return readiness(
      { done: upTo.filter((r) => state.completed.has(r.lesson.id)).length, total: upTo.length },
      wordsUpTo(coverage ?? [], levels, goalCfg.level),
      game?.sims.get(goalCfg.level),
    );
  })();
  const unit = next ? content.units[next.unitIndex] : undefined;

  const primary =
    state.dueCount > 0
      ? { label: 'Repasar {n} tarjetas', vars: { n: state.dueCount }, to: '/repasar' }
      : next
        ? {
            label: doneCount === 0 ? 'Empezar la primera lección' : 'Continuar la ruta',
            vars: undefined,
            to: `/leccion/${next.lesson.id}`,
          }
        : { label: 'Práctica libre', vars: undefined, to: '/practica' };

  const enter = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, transform: 'translateY(6px)' },
          animate: { opacity: 1, transform: 'translateY(0px)' },
          transition: { duration: 0.22, delay: i * 0.03, ease: [0.23, 1, 0.32, 1] as const },
        };

  // misiones, reto y examen: en el celular bajo la meta; en escritorio, columna derecha
  const missions = game && (
    <motion.div {...enter(2)}>
      <GameEffects langId={lang.id} goalMet={goalMet} goalToday={game.goalToday} shieldFor={game.shieldFor} />
      <MissionsCard langId={lang.id} game={game} drillTo={weakest ? `/refuerzo/${weakest.skill}` : undefined} />
      {goalCfg && pace?.hasGoal && examReady && (
        <ExamCard langId={lang.id} level={goalCfg.level} name={pace.name} date={goalCfg.date} ready={examReady} />
      )}
    </motion.div>
  );
  return (
    <div>
      {/* en escritorio idioma y racha están en el menú lateral */}
      <header className="pt-safe flex items-center justify-between gap-3 px-5 pb-1 lg:hidden">
        <LanguageSwitcher lang={lang} profile={profile} />
        <div
          className={cn(
            'flex h-11 items-center gap-1.5 rounded-full px-3.5 font-bold tabular-nums',
            state.streak.current > 0 ? 'bg-surface hairline' : 'text-ink-3',
          )}
          aria-label={`Racha de ${state.streak.current} días`}
        >
          <Flame size={20} weight="fill" className={state.streak.activeToday ? 'text-[var(--c-flame)]' : 'text-ink-3'} />
          {state.streak.current}
        </div>
      </header>

      <div className="px-5">
        <motion.h1 {...enter(0)} className="title-rule pt-5 text-[2rem] leading-[1.1] font-bold tracking-tight text-balance">
          <Greeting name={profile.name} />
        </motion.h1>
        {trial && <TrialCard firstLevel={lang.levels[0]?.name} className="card mt-4 lg:max-w-xl" />}

        <div className="lg:mt-2 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div>
            <motion.section {...enter(1)} className="card mt-6 p-5" aria-label="Meta diaria">
              <div className="flex items-center gap-5">
                <ProgressRing value={dayValue} size={84} stroke={9}>
                  <span className="text-lg font-bold tabular-nums">{Math.min(100, Math.round(dayValue * 100))}%</span>
                </ProgressRing>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-3">
                    <Tx k="Meta de hoy" />
                  </p>
                  {next ? (
                    <p className="text-2xl font-bold tracking-tight tabular-nums">
                      {state.lessonsToday}{' '}
                      <span className="text-ink-3">
                        / {lessonGoal} <Tx k={lessonGoal === 1 ? 'lección' : 'lecciones'} />
                      </span>
                    </p>
                  ) : (
                    <p className="text-2xl font-bold tracking-tight">
                      <Tx k="Repaso" />
                    </p>
                  )}
                  <p className="mt-0.5 text-sm text-ink-2">
                    {goalMet ? (
                      <Tx k="Meta cumplida. Lo que sumes ahora es extra." />
                    ) : state.dueCount > 0 ? (
                      <Tx k="Y {n} tarjetas por repasar." vars={{ n: state.dueCount }} />
                    ) : (
                      <Tx k="Repaso al día." />
                    )}
                  </p>
                  <p className="mt-1 text-xs text-ink-3 tabular-nums">
                    {rank ? (
                      <Link to="/perfil" className="font-semibold text-accent">
                        {(profile.immersion && rank.title.target) || rank.title.es}
                      </Link>
                    ) : (
                      <>
                        <Tx k="Nivel" /> {lvl.level}
                      </>
                    )}{' '}
                    · <Tx k="+{n} XP hoy" vars={{ n: state.todayXp.toLocaleString('es') }} />
                    {game && game.goalStreak.current > 0 && (
                      <>
                        {' · '}
                        <Tx k="Racha de meta" />: {game.goalStreak.current}
                      </>
                    )}
                  </p>
                </div>
              </div>
              {state.streak.frozenDays.length > 0 && (
                <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
                  <Snowflake size={16} weight="bold" className="text-accent" />
                  <Tx k="El congelador de esta semana salvó tu racha." />
                </p>
              )}
              {!state.streak.activeToday && (
                <p className="mt-4 flex items-start gap-2 text-sm text-ink-2">
                  <Flame size={16} weight="fill" className="mt-0.5 shrink-0 text-ink-3" />
                  <Tx k="Para que hoy cuente en tu racha: haz una lección nueva, cumple la meta o termina el repaso." />
                </p>
              )}
              {next?.lesson.kind === 'vocab' && <StudyLoadNotice load={load} className="mt-4" />}
              <Button size="lg" className="mt-5" onClick={() => navigate(primary.to)}>
                <Tx k={primary.label} vars={primary.vars} />
              </Button>
            </motion.section>

            {rank?.canAscend && rank.nextRank && (
              <motion.div {...enter(2)}>
                <Link to="/ascenso" className="card pressable mt-4 flex items-center gap-3.5 px-4 py-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
                    <Crown size={22} weight="fill" />
                  </span>
                  <span className="min-w-0 flex-1">
                    {rank.nextLevel ? (
                      <>
                        <span className="block font-semibold">
                          <Tx k="Prueba de ascenso disponible" />
                        </span>
                        <span className="block text-sm text-ink-3">
                          Terminaste {rank.nextLevel.name}: apruébala con 70 % y sellas tu rango en {rank.nextRank.es}.
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="block font-semibold">{sealName(rank.rank + 1, lang.id, profile.immersion)}</span>
                        <span className="block text-sm text-ink-3">Cumpliste los requisitos de maestría. Séllalo.</span>
                      </>
                    )}
                  </span>
                  <CaretRight size={18} weight="bold" className="shrink-0 text-ink-3" />
                </Link>
              </motion.div>
            )}

            {!desk && missions}

            <motion.ul {...enter(2)} className="card mt-4 divide-y divide-line overflow-hidden">
              {next && unit && (
                <Row
                  to={`/leccion/${next.lesson.id}`}
                  icon={GraduationCap}
                  title={next.lesson.title}
                  detail={
                    <>
                      <Tx k="Siguiente lección" /> · {unit.title}
                    </>
                  }
                />
              )}
              {!next && (
                <Row to="/ruta" icon={GraduationCap} title={tr('Ruta completada')} detail={`Terminaste las ${total} lecciones`} />
              )}
              {pace && (
                <Row
                  to="/ruta"
                  icon={Flag}
                  title={
                    pace.left === 0
                      ? `${pace.name} terminado`
                      : pace.finish
                        ? `A tu ritmo terminas ${pace.name} el ${shortDate(pace.finish)}`
                        : `Quedan ${pace.left} lecciones para ${pace.name}`
                  }
                  detail={[
                    pace.finish && pace.left > 0
                      ? `Haces ${state.pace.toLocaleString('es', { maximumFractionDigits: 1 })} lecciones al día y quedan ${pace.left}`
                      : undefined,
                    pace.hasGoal
                      ? pace.days > 0
                        ? pace.late
                          ? `para el ${pace.when} necesitas ${pace.perDay} al día`
                          : `llegas antes del ${pace.when}`
                        : `la fecha era el ${pace.when}`
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  extra={
                    pace.words.total > 0 && (
                      <span className="mt-2 block">
                        <span className="block text-sm leading-snug text-ink-3">
                          Sabes{' '}
                          <b className="font-semibold text-ink tabular-nums">
                            {pace.words.known.toLocaleString('es', { useGrouping: 'always' })}
                          </b>{' '}
                          de {pace.words.total.toLocaleString('es', { useGrouping: 'always' })} palabras hasta {pace.name}
                        </span>
                        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
                          <span
                            className="block h-full rounded-full bg-accent"
                            style={{ width: `${(pace.words.known / pace.words.total) * 100}%` }}
                          />
                        </span>
                      </span>
                    )
                  }
                />
              )}
              {weakest && weakTitle && (
                <Row
                  to={`/refuerzo/${weakest.skill}`}
                  icon={Target}
                  title={<Tx k="Refuerza: {n}" vars={{ n: weakTitle }} />}
                  detail={
                    weakest.total === 0
                      ? 'Lo marcaste como punto débil. 10 ejercicios para fijarlo.'
                      : `Lo fallaste ${weakest.wrong} veces. 10 ejercicios para fijarlo.`
                  }
                />
              )}
              <Row
                to="/repasar"
                icon={Cards}
                title={state.dueCount > 0 ? <Tx k="{n} por repasar" vars={{ n: state.dueCount }} /> : <Tx k="Repasos al día" />}
                detail={
                  <Tx
                    k={state.deckSize === 1 ? '1 palabra en tu mazo' : '{n} palabras en tu mazo'}
                    vars={{ n: state.deckSize }}
                  />
                }
              />
              <Row
                to="/practica"
                icon={Barbell}
                title={<Tx k="Práctica rápida" />}
                detail={
                  state.deckSize >= 4 ? <Tx k="Ejercicios con lo que ya sabes" /> : tr('Disponible cuando tengas 4 palabras')
                }
                disabled={state.deckSize < 4}
              />
            </motion.ul>

            <InstallBanner />

            <motion.p {...enter(3)} className="mt-6 px-1 text-sm text-ink-3">
              Llevas {doneCount} de {total} lecciones de {lang.name.toLowerCase()}.
            </motion.p>
          </div>
          {desk && <div className="lg:sticky lg:top-6 lg:pt-2">{missions}</div>}
        </div>
      </div>
    </div>
  );
}

function Row({
  to,
  icon: RowIcon,
  title,
  detail,
  extra,
  disabled,
}: {
  to: string;
  icon: Icon;
  title: ReactNode;
  detail: ReactNode;
  /** debajo del detalle, sin recortar */
  extra?: ReactNode;
  disabled?: boolean;
}) {
  const inner = (
    <>
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-[0.85rem]',
          disabled ? 'bg-sunken text-ink-3' : 'bg-accent-soft text-accent',
        )}
      >
        <RowIcon size={22} weight="fill" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('line-clamp-2 block leading-snug font-semibold', disabled && 'text-ink-3')}>{title}</span>
        <span className="mt-0.5 line-clamp-2 block text-sm leading-snug text-ink-3">{detail}</span>
        {extra}
      </span>
      {!disabled && <CaretRight size={18} weight="bold" className="text-ink-3" />}
    </>
  );
  return (
    <li>
      {disabled ? (
        <div className="flex items-center gap-3.5 px-4 py-3.5" aria-disabled>
          {inner}
        </div>
      ) : (
        <Link to={to} className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-sunken active:bg-sunken">
          {inner}
        </Link>
      )}
    </li>
  );
}

/** guarda la meta cumplida y gasta un escudo si ayer se rompía la racha de meta */
function GameEffects({
  langId,
  goalMet,
  goalToday,
  shieldFor,
}: {
  langId: string;
  goalMet: boolean;
  goalToday: boolean;
  shieldFor?: string;
}) {
  useEffect(() => {
    if (goalMet && !goalToday) void markGoalMet(langId);
  }, [langId, goalMet, goalToday]);
  useEffect(() => {
    if (!shieldFor) return;
    void spendShield(langId, shieldFor).then(
      (ok) => ok && toast('Un escudo salvó tu racha de meta', { description: 'Ayer no cumpliste la meta, pero la racha sigue.' }),
    );
  }, [langId, shieldFor]);
  return null;
}
