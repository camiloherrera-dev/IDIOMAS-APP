import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { spokenRefs } from './warm';

const manifest = { hallo: 'aaaaaaaaaa', danke: 'bbbbbbbbbb', 'wie geht es': 'cccccccccc', 'wie geht es|p1.15': 'dddddddddd' };
let calls: string[];
let live: number;
let peak: number;

beforeEach(() => {
  vi.resetModules();
  calls = [];
  live = peak = 0;
  vi.stubGlobal('Audio', class {});
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('manifest.json')) return { ok: true, json: async () => manifest };
      calls.push(url.split('/').pop()!);
      peak = Math.max(peak, ++live);
      await new Promise((r) => setTimeout(r, 1));
      live--;
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) };
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('descarga adelantada de audios', () => {
  it('baja cada audio una sola vez, también el de los hablantes de los diálogos, y omite lo que no tiene audio', async () => {
    const { warmAudio } = await import('./index');
    await warmAudio(['hallo', 'danke', 'hallo', 'sin audio', 'wie geht es'], 'de-DE');
    await vi.waitFor(() => expect(calls).toHaveLength(4));
    await warmAudio(['hallo', 'danke'], 'de-DE');
    await new Promise((r) => setTimeout(r, 10));
    expect(calls.sort()).toEqual(['aaaaaaaaaa.mp3', 'bbbbbbbbbb.mp3', 'cccccccccc.mp3', 'dddddddddd.mp3']);
    expect(peak).toBeLessThanOrEqual(6);
  });

  it('con el ahorro de datos activado no baja nada por adelantado', async () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    const { warmAudio } = await import('./index');
    await warmAudio(['hallo'], 'de-DE');
    await new Promise((r) => setTimeout(r, 10));
    expect(calls).toEqual([]);
    Object.defineProperty(navigator, 'connection', { value: undefined, configurable: true });
  });

  it('encuentra los textos dentro de un ejercicio; en chino solo los que tienen caracteres', () => {
    expect(spokenRefs({ type: 'x', options: ['你好', 'hola'], q: { term: '还', reading: 'hái' } }, 'zh-CN')).toEqual([
      '你好',
      { text: '还', reading: 'hái' },
      '还',
    ]);
  });
});
