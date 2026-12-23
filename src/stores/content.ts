import { create } from 'zustand';
import { LOCKED_EDITION, LOCKED_LEVELS, restoreAccess, useAccess } from '@/core/access';
import { loadParts } from '@/core/access/parts';
import { addAudio } from '@/core/audio';
import { termMap } from '@/core/lessons';
import { limitCards } from '@/core/srs';
import type { LanguageContent, LanguagePack } from '@/core/types';
import { db } from '@/db';
import { getLanguage } from '@/languages';

type Entry = { status: 'loading' } | { status: 'ready'; content: LanguageContent } | { status: 'error'; error: string };

interface ContentState {
  byLang: Record<string, Entry>;
  load: (langId: string) => Promise<LanguageContent | undefined>;
  /** vuelve a cargar los idiomas abiertos (cambió el permiso, o faltó bajar un nivel) */
  reload: () => Promise<void>;
}

/** el curso con los niveles que esta cuenta puede abrir */
export async function loadCourse(lang: LanguagePack): Promise<LanguageContent> {
  const closed = LOCKED_LEVELS[lang.id];
  if (!closed) return lang.loadContent();
  await restoreAccess();
  const parts =
    LOCKED_EDITION && useAccess.getState().full
      ? await loadParts(lang.id, [...Object.keys(closed), 'extra'])
      : new Map<string, never>();
  const extra = parts.get('extra') as { audio?: Record<string, string> } | undefined;
  if (extra?.audio) addAudio(lang.id, extra.audio);
  const content = await lang.loadContent([...parts.values()]);
  const missing = Object.fromEntries(Object.entries(closed).filter(([level]) => !parts.has(level)));
  const complete = Object.keys(missing).length === 0;
  limitCards(lang.id, complete ? null : new Set(termMap(content).keys()));
  return complete ? content : { ...content, missing };
}

/**
 * El curso cambió los ids de algunas lecciones (gramática, escucha, repaso): el progreso
 * guardado con el id anterior pasa al nuevo. Es idempotente.
 */
export async function migrateLessonIds(langId: string, map: Record<string, string> | undefined, database = db) {
  if (!map || !Object.keys(map).length) return 0;
  const rows = (await database.lessonProgress.where('langId').equals(langId).toArray()).filter((r) => map[r.lessonId]);
  if (!rows.length) return 0;
  await database.transaction('rw', database.lessonProgress, async () => {
    for (const r of rows) {
      const id = map[r.lessonId];
      const cur = await database.lessonProgress.get(id);
      if (!cur || r.completedAt > cur.completedAt)
        await database.lessonProgress.put({ ...r, lessonId: id, bestScore: Math.max(r.bestScore, cur?.bestScore ?? 0) });
      await database.lessonProgress.delete(r.lessonId);
    }
  });
  return rows.length;
}

const inflight = new Map<string, Promise<LanguageContent | undefined>>();

export const useContentStore = create<ContentState>((set, get) => ({
  byLang: {},
  load: (langId) => {
    const entry = get().byLang[langId];
    if (entry?.status === 'ready') return Promise.resolve(entry.content);
    const pending = inflight.get(langId);
    if (pending) return pending;

    const lang = getLanguage(langId);
    if (!lang) return Promise.resolve(undefined);
    set((s) => ({ byLang: { ...s.byLang, [langId]: { status: 'loading' } } }));
    // un reintento: en redes móviles o justo después de un despliegue, un trozo puede fallar una vez
    const loadOnce = () => loadCourse(lang);
    const p = loadOnce()
      .catch(() => new Promise<void>((r) => setTimeout(r, 600)).then(loadOnce))
      .then(async (content) => {
        await migrateLessonIds(langId, content.legacyLessons).catch(() => {});
        set((s) => ({ byLang: { ...s.byLang, [langId]: { status: 'ready', content } } }));
        return content;
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[contenido ${langId}]`, err);
        set((s) => ({ byLang: { ...s.byLang, [langId]: { status: 'error', error: message } } }));
        return undefined;
      })
      .finally(() => inflight.delete(langId));
    inflight.set(langId, p);
    return p;
  },
  reload: async () => {
    await Promise.all(inflight.values());
    for (const langId of Object.keys(get().byLang)) {
      const lang = getLanguage(langId);
      if (!lang) continue;
      // lo que hay en pantalla se queda hasta que llegue lo nuevo
      const content = await loadCourse(lang).catch(() => undefined);
      if (content) set((s) => ({ byLang: { ...s.byLang, [langId]: { status: 'ready', content } } }));
    }
  },
}));

if (LOCKED_EDITION)
  useAccess.subscribe((now, before) => {
    if (before.ready && now.full !== before.full) void useContentStore.getState().reload();
  });
