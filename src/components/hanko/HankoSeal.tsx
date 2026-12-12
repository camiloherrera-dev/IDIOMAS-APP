import { useId } from 'react';

/**
 * Trazos de la H de pincel. Lienzo de 256 × 256.
 * Los palos entran en ángulo arriba, se afinan y rematan con presión abajo;
 * el travesaño es una tilde que entra gruesa a la izquierda y sale afilada a la derecha.
 */
export const HANKO_STEMS = [
  'M68 76Q74 62 92 63Q106 64 106 76Q103 84 102 96L100 170Q100 182 106 190Q100 198 86 196Q74 194 76 182Q79 170 79 156L80 92Q80 84 68 76Z',
  'M148 74Q154 60 172 61Q186 62 186 74Q183 82 182 94L180 170Q180 182 186 190Q180 198 166 196Q154 194 156 182Q159 170 159 156L160 90Q160 82 148 74Z',
];
/** tilde de pincel del travesaño */
export const HANKO_TILDE =
  'M88 136Q86 124 98 120Q110 117 122 124Q132 130 140 131Q152 132 164 120Q170 116 172 118Q170 126 160 136Q148 147 134 145Q122 143 112 137Q104 133 98 140Q92 146 88 136Z';
/** vetas de papel de un pincel casi seco (飞白) */
export const HANKO_DRY_STREAKS = [
  { d: 'M90 150L89 182', w: 2.2 },
  { d: 'M95 160L94 186', w: 1.6 },
  { d: 'M170 148L169 182', w: 2.2 },
  { d: 'M175 162L174 186', w: 1.6 },
  { d: 'M140 136Q152 136 162 126', w: 1.8 },
  { d: 'M146 140Q156 138 164 130', w: 1.4 },
];

/**
 * El sello de Hanko (logo): un sello cuadrado en tinta roja, con un marco interior
 * y una H de pincel cuyo travesaño es una tilde. Es el mismo para todos los usuarios e idiomas.
 */
export function HankoSeal({
  size = 70,
  rotate = -10,
  rough = true,
  className,
  title = 'Sello de Hanko',
}: {
  size?: number;
  rotate?: number;
  /** borde irregular de sello estampado */
  rough?: boolean;
  className?: string;
  /** texto para lectores de pantalla; vacío = decorativo */
  title?: string;
}) {
  const id = useId().replace(/:/g, '');
  const seal = 'var(--hk-seal, #D63F2C)';
  const paper = 'var(--hk-surface, #FFFDF8)';
  const edge = rough && size >= 40;
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={className}
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}
    >
      {edge && (
        <defs>
          <filter id={`hk-edge-${id}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="6" />
          </filter>
        </defs>
      )}
      <g filter={edge ? `url(#hk-edge-${id})` : undefined}>
        <rect x="28" y="28" width="200" height="200" rx="30" fill={seal} />
        <rect x="44" y="44" width="168" height="168" rx="17" fill="none" stroke={paper} strokeWidth="4.5" />
      </g>
      <g fill={paper}>
        {HANKO_STEMS.map((d) => (
          <path key={d} d={d} />
        ))}
        <path d={HANKO_TILDE} />
      </g>
      {
        <g fill="none" stroke={seal} strokeLinecap="round">
          {HANKO_DRY_STREAKS.map((s) => (
            <path key={s.d} d={s.d} strokeWidth={s.w} />
          ))}
        </g>
      }
    </svg>
  );
}

/** logo horizontal: sello + «Hanko» en serif */
export function HankoLogo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ''}`}>
      <HankoSeal size={size} rotate={0} title="" rough={size >= 40} />
      <span className="font-hk-serif font-semibold tracking-tight" style={{ fontSize: size * 0.72, lineHeight: 1 }}>
        Hanko
      </span>
    </span>
  );
}
