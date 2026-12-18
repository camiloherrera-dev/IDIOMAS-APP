import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard, shot } from './helpers';

/** lecciones «hechas hoy» escritas directo en la base del navegador, para llegar al tope diario sin jugarlas */
async function seedLessonsToday(page: import('@playwright/test').Page, n: number) {
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('lingo-lab');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('lessonProgress', 'readwrite');
          const now = Date.now();
          for (let i = 0; i < count; i++) {
            tx.objectStore('lessonProgress').put({
              lessonId: `de-demo-${i}`,
              langId: 'de',
              status: 'completed',
              bestScore: 1,
              completedAt: now - (i + 1) * 1000, // segundos, no minutos: cerca de la medianoche caerían en el día anterior
              _ts: now,
            });
          }
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    n,
  );
}

test('versión de prueba: solo el primer nivel, tope diario y funciones bloqueadas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  // el enlace de demo deja el dispositivo en versión de prueba
  await page.goto('/?demo=1');
  await onboard(page, 'Alemán');
  await expect(page.getByTestId('trial-card')).toBeVisible();
  await shot(page, 'prueba-01-hoy');

  // ruta: el primer nivel abierto, el segundo con el aviso de versión completa
  await page.goto('/ruta');
  // con el tope lejos no hay aviso en la ruta
  await expect(page.getByTestId('trial-cap')).toHaveCount(0);
  await expect(page.getByText(/Prueba de ubicación/)).toHaveCount(0);
  await shot(page, 'prueba-02-ruta');
  await page.getByRole('radiogroup', { name: 'Nivel' }).getByRole('radio').nth(1).click();
  await expect(page.getByTestId('trial-lock')).toBeVisible();
  await expect(page.getByRole('heading', { name: /está en la versión completa/ })).toBeVisible();
  await shot(page, 'prueba-03-nivel-bloqueado');

  // funciones fuera de la prueba
  for (const path of ['/ascenso', '/escritura', '/ubicacion', '/prueba/A1?simulacro=1', '/prueba/A2', '/barrido/A2']) {
    await page.goto(path);
    await expect(page.getByTestId('trial-lock'), path).toBeVisible();
  }
  await shot(page, 'prueba-04-funcion-bloqueada');
  // la prueba de nivel del primer nivel sí está
  await page.goto('/prueba/A1');
  await expect(page.getByTestId('trial-lock')).toHaveCount(0);

  // código malo: no desbloquea
  await page.goto('/ajustes');
  await page.getByTestId('trial-card').click();
  await page.getByLabel('Código').fill('AAAA-BBBB-CCCC-DDDD');
  await shot(page, 'prueba-05-codigo');
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(page.getByRole('alert')).toContainText('no es válido');
  await page.keyboard.press('Escape');

  // tope diario: con 3 lecciones hechas hoy, una lección nueva queda para mañana
  await page.goto('/ruta');
  // cerca del tope aparece el aviso, y al llegar la lección nueva queda para mañana
  await seedLessonsToday(page, 6);
  await page.reload(); // la escritura directa en IndexedDB no avisa a la app
  await expect(page.getByTestId('trial-cap')).toContainText('quedan 2 lecciones nuevas');
  await seedLessonsToday(page, 8);
  await page.reload(); // la escritura directa en IndexedDB no avisa a la app
  await expect(page.getByTestId('trial-cap')).toContainText('mañana sigues');
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar la primera lección' }).click();
  await expect(page.getByRole('heading', { name: 'Ya hiciste las lecciones de hoy' })).toBeVisible();
  await shot(page, 'prueba-06-tope');

  // con ?demo=0 el dispositivo vuelve a la versión normal (la prueba global está apagada en esta compilación)
  await page.goto('/?demo=0');
  await expect(page.getByRole('heading', { name: /Camilo/ })).toBeVisible();
  await expect(page.getByTestId('trial-card')).toHaveCount(0);
  await page.goto('/ascenso');
  await expect(page.getByTestId('trial-lock')).toHaveCount(0);

  expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
});

const LANGS = [
  { name: 'Chino', first: 'HSK1', second: 'HSK2', extra: ['/escritura', '/caracteres'] },
  { name: 'Alemán', first: 'A1', second: 'A2', extra: [] },
  { name: 'Portugués', first: 'A1', second: 'A2', extra: [] },
  { name: 'Inglés', first: 'A1', second: 'A2', extra: [] },
];

for (const l of LANGS) {
  test(`versión de prueba en ${l.name}: primer nivel abierto, el resto bloqueado`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/?demo=1');
    await onboard(page, l.name);
    await expect(page.getByTestId('trial-card')).toBeVisible();

    // la primera lección abre y se puede responder
    await page.getByRole('button', { name: 'Empezar la primera lección' }).click();
    await expect(page.getByTestId('trial-lock')).toHaveCount(0);
    await expect(page.locator('footer').getByRole('button').first()).toBeVisible();

    await page.goto('/ruta');
    await expect(page.getByTestId('trial-cap')).toHaveCount(0);
    // un idioma con un solo nivel publicado (portugués, por ahora) no tiene selector de nivel
    const levels = page.getByRole('radiogroup', { name: 'Nivel' });
    if (await levels.count()) {
      await levels.getByRole('radio').nth(1).click();
      await expect(page.getByTestId('trial-lock')).toBeVisible();
    }

    await page.goto(`/prueba/${l.first}`);
    await expect(page.getByTestId('trial-lock')).toHaveCount(0);
    for (const path of [`/prueba/${l.second}`, `/prueba/${l.first}?simulacro=1`, '/ascenso', ...l.extra]) {
      await page.goto(path);
      await expect(page.getByTestId('trial-lock'), path).toBeVisible();
    }
    // las lecturas del primer nivel abren; las de los demás llevan candado
    await page.goto('/lecturas');
    const open = page.locator('a[href^="/lecturas/"]').first();
    if (await open.count()) {
      await open.click();
      await expect(page.getByTestId('trial-lock')).toHaveCount(0);
    }
    expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
  });
}

test('versión de prueba: un código válido abre la versión completa', async ({ page }) => {
  const code = process.env.E2E_UNLOCK_CODE;
  test.skip(!code, 'sin E2E_UNLOCK_CODE (los códigos no están en el repo)');
  await page.goto('/?demo=1');
  await onboard(page, 'Alemán');
  await page.getByTestId('trial-card').click();
  await page.getByLabel('Código').fill(code!.toLowerCase());
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(page.getByText('Versión completa desbloqueada')).toBeVisible();
  await expect(page.getByTestId('trial-card')).toHaveCount(0);
  await page.goto('/ascenso');
  await expect(page.getByTestId('trial-lock')).toHaveCount(0);
});
