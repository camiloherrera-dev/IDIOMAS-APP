import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

test.describe('escritorio (1440 px)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('menú lateral en lugar de la barra inferior', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await onboard(page, 'Chino');

    const side = page.getByRole('complementary', { name: 'Menú lateral' });
    await expect(side).toBeVisible();
    // la barra inferior queda oculta: solo hay una navegación principal visible, la del menú
    await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(1);
    await expect(side.getByRole('navigation', { name: 'Principal' })).toBeVisible();

    await side.getByRole('link', { name: 'Biblioteca' }).click();
    await expect(page).toHaveURL(/\/palabras/);
    await side.getByRole('link', { name: 'Ajustes' }).click();
    await expect(page).toHaveURL(/\/ajustes/);

    // el idioma se cambia desde el menú, en un diálogo centrado
    await side.getByRole('button', { name: /Chino mandarín/ }).click();
    await expect(page.getByRole('dialog', { name: 'Idioma' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Idioma' })).toBeHidden();

    expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
  });

  test('atajos en la lección: números, ? y Esc', async ({ page }) => {
    await onboard(page, 'Chino');
    await page.goto('/leccion/zh-h1-u01-l1');
    await expect(page.getByRole('button', { name: 'Salir de la sesión' })).toBeVisible();

    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeHidden();

    // avanza con Enter por las tarjetas de presentación hasta el primer ejercicio con opciones
    const choice = page.locator('[data-choice="0"]').first();
    for (let i = 0; i < 40 && !(await choice.isVisible()); i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
    }
    await expect(choice).toBeVisible();
    await page.keyboard.press('1');
    await expect(choice).toHaveAttribute('aria-pressed', 'true');

    // Esc sale; si ya hay avance, antes pregunta
    await page.keyboard.press('Escape');
    const confirm = page.getByRole('dialog', { name: '¿Salir de la sesión?' });
    await expect.poll(async () => (await confirm.isVisible()) || !page.url().includes('/leccion')).toBe(true);
  });
});

test('en el celular sigue la barra inferior y no hay menú lateral', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await onboard(page, 'Chino');
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Menú lateral' })).toBeHidden();
});
