// Serve page/ at VC_URL. Place a walker in front of a moving work vehicle,
// then exercise the regular police, trip, reload and payment paths.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  for (const [place, pickup, trip, mode] of [
    ['taxi', 'pickup', 'dropoff', 'Taxista'],
    ['eats', 'collect', 'serve', 'Peko Eats'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const create = Tokyo.life;
        Tokyo.life = (...args) => (window.life = create(...args));
      });
    });
    const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
    const phase = (name) => page.waitForFunction((k) => life.fares.phase === k, name);
    const park = () =>
      page.evaluate(() => {
        const { angle, parking } = life.fares.target;
        Object.assign(life.player, parking, { speed: 0, angle, view: angle, upper: false });
      });
    await page.goto(base + '/game/tokyo-stroll/index.html#' + place);
    await ready();
    await page.keyboard.press('e');
    await phase(pickup);
    await page.evaluate(() => {
      const car = life.player.car;
      const point = Tokyo.offset(car, car.angle, 2);
      for (const [speed, loss] of [
        [2, 0.009],
        [11, 0.07],
        [30, 0.155],
      ]) {
        Tokyo.damage.reset(car);
        Tokyo.damage.hit(car, point, speed, 1);
        if (Math.abs(car.damage - loss) > 1e-8 || car.dents[0] !== car.damage)
          throw Error('Unexpected impact damage at ' + speed);
      }
      Tokyo.damage.reset(car);
    });
    await park();
    await phase(trip);
    const job = await page.evaluate(() => {
      const { player: p, people, fares } = life;
      const walker = people[0];
      const q = Tokyo.offset(p, p.angle, p.car.type === 'taxi' ? 2 : 1);
      walker.root.visible = true;
      walker.root.position.set(q.x, 0.14, q.z);
      p.speed = 4;
      return fares.snapshot();
    });
    await page.waitForFunction(
      () =>
        life.people[0].fatalHit &&
        life.pursuit.units.length &&
        document.querySelector('#mode').textContent === 'Fuga',
      null,
      { timeout: 5000 },
    );
    assert.match(await page.textContent('#status'), /Pedestre morto/);
    assert.equal(await page.textContent('#score'), '★☆☆');
    await page.evaluate(() => {
      const { player: p, fares } = life;
      const { parking, angle } = fares.snapshot();
      Object.assign(p, parking, { speed: 0, angle, view: angle });
      for (let i = 0; i < 120; i++) fares.step(1 / 60, i / 60, 2);
      if (fares.balance || fares.target || fares.phase || life.pursuit.wanted !== 1)
        throw Error('Job was active or paid during pursuit');
    });
    await page.waitForFunction(() => Tokyo.distance(life.player, life.player.car) < 0.1);
    await page.reload();
    await ready();
    await page.waitForFunction(() => life.pursuit.units.length);
    await page.evaluate(() => {
      const { player: p, pursuit, fares } = life;
      if (!p.car || !fares.snapshot() || pursuit.wanted !== 1 || fares.target || fares.balance)
        throw Error('Reload lost pursuit or job');
      Object.assign(pursuit.patrols[0], Tokyo.offset(p, p.angle, -240));
      for (let i = 0; i < 510 && pursuit.wanted; i++)
        life.step(1 / 60, 100 + i / 60, { drive: 0, turn: 0, look: 0, strafe: 0 });
      if (pursuit.wanted || !fares.target) throw Error('Job did not resume after escape');
    });
    await phase(trip);
    await page.waitForFunction((m) => document.querySelector('#mode').textContent === m, mode);
    const resumed = await page.evaluate(() => life.fares.snapshot());
    assert.deepEqual(resumed.parking, job.parking);
    assert.equal(resumed.fare, job.fare);
    await phase(pickup);
    assert.equal(await page.evaluate(() => life.fares.balance), job.fare);
    // The waiting customer is separate from the regular street crowd.
    if (place === 'eats') {
      await park();
      await phase('serve');
    }
    await page.evaluate(() => {
      const { player: p, fares, pursuit } = life;
      const { x, z } = fares.target;
      Object.assign(p, { x, z, speed: 4 });
      Object.assign(p.car, { x, z });
      p.car.g.position.y = Tokyo.floor(p);
      fares.step(1 / 60, performance.now() / 1000, 2);
      p.speed = 0;
      if (!pursuit.wanted || fares.snapshot()) throw Error('Customer death did not cancel the job');
    });
    assert.equal(await page.evaluate(() => life.fares.balance), job.fare);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(
    'PASS taxi and scooter resistance, pedestrian deaths, pursuit, suspended jobs, reload and escape.',
  );
} finally {
  await browser.close();
}
