import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from './helpers';

const silence = readFileSync('tests/fixtures/silence.mp3');

test('IELTS: inicio con la advertencia de C1, Reading con reloj y resultado, Listening con audio de una sola vez', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !IGNORED_ERRORS.test(m.text()) && errors.push(m.text()));
  await page.route('**/audio/en/ielts/*.mp3', (r) => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: silence }));

  await onboard(page, 'Inglés');
  await page.goto('/ielts');
  await expect(page.getByTestId('ielts-advice')).toContainText('C1');
  await expect(page.getByText(/no es material oficial/i)).toBeVisible();
  await shot(page, 'ielts-inicio');

  // Reading
  await page
    .getByRole('button', { name: /^Reading/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByTestId('ielts-clock')).toContainText('60:0');
  await shot(page, 'ielts-reading');
  const tabPreguntas = page.getByRole('tab', { name: /Preguntas/ });
  if (await tabPreguntas.isVisible()) await tabPreguntas.click();
  await page.getByRole('button', { name: 'Ir a la pregunta 1', exact: true }).click();
  await page.getByRole('button', { name: 'True', exact: true }).first().click();
  await page.getByRole('button', { name: 'Entregar' }).click();
  await expect(page.getByRole('dialog')).toContainText('Te faltan 39');
  await page.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click();
  await expect(page.getByTestId('ielts-result')).toContainText('de 40 aciertos');
  await expect(page.getByTestId('ielts-result')).toContainText('menos de 4');
  await shot(page, 'ielts-reading-resultado');
  await page.getByRole('button', { name: 'Volver' }).click();

  // Listening: cada parte suena una vez y no se vuelve atrás
  await page
    .getByRole('button', { name: /^Listening/ })
    .first()
    .click();
  await expect(page.getByText(/una sola vez/)).toBeVisible();
  await page.getByRole('button', { name: 'Empezar' }).click();
  for (let part = 1; part <= 4; part++) {
    await expect(page.getByText(new RegExp(`Part ${part} ·`))).toBeVisible();
    if (part === 1) await shot(page, 'ielts-listening-parte1');
    await page.getByRole('button', { name: 'Empezar el audio ya' }).click();
    const next = page.getByRole('button', { name: part === 4 ? 'Terminar el examen' : 'Pasar a la siguiente parte' });
    await expect(next).toBeVisible({ timeout: 15_000 });
    if (part === 1) await page.getByLabel('Pregunta 1', { exact: true }).fill('pottery');
    await next.click();
  }
  await expect(page.getByTestId('ielts-result')).toContainText('de 40 aciertos');
  await expect(page.getByTestId('ielts-result')).toContainText('1 de 40');
  await shot(page, 'ielts-listening-resultado');
  expect(errors).toEqual([]);
});

test('IELTS simulacro 2: aparece en el inicio y Reading carga con sus tipos de pregunta', async ({ page }) => {
  test.setTimeout(120_000);
  await onboard(page, 'Inglés');
  await page.goto('/ielts');
  await expect(page.getByText(/Simulacro 2/)).toBeVisible();
  await expect(page.getByText('Te faltan 2 exámenes')).toHaveCount(0);
  await page.goto('/ielts/e2/reading');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByTestId('ielts-clock')).toContainText('60:0');
  await expect(page.getByRole('heading', { name: 'Rebuilding a river: the beavers of Eskmoor' })).toBeVisible();
  await shot(page, 'ielts-e2-reading');
  await page.getByRole('tab', { name: 'Passage 3' }).click();
  await expect(page.getByRole('heading', { name: 'Spacing out: why cramming fails' })).toBeVisible();
});

test('IELTS simulacro 3: Reading con titulares y banco de palabras, y Listening con plano', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('**/audio/en/ielts/*.mp3', (r) => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: silence }));
  await onboard(page, 'Inglés');
  await page.goto('/ielts');
  await expect(page.getByText(/Simulacro 3/)).toBeVisible();
  await page.goto('/ielts/e3/reading');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('heading', { name: 'The disappearing dark' })).toBeVisible();
  await shot(page, 'ielts-e3-reading');
  await page.getByRole('tab', { name: 'Passage 2' }).click();
  await expect(page.getByRole('heading', { name: /White gold/ })).toBeVisible();
});

for (const ex of ['e2', 'e3']) {
  test(`IELTS ${ex}: Listening de las cuatro partes con audio de una sola vez, sin errores y con resultado`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/audio/en/ielts/*.mp3', (r) => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: silence }));
    await onboard(page, 'Inglés');
    await page.goto(`/ielts/${ex}/listening`);
    await expect(page.getByText(/una sola vez/)).toBeVisible();
    await page.getByRole('button', { name: 'Empezar' }).click();
    for (let part = 1; part <= 4; part++) {
      await expect(page.getByText(new RegExp(`Part ${part} ·`))).toBeVisible();
      if (ex === 'e3' && part === 2) {
        await expect(page.getByRole('img', { name: /Plan of a university campus/ })).toBeVisible();
        await shot(page, 'ielts-e3-listening-plano');
      }
      await page.getByRole('button', { name: 'Empezar el audio ya' }).click();
      const next = page.getByRole('button', { name: part === 4 ? 'Terminar el examen' : 'Pasar a la siguiente parte' });
      await expect(next).toBeVisible({ timeout: 15_000 });
      await next.click();
    }
    await expect(page.getByTestId('ielts-result')).toContainText('de 40 aciertos');
    expect(errors).toEqual([]);
  });
}
