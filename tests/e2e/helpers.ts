import { expect, test, type Page } from '@playwright/test';

const SHOTS = process.env.E2E_SHOTS;
/**
 * Errores de consola que no son fallos de la app:
 * - audio y trazos no disponibles en los navegadores de prueba;
 * - en WebKit, `page.goto` corta las cargas en curso de la página anterior y Safari informa el
 *   import o la hoja de estilos abortados. Si el contenido de verdad no cargara, las aserciones
 *   de la prueba (textos, lecciones, ejercicios) fallarían antes. Con un fetch cortado dice «…localhost… due to
 *   access control checks»: solo se ignora en localhost, un fallo de CORS con otro servidor sí cuenta.
 */
export const IGNORED_ERRORS =
  /localhost:\d+\/\S* due to access control checks|speechSynthesis|hanzi-writer-data|Failed to load resource|Importing a module script failed|Unable to preload CSS|\[contenido \w+\]/i;

export const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png`, fullPage: false });
};

export async function onboard(page: Page, langName: string) {
  await page.goto('/');
  await expect(page).toHaveURL(/bienvenida/);
  await shot(page, '01-bienvenida');
  await page.getByLabel(/cómo te llamas/i).fill('Camilo');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: new RegExp(langName) }).click();
  await shot(page, '02-idiomas');
  await page.getByRole('button', { name: 'Continuar' }).click();
  // paso del tema: se deja el que viene (Automática, como el teléfono)
  await expect(page.getByRole('heading', { name: 'Elige tu tema' })).toBeVisible();
  await shot(page, '02a-tema');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('radio', { name: /Normal/ }).click();
  // en iPhone hay un paso extra con instrucciones de instalación antes del pacto
  const sealBtn = page.getByRole('button', { name: 'Sellar el pacto' });
  for (let i = 0; i < 2 && !(await sealBtn.isVisible()); i++) {
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.waitForTimeout(350);
  }
  // el pacto se sella tocando; el botón para entrar aparece al terminar la animación
  await sealBtn.click();
  await shot(page, '02b-pacto');
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Camilo/ })).toBeVisible();
}

/** responde cualquier ejercicio (no necesariamente bien) para avanzar */
export async function answerCurrent(page: Page) {
  const main = page.locator('main');

  const pairs = main.getByRole('group', { name: 'Español' });
  if (await pairs.count()) {
    const left = main.getByRole('group').first().getByRole('button');
    const right = pairs.getByRole('button');
    const n = await left.count();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (await left.nth(i).isDisabled()) break;
        if (await right.nth(j).isDisabled()) continue;
        await left.nth(i).click();
        await right.nth(j).click();
        await page.waitForTimeout(520);
      }
    }
    return;
  }

  if (await main.locator('[data-record], [data-rate]').count()) {
    // valorarse ya no exige grabar: se responde sin tocar el micrófono
    await main.locator('[data-rate="ok"]').click();
    return;
  }

  const blanks = main.locator('[data-blank]');
  if (await blanks.count()) {
    for (let i = 0; i < (await blanks.count()); i++) {
      await blanks.nth(i).click();
      await main.locator(`[data-option="${i}"]`).click();
    }
    return;
  }

  const options = main.getByRole('group', { name: 'Opciones' }).getByRole('button');
  if (await options.count()) {
    // ya respondida: el pie todavía no ha pintado «Continuar» (pasa en Safari lento). Se vuelve a mirar en el
    // siguiente paso; si se insistiera en tocarla, la prueba esperaría hasta agotar el tiempo
    const first = options.first();
    if (await first.isDisabled({ timeout: 2000 }).catch(() => true)) return;
    await first.click({ timeout: 5000 }).catch(() => undefined);
    return;
  }

  const bank = main.getByRole('group', { name: 'Palabras disponibles' }).getByRole('button');
  if (await bank.count()) {
    const n = await bank.count();
    for (let i = 0; i < Math.min(n, 3); i++) await bank.first().click();
    return;
  }

  const tones = main.getByRole('button', { name: /tono 1/ });
  if (await tones.count()) {
    for (let i = 0; i < (await tones.count()); i++) await tones.nth(i).click();
    return;
  }

  const input = main.locator('textarea, input').first();
  if (await input.count()) await input.fill('resposta');
}

export async function playLesson(page: Page, done = /Lección (perfecta|completada)/, maxSteps = 220) {
  for (let step = 0; step < maxSteps; step++) {
    if (await page.getByRole('heading', { name: done }).isVisible()) return;
    const footer = page.locator('footer');
    const entendido = footer.getByRole('button', { name: 'Entendido' });
    const continuar = footer.getByRole('button', { name: 'Continuar' });
    const comprobar = footer.getByRole('button', { name: 'Comprobar' });

    // una lección que la prueba dejó a medias pregunta si retomarla: se hace desde el principio
    const otraVez = page.getByRole('button', { name: 'Empezar de nuevo' });
    if (await otraVez.isVisible()) {
      await otraVez.click();
      await otraVez.waitFor({ state: 'hidden' });
    } else if (await entendido.isVisible()) {
      if (step === 0) await shot(page, '05-palabra-nueva');
      await entendido.click();
    } else if (await continuar.isVisible()) {
      await continuar.click();
    } else {
      await answerCurrent(page);
      if (await comprobar.isVisible()) {
        if (await comprobar.isEnabled()) {
          await comprobar.click();
          if (step < 12) await shot(page, `06-feedback-${step}`);
        }
      }
    }
    await page.waitForTimeout(320);
  }
  throw new Error(`La lección no terminó: ${page.url()}`);
}
