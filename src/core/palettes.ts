/**
 * Paletas de color. Cada una cambia los neutros (fondo, tarjetas, líneas, texto) y el acento,
 * en claro y en oscuro. Están agrupadas por el idioma que evocan, pero cualquiera sirve con
 * cualquier idioma. "auto" conserva el aspecto de siempre: neutros fríos y el acento del idioma.
 *
 * Para agregar una paleta: añádela a PALETTES. `src/core/palettes.test.ts` comprueba que
 * cumpla el contraste WCAG (texto 4.5:1) en claro y en oscuro.
 */
import { oklchToHex } from './color';

export interface Tones {
  bg: string;
  surface: string;
  sunken: string;
  line: string;
  ink: string;
  ink2: string;
  ink3: string;
  /** botones y texto destacado */
  accent: string;
  /** texto sobre el acento */
  accentInk: string;
  /** color de los detalles: meta cumplida, racha, pestaña activa y filete bajo los títulos */
  secondary: string;
  /** filo de las tarjetas (las paletas chinas lo llevan en oro) */
  edge?: string;
}

export interface Palette {
  id: string;
  name: string;
  /** nombre en el idioma que evoca */
  native: string;
  /** idioma con el que se agrupa (null = general) */
  group: 'zh' | 'pt' | 'de' | null;
  description: string;
  light: Tones;
  dark: Tones;
}

/** neutros por defecto (los mismos de src/styles/index.css) */
export const BASE_TONES: { light: Omit<Tones, 'accent' | 'secondary'>; dark: Omit<Tones, 'accent' | 'secondary'> } = {
  light: {
    bg: 'oklch(0.972 0.004 255)',
    surface: 'oklch(0.995 0.002 255)',
    sunken: 'oklch(0.948 0.006 255)',
    line: 'oklch(0.9 0.007 255)',
    ink: 'oklch(0.21 0.016 262)',
    ink2: 'oklch(0.43 0.016 262)',
    ink3: 'oklch(0.53 0.014 262)',
    accentInk: 'oklch(0.99 0.003 255)',
  },
  dark: {
    bg: 'oklch(0.165 0.009 262)',
    surface: 'oklch(0.21 0.011 262)',
    sunken: 'oklch(0.185 0.01 262)',
    line: 'oklch(0.3 0.012 262)',
    ink: 'oklch(0.96 0.004 262)',
    ink2: 'oklch(0.78 0.01 262)',
    ink3: 'oklch(0.68 0.01 262)',
    accentInk: 'oklch(0.17 0.01 262)',
  },
};

/** neutros con un tinte: `h` es el tono, `k` cuánto se nota (1 = normal) */
function neutrals(
  h: number,
  k = 1,
  inkHue = h,
): { light: Omit<Tones, 'accent' | 'secondary'>; dark: Omit<Tones, 'accent' | 'secondary'> } {
  const c = (x: number) => +(x * k).toFixed(3);
  return {
    light: {
      bg: `oklch(0.968 ${c(0.012)} ${h})`,
      surface: `oklch(0.993 ${c(0.005)} ${h})`,
      sunken: `oklch(0.942 ${c(0.016)} ${h})`,
      line: `oklch(0.885 ${c(0.02)} ${h})`,
      ink: `oklch(0.22 ${c(0.02)} ${inkHue})`,
      ink2: `oklch(0.42 ${c(0.022)} ${inkHue})`,
      ink3: `oklch(0.51 ${c(0.022)} ${inkHue})`,
      accentInk: `oklch(0.99 0.004 ${h})`,
    },
    dark: {
      bg: `oklch(0.165 ${c(0.012)} ${h})`,
      surface: `oklch(0.212 ${c(0.016)} ${h})`,
      sunken: `oklch(0.188 ${c(0.014)} ${h})`,
      line: `oklch(0.305 ${c(0.02)} ${h})`,
      ink: `oklch(0.955 ${c(0.008)} ${inkHue})`,
      ink2: `oklch(0.79 ${c(0.016)} ${inkHue})`,
      ink3: `oklch(0.69 ${c(0.016)} ${inkHue})`,
      accentInk: `oklch(0.17 0.012 ${h})`,
    },
  };
}

function palette(
  base: Omit<Palette, 'light' | 'dark'>,
  n: ReturnType<typeof neutrals>,
  light: Pick<Tones, 'accent' | 'secondary'> & Partial<Tones>,
  dark: Pick<Tones, 'accent' | 'secondary'> & Partial<Tones>,
): Palette {
  return { ...base, light: { ...n.light, ...light }, dark: { ...n.dark, ...dark } };
}

