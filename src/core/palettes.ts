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
  group: 'zh' | 'pt' | 'de' | 'en' | 'fr' | null;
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

/** oscuro teñido: fondo, tarjetas y líneas con el tono `h` (para que cada paleta tenga su noche) */
function deep(h: number, c: number): Pick<Tones, 'bg' | 'surface' | 'sunken' | 'line'> {
  const f = (x: number) => +x.toFixed(3);
  return {
    bg: `oklch(0.175 ${f(c)} ${h})`,
    surface: `oklch(0.225 ${f(c * 1.2)} ${h})`,
    sunken: `oklch(0.198 ${f(c * 1.1)} ${h})`,
    line: `oklch(0.325 ${f(c * 1.3)} ${h})`,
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
  // ---------- identidad ----------
  // la de la marca y la que viene por defecto: papel, tinta, verde y bermellón (los --hk-* del perfil)
  {
    id: 'seki',
    name: 'Tinta y sello',
    native: 'Seki',
    group: null,
    description: 'La identidad de Seki: papel, tinta, verde y el bermellón del sello.',
    light: {
      bg: 'oklch(0.962 0.014 85)',
      surface: 'oklch(0.994 0.007 89)',
      sunken: 'oklch(0.927 0.023 85)',
      line: 'oklch(0.888 0.026 85)',
      ink: 'oklch(0.232 0.006 78)',
      ink2: 'oklch(0.392 0.016 82)',
      ink3: 'oklch(0.489 0.019 79)',
      accent: 'oklch(0.478 0.083 157)',
      accentInk: 'oklch(0.994 0.007 89)',
      secondary: 'oklch(0.587 0.191 31)',
    },
    dark: {
      bg: 'oklch(0.202 0.006 122)',
      surface: 'oklch(0.241 0.008 118)',
      sunken: 'oklch(0.220 0.008 118)',
      line: 'oklch(0.329 0.012 120)',
      ink: 'oklch(0.941 0.013 87)',
      ink2: 'oklch(0.812 0.016 86)',
      ink3: 'oklch(0.710 0.017 86)',
      accent: 'oklch(0.713 0.098 157)',
      accentInk: 'oklch(0.204 0.022 158)',
      secondary: 'oklch(0.646 0.184 31)',
    },
  },
  // el tercer tema de la identidad, junto a papel y tinta: noche de bosque, musgo y corteza
  {
    id: 'bosque',
    name: 'Bosque',
    native: 'Seki',
    group: null,
    description: 'Verde oscuro de bosque, musgo y corteza.',
    light: {
      bg: 'oklch(0.955 0.02 140)',
      surface: 'oklch(0.99 0.009 135)',
      sunken: 'oklch(0.922 0.028 142)',
      line: 'oklch(0.872 0.034 145)',
      ink: 'oklch(0.225 0.03 158)',
      ink2: 'oklch(0.385 0.035 157)',
      ink3: 'oklch(0.475 0.035 155)',
      accent: 'oklch(0.42 0.085 156)',
      accentInk: 'oklch(0.99 0.009 135)',
      secondary: 'oklch(0.56 0.105 52)',
    },
    dark: {
      bg: 'oklch(0.225 0.036 160)',
      surface: 'oklch(0.272 0.043 160)',
      sunken: 'oklch(0.248 0.039 160)',
      line: 'oklch(0.37 0.05 158)',
      ink: 'oklch(0.955 0.017 115)',
      ink2: 'oklch(0.84 0.03 132)',
      ink3: 'oklch(0.745 0.035 140)',
      accent: 'oklch(0.8 0.115 145)',
      accentInk: 'oklch(0.21 0.04 158)',
      secondary: 'oklch(0.735 0.105 58)',
    },
  },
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
      secondary: 'oklch(0.645 0.077 11.9)',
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
      secondary: 'oklch(0.655 0.12 5)',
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
      secondary: 'oklch(0.65 0.14 50)',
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
  palette(
    {
      id: 'ciudad-prohibida',
      name: 'Ciudad Prohibida',
      native: '紫禁城',
      group: 'zh',
      description: 'Laca roja de los muros y el verde azulado de los aleros.',
    },
    neutrals(30, 2.2, 20),
    { accent: 'oklch(0.48 0.17 28)', secondary: 'oklch(0.55 0.09 190)', edge: 'oklch(0.55 0.09 190 / 0.4)' },
    { accent: 'oklch(0.72 0.14 30)', secondary: 'oklch(0.74 0.09 188)', edge: 'oklch(0.74 0.09 188 / 0.34)', ...deep(25, 0.03) },
  ),
  palette(
    { id: 'oolong', name: 'Té oolong', native: '乌龙茶', group: 'zh', description: 'Té tostado en tazas de celadón.' },
    neutrals(75, 2.4, 55),
    { accent: 'oklch(0.42 0.07 55)', secondary: 'oklch(0.58 0.08 160)', edge: 'oklch(0.58 0.08 160 / 0.4)' },
    { accent: 'oklch(0.76 0.08 65)', secondary: 'oklch(0.74 0.08 160)', edge: 'oklch(0.74 0.08 160 / 0.34)', ...deep(55, 0.025) },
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
    { accent: 'oklch(0.49 0.13 155)', secondary: 'oklch(0.64 0.14 80)' },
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
    { accent: 'oklch(0.46 0.13 250)', secondary: 'oklch(0.65 0.13 40)' },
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
    { accent: 'oklch(0.5 0.09 205)', secondary: 'oklch(0.655 0.14 40)' },
    {
      accent: 'oklch(0.78 0.1 200)',
      secondary: 'oklch(0.75 0.13 40)',
      bg: 'oklch(0.165 0.014 215)',
      surface: 'oklch(0.212 0.018 215)',
      sunken: 'oklch(0.188 0.016 215)',
      line: 'oklch(0.305 0.022 215)',
    },
  ),
  palette(
    { id: 'amazonia', name: 'Amazonia', native: 'Amazônia', group: 'pt', description: 'Selva profunda y el azul del guacamayo.' },
    neutrals(145, 2.2, 155),
    { accent: 'oklch(0.42 0.09 152)', secondary: 'oklch(0.52 0.14 248)', edge: 'oklch(0.52 0.14 248 / 0.4)' },
    {
      accent: 'oklch(0.76 0.11 152)',
      secondary: 'oklch(0.72 0.11 245)',
      edge: 'oklch(0.72 0.11 245 / 0.34)',
      ...deep(155, 0.03),
    },
  ),
  palette(
    {
      id: 'carnaval',
      name: 'Carnaval',
      native: 'Carnaval',
      group: 'pt',
      description: 'Plumas magenta y turquesa del sambódromo.',
    },
    neutrals(340, 2.2, 340),
    { accent: 'oklch(0.5 0.2 340)', secondary: 'oklch(0.58 0.1 195)', edge: 'oklch(0.58 0.1 195 / 0.4)' },
    { accent: 'oklch(0.74 0.15 340)', secondary: 'oklch(0.76 0.1 195)', edge: 'oklch(0.76 0.1 195 / 0.34)', ...deep(330, 0.035) },
  ),
  palette(
    {
      id: 'douro',
      name: 'Duero',
      native: 'Douro',
      group: 'pt',
      description: 'Barricas de roble del vino de Oporto y el río Duero.',
    },
    neutrals(65, 2.2, 50),
    { accent: 'oklch(0.44 0.08 55)', secondary: 'oklch(0.57 0.08 205)', edge: 'oklch(0.57 0.08 205 / 0.4)' },
    { accent: 'oklch(0.76 0.08 60)', secondary: 'oklch(0.74 0.08 205)', edge: 'oklch(0.74 0.08 205 / 0.34)', ...deep(50, 0.025) },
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
    { accent: 'oklch(0.286 0.081 10.1)', secondary: 'oklch(0.65 0.077 11.9)', ink: 'oklch(0.199 0.021 2.7)' },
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
    { accent: 'oklch(0.47 0.17 262)', secondary: 'oklch(0.64 0.14 80)' },
    { accent: 'oklch(0.75 0.13 262)', secondary: 'oklch(0.87 0.16 95)' },
  ),
  palette(
    { id: 'schwarzwald', name: 'Selva Negra', native: 'Schwarzwald', group: 'de', description: 'Abetos, musgo y cerezas.' },
    neutrals(125, 0.9, 150),
    { accent: 'oklch(0.45 0.08 158)', secondary: 'oklch(0.58 0.16 15)' },
    { accent: 'oklch(0.76 0.1 155)', secondary: 'oklch(0.68 0.15 15)' },
  ),
  palette(
    {
      id: 'hamburgo',
      name: 'Hamburgo',
      native: 'Speicherstadt',
      group: 'de',
      description: 'Ladrillo de los almacenes del puerto y techos de cobre verde.',
    },
    neutrals(40, 2, 30),
    { accent: 'oklch(0.46 0.13 32)', secondary: 'oklch(0.58 0.08 178)', edge: 'oklch(0.58 0.08 178 / 0.4)' },
    { accent: 'oklch(0.72 0.12 34)', secondary: 'oklch(0.75 0.08 178)', edge: 'oklch(0.75 0.08 178 / 0.34)', ...deep(30, 0.028) },
  ),
  palette(
    {
      id: 'baviera',
      name: 'Baviera',
      native: 'Bayern',
      group: 'de',
      description: 'Cielo azul y blanco de Baviera y prados de los Alpes.',
    },
    neutrals(235, 2, 245),
    { accent: 'oklch(0.48 0.13 242)', secondary: 'oklch(0.57 0.11 145)', edge: 'oklch(0.57 0.11 145 / 0.4)' },
    { accent: 'oklch(0.76 0.1 240)', secondary: 'oklch(0.74 0.1 145)', edge: 'oklch(0.74 0.1 145 / 0.34)', ...deep(245, 0.035) },
  ),
  palette(
    { id: 'rin', name: 'Valle del Rin', native: 'Rheintal', group: 'de', description: 'Pizarra de las laderas y uva riesling.' },
    neutrals(115, 1.6, 260),
    { accent: 'oklch(0.38 0.035 262)', secondary: 'oklch(0.58 0.11 125)', edge: 'oklch(0.58 0.11 125 / 0.4)' },
    { accent: 'oklch(0.8 0.035 255)', secondary: 'oklch(0.74 0.1 125)', edge: 'oklch(0.74 0.1 125 / 0.34)', ...deep(260, 0.02) },
  ),
  // ---------- inglés ----------
  palette(
    {
      id: 'londres',
      name: 'Londres',
      native: 'London',
      group: 'en',
      description: 'Rojo de los buzones y los buses, con el azul del metro.',
    },
    neutrals(75, 2.2, 260),
    { accent: 'oklch(0.5 0.19 27)', secondary: 'oklch(0.5 0.15 262)', edge: 'oklch(0.5 0.15 262 / 0.4)' },
    { accent: 'oklch(0.72 0.15 27)', secondary: 'oklch(0.72 0.11 258)', edge: 'oklch(0.72 0.11 258 / 0.34)', ...deep(262, 0.03) },
  ),
  palette(
    {
      id: 'oxbridge',
      name: 'Oxford y Cambridge',
      native: 'Oxbridge',
      group: 'en',
      description: 'Azul Oxford profundo con el azul claro de Cambridge.',
    },
    neutrals(85, 2.6, 262),
    { accent: 'oklch(0.36 0.1 264)', secondary: 'oklch(0.6 0.08 200)', edge: 'oklch(0.6 0.08 200 / 0.4)' },
    {
      accent: 'oklch(0.76 0.09 255)',
      secondary: 'oklch(0.76 0.08 195)',
      edge: 'oklch(0.76 0.08 195 / 0.34)',
      ...deep(262, 0.035),
    },
  ),
  palette(
    {
      id: 'highlands',
      name: 'Tierras Altas',
      native: 'Highlands',
      group: 'en',
      description: 'Verde de los valles escoceses y el morado del brezo.',
    },
    neutrals(140, 2.4, 160),
    { accent: 'oklch(0.43 0.08 162)', secondary: 'oklch(0.56 0.13 322)', edge: 'oklch(0.56 0.13 322 / 0.4)' },
    {
      accent: 'oklch(0.76 0.09 160)',
      secondary: 'oklch(0.72 0.11 322)',
      edge: 'oklch(0.72 0.11 322 / 0.34)',
      ...deep(160, 0.03),
    },
  ),
  palette(
    {
      id: 'lavanda',
      name: 'Lavanda inglesa',
      native: 'Cotswolds',
      group: 'en',
      description: 'Campos de lavanda, salvia y piedra color miel.',
    },
    neutrals(300, 2.4, 290),
    { accent: 'oklch(0.47 0.13 295)', secondary: 'oklch(0.58 0.08 140)', edge: 'oklch(0.58 0.08 140 / 0.4)' },
    {
      accent: 'oklch(0.76 0.11 295)',
      secondary: 'oklch(0.74 0.08 140)',
      edge: 'oklch(0.74 0.08 140 / 0.34)',
      ...deep(295, 0.035),
    },
  ),
  palette(
    {
      id: 'americana',
      name: 'Denim',
      native: 'Americana',
      group: 'en',
      description: 'Índigo de los jeans con el rojo de la bandana.',
    },
    neutrals(250, 2.2, 255),
    { accent: 'oklch(0.42 0.11 258)', secondary: 'oklch(0.56 0.17 25)', edge: 'oklch(0.56 0.17 25 / 0.4)' },
    { accent: 'oklch(0.76 0.1 255)', secondary: 'oklch(0.7 0.15 25)', edge: 'oklch(0.7 0.15 25 / 0.34)', ...deep(255, 0.035) },
  ),
  palette(
    {
      id: 'nueva-york',
      name: 'Nueva York',
      native: 'New York',
      group: 'en',
      description: 'El cobre verde de la Estatua de la Libertad y el cobre vivo.',
    },
    neutrals(60, 2.4, 190),
    { accent: 'oklch(0.45 0.075 185)', secondary: 'oklch(0.6 0.13 45)', edge: 'oklch(0.6 0.13 45 / 0.4)' },
    { accent: 'oklch(0.77 0.08 182)', secondary: 'oklch(0.72 0.12 45)', edge: 'oklch(0.72 0.12 45 / 0.34)', ...deep(185, 0.028) },
  ),
  // ---------- francés ----------
  palette(
    {
      id: 'provenza',
      name: 'Provenza',
      native: 'Provence',
      group: 'fr',
      description: 'Ocre rojo de Roussillon y campos de lavanda.',
    },
    neutrals(70, 2.6, 40),
    { accent: 'oklch(0.48 0.13 40)', secondary: 'oklch(0.58 0.12 300)', edge: 'oklch(0.58 0.12 300 / 0.4)' },
    { accent: 'oklch(0.75 0.11 45)', secondary: 'oklch(0.74 0.1 300)', edge: 'oklch(0.74 0.1 300 / 0.34)', ...deep(40, 0.03) },
  ),
  palette(
    {
      id: 'macaron',
      name: 'Macaron',
      native: 'Pâtisserie',
      group: 'fr',
      description: 'Frambuesa y pistacho, como en una vitrina de París.',
    },
    neutrals(350, 2.6, 355),
    { accent: 'oklch(0.5 0.16 355)', secondary: 'oklch(0.6 0.11 130)', edge: 'oklch(0.6 0.11 130 / 0.4)' },
    {
      accent: 'oklch(0.76 0.12 355)',
      secondary: 'oklch(0.76 0.11 130)',
      edge: 'oklch(0.76 0.11 130 / 0.34)',
      ...deep(355, 0.03),
    },
  ),
  palette(
    {
      id: 'burdeos',
      name: 'Burdeos',
      native: 'Bordeaux',
      group: 'fr',
      description: 'Vino tinto de Burdeos y hojas de la viña.',
    },
    neutrals(30, 2.2, 15),
    { accent: 'oklch(0.38 0.12 8)', secondary: 'oklch(0.58 0.09 135)', edge: 'oklch(0.58 0.09 135 / 0.4)' },
    { accent: 'oklch(0.72 0.11 8)', secondary: 'oklch(0.72 0.09 135)', edge: 'oklch(0.72 0.09 135 / 0.34)', ...deep(10, 0.035) },
  ),
  palette(
    {
      id: 'tejados-paris',
      name: 'Tejados de París',
      native: 'Toits de Paris',
      group: 'fr',
      description: 'Zinc gris azulado de los techos y chimeneas de terracota.',
    },
    neutrals(240, 2, 250),
    { accent: 'oklch(0.42 0.045 250)', secondary: 'oklch(0.6 0.13 40)', edge: 'oklch(0.6 0.13 40 / 0.4)' },
    { accent: 'oklch(0.8 0.04 245)', secondary: 'oklch(0.72 0.12 42)', edge: 'oklch(0.72 0.12 42 / 0.34)', ...deep(250, 0.026) },
  ),
  palette(
    {
      id: 'costa-azul',
      name: 'Costa Azul',
      native: "Côte d'Azur",
      group: 'fr',
      description: 'Mar azul del Mediterráneo y buganvillas.',
    },
    neutrals(220, 2.6, 245),
    { accent: 'oklch(0.47 0.13 240)', secondary: 'oklch(0.57 0.18 345)', edge: 'oklch(0.57 0.18 345 / 0.4)' },
    {
      accent: 'oklch(0.77 0.1 235)',
      secondary: 'oklch(0.72 0.15 345)',
      edge: 'oklch(0.72 0.15 345 / 0.34)',
      ...deep(235, 0.035),
    },
  ),
  palette(
    {
      id: 'mariniere',
      name: 'Marinera',
      native: 'Marinière',
      group: 'fr',
      description: 'Rayas azul marino de Bretaña con un rojo coral.',
    },
    neutrals(250, 1.8, 262),
    { accent: 'oklch(0.36 0.09 262)', secondary: 'oklch(0.6 0.17 30)', edge: 'oklch(0.6 0.17 30 / 0.4)' },
    { accent: 'oklch(0.77 0.08 258)', secondary: 'oklch(0.72 0.14 30)', edge: 'oklch(0.72 0.14 30 / 0.34)', ...deep(262, 0.03) },
  ),
];

export const PALETTE_GROUPS: { id: Palette['group']; title: string }[] = [
  { id: 'zh', title: 'Chino' },
  { id: 'pt', title: 'Portugués' },
  { id: 'de', title: 'Alemán' },
  { id: 'en', title: 'Inglés' },
  { id: 'fr', title: 'Francés' },
];

export const AUTO_PALETTE = 'auto';
/** la paleta con la que empieza un perfil nuevo (en modo claro) */
export const DEFAULT_PALETTE = 'seki';
/** la paleta del tema Bosque, que se elige como un tema más en Ajustes */
export const FOREST_PALETTE = 'bosque';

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
