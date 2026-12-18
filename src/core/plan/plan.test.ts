import { describe, expect, it } from 'vitest';
import {
  checkUnlockCode,
  effectiveCardKinds,
  hashUnlockCode,
  initDemoFlag,
  isTrial,
  levelLocked,
  normalizeUnlockCode,
} from './index';

const lang = {
  levels: [
    { id: 'A1', name: 'A1' },
    { id: 'A2', name: 'A2' },
  ],
};
const since = Date.parse('2026-12-18T00:00:00Z');

describe('versión de prueba', () => {
  it('apagada por defecto; con la variable global aplica a los perfiles nuevos', () => {
    const nuevo = { createdAt: since + 1000 };
    const viejo = { createdAt: since - 1000 };
    expect(isTrial(nuevo, { demo: false, edition: false, global: false, since })).toBe(false);
    expect(isTrial(nuevo, { demo: false, edition: false, global: true, since })).toBe(true);
    expect(isTrial(viejo, { demo: false, edition: false, global: true, since })).toBe(false);
    expect(isTrial({ ...nuevo, plan: 'full' as const }, { demo: false, edition: false, global: true, since })).toBe(false);
  });

  it('la compilación del enlace de demo pone a todos en prueba, salvo con un código', () => {
    const viejo = { createdAt: 0 };
    expect(isTrial(viejo, { demo: false, edition: true, global: false })).toBe(true);
    expect(isTrial({ ...viejo, plan: 'full' as const }, { demo: false, edition: true })).toBe(false);
    expect(isTrial(viejo, { demo: false, edition: false, global: false })).toBe(false);
  });

  it('el enlace de demo la activa en el dispositivo, y ?demo=0 la quita', () => {
    initDemoFlag('?demo=1');
    expect(isTrial({ createdAt: 0, plan: 'full' })).toBe(true);
    initDemoFlag('?otra=1');
    expect(isTrial({ createdAt: 0 })).toBe(true);
    initDemoFlag('?demo=0');
    expect(isTrial({ createdAt: 0 })).toBe(false);
  });

  it('solo abre el primer nivel y deja el repaso en tarjetas de reconocer', () => {
    expect(levelLocked(lang, 'A1', true)).toBe(false);
    expect(levelLocked(lang, 'A2', true)).toBe(true);
    expect(levelLocked(lang, 'A2', false)).toBe(false);
    expect(effectiveCardKinds(['listen', 'produce'], true)).toEqual([]);
    expect(effectiveCardKinds(['listen'], false)).toEqual(['listen']);
  });

  it('valida códigos por su hash, sin importar guiones ni minúsculas', async () => {
    const code = 'ABCD-EFGH-JKLM-NPQR';
    const hashes = [await hashUnlockCode(code)];
    expect(normalizeUnlockCode(' abcd-efgh jklm-npqr ')).toBe('ABCDEFGHJKLMNPQR');
    expect(await checkUnlockCode('abcd efgh jklm npqr', hashes)).toBe(true);
    expect(await checkUnlockCode('ABCD-EFGH-JKLM-NPQX', hashes)).toBe(false);
    expect(await checkUnlockCode('abc', hashes)).toBe(false);
    initDemoFlag('?demo=1');
    await checkUnlockCode(code, hashes);
    expect(isTrial({ createdAt: 0 })).toBe(false); // el código saca al dispositivo del modo demo
  });
});
