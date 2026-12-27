import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.error(e.message, e.stack); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0, 200)); } });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'high', characterSeen: true,
      tour: { met: true, hidden: true },
    }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() +
      '\nwindow.game = () => ({w, p, cam, pair, pilot, guide, car: driver(w,p)});' });
  });
  const key = (k) => page.keyboard.press(k);
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/duo-' + name + '.png' });
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await key('F6');
  await page.waitForSelector('#duoCover');
  assert(await page.isDisabled('#duoCover'));
  await key('3');
  await page.waitForFunction(() => game().guide.tutor.way === 'foot');
  await key('F6');
  await key('4');
  assert(await page.evaluate(() => game().guide.waiting));
  await page.evaluate(async () => {
    const { w,p } = game();
    const { pose, vehicle } = await import('./core.js');
    Object.assign(p, pose(-240, 3, 0));
    w.people = [];
    w.cars = [Object.assign(vehicle('pair-car', 'car', -240, 3, 0), { driver: p.id })];
    w.hour = 12;
    w.rain = 0;
  });
  await page.waitForFunction(() => game().car?.id === 'pair-car');
  await key('F6');
  await snap('menu');
  await key('1');
  await page.waitForFunction(() => game().pair.active && game().guide.tutor.car === 'pair-car');
  await page.keyboard.down('w');
  await page.waitForFunction(() => game().car.v > 4);
  await page.keyboard.up('w');
  await snap('cover');
  assert.equal(await page.evaluate(() => game().w.shots?.length || 0), 0);
  await page.evaluate(async () => {
    const { w,p,car } = game();
    const { vehicle } = await import('./core.js');
    const { report, enlist } = await import('./police.js');
    const patrol = Object.assign(vehicle('unit', 'car', car.x - 22, car.z, 0), { police: 'beat', cops: 2 });
    w.cars.push(patrol);
    report(w,p,p);
    enlist(w,patrol,p);
  });
  await page.waitForFunction(() => game().cam.cover && game().w.cars[1].damage > 0, null, { timeout: 12000 });
  await snap('defend');
  await page.evaluate(async () => {
    const { w,p } = game();
    const { endPursuit } = await import('./police.js');
    endPursuit(w,p);
    w.cars.length = 1;
    delete p.readyAt;
  });
  console.log('PASS call, wait, live pursuit, automatic cover and manual driving');
  await key('F6');
  await key('2');
  await page.waitForSelector('.map-layout');
  await key('W');
  await page.waitForFunction(() => game().cam.gunner && game().pilot.active);
  await page.waitForSelector('#reticle');
  await page.waitForFunction(() => game().car.v > 5);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => game().cam.yaw > 0.45);
  await page.keyboard.up('ArrowRight');
  await snap('passenger');
  assert.equal(await page.locator('#holster span').innerText(), 'Dirigir');
  assert(await page.evaluate(() => {
    const a = document.querySelector('#combat').getBoundingClientRect();
    const b = document.querySelector('#speed').getBoundingClientRect();
    return b.right <= a.left || b.top >= a.bottom;
  }));
  await key('Space');
  await page.waitForFunction(() => game().p.readyAt > 0);
  // Space never brakes. A slide can only be Noa's own, once the shot has brought the police.
  assert(await page.evaluate(() => game().pilot.companion && (game().pilot.fleeing || !game().car.brakeSlide) && !game().p.weapon));
  await key('a');
  await page.waitForFunction(() => !game().pair.active && !game().cam.gunner);
  await page.waitForSelector('#reticle', { state: 'hidden' });
  await key('F6');
  await key('5');
  await page.waitForFunction(() => game().pilot.companion);
  await key('h');
  await page.waitForFunction(() => !game().pilot.active && !game().cam.gunner);
  assert.deepEqual(errors, []);
  console.log('PASS real map route, passenger camera, shooting, manual takeover');
} finally {
  await browser.close();
}
