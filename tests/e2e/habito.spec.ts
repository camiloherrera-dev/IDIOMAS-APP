import { expect, test, type Page } from '@playwright/test';
import { onboard, playLesson, shot } from './helpers';

type Row = Record<string, unknown>;

/** escribe filas en la base local de la app */
async function seed(page: Page, table: string, rows: Row[]) {
  await page.evaluate(
    ([t, rs]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('lingo-lab');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(t, 'readwrite');
          for (const r of rs) tx.objectStore(t).put(r);
          tx.oncomplete = () => (open.result.close(), resolve());
          tx.onerror = () => reject(tx.error);
        };
      }),
    [table, rows] as const,
  );
}
const day = (date: string, langId: string, ms: number, lesson: number, reviews: number): Row => ({
  key: `${date}:${langId}`,
  date,
  langId,
  xp: 60,
  ms,
  reviews,
  answered: 20,
  correct: 18,
  counts: { lesson, newLesson: lesson },
});

test('primer sello: se estampa al terminar la primera lección y no se repite', async ({ page }) => {
  await onboard(page, 'Alemán');
  await page.getByRole('button', { name: 'Empezar la primera lección' }).click();
  await playLesson(page);
  const seal = page.getByRole('region', { name: 'Tu primer sello' });
  await expect(seal).toBeVisible();
  await shot(page, 'sello-1');
  await seal.getByRole('button', { name: 'Estampar mi primer sello' }).click();
  await expect(seal.getByText(/El siguiente llega al aprobar A1: Sello de Bambú/)).toBeVisible();
  await expect(seal.getByRole('button', { name: 'Compartir' })).toBeVisible();
  await shot(page, 'sello-2');

  await page.getByRole('button', { name: 'Siguiente lección' }).click();
  await playLesson(page);
  await expect(page.getByRole('region', { name: 'Tu primer sello' })).toHaveCount(0);

  await page.goto('/perfil');
  await expect(page.getByRole('heading', { name: 'Primeros sellos' })).toBeVisible();
});

test('tu semana: se abre sola una vez, resume la semana y se puede volver a ver', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-04T09:00:00') }); // lunes: la semana fue del 28 dic. al 3 ene.
  await onboard(page, 'Alemán');
  await seed(page, 'dailyStats', [
    day('2026-12-22', 'de', 600_000, 1, 10),
    day('2026-12-28', 'de', 900_000, 2, 30),
    day('2026-12-29', 'zh', 1_500_000, 3, 42),
    day('2026-12-31', 'de', 720_000, 1, 25),
    day('2027-01-02', 'zh', 1_260_000, 2, 60),
    day('2027-01-03', 'de', 480_000, 1, 18),
  ]);
  await seed(page, 'achievements', [{ id: 'rank:zh:2', unlockedAt: new Date('2027-01-02T18:00:00').getTime(), cls: 3 }]);
  await page.goto('/');
  await expect(page).toHaveURL(/semana\?de=2026-12-28/);
  await expect(page.getByText('5 de 7 días')).toBeVisible();
  await expect(page.getByText('28 de diciembre – 3 de enero')).toBeVisible();
  await expect(page.getByText('Tu mejor día: martes, 25 min')).toBeVisible();
  await expect(page.getByText('71 minutos más que la semana anterior')).toBeVisible();
  await expect(page.getByText('Sello de Piedra')).toBeVisible();
  await page.waitForTimeout(1200);
  await shot(page, 'semana-1');
  await page.getByRole('button', { name: 'Compartir' }).click();
  await expect(page.getByRole('img', { name: 'Compartir mi semana' })).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Seguir' }).click();

  // ya vista: no vuelve a salir
  await page.reload();
  await expect(page.getByRole('heading', { name: /Camilo/ })).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/perfil');
  await page.getByRole('link', { name: 'Tu semana' }).click();
  await expect(page.getByText('Tu semana está por empezar. ¿Hacemos 5 minutos?')).toBeVisible();
  await page.getByRole('radio', { name: 'Semana pasada' }).click();
  await expect(page.getByText('5 de 7 días')).toBeVisible();
});

test('tu semana: en cero invita a volver sin mostrar ceros, y apagada en Ajustes no sale', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-27T16:00:00') }); // domingo por la tarde
  await onboard(page, 'Alemán');
  await seed(page, 'dailyStats', [day('2026-12-16', 'de', 600_000, 1, 10)]);
  await page.goto('/ajustes');
  await page.getByRole('switch', { name: /Tu semana/ }).click({ force: true });
  await expect(page.getByRole('switch', { name: /Tu semana/ })).not.toBeChecked();
  await shot(page, 'ajustes-habito');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Camilo/ })).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/ajustes');
  await page.getByRole('switch', { name: /Tu semana/ }).click({ force: true });
  await expect(page.getByRole('switch', { name: /Tu semana/ })).toBeChecked();
  await page.goto('/');
  await expect(page.getByText('Esta semana descansaste. ¿Empezamos con 5 minutos?')).toBeVisible();
  await expect(page.locator('main dl')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Compartir' })).toHaveCount(0);
  await shot(page, 'semana-cero');
  await page.getByRole('button', { name: 'Empezar con 5 minutos' }).click();
  await expect(page).toHaveURL(/\/$/);
});
