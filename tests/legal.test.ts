import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEGAL_READY, LEGAL_VERSION } from '@/core/legal';
import { legalDocs } from '@/features/legal/docs';

const holder = { name: 'Ana Pérez', taxId: '123-4', address: 'Calle 1, Bucaramanga', phone: '300', email: 'ana@example.com' };
const text = (d: ReturnType<typeof legalDocs>[number]) => d.sections.flatMap((s) => [s.title, ...s.body.flat()]).join('\n');

describe('documentos legales', () => {
  it('sin los datos del responsable son un borrador', () => {
    expect(LEGAL_READY).toBe(false);
    expect(text(legalDocs()[1])).toContain('[nombre del responsable]');
  });

  it('con los datos no queda ningún espacio por llenar y todos dicen a quién escribir', () => {
    for (const d of legalDocs(holder)) {
      expect(text(d), d.id).not.toMatch(/\[[a-zñáéíóú ]+\]/i);
      expect(text(d), d.id).toContain('ana@example.com');
    }
  });

  it('dicen los plazos que fija la ley colombiana', () => {
    const [terms, privacy, refunds] = legalDocs(holder).map(text);
    expect(refunds).toMatch(/5 días hábiles desde el día de la compra/);
    expect(refunds).toMatch(/máximo 15 días calendario/);
    expect(privacy).toMatch(/Consultas: respondemos en máximo 10 días hábiles/);
    expect(privacy).toMatch(/Reclamos: respondemos en máximo 15 días hábiles/);
    for (const must of ['Dirección:', 'Teléfono:', 'Vigencia']) expect(privacy).toContain(must);
    expect(terms).toContain('Superintendencia de Industria y Comercio');
    expect(LEGAL_VERSION).toMatch(/^20\d\d-\d\d-\d\d$/);
  });

  it('licencias.txt trae todas las dependencias de la app (npm run licencias)', () => {
    const all = readFileSync('public/licencias.txt', 'utf-8');
    const deps = Object.keys((JSON.parse(readFileSync('package.json', 'utf-8')) as { dependencies: object }).dependencies);
    for (const d of [...deps, 'CMU Pronouncing Dictionary', 'ARPHIC PUBLIC LICENSE']) expect(all, d).toContain(d);
  });
});
