import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/components/ui/cn';
import { playStamp } from '@/core/audio';
import { mascotBody, mascotFeet, mascotHappy } from './Mascot';
import { imagesReady, preloadImages } from '@/core/preload';

const ASSET = (name: string) => `${import.meta.env.BASE_URL}hanko/${name}`;

/** lo máximo que se espera a las imágenes antes de sellar */
const IMAGES_WAIT_MS = 2500;
/** todas las imágenes de la escena: conviene pedirlas (preloadImages) unas pantallas antes de mostrarla */
export const stampImages = (imprintSrc: string, rank = 0, happyRank = rank) => [
  mascotBody(rank),
  mascotFeet(rank),
  imprintSrc,
  mascotHappy(happyRank),
];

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
  /** material de la mascota mientras sella (0 = Madera) */
  rank?: number;
  /** material con el que celebra: en un ascenso, el nuevo */
  happyRank?: number;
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
  { rank = 0, happyRank = rank, imprintSrc, imprintAlt, zoneLabel, prompt, autoStartMs, onPhase, className },
  ref,
) {
  // Se anima siempre, aunque el sistema pida reducir movimiento (en Windows, «Efectos de animación» apagados lo
  // activa y en escritorio no se veía nada): son escenas cortas de celebración y deben verse en todos lados.
  const [phase, setPhaseState] = useState<StampPhase>('idle');
  const [inked, setInked] = useState(false);
  const timers = useRef<number[]>([]);
  /** se tocó, pero aún faltan imágenes */
  const waiting = useRef(false);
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
    void preloadImages(stampImages(imprintSrc, rank, happyRank));
    const t = timers.current;
    return () => {
      waiting.current = false;
      t.forEach((id) => window.clearTimeout(id));
    };
  }, [imprintSrc, rank, happyRank]);

  const seal = () => {
    if (phaseRef.current !== 'idle' || waiting.current) return;
    const srcs = stampImages(imprintSrc, rank, happyRank);
    if (imagesReady(srcs)) return start();
    // con mala red las imágenes pueden no haber llegado: se espera un poco antes de saltar (y si no llegan, se sella igual)
    waiting.current = true;
    const go = () => {
      if (!waiting.current) return;
      waiting.current = false;
      start();
    };
    timers.current.push(window.setTimeout(go, IMAGES_WAIT_MS));
    void preloadImages(srcs).then(go);
  };
  const start = () => {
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
            src={mascotHappy(happyRank)}
            decoding="sync"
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
                  <img className="pact-feet" src={mascotFeet(rank)} alt="" width={85} height={100} />
                  <img src={mascotBody(rank)} alt="" width={85} height={100} />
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
            <img src={imprintSrc} alt={imprintAlt} width={96} height={96} className="pact-ink size-24 -rotate-6" />
          ) : phase === 'stamping' || !prompt ? null : (
            <span className="px-2 text-[0.8rem] leading-snug font-semibold text-ink-3">{prompt}</span>
          )}
        </button>
      </div>
    </div>
  );
});

export const hankoAsset = ASSET;
