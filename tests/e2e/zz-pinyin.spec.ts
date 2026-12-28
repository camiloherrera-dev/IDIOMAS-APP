import { test } from '@playwright/test';
import { onboard } from './helpers';
test('pinyin en webkit', async ({ page }) => {
  test.setTimeout(120000);
  await page.route(/latin-ext.*woff2/, (r) => r.abort());
  await onboard(page, 'Chino');
  await page.goto('/leccion/zh-h3-u10-l1');
  await page.waitForTimeout(2500);
  const info = await page.evaluate(async () => {
    await document.fonts.ready;
    const rt = document.querySelector('rt') as HTMLElement;
    rt.style.fontSize = '40px';
    const w = (t: string) => {
      rt.textContent = t;
      return Math.round(rt.getBoundingClientRect().width * 10) / 10;
    };
    const pairs = ['aā', 'aá', 'aǎ', 'aà', 'eē', 'eě', 'iī', 'iǐ', 'oō', 'oǒ', 'uū', 'uǔ', 'üǖ', 'üǚ'];
    const out: Record<string, string> = {};
    for (const p of pairs) out[p[1]] = `${w(p[0])}→${w(p[1])}`;
    rt.textContent = 'ān quán ǎi nǚ lǜ';
    return { out, fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.unicodeRange.slice(0, 24)), ua: navigator.userAgent };
  });
  console.log('PINYIN', JSON.stringify(info));
  await page.screenshot({ path: `${process.env.SHOTS}/pinyin-bloqueado-${test.info().project.name}.png` });
});
