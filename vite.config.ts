/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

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
 * Enlace de demo (VITE_TRIAL=demo): solo se puede estudiar el primer nivel de cada idioma (A1, HSK 1). El contenido
 * de los demás niveles no se precarga en el teléfono; sigue en el despliegue y se baja solo si alguien lo abre.
 * Los fragmentos de contenido se llaman como su archivo de origen: a2.json, a2-u03.json, h4-u01.json, hsk4.json…
 */
const DEMO = process.env.VITE_TRIAL === 'demo';
const LOCKED_LEVEL_CHUNKS = ['a2', 'b1', 'b2', 'c1', 'h2', 'h3', 'h4', 'h5', 'hsk2', 'hsk3', 'hsk4', 'hsk5'].map(
  (l) => `assets/${l}-*.js`,
);

export default defineConfig({
  base,
  plugins: [
    react(),
    audioOutside(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon-180.png', 'icons/favicon.svg', 'icons/favicon.ico'],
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
        // Las fuentes CJK pesan decenas de MB divididas en subconjuntos: se cachean bajo demanda.
        globPatterns: [
          '**/*.{js,css,html,svg,png,webmanifest}',
          'hanko/imprint*.webp',
          'hanko/mascot-*-*.webp',
          'hanko/mascot-think.webp',
          'assets/plus-jakarta-sans*.woff2',
        ],
        globIgnores: ['**/noto-sans-sc*', ...(DEMO ? LOCKED_LEVEL_CHUNKS : [])],
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/\/api\//],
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
