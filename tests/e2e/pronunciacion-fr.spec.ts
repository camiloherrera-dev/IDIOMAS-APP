import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson } from './helpers';

/** A1 de francés abre con la unidad de pronunciación: guía, pares mínimos que se oyen al comprobar y dictado */
test('francés: la unidad de pronunciación de A1 se puede estudiar', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Francés');
  await page.goto('/ruta');
  await expect(page.getByRole('heading', { name: 'Pronunciación: sonidos y letras' })).toBeVisible();
  await page.screenshot({ path: 'test-results/pron-fr-ruta.png', fullPage: false });

  // la guía de la primera lección
  await page.goto('/leccion/fr-a1-p2');
  await expect(page.getByRole('heading', { name: 'Pronunciación 2: u y ou' })).toBeVisible();
  await page.screenshot({ path: 'test-results/pron-fr-guia.png', fullPage: false });

  // un par mínimo: el texto no aparece hasta comprobar, y entonces se ven las dos palabras con su significado
  const footer = page.locator('footer');
  for (let i = 0; i < 8; i++) {
    if (await page.getByRole('heading', { name: '¿Cuál oyes?' }).isVisible()) break;
    const next = footer.getByRole('button', { name: /Entendido|Continuar|Empezar/ });
    if (await next.isVisible()) await next.click();
    await page.waitForTimeout(300);
  }
  await expect(page.getByRole('heading', { name: '¿Cuál oyes?' })).toBeVisible();
  await expect(page.getByTestId('subtitulo')).toHaveCount(0);
  await page.getByRole('group', { name: 'Opciones' }).getByRole('button').first().click();
  await footer.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('list', { name: 'Cómo suena cada una' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Escuchar «/ })).toHaveCount(2);
  await page.screenshot({ path: 'test-results/pron-fr-par.png', fullPage: false });

  for (const id of ['fr-a1-p1', 'fr-a1-p6', 'fr-a1-p8']) {
    await page.goto(`/leccion/${id}`);
    await playLesson(page);
  }
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
