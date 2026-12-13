// Serve page/ at VC_URL. Use the real map, controls, GPS and browser storage.
// Only skip the travel between stops to avoid timing the test against traffic.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
await page.addInitScript(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const create = Tokyo.life;
    Tokyo.life = (...args) => (window.life = create(...args));
  });
});
const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
const key = (k) => page.keyboard.press(k);
const balance = () => page.evaluate(() => life.fares.balance);
const trip = () => page.evaluate(() => life.fares.snapshot());
const phase = (key) => page.waitForFunction((k) => life.fares.phase === k, key);
const park = () =>
  page.evaluate(() => {
    const { parking, angle } = life.fares.target;
    Object.assign(life.player, parking, { speed: 0, angle, view: angle, upper: false });
  });
try {
  await page.goto(base + '/game/tokyo-stroll/index.html');
  await ready();
  await key('m');
  assert.equal(await page.textContent('#eats span'), 'Peko Eats');
  await page.click('#eats');
  await page.waitForFunction(() => life.interaction() === 'rideScooter');
  await key('f');
  await phase('collect');
  await page.waitForFunction(() => document.querySelector('#mode').textContent === 'Peko Eats');
  const job = await trip();
  assert.equal(job.fare, 350 + 70 * Math.ceil((job.metres + job.customer.metres) / 100));
  assert.equal(await page.textContent('#reward b'), '¥' + job.fare.toLocaleString('ja-JP'));
  assert.equal(await page.textContent('#goal span'), 'Retirar pedido');
  assert(
    await page.evaluate(() => {
      const { player, fares, scooters } = life;
      if (scooters.length !== 7 || !scooters.includes(player.car) || player.car.loaded.visible) return false;
      const pickup = fares.target;
      const shop = Tokyo.stores[pickup.restaurant];
      if (shop.category !== 'dining' || Tokyo.distance(pickup, shop.front) > 15) return false;
      const nav = Tokyo.navigation();
      let origin = player;
      for (const stop of [pickup, pickup.customer]) {
        nav.target(stop.parking);
        if (!Tokyo.walkable(stop) || !Tokyo.signals.canPullOver(stop.parking)) return false;
        if (nav.from(origin)?.length !== stop.metres) return false;
        origin = stop.parking;
      }
      return true;
    }),
  );
  await key('c');
  await page.waitForFunction(() => life.player.car.rider.visible);
  await page.keyboard.down('w');
  await page.waitForFunction(() => life.player.speed > 1.7 && life.player.car.wheels[0].rotation.z < 0);
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => life.player.speed === 0);
  await page.keyboard.up('Space');

  // Driving through the marker, or stopping above it, cannot pick up food.
  await page.evaluate(() => {
    const { player, fares } = life;
    const { parking, angle } = fares.target;
    Object.assign(player, parking, { angle, view: angle, speed: 6 });
    for (let i = 0; i < 60; i++) fares.step(1 / 60, i / 60, 0);
    Object.assign(player, { speed: 0, upper: true });
    for (let i = 0; i < 60; i++) fares.step(1 / 60, i / 60, 0);
    if (fares.phase !== 'collect') throw Error('Premature collection');
    player.upper = false;
  });
  await phase('serve');
  const loaded = await trip();
  assert.deepEqual(loaded.parking, job.customer.parking);
  assert.equal(loaded.fare, job.fare);
  assert.equal(await balance(), 0);
  assert(await page.evaluate(() => life.player.car.loaded.visible));
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Entregar pedido');
  await key('f');
  await page.waitForFunction(() => !life.player.car && !life.fares.target);
  await page.reload();
  await ready();
  await key('f');
  await phase('serve');
  assert.deepEqual(await trip(), loaded);
  await page.reload();
  await ready();
  await phase('serve');
  assert.deepEqual(await trip(), loaded);
  assert(await page.evaluate(() => life.player.car.loaded.visible));
  await page.click('#condition');
  assert.equal(await page.textContent('.repair-state span'), 'Estado da lambreta');
  await key('Escape');
  assert.equal(await balance(), 0);
  await park();
  await phase('collect');
  const next = await trip();
  assert.notEqual(next.restaurant, job.restaurant);
  assert.equal(next.serial, 1);
  assert.equal(await balance(), job.fare);
  assert(await page.evaluate(() => life.player.car.type === 'scooter' && !life.player.car.loaded.visible));
  await page.reload();
  await ready();
  await phase('collect');
  assert.deepEqual(await trip(), next);
  assert.equal(await balance(), job.fare);
  await page.selectOption('#lang-switcher', 'ja');
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === '注文を受け取る');
  assert.match(await page.textContent('[data-t="courierHelp"]'), /Peko Eats/);
  await park();
  await phase('serve');
  await page.selectOption('#lang-switcher', 'en');
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Deliver order');
  assert.match(await page.textContent('[data-t="courierHelp"]'), /Peko Eats/);
  await park();
  await phase('collect');
  assert.equal(await balance(), job.fare + next.fare);
  assert.deepEqual(issues, []);
  console.log(
    'PASS scooter, controls, routes, collection, delivery, dismount, reload, workshop, payments and languages.',
  );
} finally {
  await browser.close();
}
