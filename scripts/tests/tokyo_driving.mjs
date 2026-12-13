// Serve page/ at VC_URL. Exercise real controls and compare runs on a level road.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const init = Tokyo.life;
      Tokyo.life = (...args) => (window.life = init(...args));
    });
  });
  const key = (k) => page.keyboard.press(k);
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  await key('m');
  await page.click('#tesla');
  await ready();
  await key('e');
  assert.equal(await page.evaluate(() => !!life.player.car), false);
  await key('f');
  await page.waitForSelector('#pilot:visible');
  assert.deepEqual(await page.evaluate(() => [life.player.car.type, life.pilot.active]), ['tesla', false]);
  await key('1');
  assert.equal(await page.evaluate(() => life.player.slow), true);
  await key('2');
  assert.equal(await page.evaluate(() => life.player.slow), false);
  await page.click('#pilot');
  await page.locator('#plan').click({ position: { x: 276, y: 370 } });
  await page.waitForFunction(() => life.pilot.active && life.pilot.destination.key === 'custom');
  await page.waitForSelector('#pilot[aria-pressed=true]');
  await page.click('#pilot');
  assert.equal(await page.evaluate(() => life.pilot.active), false);
  await page.click('#pilot');
  await page.click('#places button:nth-child(7)');
  assert.deepEqual(await page.evaluate(() => [life.pilot.destination?.key, life.fares.phase]), [
    'skytree',
    'deliver',
  ]);
  await page.waitForFunction(
    () => life.player.speed > 2 && document.querySelector('#goal span').textContent === 'Tokyo Skytree',
  );
  await key('s');
  assert.equal(await page.evaluate(() => life.pilot.active), false);
  await page.click('#pilot');
  await page.click('#auto-job');
  const trip = await page.evaluate(() => {
    const { player, fares, pilot } = life;
    const car = player.car;
    const order = fares.target === pilot.destination;
    const input = { drive: 0, brake: false, look: 0, turn: 0, strafe: 0, drift: 0 };
    const fare = fares.fare;
    for (let i = 0; i < 3600 && player.car; i++) life.step(1 / 60, i / 60, input);
    return {
      order,
      paid: fares.balance === fare && fare > 0,
      done: !player.car && !pilot.active,
      damage: car.damage,
    };
  });
  assert.deepEqual(trip, { order: true, paid: true, done: true, damage: 0 });
  const result = await page.evaluate(() => {
    const rain = { value: 0 },
      snow = { value: 0 };
    const { drive, animate } = Tokyo.driving({ rain, snow, night: { value: 0 }, clock: { value: 0 } });
    const bike = life.makeBike(new Tokyo.T.Group());
    const run = (p, input) => drive(p, 1 / 60, { turn: 0, look: 0, ...input }, () => true);
    const reset = (car, speed = 0) => {
      car.g.rotation.z = car.pavement = 0;
      animate(car);
      return { x: 0, z: 0, angle: 0, view: 0, car, speed };
    };
    const bikes = Tokyo.bikes.map((spec) => {
      bike.equip(spec);
      function brake(r, s) {
        rain.value = r;
        snow.value = s;
        const p = reset(bike, 15);
        let min = 0;
        for (let i = 0; i < 150 && p.speed > 0; i++) {
          run(p, { drive: -1 });
          min = Math.min(min, bike.body.rotation.z);
        }
        if (p.speed !== 0) throw Error('Failed to stop');
        return { distance: -p.z, min };
      }
      const p = reset(bike);
      let max = 0;
      for (let i = 0; i < 90; i++) {
        run(p, { drive: 1 });
        max = Math.max(max, bike.body.rotation.z);
      }
      const wet = brake(1, 0),
        snowy = brake(0, 1),
        dry = brake(0, 0);
      return { id: spec.id, max, min: dry.min, dry: dry.distance, wet: wet.distance, snow: snowy.distance };
    });
    const car = life.cars.find((c) => c.type === 'sedan');
    function slide(drift) {
      const p = reset(car, 14);
      for (let i = 0; i < 24; i++) run(p, { drive: 1, drift });
      const slip = car.slip;
      for (let i = 0; i < 30; i++) run(p, { drive: 1 });
      return [p.angle, slip, car.slip];
    }
    function speed(slow) {
      const p = reset(car);
      p.slow = slow;
      for (let i = 0; i < 600; i++) run(p, { drive: 1 });
      return p.speed;
    }
    return { bikes, left: slide(-1), right: slide(1), slow: speed(true), fast: speed(false) };
  });
  console.table(result.bikes);
  let last = Infinity;
  for (const b of result.bikes) {
    assert(b.max > 0.03 && b.max < 0.32 && b.min < -0.04 && b.min > -0.2);
    assert(b.dry < last && b.dry < b.wet && b.wet < b.snow);
    last = b.dry;
  }
  assert(result.slow <= 12.5 && result.fast > result.slow * 1.5);
  for (const [angle, slip, end] of [result.left, result.right]) {
    assert(angle * slip > 0 && Math.abs(slip) > 0.3 && end === 0);
  }
  assert(result.left[0] < 0 && result.right[0] > 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
