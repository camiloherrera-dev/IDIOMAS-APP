import { useLayoutEffect } from 'react';

/** la página vuelve arriba, de una vez (sin animación: la tarjeta nueva ya trae la suya) */
export function scrollPageTop() {
  (document.scrollingElement ?? document.documentElement).scrollTop = 0;
}

/**
 * Cada tarjeta o paso nuevo empieza arriba. En pantallas donde la tarjeta no cabe (tabletas, letra grande), la página
 * se quedaba al final, donde estaba el botón de la anterior. `step` cambia con cada tarjeta; también sube al entrar y al salir.
 */
export function useScrollTop(step: unknown) {
  useLayoutEffect(() => {
    scrollPageTop();
    return scrollPageTop;
  }, [step]);
}
