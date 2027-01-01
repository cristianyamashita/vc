// The order on the menu, Noa at the wheel of a car of the player, and calling her back.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'low', characterSeen: true, tour: { met: true, hidden: true },
    }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w, p, cam, orders, guide});' });
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/valet-' + name + '.png' });
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.keyboard.press(';');
  await page.waitForSelector('#duoMore');
  assert.equal(await page.locator('#duoFetch').count(), 0, 'only under More');
  await page.keyboard.press('m');
  await page.waitForSelector('#duoFetch');
  assert(await page.isDisabled('#duoFetch'), 'no car yet');
  await page.keyboard.press('Escape');
  await page.evaluate(async () => {
    const { pose, vehicle } = await import('./core.js'), { w, p } = game();
    Object.assign(p, pose(-300, 14, -1.2));
    w.cars = w.cars.filter((c) => c.ai);
    w.cars.push({ ...vehicle('mine', 'supra', -545, -8.5, 0), owner: p.id }, { ...vehicle('far', 'car', 500, 393.6, 0), owner: p.id }, { ...vehicle('last', 'car', 900, 793.6, 0), owner: p.id });
  });
  await page.keyboard.press(';');
  await page.waitForSelector('#duoMore');
  await snap('menu');
  await page.keyboard.press('m');
  await page.waitForSelector('#duoFetch:enabled');
  assert.match(await page.innerText('#duoFetch'), /Traga todos os meus carros · 3/);
  assert(await page.evaluate(() => { const m = document.querySelector('#modal'); return m.scrollHeight <= m.clientHeight + 1; }), 'the menu fits');
  await snap('more');
  await page.keyboard.press('c');
  await page.waitForFunction(() => /Deixa comigo/.test(document.querySelector('#notice').textContent));
  await page.waitForFunction(() => game().guide.tutor.soloDriver && game().w.cars.find((c) => c.id === 'mine').v > 5);
  await page.waitForTimeout(400);
  await snap('driving');
  // Noa is on the map, off the spot of the player.
  await page.evaluate(() => {
    const draw = CanvasRenderingContext2D.prototype.fillText, seen = [];
    CanvasRenderingContext2D.prototype.fillText = function (text, ...at) { seen.push(text); return draw.call(this, text, ...at); };
    window.seen = seen;
  });
  await page.keyboard.press('m');
  await page.waitForFunction(() => window.seen.includes('Noa') && window.seen.includes('N'));
  await snap('map');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game().orders.fetching.progress.brought === 1, null, { timeout: 150000 });
  assert.match(await page.innerText('#notice'), /estacionado aí perto\. \(1\/3\)/);
  await page.evaluate(() => {
    const { w, p } = game(), c = w.cars.find((o) => o.id === 'mine');
    p.a = Math.atan2(c.z - p.z, c.x - p.x);
  });
  await page.waitForTimeout(600);
  await snap('parked');
  await page.keyboard.press(';');
  await page.keyboard.press('m');
  await page.waitForSelector('#duoFetchStop');
  assert.match(await page.innerText('#duoFetchStop'), /[1-3]\/3/);
  await page.keyboard.press('c');
  await page.waitForFunction(() => !game().orders.active && game().guide.tutor.way === 'foot' && Math.hypot(game().guide.tutor.x - game().p.x, game().guide.tutor.z - game().p.z) < 9);
  assert(!(await page.evaluate(() => game().w.cars.some((c) => c.errand))));
  assert.deepEqual(errors, []);
  console.log('PASS the order, the drive, the place near the player and calling her back');
} finally {
  await browser.close();
}
