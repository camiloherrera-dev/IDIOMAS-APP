/**
 * Salir de una versión vieja. La app instalada guarda su versión en el dispositivo; tras un despliegue, esa versión
 * puede pedir trozos que el servidor ya no tiene («Failed to fetch dynamically imported module»). Recargar no basta:
 * el service worker vuelve a servir la vieja hasta que la nueva termina de bajar. Aquí se suelta la versión guardada
 * (no el audio ni el progreso) y se carga la del servidor.
 */
const KEY = 'lingo-reloaded-at';
const RETRY_MS = 30_000;

/** ¿el error es un trozo de la app que no se pudo bajar? (Chrome, Firefox y Safari lo dicen distinto) */
export const isChunkError = (message: string) =>
  /dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(message);

/** ¿ya se intentó hace poco? Evita un ciclo de recargas si el trozo falta también en la versión nueva */
export function triedRecently(now = Date.now()): boolean {
  try {
    return now - Number(sessionStorage.getItem(KEY) ?? 0) < RETRY_MS;
  } catch {
    return false;
  }
}

/** ¿responde el servidor? Sin conexión no se toca nada: la versión guardada es lo único que hay */
async function serverReachable(): Promise<boolean> {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}sw.js`, { cache: 'no-store' });
    return r.ok;
  } catch {
    return false;
  }
}

/** Devuelve false si no hay conexión (y no hace nada). `reload` se cambia en las pruebas. */
export async function loadLatest(reload: () => void = () => window.location.reload()): Promise<boolean> {
  if (!(await serverReachable())) return false;
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // sin sessionStorage solo se pierde el freno a los reintentos
  }
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('workbox-precache')).map((n) => caches.delete(n)));
    }
  } catch {
    // aunque no se pueda limpiar, la recarga suele bastar
  }
  reload();
  return true;
}

const CHECK_EVERY = 60 * 60 * 1000;

/** Una pestaña o app abierta durante días busca versión nueva al volver a ella, como mucho una vez por hora */
export function checkForUpdatesOnReturn(registration: ServiceWorkerRegistration) {
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < CHECK_EVERY) return;
    last = Date.now();
    registration.update().catch(() => {});
  });
}

/** pantallas principales: aquí recargar no corta nada (una lección, una prueba o un cierre de sesión sí) */
const QUIET = new Set(['/', '/ruta', '/repasar', '/palabras', '/perfil']);
type Reload = () => unknown;
let waiting: Reload | null = null;
let path = '';

/**
 * Recarga cuando no corta nada: en una pantalla principal y sin nada abierto encima; si no, espera a llegar a una.
 * Antes la app se recargaba al instalarse la versión nueva o al fallar la descarga de un trozo, sin importar lo que se
 * estuviera haciendo, y dejaba a medias el cierre de sesión. Varias peticiones seguidas hacen una sola recarga.
 */
export function reloadWhenQuiet(reload: Reload = () => window.location.reload()) {
  waiting ??= reload;
  tryReload();
}

/** la llama App en cada cambio de pantalla (ruta sin el prefijo de la publicación) */
export function screenChanged(pathname: string) {
  path = pathname;
  tryReload();
}

/** en la cuenta nunca se recarga sola: ahí se cierra la sesión, se borran datos o se escribe la contraseña */
export const onAccountScreen = () => path === '/cuenta' || path === '/restablecer';

function tryReload() {
  if (!waiting || !QUIET.has(path) || document.querySelector('[role="dialog"]')) return;
  const reload = waiting;
  waiting = null;
  void reload();
}
