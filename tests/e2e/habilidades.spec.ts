import { expect, test, type Page } from '@playwright/test';
import { answerCurrent, IGNORED_ERRORS, onboard, playLesson, shot } from './helpers';

/** responde una prueba en modo examen (sin corregir cada pregunta) hasta ver el resultado */
async function playExam(page: Page, done: RegExp, maxSteps = 200) {
  for (let step = 0; step < maxSteps; step++) {
    if (await page.getByRole('heading', { name: done }).isVisible()) return;
    const footer = page.locator('footer');
    const entendido = footer.getByRole('button', { name: 'Entendido' });
    const siguiente = footer.getByRole('button', { name: 'Siguiente' });
    if (await entendido.isVisible()) await entendido.click();
    else {
      await answerCurrent(page);
      if ((await siguiente.isVisible()) && (await siguiente.isEnabled())) await siguiente.click();
    }
    await page.waitForTimeout(200);
  }
  throw new Error(`La prueba no terminó: ${page.url()}`);
}

test('prueba de nivel sin banco (chino): nivel por habilidad al final', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await onboard(page, 'Chino');
  await page.goto('/prueba/HSK1');
  await page.getByRole('button', { name: 'Empezar la prueba' }).click();
  await playLesson(page, /HSK 1 superado|Todavía no/);
  const card = page.getByTestId('nivel-por-habilidad');
  await expect(card).toBeVisible();
  for (const s of ['Comprensión auditiva', 'Comprensión de lectura', 'Expresión escrita'])
    await expect(card.getByText(s)).toBeVisible();
  await expect(card.getByText(/^(HSK 1|Por debajo de HSK 1)$/).first()).toBeVisible();
  await shot(page, 'habilidades-zh-prueba');
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});

test('prueba de nivel con banco (inglés): las cinco habilidades con su nivel', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await onboard(page, 'Inglés');
  await page.goto('/prueba/A1');
  await page.getByRole('button', { name: /^Empezar/ }).click();
  await playExam(page, /A1 superado|Todavía no/);
  const card = page.getByTestId('nivel-por-habilidad');
  await expect(card).toBeVisible();
  for (const s of ['Comprensión auditiva', 'Comprensión de lectura', 'Expresión escrita', 'Gramática', 'Vocabulario'])
    await expect(card.getByText(s, { exact: true })).toBeVisible();
  await shot(page, 'habilidades-en-prueba');
  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});

test('perfil: barra de avance del curso que sube al terminar una lección', async ({ page }) => {
  test.setTimeout(180_000);
  await onboard(page, 'Alemán');
  await page.goto('/perfil');
  const card = page.getByTestId('avance-curso');
  await expect(card.getByText(/^0 de \d+ lecciones del curso$/)).toBeVisible();
  await expect(card.getByText(/Vas en A1/)).toBeVisible();
  await page.goto('/leccion/de-u01-l01');
  await playLesson(page);
  await page.goto('/perfil');
  await expect(card.getByText(/^1 de \d+ lecciones del curso$/)).toBeVisible();
  await shot(page, 'avance-curso');
});
