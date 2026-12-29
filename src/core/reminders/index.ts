/**
 * Recordatorio diario en este dispositivo (Web Push). La hora se guarda aquí (`meta`, no viaja con la cuenta:
 * cada dispositivo decide si avisa) y en el servidor, que es quien envía.
 */
import { isIOS, isStandalone } from '@/app/InstallBanner';
import { db, type LingoDB } from '@/db';
import { getMeta, setMeta } from '@/db/sync/account';

const KEY = 'reminder';
const URL_API = `${import.meta.env.BASE_URL}api/reminders`;

export interface ReminderState {
  hour: number;
  /** última vez que se confirmó con el servidor */
  at: number;
  tz: string;
  endpoint: string;
}

export type PushSupport = 'ok' | 'install' | 'denied' | 'unsupported';

/** ¿se puede avisar en este dispositivo? En iPhone solo con la app instalada en la pantalla de inicio (iOS 16.4 o más) */
export function pushSupport(): PushSupport {
  if (typeof window === 'undefined') return 'unsupported';
  const has = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIOS() && !isStandalone()) return 'install';
  if (!has) return 'unsupported';
  return Notification.permission === 'denied' ? 'denied' : 'ok';
}

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota';

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const s = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function call(method: 'POST' | 'DELETE', body: unknown) {
  let res: Response;
  try {
    res = await fetch(URL_API, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Sin conexión. Inténtalo de nuevo cuando tengas internet.');
  }
  if (res.ok) return;
  const j = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new Error(j?.error ?? 'No se pudo guardar el recordatorio.');
}

/** el service worker registrado; `ready` no termina nunca si no hay ninguno (modo desarrollo) */
async function registration(): Promise<ServiceWorkerRegistration> {
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
  if (!reg) throw new Error('La app aún se está instalando. Espera unos segundos y vuelve a intentarlo.');
  return reg;
}

async function subscribe(vapid: string, hour: number, database: LingoDB) {
  const reg = await registration();
  const applicationServerKey = keyBytes(vapid);
  let sub = await reg.pushManager.getSubscription();
  // una suscripción hecha con otra clave ya no sirve
  const used = sub?.options.applicationServerKey;
  if (sub && used && String(new Uint8Array(used)) !== String(applicationServerKey)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  const { keys } = sub.toJSON();
  const tz = timeZone();
  await call('POST', { endpoint: sub.endpoint, p256dh: keys?.p256dh, auth: keys?.auth, hour, tz });
  const state: ReminderState = { hour, at: Date.now(), tz, endpoint: sub.endpoint };
  await setMeta(database, KEY, state);
}

/** activa el recordatorio o le cambia la hora. Llamar desde un toque: pide el permiso si falta. */
export async function setReminder(vapid: string, hour: number, database: LingoDB = db): Promise<'on' | 'denied'> {
  // lo primero, sin esperas antes: Safari solo pregunta si viene directo del toque
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return 'denied';
  await subscribe(vapid, hour, database);
  return 'on';
}

/**
 * Lo apaga en este dispositivo. Aunque el servidor no responda, el navegador deja de recibir avisos. Se usa también al
 * cerrar sesión: si nunca se activó no consulta nada, y si el navegador no contesta no la deja esperando.
 */
export async function clearReminder(database: LingoDB = db): Promise<void> {
  const state = await getMeta<ReminderState | null>(database, KEY, null);
  if (!state) return;
  await database.meta.delete(KEY);
  const off = async () => {
    await call('DELETE', { endpoint: state.endpoint }).catch(() => undefined);
    const reg = await navigator.serviceWorker?.getRegistration();
    await (await reg?.pushManager?.getSubscription())?.unsubscribe();
  };
  await Promise.race([off().catch(() => undefined), new Promise((r) => setTimeout(r, 3000))]);
}

export const testReminder = async (database: LingoDB = db) => {
  const state = await getMeta<ReminderState | null>(database, KEY, null);
  await call('POST', { endpoint: state?.endpoint, test: true });
};

const REFRESH_MS = 24 * 3600_000;

/**
 * Al abrir la app con la sesión iniciada: si el recordatorio está activo aquí, lo renueva una vez al día, al cambiar de
 * zona horaria o si el navegador cambió la suscripción (pasa al salir de una versión vieja). Nunca pide permiso.
 */
export async function refreshReminder(vapid: string | null, database: LingoDB = db): Promise<void> {
  try {
    const state = await getMeta<ReminderState | null>(database, KEY, null);
    if (!state || !vapid || pushSupport() !== 'ok' || Notification.permission !== 'granted') return;
    const sub = await (await registration()).pushManager.getSubscription();
    const fresh = sub?.endpoint === state.endpoint && state.tz === timeZone() && Date.now() - state.at < REFRESH_MS;
    if (!fresh) await subscribe(vapid, state.hour, database);
  } catch {
    // se intenta de nuevo la próxima vez que se abra
  }
}

export const REMINDER_KEY = KEY;
