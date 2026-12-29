import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, themeChoice } from './theme';

describe('tema Bosque', () => {
  beforeEach(() => localStorage.clear());

  it('es el modo oscuro con la paleta Bosque', () => {
    expect(applyTheme('forest', { theme: 'light', palette: 'jade' })).toEqual({ theme: 'dark', palette: 'bosque' });
    expect(themeChoice({ theme: 'dark', palette: 'bosque' })).toBe('forest');
    // la paleta Bosque en claro es una paleta más
    expect(themeChoice({ theme: 'light', palette: 'bosque' })).toBe('light');
  });

  it('al salir vuelve la paleta de antes', () => {
    applyTheme('forest', { theme: 'light', palette: 'jade' });
    expect(applyTheme('dark', { theme: 'dark', palette: 'bosque' })).toEqual({ theme: 'dark', palette: 'jade' });
    localStorage.clear();
    expect(applyTheme('light', { theme: 'dark', palette: 'bosque' })).toEqual({ theme: 'light', palette: 'seki' });
  });

  it('entre los demás temas no toca la paleta', () => {
    expect(applyTheme('dark', { theme: 'light', palette: 'jade' })).toEqual({ theme: 'dark' });
  });
});
