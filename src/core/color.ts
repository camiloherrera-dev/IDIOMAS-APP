/**
 * Utilidades de color OKLCH (sin dependencias): pasar a sRGB/hex, mezclar en Oklab y medir
 * contraste WCAG. Las usan las paletas (color de la barra del navegador) y sus pruebas.
 */

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/** lee "oklch(0.5 0.12 250)" (también con "/ alfa", que se ignora) */
export function parseOklch(css: string): Oklch {
  const m = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(css);
  if (!m) throw new Error(`Color OKLCH inválido: ${css}`);
  return { l: Number(m[1]), c: Number(m[2]), h: Number(m[3]) };
}

type Vec3 = [number, number, number];

function toOklab({ l, c, h }: Oklch): Vec3 {
  const r = (h * Math.PI) / 180;
  return [l, c * Math.cos(r), c * Math.sin(r)];
}

/** Oklab → sRGB lineal (Björn Ottosson), recortado a [0, 1] */
function oklabToLinear([L, a, b]: Vec3): Vec3 {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const clip = (x: number) => Math.min(1, Math.max(0, x));
  return [
    clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

const encode = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

/** "#rrggbb" para <meta name="theme-color"> */
export function oklchToHex(css: string): string {
  const rgb = oklabToLinear(toOklab(parseOklch(css))).map((x) => Math.round(encode(x) * 255));
  return `#${rgb.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** luminancia relativa WCAG */
function luminanceOfLab(lab: Vec3): number {
  const [r, g, b] = oklabToLinear(lab);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** contraste WCAG entre dos colores OKLCH (o un color y una mezcla ya calculada) */
export function contrast(a: string | Vec3, b: string | Vec3): number {
  const lab = (x: string | Vec3) => (typeof x === 'string' ? toOklab(parseOklch(x)) : x);
  const la = luminanceOfLab(lab(a));
  const lb = luminanceOfLab(lab(b));
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** equivalente a color-mix(in oklab, a p%, b) */
export function mixOklab(a: string, b: string, p: number): Vec3 {
  const x = toOklab(parseOklch(a));
  const y = toOklab(parseOklch(b));
  return [0, 1, 2].map((i) => x[i] * p + y[i] * (1 - p)) as Vec3;
}
