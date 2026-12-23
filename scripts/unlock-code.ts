/**
 * Crea un código de un solo uso para la versión completa.
 *
 *   npm run unlock-code                         → uno, sin vencimiento
 *   npm run unlock-code -- --nota "Ana" --dias 365 --cuantos 5
 *
 * Imprime el código (dáselo a la persona) y el SQL que lo registra: pégalo en Neon → SQL Editor. En la base solo
 * queda su hash, así que guarda el código: no se puede volver a ver.
 */
import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { hashCode } from '../api/_lib/entitlements';

const { values } = parseArgs({
  options: { nota: { type: 'string', default: '' }, dias: { type: 'string' }, cuantos: { type: 'string', default: '1' } },
});
const days = values.dias === undefined ? null : Number(values.dias);
const count = Number(values.cuantos);
if ((days !== null && !(Number.isInteger(days) && days > 0)) || !(Number.isInteger(count) && count > 0 && count <= 200)) {
  console.error('Uso: npm run unlock-code -- [--nota "Ana"] [--dias 365] [--cuantos 5]');
  process.exit(1);
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codes = Array.from({ length: count }, () =>
  [...randomBytes(16)]
    .map((b) => ALPHABET[b % 32])
    .join('')
    .match(/.{4}/g)!
    .join('-'),
);
const note = values.nota ? `'${values.nota.replace(/'/g, "''")}'` : 'NULL';
console.log(codes.map((c) => `Código: ${c}`).join('\n'));
console.log('\nEn Neon → SQL Editor:\n');
console.log(
  `INSERT INTO unlock_codes (hash, note, days) VALUES\n${codes.map((c) => `  ('${hashCode(c)}', ${note}, ${days ?? 'NULL'})`).join(',\n')};`,
);
