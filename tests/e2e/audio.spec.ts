import { expect, test } from '@playwright/test';
import { IGNORED_ERRORS, onboard } from './helpers';

for (const lesson of ['zh-h2-u01-l1', 'zh-h3-u01-l1', 'zh-h4-u01-l1']) {
  test(`el chino suena con el audio pregrabado (MP3) al tocar escuchar: ${lesson}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await onboard(page, 'Chino');
    const manifest = page.waitForResponse((r) => r.url().endsWith('/audio/zh/manifest.json') && r.ok());
    await page.goto(`/leccion/${lesson}`);
    await manifest;

    const speak = page.getByRole('button', { name: /^Escuchar/ }).first();
    await expect(speak).toBeVisible();
    const mp3 = page.waitForResponse((r) => /\/audio\/zh\/[0-9a-f]{10}\.mp3$/.test(r.url()) && r.status() < 400);
    await speak.click();
    const res = await mp3;
    expect(res.headers()['content-type']).toMatch(/audio/);

    expect(errors.filter((e) => !IGNORED_ERRORS.test(e))).toEqual([]);
  });
}
