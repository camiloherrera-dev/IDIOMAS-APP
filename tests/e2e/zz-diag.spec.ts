import { test } from '@playwright/test';
import { onboard } from './helpers';
for (const id of ['zh-w-0809', 'zh-w-0678', 'zh-w-0067', 'zh-w-0587', 'zh-w-0251']) {
  test(`diag ${id}`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __played: string[]; __tts: string[] };
      w.__played = []; w.__tts = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { w.__played.push(this.src); return play.call(this); };
      const sp = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = (u: SpeechSynthesisUtterance) => { w.__tts.push(u.text); sp(u); };
    });
    await onboard(page, 'Chino');
    await page.evaluate(async (termId) => {
      const db: IDBDatabase = await new Promise((res) => { const r = indexedDB.open('lingo-lab'); r.onsuccess = () => res(r.result); });
      const tx = db.transaction('cards', 'readwrite');
      tx.objectStore('cards').put({ id: `zh:${termId}#recognize`, langId: 'zh', termId, kind: 'recognize', due: 0, stability: 0, difficulty: 0, elapsed_days: 0, scheduled_days: 0, learning_steps: 0, reps: 0, lapses: 0, state: 0, createdAt: Date.now() });
      await new Promise((r) => (tx.oncomplete = r));
    }, id);
    await page.goto(`/repasar/libre?palabras=${id}`);
    await page.waitForTimeout(1500);
    await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => { const w = window as unknown as { __played: string[]; __tts: string[] }; return { p: w.__played, t: w.__tts, txt: document.body.innerText.slice(0, 80).replace(/\n/g, ' ') }; });
    console.log(id, JSON.stringify(r));
  });
}
