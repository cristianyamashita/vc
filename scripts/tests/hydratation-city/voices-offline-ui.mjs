// Without a connection the voices already heard still play, and one that was
// never downloaded leaves its text on the screen.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const context = await browser.newContext({ viewport: { width: 960, height: 640 } });
  await context.addInitScript(() => {
    localStorage.setItem('app_lang', 'en');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', tour: { met: true, hidden: true, done: [], who: 'noa' } }));
    window.sounds = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.sounds.push(+this.buffer?.duration.toFixed(2));
      return start.apply(this, a);
    };
  });
  const page = await context.newPage();
  const ready = () => page.waitForFunction(() => !document.getElementById('loading') && document.getElementById('time')?.textContent, null, { timeout: 60000 });
  const cached = () => page.evaluate(async () => {
    const cache = await caches.open('vc-hydratation-city-static-v1');
    return (await cache.keys()).map((r) => r.url.split('/').pop()).filter((n) => /\.(pack|ogg)$/.test(n));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await ready();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  assert.deepEqual(await cached(), [], 'saving the game does not download the voices');
  await page.keyboard.press('w');
  let saved = [];
  for (let i = 0; i < 60 && !saved.some((n) => n.startsWith('player-')); i++) {
    await page.waitForTimeout(200);
    saved = await cached();
  }
  assert(saved.some((n) => n.startsWith('player-')) && !saved.includes('dispatch.pack'), 'only what was used is kept: ' + saved);
  await context.setOffline(true);
  await page.reload();
  await ready();
  const bank = (pack, id) => page.evaluate(async ([pack, id]) => {
    const { broken, need, sound } = await import('./sound-bank.js'), ctx = (window.test ??= new OfflineAudioContext(1, 1, 48000));
    need(pack);
    for (let i = 0; i < 40; i++) {
      const buffer = sound(ctx, pack, id, true);
      if (buffer) return +buffer.duration.toFixed(1);
      if (broken(ctx, pack, id)) return 'broken';
      await new Promise((ok) => setTimeout(ok, 100));
    }
  }, [pack, id]);
  const mine = saved.find((n) => n.startsWith('player-')).slice(0, -5);
  assert((await bank(mine, 'you1')) > 0.5, 'a voice from the last visit');
  assert.equal(await bank('dispatch', 'hq1'), 'broken', 'one that was never here');
  console.log('PASS offline: saved voices play, the others are only written:', saved.join(' '));
} finally {
  await browser.close();
}
