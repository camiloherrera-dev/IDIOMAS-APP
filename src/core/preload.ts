/**
 * Imágenes que tienen que estar listas (bajadas y decodificadas) antes de una animación.
 * Se guardan las referencias para que el navegador no suelte la imagen decodificada.
 */
const images = new Map<string, { img: HTMLImageElement; ready: boolean; done: Promise<void> }>();

export function preloadImages(srcs: string[]): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  return Promise.all(
    srcs.map((src) => {
      const known = images.get(src);
      if (known) return known.done;
      const img = new Image();
      img.src = src;
      const entry = { img, ready: false, done: Promise.resolve() };
      if (typeof img.decode === 'function') {
        entry.done = img.decode().then(
          () => {
            entry.ready = true;
          },
          // sin red: se quita para volver a intentarlo la próxima vez
          () => void images.delete(src),
        );
      } else entry.ready = true;
      images.set(src, entry);
      return entry.done;
    }),
  ).then(() => undefined);
}

export const imagesReady = (srcs: string[]) => srcs.every((s) => images.get(s)?.ready);
