import { expect, test } from '@playwright/test';
import { answerCurrent, IGNORED_ERRORS, onboard, shot } from './helpers';

test('portugués: la prueba de ubicación tiene cuatro bloques y termina con nivel y perfil por habilidad', async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Portugués');
  await page.goto('/ubicacion');
  await expect(page.getByText(/Cuatro bloques de 14 preguntas/)).toBeVisible();
  await shot(page, 'ubicacion-pt-inicio');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByText(/Bloque 1 de 4/).first()).toBeVisible();
  await shot(page, 'ubicacion-pt-bloque1');

  // en los exámenes el pie solo tiene «Siguiente» (sin retroalimentación) y las partes abren con «Continuar»
  for (let step = 0; step < 500 && !(await page.getByTestId('nivel-por-habilidad').isVisible()); step++) {
    const footer = page.locator('footer');
    const next = footer.getByRole('button', { name: /Entendido|Siguiente|Continuar|Empezar|Terminar|Entregar/ });
    if (await next.first().isVisible()) {
      if (!(await next.first().isEnabled())) await answerCurrent(page);
      if (await next.first().isEnabled()) await next.first().click();
    } else await answerCurrent(page);
    await page.waitForTimeout(200);
  }
  await expect(page.getByTestId('nivel-por-habilidad')).toBeVisible();
  for (const skill of ['Vocabulario', 'Gramática', 'Comprensión de lectura', 'Comprensión auditiva'])
    await expect(page.getByTestId('nivel-por-habilidad').getByText(skill, { exact: true })).toBeVisible();
  await expect(page.getByText(/Bloque 4 · /)).toBeVisible();
  await shot(page, 'ubicacion-pt-resultado');
  expect(errors).toEqual([]);
});
