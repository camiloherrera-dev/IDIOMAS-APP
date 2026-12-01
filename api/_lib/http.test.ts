// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { allowedOrigins, sameOrigin } from './http';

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
