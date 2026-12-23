// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { allowedOrigins, HttpError, readJson, sameOrigin } from './http';

const req = (headers: Record<string, string>) => new Request('https://lingo.test/api/rows', { method: 'POST', headers });

describe('sameOrigin', () => {
  it('acepta el mismo origen y rechaza otros', () => {
    expect(sameOrigin(req({ origin: 'https://lingo.test' }), [])).toBe(true);
    expect(sameOrigin(req({ origin: 'https://malo.example' }), [])).toBe(false);
    expect(sameOrigin(req({ origin: 'null' }), [])).toBe(false);
  });

  it('sin Origin solo acepta Sec-Fetch-Site: same-origin', () => {
    expect(sameOrigin(req({}), [])).toBe(false);
    expect(sameOrigin(req({ 'sec-fetch-site': 'cross-site' }), [])).toBe(false);
    expect(sameOrigin(req({ 'sec-fetch-site': 'same-origin' }), [])).toBe(true);
  });

  it('acepta orígenes de ALLOWED_ORIGINS, nunca "*"', () => {
    const extra = allowedOrigins({ ALLOWED_ORIGINS: 'https://camilo.github.io/, *' });
    expect(extra).toEqual(['https://camilo.github.io']);
    expect(sameOrigin(req({ origin: 'https://camilo.github.io' }), extra)).toBe(true);
    expect(sameOrigin(req({ origin: 'https://otro.example' }), extra)).toBe(false);
  });
});

describe('readJson', () => {
  it('deja de leer al pasar el límite, sin esperar el cuerpo entero', async () => {
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(c) {
        sent += 1000;
        c.enqueue(new Uint8Array(1000).fill(97));
      },
    });
    const r = new Request('https://lingo.test/', { method: 'POST', body: endless, duplex: 'half' } as RequestInit);
    await expect(readJson(r, 5000)).rejects.toMatchObject({ status: 413 } satisfies Partial<HttpError>);
    expect(sent).toBeLessThan(20_000);
  });

  it('mide bytes, no letras', async () => {
    const r = new Request('https://lingo.test/', { method: 'POST', body: JSON.stringify({ x: '字'.repeat(40) }) });
    await expect(readJson(r, 100)).rejects.toBeInstanceOf(HttpError);
  });
});
