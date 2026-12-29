import { Tx, levelWord, useImmersionLang, useT } from '@/i18n/Tx';
import { ArrowCounterClockwise, Check, Lightning, X } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import {
  applyGroup,
  controlQuestion,
  finishSweep,
  getSweep,
  groupsOf,
  levelTerms,
  pickControls,
  SWEEP_FAIL_LIMIT,
  sweepPending,
  sweepWarning,
  type ControlQuestion,
  type SweepRecord,
} from '@/core/sweep';
import type { Term } from '@/core/types';
import { useActiveLanguage } from '@/hooks/useLanguage';

type Phase = 'intro' | 'mark' | 'control' | 'warn' | 'end';

const EMPTY_REC: SweepRecord = { pending: true, known: 0, unknown: 0, controls: 0, failed: 0 };

/**
 * Repaso rápido de un nivel que se saltó con una prueba (PLAN_CURSO_INGLES.md, 6.4): grupos de 20 palabras con
 * «la sé / no la sé», controles de sorpresa y aviso si se falla más del 20 % de ellos. Cada grupo se guarda al
 * terminarlo, así que se puede dejar y retomar.
 */
export function SweepPage() {
  const tr = useT();
  const immersion = useImmersionLang();
  const { level = '' } = useParams();
  const { lang, content } = useActiveLanguage();
  const navigate = useNavigate();
  const [pending, setPending] = useState<Term[] | null>(null);
  const [rec, setRec] = useState<SweepRecord>(EMPTY_REC);
  const [phase, setPhase] = useState<Phase>('intro');
  const [group, setGroup] = useState(0);
  const [item, setItem] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [controls, setControls] = useState<ControlQuestion[]>([]);
  const [ci, setCi] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [warned, setWarned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [processed, setProcessed] = useState(0);

  useEffect(() => {
    if (!lang || !content) return;
    void Promise.all([sweepPending(lang.id, content, level), getSweep(lang.id, level)]).then(([p, r]) => {
      setPending(p);
      if (r) setRec(r);
    });
  }, [lang, content, level]);

  const groups = useMemo(() => groupsOf(pending ?? []), [pending]);
  const pool = useMemo(() => (content ? levelTerms(content, level) : []), [content, level]);

  if (!lang || !content || !pending) return <ScreenSkeleton />;
  const name = levelWord(lang.levels.find((l) => l.id === level)?.name ?? level, immersion);
  const short = name.split(' · ')[0];

  if (pool.length === 0) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<Lightning size={28} weight="fill" />}
          title="Este nivel no existe"
          body="No encontramos palabras para repasar."
          action={
            <Button onClick={() => navigate('/ruta')}>
              <Tx k="Ir a la ruta" />
            </Button>
          }
        />
      </div>
    );
  }

  const shell = (children: React.ReactNode) => (
    <div className="pt-safe pb-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5">{children}</div>
  );

  const header = (
    <div className="flex items-center justify-between gap-3 py-4">
      <p className="text-sm font-semibold text-ink-2 tabular-nums">
        <Tx k="Repaso rápido" /> · {short}
        {groups.length > 0 && phase !== 'end' && (
          <>
            {' '}
            · <Tx k="grupo {a} de {b}" vars={{ a: Math.min(group + 1, groups.length), b: groups.length }} />
          </>
        )}
      </p>
      {phase !== 'end' && phase !== 'intro' && (
        <button type="button" className="pressable text-sm font-semibold text-ink-2" onClick={() => setPhase('end')}>
          <Tx k="Terminar por ahora" />
        </button>
      )}
    </div>
  );

  // ---- cierre de un grupo: se guarda y se pasa al siguiente ----
  const closeGroup = async (g: Term[], ms: boolean[], done: ControlQuestion[], bad: string[]) => {
    setSaving(true);
    const known = g.filter((_, i) => ms[i]).map((t) => t.id);
    const unknown = g.filter((_, i) => !ms[i]).map((t) => t.id);
    const next = await applyGroup(lang.id, level, { known, unknown, failed: bad, controls: done.map((c) => c.term.id) }, content);
    setRec(next);
    setProcessed((n) => n + g.length);
    setSaving(false);
    setMarks([]);
    setControls([]);
    setFailed([]);
    setCi(0);
    setItem(0);
    setPicked(null);
    if (group + 1 >= groups.length) {
      await finishSweep(lang.id, level);
      setPhase('end');
    } else {
      setGroup(group + 1);
      setPhase(sweepWarning(next) && !warned ? 'warn' : 'mark');
      if (sweepWarning(next)) setWarned(true);
    }
  };

  // quien domina el nivel no tiene que marcar cientos de palabras una por una
  const acceptAll = async () => {
    setSaving(true);
    const next = await applyGroup(
      lang.id,
      level,
      { known: pending.map((x) => x.id), unknown: [], failed: [], controls: [] },
      content,
    );
    await finishSweep(lang.id, level);
    setRec(next);
    setProcessed(pending.length);
    setSaving(false);
    setPhase('end');
  };

  // ---- portada ----
  if (phase === 'intro') {
    const total = pending.length;
    return shell(
      <div className="flex flex-1 flex-col justify-center">
        <EmptyState
          icon={<Lightning size={28} weight="fill" />}
          title={total ? tr('Repaso rápido de {n}', { n: name }) : `${name} ya está en tu mazo`}
          body={
            total
              ? `Te mostramos ${total} palabras en grupos de ${groups[0].length}. Marca «${tr('La sé')}» o «${tr('No la sé')}». De vez en cuando te preguntamos el significado de alguna que marcaste como sabida, para comprobar. Las que sabes entran al repaso como aprendidas; las que no, como nuevas, sin llenarte el día. Puedes parar cuando quieras y seguir después.`
              : 'No queda ninguna palabra de este nivel por repasar.'
          }
          action={
            <div className="grid gap-2.5">
              {total > 0 && (
                <Button size="lg" onClick={() => setPhase('mark')}>
                  <Tx k="Empezar" />
                </Button>
              )}
              {total > 0 && (
                <Button size="lg" variant="secondary" disabled={saving} onClick={() => void acceptAll()}>
                  {' '}
                  <Tx k="Darlas todas por sabidas" />{' '}
                </Button>
              )}{' '}
              <Button size="lg" variant="ghost" onClick={() => navigate('/ruta', { replace: true })}>
                {' '}
                {total ? tr('Ahora no') : tr('Ir a la ruta')}
              </Button>
            </div>
          }
        />
      </div>,
    );
  }

  // ---- aviso: fallas en los controles ----
  if (phase === 'warn') {
    return shell(
      <>
        {header}
        <div className="flex flex-1 flex-col justify-center gap-6 pb-10">
          <div>
            <h1 className="text-[2rem] leading-tight font-bold tracking-tight text-balance">
              Fallaste {rec.failed} de {rec.controls} controles
            </h1>
            <p className="mt-3 text-lg text-ink-2">
              Más del {Math.round(SWEEP_FAIL_LIMIT * 100)} % de las palabras que marcaste como sabidas no las acertaste. Puede que
              conozcas menos de este nivel de lo que crees. Las que fallaste ya pasaron al repaso como nuevas. Te recomendamos
              hacer las lecciones de {name}; también puedes seguir con el repaso.
            </p>
          </div>
          <div className="grid gap-2.5">
            <Button size="lg" onClick={() => setPhase('mark')}>
              <Tx k="Seguir con el repaso" />
            </Button>
            <Button size="lg" variant="secondary" onClick={() => setPhase('end')}>
              <Tx k="Terminar y estudiar el nivel" />
            </Button>
          </div>
        </div>
      </>,
    );
  }

  // ---- cierre ----
  if (phase === 'end') {
    const stopped = pending.length - processed > 0;
    const warn = sweepWarning(rec);
    return shell(
      <div className="flex flex-1 flex-col justify-center gap-8 py-10">
        <div>
          <h1 className="text-[2.25rem] leading-[1.05] font-bold tracking-tight text-balance">
            {warn ? tr('Conviene estudiar el nivel') : tr('Repaso guardado')}
          </h1>
          <p className="mt-3 text-lg text-ink-2">
            {rec.known} palabras entraron como aprendidas y {rec.unknown} como nuevas.
            {rec.controls > 0 && ` Acertaste ${rec.controls - rec.failed} de ${rec.controls} controles.`}
            {warn &&
              ` Fallaste más del ${Math.round(SWEEP_FAIL_LIMIT * 100)} %: las lecciones de ${name} siguen en la ruta para repasarlas.`}
            {stopped && ` Quedan palabras sin revisar: puedes seguir cuando quieras desde la ruta.`}
          </p>
        </div>
        <div className="grid gap-2.5">
          <Button size="lg" onClick={() => navigate('/ruta', { replace: true })}>
            <Tx k="Ir a la ruta" />
          </Button>
          <Button size="lg" variant="ghost" onClick={() => navigate('/', { replace: true })}>
            <Tx k="Ir a Hoy" />
          </Button>
        </div>
      </div>,
    );
  }

  const g = groups[group];
  if (!g) return <ScreenSkeleton />;

  // ---- controles de sorpresa ----
  if (phase === 'control') {
    const q = controls[ci];
    if (!q) return <ScreenSkeleton />;
    const answer = async (i: number) => {
      if (picked !== null) return;
      setPicked(i);
      const bad = i === q.answer ? failed : [...failed, q.term.id];
      setFailed(bad);
      await new Promise((r) => setTimeout(r, i === q.answer ? 450 : 1100));
      if (ci + 1 < controls.length) {
        setCi(ci + 1);
        setPicked(null);
      } else {
        await closeGroup(g, marks, controls, bad);
      }
    };
    return shell(
      <>
        {header}
        <div className="flex flex-1 flex-col justify-center gap-6 pb-10">
          <div>
            <p className="text-sm font-semibold text-accent">
              <Tx k="Control {a} de {b}" vars={{ a: ci + 1, b: controls.length }} />
            </p>
            <h1 className="mt-2 text-[2.25rem] leading-tight font-bold tracking-tight" lang={lang.locale}>
              {q.term.term}
            </h1>
            <p className="mt-2 text-ink-2">
              <Tx k="Marcaste esta palabra como sabida. ¿Qué significa?" />
            </p>
          </div>
          <div className="grid gap-2.5" role="group" aria-label="Opciones">
            {q.options.map((o, i) => (
              <button
                key={o}
                type="button"
                disabled={saving}
                onClick={() => void answer(i)}
                className={cn(
                  'pressable hairline min-h-14 rounded-[var(--radius-control)] bg-surface px-4 py-3 text-left text-base font-medium',
                  picked !== null && i === q.answer && 'bg-ok-soft text-ok',
                  picked === i && i !== q.answer && 'bg-bad-soft text-bad',
                )}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      </>,
    );
  }

  // ---- marcar palabras ----
  const t = g[item];
  const mark = async (knows: boolean) => {
    const ms = [...marks.slice(0, item), knows];
    setMarks(ms);
    if (item + 1 < g.length) {
      setItem(item + 1);
      return;
    }
    const known = g.filter((_, i) => ms[i]);
    const picks = pickControls(known).map((x) => controlQuestion(x, pool));
    if (picks.length === 0) {
      await closeGroup(g, ms, [], []);
    } else {
      setControls(picks);
      setCi(0);
      setPicked(null);
      setPhase('control');
    }
  };

  return shell(
    <>
      {header}
      <div className="flex flex-1 flex-col justify-center gap-8 pb-10">
        <div>
          <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
            <div className="h-full rounded-full bg-accent" style={{ width: `${(item / g.length) * 100}%` }} />
          </div>
          <p className="text-sm font-semibold text-ink-2 tabular-nums">{tr('{a} de {b}', { a: item + 1, b: g.length })}</p>
          <h1 className="mt-3 text-[2.75rem] leading-tight font-bold tracking-tight break-words" lang={lang.locale}>
            {t.term}
          </h1>
          <p className="mt-2 text-ink-2">
            {/* en chino, el pinyin daría la respuesta: saber el carácter es saber leerlo */}{' '}
            {[t.pos, lang.id === 'zh' ? undefined : t.reading].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="grid gap-2.5">
          <Button size="lg" disabled={saving} onClick={() => void mark(true)}>
            <Check size={20} weight="bold" /> <Tx k="La sé" />
          </Button>
          <Button size="lg" variant="secondary" disabled={saving} onClick={() => void mark(false)}>
            <X size={20} weight="bold" /> <Tx k="No la sé" />
          </Button>
          {item > 0 && (
            <Button variant="ghost" size="sm" className="justify-self-center" onClick={() => setItem(item - 1)}>
              <ArrowCounterClockwise size={16} weight="bold" /> <Tx k="Corregir la anterior" />
            </Button>
          )}
        </div>
      </div>
    </>,
  );
}
