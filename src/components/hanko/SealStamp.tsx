import { useReducedMotion } from 'motion/react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/components/ui/cn';
import { playStamp } from '@/core/audio';

const ASSET = (name: string) => `${import.meta.env.BASE_URL}hanko/${name}`;

/** momentos de la animación (ms): el sello cae, golpea, se queda un instante y se va */
export const STAMP_IMPACT_MS = 600;
/** el sello empieza a levantarse: ahí se descubre la marca */
export const STAMP_LIFT_MS = 880;
/** vuelve a su sitio y le salen los pies (igual que la duración de las animaciones .pact-go en index.css) */
export const STAMP_TOTAL_MS = 1650;

export type StampPhase = 'idle' | 'stamping' | 'done';
export interface SealStampHandle {
  /** empieza el sellado (si no ha empezado ya) */
  seal: () => void;
}

interface Props {
  /** marca que queda en el papel (imagen con fondo transparente) */
  imprintSrc: string;
  imprintAlt: string;
  /** nombre accesible del botón de la zona */
  zoneLabel: string;
  /** texto dentro de la zona vacía */
  prompt?: ReactNode;
  /** sella solo tras estos ms (para celebraciones); sin él, espera a que se toque */
  autoStartMs?: number;
  onPhase?: (phase: StampPhase) => void;
  className?: string;
}

/**
 * La mascota sella: esconde los pies, salta en arco hasta la zona, aprieta la marca, vuelve, le salen los pies y
 * celebra. La usan el pacto de la bienvenida (se toca para sellar) y el ascenso de rango (sella sola).
 */
export const SealStamp = forwardRef<SealStampHandle, Props>(function SealStamp(
  { imprintSrc, imprintAlt, zoneLabel, prompt, autoStartMs, onPhase, className },
  ref,
) {
  const reduce = useReducedMotion();
  const [phase, setPhaseState] = useState<StampPhase>('idle');
  const [inked, setInked] = useState(false);
  const timers = useRef<number[]>([]);
  const mascotRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLButtonElement>(null);
  /** salto de la mascota hasta la zona (px), medido al sellar */
  const [jump, setJump] = useState({ dx: 0, dy: 0 });
  const phaseRef = useRef<StampPhase>('idle');
  const onPhaseRef = useRef(onPhase);
  onPhaseRef.current = onPhase;

  const setPhase = (p: StampPhase) => {
    phaseRef.current = p;
    setPhaseState(p);
    onPhaseRef.current?.(p);
  };

  useEffect(() => {
    // las imágenes de la animación se piden antes para que no haya saltos
    for (const f of ['mascot-happy.webp', 'mascot-body.webp', 'mascot-feet.webp']) new Image().src = ASSET(f);
    new Image().src = imprintSrc;
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, [imprintSrc]);

  const seal = () => {
    if (phaseRef.current !== 'idle') return;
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
  const sealRef = useRef(seal);
  sealRef.current = seal;

  useImperativeHandle(ref, () => ({ seal: () => sealRef.current() }), []);

  useEffect(() => {
    if (autoStartMs === undefined) return;
    const id = window.setTimeout(() => sealRef.current(), autoStartMs);
    return () => window.clearTimeout(id);
  }, [autoStartMs]);

  const done = phase === 'done';

  return (
    <div className={cn('flex items-center gap-3', className)}>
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
          aria-label={zoneLabel}
          onClick={seal}
          className={cn(
            'pact-zone relative flex size-[6.75rem] items-center justify-center rounded-[1.1rem] text-center',
            inked ? 'pact-zone-inked' : 'pact-zone-empty pressable',
          )}
        >
          {inked ? (
            <img
              src={imprintSrc}
              alt={imprintAlt}
              width={96}
              height={96}
              className={cn('size-24 -rotate-6', !reduce && 'pact-ink')}
            />
          ) : phase === 'stamping' || !prompt ? null : (
            <span className="px-2 text-[0.8rem] leading-snug font-semibold text-ink-3">{prompt}</span>
          )}
        </button>
      </div>
    </div>
  );
});

export const hankoAsset = ASSET;
