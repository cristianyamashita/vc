// The signs of the places that close at night: there while closed, gone while open,
// in the three languages. HC_SHOTS saves a picture of each one.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const shots = process.env.HC_SHOTS;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load|net::/.test(m.text()) && errors.push(m.text()));
  await page.route('**/app.js', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: (await r.text()) + '\nwindow.game=()=>({p,w,cam});' });
  });
  // Keeps the signs of the page within reach.
  await page.route('**/closing-signs.js', async (route) => {
    const r = await route.fetch();
    const body = (await r.text()).replace('let spoken;', 'let spoken; window.signs = { signs, canvas };');
    assert(body.includes('window.signs'));
    await route.fulfill({ response: r, body });
  });
  await page.addInitScript(() => {
    localStorage.getItem('app_lang') ?? localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'medium', shadows: false, bloom: false, sound: false }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const go = (x, z, a, hour) => page.evaluate(async ([x, z, a, hour]) => {
    const { p, w } = window.game(), { pose } = await import('./core.js');
    w.hour = hour, w.hourPaused = true, w.people = [], w.rain = 0;
    Object.assign(p, pose(x, z, a));
  }, [x, z, a, hour]);
  const seen = (place) => page.evaluate((place) => window.signs.signs.filter(({ s, root }) => s.place === place && root.visible).length, place);
  const views = {
    agency: [[-566, 15], [-566, 25.6]],
    dealer: [[-336, 15], [-336, 39.9]],
    usedCentral: [[-260, -206, -1], [-260, -229.5, -1]],
    usedNova: [[1108, 794, -1], [1108, 770.5, -1]],
  };
  for (const [place, spots] of Object.entries(views))
    for (const [i, [x, z, side = 1]] of spots.entries()) {
      await go(x, z, (side * Math.PI) / 2, 22);
      await page.waitForFunction((place) => window.signs.signs.filter(({ s, root }) => s.place === place && root.visible).length === 2, place, { timeout: 15000 });
      // Beside a display car the game offers to steal it instead.
      if (i && place !== 'dealer') await page.waitForFunction(() => /Fechado/.test(document.getElementById('goal').textContent), null, { timeout: 15000 });
      if (shots) await page.waitForTimeout(2500), await page.screenshot({ path: `${shots}/closed-${place}-${i}.png` });
      for (const [hour, count] of [[12, 0], [20, 2], [8, 0], [7.9, 2]]) {
        await page.evaluate((hour) => (window.game().w.hour = hour), hour);
        await page.waitForFunction(([place, count]) => window.signs.signs.filter(({ s, root }) => s.place === place && root.visible).length === count, [place, count], { timeout: 15000 });
      }
    }
  // Each language has its own picture.
  const pictures = new Set();
  for (const lang of ['pt-BR', 'en', 'ja']) {
    const before = await page.evaluate(() => window.signs.canvas.toDataURL());
    await page.evaluate((lang) => (document.documentElement.lang = lang), lang);
    if (pictures.size) await page.waitForFunction((before) => window.signs.canvas.toDataURL() !== before, before, { timeout: 15000 });
    const url = await page.evaluate(() => window.signs.canvas.toDataURL());
    pictures.add(url);
    if (shots) (await import('node:fs')).writeFileSync(`${shots}/sign-${lang}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  assert.equal(pictures.size, 3);
  assert.equal(await seen('agency'), 0, 'not drawn from far away');
  assert.deepEqual(errors, []);
  console.log('closing signs: ok');
} finally {
  await browser.close();
}
