import { useEffect } from 'react';
import { getPalette, PALETTE_VAR_NAMES, paletteVars, themeColor } from '@/core/palettes';
import type { LanguagePack } from '@/core/types';
import type { ThemePref } from '@/db';

/** clave que lee el script en línea de index.html para pintar la paleta antes del primer cuadro */
export const PALETTE_STORAGE_KEY = 'lingo-palette';

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* modo privado */
  }
}

/**
 * Aplica al <html>: claro/oscuro, la paleta elegida (neutros + acento) y, con la paleta
 * "auto", el acento del idioma activo. Con `paletteId` undefined (el perfil aún no carga)
 * no toca nada: así no se borra la paleta que pintó el script de index.html.
 */
export function useApplyTheme(theme: ThemePref | undefined, lang: LanguagePack | undefined, paletteId?: string) {
  const palette = getPalette(paletteId);

  useEffect(() => {
    if (paletteId === undefined) return;
    const pref = theme ?? 'system';
    store('lingo-theme', pref);
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        const media = m.getAttribute('media');
        // con preferencia "sistema" cada <meta> conserva su media query y su modo
        const forDark = pref === 'system' && media ? media.includes('dark') : dark;
        m.setAttribute('content', themeColor(palette, forDark));
        if (pref !== 'system') m.removeAttribute('media');
      });
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme, palette, paletteId]);

  useEffect(() => {
    if (paletteId === undefined) return;
    const el = document.documentElement;
    for (const name of PALETTE_VAR_NAMES) el.style.removeProperty(name);
    if (palette) {
      const vars = paletteVars(palette);
      for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
      el.dataset.palette = palette.id;
      store(PALETTE_STORAGE_KEY, JSON.stringify(vars));
    } else {
      delete el.dataset.palette;
      store(PALETTE_STORAGE_KEY, null);
      if (lang) {
        el.style.setProperty('--accent-light', lang.theme.accent);
        el.style.setProperty('--accent-dark', lang.theme.accentDark);
        el.style.setProperty('--secondary', lang.theme.secondary);
      }
    }
    if (lang) el.dataset.lang = lang.id;
  }, [lang, palette, paletteId]);
}
