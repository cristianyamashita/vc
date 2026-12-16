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
  assert.equal(await page.textContent('#speed-unit'), '/ 80 km/h');
  await key('2');
  assert.equal(await page.evaluate(() => life.player.slow), false);
  assert.equal(await page.textContent('#speed-unit'), '/ 250 km/h');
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
    function brakeSlide(turn, speed, throttle = false) {
      const p = reset(car, speed);
      for (let i = 0; i < 16; i++)
        run(p, { drive: throttle ? 0 : -1, brake: throttle, brakeTurn: true, turn });
      const slip = car.slip;
      const angle = p.angle;
      for (let i = 0; i < 35; i++) run(p, { drive: 0 });
      return [angle, slip, car.slip];
    }
    const leftBrake = brakeSlide(-1, 18);
    const rightBrake = brakeSlide(1, 18, true);
    if (brakeSlide(1, 7)[1] || brakeSlide(-1, -4)[1] || brakeSlide(0, 18)[1])
      throw Error('Drift at low speed, in reverse or braking straight');
    // Drive the actual car models on a level, unobstructed course.
    const limits = {};
    for (const type of Object.keys(Tokyo.carTune)) {
      const vehicle = life.cars.find((c) => c.type === type);
      Tokyo.damage.reset(vehicle);
      const p = reset(vehicle);
      const accelerate = (slow, seconds) => {
        p.slow = slow;
        for (let i = 0; i < seconds * 60; i++) run(p, { drive: 1, steering: 0 });
        return +(p.speed * 3.6).toFixed(3);
      };
      limits[type] = [accelerate(true, 15), accelerate(false, 25), accelerate(true, 12)];
    }
    return { bikes, leftBrake, rightBrake, left: slide(-1), right: slide(1), limits };
  });
  console.table(result.bikes);
  let last = Infinity;
  for (const b of result.bikes) {
    assert(b.max > 0.03 && b.max < 0.32 && b.min < -0.04 && b.min > -0.2);
    assert(b.dry < last && b.dry < b.wet && b.wet < b.snow);
    last = b.dry;
  }
  assert.deepEqual(result.limits, {
    taxi: [80, 180, 80],
    suv: [80, 200, 80],
    sedan: [80, 220, 80],
    sport: [80, 240, 80],
    tesla: [80, 250, 80],
    cybertruck: [80, 210, 80],
  });
  for (const [angle, slip, end] of [result.left, result.right, result.leftBrake, result.rightBrake]) {
    assert(angle * slip > 0 && Math.abs(slip) > 0.3 && end === 0);
  }
  assert(result.left[0] < 0 && result.right[0] > 0);
  assert(result.leftBrake[0] < 0 && result.rightBrake[0] > 0);

  // Exercise the real contact solver on the same street, changing only
  // the overlap at the bumper. A side hit must rotate both cars.
  await key('r');
  await ready();
  await key('f');
  const hits = await page.evaluate(() => {
    const { player: p, cars } = life;
    const car = p.car,
      other = cars[1];
    const start = { x: p.x, z: p.z, angle: p.angle, view: p.view };
    return [0, 1, -1].map((side) => {
      Object.assign(p, start, { speed: 21 });
      Object.assign(car, start, { steer: 0, slip: 0, throttle: 0 });
      Tokyo.damage.reset(car);
      Tokyo.damage.reset(other);
      Object.assign(other, Tokyo.offset(p, p.angle, 5, side), { angle: p.angle, velocity: 0, parked: true });
      other.g.visible = true;
      for (let i = 0; i < 140; i++) life.step(1 / 60, 20 + i / 60, { drive: 0, turn: 0, look: 0, strafe: 0 });
      if (!car.damage || !other.damage || car.impact || other.impact || p.speed)
        throw Error('Cars must take damage and settle after impact');
      return [Tokyo.delta(start.angle, p.angle), Tokyo.delta(start.angle, other.angle)];
    });
  });
  for (const angle of hits[0]) assert(Math.abs(angle) < 0.05);
  for (let i = 0; i < 2; i++) assert(hits[1][i] > 0.6 && hits[2][i] < -0.6);

  // Check the projected beams independently of the decorative lens sprites.
  const beams = await page.evaluate(() => {
    const lamps = Mercer.street.parent.children.filter(o => o.isSpotLight && o.name === 'vehicle headlight');
    const hour = document.querySelector('#hour');
    const camera = new Tokyo.T.PerspectiveCamera();
    const car = life.player.car;
    function view(time, first) {
      hour.value = time;
      hour.dispatchEvent(new Event('input'));
      life.step(1 / 60, 30, { drive: 0, turn: 0, look: 0, strafe: 0, looking: true });
      life.follow(camera, first, 30);
      return lamps.filter(l => l.intensity > 0).length;
    }
    const night = view(1320, true);
    const sides = lamps.map(l => car.body.worldToLocal(l.position.clone()).z).sort((a, b) => a - b);
    const glare = car.headlamps.some(l => l.visible);
    const chase = view(1320, false);
    const restored = car.headlamps.every(l => l.visible);
    return { night, sides, glare, chase, restored, day: view(720, true) };
  });
  assert.equal(beams.night, 2);
  assert(beams.sides[0] < -0.5 && beams.sides[1] > 0.5);
  assert(!beams.glare && beams.restored);
  assert.equal(beams.chase, 2);
  assert.equal(beams.day, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
