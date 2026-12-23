import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { PASS_PART, PASS_TOTAL, SIM_REFERENCE, type ExamScore } from '@/core/exams';
import type { Guide } from '@/core/types';
import { levelVerdict, SkillLevels } from './SkillLevels';

interface Props {
  title: string;
  subtitle: string;
  score: ExamScore;
  /** test: muestra los umbrales 80 % y 65 %; sim: la referencia 60 % */
  mode: 'test' | 'sim';
  guides: Guide[];
  locale: string;
  /** nombre corto del nivel (B1, HSK 4): con él se da el nivel por habilidad */
  levelShort?: string;
  primary: { label: string; onClick: () => void };
  secondary?: { label: string; onClick: () => void };
  children?: ReactNode;
}

const pct = (x: number) => `${Math.round(x * 100)} %`;

/** resultado de una prueba con banco: nota por parte, umbrales y lo que se falló con su guía */
export function ExamResultView({
  title,
  subtitle,
  score,
  mode,
  guides,
  locale,
  levelShort,
  primary,
  secondary,
  children,
}: Props) {
  const guideById = new Map(guides.map((g) => [g.id, g]));
  const line = mode === 'test' ? PASS_PART : undefined;
  // puntos gramaticales fallados, de más a menos fallos
  const byGuide = new Map<string, number>();
  for (const q of score.missed) if (q.guide && guideById.has(q.guide)) byGuide.set(q.guide, (byGuide.get(q.guide) ?? 0) + 1);
  const weakGuides = [...byGuide.entries()].sort((a, b) => b[1] - a[1]);
  const skills = levelShort ? score.bySkill.map((r) => ({ ...r, ...levelVerdict(r.pct, PASS_PART, levelShort) })) : [];
  // en la prueba de nivel cada parte es una habilidad: basta con una de las dos listas
  const partsAreSkills = skills.length > 0 && score.byPart.length === skills.length;

  return (
    <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5 pb-safe">
      <div className="flex flex-1 flex-col gap-7 py-10">
        <div>
          <p className={cn('flex items-center gap-1.5 text-sm font-semibold', score.passed ? 'text-ok' : 'text-ink-3')}>
            {score.passed ? <CheckCircle size={18} weight="fill" /> : <WarningCircle size={18} weight="fill" />}
            {mode === 'test' ? (score.passed ? 'Aprobada' : 'No aprobada') : `Referencia: ${pct(SIM_REFERENCE)}`}
          </p>
          <h1 className="mt-1 text-[2.5rem] leading-[1.05] font-bold tracking-tight text-balance">{title}</h1>
          <p className="mt-3 text-lg text-ink-2">{subtitle}</p>
        </div>

        <SkillLevels
          rows={skills}
          note={
            partsAreSkills
              ? `Total ${score.correct} de ${score.count} · ${pct(score.total)}${mode === 'test' ? ` (hace falta ${pct(PASS_TOTAL)})` : ''}. Con ${pct(PASS_PART)} o más en una habilidad, esa habilidad está en ${levelShort}.`
              : `Con ${pct(PASS_PART)} o más en una habilidad, esa habilidad está en ${levelShort}.`
          }
        />

        {!partsAreSkills && (
          <section aria-labelledby="partes" className="card p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="partes" className="font-semibold">
                Por partes
              </h2>
              <span className="text-sm text-ink-3 tabular-nums">
                Total {score.correct} de {score.count} · {pct(score.total)}
                {mode === 'test' && ` (hace falta ${pct(PASS_TOTAL)})`}
              </span>
            </div>
            <ul className="mt-4 grid gap-3.5">
              {score.byPart.map((p) => {
                const low = line !== undefined && p.pct < line;
                return (
                  <li key={p.id}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className={cn('font-medium', low ? 'text-bad' : 'text-ink')}>{p.title}</span>
                      <span className="text-ink-2 tabular-nums">
                        {p.correct}/{p.total} · {pct(p.pct)}
                      </span>
                    </div>
                    <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-sunken">
                      <div
                        className={cn('h-full rounded-full', low ? 'bg-bad' : 'bg-accent')}
                        style={{ width: `${Math.round(p.pct * 100)}%` }}
                      />
                      {line !== undefined && (
                        <span aria-hidden className="absolute top-0 h-full w-0.5 bg-ink/40" style={{ left: `${line * 100}%` }} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {mode === 'test' && <p className="mt-3 text-xs text-ink-3">La raya marca el 65 % que pide cada parte.</p>}
          </section>
        )}

        {weakGuides.length > 0 && (
          <section aria-labelledby="repasar">
            <h2 id="repasar" className="font-semibold">
              Para repasar
            </h2>
            <ul className="mt-2 grid gap-1.5">
              {weakGuides.slice(0, 8).map(([id, n]) => (
                <li key={id}>
                  <Link
                    to={`/guias/${id}`}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] bg-surface px-4 py-3 hairline"
                  >
                    <span className="font-medium text-accent">{guideById.get(id)!.title}</span>
                    <span className="text-sm text-ink-3">{n === 1 ? '1 fallo' : `${n} fallos`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {score.missed.length > 0 && (
          <details className="card p-5">
            <summary className="cursor-pointer font-semibold">Lo que fallaste ({score.missed.length})</summary>
            <ul className="mt-4 grid gap-4">
              {score.missed.map((q) => (
                <li key={q.key} className="text-sm">
                  <p lang={locale} className="text-ink-2">
                    {q.prompt}
                  </p>
                  <p lang={locale} className="mt-0.5 font-semibold text-ink">
                    {q.solution}
                  </p>
                  {q.tr && <p className="mt-0.5 text-ink-3">{q.tr}</p>}
                </li>
              ))}
            </ul>
          </details>
        )}
        {children}
      </div>

      <div className="grid gap-2.5 pb-2">
        <Button size="lg" onClick={primary.onClick} autoFocus>
          {primary.label}
        </Button>
        {secondary && (
          <Button size="lg" variant="ghost" onClick={secondary.onClick}>
            {secondary.label}
          </Button>
        )}
      </div>
    </div>
  );
}
