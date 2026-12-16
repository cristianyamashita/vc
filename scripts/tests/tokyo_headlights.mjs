// Serve page/ at VC_URL. Compare the final road pixels with the same cars
// and glowing sprites in place, switching only their projected light.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const start = Tokyo.lighting;
    Tokyo.lighting = (gpu, scene, camera) => {
      Object.assign(window, { gpu, scene, camera });
      return window.lighting = start(gpu, scene, camera);
    };
    const init = Tokyo.life;
    Tokyo.life = (...args) => (window.life = init(...args));
  }));
  await page.goto(base + '/game/tokyo-stroll/index.html?hour=22#view=-915.415,816.81,-0.063393,-0.12,1,0');
  await page.waitForSelector('#loading[hidden]', { state: 'attached' });
  const results = await page.evaluate(() => {
    const { player, cars, motorists, pursuit } = life;
    const driving = Tokyo.driving(lighting.uniforms);
    const hour = lighting.uniforms.hour.value;
    const gl = gpu.getContext();
    function roadLight(car, side) {
      const p = Tokyo.offset(car, car.angle, 7, side);
      const screen = new Tokyo.T.Vector3(p.x, Tokyo.terrain.ground(p) + 0.02, p.z).project(camera);
      const x = Math.round((screen.x + 1) * gl.drawingBufferWidth / 2);
      const y = Math.round((screen.y + 1) * gl.drawingBufferHeight / 2);
      const bytes = new Uint8Array(5 * 5 * 4);
      gl.readPixels(x - 2, y - 2, 5, 5, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      let sum = 0;
      for (let i = 0; i < bytes.length; i += 4) sum += bytes[i] + bytes[i + 1] + bytes[i + 2];
      return Math.round(sum / 75);
    }
    for (const c of [...cars, ...motorists]) c.g.visible = false;
    // One car approaching and a second crossing in front of Ryogoku station.
    const junction = { x: -917.3, z: 802.9 };
    function place(car, angle, forward) {
      car.g.visible = true;
      Object.assign(car, Tokyo.offset(junction, angle, forward, -1.6), {
        angle, upper: false, express: null, parked: false, hasDriver: true,
      });
      driving.settleWheels(car);
      driving.animate(car);
    }
    const approaching = cars[2], crossing = cars[7];
    place(approaching, 3.0782, -11);
    place(crossing, Math.PI - 1.3156, -2);
    life.follow(camera, true, 1);
    function read(time, weather = 'clear') {
      lighting.update(time, weather);
      lighting.render(1, life);
      const lights = scene.children.filter(o => o.name === 'traffic headlight' && o.intensity > 0);
      return { beams: lights.length, power: lights[0]?.intensity || 0 };
    }
    const brightness = () => [approaching, crossing].flatMap(c => [-1, 1].map(side => roadLight(c, side)));
    const night = read(hour);
    const on = brightness();
    const rain = read(12, 'rain');
    const day = read(12);
    for (const c of [approaching, crossing]) Object.assign(c, { parked: true, hasDriver: false });
    const empty = read(22);
    const off = brightness();
    for (const c of [approaching, crossing]) {
      c.parked = false;
      c.g.visible = false;
    }
    const hidden = read(22);
    pursuit.resume(1);
    place(pursuit.patrols[0], 3.0782, -11);
    const patrol = read(22);
    const patrolLight = roadLight(approaching, -1);
    pursuit.resume(0);

    const road = Tokyo.express.roads[0];
    const q = Tokyo.express.pose(road, road.length / 2, Tokyo.express.leftLane);
    life.reset({ ...q, view: q.angle, driving: true, vehicle: { ...q, id: 10 } });
    life.step(1 / 60, 2, { drive: 0, look: 0, strafe: 0, turn: 0 });
    for (const c of cars) c.g.visible = c === player.car;
    life.follow(camera, true, 2);
    const express = read(22);
    return { hour, night, on, off, rain, day, hidden, empty, patrol, patrolLight, express };
  });
  assert.deepEqual(errors, []);
  assert.equal(results.hour, 22);
  assert.equal(results.night.beams, 4);
  assert.equal(results.rain.beams, 4);
  assert(results.rain.power < results.night.power);
  for (const k of ['day', 'hidden', 'empty']) assert.equal(results[k].beams, 0, k);
  assert.equal(results.patrol.beams, 2);
  assert(results.patrolLight > results.off[0] + 20, JSON.stringify(results));
  assert(results.on.every((v, i) => v > results.off[i] + 20), JSON.stringify(results));
  assert(results.express.beams > 2, JSON.stringify(results));
  console.log('PASS traffic headlights, weather, parked cars, patrols and expressway.', results);
} finally {
  await browser.close();
}
