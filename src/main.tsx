import './styles/fonts.css';
import '@fontsource-variable/source-serif-4';
import './styles/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { registerSW } from 'virtual:pwa-register';
import { z } from 'zod';
import { App } from './app/App';
import { restoreAccess } from './core/access';
import { initDemoFlag } from './core/plan';
import { unlockSpeechOnFirstGesture } from './core/audio';
import { checkForUpdatesOnReturn, loadLatest, reloadWhenQuiet, triedRecently } from './core/refresh';
import { startAutoSync } from './db/sync';

// la CSP no permite eval: zod valida sin compilar funciones (si no, deja avisos en la consola)
z.config({ jitless: true });

initDemoFlag();
void restoreAccess();
registerSW({
  immediate: true,
  onNeedReload: () => reloadWhenQuiet(),
  onRegisteredSW: (_url, reg) => reg && checkForUpdatesOnReturn(reg),
});

// tras un despliegue nuevo, una versión vieja puede pedir trozos que ya no existen: se carga la nueva, una sola vez.
// Si el error llega porque la página se está yendo (el navegador corta sus cargas), no se hace nada.
let leaving = false;
window.addEventListener('pagehide', () => (leaving = true));
window.addEventListener('vite:preloadError', () => {
  if (leaving || triedRecently()) return;
  // sin preventDefault: con él, el import() daría `undefined` y React fallaría con un error que no dice la causa
  setTimeout(() => {
    if (!leaving && !triedRecently()) void loadLatest();
  }, 600);
});
// iOS solo deja hablar tras un gesto: el primer toque desbloquea la voz para toda la sesión
unlockSpeechOnFirstGesture();
startAutoSync();
// la cuenta (y su cliente) se carga aparte para no pesar en el arranque
void import('./core/account').then((m) => m.initAccount());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
