import { Compass } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import {
  buildPlacementBlock,
  examTiming,
  nextPlacementLevel,
  PLACEMENT_BLOCKS,
  PLACEMENT_DOWN,
  PLACEMENT_ITEMS,
  PLACEMENT_START,
  PLACEMENT_UP,
  placementEstimate,
  placementLevels,
  scoreExam,
  type ExamPlan,
} from '@/core/exams';
import { getPlacement, savePlacement, type PlacementRecord } from '@/core/exams/attempts';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { SessionPlayer } from '../session/SessionPlayer';

const SKILLS: [string, string][] = [
  ['vocab', 'Vocabulario'],
  ['grammar', 'Gramática'],
  ['reading', 'Lectura'],
  ['listening', 'Escucha'],
];

/**
 * Prueba de ubicación adaptativa (PLAN_CURSO_INGLES.md, 6.2): cuatro bloques de 14 ítems. Empieza en B1; con
 * 75 % o más sube un nivel, con menos de 50 % baja. El nivel se estima con todos los bloques y se da un perfil por
 * habilidad. Recomienda un nivel; no desbloquea nada por sí sola.
 */
export function PlacementPage() {
  const { lang, content } = useActiveLanguage();
  const navigate = useNavigate();
  const levels = useMemo(() => (content ? placementLevels(content) : []), [content]);
  const [prev, setPrev] = useState<PlacementRecord | undefined | null>(null);
  const [path, setPath] = useState<{ level: string; score: number; n: number }[]>([]);
  const [skills, setSkills] = useState<Record<string, { correct: number; total: number }>>({});
  const [plan, setPlan] = useState<ExamPlan | null>(null);
  const [done, setDone] = useState<PlacementRecord | null>(null);

  useEffect(() => {
    if (lang) void getPlacement(lang.id).then(setPrev);
  }, [lang]);
  const timing = useMemo(() => (plan ? examTiming(plan) : undefined), [plan]);

  if (!lang || !content || prev === null) return <ScreenSkeleton />;
  const name = (id: string) => lang.levels.find((l) => l.id === id)?.name ?? id;

  if (!levels.length) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<Compass size={28} weight="fill" />}
          title="Sin prueba de ubicación"
          body={`${lang.name} todavía no tiene banco de preguntas para ubicarte. Empieza por el primer nivel o usa «Ya lo sé» en la ruta.`}
          action={<Button onClick={() => navigate('/ruta')}>Ir a la ruta</Button>}
        />
      </div>
    );
  }

  const start = (level: string, block: number) => setPlan(buildPlacementBlock(content, level, lang, block));

  if (done) {
    const below = levels.slice(0, levels.indexOf(done.level));
    const ranked = SKILLS.flatMap(([id, label]) => {
      const t = done.skills?.[id];
      return t?.total ? [{ label, pct: t.correct / t.total }] : [];
    });
    const low = [...ranked].sort((a, b) => a.pct - b.pct)[0];
    const high = [...ranked].sort((a, b) => b.pct - a.pct)[0];
    const weakest = low && high && high.pct - low.pct >= 0.15 ? low.label.toLowerCase() : '';
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5 pb-safe">
        <div className="flex flex-1 flex-col justify-center gap-6 py-10">
          <div>
            <p className="text-sm font-semibold text-accent">Prueba de ubicación</p>
            <h1 className="mt-1 text-[2.5rem] leading-[1.05] font-bold tracking-tight">
              {done.top ? `${done.level} o más` : `Tu nivel: ${done.level}`}
            </h1>
            <p className="mt-3 text-lg text-ink-2">
              {done.top
                ? `Dominaste el bloque más alto que tenemos (${name(done.level)}). Empieza por ahí o confirma tu nivel con la prueba de ${done.level}.`
                : `Te recomendamos empezar en ${name(done.level)}.`}{' '}
              {below.length > 0 &&
                `Si quieres que ${below.join(', ')} queden completos en tu ruta (y sus palabras como sabidas), presenta sus pruebas de nivel: piden 80 % en total y 65 % en cada parte.`}
            </p>
          </div>
          <ol className="card grid gap-2 p-5 text-sm">
            {done.path.map((b, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  Bloque {i + 1} · {b.level}
                </span>
                <span className="text-ink-2 tabular-nums">{Math.round(b.score * 100)} %</span>
              </li>
            ))}
          </ol>
          {done.skills && Object.keys(done.skills).length > 0 && (
            <div className="card grid gap-2.5 p-5 text-sm">
              <p className="font-semibold">Tu perfil</p>
              {SKILLS.filter(([id]) => done.skills?.[id]).map(([id, label]) => {
                const t = done.skills![id];
                const pct = Math.round((t.correct / Math.max(1, t.total)) * 100);
                return (
                  <div key={id}>
                    <div className="flex justify-between">
                      <span>{label}</span>
                      <span className="text-ink-2 tabular-nums">{pct} %</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {weakest && <p className="text-ink-2">Lo más flojo: {weakest}. Refuérzalo con las lecciones de ese tipo.</p>}
            </div>
          )}
          <p className="text-sm text-ink-3">
            Es una estimación con {done.path.reduce((a, b) => a + (b.n ?? PLACEMENT_ITEMS), 0)} preguntas: no marca lecciones ni
            cambia tu mazo. Con {Math.round(PLACEMENT_UP * 100)} % o más en un bloque se subía de nivel y con menos de{' '}
            {Math.round(PLACEMENT_DOWN * 100)} % se bajaba. El nivel sale de todos los bloques juntos.
          </p>
        </div>
        <div className="grid gap-2.5 pb-2">
          {below.length > 0 ? (
            <Button size="lg" onClick={() => navigate(`/prueba/${below[0]}`)}>
              Presentar la prueba de {below[0]}
            </Button>
          ) : (
            <Button size="lg" onClick={() => navigate('/ruta')}>
              Ir a la ruta
            </Button>
          )}
          <Button size="lg" variant="ghost" onClick={() => navigate(below.length > 0 ? '/ruta' : '/')}>
            {below.length > 0 ? 'Ir a la ruta' : 'Ir a Hoy'}
          </Button>
        </div>
      </div>
    );
  }

  if (plan && timing) {
    return (
      <SessionPlayer
        key={plan.items[0]?.key + String(path.length)}
        lang={lang}
        content={content}
        items={plan.items}
        exam={timing}
        onExit={() => navigate(-1)}
        onFinish={(summary) => {
          const answers = summary.answers ?? [];
          const score = scoreExam(plan, answers).total;
          const got = new Map(answers.map((a) => [a.key, a.correct]));
          const nextSkills = { ...skills };
          for (const q of Object.values(plan.questions)) {
            if (!q.skill) continue;
            const t = nextSkills[q.skill] ?? { correct: 0, total: 0 };
            nextSkills[q.skill] = { correct: t.correct + (got.get(q.key) ? 1 : 0), total: t.total + 1 };
          }
          const nextPath = [...path, { level: plan.level, score, n: Object.keys(plan.questions).length }];
          setPath(nextPath);
          setSkills(nextSkills);
          if (nextPath.length < PLACEMENT_BLOCKS) {
            start(nextPlacementLevel(levels, plan.level, score), nextPath.length + 1);
            return;
          }
          const est = placementEstimate(levels, nextPath);
          const rec: PlacementRecord = { ...est, at: Date.now(), path: nextPath, skills: nextSkills };
          setPlan(null);
          void savePlacement(lang.id, rec).then(() => setDone(rec));
        }}
      />
    );
  }

  const first = levels.includes(PLACEMENT_START) ? PLACEMENT_START : levels[Math.floor(levels.length / 2)];
  return (
    <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
      <EmptyState
        icon={<Compass size={28} weight="fill" />}
        title="Prueba de ubicación"
        body={
          <>
            <span className="block">
              Cuatro bloques de 14 preguntas (vocabulario, gramática, lectura y escucha; casi un tercio es audio), unos 45
              minutos. Empieza en {first}: si te va bien, el siguiente bloque es más difícil; si te cuesta, más fácil. Usa
              auriculares.
            </span>
            <span className="mt-2 block">
              Te recomienda un nivel. No marca lecciones: para eso están las pruebas de nivel.
              {prev && ` La última vez salió ${prev.level}.`}
            </span>
          </>
        }
        action={
          <div className="grid gap-2.5">
            <Button size="lg" onClick={() => start(first, 1)}>
              Empezar
            </Button>
            <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>
              Volver
            </Button>
          </div>
        }
      />
    </div>
  );
}
