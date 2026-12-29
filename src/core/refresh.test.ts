import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isChunkError, loadLatest, onAccountScreen, reloadWhenQuiet, screenChanged, triedRecently } from './refresh';

const deleted: string[] = [];
const unregister = vi.fn(async () => true);

beforeEach(() => {
  sessionStorage.clear();
  deleted.length = 0;
  unregister.mockClear();
  vi.stubGlobal('caches', {
    keys: async () => ['workbox-precache-v2-https://x/', 'audio-clips', 'cjk-fonts'],
    delete: async (n: string) => deleted.push(n) > 0,
  });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistrations: async () => [{ unregister }] },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('salir de una versión vieja', () => {
  it('reconoce el error de cada navegador y no otros', () => {
    expect(isChunkError('Failed to fetch dynamically imported module: https://x/assets/a2-u00.js')).toBe(true);
    expect(isChunkError('error loading dynamically imported module')).toBe(true);
    expect(isChunkError('Importing a module script failed.')).toBe(true);
    expect(isChunkError('unidad sin lecciones')).toBe(false);
  });

  it('suelta la versión guardada, conserva el audio y recarga', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 200 }));
    const reload = vi.fn();
    expect(await loadLatest(reload)).toBe(true);
    expect(unregister).toHaveBeenCalledOnce();
    expect(deleted).toEqual(['workbox-precache-v2-https://x/']);
    expect(reload).toHaveBeenCalledOnce();
    expect(triedRecently()).toBe(true);
  });

  it('sin conexión no borra nada ni recarga', async () => {
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('offline')));
    const reload = vi.fn();
    expect(await loadLatest(reload)).toBe(false);
    expect(unregister).not.toHaveBeenCalled();
    expect(deleted).toEqual([]);
    expect(reload).not.toHaveBeenCalled();
    expect(triedRecently()).toBe(false);
  });
});

describe('recarga pendiente mientras se usa la app', () => {
  it('no recarga en una lección ni en la cuenta; lo hace al volver a una pantalla principal, una sola vez', () => {
    const reload = vi.fn();
    screenChanged('/leccion/zh-h1-u01-l1');
    reloadWhenQuiet(reload);
    reloadWhenQuiet(reload);
    screenChanged('/cuenta');
    expect(onAccountScreen()).toBe(true);
    expect(reload).not.toHaveBeenCalled();
    screenChanged('/');
    screenChanged('/ruta');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('espera si hay un diálogo abierto', () => {
    const reload = vi.fn();
    const dialog = document.body.appendChild(document.createElement('div'));
    dialog.setAttribute('role', 'dialog');
    screenChanged('/perfil');
    reloadWhenQuiet(reload);
    expect(reload).not.toHaveBeenCalled();
    dialog.remove();
    screenChanged('/ruta');
    expect(reload).toHaveBeenCalledOnce();
  });
});
