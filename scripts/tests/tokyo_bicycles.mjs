// Serve page/ at VC_URL. Exercise the real controls, rider, bike and saved pose.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const create = Tokyo.life;
    Tokyo.life = (...args) => (window.life = create(...args));
  }));
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
  const key = (k) => page.keyboard.press(k);
  const mounted = () => page.waitForFunction(() => life.player.car?.type === 'bicycle');
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  await key('m');
  await page.click('#cycle');
  await ready();
  await page.waitForFunction(() => life.interaction() === 'rideBicycle');
  await key('f');
  await mounted();
  await page.waitForFunction(() => document.querySelector('#mode').textContent === 'Bicicleta');
  assert(await page.locator('#condition').isHidden());
  assert(await page.locator('#garage-open').isHidden());
  const id = await page.evaluate(() => {
    const { player: p, cars, fares, pursuit } = life;
    const bike = p.car;
    if (fares.phase || pursuit.wanted || bike.stand.visible || bike.rider.parent !== bike.body)
      throw Error('Incorrect bicycle mode');
    const start = { x: p.x, z: p.z };
    const input = { drive: 1, turn: 0, look: 0, strafe: 0, run: true };
    let t = 0;
    function advance(frames) {
      for (let i = 0; i < frames; i++) life.step(1 / 60, t += 1 / 60, input);
    }
    advance(63);
    if (p.speed < 2 || Tokyo.distance(p, start) < 1 || !bike.phase || !bike.wheels[0].rotation.z)
      throw Error('Bike not pedalling');
    if (Math.abs(bike.pedals[1].position.y + bike.pedals[-1].position.y - 0.62) > 1e-6)
      throw Error('Pedals out of phase');
    const phase = bike.phase, spin = bike.wheels[0].rotation.z, speed = p.speed;
    input.drive = 0;
    advance(10);
    if (p.speed <= 0 || p.speed >= speed || phase !== bike.phase || spin === bike.wheels[0].rotation.z)
      throw Error('Freewheel');
    input.drive = -1;
    advance(60);
    if (p.speed !== 0) throw Error('Brake did not stop');
    const angle = p.angle;
    input.drive = 0;
    input.turn = 1;
    advance(7);
    if (p.angle <= angle) throw Error('Steering');
    const url = new URL(Tokyo.position.link(life, false));
    const saved = Tokyo.position.fromLink(url.hash.slice(6), life, () => {});
    if (!saved?.driving || cars[saved.vehicle.id] !== bike || Tokyo.distance(saved, p) > 0.01)
      throw Error('Bicycle link');
    return cars.indexOf(bike);
  });
  await key('h');
  await key('c');
  await page.waitForFunction(() => !life.player.car.rider.visible);
  await page.reload();
  await ready();
  await mounted();
  assert(await page.evaluate((id) => life.player.car === life.cars[id] && !life.fares.phase, id));
  await key('f');
  await page.waitForFunction(() => !life.player.car && life.interaction() === 'rideBicycle');
  assert(await page.evaluate((id) => {
    const c = life.cars[id];
    return c.stand.visible && !c.rider.parent && c.g.visible && !life.displaced.length;
  }, id));
  await key('f');
  await mounted();
  await page.setViewportSize({ width: 320, height: 600 });
  await key('m');
  assert(await page.locator('#cycle').isVisible());
  assert(await page.locator('#atlas form').first().evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  assert.deepEqual(errors, []);
  console.log('PASS bicycle map, mounting, pedals, coasting, braking, steering, camera, link, reload and dismount.');
} finally {
  await browser.close();
}
