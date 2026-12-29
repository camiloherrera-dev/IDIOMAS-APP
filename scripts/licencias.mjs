/**
 * Junta en public/licencias.txt los textos de licencia de todo lo que la app distribuye: paquetes de npm de producción,
 * datos de los trazos chinos y del diccionario de pronunciación inglesa. Muchas licencias (MIT, BSD, Apache, OFL) piden
 * que su aviso acompañe a la app. Correrlo al agregar o quitar una dependencia:  npm run licencias
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const out = execFileSync(npm, ['ls', '--omit=dev', '--all', '--parseable'], {
  cwd: root,
  encoding: 'utf8',
  shell: process.platform === 'win32',
  maxBuffer: 1e8,
});
const dirs = [...new Set(out.split('\n').filter((d) => d.includes('node_modules')))];

/** licencia → { texto, paquetes }: los textos iguales van una sola vez */
const groups = new Map();
const add = (text, who) => groups.set(text, [...(groups.get(text) ?? []), who]);
for (const dir of dirs) {
  const file = join(dir, 'package.json');
  if (!existsSync(file)) continue;
  const p = JSON.parse(readFileSync(file, 'utf8'));
  if (/-(linux|darwin|win32|wasm32)-/.test(p.name)) continue; // binarios de esta máquina: no van en la app
  const files = readdirSync(dir).filter((f) => /^(licen[cs]e|notice|copying)/i.test(f));
  const text = files
    .sort()
    .map((f) => readFileSync(join(dir, f), 'utf8').replace(/\r/g, '').trim())
    .join('\n\n');
  const kind = typeof p.license === 'string' ? p.license : (p.license?.type ?? 'sin indicar');
  add(text || `(El paquete no incluye el texto. Licencia que declara: ${kind})`, `${p.name} · ${kind}`);
}
const read = (f) => readFileSync(join(root, 'scripts/licencias', f), 'utf8').trim();
add(read('arphic.txt'), 'Make Me a Hanzi y hanzi-writer-data (trazos de los caracteres chinos) · Arphic Public License');
add(read('cmudict.txt'), 'CMU Pronouncing Dictionary (pronunciación del inglés) · BSD de 2 cláusulas');

const line = '='.repeat(80);
const body = [...groups]
  .map(([text, who]) => ({ text, who: who.sort((a, b) => a.localeCompare(b, 'en')) }))
  .sort((a, b) => a.who[0].localeCompare(b.who[0], 'en'))
  .map(({ text, who }) => `${line}\n${who.join('\n')}\n${line}\n\n${text}\n`);
writeFileSync(
  join(root, 'public/licencias.txt'),
  `Licencias de terceros que usa Seki\nLas voces y las demás fuentes están en la app: Perfil → Créditos y licencias.\n\n${body.join('\n')}`,
);
console.log(`${dirs.length} paquetes, ${groups.size} textos → public/licencias.txt`);
