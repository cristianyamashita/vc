// The jump in the browser: keys, touch button, pose, camera and help.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block', hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: true }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.locator('#backpack').filter({ hasText: 'Mochila' }).waitFor();
  // Record the highest point after a key, a tap or anything else.
  const place = (o = {}) =>
    page.evaluate(async (o) => {
      const { w, p, cam } = window.game(), { height } = await import('./world.js'), { vehicle } = await import('./core.js');
      w.hour = 11;
      w.people = [];
      w.cars = o.car ? [vehicle('climb', o.car, 645, 813, Math.PI)] : []; delete w.market;
      w.jumps = {};
      if (o.gear) w.skating[p.lot] = o.gear;
      else delete w.skating[p.lot];
      Object.assign(p, { x: 640, z: 813, y: height(640, 813), a: 0, v: o.v || 0, floor: 'G' });
      Object.assign(cam, { yaw: 1.2, pitch: 0, first: !!o.first });
      window.track = { top: 0, eye: [] };
      cancelAnimationFrame(window.tracking);
      const look = () => {
        window.track.top = Math.max(window.track.top, p.y - height(p.x, p.z));
        window.tracking = requestAnimationFrame(look);
      };
      look();
    }, o);
  const state = () =>
    page.evaluate(async () => {
      const { w, p } = window.game(), { height } = await import('./world.js');
      return { top: window.track.top, above: p.y - height(p.x, p.z), v: p.v, x: p.x, air: !!w.jumps[p.lot] };
    });
  const landed = () => page.waitForFunction(() => window.track.top > 0.5 && !window.game().w.jumps[window.game().p.lot]);

  await place();
  await page.keyboard.press('Space');
  await landed();
  let s = await state();
  assert(s.top > 0.9 && s.top < 1.1 && Math.abs(s.above) < 0.01, JSON.stringify(s));

  // Climb a parked car and stand on it.
  await place({ car: 'vezel' });
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().p.x > 641.7);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game().p.x > 644.4);
  await page.keyboard.up('w');
  await page.waitForTimeout(300);
  s = await state();
  assert(s.above > 0.8 && !s.air, JSON.stringify(s));
  await snap('jump-car');

  // On wheels the speed stays, and S brakes.
  for (const gear of ['roller', 'skate']) {
    await place({ gear, v: 6 });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.track.top > 0.6);
    await snap('jump-' + gear);
    s = await state();
    assert(s.v > 4.5, JSON.stringify(s));
    await landed();
    await page.keyboard.down('s');
    await page.waitForFunction(() => window.game().p.v === 0);
    await page.keyboard.up('s');
  }

  // First person, too.
  await place({ first: true });
  await page.keyboard.press('Space');
  await landed();

  // The touch key says what it does.
  await page.setViewportSize({ width: 390, height: 844 });
  await place();
  const button = page.locator('#touch [data-key="Space"]');
  await page.locator('#touch .jump').waitFor();
  assert.equal(await button.getAttribute('aria-label'), 'Pular');
  await button.tap();
  await landed();
  await snap('jump-phone');
  await page.setViewportSize({ width: 960, height: 640 });

  // With a weapon in the hand the key still jumps. It fires while they aim.
  await place();
  await page.evaluate(async () => {
    const { w, p } = window.game(), { command } = await import('./core.js');
    p.owned.push('pistol');
    command(w, p, 'draw-pistol');
  });
  await page.waitForFunction(() => !!window.game().p.weapon);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => Object.keys(window.game().w.jumps).length > 0);
  await landed();
  assert.equal(await page.evaluate(() => window.game().p.readyAt ?? 0), 0);
  await page.keyboard.press('z');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game().p.readyAt > 0);
  assert(await page.evaluate(() => !Object.keys(window.game().w.jumps).length));
  await page.keyboard.press('z');
  await page.keyboard.press('h');

  // In a car it is the handbrake again.
  await place({ car: 'car' });
  await page.evaluate(() => {
    const { w, p } = window.game();
    w.cars[0].driver = p.id;
  });
  await page.waitForFunction(() => !document.querySelector('#touch [data-key="Space"]').classList.contains('jump'));
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => !Object.keys(window.game().w.jumps).length));
  await page.evaluate(() => delete window.game().w.cars[0].driver);

  for (const [lang, text] of [['pt', 'Use Espaço para pular'], ['en', 'Press Space to jump'], ['ja', 'ジャンプします']]) {
    await page.selectOption('#lang-switcher', lang);
    await page.keyboard.press('F1');
    await page.locator('dialog[open]').filter({ hasText: text }).waitFor();
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors, []);
  console.log('jump ui ok');
} finally {
  await browser.close();
}
