// The warning that the page is the copy saved in the browser: hidden while the
// server answers, shown when it is off, and an offer to reload once it is back.
// It starts and stops a page server of its own.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../../', import.meta.url));
const port = await new Promise((ok) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => ok(port));
  });
});
const base = `http://127.0.0.1:${port}/game/hydratation-city/`;
let server;
async function start() {
  server = spawn('python3', ['-B', root + 'scripts/dev_server.py', String(port)], { cwd: root + 'page', stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    if (await fetch(base, { method: 'HEAD' }).then((r) => r.ok, () => false)) return;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  throw Error('The page server did not start');
}
const stop = () => new Promise((ok) => {
  server.once('exit', ok);
  server.kill();
});
const cases = [
  { lang: 'pt', width: 960, height: 640, say: ['Cópia guardada', 'O servidor não respondeu', 'Recarregar'] },
  { lang: 'en', width: 844, height: 390, touch: true, say: ['Saved copy', 'The server did not answer', 'Reload'] },
  { lang: 'ja', width: 390, height: 780, touch: true, say: ['保存版', 'サーバーの応答がありません', '再読み込み'] },
];
const box = (page, selector) => page.evaluate((s) => {
  const e = document.querySelector(s), r = e?.getBoundingClientRect();
  return r?.width && e.textContent.trim() && { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}, selector);
const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;
await start();
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const pages = await Promise.all(cases.map(async (test) => {
    const context = await browser.newContext({ viewport: { width: test.width, height: test.height }, hasTouch: !!test.touch, isMobile: !!test.touch });
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(20000);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((lang) => {
      localStorage.setItem('app_lang', lang);
      // The page asks again every half a minute: do not wait for it here.
      const later = window.setInterval;
      window.setInterval = (fn, ms, ...rest) => later(fn, ms === 30000 ? 400 : ms, ...rest);
    }, test.lang);
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
    // From the server: no warning, and the files are being saved.
    await page.waitForFunction(async () => {
      const cache = await caches.open('vc-hydratation-city-static-v1');
      return navigator.serviceWorker.controller && (await cache.keys()).length > 190;
    }, null, { timeout: 40000 });
    assert(await page.locator('#saved').isHidden());
    await page.reload();
    await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
    await page.waitForTimeout(700);
    assert(await page.locator('#saved').isHidden(), 'the server answers');
    return { ...test, page, errors };
  }));
  await stop();
  await Promise.all(pages.map(async ({ page, lang, touch, width, say }) => {
    await page.reload();
    const chip = page.locator('#saved');
    await chip.waitFor({ timeout: 40000 });
    assert((await chip.textContent()).includes(say[0]));
    await page.locator('#notice').filter({ hasText: say[1] }).waitFor();
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/saved-${lang}.png` });
    const own = await box(page, '#status');
    assert(own.left >= 0 && own.right <= width, JSON.stringify(own));
    for (const other of ['#goal', '#create', '.panel-switches', '#radar', '#notice']) {
      const b = await box(page, other);
      if (b) assert(apart(own, b), `${lang}: the status covers ${other} ${JSON.stringify([own, b])}`);
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight));
    // The window explains it and offers to try again.
    await (touch ? chip.tap() : chip.click());
    await page.locator('#modal[open] #content button').filter({ hasText: say[2] }).waitFor();
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/saved-${lang}-window.png` });
    await page.keyboard.press('Escape');
    await page.locator('#modal').waitFor({ state: 'hidden' });
  }));
  await start();
  await Promise.all(pages.map(async ({ page, lang, touch, say, errors }) => {
    const chip = page.locator('#saved.ready');
    await chip.filter({ hasText: say[2] }).waitFor();
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/saved-${lang}-back.png` });
    await Promise.all([page.waitForEvent('load'), touch ? chip.tap() : chip.click()]);
    await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
    await page.waitForTimeout(700);
    assert(await page.locator('#saved').isHidden());
    assert.deepEqual(errors, []);
  }));
  console.log('saved-copy-ui ok');
} finally {
  await browser.close();
  server.kill();
}
