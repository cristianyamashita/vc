// The recorded effects answer to what happens in the city.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const lasts = {};
for (const pack of ['street', 'guns', 'body', 'shop', 'rain', 'siren']) {
  const data = readFileSync(new URL(`../../../page/game/hydratation-city/audio/${pack}.pack`, import.meta.url));
  for (const [id, [, , seconds]] of Object.entries(JSON.parse(data.subarray(4, 4 + data.readUInt32LE(0))))) lasts[id] = seconds;
}
const browser = returning(await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', voices: false, tour: { met: true, hidden: true, done: [], who: 'noa' } }));
    window.sounds = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.sounds.push(this.buffer?.duration ?? 0);
      return start.apply(this, a);
    };
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForFunction(() => window.game && !document.getElementById('loading'), null, { timeout: 60000 });
  await page.keyboard.press('w');
  await page.evaluate(async () => {
    const { w, p } = window.game();
    w.hourPaused = true;
    w.hour = 14;
    // A road with nobody else on it.
    w.people = [];
    w.cars = []; delete w.market;
    Object.assign(p, { floor: 'G', x: -3200, z: 0, y: 0, a: 0, cash: 900 });
    // What brings the packs: a car to drive and a weapon in the hand. From here on
    // each sound has to play the first time.
    const { vehicle } = await import('./core.js');
    w.cars = [Object.assign(vehicle('mine', 'car', p.x, p.z), { y: 0 })]; delete w.market;
    w.cars[0].driver = p.id;
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const { w, p } = window.game();
    w.cars = []; delete w.market;
    Object.assign(p, { owned: ['pistol'], weapon: 'pistol' });
  });
  await page.waitForTimeout(1500);
  const heard = async (id, change, time = 9000) => {
    await page.evaluate(() => (window.sounds.length = 0));
    await page.evaluate(change);
    const found = () => page.waitForFunction((s) => window.sounds.some((d) => Math.abs(d - s) < 0.03), lasts[id], { timeout: time }).then(() => true, () => false);
    if (await found()) return void done.push(id);
    assert.fail(id + ' was not heard: ' + (await page.evaluate(() => window.sounds.map((d) => d.toFixed(2)).join(' '))));
  };
  const done = [];
  const now = (event) => `(${event})(window.game())`;
  await heard('register', now('({ p }) => (p.cash -= 50)'));
  await heard('fall', now('({ w, p }) => (p.fall = { tick: w.tick, a: 0, own: true })'));
  await page.waitForTimeout(3500);
  await heard('pistol', now("({ w, p }) => (w.shots = [{ tick: w.tick, by: 'x', weapon: 'pistol', origin: { x: p.x + 5, y: 1, z: p.z }, end: { x: p.x + 30, y: 1, z: p.z } }])"));
  // A burst takes turns between three recordings of the same length.
  await heard('machineGun', now("({ w, p }) => (w.shots = [{ tick: w.tick, by: 'x', weapon: 'machineGun', origin: { x: p.x + 5, y: 1, z: p.z }, end: { x: p.x + 30, y: 1, z: p.z } }])"));
  await page.evaluate(async () => {
    const { vehicle } = await import('./core.js'), { w, p } = window.game();
    w.cars = [Object.assign(vehicle('mine', 'car', p.x, p.z), { y: 0 })]; delete w.market;
  });
  await heard('door', now("({ w, p }) => { const c = w.cars[0]; c.driver = c.driver ? undefined : p.id; }"));
  await page.evaluate(() => (window.game().w.cars[0].driver = window.game().p.id));
  await heard('crash', now('({ w }) => (w.cars[0].impact = { tick: w.tick, speed: 14, metal: 1 })'));
  await page.waitForTimeout(800);
  await heard('bump', now('({ w }) => (w.cars[0].impact = { tick: w.tick, speed: 4, metal: 1 })'));
  // A driver behind the parked player loses patience.
  await heard('honk', async () => {
    const { vehicle } = await import('./core.js'), { w } = window.game(), c = w.cars[0];
    window.hold = setInterval(() => {
      w.cars = [c, Object.assign(vehicle('behind', 'car', c.x - Math.cos(c.a) * 7, c.z - Math.sin(c.a) * 7, c.a), { ai: true, y: c.y, v: 0 })]; delete w.market;
    }, 30);
  }, 14000);
  await page.evaluate(() => clearInterval(window.hold));
  await heard('splash', now('({ w }) => { const c = w.cars[0]; c.sinking = c.sinking ? undefined : { x: c.x, z: c.z, y: c.y, dx: 0, dz: 0, end: 1, time: 0 }; }'));
  // Up in a tower: the tune while the doors are shut and the bell at the end.
  await page.evaluate(async () => {
    const { addresses } = await import('./addresses.js'), { liftPose } = await import('./addresses.js'), { w, p } = window.game();
    delete w.cars[0].driver;
    w.cars = []; delete w.market;
    const a = addresses.find((q) => q.type === 'office' && q.levels > 12);
    Object.assign(p, liftPose(a, 1), { floor: `I:${a.id}:1`, v: 0, fall: undefined, rescue: undefined });
  });
  await page.waitForTimeout(1500);
  // The panel with the floors opens by itself and holds the clock.
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('modal').open);
  const tower = await page.evaluate(async () => {
    const { command } = await import('./core.js'), { w, p } = window.game();
    window.sounds.length = 0;
    return [command(w, p, 'elevator:9'), !!w.elevators?.[p.lot]];
  });
  assert(tower[1], 'the lift moves: ' + tower);
  const played = (seconds) => page.waitForFunction((s) => window.sounds.some((d) => Math.abs(d - s) < 0.05), seconds, { timeout: 8000 });
  await played(lasts.lift);
  assert(await page.evaluate(() => window.sounds.some((d) => d > 37 && d < 40)), 'music in the lift');
  done.push('lift', 'going-up');
  assert.deepEqual(errors, []);
  console.log('PASS recorded effects:', done.join(' '));
} finally {
  await browser.close();
}
