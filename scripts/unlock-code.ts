/**
 * Crea un código para desbloquear la versión completa.
 * Uso: npm run unlock-code            (genera uno al azar)
 *      npm run unlock-code MI-CODIGO  (calcula el hash de uno propio, de 12 caracteres o más)
 * Pega el hash en UNLOCK_HASHES (src/core/plan/index.ts). El código NO va en el repo: dáselo a la persona.
 */
import { createHash, randomBytes } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const given = process.argv[2];
const code =
  given ??
  [...randomBytes(16)]
    .map((b) => ALPHABET[b % 32])
    .join('')
    .match(/.{4}/g)!
    .join('-');
const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
if (normalized.length < 12) {
  console.error('El código debe tener al menos 12 letras o números.');
  process.exit(1);
}
console.log(`Código: ${code}`);
console.log(`Hash:   '${createHash('sha256').update(`hanko:${normalized}`).digest('hex')}',`);
