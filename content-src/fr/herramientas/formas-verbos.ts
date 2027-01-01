/**
 * Formas de los verbos del curso para el generador (content-src/fr/build.py): lee en la entrada estándar
 * una lista JSON de infinitivos y escribe un JSON { infinitivo: [formas] }, vacío si el conjugador no se fía
 * de sus formas (ver `isReliable`): el generador avisa. Así el generador y la app usan el mismo conjugador (src/languages/fr/utils/conjugate.ts).
 *
 * Uso: echo '["parler","avoir"]' | npx tsx content-src/fr/herramientas/formas-verbos.ts
 */
import { allForms } from '../../../src/languages/fr/utils/conjugate';

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  const verbs: string[] = JSON.parse(input || '[]');
  const out: Record<string, string[]> = {};
  for (const v of verbs) out[v] = allForms(v);
  process.stdout.write(JSON.stringify(out));
});