export const PALETTES: Palette[] = [
  // ---------- chino ----------
  palette(
    {
      id: 'bermellon',
      name: 'Vino y rosa viejo',
      native: '酒红',
      group: 'zh',
      description: 'Vino, borgoña y rosa viejo sobre rubor pálido.',
    },
    neutrals(10, 0.85, 5),
    {
      accent: 'oklch(0.373 0.119 15.3)',
      secondary: 'oklch(0.675 0.077 11.9)',
      ink: 'oklch(0.199 0.021 2.7)',
      line: 'oklch(0.88 0.03 10)',
      edge: 'oklch(0.675 0.077 12 / 0.45)',
    },
    {
      accent: 'oklch(0.72 0.11 10)',
      secondary: 'oklch(0.7 0.08 12)',
      bg: 'oklch(0.17 0.02 5)',
      surface: 'oklch(0.22 0.026 8)',
      sunken: 'oklch(0.195 0.022 6)',
      line: 'oklch(0.33 0.035 10)',
      edge: 'oklch(0.68 0.08 12 / 0.38)',
    },
  ),
  palette(
    { id: 'jade', name: 'Jade imperial', native: '翡翠', group: 'zh', description: 'Verde jade con rosa de loto.' },
    neutrals(165, 1.1),
    {
      accent: 'oklch(0.49 0.1 165)',
      secondary: 'oklch(0.74 0.12 5)',
      line: 'oklch(0.875 0.022 20)',
      edge: 'oklch(0.74 0.12 5 / 0.45)',
    },
    {
      accent: 'oklch(0.77 0.12 165)',
      secondary: 'oklch(0.76 0.11 5)',
      line: 'oklch(0.32 0.03 10)',
      edge: 'oklch(0.72 0.11 5 / 0.38)',
    },
  ),
  palette(
    { id: 'tinta', name: 'Tinta y papel', native: '水墨', group: 'zh', description: 'Tinta negra, papel xuan y un sello rojo.' },
    neutrals(85, 0.7, 60),
    {
      accent: 'oklch(0.3 0.012 60)',
      secondary: 'oklch(0.58 0.19 30)',
      line: 'oklch(0.865 0.02 40)',
      edge: 'oklch(0.58 0.19 30 / 0.35)',
    },
    {
      accent: 'oklch(0.9 0.012 85)',
      secondary: 'oklch(0.7 0.15 32)',
      accentInk: 'oklch(0.18 0.01 60)',
      line: 'oklch(0.32 0.025 35)',
      edge: 'oklch(0.7 0.15 32 / 0.32)',
    },
  ),
  palette(
    {
      id: 'porcelana',
      name: 'Porcelana azul',
      native: '青花',
      group: 'zh',
      description: 'Azul cobalto con esmalte de caqui.',
    },
    neutrals(250, 0.8),
    {
      accent: 'oklch(0.45 0.15 262)',
      secondary: 'oklch(0.72 0.14 50)',
      line: 'oklch(0.88 0.018 60)',
      edge: 'oklch(0.72 0.14 50 / 0.42)',
    },
    {
      accent: 'oklch(0.75 0.12 258)',
      secondary: 'oklch(0.74 0.13 52)',
      line: 'oklch(0.32 0.025 55)',
      edge: 'oklch(0.72 0.13 52 / 0.36)',
    },
  ),
  // ---------- portugués ----------
  palette(
    {
      id: 'verde-amarelo',
      name: 'Verde-amarelo',
      native: 'Brasil',
      group: 'pt',
      description: 'El verde y el amarillo de la bandera.',
    },
    neutrals(130, 0.9),
    { accent: 'oklch(0.49 0.13 155)', secondary: 'oklch(0.86 0.17 98)' },
    { accent: 'oklch(0.77 0.15 152)', secondary: 'oklch(0.87 0.16 98)' },
  ),
  palette(
    {
      id: 'azulejo',
      name: 'Azulejo',
      native: 'Lisboa',
      group: 'pt',
      description: 'Azul de los azulejos, cal y tejas de terracota.',
    },
    neutrals(90, 0.8, 250),
    { accent: 'oklch(0.46 0.13 250)', secondary: 'oklch(0.66 0.13 40)' },
    {
      accent: 'oklch(0.75 0.11 245)',
      secondary: 'oklch(0.7 0.12 40)',
      bg: 'oklch(0.165 0.012 250)',
      surface: 'oklch(0.212 0.016 250)',
      sunken: 'oklch(0.188 0.014 250)',
      line: 'oklch(0.305 0.02 250)',
    },
  ),
  palette(
    { id: 'ipanema', name: 'Ipanema', native: 'Praia', group: 'pt', description: 'Mar turquesa, arena y atardecer coral.' },
    neutrals(80, 1.2, 210),
    { accent: 'oklch(0.5 0.09 205)', secondary: 'oklch(0.74 0.14 40)' },
    {
      accent: 'oklch(0.78 0.1 200)',
      secondary: 'oklch(0.75 0.13 40)',
      bg: 'oklch(0.165 0.014 215)',
      surface: 'oklch(0.212 0.018 215)',
      sunken: 'oklch(0.188 0.016 215)',
      line: 'oklch(0.305 0.022 215)',
    },
  ),
  // ---------- alemán ----------
  palette(
    {
      id: 'schwarz-rot-gold',
      name: 'Negro y borgoña',
      native: 'Schwarz-Weinrot',
      group: 'de',
      description: 'Carbón, borgoña profundo y rosa viejo.',
    },
    neutrals(5, 0.45, 5),
    { accent: 'oklch(0.286 0.081 10.1)', secondary: 'oklch(0.675 0.077 11.9)', ink: 'oklch(0.199 0.021 2.7)' },
    {
      accent: 'oklch(0.7 0.1 8)',
      secondary: 'oklch(0.68 0.075 12)',
      bg: 'oklch(0.16 0.008 5)',
      surface: 'oklch(0.205 0.011 5)',
      sunken: 'oklch(0.182 0.009 5)',
      line: 'oklch(0.3 0.014 5)',
    },
  ),
  palette(
    { id: 'bauhaus', name: 'Bauhaus', native: 'Bauhaus', group: 'de', description: 'Azul primario, amarillo y blanco roto.' },
    neutrals(95, 0.5, 265),
    { accent: 'oklch(0.47 0.17 262)', secondary: 'oklch(0.87 0.17 95)' },
    { accent: 'oklch(0.75 0.13 262)', secondary: 'oklch(0.87 0.16 95)' },
  ),
  palette(
    { id: 'schwarzwald', name: 'Selva Negra', native: 'Schwarzwald', group: 'de', description: 'Abetos, musgo y cerezas.' },
    neutrals(125, 0.9, 150),
    { accent: 'oklch(0.45 0.08 158)', secondary: 'oklch(0.58 0.16 15)' },
    { accent: 'oklch(0.76 0.1 155)', secondary: 'oklch(0.68 0.15 15)' },
  ),
];

