import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { neighborhoodModels } from '../../../page/game/hydratation-city/drivetrain.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    hasTouch: true,
    serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.stack);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.error(m.text().slice(0, 210));
    }
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,pin});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#backpack');
  await page.waitForFunction(() => window.game?.().w?.cars?.length > 0);
  await page.keyboard.press('m');
  const list = page.locator('.map-cars');
  await list.waitFor();
  for (const type of Object.keys(neighborhoodModels)) {
    const option = list.locator('option[value="' + type + '"]');
    assert((await option.textContent()).includes(strings[type][1]));
  }
  await snap('classics-map');
  for (const model of ['bentayga', 'cayenne', 'pajero']) {
    if (model !== 'bentayga') await page.keyboard.press('m');
    await list.selectOption(model);
    await list.waitFor({ state: 'hidden' });
    assert(
      await page.evaluate((type) => {
        const { pin, w } = window.game();
        const car = w.cars.find((c) => c.type === type);
        return pin.vehicle === car.type && pin.x === car.x && pin.z === car.z;
      }, model),
    );
    await snap(model + '-map');
  }
  // Check both ends of the active aero travel, including a frame midway.
  const spoiler = await page.evaluate(async () => {
    const T = await import('three');
    const { automobile, disposeActor } = await import('./models.js');
    const car = automobile(new T.Scene(), 0xdb001d, 'HC 5371', 'cayenne');
    const { spoiler, spoilerBlade, wheels } = car.userData;
    const positions = [];
    for (const [kmh, seconds] of [
      [89, 1],
      [90, 0.3],
      [110, 1],
      [0, 1],
    ]) {
      spoiler(kmh / 3.6, seconds);
      positions.push(spoilerBlade.position.y);
    }
    const brakes = wheels.every((w) => w.userData.caliper);
    let finite = true;
    car.traverse((o) => {
      if (o.isMesh && !o.geometry.attributes.position.array.every(Number.isFinite)) finite = false;
    });
    disposeActor(car);
    return { positions, brakes, finite };
  });
  const [closed, partial, raised, parked] = spoiler.positions;
  assert(spoiler.finite && spoiler.brakes);
  assert(closed === 0 && partial > 0 && partial < raised && raised === 0.135 && parked === 0);
  // Move the test player beside each original parking spot. Use actual
  // keyboard actions to enter the Opala and switch to the cockpit.
  for (const type of ['opala', ...Object.keys(neighborhoodModels).filter((k) => k !== 'opala')]) {
    await page.evaluate(async (type) => {
      const { w, p, cam } = window.game();
      const { pose } = await import('./core.js');
      const c = w.cars.find((c) => c.type === type && c.ring === undefined && !c.sale && c.home === undefined);
      for (const vehicle of w.cars) if (vehicle.driver === p.id) delete vehicle.driver;
      delete p.pursuit;
      Object.assign(p, pose(c.x, c.z - 2.3 * Math.cos(c.a), c.a + Math.PI / 2));
      cam.first = false;
      cam.yaw = cam.pitch = 0;
    }, type);
    await page.waitForFunction(
      (label) => document.getElementById('use').textContent.includes(label),
      strings[type][1],
      { timeout: 6000 },
    );
    await page.keyboard.press('f');
    await page.waitForFunction(
      (type) => window.game().w.cars.some((c) => c.type === type && c.driver === 'local'),
      type,
      { timeout: 6000 },
    );
    await page.waitForFunction(
      (label) => document.getElementById('car-name').textContent.includes(label),
      strings[type][1],
      { timeout: 6000 },
    );
    await page.keyboard.press('2');
    if (['bentayga', 'cayenne', 'pajero'].includes(type)) {
      await page.waitForFunction(() => window.game().w.cars.some((c) => c.driver === 'local' && c.fast));
      await snap(type + '-chase');
    }
    if (type === 'opala') await snap('classic-chase');
    if (type === 'maverick') await snap('maverick-chase');
    await page.keyboard.press('c');
    await page.waitForFunction(() => window.game().cam.first);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
    await snap('game-' + type);
    if (type === 'maverick') {
      await page.evaluate(async () => {
        const { w, p } = window.game();
        const { tuning } = await import('./speedway.js');
        const { pose, driver } = await import('./core.js');
        const bay = pose(tuning.x, tuning.z, Math.PI / 2);
        Object.assign(driver(w, p), bay);
        Object.assign(p, bay);
      });
      await page.locator('#use').filter({ hasText: strings.tuning[1] }).waitFor();
      await page.keyboard.press('f');
      await page.locator('.service').filter({ hasText: strings.repaint[1] }).click();
      const options = page.locator('.paint-option');
      assert.equal(await options.count(), 9);
      assert(await options.filter({ hasText: strings.orange[1] }).isDisabled());
      await snap('maverick-paints');
      await page.setViewportSize({ width: 390, height: 780 });
      await snap('maverick-paints-mobile');
      await options.filter({ hasText: strings.mistBlue[1] }).tap();
      await page.waitForFunction(() => window.game().w.cars.find(c => c.type === 'maverick').paint === 'mistBlue');
      await page.setViewportSize({ width: 960, height: 640 });
    }
    assert.deepEqual(errors, []);
  }
  await page.setViewportSize({ width: 412, height: 780 });
  await page.tap('#view');
  await page.tap('#view');
  await snap('classic-mobile');
  await page.reload();
  await page.waitForFunction(() => window.game?.().w?.cars?.some(c => c.type === 'maverick' && c.paint === 'mistBlue'));
  assert.deepEqual(errors, []);
  console.log('PASS car locator, 15 boarding prompts and cockpits, touch camera and WebGL console');
} finally {
  await browser.close();
}
