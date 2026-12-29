import { defineConfig, devices } from '@playwright/test';

/**
 * La app con los niveles cerrados (VITE_LOCKED=1) contra el servidor local completo, y la demo (VITE_TRIAL=demo).
 * Compila las dos antes de empezar.
 */
export default defineConfig({
  testDir: './tests/e2e-permisos',
  timeout: 180_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4176', trace: 'retain-on-failure', locale: 'es-CO' },
  projects: [
    { name: 'iphone-webkit', use: { ...devices['iPhone 15'] } },
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'npx vite build --outDir dist-permisos --logLevel warn && npm run serve:full',
      env: {
        PORT: '4176',
        VITE_LOCKED: '1',
        VITE_LEGAL_NAME: 'Persona de Prueba',
        VITE_LEGAL_ADDRESS: 'Calle 1 # 2-3, Bucaramanga',
        VITE_LEGAL_PHONE: '300 000 0000',
        VITE_LEGAL_EMAIL: 'prueba@example.com',
        DIST: 'dist-permisos',
        CODIGOS_PRUEBA: 'PRUE-BA22-WEBK-IT22,PRUE-BA22-CHRO-MIUM',
      },
      url: 'http://localhost:4176/api/config',
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command:
        'npx vite build --outDir dist-demo --logLevel warn && npx vite preview --outDir dist-demo --port 4177 --strictPort',
      env: { VITE_TRIAL: 'demo', VITE_APP_URL: 'http://localhost:4176' },
      url: 'http://localhost:4177',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
