import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LingoDB } from '@/db';
import { setMeta } from '@/db/sync/account';
import { clearReminder, REMINDER_KEY } from './index';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const browser = (getRegistration: () => Promise<unknown>) => vi.stubGlobal('navigator', { serviceWorker: { getRegistration } });

describe('apagar el recordatorio al cerrar sesión', () => {
  it('si nunca se activó, no consulta al navegador ni al servidor', async () => {
    const ask = vi.fn(async () => undefined);
    const net = vi.fn();
    browser(ask);
    vi.stubGlobal('fetch', net);
    await clearReminder(new LingoDB('aviso-1'));
    expect(ask).not.toHaveBeenCalled();
    expect(net).not.toHaveBeenCalled();
  });
  it('si el navegador no contesta, sigue de todos modos y queda apagado', async () => {
    const db = new LingoDB('aviso-2');
    await setMeta(db, REMINDER_KEY, { hour: 20, at: 1, tz: 'America/Bogota', endpoint: 'https://fcm.googleapis.com/x' });
    browser(() => new Promise(() => {}));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}')),
    );
    await clearReminder(db);
    expect(await db.meta.get(REMINDER_KEY)).toBeUndefined();
  }, 6000);
});
