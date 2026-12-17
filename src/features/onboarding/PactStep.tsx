import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { playStamp } from '@/core/audio';
import { RANKS } from '@/core/gamification/ranks';

const ASSET = (name: string) => `${import.meta.env.BASE_URL}hanko/${name}`;

/** momentos de la animación (ms): el sello cae, golpea, se queda un instante y se va */
export const STAMP_IMPACT_MS = 600;
/** el sello empieza a levantarse: ahí se descubre la marca */
export const STAMP_LIFT_MS = 880;
/** vuelve a su sitio y le salen los pies (igual que la duración de las animaciones .pact-go en index.css) */
export const STAMP_TOTAL_MS = 1650;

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
 * la mascota (que es un sello, con la base entintada) esconde los pies, salta a la zona, estampa la marca
 * roja de Hanko, vuelve a su sitio, le salen los pies y celebra. Solo entonces aparece el botón para entrar.
 */
export function PactStep({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('idle');
  const [inked, setInked] = useState(false);
  const timers = useRef<number[]>([]);
  const mascotRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLButtonElement>(null);
  /** salto de la mascota hasta la zona (px), medido al tocar */
  const [jump, setJump] = useState({ dx: 0, dy: 0 });

  useEffect(() => {
    // las imágenes de la animación se piden antes del toque para que no haya salto
    for (const f of ['imprint.webp', 'mascot-happy.webp', 'mascot-body.webp', 'mascot-feet.webp']) new Image().src = ASSET(f);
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
    const m = mascotRef.current?.getBoundingClientRect();
    const z = zoneRef.current?.getBoundingClientRect();
    if (m && z) {
      // la base del cuerpo (sin pies, al 86,8 % de la altura) cae un poco por debajo del centro de la zona
      setJump({ dx: z.left + z.width / 2 - (m.left + m.width / 2), dy: z.top + z.height * 0.6 - (m.top + m.height * 0.868) });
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
                  <ul className="mt-2 flex gap-1 min-[400px]:gap-1.5" aria-label="Rangos: de Madera a Jade">
                    {RANKS.map((r) => (
                      <li
                        key={r.es}
                        title={r.es}
                        lang="zh"
                        className="flex size-7 items-center justify-center rounded-[0.55rem] border-2 font-[family-name:var(--font-han)] text-[0.85rem] font-bold min-[400px]:size-8 min-[400px]:rounded-[0.6rem] min-[400px]:text-[0.95rem]"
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

        {/* zona de sellado: la mascota salta desde su sitio y estampa */}
        <div className="mt-3 flex items-center gap-3 border-t border-dashed border-line pt-3">
          {/* hueco fijo del tamaño de la pose de celebración: al cambiar de pose no se mueve la zona del sello */}
          <div className="relative z-10 flex h-[6.6rem] w-[6.5rem] shrink-0 items-end justify-center">
            {done ? (
              <img
                src={ASSET('mascot-happy.webp')}
                alt=""
                width={104}
                height={106}
                className="pact-pop h-[6.6rem] w-[6.5rem] object-contain"
              />
            ) : (
              // cuerpo y pies por separado: los pies se esconden dentro del cuerpo mientras sella
              <div
                ref={mascotRef}
                aria-hidden
                className={cn('pact-mascot relative h-[6.25rem] w-[5.3rem]', phase === 'stamping' && 'pact-go')}
                style={{ '--dx': `${jump.dx}px`, '--dy': `${jump.dy}px` } as CSSProperties}
              >
                <div className="pact-x">
                  <span className="pact-shadow" />
                  <div className="pact-y">
                    <div className="pact-body">
                      <img className="pact-feet" src={ASSET('mascot-feet.webp')} alt="" width={85} height={100} />
                      <img src={ASSET('mascot-body.webp')} alt="" width={85} height={100} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="relative flex flex-1 justify-center">
            <button
              ref={zoneRef}
              type="button"
              disabled={phase !== 'idle'}
              aria-label="Sellar el pacto"
              className={cn(
                'pact-zone relative flex size-[6.75rem] items-center justify-center rounded-[1.1rem] text-center',
                inked ? 'pact-zone-inked' : 'pact-zone-empty pressable',
              )}
            >
              {inked ? (
                <img
                  src={ASSET('imprint.webp')}
                  alt="Sello de Hanko"
                  width={96}
                  height={96}
                  className={cn('size-24 -rotate-6', !reduce && 'pact-ink')}
                />
              ) : phase === 'stamping' ? null : (
                <span className="px-2 text-[0.8rem] leading-snug font-semibold text-ink-3">
                  Toca aquí
                  <br />
                  para sellar
                </span>
              )}
            </button>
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
