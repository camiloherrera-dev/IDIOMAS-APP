/**
 * Versión de prueba y versión completa.
 *
 * En la versión de prueba solo está abierto el primer nivel de cada idioma, hay un tope de
 * lecciones nuevas al día y quedan fuera los simulacros, el ascenso, la prueba de ubicación,
 * la escritura a mano, el álbum de caracteres y las tarjetas de escuchar y escribir (dictado).
 *
 * Quién está en prueba:
 * - Con VITE_TRIAL=demo, todos: es la compilación del enlace de demo (un segundo proyecto de Vercel
 *   con el mismo repo). Ver «Enlace de demo» en .env.example.
 * - Con VITE_TRIAL=1 (en Vercel), todos los perfiles creados desde TRIAL_SINCE.
 *   Los perfiles anteriores quedan con la versión completa.
 * - En cualquier caso, quien abra la app con `?demo=1` (queda guardado en ese dispositivo):
 *   sirve para mostrar la demo sin cambiar nada para los demás. `?demo=0` lo quita.
 * Se sale de la prueba con un código (`unlock`): el perfil queda con plan "full" y se sincroniza.
 *
 * Los códigos no están en el repo: solo su SHA-256. Para crear uno: npm run unlock-code
 */
import type { CardKind, Profile } from '@/db';
import type { LanguagePack } from '@/core/types';

/** SHA-256 de 'hanko:' + código (sin guiones, en mayúsculas) */
export const UNLOCK_HASHES: string[] = ['69022dd8aa9e832bde94cdbb3616f55c0fc23b6a60bd9bd64f3eafd181c15e07'];

/** tope alto, solo contra abusos: el límite real de la prueba es el nivel */
export const TRIAL_LESSONS_PER_DAY = 8;
/** la Ruta avisa del tope solo cuando quedan pocas lecciones nuevas */
export const TRIAL_CAP_NOTICE = 2;

const DEMO_KEY = 'hanko-demo';
const env = import.meta.env as Record<string, string | undefined>;
const TRIAL_GLOBAL = env.VITE_TRIAL === '1';
/** esta compilación es el enlace de demo: todo perfil empieza en la versión de prueba */
export const DEMO_EDITION = env.VITE_TRIAL === 'demo';
const TRIAL_SINCE = Date.parse(env.VITE_TRIAL_SINCE ?? '2026-12-18T00:00:00Z');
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
  global?: boolean;
  since?: number;
}

/** ¿este perfil está en la versión de prueba? */
export function isTrial(profile: Pick<Profile, 'plan' | 'createdAt'> | undefined, o: TrialOptions = {}): boolean {
  const demo = o.demo ?? readDemoFlag();
  if (demo) return true;
  if (!profile || profile.plan === 'full') return false;
  if (o.edition ?? DEMO_EDITION) return true;
  if (!(o.global ?? TRIAL_GLOBAL)) return false;
  return profile.createdAt >= (o.since ?? TRIAL_SINCE);
}

/** niveles abiertos en la prueba: solo el primero del idioma */
export const freeLevel = (lang: Pick<LanguagePack, 'levels'>) => lang.levels[0]?.id;
export const levelLocked = (lang: Pick<LanguagePack, 'levels'>, level: string | undefined, trial: boolean) =>
  trial && level !== undefined && level !== freeLevel(lang);

/** en la prueba el repaso solo tiene tarjetas de reconocer */
export const effectiveCardKinds = (kinds: CardKind[] | undefined, trial: boolean): CardKind[] => (trial ? [] : (kinds ?? []));

export function normalizeUnlockCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export async function hashUnlockCode(code: string): Promise<string> {
  const data = new TextEncoder().encode(`hanko:${normalizeUnlockCode(code)}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** comprueba el código; si vale, quita la marca de demo del dispositivo. Guardar plan "full" lo hace quien llama. */
export async function checkUnlockCode(code: string, hashes: string[] = UNLOCK_HASHES): Promise<boolean> {
  if (normalizeUnlockCode(code).length < 12) return false;
  const ok = hashes.includes(await hashUnlockCode(code));
  if (ok) {
    try {
      localStorage.removeItem(DEMO_KEY);
    } catch {
      /* modo privado */
    }
  }
  return ok;
}
