// Serve page/ at VC_URL. Use the real map and controls. Place the car near
// the bay for deterministic tests of the stop, payment and pursuit rules.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
await page.addInitScript(() => {
  const wallet = 'vc.tokyoStroll.fares.v1';
  if (localStorage.getItem(wallet) === null) localStorage.setItem(wallet, '-1000');
  document.addEventListener('DOMContentLoaded', () => {
    const create = Tokyo.life;
    Tokyo.life = (...args) => (window.life = create(...args));
  });
});
const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
const key = (k) => page.keyboard.press(k);
const balance = () => page.evaluate(() => life.fares.balance);
const trip = () => page.evaluate(() => life.fares.snapshot());
const delivery = () =>
  page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Entregar carro');
try {
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  await key('f');
  await delivery();
  const job = await trip();
  assert.equal(job.key, 'deliver');
  assert.equal(job.fare, 1500 + 200 * Math.ceil(job.metres / 100));
  assert.equal(await page.textContent('#reward b'), '¥' + job.fare.toLocaleString('ja-JP'));
  assert.equal(await page.textContent('#goal b'), Math.round(job.metres) + ' m');
  assert(
    await page.evaluate(() => {
      const { target } = life.fares;
      const nav = Tokyo.navigation();
      nav.target(target.parking);
      return (
        nav.from(life.player)?.length === target.metres &&
        Tokyo.walkable(target) &&
        !life.player.car.body.getObjectByName('passenger')
      );
    }),
  );
  await key('m');
  assert(await page.isEnabled('#zoomOut'));
  await key('Escape');
  // An outbound one-way at the map boundary has no legal way back.
  // Preserve the pin, but never invent a route up that street.
  assert(
    await page.evaluate(() => {
      const edge = Tokyo.network.edges.find((e) => e.one && e.b.edges.length === 1 && e.len > 20);
      const origin = { ...Tokyo.offset(edge.a, edge.angle, edge.len / 2), angle: edge.angle };
      const nav = Tokyo.navigation();
      const stop = Tokyo.curbStop(origin, 'deliver', 0, nav);
      nav.target(stop.parking);
      return Tokyo.walkable(stop) && !nav.from(origin);
    }),
  );

  // A detour in an ordinary stolen car uses GPS only and keeps the offer.
  await key('m');
  await page.check('#trace');
  await page.click('#places button:nth-child(7)');
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Tokyo Skytree');
  assert(await page.isHidden('#pilot'));
  assert.deepEqual(await trip(), job);
  await key('m');
  await page.click('#auto-job');
  await delivery();
  assert.deepEqual(await trip(), job);

  // Getting out, saving on foot, and switching back to the car must neither
  // pay the player nor generate a different quote.
  await key('f');
  assert(await page.isHidden('#reward'));
  assert.equal(await balance(), -1000);
  await page.reload();
  await ready();
  await key('f');
  await delivery();
  assert.deepEqual(await trip(), job);
  await page.reload();
  await ready();
  await delivery();
  assert.deepEqual(await trip(), job);

  await page.evaluate(() => {
    const { player, fares } = life;
    const { parking, angle } = fares.target;
    Object.assign(player, parking, { angle, view: angle, upper: false, speed: 6 });
    // Cross the marker at speed, pause on the wrong level, then park short.
    for (let i = 0; i < 60; i++) {
      if (fares.step(1 / 60, i / 60, 0)) throw Error('Handed over a moving car');
    }
    if (fares.canDeliver) throw Error('Accepted a moving car');
    Object.assign(player, { speed: 0, upper: true });
    if (fares.canDeliver) throw Error('Accepted a car on a bridge');
    Object.assign(player, Tokyo.offset(parking, angle, -9), { upper: false });
  });
  await page.waitForTimeout(800);
  assert.equal(await balance(), -1000);
  await page.evaluate(() => {
    window.deliveredCar = life.player.car;
    Object.assign(life.player, life.fares.target.parking);
  });
  await page.waitForFunction(() => !life.player.car && !life.fares.target);
  assert.equal(await balance(), job.fare - 1000);
  assert.match(await page.textContent('#status'), /Carro entregue/);
  assert(
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('vc.tokyoStroll.position.v1'));
      return (
        !state.driving &&
        !state.trip &&
        !deliveredCar.parked &&
        Tokyo.walkable(life.player) &&
        Tokyo.floor(life.player) === 0.125 &&
        !life.fares.payDelivery()
      );
    }),
  );
  await page.reload();
  await ready();
  assert(await page.evaluate(() => !life.player.car && !life.fares.target));
  assert.equal(await balance(), job.fare - 1000);

  // The delivery GPS remains active during a pursuit. Handing the car over
  // with F as soon as it stops does not clear the wanted level.
  await key('r');
  await key('f');
  await delivery();
  const next = await trip();
  await page.evaluate(() => life.pursuit.report());
  await page.waitForFunction(
    () => life.pursuit.units.length && document.querySelector('#score').textContent === '★☆☆',
  );
  assert.equal(await page.textContent('#goal span'), 'Entregar carro');
  assert(
    await page.evaluate(() => {
      const p = life.player;
      const { parking, angle } = life.fares.target;
      Object.assign(p, parking, { angle, upper: false, speed: 0 });
      Object.assign(p.car, parking, { angle, upper: false });
      return life.interaction() === 'deliver' && life.enterExit() && !p.car && life.pursuit.wanted === 1;
    }),
  );
  assert.equal(await balance(), job.fare + next.fare - 1000);
  assert.deepEqual(issues, []);
  console.log('PASS car delivery, GPS, reward, reload, debt, stop, single payment and pursuit.');
} finally {
  await browser.close();
}
