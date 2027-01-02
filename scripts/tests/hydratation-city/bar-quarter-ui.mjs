// The bar quarter and the skate park in the real page, with the keys of a player: in
// through a door, a dish from the menu, a seat, the map and a ride through the ditch.
// With OUT it keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const out = process.env.OUT, url = process.env.URL_GAME ?? 'http://127.0.0.1:8914/game/hydratation-city/';
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 }, serviceWorkers: 'block' }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && /shader|bar-quarter|skate|THREE/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(() => { localStorage.setItem('app_lang', 'pt'); localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false })); });
  await page.route('**/hydratation-city/app.js', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()) + '\nwindow.game=()=>({w,p,cam});' }); });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  await page.evaluate(async () => {
    const { bars, barOutside, barRoom } = await import('./bar-quarter.js'), { height } = await import('./world.js');
    const { w, p, cam } = game();
    Object.assign(w, { hour: 20, hourPaused: true, weather: 'clear' });
    delete w.force;
    p.cash = 100;
    p.owned.push('skate');
    Object.assign(window, {
      put: (x, z, a) => { Object.assign(p, { x, z, y: height(x, z), floor: 'G', a, v: 0 }); cam.dir = a; cam.yaw = 0; cam.pitch = 0.05; },
      at: (name) => { const o = barOutside(bars.find((b) => b.name === name)); put(o.x, o.z, o.a + Math.PI); },
      inside: () => barRoom(p)?.name,
    });
  });
  const shot = async (name) => { if (out) await page.screenshot({ path: `${out}/${name}.png` }); };
  const prompt = (text) => page.waitForFunction((t) => document.querySelector('#use').textContent.includes(t), text, { timeout: 15000 });
  for (const [name, dish, price] of [['TSUBOHACHI', 'Yakitori', 9], ['DUBLIN ROW', 'Hambúrguer', 11]]) {
    await page.evaluate((n) => at(n), name);
    await prompt('Entrar no bar');
    await page.keyboard.down('w');
    await page.waitForFunction((n) => inside() === n, name, { timeout: 15000 });
    await page.keyboard.up('w');
    const cash = await page.evaluate(() => game().p.cash);
    await prompt('Menu do bar');
    await page.keyboard.press('f');
    await page.getByText(dish).first().waitFor();
    await shot('menu-' + name);
    await page.getByText(dish).first().click();
    await page.waitForFunction((c) => game().p.cash === c, cash - price);
    await shot('eats-' + name);
    await page.keyboard.press('Escape');
  }
  // One place where the street is free, then the board
  await page.evaluate(async () => { const { middle } = await import('./skatepark.js'); put(middle(-128) + 7.5, -128, Math.PI); game().w.hour = 11; window.low = 0; window.top1 = -9; setInterval(() => { const { p } = game(); low = Math.min(low, p.y); if (low < -1) top1 = Math.max(top1, p.y); }, 10); });
  await page.keyboard.press('2');
  await page.waitForFunction(() => game().w.skating?.[game().p.lot], null, { timeout: 5000 });
  await page.keyboard.down('w');
  await page.waitForFunction(() => low < -1.5);
  await shot('ditch');
  await page.waitForFunction(() => top1 > 0.1);
  await shot('over-the-lip');
  await page.keyboard.up('w');
  await page.keyboard.press('m');
  await page.getByText('Pista de skate').first().click();
  await page.waitForTimeout(600);
  await shot('map');
  assert.deepEqual(errors, []);
  console.log('PASS bars, dishes, the ditch and the map, without errors');
} finally { await browser.close(); }
