import { CalendarCheck, CheckCircle, Exam, ShieldCheck, Sparkle } from '@phosphor-icons/react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { claimMission, claimWeekly } from '@/core/gamification/actions';
import { MISSION_FULL_BONUS, MISSION_XP, WEEKLY_XP, examScale, type Readiness } from '@/core/gamification/missions';
import type { useGame } from '@/hooks/useGame';
import { Tx, useT } from '@/i18n/Tx';
import { announceAchievements } from '../session/complete';

type Game = NonNullable<ReturnType<typeof useGame>>;

function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-sunken', className)} aria-hidden>
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-300"
        style={{ width: `${Math.min(1, value) * 100}%` }}
      />
    </div>
  );
}

export function MissionsCard({ langId, game, drillTo }: { langId: string; game: Game; drillTo?: string }) {
  const total = game.missions.length;
  const claimedCount = game.missions.filter((m) => m.claimed).length;
  const claim = async (id: string) => {
    const xp = await claimMission(langId, id, total);
    if (xp > MISSION_XP)
      toast.success(`¡Las tres misiones! +${xp} XP`, { description: `Incluye ${MISSION_FULL_BONUS} XP de bono.` });
    else if (xp) toast.success(`+${xp} XP`);
    await announceAchievements();
  };
  const weekly = game.weekly;
  const weeklyReady = weekly.met >= weekly.target && !weekly.claimed;
  return (
    <section className="card mt-4 p-5" aria-labelledby="misiones-h">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="misiones-h" className="font-bold tracking-tight">
          <Tx k="Misiones de hoy" />
        </h2>
        <span className="text-sm text-ink-3 tabular-nums">
          {claimedCount}/{total}
        </span>
      </div>
      <ul className="mt-3 flex flex-col gap-3.5">
        {game.missions.map((m) => (
          <li key={m.id} className="flex min-w-0 items-center gap-3">
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full',
                m.claimed ? 'bg-ok text-white dark:text-[oklch(0.17_0.01_262)]' : 'bg-accent-soft text-accent',
              )}
            >
              {m.claimed ? <CheckCircle size={20} weight="fill" /> : <Sparkle size={18} weight="fill" />}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                to={m.id === 'drill1' && drillTo ? drillTo : m.to}
                className={cn(
                  'block text-[0.95rem] leading-snug font-semibold text-pretty',
                  m.claimed && 'text-ink-3 line-through',
                )}
              >
                <Tx k={m.title} />
              </Link>
              <div className="mt-1.5 flex items-center gap-2">
                <Bar value={m.value / m.target} className="min-w-0 flex-1" />
                <span className="shrink-0 text-xs text-ink-3 tabular-nums">
                  {m.value}/{m.target}
                </span>
              </div>
            </div>
            {m.done && !m.claimed && (
              <Button size="sm" className="shrink-0 px-3" onClick={() => void claim(m.id)}>
                +{MISSION_XP} XP
              </Button>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
        <CalendarCheck size={22} weight="fill" className="shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem] font-semibold">
            <Tx k="Reto semanal" />
          </p>
          <p className="text-sm text-ink-3">
            {weekly.claimed ? (
              'Cumplido esta semana. Ganaste un escudo.'
            ) : (
              <>
                <Tx k="Meta cumplida {a} de {b} días" vars={{ a: weekly.met, b: weekly.target }} /> ·{' '}
                {weekly.daysLeft === 0 ? 'último día' : <Tx k="quedan {n} días" vars={{ n: weekly.daysLeft }} />}
              </>
            )}
          </p>
        </div>
        {weeklyReady && (
          <Button
            size="sm"
            className="shrink-0 px-3"
            onClick={() =>
              void claimWeekly(langId).then(async (ok) => {
                if (ok)
                  toast.success(`Reto semanal cumplido: +${WEEKLY_XP} XP`, { description: 'Y un escudo para tu racha de meta.' });
                await announceAchievements();
              })
            }
          >
            +{WEEKLY_XP} XP
          </Button>
        )}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-3">
        <ShieldCheck size={14} weight="fill" />
        {game.shields === 0
          ? 'Sin escudos. Si un día no cumples la meta, el escudo salva tu racha de meta.'
          : `${game.shields} ${game.shields === 1 ? 'escudo' : 'escudos'}: se gastan solos si un día no cumples la meta.`}
      </p>
    </section>
  );
}

const DAY = 86_400_000;

export function ExamCard({
  langId,
  level,
  name,
  date,
  ready,
}: {
  langId: string;
  level: string;
  name: string;
  date: string;
  ready: Readiness;
}) {
  const tr = useT();
  const days = Math.ceil((new Date(`${date}T23:59:59`).getTime() - Date.now()) / DAY);
  const when = new Date(`${date}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  const scale = examScale(langId, level);
  const sim = ready.sim;
  const simOld = !sim || Date.now() - sim.at > 30 * DAY;
  const pct = Math.round(ready.value * 100);
  const navigate = useNavigate();
  return (
    <section className="card mt-4 p-5" aria-labelledby="examen-h">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink-3">
            <Tx k="Examen" /> {name} · {when}
          </p>
          <h2 id="examen-h" className="text-2xl font-bold tracking-tight tabular-nums">
            {days > 0
              ? tr(days === 1 ? 'Falta 1 día' : 'Faltan {n} días', { n: days })
              : days === 0
                ? tr('Es hoy')
                : 'Ya pasó la fecha'}
          </h2>
        </div>
        <Exam size={28} weight="fill" className="text-accent" />
      </div>
      <div className="mt-4 flex items-baseline justify-between text-sm">
        <span className="font-semibold">
          <Tx k="Preparación" />
        </span>
        <span className="font-bold tabular-nums">{pct} %</span>
      </div>
      <Bar value={ready.value} className="mt-1.5 h-2.5" />
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-[0.8rem] bg-sunken px-2 py-2">
          <dt className="text-xs text-ink-3">
            <Tx k="Lecciones" />
          </dt>
          <dd className="text-sm font-bold tabular-nums">
            {ready.lessons.done}/{ready.lessons.total}
          </dd>
        </div>
        <div className="rounded-[0.8rem] bg-sunken px-2 py-2">
          <dt className="text-xs text-ink-3">
            <Tx k="Palabras sabidas" />
          </dt>
          <dd className="text-sm font-bold tabular-nums">
            {ready.words.known}/{ready.words.total}
          </dd>
        </div>
        <div className="rounded-[0.8rem] bg-sunken px-2 py-2">
          <dt className="text-xs text-ink-3">
            <Tx k="Simulacro" />
          </dt>
          <dd className="text-sm font-bold tabular-nums">
            {sim ? (scale ? `${Math.round(sim.best * scale.max)}/${scale.max}` : `${Math.round(sim.best * 100)} %`) : '—'}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-ink-2">
        {!sim
          ? `Haz un simulacro de ${name} para saber dónde estás. No cambia tu ruta ni tu mazo.`
          : simOld
            ? `Tu último simulacro fue hace más de un mes: toca otro.`
            : `Último simulacro: ${scale ? `${Math.round(sim.score * scale.max)} de ${scale.max} (se aprueba con ${scale.pass})` : `${Math.round(sim.score * 100)} %`}.`}
      </p>
      <Button
        size="md"
        variant={simOld ? 'primary' : 'secondary'}
        className="mt-3 w-full"
        onClick={() => navigate(`/prueba/${level}?simulacro=1`)}
      >
        <Tx k={sim ? 'Hacer otro simulacro' : 'Hacer un simulacro'} />
      </Button>
    </section>
  );
}
