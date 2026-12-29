import { Tx } from '@/i18n/Tx';
import { cn } from '@/components/ui/cn';

export interface SkillRow {
  skill: string;
  label: string;
  correct: number;
  total: number;
  /** nivel que alcanza en esa habilidad, p. ej. «B1», o lo que falta, p. ej. «Por debajo de B1» */
  verdict: string;
  ok: boolean;
}

/** nivel por habilidad al final de una prueba: comprensión auditiva, lectura, escritura, gramática y vocabulario */
export function SkillLevels({ rows, note }: { rows: SkillRow[]; note?: string }) {
  if (!rows.length) return null;
  return (
    <section aria-labelledby="habilidades" className="card p-5" data-testid="nivel-por-habilidad">
      <h2 id="habilidades" className="font-semibold">
        <Tx k="Tu nivel por habilidad" />
      </h2>
      <ul className="mt-4 grid gap-3.5">
        {rows.map((r) => {
          const pct = r.total ? r.correct / r.total : 0;
          return (
            <li key={r.skill}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">{r.label}</span>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                    r.ok ? 'bg-ok-soft text-ok' : 'bg-sunken text-ink-2',
                  )}
                >
                  {r.verdict}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div
                  className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"
                  role="img"
                  aria-label={`${r.label}: ${r.correct} de ${r.total} (${Math.round(pct * 100)} %)`}
                >
                  <div
                    className={cn('h-full rounded-full', r.ok ? 'bg-accent' : 'bg-ink-3')}
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </div>
                <span className="w-16 shrink-0 text-right text-xs text-ink-3 tabular-nums">
                  {r.correct}/{r.total}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {note && <p className="mt-3 text-xs text-ink-3">{note}</p>}
    </section>
  );
}

/** veredicto de una habilidad en una prueba de un solo nivel */
export function levelVerdict(pct: number, threshold: number, level: string) {
  const ok = pct >= threshold;
  return { ok, verdict: ok ? level : `Por debajo de ${level}` };
}
