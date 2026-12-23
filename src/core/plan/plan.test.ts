import { describe, expect, it } from 'vitest';
import { effectiveCardKinds, initDemoFlag, isTrial, levelLocked } from './index';

const lang = {
  levels: [
    { id: 'A1', name: 'A1' },
    { id: 'A2', name: 'A2' },
  ],
};

describe('versión de prueba', () => {
  it('en la app con niveles cerrados decide el permiso del servidor', () => {
    expect(isTrial({ demo: false, edition: false, locked: false })).toBe(false);
    expect(isTrial({ demo: false, edition: false, locked: true, full: false })).toBe(true);
    expect(isTrial({ demo: false, edition: false, locked: true, full: true })).toBe(false);
  });

  it('en el enlace de demo todos están en prueba', () => {
    expect(isTrial({ demo: false, edition: true, full: true })).toBe(true);
  });

  it('?demo=1 esconde la versión completa en el dispositivo; ?demo=0 no la abre donde está cerrada', () => {
    initDemoFlag('?demo=1');
    expect(isTrial({ full: true })).toBe(true);
    initDemoFlag('?otra=1');
    expect(isTrial({ full: true })).toBe(true);
    initDemoFlag('?demo=0');
    expect(isTrial({ locked: false })).toBe(false);
    expect(isTrial({ locked: true, full: false })).toBe(true);
    expect(isTrial({ edition: true })).toBe(true);
  });

  it('solo abre el primer nivel y deja el repaso en tarjetas de reconocer', () => {
    expect(levelLocked(lang, 'A1', true)).toBe(false);
    expect(levelLocked(lang, 'A2', true)).toBe(true);
    expect(levelLocked(lang, 'A2', false)).toBe(false);
    expect(effectiveCardKinds(['listen', 'produce'], true)).toEqual([]);
    expect(effectiveCardKinds(['listen'], false)).toEqual(['listen']);
  });
});
