import { RANKS } from '@/core/gamification/ranks';
import { cn } from '@/components/ui/cn';

/** tinta y contorno de los accesorios, los mismos de la ilustración */
const INK = '#C9503B';
const OUTLINE = '#4A2F1E';

const clampRank = (rank: number) => Math.max(0, Math.min(rank, RANKS.length - 1));
const ASSET = (name: string) => `${import.meta.env.BASE_URL}hanko/${name}.webp`;
/**
 * Capas de la mascota ilustrada con el material de un rango (las genera scripts/mascota/tenir.py):
 * cuerpo y pies por separado (para sellar), la pose de celebración y una miniatura.
 */
export const mascotBody = (rank: number) => ASSET(`mascot-body-${clampRank(rank)}`);
export const mascotFeet = (rank: number) => ASSET(`mascot-feet-${clampRank(rank)}`);
export const mascotHappy = (rank: number) => ASSET(`mascot-happy-${clampRank(rank)}`);
const mascotMini = (rank: number) => ASSET(`mascot-${clampRank(rank)}-s`);

interface Props {
  /** índice del material (0 = Madera … 6 = Jade) */
  rank: number;
  /** ancho en px (el alto es 1,2 veces) */
  size?: number;
  /** silueta punteada de un rango que aún no tienes */
  ghost?: boolean;
  /** clase (0 = Aprendiz … 6 = Maestro Sellador): cada una lleva su accesorio; sin valor, ninguno */
  cls?: number;
  className?: string;
}

/**
 * La mascota: un sello con vida, con pañoleta verde y la base manchada de tinta roja. Es la misma ilustración
 * del pacto y del ascenso, con el cuerpo del color del material del rango. Lienzo de 100 × 120; los accesorios
 * de clase van dibujados encima.
 */
export function Mascot({ rank, size = 104, ghost = false, cls, className }: Props) {
  const m = RANKS[clampRank(rank)];
  const h = size * 1.2;

  if (ghost) {
    return (
      <svg viewBox="0 0 100 120" width={size} height={h} aria-hidden className={className}>
        <path
          d="M20 24Q22 8 50 8T80 24L82 92Q80 102 66 104H34Q20 102 18 92Z"
          fill="none"
          stroke="var(--hk-ghost)"
          strokeWidth="3"
          strokeDasharray="6 6"
          strokeLinejoin="round"
        />
        <path d="M34 106v7M66 106v7" stroke="var(--hk-ghost)" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
      </svg>
    );
  }

  // la ilustración mide 510 × 600: a la escala del lienzo sobresale 1 a cada lado
  const art = { x: -1, y: 0, width: 102, height: 120 };
  return (
    <svg
      viewBox="0 0 100 120"
      width={size}
      height={h}
      role="img"
      aria-label={`Mascota de ${m.es.toLowerCase()}${cls && ACCESSORY_NAMES[cls] ? ` con ${ACCESSORY_NAMES[cls]}` : ''}`}
      className={cn('overflow-visible', className)}
    >
      <ellipse cx="50" cy="114" rx="30" ry="3.6" fill={OUTLINE} opacity="0.2" />
      {size < 48 ? (
        <image href={mascotMini(rank)} {...art} />
      ) : (
        <>
          <image href={mascotFeet(rank)} {...art} />
          <image href={mascotBody(rank)} {...art} />
        </>
      )}
      {cls !== undefined && <AccessoryShapes cls={cls} />}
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
        <g transform="translate(-7.5 -4.5) rotate(-6 50 12) scale(1.15)">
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
