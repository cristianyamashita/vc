// What stays lit on a car that nobody drives: the two settings, their keys,
// and the underglow and headlights that are really drawn.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const prefs = 'vc.hydratationCity.prefs.v1';
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, settings, guide });' });
  });
  // The lamps and the glow, as the picture has them.
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const at = '    headlights(driven ?? parkedCar?.g,';
    assert(body.includes(at));
    await route.fulfill({ response, body: body.replace(at, `    window.drawn = () => {
      const g = [...actors.entries()].find(([, o]) => o.visible && o.userData.underglow)?.[1];
      let beam = 0;
      scene.traverse((o) => { if (o.isSpotLight) beam += o.intensity; });
      return { glow: !!g?.userData.underglow.visible, bulbs: [...actors.values()].some((o) => o.visible && o.userData.bulbs?.material === runningLights), beam };
    };
` + at) });
  });
  await page.addInitScript((key) => {
    localStorage.getItem('app_lang') || localStorage.setItem('app_lang', 'pt');
    localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify({ quality: 'low', sound: false }));
  }, prefs);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForFunction(() => window.game?.().w && document.getElementById('backpack')?.textContent, null, { timeout: 60000 });
  await page.evaluate(async () => {
    const core = await import('./core.js'), { height } = await import('./world.js');
    const { w, p } = game(), x = -380, z = -1.7;
    w.people = []; w.cars = []; delete w.market;
    w.hour = 23; w.hourPaused = true; w.rain = 0;
    window.car = Object.assign(core.vehicle('mine', 'car', x, z, 0), { driver: p.id, owner: p.id, floor: 'G', y: height(x, z), mods: { neon: true } });
    w.cars.push(car);
    Object.assign(p, { x, z, y: car.y, a: 0, floor: 'G' });
    // Only the car of the test
    setInterval(() => { w.cars = w.cars.filter((c) => c === car); }, 20);
  });
  const shows = async (glow, lights, why) => {
    try {
      await page.waitForFunction(([glow, lights]) => {
        const d = window.drawn?.();
        return d && d.glow === glow && d.bulbs === lights && d.beam > 0 === lights;
      }, [glow, lights], { timeout: 30000 });
    } catch { assert.fail(why + ' ' + JSON.stringify(await page.evaluate(() => ({ ...drawn(), driver: car.driver, hour: game().w.hour })))); }
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/parked-' + why.replaceAll(' ', '-') + '.png' });
  };
  const toggle = async (...keys) => {
    await page.keyboard.press('k');
    await page.locator('#hc-parkedNeon').waitFor();
    for (const key of keys) await page.keyboard.press(key);
    await page.keyboard.press('Escape');
  };
  await shows(true, true, 'at the wheel');
  // The keys do nothing until the opening is over and the world moves.
  await page.waitForFunction(() => game().w.tick > 10, null, { timeout: 30000 });
  await page.keyboard.press('f');
  await page.waitForFunction(() => !car.driver, null, { timeout: 30000 }).catch(async () => assert.fail('still inside: ' + JSON.stringify(await page.evaluate(() => ({
    tick: game().w.tick, v: car.v, x: car.x, z: car.z, driver: car.driver, use: document.getElementById('use')?.textContent, notice: document.getElementById('notice')?.textContent, modal: document.getElementById('modal').open,
  })))));
  await shows(true, true, 'left with both on');
  await toggle('n');
  await shows(false, true, 'without underglow');
  await toggle('b');
  await shows(false, false, 'all dark');
  await toggle('n');
  await shows(true, false, 'without headlights');
  await toggle('n');
  assert.deepEqual(await page.evaluate((key) => { const s = JSON.parse(localStorage.getItem(key)); return [s.parkedNeon, s.parkedHeadlights]; }, prefs), [false, false]);
  assert.equal(await page.evaluate(() => car.mods.neon), true, 'the kit itself is untouched');
  await page.keyboard.press('f');
  await page.waitForFunction(() => car.driver);
  await shows(true, true, 'back at the wheel');

  const { lights } = await page.evaluate(async () => {
    const { lightsOf } = await import('./lighting.js'), p = { id: 'me', drove: 'b' };
    return { lights: [
      lightsOf({ id: 'a', owner: 'me' }, p), lightsOf({ id: 'b' }, p), lightsOf({ id: 'c', stolen: 'me' }, p),
      lightsOf({ id: 'd' }, p) ?? null, lightsOf({ id: 'a', owner: 'me' }, p, { soloDriver: true, car: 'a' }),
      lightsOf({ id: 'a', owner: 'me' }, p, { soloDriver: false, car: 'a' }), lightsOf({ id: 'a', owner: 'me', wreck: {} }, p) ?? null,
    ] };
  });
  assert.deepEqual(lights, ['left', 'left', 'left', null, 'driven', 'left', null]);
  assert.deepEqual(errors, []);
  console.log('PASS lights of a parked car, both settings, and Noa at the wheel');
} finally {
  await browser.close();
}
