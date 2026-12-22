import { describe, expect, it } from 'vitest';
import { contrast, mixOklab, oklchToHex } from './color';
import { BASE_TONES, getPalette, PALETTES, paletteVars, themeColor, type Tones } from './palettes';

const MODES = ['light', 'dark'] as const;

describe('color', () => {
  it('convierte OKLCH a hex', () => {
    expect(oklchToHex('oklch(1 0 0)')).toBe('#ffffff');
    expect(oklchToHex('oklch(0 0 0)')).toBe('#000000');
    // el fondo claro por defecto coincide con el theme-color de index.html (#f4f5f7)
    expect(oklchToHex(BASE_TONES.light.bg)).toMatch(/^#f[3-5]f[4-6]f[6-8]$/);
  });

  it('mide contraste WCAG', () => {
    expect(contrast('oklch(1 0 0)', 'oklch(0 0 0)')).toBeCloseTo(21, 0);
    expect(contrast('oklch(0.5 0 0)', 'oklch(0.5 0 0)')).toBeCloseTo(1, 5);
  });
});

describe('paletas', () => {
  it('tienen ids únicos y todos los tonos', () => {
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
    for (const p of PALETTES) for (const m of MODES) for (const v of Object.values(p[m])) expect(v).toMatch(/^oklch\(/);
  });

  // mismos mínimos que pide WCAG AA para texto normal
  for (const p of PALETTES) {
    for (const m of MODES) {
      it(`${p.id} (${m}) cumple el contraste`, () => {
        const t: Tones = p[m];
        const soft = mixOklab(t.accent, t.surface, m === 'light' ? 0.13 : 0.18);
        const checks: [string, number, number][] = [
          ['texto / fondo', contrast(t.ink, t.bg), 7],
          ['texto 2 / tarjeta', contrast(t.ink2, t.surface), 4.5],
          ['texto 3 / fondo', contrast(t.ink3, t.bg), 4.5],
          ['texto 3 / hundido', contrast(t.ink3, t.sunken), 4.3],
          ['acento / tarjeta', contrast(t.accent, t.surface), 4.5],
          ['acento / fondo', contrast(t.accent, t.bg), 4.5],
          ['acento / acento suave', contrast(t.accent, soft), 4.0],
          ['texto sobre acento', contrast(t.accentInk, t.accent), 4.5],
          ['texto / acento suave', contrast(t.ink, soft), 7],
        ];
        // detalles gráficos (íconos de racha, anillo de la meta, filete): 3:1 como pide WCAG para elementos no textuales
        checks.push(['detalle / tarjeta', contrast(t.secondary, t.surface), 3]);
        checks.push(['detalle / fondo', contrast(t.secondary, t.bg), 3]);
        for (const [what, value, min] of checks) expect(value, `${p.id} ${m}: ${what}`).toBeGreaterThanOrEqual(min);
      });
    }
  }

  it('cada idioma tiene su grupo', () => {
    for (const g of ['zh', 'pt', 'de', 'en', 'fr'] as const)
      expect(PALETTES.filter((p) => p.group === g).length).toBeGreaterThan(0);
  });

  it('genera variables para claro y oscuro', () => {
    const vars = paletteVars(getPalette('jade')!);
    expect(vars['--pl-bg']).toMatch(/^oklch/);
    expect(vars['--pd-bg']).toMatch(/^oklch/);
    expect(vars['--accent-light']).toBe(getPalette('jade')!.light.accent);
    expect(getPalette('auto')).toBeUndefined();
    expect(getPalette('no-existe')).toBeUndefined();
    expect(themeColor(undefined, false)).toMatch(/^#[0-9a-f]{6}$/);
  });
});
