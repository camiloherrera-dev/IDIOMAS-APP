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
    // en un equipo sin salida de sonido (la CI con Safari) el audio no avanza: se usa la salida que da la app
    const skip = page.getByRole('button', { name: 'Seguir sin el audio' });
    await expect(next.or(skip)).toBeVisible({ timeout: 20_000 });
    if (await skip.isVisible()) await skip.click();
    await expect(next).toBeVisible();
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
  // con más de un simulacro ya no se avisa que solo hay uno
  await expect(page.getByText('Te faltan 2 exámenes')).toBeVisible();
  await expect(page.getByText(/un solo simulacro/)).toHaveCount(0);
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

test('IELTS Listening: si el audio falla, se puede reintentar o seguir', async ({ page, browserName }) => {
  let broken = true;
  await page.route('**/audio/en/ielts/*.mp3', (r) =>
    broken ? r.fulfill({ status: 503, body: '' }) : r.fulfill({ status: 200, contentType: 'audio/mpeg', body: silence }),
  );
  await onboard(page, 'Inglés');
  await page.goto('/ielts/e1/listening');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByLabel('Pregunta 1', { exact: true }).fill('pottery');
  await page.getByRole('button', { name: 'Empezar el audio ya' }).click();
  await expect(page.getByText('El audio no avanza.')).toBeVisible({ timeout: 15_000 });
  await shot(page, 'ielts-listening-sin-audio');
  await page.getByRole('button', { name: 'Seguir sin el audio' }).click();
  await expect(page.getByLabel('Pregunta 1', { exact: true })).toHaveValue('pottery');
  await page.getByRole('button', { name: 'Pasar a la siguiente parte' }).click();

  // en la parte 2 la red vuelve: reintentar lo hace sonar y termina solo
  await page.getByRole('button', { name: 'Empezar el audio ya' }).click();
  await expect(page.getByText('El audio no avanza.')).toBeVisible({ timeout: 15_000 });
  broken = false;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  const next = page.getByRole('button', { name: 'Pasar a la siguiente parte' });
  const skip = page.getByRole('button', { name: 'Seguir sin el audio' });
  // Safari en la CI no tiene salida de sonido: ahí el audio nunca avanza
  await expect(browserName === 'webkit' ? next.or(skip) : next).toBeVisible({ timeout: 20_000 });
});
