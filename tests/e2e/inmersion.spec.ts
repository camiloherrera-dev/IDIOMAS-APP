import { expect, test } from '@playwright/test';
import { onboard, shot } from './helpers';

const CASES = [
  {
    name: 'Inglés',
    lang: 'en',
    today: 'Today',
    path: 'Path',
    title: 'Wood Apprentice',
    seal: 'Wood Seal',
    sweep: 'Quick review: A1',
  },
  {
    name: 'Francés',
    lang: 'fr',
    today: 'Aujourd’hui',
    path: 'Parcours',
    title: 'Apprenti de Bois',
    seal: 'Sceau de Bois',
    sweep: 'Révision rapide : A1',
  },
  {
    name: 'Alemán',
    lang: 'de',
    today: 'Heute',
    path: 'Lernpfad',
    title: 'Holz-Lehrling',
    seal: 'Holzsiegel',
    sweep: 'Schnelldurchgang: A1',
  },
  {
    name: 'Portugués',
    lang: 'pt',
    today: 'Hoje',
    path: 'Trilha',
    title: 'Aprendiz de Madeira',
    seal: 'Selo de Madeira',
    sweep: 'Revisão rápida: A1',
  },
  { name: 'Chino', lang: 'zh', today: '今天', path: '路线', title: '木印学徒', seal: '木印', sweep: 'HSK 1快速复习' },
];

for (const c of CASES) {
  test(`inmersión en ${c.name.toLowerCase()}: menú y títulos de rango en el idioma`, async ({ page }) => {
    await onboard(page, c.name);
    // un perfil nuevo empieza con la identidad de Seki en claro
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'seki');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await shot(page, `inmersion-${c.lang}-0-hoy-es`);
    await page.goto('/ajustes');
    await page.getByText(/^Interfaz en/).click();
    await expect(page.getByRole('switch', { name: /Interfaz en/ })).toBeChecked();
    await page.goto('/');
    const nav = page.getByRole('navigation').filter({ visible: true }).first();
    await expect(nav.getByText(c.today, { exact: true })).toBeVisible();
    await expect(nav.getByText(c.path, { exact: true })).toBeVisible();
    await shot(page, `inmersion-${c.lang}-1-hoy`);
    await page.goto('/perfil');
    const card = page.getByRole('region', { name: 'Tu rango' });
    await expect(card.getByRole('heading', { name: c.title })).toBeVisible();
    await expect(card.getByText('Aprendiz de Madera', { exact: true })).toBeVisible();
    await expect(card.getByText(c.seal, { exact: true })).toBeVisible();
    await shot(page, `inmersion-${c.lang}-2-perfil`);
    // la ruta y el repaso rápido también van en el idioma
    await page.goto('/ruta');
    await expect(page.getByRole('heading', { name: c.path, exact: true })).toBeVisible();
    await page.goto(`/barrido/${c.lang === 'zh' ? 'HSK1' : 'A1'}`);
    await expect(page.getByRole('heading', { name: c.sweep })).toBeVisible();
    await page.goto('/perfil');
    await expect(card.getByRole('heading', { name: c.title })).toBeVisible();
    // en 390 px nada se sale de la pantalla
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
  });
}
