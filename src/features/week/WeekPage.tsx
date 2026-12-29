import { ArrowUp, CalendarCheck, Star, X } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { LangBadge } from '@/components/LangBadge';
import { mascotHappy } from '@/components/hanko/Mascot';
import { hankoAsset } from '@/components/hanko/SealStamp';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Segmented } from '@/components/ui/Segmented';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { addDays, dayKey } from '@/core/gamification';
import { firstSealImage } from '@/core/gamification/firstSeal';
import { mondayOf } from '@/core/gamification/missions';
import { materialTarget, RANKS, title } from '@/core/gamification/ranks';
import { atNoon, loadWeek, markWeekSeen, shiftWeek, type WeekPrize, type WeekSummary } from '@/core/gamification/week';
import { weekRange, type WeekCard } from '@/features/share/card';
import { ShareButton } from '@/features/share/ShareButton';
import { Tx, useImmersionLang, useT } from '@/i18n/Tx';
import { getLanguage } from '@/languages';

const LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const LOCALE: Record<string, string> = { zh: 'zh-CN', de: 'de', pt: 'pt-BR', en: 'en-US', fr: 'fr-FR' };
const TILT = [-6, 4, -3, 7, -5, 3, -8];
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** la frase según los días: siempre desde lo que sí pasó, nunca un regaño */
function phrase(n: number, running: boolean): string {
  if (n === 0)
    return running ? 'Tu semana está por empezar. ¿Hacemos 5 minutos?' : 'Esta semana descansaste. ¿Empezamos con 5 minutos?';
  if (n === 1) return 'Un día también cuenta. Ya diste el primer paso.';
  if (n <= 3) return 'Vas tomando ritmo.';
  if (n <= 6) return 'Buena semana. Se nota la constancia.';
  return 'Los siete días. Semana completa.';
}

/**
 * «Tu semana»: el resumen de lunes a domingo. Se abre sola los domingos (ver `useWeekPrompt`, con `?de=<lunes>`)
 * y desde el perfil, donde se puede cambiar entre esta semana y la pasada.
 */
export function WeekPage() {
  const navigate = useNavigate();
  const t = useT();
  const immersion = useImmersionLang();
  const [params] = useSearchParams();
  const asked = params.get('de');
  const auto =
    asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(atNoon(asked).getTime()) ? mondayOf(atNoon(asked)) : null;
  const [thisMonday] = useState(() => mondayOf(new Date()));
  const [which, setWhich] = useState<'this' | 'last'>('this');
  const monday = auto ?? (which === 'this' ? thisMonday : shiftWeek(thisMonday, -1));
  const week = useLiveQuery(() => loadWeek(monday), [monday]);

  // queda vista al abrirse sola; mirarla desde el perfil no la gasta
  useEffect(() => {
    if (auto) void markWeekSeen(auto);
  }, [auto]);

  const range = immersion
    ? new Intl.DateTimeFormat(LOCALE[immersion], { day: 'numeric', month: 'long' }).formatRange(
        atNoon(monday),
        addDays(atNoon(monday), 6),
      )
    : weekRange(atNoon(monday));
  const close = () => (auto ? navigate('/', { replace: true }) : navigate(-1));
  if (!week) return <ScreenSkeleton />;
  // de lunes a sábado la semana actual sigue abierta: todavía no se propone meta para la próxima
  const running = monday === thisMonday && dayKey(new Date()) < dayKey(addDays(atNoon(monday), 6));

  return (
    <main
      className={cn(
        'pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5 pb-safe',
        (week.prizes.length > 0 || week.byLang.length > 1) && 'lg:max-w-4xl',
      )}
    >
      <header className="flex items-start justify-between gap-3 pt-3">
        <div>
          <h1 className="font-hk-serif text-[2rem] leading-tight font-bold tracking-tight">
            <Tx k="Tu semana" />
          </h1>
          <p className="text-ink-3">{range}</p>
        </div>
        <IconButton label={t('Cerrar')} onClick={close}>
          <X size={22} weight="bold" />
        </IconButton>
      </header>
      {!auto && (
        <Segmented
          className="mt-4 lg:max-w-md"
          label={t('Tu semana')}
          value={which}
          onChange={setWhich}
          options={[
            { value: 'this', label: <Tx k="Esta semana" /> },
            { value: 'last', label: <Tx k="Semana pasada" /> },
          ]}
        />
      )}
      <WeekBody key={monday} week={week} running={running} onContinue={() => navigate('/', { replace: Boolean(auto) })} />
    </main>
  );
}

