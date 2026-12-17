import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { playStamp } from '@/core/audio';
import { RANKS } from '@/core/gamification/ranks';

const ASSET = (name: string) => `${import.meta.env.BASE_URL}hanko/${name}`;

/** momentos de la animación (ms): el sello cae, golpea, se queda un instante y se va */
export const STAMP_IMPACT_MS = 430;
/** el sello empieza a levantarse: ahí se descubre la marca */
export const STAMP_LIFT_MS = 800;
export const STAMP_TOTAL_MS = 1350;

type Phase = 'idle' | 'stamping' | 'done';

const CLAUSES: { title: string; text: string }[] = [
  {
    title: 'Tú pones el esfuerzo',
    text: 'Hanko guía; el idioma lo aprendes tú. Toma notas en cada lección.',
  },
  { title: 'Ganas sellos y subes de rango', text: 'Un sello nuevo por cada nivel que apruebas.' },
  {
    title: 'La meta es el examen',
    text: 'Niveles oficiales, con pruebas y simulacros.',
  },
];

/**
 * Último paso de la bienvenida: el pacto. La persona lo sella tocando la pantalla:
 * cae un sello de madera (imagen 3D prerenderizada, 12 cuadros), deja la marca roja de Hanko
 * y la mascota celebra. Solo entonces aparece el botón para entrar.
 */
export function PactStep({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('idle');
  const [inked, setInked] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    // las imágenes de la animación se piden antes del toque para que no haya salto
    for (const f of ['stamp-strip.webp', 'imprint.webp', 'mascot-happy.webp']) new Image().src = ASSET(f);
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const seal = () => {
    if (phase !== 'idle') return;
    if (reduce) {
      setInked(true);
      setPhase('done');
      return;
    }
    setPhase('stamping');
    timers.current.push(
      window.setTimeout(() => {
        playStamp();
        try {
          navigator.vibrate?.([18, 30, 12]);
        } catch {
          /* sin vibración */
        }
      }, STAMP_IMPACT_MS),
      window.setTimeout(() => setInked(true), STAMP_LIFT_MS),
      window.setTimeout(() => setPhase('done'), STAMP_TOTAL_MS),
    );
  };

  const done = phase === 'done';

  return (
    // tocar cualquier parte del pacto lo sella; el botón de la zona es el control accesible
    <div className="flex flex-1 flex-col" onClick={seal}>
      <h1 className="font-hk-serif text-[1.75rem] leading-tight font-bold tracking-tight">Antes de empezar</h1>

      <div className={cn('pact-card card relative mt-3 p-4', phase === 'stamping' && 'pact-shake')}>
        <ol className="grid gap-3">
          {CLAUSES.map((c, i) => (
            <li key={c.title} className="flex gap-3">
              <span
                aria-hidden
                className="font-hk-serif mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--hk-seal,#d63f2c)] text-sm font-bold text-white"
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="leading-snug font-bold">{c.title}</p>
                <p className="text-sm leading-snug text-ink-2">{c.text}</p>
                {i === 1 && (
                  <ul className="mt-2 flex gap-1.5" aria-label="Rangos: de Madera a Jade">
                    {RANKS.map((r) => (
                      <li
                        key={r.es}
                        title={r.es}
                        lang="zh"
                        className="flex size-8 items-center justify-center rounded-[0.6rem] border-2 font-[family-name:var(--font-han)] text-[0.95rem] font-bold"
                        style={{ background: r.bg, borderColor: r.bd, color: r.fg }}
                      >
                        {r.zh}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>

        {/* zona de sellado: grande y táctil */}
        <div className="mt-3 flex items-center gap-3 border-t border-dashed border-line pt-3">
          <img
            key={done ? 'happy' : 'front'}
            src={ASSET(done ? 'mascot-happy.webp' : 'mascot-front.webp')}
            alt=""
            width={done ? 118 : 96}
            height={done ? 120 : 113}
            className={cn('shrink-0 object-contain', done ? 'pact-pop h-[7.5rem] w-[7.4rem]' : 'h-[7rem] w-[6rem]')}
          />
          <div className="relative flex flex-1 justify-center">
            <button
              type="button"
              disabled={phase !== 'idle'}
              aria-label="Sellar el pacto"
              className={cn(
                'pact-zone relative flex size-[9.25rem] items-center justify-center rounded-[1.4rem] text-center',
                inked ? 'pact-zone-inked' : 'pact-zone-empty pressable',
              )}
            >
              {inked ? (
                <img
                  src={ASSET('imprint.webp')}
                  alt="Sello de Hanko"
                  width={132}
                  height={132}
                  className={cn('size-[8.25rem] -rotate-6', !reduce && 'pact-ink')}
                />
              ) : (
                <span className="px-3 text-sm leading-snug font-semibold text-ink-3">
                  Toca aquí
                  <br />
                  para sellar
                </span>
              )}
            </button>
            {phase === 'stamping' && (
              <>
                <span aria-hidden className="pact-shadow" />
                <span
                  aria-hidden
                  className="pact-stamp"
                  style={{ backgroundImage: `url(${ASSET('stamp-strip.webp')})` } as CSSProperties}
                />
              </>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 text-center text-sm text-ink-2" aria-live="polite">
        {done ? (
          <>
            <strong className="text-ink">Sellado.</strong> Empiezas como Aprendiz de Madera.
          </>
        ) : (
          'Al sellar, te comprometes a estudiar un poco cada día.'
        )}
      </p>

      <div className="flex-1" />
      <div className="pt-3 pb-2" onClick={(e) => e.stopPropagation()}>
        <Button size="lg" onClick={onDone} disabled={!done} className={cn(!done && 'opacity-0')} aria-hidden={!done}>
          Empezar
        </Button>
      </div>
    </div>
  );
}
