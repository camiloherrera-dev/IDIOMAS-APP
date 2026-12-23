/**
 * Niveles de la versión completa: se bajan con la sesión y quedan en el dispositivo para estudiar sin conexión.
 * Van en su propia base (no en la del progreso) para poder quitarlos sin tocar nada más.
 */
import Dexie, { type EntityTable } from 'dexie';

/** ver CoursePart en api/_lib/course-files.ts */
export interface CoursePart {
  units?: Record<string, unknown>;
  vocab?: Record<string, unknown>;
  grammar?: Record<string, string>;
  exams?: Record<string, unknown>;
  ielts?: Record<string, unknown>;
  glossary?: Record<string, string>;
  audio?: Record<string, string>;
}
interface PartRow {
  key: string;
  etag: string;
  data: CoursePart;
}

const store = new Dexie('seki-cursos') as Dexie & { parts: EntityTable<PartRow, 'key'> };
store.version(1).stores({ parts: 'key' });

export const clearParts = () => store.parts.clear().catch(() => {});

const URL_ = `${import.meta.env.BASE_URL}api/content`;

/** pide una parte; null si no hay cambios. Lanza si no se pudo. */
async function download(key: string, etag?: string): Promise<CoursePart | null> {
  const [lang, part] = key.split(':');
  const res = await fetch(`${URL_}?lang=${lang}&part=${part}`, {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: etag ? { 'If-None-Match': etag } : undefined,
  });
  if (res.status === 304) return null;
  if (!res.ok) throw new Error(`contenido ${key}: ${res.status}`);
  const data = (await res.json()) as CoursePart;
  await store.parts.put({ key, etag: res.headers.get('etag') ?? '', data }).catch(() => {});
  return data;
}

const checked = new Set<string>();

/**
 * Las partes de un idioma. Lo guardado se usa de inmediato y se actualiza detrás (se ve al volver a abrir);
 * lo que falte se baja ahora. Lo que no se pueda bajar queda fuera: el resto del curso funciona igual.
 */
export async function loadParts(lang: string, names: string[]): Promise<Map<string, CoursePart>> {
  const out = new Map<string, CoursePart>();
  await Promise.all(
    names.map(async (name) => {
      const key = `${lang}:${name}`;
      const saved = await store.parts.get(key).catch(() => undefined);
      if (saved) {
        out.set(name, saved.data);
        if (!checked.has(key)) {
          checked.add(key);
          void download(key, saved.etag).catch(() => checked.delete(key));
        }
        return;
      }
      const data = await download(key).catch(() => null);
      if (data) out.set(name, data);
    }),
  );
  return out;
}
