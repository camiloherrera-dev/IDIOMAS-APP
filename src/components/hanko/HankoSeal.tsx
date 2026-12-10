/**
 * El sello de Hanko (logo): una burbuja con forma de sello y los glifos 語 · ü · ã · A, en tinta roja.
 * Es el mismo para todos los usuarios e idiomas. Lienzo de 100 × 100.
 */
export function HankoSeal({ size = 70, rotate = -10, className }: { size?: number; rotate?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label="Sello de Hanko"
      className={className}
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}
    >
      <path
        d="M18 8h64a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12H40L22 96V82h-4A12 12 0 0 1 6 70V20A12 12 0 0 1 18 8z"
        fill="var(--hk-surface, #FFFDF8)"
        stroke="var(--hk-seal, #D63F2C)"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <g
        fill="var(--hk-seal, #D63F2C)"
        fontFamily="'Noto Serif SC','Songti SC','Source Serif 4 Variable',serif"
        fontWeight="900"
        textAnchor="middle"
      >
        <text x="31" y="42" fontSize="27">
          語
        </text>
        <text x="69" y="42" fontSize="27">
          ü
        </text>
        <text x="31" y="73" fontSize="27">
          ã
        </text>
        <text x="69" y="73" fontSize="27">
          A
        </text>
      </g>
    </svg>
  );
}
