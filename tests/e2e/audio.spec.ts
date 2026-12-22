import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

const CASES = [
  ...['zh-h2-u01-l1', 'zh-h3-u01-l1', 'zh-h4-u02-l1'].map((lesson) => ({ lesson, lang: 'zh', name: 'Chino' })),
  // alemán: la primera lección de A1 y una de B1 con frases largas
  ...['de-u01-l01', 'de-u14-l01'].map((lesson) => ({ lesson, lang: 'de', name: 'Alemán' })),
  // portugués: la primera lección de A1 y una de la unidad de rutina
  ...['pt-u01-l01', 'pt-a1-rotina-l1'].map((lesson) => ({ lesson, lang: 'pt', name: 'Portugués' })),
];

for (const { lesson, lang, name } of CASES) {
  test(`${name.toLowerCase()}: suena con el audio pregrabado al tocar escuchar (${lesson})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    // los MP3 se precargan al abrir la lección: se anotan todos desde el principio
    const mp3s: string[] = [];
    page.on('response', (r) => {
      if (new RegExp(`/audio/${lang}/[0-9a-f]{10}\\.mp3$`).test(r.url()) && r.status() < 400) mp3s.push(r.url());
    });
    // se registra qué fuente usa cada <audio> al reproducir
    await page.addInitScript(() => {
      const w = window as unknown as { __played: string[] };
      w.__played = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        w.__played.push(this.src);
        return play.call(this);
      };
    });

    await onboard(page, name);
    await page.goto(`/leccion/${lesson}`);
    const speak = page.getByRole('button', { name: /^Escuchar/ }).first();
    await expect(speak).toBeVisible();
    await expect.poll(() => mp3s.length).toBeGreaterThan(0);
    // el tipo se pide aparte: WebKit a veces informa sin encabezados las respuestas que pasan por el service worker
    const direct = await page.request.get(mp3s[0]);
    expect(direct.status()).toBe(200);
    expect(direct.headers()['content-type']).toMatch(/audio/);
    expect((await direct.body()).length).toBeGreaterThan(1000);

    // precargado: suena desde memoria (blob), sin esperar a la red
    await page.waitForTimeout(500);
    await speak.click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __played: string[] }).__played))
      .toContainEqual(expect.stringMatching(/^blob:/));

    expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
  });
}
