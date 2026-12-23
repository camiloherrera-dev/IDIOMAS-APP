#!/usr/bin/env node
/**
 * Sube los MP3 de public/audio al bucket de Cloudflare R2 sin repetir los que ya están.
 *
 *   npm run audio:subir                → todos los idiomas
 *   npm run audio:subir -- en          → solo inglés (o varios: -- en de)
 *   npm run audio:subir -- en --prueba → muestra qué subiría, sin subir nada
 *
 * Compara por suma de verificación (MD5) con lo que ya hay en el bucket, así que solo sube los archivos
 * nuevos o cambiados: lo que ya está no se vuelve a subir. Necesita rclone con un remoto llamado "r2"
 * (en local, `rclone config create r2 s3 provider=Cloudflare ...`; en GitHub Actions se arma con variables
 * RCLONE_CONFIG_R2_*). Bucket y remoto se pueden cambiar con R2_BUCKET y R2_REMOTE.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'public/audio';
const remote = process.env.R2_REMOTE || 'r2';
const bucket = process.env.R2_BUCKET || 'hanko-audio';
const args = process.argv.slice(2);
const dryRun = args.includes('--prueba') || args.includes('--dry-run');
const asked = args.filter((a) => !a.startsWith('--'));

const available = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();
const langs = asked.length ? asked : available;
const missing = langs.filter((l) => !available.includes(l));
if (missing.length) {
  console.error(`No hay audio para: ${missing.join(', ')} (hay: ${available.join(', ')})`);
  process.exit(1);
}

// sin shell: en Windows la shell parte los argumentos con espacios (como el Cache-Control)
const check = spawnSync('rclone', ['version'], { stdio: 'ignore' });
if (check.status !== 0) {
  console.error('No encuentro rclone. En Windows: winget install Rclone.Rclone (y abre otra terminal).');
  process.exit(1);
}

for (const lang of langs) {
  const src = join(ROOT, lang);
  if (!existsSync(src)) continue;
  const dest = `${remote}:${bucket}/audio/${lang}`;
  console.log(`\n▸ ${lang}: ${src} → ${dest}${dryRun ? ' (prueba, no sube nada)' : ''}`);
  // R2_SYNC_LANGS="zh": en esos idiomas además se borran del bucket los MP3 que ya no están en la app
  // (audios regrabados con otra voz). Con menos de 1000 MP3 locales no se borra nada, por si la carpeta vino incompleta.
  const local = readdirSync(src).filter((f) => f.endsWith('.mp3')).length;
  const sync = (process.env.R2_SYNC_LANGS || '').split(/\s+/).includes(lang) && local >= 1000;
  if (sync) console.log(`  (sincroniza: borra del bucket lo que ya no está; ${local} MP3 locales)`);
  const flags = [
    sync ? 'sync' : 'copy',
    src,
    dest,
    '--include',
    '*.mp3',
    // compara el MD5 con el del bucket: no repite lo que ya está y sí actualiza lo que cambió
    '--checksum',
    '--fast-list',
    '--transfers',
    '32',
    '--checkers',
    '32',
    '--s3-no-check-bucket',
    '--header-upload',
    'Cache-Control: public, max-age=31536000, immutable',
    '--stats-one-line',
    '--stats',
    '15s',
    '-v',
  ];
  if (dryRun) flags.push('--dry-run');
  const r = spawnSync('rclone', flags, { stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`Falló la subida de ${lang}.`);
    process.exit(r.status ?? 1);
  }
}
console.log('\nListo.');
