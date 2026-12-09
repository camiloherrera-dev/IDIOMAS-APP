import { expect, test, type Page } from '@playwright/test';
import { IGNORED_ERRORS, onboard, playLesson, shot } from './helpers';

/** la ficha de palabra: hoja en el celular, panel lateral en escritorio */
const wordCard = (page: Page) => page.getByRole('dialog').or(page.getByRole('complementary', { name: 'Ficha de palabra' }));

test('vocabulario por nivel y tema, con estado, ficha y práctica', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h1-u01-l1');
  await playLesson(page);

  // la biblioteca está en la barra inferior
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Biblioteca' }).click();
  await expect(page.getByRole('heading', { name: 'Vocabulario' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Biblioteca' })).toBeVisible();

  // nivel HSK 1: resumen, temas y estado
  await page.getByRole('radio', { name: 'HSK 1' }).click();
  await expect(page).toHaveURL(/nivel=HSK1/);
  const main = page.locator('main, body');
  await expect(main.getByText(/aprendiendo · \d+ sin ver/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 3 }).first()).toBeVisible();
  await shot(page, 'voc-01-hsk1');

  // filtro: solo las que estoy aprendiendo
  await page.getByRole('radio', { name: 'Aprendiendo' }).click();
  const rows = page.locator('ul.card > li');
  await expect(rows.first()).toBeVisible();
  expect(await page.getByLabel('Sin ver').count()).toBe(0);

  // ocultar significados y revelar uno
  await page.getByText('Ocultar significados').click();
  await page
    .getByRole('button', { name: /^Ver el significado de/ })
    .first()
    .click();

  // ficha: estado, lección donde se enseña y botón de práctica
  await rows.first().getByRole('button').first().click();
  await expect(page.getByText('Se enseña en')).toBeVisible();
  await expect(wordCard(page).getByText('Aprendiendo', { exact: true })).toBeVisible();
  await shot(page, 'voc-02-ficha');
  await page.getByRole('button', { name: 'Practicar esta palabra' }).click();
  await expect(page.getByText(/Libre · /)).toBeVisible();

  // desde el perfil, cada nivel de la cobertura lleva a sus palabras
  await page.goto('/perfil');
  await page.getByRole('link', { name: /HSK 2/ }).click();
  await expect(page).toHaveURL(/palabras\?nivel=HSK2/);
  await expect(page.getByText(/HSK 2: 0 sabidas/)).toBeVisible();

  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});

test('alemán: artículo con color, plural, búsqueda por plural, filtro der/die/das y cobertura', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Alemán');
  await page.goto('/palabras?nivel=A1');
  await expect(page.getByRole('heading', { name: 'Vocabulario' })).toBeVisible();

  // la búsqueda por el plural encuentra la palabra, que se muestra con su artículo y su plural
  await page.getByRole('searchbox', { name: 'Buscar palabra' }).fill('tische');
  const row = page.locator('ul.card > li').filter({ hasText: 'Tisch' });
  await expect(row).toHaveCount(1);
  await expect(row.getByText('der', { exact: true })).toHaveClass(/text-der/);
  await expect(row.getByText(/die Tische/)).toBeVisible();
  await shot(page, 'voc-de-01-busqueda');

  // la ficha muestra el género y el plural junto al nivel
  await row.getByRole('button').first().click();
  const sheet = wordCard(page);
  await expect(sheet.getByText('Masculino', { exact: true })).toBeVisible();
  await expect(sheet.getByText('Plural: die Tische', { exact: true })).toBeVisible();
  await shot(page, 'voc-de-02-ficha');
  await page.keyboard.press('Escape');

  // filtro por artículo: con «das» solo quedan neutros
  await page.getByRole('searchbox', { name: 'Buscar palabra' }).fill('');
  await page.getByRole('radio', { name: 'das', exact: true }).click();
  const leads = page.locator('ul.card > li .text-der, ul.card > li .text-die');
  await expect(page.locator('ul.card > li .text-das').first()).toBeVisible();
  await expect(leads).toHaveCount(0);
  await shot(page, 'voc-de-03-das');

  // el perfil muestra el vocabulario por nivel y enlaza a cada uno
  await page.goto('/perfil');
  await page.getByRole('link', { name: /^B1/ }).click();
  await expect(page).toHaveURL(/palabras\?nivel=B1/);

  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
