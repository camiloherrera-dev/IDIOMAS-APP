import { CaretDown, Crown, LockSimple } from '@phosphor-icons/react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { CLASSES, RANKS } from '@/core/gamification/ranks';
import type { useRank } from '@/hooks/useRank';

type Rank = NonNullable<ReturnType<typeof useRank>>;

/** rango y clase actuales, qué falta para ascender, y la escalera completa */
export function RankCard({ r, maxRank }: { r: Rank; maxRank: number }) {
  const navigate = useNavigate();
  return (
    <section className="card p-5" aria-labelledby="rango-h">
      <div className="flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_0_6px_var(--c-accent-soft)]">
          <Crown size={30} weight="fill" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.15em] text-accent uppercase">Rango {r.rank}</p>
          <h2 id="rango-h" className="text-2xl leading-tight font-bold tracking-tight">
            {r.title.en}
          </h2>
          <p className="text-ink-2">
            <span lang="zh-CN" className="font-han">
              {r.title.zh}
            </span>{' '}
            <span className="text-sm text-ink-3">{r.title.py}</span>
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">Clase: {r.cls.en}</span>
          <span className="text-ink-3 tabular-nums">
            {r.next ? `${r.toNext.toLocaleString('es')} XP para ${r.next.en}` : 'Clase máxima'}
          </span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunken" aria-hidden>
          <div className="h-full rounded-full bg-accent" style={{ width: `${r.progress * 100}%` }} />
        </div>
        <p className="mt-1 text-xs text-ink-3 tabular-nums">
          {r.xp.toLocaleString('es')} XP en este rango · la clase vuelve a Beast al ascender
        </p>
      </div>

      {r.nextRank && r.nextLevel ? (
        <div className="mt-4 rounded-[var(--radius-control)] bg-sunken p-3.5">
          <p className="text-sm font-semibold">
            Siguiente rango: {r.nextRank.en}{' '}
            <span lang="zh-CN" className="font-han font-normal text-ink-2">
              {r.nextRank.zh}
            </span>
          </p>
          <p className="mt-0.5 text-sm text-ink-3">
            {r.canAscend
              ? `Terminaste ${r.nextLevel.name}: aprueba la prueba de ascenso con 70 % o más.`
              : `Termina las lecciones de ${r.nextLevel.name} (${r.lessons.done} de ${r.lessons.total}) y aprueba la prueba de ascenso.`}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${(r.lessons.done / Math.max(1, r.lessons.total)) * 100}%` }}
            />
          </div>
          {r.canAscend && (
            <Button className="mt-3 w-full" onClick={() => navigate('/ascenso')}>
              Prueba de ascenso
            </Button>
          )}
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-3">Rango máximo de este curso.</p>
      )}

      {r.history.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-ink-2">Trayectoria</h3>
          <ol className="mt-1.5 grid gap-1">
            {r.history.map((h) => (
              <li key={h.n} className="flex items-center gap-2.5 text-sm">
                <Crown size={14} weight="fill" className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">
                    {RANKS[h.n - 1].en} {CLASSES[h.cls].en}
                  </span>
                  <span className="text-ink-3"> → {RANKS[h.n].en}</span>
                </span>
                <span className="text-xs text-ink-3 tabular-nums">
                  {new Date(h.at).toLocaleDateString('es', { day: 'numeric', month: 'short' })}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <details className="group mt-4">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-ink-2">
          Rangos y clases
          <CaretDown size={14} weight="bold" className="transition-transform group-open:rotate-180" />
        </summary>
        <ol className="mt-2 grid gap-1">
          {RANKS.map((x, i) => (
            <li
              key={x.en}
              className={cn(
                'flex items-center gap-2.5 rounded-[0.6rem] px-2.5 py-1.5 text-sm',
                i === r.rank ? 'bg-accent-soft font-semibold' : i > maxRank ? 'text-ink-3' : '',
              )}
            >
              {i > maxRank ? (
                <LockSimple size={14} />
              ) : (
                <Crown size={14} weight={i <= r.rank ? 'fill' : 'regular'} className="text-accent" />
              )}
              <span className="flex-1">{x.en}</span>
              <span lang="zh-CN" className="font-han">
                {x.zh}
              </span>
              <span className="w-24 text-right text-xs text-ink-3">{x.py}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs font-semibold text-ink-2">Clases en este rango (XP desde el último ascenso)</p>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {CLASSES.map((c, i) => (
            <li
              key={c.en}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs',
                i <= r.index ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink-3',
              )}
              title={`${c.zh} ${c.py} · desde ${r.thresholds[i].toLocaleString('es')} XP`}
            >
              {c.en} <span lang="zh-CN">{c.zh}</span>
              {i > 0 && (
                <span className="opacity-70">
                  {' '}
                  · {(r.thresholds[i] / 1000).toLocaleString('es', { maximumFractionDigits: 1 })}k
                </span>
              )}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
