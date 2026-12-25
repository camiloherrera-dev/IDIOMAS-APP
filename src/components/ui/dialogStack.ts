import { useEffect, useRef } from 'react';

/** diálogos abiertos, del primero al último: solo el de encima responde a Escape */
const open: symbol[] = [];

/**
 * Escape cierra solo el diálogo de encima. Una hoja puede abrirse sobre otra (compartir un sello desde «Ver rangos»)
 * o sobre la subida de clase, y cada una escucha el teclado: sin esto se cerrarían todas a la vez.
 */
export function useEscapeOnTop(active: boolean, onEscape: () => void) {
  const cb = useRef(onEscape);
  useEffect(() => {
    cb.current = onEscape;
  });
  useEffect(() => {
    if (!active) return;
    const id = Symbol('dialog');
    open.push(id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || open.at(-1) !== id) return;
      // los demás diálogos ven la tecla ya usada, aunque este salga de la lista antes de que les llegue
      e.preventDefault();
      cb.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      open.splice(open.indexOf(id), 1);
    };
  }, [active]);
}
