import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from './helpers';

test('misiones, meta de examen, simulacro, álbum, jefe de unidad e interfaz en chino', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await onboard(page, 'Chino');

  // misiones del día y reto semanal en Hoy
  await expect(page.getByRole('heading', { name: 'Misiones de hoy' })).toBeVisible();
  await expect(page.getByText('Reto semanal')).toBeVisible();
  await expect(page.getByText(/\/ 3 lecciones/)).toBeVisible();

  // con meta de examen aparece la cuenta regresiva y la preparación
  await page.goto('/ajustes');
  await page.getByRole('radio', { name: 'HSK 4' }).click();
  await expect(page.getByRole('radio', { name: 'HSK 4' })).toHaveAttribute('aria-checked', 'true');
  await page.goto('/');
  await expect(page.getByText('Preparación')).toBeVisible();
  await expect(page.getByText(/Faltan \d+ días/)).toBeVisible();
  await shot(page, 'juego-01-hoy');
  await page.getByText('Preparación').scrollIntoViewIfNeeded();
  await shot(page, 'juego-01b-examen');

  // el simulacro solo mide
  await page.getByRole('button', { name: 'Hacer un simulacro' }).click();
  await expect(page.getByRole('heading', { name: 'Simulacro de HSK 4' })).toBeVisible();
  await expect(page.getByText(/no marca lecciones ni cambia tu mazo/)).toBeVisible();

  // álbum de caracteres en la biblioteca
  await page.goto('/caracteres');
  await expect(page.getByRole('heading', { name: 'Álbum de caracteres' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Caracteres' })).toBeVisible();
  await page.getByRole('button', { name: /^好:/ }).first().click();
  await expect(page.getByText(/aparece en \d+ palabras?/)).toBeVisible();
  await shot(page, 'juego-02-album');
  await page.keyboard.press('Escape');

  // jefe de unidad
  await page.goto('/jefe/zh-h1-u01');
  await expect(page.getByRole('button', { name: 'Enfrentar al jefe' })).toBeVisible();

  // la prueba de ascenso se abre al terminar las lecciones del nivel
  await page.goto('/ascenso');
  await expect(page.getByText(/Se abre cuando termines todas las lecciones de HSK 1/)).toBeVisible();

  // perfil: rango, vitrina y logros nuevos
  await page.goto('/perfil');
  await expect(page.getByRole('heading', { name: 'Aprendiz de Madera' })).toBeVisible();
  await shot(page, 'juego-05-rango');
  // lo que falta para el siguiente sello está en «Ver rangos»
  await page.getByRole('button', { name: 'Ver rangos' }).click();
  await expect(page.getByText(/Termina las lecciones de HSK 1/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Vitrina' })).toBeVisible();
  await expect(page.getByText('medallas de jefe')).toBeVisible();
  await page.getByText(/Por ganar/).click();
  await expect(page.getByText('Mil palabras')).toBeVisible();
  await page.getByRole('heading', { name: 'Vitrina' }).scrollIntoViewIfNeeded();
  await shot(page, 'juego-04-vitrina');

  // interfaz en chino, con el español a mano
  await page.goto('/ajustes');
  await page.getByText('Interfaz en chino mandarín').click();
  await expect(page.getByRole('switch', { name: /Interfaz en chino/ })).toBeChecked();
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  await expect(nav.getByText('今天')).toBeVisible();
  await expect(nav.getByText('复习')).toBeVisible();
  await expect(page.getByText('今日任务')).toBeVisible();
  await expect(nav.locator('[title="jīntiān · Hoy"]')).toBeVisible();
  await shot(page, 'juego-03-inmersion');

  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});
