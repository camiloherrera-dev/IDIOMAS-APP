import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** marcas combinantes: acentos sueltos que se pintan encima de la letra anterior */
const MARCAS = /[\u0300-\u036F]/;

describe('fuente de la interfaz', () => {
  const css = readFileSync('src/styles/fonts.css', 'utf8');
  const rangos = [...css.matchAll(/unicode-range:([^;]+);/g)].map((m) => m[1]!.split(',').map((r) => r.trim()));
  const caras = css.match(/@font-face/g)?.length;

  it('cada cara declara su unicode-range', () => {
    expect(rangos.length).toBeGreaterThan(0);
    expect(rangos).toHaveLength(caras!);
  });

  it('ninguna cara de Plus Jakarta puede dibujar una marca suelta (U+0300–036F)', () => {
    for (const r of rangos.flat()) {
      const m = /^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/i.exec(r);
      expect(m, `rango no reconocido: ${r}`).not.toBeNull();
      const desde = parseInt(m![1]!, 16);
      const hasta = parseInt(m![2] ?? m![1]!, 16);
      expect(desde <= 0x36f && hasta >= 0x300, r).toBe(false);
    }
  });

  it('no se importa el CSS de fontsource, que sí las incluye', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).not.toContain('@fontsource-variable/plus-jakarta-sans');
  });
});

describe('pinyin precompuesto en el contenido de chino', () => {
  const raiz = 'src/languages/zh/content';
  const archivos = ['vocab', 'units', 'grammar'].flatMap((d) =>
    readdirSync(join(raiz, d), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name)),
  );

  it('ningún texto lleva marcas combinantes', () => {
    expect(archivos.length).toBeGreaterThan(0);
    const malos = archivos.filter((a) => {
      const texto = readFileSync(a, 'utf8');
      // en los JSON se revisa el texto ya leído, por si la marca viene escrita como \u0304
      return MARCAS.test(a.endsWith('.json') ? JSON.stringify(JSON.parse(texto)) : texto);
    });
    expect(malos).toEqual([]);
  });
});
