import { Tx, useT } from '@/i18n/Tx';
import { Exam, HourglassMedium } from '@phosphor-icons/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import {
  buildExam,
  examTiming,
  PASS_PART,
  PASS_TOTAL,
  RETRY_HOURS,
  scoreExam,
  SIM_REFERENCE,
  type ExamPlan,
  type ExamScore,
} from '@/core/exams';
import { finishAttempt, getAttempts, retryWait, startAttempt, type ExamAttempts } from '@/core/exams/attempts';
import type { LanguageContent, LanguagePack } from '@/core/types';
import { SessionPlayer, type SessionSummary } from '../session/SessionPlayer';
import { ExamResultView } from './ExamResultView';

export interface ExamOutcome {
  title: string;
  subtitle: string;
  primary: { label: string; onClick: () => void };
  secondary?: { label: string; onClick: () => void };
  extra?: ReactNode;
}

interface Props {
  lang: LanguagePack;
  content: LanguageContent;
  level: string;
  mode: 'test' | 'sim';
  heading: string;
  /** qué se gana al aprobar (prueba de nivel) */
  reward?: string;
  /** efectos al terminar (marcar el nivel, ascender, guardar el simulacro) y textos del resultado */
  onDone: (score: ExamScore, summary: SessionSummary) => Promise<ExamOutcome>;
}

const minutes = (plan: ExamPlan) => Math.round(plan.parts.reduce((a, p) => a + p.seconds, 0) / 60);

function hoursLeft(ms: number) {
  const h = Math.ceil(ms / 3600_000);
  return h <= 1 ? 'menos de una hora' : `${h} horas`;
}

/** prueba de nivel o simulacro con banco de ítems: portada, examen con tiempo por parte y resultado por partes */
export function ExamFlow({ lang, content, level, mode, heading, reward, onDone }: Props) {
  const tr = useT();
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState<ExamAttempts | undefined | null>(null);
  const [plan, setPlan] = useState<ExamPlan | null>(null);
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{ score: ExamScore; outcome: ExamOutcome } | null>(null);

  useEffect(() => {
    void getAttempts(lang.id, level).then((a) => setAttempts(a));
  }, [lang.id, level]);

  // vista previa del plan para la portada; el definitivo se arma al empezar (con el número de intento)
  const preview = useMemo(() => buildExam(content, level, lang, { mode, attempt: 0 }), [content, level, lang, mode]);
  const timing = useMemo(() => (plan ? examTiming(plan) : undefined), [plan]);

  if (attempts === null || !preview) return <ScreenSkeleton />;

  if (result) {
    return (
      <ExamResultView
        title={result.outcome.title}
        subtitle={result.outcome.subtitle}
        score={result.score}
        mode={mode}
        guides={content.guides}
        locale={lang.locale}
        levelShort={(lang.levels.find((l) => l.id === level)?.name ?? level).split(' · ')[0]}
        primary={result.outcome.primary}
        secondary={result.outcome.secondary}
      >
        {result.outcome.extra}
      </ExamResultView>
    );
  }

  if (started && plan && timing) {
    return (
      <SessionPlayer
        lang={lang}
        content={content}
        items={plan.items}
        exam={timing}
        onExit={() => navigate(-1)}
        onFinish={(summary) => {
          const score = scoreExam(plan, summary.answers ?? []);
          void (async () => {
            if (mode === 'test') await finishAttempt(lang.id, level, score.total, score.passed);
            const outcome = await onDone(score, summary);
            setResult({ score, outcome });
          })();
        }}
      />
    );
  }

  const wait = mode === 'test' ? retryWait(attempts) : 0;
  if (wait > 0) {
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={<HourglassMedium size={28} weight="fill" />}
          title={heading}
          body={`Después de un intento sin aprobar hay que esperar ${RETRY_HOURS} horas: podrás repetirla en ${hoursLeft(wait)}, con otras preguntas. Mientras tanto, repasa lo que fallaste o haz un simulacro (no cuenta como intento).`}
          action={
            <div className="grid gap-2.5">
              <Button size="lg" onClick={() => navigate(`/prueba/${level}?simulacro=1`)}>
                <Tx k="Hacer un simulacro" />
              </Button>
              <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>
                <Tx k="Volver" />
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const count = preview.items.filter((i) => i.kind === 'exercise').length;
  return (
    <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5 py-10">
      <div className="flex flex-col items-center text-center">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Exam size={28} weight="fill" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-balance">{heading}</h1>
        <p className="mt-2 max-w-[36ch] text-ink-2">
          {count} preguntas en {preview.parts.length} partes, unos {minutes(preview)} minutos. No se corrige cada pregunta: el
          resultado sale al final, parte por parte.
        </p>
      </div>

      <ol className="card mt-6 grid gap-2 p-5 text-sm">
        {preview.parts.map((p, i) => (
          <li key={p.id} className="flex items-baseline justify-between gap-3">
            <span>
              <span className="text-ink-3 tabular-nums">{i + 1}.</span> <span className="font-medium">{p.title}</span>
            </span>
            <span className="shrink-0 text-ink-3 tabular-nums">{Math.round(p.seconds / 60)} min</span>
          </li>
        ))}
      </ol>

      <ul className="mt-5 grid gap-1.5 text-sm text-ink-2">
        {mode === 'test' ? (
          <>
            <li>
              Para aprobar: <strong className="text-ink">{Math.round(PASS_TOTAL * 100)} % en total</strong> y{' '}
              <strong className="text-ink">{Math.round(PASS_PART * 100)} % en cada parte</strong>. {reward}
            </li>
            <li>Cada parte tiene su tiempo; si se acaba, lo que falte cuenta como error.</li>
            <li>
              Si no apruebas, puedes repetirla a las {RETRY_HOURS} horas con otras preguntas. Salir a mitad cuenta como intento.
            </li>
            {attempts && attempts.attempts > 0 && (
              <li className="text-ink-3">
                Intentos hasta ahora: {attempts.attempts}
                {attempts.best !== undefined && ` · mejor nota ${Math.round(attempts.best * 100)} %`}.
              </li>
            )}
          </>
        ) : (
          <>
            <li>Solo mide cómo vas: no marca lecciones, no cambia tu mazo y no cuenta como intento de la prueba de nivel.</li>
            <li>
              {!content.exams?.[level]
                ? `Como referencia, el HSK se aprueba con un ${Math.round(SIM_REFERENCE * 100)} % aproximado. La escritura no entra en la nota: se practica en las lecciones «Examen de escritura».`
                : lang.id === 'en' || lang.id === 'de'
                  ? `Como referencia, en los exámenes ${lang.id === 'de' ? 'del Goethe-Institut' : 'de Cambridge'} se aprueba con un ${Math.round(SIM_REFERENCE * 100)} % aproximado.`
                  : `Como referencia, un ${Math.round(SIM_REFERENCE * 100)} % es un resultado suficiente. No equivale a la nota de un examen oficial.`}
            </li>
            <li>Cada parte tiene su tiempo; si se acaba, lo que falte cuenta como error.</li>
          </>
        )}
      </ul>

      <div className="mt-7 grid gap-2.5">
        <Button
          size="lg"
          onClick={() =>
            void (async () => {
              const n = mode === 'test' ? await startAttempt(lang.id, level) : 0;
              setPlan(buildExam(content, level, lang, { mode, attempt: n }));
              setStarted(true);
            })()
          }
        >
          {mode === 'test' ? tr('Empezar la prueba') : tr('Empezar el simulacro')}
        </Button>
        <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>
          <Tx k="Volver" />
        </Button>
      </div>
    </div>
  );
}
