import { expect, test } from '@playwright/test';
import { onboard, shot } from './helpers';

test('perfil: tutor con IA abierto en la versión completa y con candado en la prueba', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.goto('/perfil');
  const card = page.getByTestId('tutor-card');
  await expect(card.getByRole('button', { name: 'Copiar prompt del tutor' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Copiar contexto de hoy' })).toBeVisible();
  await shot(page, 'tutor-01-completa');
  await page.evaluate(() => localStorage.setItem('hanko-demo', '1'));
  await page.reload();
  await expect(card.getByRole('button', { name: 'Tengo un código' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Copiar prompt del tutor' })).toHaveCount(0);
  await shot(page, 'tutor-02-bloqueado');
});
