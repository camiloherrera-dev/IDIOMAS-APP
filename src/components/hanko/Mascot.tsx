import { useId } from 'react';
import { RANKS } from '@/core/gamification/ranks';
import { cn } from '@/components/ui/cn';

/** colores fijos de la mascota en todos los temas */
const SCARF = '#2F7A4E';
const SCARF_SHADE = '#1F5536';
const INK = '#D63F2C';
const OUTLINE = '#4A3A2C';

interface Props {
  /** índice del material (0 = Madera … 6 = Jade) */
  rank: number;
  /** ancho en px (el alto es 1,2 veces) */
  size?: number;
  mood?: 'normal' | 'happy';
  pose?: 'idle' | 'wave';
  /** silueta punteada de un rango que aún no tienes */
  ghost?: boolean;
  className?: string;
}

/**
 * La mascota de Hanko: un sello con vida, con pañoleta verde y la base manchada de tinta roja.
 * El cuerpo toma el color del material del rango. Lienzo de 100 × 120.
 * (Versión simplificada; cuando exista el arte final, cambiar este SVG manteniendo el color del cuerpo.)
 */
export function Mascot({ rank, size = 104, mood = 'normal', pose = 'idle', ghost = false, className }: Props) {
  const id = useId().replace(/:/g, '');
  const m = RANKS[Math.max(0, Math.min(rank, RANKS.length - 1))];
  const h = size * 1.2;

  if (ghost) {
    return (
      <svg viewBox="0 0 100 120" width={size} height={h} aria-hidden className={className}>
        <rect
          x="22"
          y="14"
          width="56"
          height="88"
          rx="24"
          fill="none"
          stroke="var(--hk-ghost)"
          strokeWidth="3"
          strokeDasharray="6 6"
        />
        <path d="M36 102v8M64 102v8" stroke="var(--hk-ghost)" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 120"
      width={size}
      height={h}
      role="img"
      aria-label={`Mascota de Hanko de ${m.es.toLowerCase()}`}
      className={cn('overflow-visible', className)}
    >
      <defs>
        <clipPath id={`b${id}`}>
          <rect x="22" y="14" width="56" height="88" rx="24" />
        </clipPath>
      </defs>
      {/* sombra */}
      <ellipse cx="50" cy="114" rx="26" ry="3.5" fill={OUTLINE} opacity="0.14" />
      {/* brazos */}
      {pose === 'wave' ? (
        <>
          <path d="M23 66c-7 2-11 7-11 12" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M77 58c6-4 10-11 11-19" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="12" cy="80" rx="5" ry="6" fill={m.body} stroke={OUTLINE} strokeWidth="2.5" />
          <ellipse cx="88" cy="36" rx="5" ry="6" fill={m.body} stroke={OUTLINE} strokeWidth="2.5" />
        </>
      ) : (
        <>
          <ellipse cx="18" cy="74" rx="6" ry="9" fill={m.body} stroke={OUTLINE} strokeWidth="2.5" />
          <ellipse cx="82" cy="74" rx="6" ry="9" fill={m.body} stroke={OUTLINE} strokeWidth="2.5" />
        </>
      )}
      {/* pies */}
      <rect x="30" y="98" width="13" height="13" rx="5" fill={m.body} stroke={OUTLINE} strokeWidth="2.5" />
      <rect x="57" y="98" width="13" height="13" rx="5" fill={m.body} stroke={OUTLINE} strokeWidth="2.5" />
      {/* cuerpo */}
      <rect x="22" y="14" width="56" height="88" rx="24" fill={m.body} />
      <g clipPath={`url(#b${id})`}>
        {/* brillo */}
        <rect x="30" y="20" width="8" height="30" rx="4" fill="#fff" opacity="0.35" />
        {/* base entintada */}
        <rect x="18" y="90" width="64" height="16" fill={INK} />
        {/* pañoleta */}
        <rect x="18" y="62" width="64" height="11" fill={SCARF} />
        <rect x="18" y="70" width="64" height="3" fill={SCARF_SHADE} />
      </g>
      {/* nudo de la pañoleta */}
      <path d="M44 70l6 16 6-16z" fill={SCARF} stroke={SCARF_SHADE} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="50" cy="68" r="4" fill={SCARF_SHADE} />
      <rect x="22" y="14" width="56" height="88" rx="24" fill="none" stroke={OUTLINE} strokeWidth="2.5" />
      {/* cara */}
      <circle cx="35" cy="50" r="4" fill="#F2A3A3" opacity="0.8" />
      <circle cx="65" cy="50" r="4" fill="#F2A3A3" opacity="0.8" />
      {mood === 'happy' ? (
        <>
          <path d="M37 43q4-5 8 0" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M55 43q4-5 8 0" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 50q6 6 12 0" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="41" cy="43" rx="2.6" ry="3.4" fill={OUTLINE} />
          <ellipse cx="59" cy="43" rx="2.6" ry="3.4" fill={OUTLINE} />
          <path d="M46 51q4 3 8 0" fill="none" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
