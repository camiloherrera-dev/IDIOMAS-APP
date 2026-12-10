import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

/**
 * Capturas de un idioma para revisar a ojo (textos cortados, desbordes, títulos largos).
 * Solo corre con CAPTURAS=<idioma> y SHOTS=<carpeta>; lo lanza .github/workflows/capturas.yml.
 */
const LANG = process.env.CAPTURAS ?? '';
const NAMES: Record<string, string> = { de: 'Alemán', zh: 'Chino', pt: 'Portugués' };
const PAGES: Record<string, string[]> = {
  de: [
    '/',
    '/ruta',
    '/leccion/de-u01-l01',
    '/leccion/de-u14-l01',
    '/palabras?nivel=B2',
    '/perfil',
    '/ascenso',
    '/guias',
    '/guias/konjunktiv-i',
    '/repasar',
    '/ajustes',
    '/prueba/B1',
  ],
};

for (const width of [390, 1440]) {
  test(`capturas ${LANG} a ${width} px`, async ({ page }) => {
    test.skip(!LANG || !process.env.SHOTS, 'solo con CAPTURAS y SHOTS');
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    await onboard(page, NAMES[LANG]);
    for (const path of PAGES[LANG] ?? ['/']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);
      const name = path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'hoy';
      await page.screenshot({ path: `${process.env.SHOTS}/${LANG}-${width}-${name}.png`, fullPage: true });
    }
    expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
  });
}
