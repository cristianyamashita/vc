import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  // Set up a closed road in the disposable test profile only.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.game = () => ({w,p,cam,car:driver(w,p)});',
    });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'low', shadows: false, bloom: false, sound: false }),
    );
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  const scene = (crash = false) =>
    page.evaluate(async (crash) => {
      const { w, p, cam } = window.game();
      const { vehicle } = await import('./core.js');
      const c = Object.assign(vehicle('fast', 'sport', -3200, 0), {
        driver: p.id,
        stolen: p.id,
        fast: true,
        v: crash ? 64 : 21,
      });
      w.cars = [c]; delete w.market;
      w.people = [];
      if (crash) {
        w.cars.push(vehicle('other', 'car', -3189, 0));
        cam.first = true;
      }
    }, crash);
  await scene();
  await page.evaluate(() => { window.game().car.v = 0; });
  await page.keyboard.down('q');
  await page.waitForFunction(() => window.game().car.rev === 1);
  assert.equal(await page.evaluate(() => window.game().car.v), 0);
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().car.wheelspin > 0);
  await page.waitForFunction(() => !window.game().car.wheelspin && window.game().car.v > 12);
  await page.keyboard.up('w');
  await page.waitForFunction(() => window.game().car.rev === 1);
  assert(await page.evaluate(() => !window.game().car.brakeSlide && !window.game().car.a));
  await page.keyboard.up('q');
  console.log('PASS Q revs, W launches and Q alone coasts without drifting');
  // Rolling a finger onto the opposite key should not create a neutral interval.
  for (const [right, left] of [['d', 'a'], ['ArrowRight', 'ArrowLeft']]) {
    await scene();
    await page.keyboard.down(right);
    await page.waitForFunction(() => game().car.yawRate > 0);
    await page.keyboard.down(left);
    await page.waitForFunction(() => game().car.yawRate < 0, null, { timeout: 3000 });
    await page.keyboard.up(left);
    await page.waitForFunction(() => game().car.yawRate > 0);
    await page.keyboard.up(right);
    await page.waitForFunction(() => !game().car.yawRate);
    assert(!await page.evaluate(() => game().car.damage));
  }
  console.log('PASS overlapping A/D and arrow keys, release and centering');
  for (const key of ['s', 'ArrowDown']) {
    await scene();
    await page.keyboard.down('d');
    await page.keyboard.down(key);
    await page.waitForFunction(() => window.game().car.braking && window.game().car.v < 14);
    assert(await page.evaluate(() => !window.game().car.brakeSlide && Math.abs(window.game().car.slip) < 0.12));
    await page.waitForFunction(() => window.game().car.v < -1);
    assert(await page.evaluate(() => Math.abs(window.game().car.a) < 1.5));
    await page
      .locator('#speed')
      .filter({ hasText: /·\s+R\s+·/ })
      .waitFor();
    await page.keyboard.up(key);
    await page.keyboard.up('d');
  }
  await scene();
  await page.keyboard.down('x');
  await page.waitForFunction(() => window.game().car.v < -1);
  await page.keyboard.up('x');
  await scene();
  await page.keyboard.down('a');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.game().car.slip < -0.3 && window.game().car.brakeSlide);
  assert(await page.evaluate(() => {
    const { car } = window.game();
    return car.slip >= -0.36 && car.v < 19 && car.z < 0;
  }));
  await page.keyboard.up('Space');
  await page.keyboard.up('a');
  await scene(true);
  await page.locator('#goal').filter({ hasText: 'Ambulância a caminho' }).waitFor();
  await snap('roll');
  await page.locator('#goal').filter({ hasText: 'Resgate com maca' }).waitFor();
  await snap('wreck');
  await page.locator('#goal').filter({ hasText: 'A caminho do hospital' }).waitFor();
  await page.click('#explore');
  await page.getByText('Acelerar transporte').click();
  await page.setViewportSize({ width: 390, height: 780 });
  await snap('care');
  await page.reload();
  await page.locator('#goal').filter({ hasText: 'Você acordou no hospital' }).waitFor();
  assert.match(await page.textContent('#goal'), /Carro guinchado para a Aura Auto/);
  // The bill: the ambulance and what the car ran into, charged on OK.
  await page.locator('#bill .hospital').waitFor();
  assert.equal(await page.textContent('#cash'), '$ 0');
  const total = await page.evaluate(() => window.game().p.bill.total);
  assert(total >= 1000);
  await page.click('#bill-ok');
  await page.locator('#cash.debt').filter({ hasText: '$ -' + total }).waitFor();
  assert.equal(await page.textContent('#speed'), '');
  await snap('awake-mobile');
  assert(
    await page.evaluate(
      () =>
        document.querySelector('#goal').getBoundingClientRect().top >=
        document.querySelector('#status').getBoundingClientRect().bottom,
    ),
  );
  await page.setViewportSize({ width: 960, height: 640 });
  await snap('awake');
  // They face the street, with the hospital behind them.
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().p.z > -13.5);
  await page.keyboard.up('w');
  await page.evaluate(async () => {
    const { w, p } = window.game();
    const { pose } = await import('./core.js');
    const car = w.cars.find((c) => c.id === 'fast');
    Object.assign(p, pose(car.x, car.z - 3.5, Math.PI / 2));
  });
  await page.locator('#use').filter({ hasText: 'Roubar veículo' }).waitFor();
  await snap('towed');
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.game().car?.id === 'fast' && !window.game().p.pursuit);
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().car.z < 12);
  await page.keyboard.up('w');
  assert.deepEqual(errors, []);
  console.log(
    'PASS braking, drift, crash from cabin view, hospital reload, debt, walking and theft of the towed car',
  );
} finally {
  await browser.close();
}
