import { DEFAULT_PALETTE, FOREST_PALETTE } from '@/core/palettes';
import type { Profile, ThemePref } from '@/db';

/** lo que se elige en Ajustes: Bosque es el modo oscuro con su propia paleta */
export type ThemeChoice = ThemePref | 'forest';

const BEFORE_KEY = 'seki-palette-before-forest';

export const themeChoice = (p: Pick<Profile, 'theme' | 'palette'>): ThemeChoice =>
  p.theme === 'dark' && p.palette === FOREST_PALETTE ? 'forest' : p.theme;

/** cambios del perfil al elegir un tema. Al salir de Bosque vuelve la paleta que había antes */
export function applyTheme(choice: ThemeChoice, p: Pick<Profile, 'theme' | 'palette'>): Partial<Profile> {
  if (choice === 'forest') {
    if (p.palette !== FOREST_PALETTE) remember(p.palette ?? 'auto');
    return { theme: 'dark', palette: FOREST_PALETTE };
  }
  return themeChoice(p) === 'forest' ? { theme: choice, palette: recall() } : { theme: choice };
}

function remember(palette: string) {
  try {
    localStorage.setItem(BEFORE_KEY, palette);
  } catch {
    /* modo privado: al volver queda la paleta de Seki */
  }
}

function recall(): string {
  try {
    return localStorage.getItem(BEFORE_KEY) ?? DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
}
