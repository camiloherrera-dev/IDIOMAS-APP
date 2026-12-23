import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const csp = (): string => {
  const cfg = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const all = cfg.headers.find((h) => h.source === '/(.*)');
  return all?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
};

describe('Content-Security-Policy', () => {
  it('cada <script> en línea de index.html tiene su hash en la CSP', () => {
    const html = readFileSync('index.html', 'utf8');
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(inline.length).toBeGreaterThan(0);
    for (const code of inline) {
      const hash = `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
      expect(csp(), `falta ${hash} en la CSP de vercel.json`).toContain(hash);
    }
  });

  it('no permite eval ni scripts en línea sin hash, ni marcos de otros sitios', () => {
    const policy = csp();
    const script = policy.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
  });

  it('deja usar el micrófono a la propia app («Lee en voz alta») y a nadie más', () => {
    const cfg = readFileSync('vercel.json', 'utf8');
    expect(cfg).toContain('microphone=(self)');
    expect(cfg).toContain('camera=()');
  });
});