function WeekBody({ week, running, onContinue }: { week: WeekSummary; running: boolean; onContinue: () => void }) {
  const reduce = useReducedMotion();
  const immersion = useImmersionLang();
  const n = week.days.filter(Boolean).length;
  const dayName = (i: number, form: 'long' | 'narrow') => {
    if (form === 'narrow' && !immersion) return LETTERS[i];
    return addDays(atNoon(week.monday), i).toLocaleDateString(immersion ? LOCALE[immersion] : 'es', { weekday: form });
  };
  const show = (i: number) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(10px)' },
    animate: reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateY(0px)' },
    transition: { duration: 0.35, delay: 0.1 + i * 0.07, ease: EASE_OUT },
  });

  const stats = [
    { n: week.total.minutes, k: week.total.minutes === 1 ? 'minuto' : 'minutos' },
    { n: week.total.lessons, k: week.total.lessons === 1 ? 'lección' : 'lecciones' },
    { n: week.total.words, k: week.total.words === 1 ? 'palabra nueva' : 'palabras nuevas' },
    { n: week.total.reviews, k: week.total.reviews === 1 ? 'repaso' : 'repasos' },
  ].filter((s) => s.n > 0);

  const wide = week.prizes.length > 0 || week.byLang.length > 1;
  const card: WeekCard = {
    kind: 'week',
    from: atNoon(week.monday),
    date: addDays(atNoon(week.monday), 6),
    days: week.days,
    ...week.total,
    langs: week.byLang.map((l) => getLanguage(l.langId)?.name ?? l.langId),
    rank: week.rank,
  };

  return (
    <>
      {/* en pantallas anchas, lo ganado y los idiomas van al lado: así «Seguir» se ve sin bajar */}
      <div
        className={cn(
          'flex flex-1 flex-col gap-5 py-6',
          n === 0 && 'justify-center',
          wide && 'lg:grid lg:flex-none lg:grid-cols-2 lg:items-start lg:gap-10',
        )}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <img
              src={mascotHappy(week.rank)}
              alt=""
              width={104}
              height={106}
              className="h-[6.6rem] w-[6.5rem] shrink-0 object-contain"
            />
            <div className="min-w-0">
              {n > 0 && (
                <p className="font-hk-serif text-[1.75rem] leading-tight font-bold">
                  <Tx k="{n} de 7 días" vars={{ n }} />
                </p>
              )}
              <p className={cn('text-balance', n > 0 ? 'mt-1 text-ink-2' : 'text-lg leading-snug font-semibold')}>
                <Tx k={phrase(n, running)} />
              </p>
            </div>
          </div>

          <ol className="grid grid-cols-7 gap-1.5 rounded-[var(--radius-card)] bg-[#fbf7ee] p-3 hairline">
            {week.days.map((on, i) => (
              <li key={i} className="text-center">
                <span className="sr-only">
                  {dayName(i, 'long')}: <Tx k={on ? 'con estudio' : 'libre'} />
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'flex aspect-square items-center justify-center rounded-[0.7rem]',
                    !on && 'border-2 border-dashed border-[#cfc4ae]',
                  )}
                >
                  {on && (
                    <motion.img
                      src={hankoAsset('imprint.webp')}
                      alt=""
                      className="size-full"
                      style={{ rotate: TILT[i] }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.6 }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                      transition={{ duration: 0.22, delay: 0.25 + i * 0.09, ease: 'easeOut' }}
                    />
                  )}
                </span>
                <span aria-hidden className="mt-1 block text-xs font-semibold text-[#6b6252]">
                  {dayName(i, 'narrow')}
                </span>
              </li>
            ))}
          </ol>

          {stats.length > 0 && (
            <motion.dl {...show(0)} className="grid grid-cols-2 gap-2.5">
              {stats.map((s, i) => (
                <div
                  key={s.k}
                  className={cn(
                    'card flex flex-col-reverse px-4 py-3',
                    stats.length % 2 === 1 && i === stats.length - 1 && 'col-span-2',
                  )}
                >
                  <dt className="text-sm text-ink-3">
                    <Tx k={s.k} />
                  </dt>
                  <dd className="text-[1.75rem] leading-tight font-bold tracking-tight tabular-nums">
                    {s.n.toLocaleString('es-CO')}
                  </dd>
                </div>
              ))}
            </motion.dl>
          )}

          {(week.best || week.more || (!running && n > 0)) && (
            <motion.ul {...show(1)} className="grid gap-2.5">
              {week.best && (
                <Line icon={<Star size={20} weight="fill" />}>
                  <Tx k="Tu mejor día: {dia}, {n} min" vars={{ dia: dayName(week.best.day, 'long'), n: week.best.minutes }} />
                </Line>
              )}
              {week.more?.minutes !== undefined && (
                <Line icon={<ArrowUp size={20} weight="bold" />}>
                  <Tx k="{n} minutos más que la semana anterior" vars={{ n: week.more.minutes }} />
                </Line>
              )}
              {week.more?.days !== undefined && (
                <Line icon={<ArrowUp size={20} weight="bold" />}>
                  <Tx
                    k={week.more.days === 1 ? 'Un día más que la semana anterior' : '{n} días más que la semana anterior'}
                    vars={{ n: week.more.days }}
                  />
                </Line>
              )}
              {!running && n > 0 && (
                <Line icon={<CalendarCheck size={20} weight="fill" />}>
                  <Tx k="Meta para la próxima semana: {n} días" vars={{ n: week.nextGoal }} />
                </Line>
              )}
            </motion.ul>
          )}
        </div>
        {wide && (
          <div className="flex flex-col gap-5">
            {week.prizes.length > 0 && (
              <motion.section {...show(2)} aria-labelledby="semana-ganado">
                <h2 id="semana-ganado" className="mb-2 font-bold">
                  <Tx k="Lo que ganaste" />
                </h2>
                <ul className="grid gap-2">
                  {week.prizes.map((p) => (
                    <Prize key={`${p.kind}:${p.langId}:${p.rank}`} prize={p} />
                  ))}
                </ul>
              </motion.section>
            )}

            {week.byLang.length > 1 && (
              <motion.section {...show(3)} aria-labelledby="semana-idiomas">
                <h2 id="semana-idiomas" className="mb-2 font-bold">
                  <Tx k="Por idioma" />
                </h2>
                <ul className="card divide-y divide-line">
                  {week.byLang.map((l) => {
                    const lang = getLanguage(l.langId);
                    if (!lang) return null;
                    return (
                      <li key={l.langId} className="flex items-center gap-3 px-4 py-3">
                        <LangBadge lang={lang} />
                        <span className="min-w-0 flex-1 font-semibold">{immersion ? lang.nativeName : lang.name}</span>
                        <span className="text-right text-sm text-ink-2 tabular-nums">
                          <Tx k={l.days === 1 ? '1 día' : '{n} días'} vars={{ n: l.days }} />
                          {l.minutes > 0 && ` · ${l.minutes} min`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </motion.section>
            )}
          </div>
        )}
      </div>

      <div className={cn('grid gap-2 pb-2', wide && 'lg:mx-auto lg:w-full lg:max-w-md')}>
        <Button size="lg" onClick={onContinue}>
          <Tx k={n === 0 ? 'Empezar con 5 minutos' : 'Seguir'} />
        </Button>
        {n > 0 && <ShareButton card={card} eager />}
      </div>
    </>
  );
}

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className="text-accent" aria-hidden>
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Prize({ prize: p }: { prize: WeekPrize }) {
  const immersion = useImmersionLang();
  const t = useT();
  const lang = getLanguage(p.langId);
  if (!lang) return null;
  const rank = Math.min(p.rank, RANKS.length - 1);
  const name =
    p.kind === 'first'
      ? t('Tu primer sello')
      : p.kind === 'rank'
        ? (immersion && materialTarget(rank, immersion)) || `Sello de ${RANKS[rank].es}`
        : immersion
          ? (title(rank, p.cls, immersion).target ?? title(rank, p.cls, p.langId).es)
          : title(rank, p.cls, p.langId).es;
  return (
    <li className="card flex items-center gap-3 px-3 py-2.5">
      <span className="rounded-[0.8rem] bg-[#fbf7ee] p-1">
        <img
          src={hankoAsset(p.kind === 'first' ? firstSealImage(p.langId) : `imprint-rank-${rank}.webp`)}
          alt=""
          width={44}
          height={44}
          className="size-11 -rotate-6"
        />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold">{name}</span>
        <span className="block text-sm text-ink-3">{immersion ? lang.nativeName : lang.name}</span>
      </span>
    </li>
  );
}
