/**
 * Versión de prueba y versión completa.
 *
 * En la versión de prueba solo está abierto el primer nivel de cada idioma, hay un tope de
 * lecciones nuevas al día y quedan fuera los simulacros, el ascenso, la prueba de ubicación,
 * la escritura a mano, el álbum de caracteres y las tarjetas de escuchar y escribir (dictado).
 *
 * Quién está en prueba:
 * - Con VITE_LOCKED=1 (la app con cuentas), quien no tiene permiso en el servidor (src/core/access). Los demás
 *   niveles no van en la compilación: los entrega /api/content a quien lo tiene.
 * - Con VITE_TRIAL=demo, todos: es la compilación del enlace de demo (un segundo proyecto de Vercel con el
 *   mismo repo). Esa compilación no trae los demás niveles ni tiene cuentas.
 * - En cualquier caso, quien abra la app con `?demo=1` (queda guardado en ese dispositivo): sirve para mostrar
 *   cómo se ve la prueba. `?demo=0` lo quita. Solo esconde cosas; no abre nada.
 */
import type { CardKind } from '@/db';
import { LOCKED_EDITION, useAccess } from '@/core/access';
import type { LanguagePack } from '@/core/types';

/** tope alto, solo contra abusos: el límite real de la prueba es el nivel */
export const TRIAL_LESSONS_PER_DAY = 8;
/** la Ruta avisa del tope solo cuando quedan pocas lecciones nuevas */
export const TRIAL_CAP_NOTICE = 2;

const DEMO_KEY = 'hanko-demo';
const env = import.meta.env as Record<string, string | undefined>;
/** esta compilación es el enlace de demo: todo perfil empieza en la versión de prueba */
export const DEMO_EDITION = env.VITE_TRIAL === 'demo';
/** la app con cuentas, para el enlace de la demo (opcional) */
export const APP_URL = env.VITE_APP_URL || undefined;
/** enlace o correo para pedir la versión completa (opcional) */
export const CONTACT_URL = env.VITE_CONTACT_URL || undefined;

function readDemoFlag(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === '1';
  } catch {
    return false;
  }
}

/** lee ?demo=1 / ?demo=0 al abrir la app y lo guarda en el dispositivo */
export function initDemoFlag(search = typeof location === 'undefined' ? '' : location.search) {
  const v = new URLSearchParams(search).get('demo');
  if (v !== '1' && v !== '0') return;
  try {
    if (v === '1') localStorage.setItem(DEMO_KEY, '1');
    else localStorage.removeItem(DEMO_KEY);
  } catch {
    /* modo privado */
  }
}

export interface TrialOptions {
  demo?: boolean;
  edition?: boolean;
  locked?: boolean;
  full?: boolean;
}

/** ¿está en la versión de prueba? (en componentes, useTrial) */
export function isTrial(o: TrialOptions = {}): boolean {
  if (o.demo ?? readDemoFlag()) return true;
  if (o.edition ?? DEMO_EDITION) return true;
  return (o.locked ?? LOCKED_EDITION) && !(o.full ?? useAccess.getState().full);
}

/** niveles abiertos en la prueba: solo el primero del idioma */
export const freeLevel = (lang: Pick<LanguagePack, 'levels'>) => lang.levels[0]?.id;
export const levelLocked = (lang: Pick<LanguagePack, 'levels'>, level: string | undefined, trial: boolean) =>
  trial && level !== undefined && level !== freeLevel(lang);

/** en la prueba el repaso solo tiene tarjetas de reconocer */
export const effectiveCardKinds = (kinds: CardKind[] | undefined, trial: boolean): CardKind[] => (trial ? [] : (kinds ?? []));
