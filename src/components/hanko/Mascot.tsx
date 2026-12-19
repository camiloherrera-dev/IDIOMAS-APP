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
  /** clase (0 = Aprendiz … 6 = Maestro Sellador): cada una lleva su accesorio; sin valor, ninguno */
  cls?: number;
  className?: string;
}

/**
 * La mascota de Hanko: un sello con vida, con pañoleta verde y la base manchada de tinta roja.
 * El cuerpo toma el color del material del rango. Lienzo de 100 × 120.
 * (Versión simplificada; cuando exista el arte final, cambiar este SVG manteniendo el color del cuerpo.)
 */
export function Mascot({ rank, size = 104, mood = 'normal', pose = 'idle', ghost = false, cls, className }: Props) {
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
      aria-label={`Mascota de Hanko de ${m.es.toLowerCase()}${cls && ACCESSORY_NAMES[cls] ? ` con ${ACCESSORY_NAMES[cls]}` : ''}`}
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
      {cls !== undefined && pose === 'idle' && <AccessoryShapes cls={cls} />}
    </svg>
  );
}

const WOOD = '#B07A45';
const BLACK_INK = '#2B2420';
const GOLD = '#D9A520';
const PAPER = '#F6EBD3';

/** nombre del accesorio de cada clase (para lectores de pantalla y la animación) */
export const ACCESSORY_NAMES = [
  undefined,
  'un pincel',
  'un rollo de papel',
  'un cincel',
  'un pincel grande y un tintero',
  'una caja de sellos',
  'un gorro de maestro',
] as const;

/** pincel: mango de madera, virola dorada y punta de tinta; (cx, cy) es donde lo agarra la mano */
function Brush({ cx, cy, rot, scale = 1 }: { cx: number; cy: number; rot: number; scale?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`}>
      <rect x="-1.8" y="-14" width="3.6" height="26" rx="1.6" fill={WOOD} stroke={OUTLINE} strokeWidth="1.6" />
      <rect x="-2.4" y="-16" width="4.8" height="3.4" rx="0.8" fill={GOLD} stroke={OUTLINE} strokeWidth="1.2" />
      <path
        d="M0 -29C-4 -23 -4.2 -19 -2.6 -16H2.6C4.2 -19 4 -23 0 -29Z"
        fill={BLACK_INK}
        stroke={OUTLINE}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * Accesorio de cada clase, en el lienzo de 100 × 120 de la mascota (con los brazos en reposo):
 * Copista, pincel pequeño; Escriba, rollo de papel; Grabador, cincel; Calígrafo, pincel grande y tintero;
 * Guardasellos, caja de sellos con cinta; Maestro Sellador, gorro de maestro con borla dorada. Aprendiz, nada.
 */
function AccessoryShapes({ cls }: { cls: number }) {
  switch (cls) {
    case 1:
      return <Brush cx={86} cy={70} rot={18} />;
    case 2:
      return (
        <g transform="rotate(-10 12 78)">
          <rect x="5" y="65" width="14" height="26" fill={PAPER} stroke={OUTLINE} strokeWidth="1.8" />
          <path d="M8.5 71.5h7M8.5 75.5h7M8.5 79.5h7M8.5 83.5h4" stroke="#9C8A72" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="3" y="61" width="18" height="5.5" rx="2.75" fill="#E8D3A8" stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="3" y="89.5" width="18" height="5.5" rx="2.75" fill="#E8D3A8" stroke={OUTLINE} strokeWidth="1.8" />
          <path d="M12 89.5v10M12 95l-3 5M12 95l3 5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>
      );
    case 3:
      return (
        <g transform="translate(86 72) rotate(24)">
          <rect x="-3.2" y="-6" width="6.4" height="17" rx="2.4" fill="#8C5A32" stroke={OUTLINE} strokeWidth="1.7" />
          <rect x="-3.6" y="-8" width="7.2" height="2.6" rx="1" fill="#C9D1D8" stroke={OUTLINE} strokeWidth="1.2" />
          <path d="M-1.8 -8V-22L0 -26L1.8 -22V-8Z" fill="#B8C2CB" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M0 -23V-10" stroke="#fff" strokeWidth="0.9" opacity="0.7" />
        </g>
      );
    case 4:
      return (
        <g>
          <Brush cx={87} cy={68} rot={16} scale={1.35} />
          <path
            d="M3 112V104Q3 99.5 7.5 99.5H16.5Q21 99.5 21 104V112Z"
            fill={BLACK_INK}
            stroke={OUTLINE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect x="8" y="95.5" width="8" height="4.5" rx="1" fill={BLACK_INK} stroke={OUTLINE} strokeWidth="1.6" />
          <path d="M6.5 104v4" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case 5:
      return (
        <g transform="rotate(-8 12 84)">
          <rect x="1" y="76" width="22" height="18" rx="2.5" fill="#A0622D" stroke={OUTLINE} strokeWidth="1.8" />
          <rect x="0" y="73" width="24" height="5.5" rx="2" fill="#B8753A" stroke={OUTLINE} strokeWidth="1.8" />
          <path d="M12 73V94M1 85H23" stroke={INK} strokeWidth="2.6" />
          <path
            d="M12 73q-6 -6 -7 -1q1 3 7 1q6 -6 7 -1q-1 3 -7 1z"
            fill={INK}
            stroke={OUTLINE}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      );
    case 6:
      return (
        <g transform="translate(0 1.5) rotate(-7 50 12)">
          <path d="M35 18V10.5H65V18Q50 13.5 35 18Z" fill={BLACK_INK} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 -1L80 7L50 15L20 7Z" fill="#1F1A17" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 7Q66 7 73 9V22" fill="none" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M71 21h4l1 8h-6z" fill={GOLD} stroke="#9C7420" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="50" cy="7" r="2.2" fill={GOLD} stroke="#9C7420" strokeWidth="1" />
        </g>
      );
    default:
      return null;
  }
}

/**
 * Solo el accesorio de una clase, en un SVG del mismo tamaño que la mascota: se pone encima de ella
 * (posición absoluta) para animarlo por separado, como en la subida de clase.
 */
export function MascotAccessory({ cls, size = 104, className }: { cls: number; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 120" width={size} height={size * 1.2} aria-hidden className={cn('overflow-visible', className)}>
      <AccessoryShapes cls={cls} />
    </svg>
  );
}
