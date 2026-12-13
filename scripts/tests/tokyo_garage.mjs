// Serve page/ at VC_URL. Buy through the real menu, reload, and visit a second stand.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const key = (k) => page.keyboard.press(k);
const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
const ride = () => page.evaluate(() => [life.player.car.spec.id, life.fares.balance]);
const job = () => page.evaluate(() => life.fares.snapshot());
const choose = async (model) => {
  await page.click('#garage-open');
  await page.click('[data-model=' + model + ']');
};
const confirm = () => page.click('#bike-confirm');
try {
  await page.addInitScript(() => {
    const wallet = 'vc.tokyoStroll.fares.v1';
    if (localStorage.getItem(wallet) === null) localStorage.setItem(wallet, '14000');
    document.addEventListener('DOMContentLoaded', () => {
      const init = Tokyo.life;
      Tokyo.life = (...args) => (window.life = init(...args));
    });
  });
  await page.goto(base + '/game/tokyo-stroll/index.html#eats');
  await ready();
  assert.equal(await page.innerText('#cash'), '¥14,000');
  await key('e');
  await page.waitForSelector('#garage-open:visible');
  const first = await job();
  await key('g');
  await page.click('[data-model=ducati]');
  assert.equal(await page.innerText('#bike-loan b'), '¥36,000');
  await key('Escape');
  assert.deepEqual(await ride(), ['stock', 14000]);
  await choose('xtx');
  assert.equal(await page.isVisible('#bike-loan'), false);
  await confirm();
  assert.deepEqual(await ride(), ['xtx', 2000]);
  await choose('ninja');
  assert.equal(await page.innerText('#bike-loan b'), '¥33,000');
  await confirm();
  assert.deepEqual(await ride(), ['ninja', -33000]);
  assert.equal(await page.innerText('#debt'), '−¥33,000');
  assert.deepEqual(await job(), first);
  await page.evaluate(() => {
    const { player, fares } = life;
    Object.assign(player, fares.target.parking, {
      speed: 0,
      angle: fares.target.angle,
      view: fares.target.angle,
      upper: false,
    });
  });
  await page.waitForFunction(() => life.fares.phase === 'serve');
  const loaded = await job();
  await page.evaluate(() => Tokyo.damage.reset(life.player.car, [0.25, 0, 0, 0]));
  await choose('ducati');
  await confirm();
  assert.deepEqual(await ride(), ['ducati', -83000]);
  await page.reload();
  await ready();
  assert.deepEqual(await ride(), ['ducati', -83000]);
  assert.deepEqual(await job(), loaded);
  assert(await page.evaluate(() => life.player.car.loaded.visible && life.player.car.damage === 0.25));
  await choose('stock');
  await confirm();
  assert.deepEqual(await ride(), ['stock', -83000]);
  await page.evaluate(() => {
    Object.assign(life.player, life.fares.target.parking, { speed: 0, upper: false });
  });
  await page.waitForFunction(() => life.fares.phase === 'collect');
  const net = first.fare - 83000;
  assert.deepEqual(await ride(), ['stock', net]);
  await key('e');
  await page.waitForSelector('main > #wallet');
  assert(await page.isVisible('#debt'));
  await page.evaluate(() => {
    const b = life.scooters[2];
    life.reset({ ...Tokyo.offset(Tokyo.scooterStands[2], b.angle, 0, 1), angle: b.angle });
  });
  await page.waitForFunction(() => life.interaction() === 'rideScooter');
  await key('e');
  assert(await page.evaluate(() => life.player.car === life.scooters[2]));
  await choose('ninja');
  assert.equal(await page.innerText('#bike-confirm'), 'Trocar de moto');
  await confirm();
  assert.deepEqual(await ride(), ['ninja', net]);
  await choose('harley');
  await confirm();
  assert.deepEqual(await ride(), ['harley', net - 22000]);
  // Apply identical full-throttle runs and equal impacts outside live traffic.
  const values = await page.evaluate(() => {
    const driving = Tokyo.driving({ rain: { value: 0 }, snow: { value: 0 }, clock: { value: 0 } });
    const bike = life.makeBike(new THREE.Group());
    return Tokyo.bikes.map((spec) => {
      Tokyo.damage.reset(bike);
      bike.equip(spec);
      Object.assign(bike, { x: 0, z: 0, angle: 0 });
      const p = { x: 0, z: 0, angle: 0, view: 0, speed: 0, car: bike };
      for (let i = 0; i < 720; i++) driving.drive(p, 1 / 60, { drive: 1, turn: 0, look: 0 }, () => true);
      Tokyo.damage.hit(bike, { x: 0, z: -2 }, 12, 1);
      return [spec.price, p.speed, bike.damage, Math.abs(p.speed - spec.speed) < 0.01];
    });
  });
  values.forEach(([price, speed, damage, atLimit], i) => {
    assert(atLimit);
    if (i) assert(price > values[i - 1][0] && speed > values[i - 1][1] && damage < values[i - 1][2]);
  });
  assert.deepEqual(errors, []);
  console.log(
    'PASS garage, cash, loans, handoff, damage, reload, other stand, top speed and strength.',
    values,
  );
} finally {
  await browser.close();
}
