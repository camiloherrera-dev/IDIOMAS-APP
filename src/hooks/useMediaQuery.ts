import { useSyncExternalStore } from 'react';

/** true mientras la media query se cumpla; se actualiza al cambiar el tamaño de la ventana */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false),
    () => false,
  );
}

/** pantalla ancha (≥ 1024 px): menú lateral, diálogos centrados */
export const DESKTOP = '(min-width: 64rem)';
export const useDesktop = () => useMediaQuery(DESKTOP);
