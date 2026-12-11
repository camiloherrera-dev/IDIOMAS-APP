/**
 * Formas de los verbos del curso para el generador (content-src/pt/build.py): lee en la entrada estándar
 * una lista JSON de infinitivos y escribe un JSON { infinitivo: [formas] }. Así el generador y la app usan
 * el mismo conjugador (src/languages/pt/utils/conjugate.ts).
 *
 * Uso: echo '["falar","ter"]' | npx tsx content-src/pt/herramientas/formas-verbos.ts
 */
import { allForms } from '../../../src/languages/pt/utils/conjugate';

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  const verbs: string[] = JSON.parse(input || '[]');
  const out: Record<string, string[]> = {};
  for (const v of verbs) out[v] = allForms(v);
  process.stdout.write(JSON.stringify(out));
});
