// The way out of the hospital and the police station on the page: the face of
// the player with the building behind, and the usual camera once they walk.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
async function open(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
  });
  const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
    const response = await route.fetch(), code = await response.text(), next = change(code);
    assert.notEqual(next, code, file);
    await route.fulfill({ response, body: next });
  });
  await patch('app.js', (s) => s + '\nwindow.game=()=>({w,p,cam});');
  await patch('view.js', (s) => s.replace('  const arsenal = weaponView(', '  window.eye = camera;\n  const arsenal = weaponView('));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  await page.evaluate(() => {
    const { w } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: w.cars.filter((c) => Math.abs(c.z) > 60) });
    // How far the camera is towards the street, and where it looks.
    window.shot = () => {
      const { p } = game(), e = eye.matrixWorld.elements;
      return { street: eye.position.z - p.z, side: Math.abs(eye.position.x - p.x), looks: -e[10], a: p.a, z: p.z };
    };
  });
  return { page, errors };
}
const front = (s, far = 4) => s.street > far && s.side < 0.4 && s.looks < -0.9 && Math.abs(s.a - Math.PI / 2) < 0.001;
try {
  await Promise.all([[960, 640, false], [390, 780, true]].map(async ([width, height, touch]) => {
    const { page, errors } = await open(width, height, touch), shot = () => page.evaluate(() => shot());
    const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/way-out-${width}-${name}.png` });
    const cdp = touch && (await page.context().newCDPSession(page)), box = touch && (await page.locator('#stick').boundingBox());
    const walk = async (on) => {
      if (!touch) return on ? page.keyboard.down('w') : page.keyboard.up('w');
      const x = box.x + box.width / 2, y = box.y + box.height / 2, at = (dy) => [{ x, y: y - dy, id: 1 }];
      if (!on) return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      return cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(box.height * 0.45) });
    };
    for (const place of ['hospital', 'station']) {
      await page.evaluate(async (place) => {
        const { w, p } = game(), { hospital, policeStation: s, height } = await import('./world.js');
        const g = { a: Math.PI / 2, v: 0, floor: 'G' };
        if (place === 'station') Object.assign(p, g, { x: s.x, z: s.z, y: height(s.x, s.z), arrest: { at: w.tick, fine: 0, exitUntil: w.tick + 72 } });
        else Object.assign(p, g, { x: hospital.x + 40, z: 8, a: 0.7, hospitalUntil: w.tick + 10 });
      }, place);
      await page.waitForFunction((place) => (place === 'station' ? game().p.z > -14.75 : game().p.dischargedAt), place);
      await page.waitForTimeout(500);
      assert(front(await shot()), `${place}: ${JSON.stringify(await shot())}`);
      await snap(place);
      // It waits. A look around turns the camera and not the player.
      await page.waitForTimeout(1500);
      if (!touch) {
        await page.mouse.move(480, 330);
        await page.mouse.down();
        await page.mouse.move(600, 330, { steps: 4 });
        await page.waitForTimeout(150);
        const turned = await shot();
        assert(turned.side > 1 && Math.abs(turned.a - Math.PI / 2) < 0.001, JSON.stringify(turned));
        await page.mouse.move(480, 330, { steps: 4 });
        await page.mouse.up();
        await page.waitForTimeout(150);
      }
      const still = await shot();
      assert(front(still), `${place} later: ${JSON.stringify(still)}`);
      // They walk away from the building, and the camera follows.
      await walk(true);
      await page.waitForFunction((z) => game().p.z > z + 1.5 && shot().street < -2.5 && shot().looks > 0.9, still.z);
      await walk(false);
      await snap(place + '-walk');
      assert.equal(await page.evaluate(() => game().cam.out.front < 0.2 && !game().cam.out.waiting), true);
    }
    assert.deepEqual(errors, []);
    console.log('PASS', width + '×' + height, 'they face the camera with the building behind until they walk');
    await page.close();
  }));
} finally {
  await browser.close();
}
