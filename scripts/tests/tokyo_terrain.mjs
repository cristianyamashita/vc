// Serve page/ at VC_URL. Check rendered pavement against walking and suspension.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const create = Tokyo.life;
      Tokyo.life = (scene, ...args) => {
        window.scene = scene;
        return (window.life = create(scene, ...args));
      };
    }),
  );
  await page.goto(base + '/game/tokyo-stroll/index.html#brastel');
  await page.waitForSelector('#loading[hidden]', { state: 'attached' });
  const result = await page.evaluate(() => {
    const { bridge, terrain, T, offset, bearing } = Tokyo;
    const road = scene.getObjectByName('Streets'),
      deck = scene.getObjectByName('315');
    const ray = new T.Raycaster();
    ray.ray.direction.set(0, -1, 0);
    const driving = Tokyo.driving({
      rain: { value: 0 },
      snow: { value: 0 },
      clock: { value: 0 },
      night: { value: 0 },
    });
    const wheels = [life.cars[0], life.scooters[0]];
    let maxError = 0,
      maxSuspension = 0;
    const test = (p, angle, upper) => {
      const y = terrain.ground(p, upper);
      if (Tokyo.floor(p)) throw Error('Expected road at ' + JSON.stringify(p));
      ray.ray.origin.set(p.x, 10, p.z);
      const hit = ray.intersectObject(upper ? deck : road, true)[0];
      if (!hit) throw Error('Missing road at ' + JSON.stringify(p));
      maxError = Math.max(maxError, Math.abs(y - hit.point.y));
      for (const vehicle of wheels) {
        Object.assign(vehicle, p, { angle, upper, parked: false });
        driving.settleWheels(vehicle);
        if (vehicle.pavement) throw Error('Slope classified as a curb at ' + JSON.stringify(p));
        maxSuspension = Math.max(maxSuspension, Math.abs(vehicle.g.position.y - y));
      }
      return y;
    };
    const across = 2.011,
      along = 3.582;
    for (const sign of [-1, 1]) {
      for (const upper of [false, true]) {
        const start = upper ? -168 : -72,
          end = upper ? 85 : 72;
        const pos = (s) => (upper ? bridge.point(s, -sign * 2) : bridge.point(sign * 1.5, s));
        const angle = (upper ? across : along) + (sign < 0 ? Math.PI : 0);
        let previous = pos(sign > 0 ? start : end);
        for (let i = 1; i <= end - start; i++) {
          const p = pos(sign > 0 ? start + i : end - i);
          if (!bridge.allowed(previous, p, 0.94)) throw Error('Blocked ramp ' + JSON.stringify(p));
          if (p.upper && !upper) throw Error('Street jumped onto bridge');
          if (i % 8 === 0) test(p, angle, !!p.upper);
          previous = p;
        }
      }
    }
    const heights = [];
    for (const [x, z, ex, ez] of [
      [-224, -754, -331, -829],
      [-364, -554, -468, -617],
      [-567, -128, -677, -185],
      [551, -118, 559, -118],
    ]) {
      const a = { x, z },
        b = { x: ex, z: ez },
        angle = bearing(a, b);
      const middle = offset(a, angle, Tokyo.distance(a, b) / 2);
      const top = test(middle, angle, false);
      heights.push(top);
      if (test(a, angle, false) >= top || test(b, angle, false) >= top) throw Error('No crown');
    }
    const coast = (angle) => {
      const car = wheels[0],
        p = { ...bridge.point(44, -2), angle, upper: true, speed: 8, car, view: angle };
      Object.assign(car, { x: p.x, z: p.z, angle, upper: true, steer: 0, shift: 0, throttle: 0 });
      driving.settleWheels(car);
      driving.drive(p, 1 / 30, { drive: 0, turn: 0 }, () => true);
      return p.speed;
    };
    return { heights, maxError, maxSuspension, up: coast(across + Math.PI), down: coast(across) };
  });
  console.log(result);
  assert(result.maxError < 0.02 && result.maxSuspension < 0.04);
  assert(result.heights.every((h) => h > 1.5) && result.up < result.down);
  assert.deepEqual(errors, []);
  console.log('PASS terrain, bridge decks, underpass, cars, scooters and coasting.');
} finally {
  await browser.close();
}
