import { expect, test, type Page } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from './helpers';

const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test('paletas: elegir, sobrevivir a la recarga, modo oscuro y volver a automática', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));

  await onboard(page, 'Chino');

  await page.goto('/ajustes');
  await page.getByRole('button', { name: /Paleta de colores/ }).click();
  const sheet = page.getByRole('radiogroup', { name: 'Paleta de colores' });
  // un perfil nuevo empieza con la identidad de Seki
  await expect(sheet.getByRole('radio', { name: /Tinta y sello/ })).toHaveAttribute('aria-checked', 'true');
  await sheet.getByRole('radio', { name: /Automática/ }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-palette', /./);
  const autoBg = await bg(page);
  // el grupo del idioma activo va primero
  await expect(sheet.getByRole('region').first()).toHaveAccessibleName('Chino');
  await shot(page, 'paleta-01-selector');

  await sheet.getByRole('radio', { name: /Jade imperial/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'jade');
  await expect(sheet.getByRole('radio', { name: /Jade imperial/ })).toHaveAttribute('aria-checked', 'true');
  const jadeBg = await bg(page);
  expect(jadeBg).not.toBe(autoBg);
  await shot(page, 'paleta-02-jade');

  // otra paleta de otro idioma también sirve
  await sheet.getByRole('radio', { name: /Bauhaus/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'bauhaus');
  await page.keyboard.press('Escape');

  // tras recargar, la paleta se pinta antes de que cargue la app (script de index.html)
  await sheet.waitFor({ state: 'detached' });
  await page.reload();
  const early = await page.evaluate(() => document.documentElement.style.getPropertyValue('--pl-bg'));
  expect(early).toContain('oklch');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'bauhaus');
  await page.goto('/');
  await shot(page, 'paleta-03-hoy-bauhaus');

  // modo oscuro con la paleta
  await page.goto('/ajustes');
  await page.getByRole('radio', { name: 'Oscuro' }).click();
  await page.getByRole('button', { name: /Paleta de colores/ }).click();
  await page
    .getByRole('radiogroup', { name: 'Paleta de colores' })
    .getByRole('radio', { name: /Vino y rosa viejo/ })
    .click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'bermellon');
  await shot(page, 'paleta-04-bermellon-oscuro');
  await page.keyboard.press('Escape');
  await page.goto('/');
  await shot(page, 'paleta-05-hoy-bermellon-oscuro');

  // de vuelta a automática: se quitan las variables de la paleta
  await page.goto('/ajustes');
  await page.getByRole('radio', { name: 'Claro' }).click();
  await page.getByRole('button', { name: /Paleta de colores/ }).click();
  await page
    .getByRole('radiogroup', { name: 'Paleta de colores' })
    .getByRole('radio', { name: /Automática/ })
    .click();
  await expect(page.locator('html')).not.toHaveAttribute('data-palette', /.+/);
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--pl-bg'))).toBe('');
  expect(await page.evaluate(() => localStorage.getItem('lingo-palette'))).toBeNull();
  expect(await bg(page)).toBe(autoBg);

  expect(errors).toEqual([]);
});
