/**
 * ¿Esta cuenta tiene la versión completa? Lo decide el servidor (/api/entitlement); aquí solo se recuerda la
 * respuesta para abrir la app sin conexión. Cambiarla a mano no sirve de nada: los niveles los entrega
 * /api/content, que lo comprueba otra vez.
 */
import { create } from 'zustand';
import { db, type LingoDB } from '@/db';
import { getMeta, setMeta } from '@/db/sync/account';
import { clearParts } from './parts';

declare const __COURSE_LOCKED__: Record<string, Record<string, number>>;

/** lecciones de cada nivel que no va en esta compilación: { de: { A2: 60, … } }; vacío si van todos */
export const LOCKED_LEVELS: Record<string, Record<string, number>> = typeof __COURSE_LOCKED__ === 'undefined'
  ? {}
  : __COURSE_LOCKED__;

const env = import.meta.env as Record<string, string | undefined>;
/** esta compilación pide permiso para los niveles después del primero */
export const LOCKED_EDITION = env.VITE_LOCKED === '1' && env.VITE_TRIAL !== 'demo';

interface Saved {
  user: string;
  full: boolean;
  expiresAt: number | null;
  checkedAt: number;
}
/** sin conexión, el permiso vale lo mismo que una sesión */
const OFFLINE_DAYS = 60;

export const useAccess = create<{ ready: boolean; full: boolean }>(() => ({ ready: !LOCKED_EDITION, full: false }));

const valid = (s: Saved | null) =>
  Boolean(s?.full && (s.expiresAt === null || s.expiresAt > Date.now()) && Date.now() - s.checkedAt < OFFLINE_DAYS * 86_400_000);

let restored: Promise<void> | null = null;
/** lee el permiso guardado (una vez, al abrir) */
export function restoreAccess(database: LingoDB = db): Promise<void> {
  restored ??= (async () => {
    if (!LOCKED_EDITION) return;
    const saved = await getMeta<Saved | null>(database, 'access', null).catch(() => null);
    useAccess.setState({ ready: true, full: valid(saved) });
  })();
  return restored;
}

async function keep(database: LingoDB, user: string, body: { full?: unknown; expiresAt?: unknown }) {
  const full = body.full === true;
  const expiresAt = typeof body.expiresAt === 'number' ? body.expiresAt : null;
  await setMeta(database, 'access', { user, full, expiresAt, checkedAt: Date.now() } satisfies Saved);
  if (!full) await clearParts();
  useAccess.setState({ ready: true, full });
}

const URL_ = `${import.meta.env.BASE_URL}api/entitlement`;

/** pregunta al servidor al iniciar sesión o abrir la app. Sin red se queda lo guardado, si es de la misma cuenta. */
export async function refreshAccess(user: string, database: LingoDB = db): Promise<void> {
  if (!LOCKED_EDITION) return;
  await restoreAccess(database);
  const saved = await getMeta<Saved | null>(database, 'access', null);
  if (saved && saved.user !== user) await clearAccess(database);
  try {
    const res = await fetch(URL_, { credentials: 'same-origin' });
    if (res.ok) await keep(database, user, (await res.json()) as object);
  } catch {
    /* sin conexión */
  }
}

/** al cerrar la sesión o borrar la cuenta: el contenido de la versión completa sale del dispositivo */
export async function clearAccess(database: LingoDB = db): Promise<void> {
  if (!LOCKED_EDITION) return;
  await database.meta.delete('access');
  await clearParts();
  useAccess.setState({ ready: true, full: false });
}

export async function redeemCode(
  user: string,
  code: string,
  database: LingoDB = db,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(URL_, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const body = (await res.json().catch(() => ({}))) as { full?: boolean; error?: string };
    if (!res.ok) return { ok: false, error: body.error ?? `Error del servidor (${res.status}).` };
    await keep(database, user, body);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor.' };
  }
}
