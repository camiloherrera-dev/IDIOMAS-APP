import type { ShareCard } from './card';

export interface Prepared {
  file: File;
  /** URL de objeto para la vista previa y la descarga */
  url: string;
}

const cache = new Map<string, Promise<Prepared>>();
const MAX = 4;

export const cardFileName = (card: ShareCard) =>
  `seki-${card.kind === 'week' ? 'semana' : `${card.kind === 'class' ? 'clase' : 'sello'}-${card.langId}`}.png`;

/**
 * Deja la imagen lista antes de que la persona toque «Compartir»: en iPhone el menú de compartir solo se abre
 * si se llama dentro del mismo toque, así que no puede esperar a que se dibuje. El dibujo (y react-dom/server,
 * que convierte la mascota y el logo en imágenes) se carga aparte, solo cuando hace falta.
 */
export function prepareCard(card: ShareCard): Promise<Prepared> {
  const key = JSON.stringify(card);
  let p = cache.get(key);
  if (!p) {
    p = import('./assets')
      .then(async ({ renderCard, cardBlob }) => {
        const blob = await cardBlob(await renderCard(card));
        const file = new File([blob], cardFileName(card), { type: 'image/png' });
        return { file, url: URL.createObjectURL(blob) };
      })
      .catch((e: unknown) => {
        cache.delete(key);
        throw e;
      });
    cache.set(key, p);
    if (cache.size > MAX) {
      const [old, gone] = cache.entries().next().value!;
      cache.delete(old);
      void gone.then((g) => URL.revokeObjectURL(g.url)).catch(() => {});
    }
  }
  return p;
}

export const canShareFile = (file: File) =>
  typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

/** true si se abrió el menú de compartir; false si la persona lo cerró */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return false;
    throw e;
  }
}

export function downloadFile(p: Prepared) {
  const a = document.createElement('a');
  a.href = p.url;
  a.download = p.file.name;
  document.body.append(a);
  a.click();
  a.remove();
}
