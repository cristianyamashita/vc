import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    serviceWorkers: 'block',
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|feedback loop/i.test(m.text())) errors.push(m.text());
  });
  // Inspect the rendered camera as well as the controls, only in this test profile.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()) + '\nwindow.game = () => ({w,p,car:driver(w,p)});';
    await route.fulfill({ response, body });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      'present(scene, camera, settings, res, day, !!photo?.pixels);',
      '$&\nwindow.shot = {camera, q, seat, driven};',
    );
    await route.fulfill({ response, body });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    if (localStorage.getItem('vc.hydratationCity.prefs.v1')) return;
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const key = (code) => page.keyboard.press(code);
  const parking = page.locator('#parking');
  const guides = page.locator('#parking-guides');
  const expectTurn = (direction) =>
    page.waitForFunction((direction) => {
      const ends = document.querySelector('#parking-guides:not([hidden]) path:last-child');
      if (!ends) return false;
      const { x, width } = ends.getBBox();
      const center = x + width / 2;
      return direction ? center * direction > 0.35 : Math.abs(center) < 0.01;
    }, direction);
  const overhead = async () => {
    await page.waitForSelector('#parking[aria-pressed=true]');
    assert(
      await page.evaluate(() => {
        const { camera, q, driven, seat } = window.shot;
        const center = driven.position.clone().project(camera);
        const front = driven.position.clone();
        front.x += Math.cos(q.a);
        front.z += Math.sin(q.a);
        front.project(camera);
        return (
          !seat &&
          driven.visible &&
          Math.hypot(center.x, center.y) < 1e-5 &&
          Math.abs(center.z) < 1 &&
          Math.abs(front.x) < 1e-5 &&
          front.y > 0.1 &&
          camera.getWorldDirection(front).y < -0.99999
        );
      }),
    );
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  assert(await parking.isHidden());
  const steering = page.locator('#keyboard-steering');
  await page.click('#config');
  assert.equal(await steering.inputValue(), '1');
  await key('s');
  await page.locator('#choices .choice-list button').nth(2).click();
  assert.equal(await steering.inputValue(), '2');
  await page.reload();
  await page.waitForSelector('#time:not(:empty)');
  await page.click('#config');
  assert.equal(await steering.inputValue(), '2');
  await steering.selectOption('1');
  await key('Escape');
  const drive = (type) =>
    page.evaluate(async (type) => {
      const { w, p } = window.game();
      const { vehicle, pose } = await import('./core.js');
      Object.assign(p, pose(-3200, 0));
      w.people = [];
      w.cars = [{ ...vehicle(type, type, p.x, p.z), driver: p.id }];
      if (type === 'bus') Object.assign(w.cars[0], { line: 0, stop: 0 });
    }, type);
  await drive('car');
  await parking.waitFor();
  assert(await page.locator('#fly').isHidden());
  await key('c');
  await page.waitForFunction(() => !!window.shot.seat);
  await key('b');
  await overhead();
  assert(await guides.isHidden());
  await page.keyboard.down('x');
  await expectTurn(0);
  await page.keyboard.down('a');
  await expectTurn(-1);
  await page.waitForFunction(() => window.game().car.v < -6);
  await page.keyboard.up('a');
  await overhead();
  await key('b');
  await page.waitForFunction(() => !!window.shot.seat);
  assert(await guides.isHidden());
  await page.tap('#parking');
  await overhead();
  await page.keyboard.down('d');
  await expectTurn(1);
  await page.keyboard.up('d');
  await page.keyboard.up('x');
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().car.v > 1);
  assert(await guides.isHidden());
  await overhead();
  await parking.waitFor({ state: 'hidden' });
  await page.keyboard.up('w');
  assert(await page.evaluate(() => !!window.shot.seat && window.game().car.v > 20 / 3.6));
  await key('c');
  await drive('modely');
  await parking.waitFor();
  await page.locator('#speed').filter({ hasText: 'AWD' }).waitFor();
  await page.tap('#parking');
  await page.tap('#theme-switcher');
  await page.keyboard.down('s');
  await page.keyboard.down('a');
  await expectTurn(-1);
  for (const [width, height, lang, label] of [
    [390, 780, 'pt', 'Vista de cima'],
    [320, 640, 'ja', '真上から'],
    [667, 375, 'en', 'Top view'],
  ]) {
    await page.setViewportSize({ width, height });
    await page.selectOption('#lang-switcher', lang);
    // Wait until the camera and its SVG have rendered at the new viewport size.
    await page.waitForFunction(() => {
      const canvas = document.getElementById('city');
      return window.shot.camera.aspect === canvas.clientWidth / canvas.clientHeight;
    });
    await overhead();
    assert.equal(await parking.getAttribute('title'), label);
    assert(await page.locator('nav').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    assert(
      await guides.evaluate((svg) => {
        const bounds = svg.querySelector('.outline').getBoundingClientRect();
        return ['#radar', '#stick', '#touch'].every((id) => {
          const box = document.querySelector(id).getBoundingClientRect();
          return (
            bounds.right < box.left ||
            bounds.left > box.right ||
            bounds.bottom < box.top ||
            bounds.top > box.bottom
          );
        });
      }),
      'guides clear of touch controls at ' + width,
    );
    if (process.env.HC_SHOTS)
      await page.screenshot({ path: process.env.HC_SHOTS + '/parking-' + width + '.png' });
  }
  await page.keyboard.up('a');
  await page.keyboard.up('s');
  await drive('modely');
  await guides.waitFor({ state: 'hidden' });
  await key('f');
  await page.waitForSelector('#fly:visible');
  assert(await parking.isHidden());
  const fleet = await page.evaluate(async () => {
    const { catalog } = await import('./core.js');
    const { premiumModels } = await import('./drivetrain.js');
    return [...Object.keys(catalog), ...Object.keys(premiumModels), 'boxTruck', 'flatbed', 'bus'];
  });
  await page.setViewportSize({ width: 960, height: 640 });
  for (const type of fleet) {
    await drive(type);
    await page.waitForSelector('#parking[aria-pressed=false]');
    await key('b');
    await overhead();
  }
  await key('c');
  await page.waitForSelector('#parking[aria-pressed=false]');
  assert(await page.evaluate(() => !window.shot.seat && window.shot.camera.near < 1));
  await drive('moto');
  await parking.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log(
    'PASS parking on',
    fleet.length,
    'models, reverse, forward cutoff, camera restoration, touch and languages',
  );
} finally {
  await browser.close();
}
