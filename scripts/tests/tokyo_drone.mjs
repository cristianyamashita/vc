// Exercise the real controls. Only the cross-district trip skips flight time.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  const issues = [];
  page.on('pageerror', (error) => issues.push(error.message));
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const create = Tokyo.life;
      Tokyo.life = (scene, ...args) => {
        window.scene = scene;
        const life = (window.life = create(scene, ...args));
        window.f = life.drone;
        return life;
      };
    });
  });
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
  const key = (k) => page.keyboard.press(k);
  const pilot = () =>
    page.evaluate(() => {
      const { x, z, angle, view, pitch, car } = life.player;
      return { x, z, angle, view, pitch, riding: !!car };
    });
  const fly = async (k, until) => {
    await page.keyboard.down(k);
    await page.waitForFunction(until, null, { timeout: 5000 });
    await page.keyboard.up(k);
  };
  const land = async () => {
    await page.waitForFunction(() => !f.active, null, { timeout: 10000 });
    assert(await page.isHidden('#flight'));
    assert(await page.evaluate(() => !scene.getObjectByName('drone').visible));
  };
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  const start = await pilot();
  await page.click('#drone');
  await page.waitForFunction(() => f.active && scene.getObjectByName('drone').visible);
  assert(
    await page.evaluate(
      () =>
        Tokyo.distance(f, life.player) > 1 &&
        Math.abs(Tokyo.delta(f.view, Tokyo.bearing(life.player, f))) < 0.01,
    ),
  );
  assert(await page.isHidden('#action'));
  await page.keyboard.down('Shift');
  await fly('e', () => f.y > 52);
  await page.keyboard.up('Shift');
  await fly('q', () => f.y < 50);
  await fly('w', () => f.z < 250);
  await fly('d', () => f.x > 885);
  await fly('s', () => f.z > 254);
  await fly('a', () => f.x < 880);
  await fly('ArrowLeft', () => f.view < -0.4);
  await page.click('#nadir');
  await key('c');
  await page.waitForFunction(
    () => f.pitch === -Math.PI / 2 && f.first && !scene.getObjectByName('drone').visible,
  );
  assert.deepEqual(await pilot(), start);
  await page.evaluate(() => Object.assign(f, { x: -663, z: 240, y: 80 }));
  await page.waitForFunction(
    () => parseInt(document.getElementById('range').textContent) > 1500 && !!Tokyo.brastel,
  );
  // Both wings should be accessible from above, with the small balcony
  // between the garden and the upper roof. Sample in the survey's local axes.
  await page.waitForFunction(() => !!scene.getObjectByName('Brastel'));
  const levels = await page.evaluate(() => {
    const { ring } = Tokyo.houses.find((h) => h.model === 'brastel');
    const level = (s, t) => {
      const coord = (k) => ring[0][k] + s * (ring[3][k] - ring[0][k]) + t * (ring[1][k] - ring[0][k]);
      return Tokyo.roof({ x: coord('x'), z: coord('z') });
    };
    return {
      gardens: [level(0.2, 0.42), level(0.8, 0.42)],
      balcony: level(0.73, 0.24),
      roof: level(0.5, 0.78),
      frontRoof: level(0.5, 0.24),
    };
  });
  assert(levels.gardens.every((h) => h > 26 && h < levels.balcony - 2));
  assert(levels.balcony < levels.roof && levels.roof < 35);
  assert(Math.abs(levels.frontRoof - levels.roof) < 0.1);
  await page.click('#drone-home');
  await page.waitForFunction(() => f.returning);
  await page.waitForFunction(() => f.docking > 0);
  await land();
  assert.deepEqual(await pilot(), start);
  assert.equal(await page.getAttribute('#camera', 'aria-pressed'), 'false');
  await key('b');
  await key('Home');
  await land();
  await key('f');
  await page.waitForFunction(() => !!life.player.car);
  await key('b');
  assert.equal(await page.evaluate(() => f.active), false);
  await key('f');
  const parked = await pilot();
  await key('b');
  await fly('Space', () => f.y > 5);
  await page.reload();
  await ready();
  assert(!(await page.evaluate(() => f.active)));
  assert.deepEqual(await pilot(), parked);
  assert.deepEqual(issues, []);
  console.log('PASS drone takeoff, flight, cameras, pilot pose, long and short recall, driving and reload.');
} finally {
  await browser.close();
}
