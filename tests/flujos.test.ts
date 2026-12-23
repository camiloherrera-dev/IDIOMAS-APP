import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = '.github/workflows';
const flows = readdirSync(DIR)
  .filter((f) => f.endsWith('.yml'))
  .map((f) => [f, readFileSync(`${DIR}/${f}`, 'utf8')] as const);

describe.each(flows)('flujo %s', (_name, text) => {
  it('usa las acciones por su hash, no por una etiqueta que puede cambiar', () => {
    const uses = [...text.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
    expect(uses.filter((u) => !/@[0-9a-f]{40}$/.test(u))).toEqual([]);
  });

  it('declara permisos y no pega entradas ni nombres de rama dentro de un script', () => {
    expect(text).toMatch(/^permissions:/m);
    const scripts = [...text.matchAll(/run: \|\n((?: {10,}.*\n|\s*\n)+)/g)].map((m) => m[1]).join('\n');
    expect(scripts).not.toMatch(/\$\{\{\s*(github\.event|github\.head_ref|github\.ref_name|inputs)/);
    expect(text).not.toMatch(/curl[^\n]*\|\s*(sudo )?(ba)?sh/);
    expect(text).not.toContain('pull_request_target');
  });
});
