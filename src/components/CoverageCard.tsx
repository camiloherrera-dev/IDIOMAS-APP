import { useT } from '@/i18n/Tx';
import { CaretRight } from '@phosphor-icons/react';
import { Link } from 'react-router';
import type { LevelCoverage } from '@/hooks/useCoverage';

/** barras de cobertura del vocabulario oficial por nivel: sabidas (color pleno) y en el mazo (color suave) */
export function CoverageCard({ rows, title }: { rows: LevelCoverage[]; title?: string }) {
  const tr = useT();
  const heading = title ?? tr('Vocabulario por nivel');
  if (!rows.length) return null;
  return (
    <section className="card p-5" aria-labelledby="cov-h">
      <h2 id="cov-h" className="font-bold tracking-tight">
        {heading}
      </h2>
      <p className="text-sm text-ink-3">
        Sabidas son las que tu memoria ya sostiene tres semanas o más. Toca un nivel para ver sus palabras.
      </p>
      <ul className="mt-4 grid gap-3.5">
        {rows.map((r) => {
          const known = r.total ? (r.known / r.total) * 100 : 0;
          const deck = r.total ? (r.inDeck / r.total) * 100 : 0;
          return (
            <li key={r.level}>
              <Link
                to={`/palabras?nivel=${encodeURIComponent(r.level)}`}
                className="pressable -mx-2 block rounded-[0.7rem] px-2 py-1"
              >
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex items-center gap-1 font-semibold">
                    {r.label}
                    <CaretRight size={12} weight="bold" className="text-ink-3" />
                  </span>
                  <span className="text-ink-2 tabular-nums">
                    {r.known} sabidas · {r.inDeck} en el mazo · {r.total}
                  </span>
                </div>
                <div
                  className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-sunken"
                  role="img"
                  aria-label={`${r.label}: ${r.known} de ${r.total} palabras sabidas, ${r.inDeck} en el mazo`}
                >
                  <div className="absolute inset-y-0 left-0 rounded-full bg-accent-soft" style={{ width: `${deck}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${known}%` }} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
