import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

/**
 * Escucha: cada diálogo suena solo al aparecer (también al pasar al siguiente), con el audio pregrabado desde
 * memoria y sin caer a la voz del navegador, que es la robótica.
 */
test('escucha: los diálogos suenan solos al pasar de pregunta, con audio pregrabado', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    const w = window as unknown as { __played: string[]; __tts: string[] };
    w.__played = [];
    w.__tts = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (!this.src.startsWith('data:')) w.__played.push(this.src);
      return play.call(this);
    };
    if (typeof speechSynthesis !== 'undefined') {
      const speak = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
        if (u.text.trim()) w.__tts.push(u.text);
        speak(u);
      };
    }
  });
  const played = () => page.evaluate(() => (window as unknown as { __played: string[] }).__played);

  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h3-e1');
  await expect(page.getByRole('heading', { name: 'Escucha el diálogo' })).toBeVisible();
  // el primero suena solo, sin tocar el botón
  await expect.poll(async () => (await played()).length, { timeout: 15_000 }).toBeGreaterThan(0);

  for (let i = 0; i < 3; i++) {
    const before = (await played()).length;
    await page.getByRole('group', { name: 'Opciones' }).getByRole('button').first().click();
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await page.getByRole('button', { name: /Continuar|Siguiente/ }).click();
    await expect(page.getByRole('heading', { name: 'Escucha el diálogo' })).toBeVisible();
    // el siguiente diálogo arranca sin tocar «Escuchar»
    await expect.poll(async () => (await played()).length, { timeout: 15_000 }).toBeGreaterThan(before);
  }
  const all = await played();
  // desde memoria: nada de pedir cada turno a la red al tocarle
  expect(all.filter((s) => !s.startsWith('blob:'))).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __tts: string[] }).__tts)).toEqual([]);
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