export const PALETTE_GROUPS: { id: Palette['group']; title: string }[] = [
  { id: 'zh', title: 'Chino' },
  { id: 'pt', title: 'Portugués' },
  { id: 'de', title: 'Alemán' },
];

export const AUTO_PALETTE = 'auto';

export function getPalette(id: string | undefined): Palette | undefined {
  return id && id !== AUTO_PALETTE ? PALETTES.find((p) => p.id === id) : undefined;
}

/** variables CSS que aplica una paleta: --pl-* (claro) y --pd-* (oscuro) */
export function paletteVars(p: Palette): Record<string, string> {
  const out: Record<string, string> = {};
  const keys: [keyof Tones, string][] = [
    ['bg', 'bg'],
    ['surface', 'surface'],
    ['sunken', 'sunken'],
    ['line', 'line'],
    ['ink', 'ink'],
    ['ink2', 'ink-2'],
    ['ink3', 'ink-3'],
    ['accentInk', 'accent-ink'],
  ];
  for (const [k, name] of keys) {
    out[`--pl-${name}`] = p.light[k] as string;
    out[`--pd-${name}`] = p.dark[k] as string;
  }
  if (p.light.edge) out['--pl-card-edge'] = p.light.edge;
  if (p.dark.edge) out['--pd-card-edge'] = p.dark.edge;
  out['--accent-light'] = p.light.accent;
  out['--accent-dark'] = p.dark.accent;
  out['--secondary'] = p.light.secondary;
  out['--secondary-dark'] = p.dark.secondary;
  // detalles en el color secundario (con "auto" se quedan los de siempre)
  out['--flame'] = 'var(--c-secondary)';
  out['--rule'] = 'var(--c-secondary)';
  out['--ring-track'] = 'color-mix(in oklab, var(--c-secondary) 32%, var(--c-sunken))';
  return out;
}

/** todas las variables que puede tocar una paleta (para limpiarlas al volver a "auto") */
export const PALETTE_VAR_NAMES = [...new Set(PALETTES.flatMap((p) => Object.keys(paletteVars(p))))];

/** color de la barra del navegador para la paleta (o los neutros por defecto) */
export function themeColor(p: Palette | undefined, dark: boolean): string {
  const tones = p ? (dark ? p.dark : p.light) : dark ? BASE_TONES.dark : BASE_TONES.light;
  return oklchToHex(tones.bg);
}
