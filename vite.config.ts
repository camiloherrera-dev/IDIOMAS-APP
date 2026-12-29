/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { lockedCourse } from './scripts/vite-course.ts';

/**
 * Con VITE_AUDIO_BASE los MP3 se sirven desde otro sitio (Cloudflare R2): se quitan de la compilación para que
 * cada despliegue no cargue ~280 MB de audio. Las listas manifest.json se quedan (la app las lee de aquí).
 */
function audioOutside(): Plugin {
  let external = false;
  let outDir = 'dist';
  return {
    name: 'audio-fuera',
    apply: 'build',
    configResolved(config) {
      external = Boolean(config.env.VITE_AUDIO_BASE);
      outDir = config.build.outDir;
    },
    async closeBundle() {
      if (!external) return;
      let n = 0;
      const dir = join(outDir, 'audio');
      const files = await readdir(dir, { recursive: true }).catch(() => [] as string[]);
      for (const f of files) {
        if (!f.endsWith('.mp3')) continue;
        await rm(join(dir, f));
        n++;
      }
      this.info(`audio externo (VITE_AUDIO_BASE): ${n} MP3 fuera de la compilación`);
    },
  };
}

// En GitHub Pages la app vive en /IDIOMAS-APP/; en local y Vercel, en la raíz.
const base = process.env.BASE_PATH ?? '/';

/**
 * Con VITE_LOCKED=1 (app con cuentas) y en el enlace de demo (VITE_TRIAL=demo), los niveles después del primero no
 * van en la compilación. En la app con cuentas los sirve /api/content a quien tiene permiso; en la demo no están.
 */
const LOCKED = !process.env.VITEST && (process.env.VITE_LOCKED === '1' || process.env.VITE_TRIAL === 'demo');

export default defineConfig({
  base,
  plugins: [
    lockedCourse(LOCKED),
    react(),
    audioOutside(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon-180.png', 'icons/seki-favicon.svg', 'icons/seki-favicon.ico'],
      manifest: {
        name: 'Seki',
        short_name: 'Seki',
        description: 'Estudia chino, inglés, alemán, portugués y francés a diario, con repaso espaciado y práctica activa.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#f4f5f7',
        background_color: '#f4f5f7',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // avisos del recordatorio diario (public/push-sw.js)
        importScripts: ['push-sw.js'],
        // Las fuentes CJK pesan decenas de MB divididas en subconjuntos: se cachean bajo demanda.
        globPatterns: [
          '**/*.{js,css,html,svg,png,webmanifest}',
          'hanko/imprint*.webp',
          'hanko/mascot-*-*.webp',
          'hanko/mascot-think.webp',
          'assets/plus-jakarta-sans*.woff2',
        ],
        globIgnores: ['**/noto-sans-sc*', 'push-sw.js'],
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/\/api\//, /\/licencias\.txt$/],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('noto-sans-sc'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cjk-fonts',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // Audio pregrabado (voz neuronal): se guarda al oírlo y suena sin conexión. Safari pide rangos.
            urlPattern: ({ url }) => /\/audio\/[a-z]+\/[0-9a-f]{10}\.mp3$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'audio-clips',
              expiration: { maxEntries: 6000, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
          {
            // Datos de trazos de hanzi-writer (se descargan por carácter)
            urlPattern: ({ url }) => url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('hanzi-writer-data'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'hanzi-strokes',
              expiration: { maxEntries: 2000, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}', 'api/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
  },
});
