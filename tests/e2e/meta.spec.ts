import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { onboard, shot } from './helpers';

const DIR = 'src/languages/zh/content/';
const json = (f: string) => JSON.parse(readFileSync(DIR + f, 'utf8'));
const lessons = readdirSync(`${DIR}units`)
  .filter((f) => /^h[1-4]-/.test(f))
  .sort()
  .flatMap((f) => json(`units/${f}`).lessons as { id: string; optional?: boolean }[]);
const required = lessons.filter((l) => !l.optional).map((l) => l.id);
const words = (n: number) => (json(`vocab/hsk${n}.json`) as { id: string }[]).map((t) => t.id);

test('Hoy: la meta dice qué se cuenta al día y suma las palabras de todos los niveles', async ({ page }) => {
  await onboard(page, 'Chino');
  const done = required.slice(0, 250);
  const known = [...words(1), ...words(2), ...words(3).slice(0, 150)];
  await page.evaluate(
    async ({ done, known }) => {
      const DAY = 86_400_000;
      const noon = new Date().setHours(12, 0, 0, 0);
      const db: IDBDatabase = await new Promise((res) => {
        const r = indexedDB.open('lingo-lab');
        r.onsuccess = () => res(r.result);
      });
      const tx = db.transaction(['lessonProgress', 'cards', 'profile'], 'readwrite');
      // las últimas 52, a 4 por día durante los 13 días anteriores; las demás, hace meses. Hoy, ninguna
      done.forEach((lessonId, i) => {
        const back = done.length - 1 - i;
        const ago = back < 52 ? 1 + Math.floor(back / 4) : 60 + Math.floor(back / 5);
        tx.objectStore('lessonProgress').put({
          lessonId,
          langId: 'zh',
          status: 'completed',
          bestScore: 1,
          completedAt: noon - ago * DAY + (i % 5) * 60_000,
        });
      });
      for (const termId of known)
        tx.objectStore('cards').put({
          id: `zh:${termId}`,
          langId: 'zh',
          termId,
          createdAt: noon - 60 * DAY,
          due: new Date(noon + 90 * DAY),
          stability: 100,
          difficulty: 5,
          elapsed_days: 1,
          scheduled_days: 90,
          learning_steps: 0,
          reps: 8,
          lapses: 0,
          state: 2,
          last_review: noon - DAY,
        });
      const ps = tx.objectStore('profile');
      const g = ps.getAll();
      g.onsuccess = () => ps.put({ ...g.result[0], goals: { zh: { level: 'HSK4', date: '2099-03-20' } } });
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    { done, known },
  );
  await page.goto('/');

  const row = page.getByRole('link', { name: /A tu ritmo terminas HSK 4/ });
  // 4 al día aunque hoy no haya hecho ninguna; las opcionales no cuentan como pendientes
  await expect(row).toContainText(`Haces 4 lecciones al día y quedan ${required.length - done.length}`);
  await expect(row).toContainText('llegas antes del');
  // las listas oficiales más las palabras extra del curso (todas de HSK 1 y 2)
  const total = [1, 2, 3, 4].reduce((s, n) => s + words(n).length, 0) + json('vocab/extra.json').length;
  const es = (n: number) => n.toLocaleString('es', { useGrouping: 'always' });
  await expect(row).toContainText(`Sabes ${es(known.length)} de ${es(total)} palabras hasta HSK 4`);
  await row.scrollIntoViewIfNeeded();
  await shot(page, 'meta-hoy');
});
