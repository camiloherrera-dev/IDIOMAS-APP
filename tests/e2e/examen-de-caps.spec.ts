import { expect, test } from '@playwright/test';
import { answerCurrent, IGNORED_ERRORS, onboard, shot } from './helpers';

for (const [name, url] of [
  ['prueba-b2', '/prueba/B2'],
  ['simulacro-b1', '/prueba/B1?simulacro=1'],
  ['simulacro-b2', '/prueba/B2?simulacro=1'],
  ['prueba-a1', '/prueba/A1'],
] as const)
  test(`capturas ${name}`, async ({ page }) => {
    test.setTimeout(420_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await onboard(page, 'Alemán');
    await page.goto(url);
    await page.waitForTimeout(1200);
    await shot(page, `${name}-000-inicio`);
    await page
      .getByRole('button', { name: /Empezar/ })
      .first()
      .click();
    const footer = page.locator('footer');
    let n = 0;
    for (let step = 0; step < 400 && !(await page.getByTestId('nivel-por-habilidad').isVisible()); step++) {
      const next = footer.getByRole('button', { name: /Entendido|Siguiente|Continuar|Empezar|Terminar|Entregar/ });
      if (await next.first().isVisible()) {
        if (!(await next.first().isEnabled())) {
          await answerCurrent(page);
          n++;
          await shot(page, `${name}-${String(n).padStart(3, '0')}`);
        }
        if (await next.first().isEnabled()) await next.first().click();
      } else await answerCurrent(page);
      await page.waitForTimeout(150);
    }
    await expect(page.getByTestId('nivel-por-habilidad')).toBeVisible();
    await shot(page, `${name}-999-fin`);
    expect(errors).toEqual([]);
  });
