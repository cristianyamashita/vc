// On the page: the player sits down on the sofa and lies down on the bed, and Noa
// does the same. Told to wait, she stays where she is until she is called.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(40000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ welcomed: true, sound: false, quality: 'low', characterSeen: true, tour: { met: true } }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam, guide });' });
  });
  const at = (x, z, high, floor, a) => page.evaluate(async ([x, z, high, floor, a]) => {
    const { w, p } = game(), { home, houseAt } = await import('./world.js'), { upperLevel } = await import('./house-plan.js');
    const h = home(p.lot), b = houseAt(h.x, h.z);
    w.people = [];
    Object.assign(p, { x: b.x + x, z: b.z + z, y: b.y + (high ? upperLevel : 0.16), floor, a, v: 0 });
  }, [x, z, high, floor, a]);
  const sits = (pose) => page.waitForFunction((pose) => game().cam.tutor.sits?.pose === pose, pose);
  const upright = () => page.waitForFunction(() => game().cam.tutor.way === 'foot' && !game().cam.tutor.sits);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForFunction(() => window.game && document.querySelector('#time')?.textContent);
  await at(-3.58, 2.46, false, 'H0', 0);
  await page.locator('#use').filter({ hasText: 'Sentar' }).waitFor();
  await upright();
  await page.keyboard.press('f');
  await sits('sit');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/beside-sofa.png' });
  await page.keyboard.press('f');
  await upright();
  console.log('PASS the sofa');
  await at(3.4, -0.7, true, 'H1', 0);
  await page.locator('#use').filter({ hasText: 'Deitar' }).waitFor();
  await upright();
  await page.keyboard.press('f');
  await sits('sleep');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/beside-bed.png' });
  // Both go under the quilt, and out of it again.
  await page.keyboard.press('g');
  await page.waitForFunction(() => game().p.rest.covered && game().cam.tutor.sits.covered);
  await page.waitForTimeout(600);
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/beside-quilt.png' });
  await page.keyboard.press('g');
  await page.waitForFunction(() => !game().p.rest.covered && !game().cam.tutor.sits.covered);
  // Wait here (4), then come along (3).
  await page.keyboard.press(';');
  await page.keyboard.press('4');
  await page.waitForFunction(() => game().guide.waiting);
  await page.keyboard.press('f');
  await page.waitForFunction(() => !game().p.rest);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => game().cam.tutor.sits?.pose), 'sleep', 'she waits on the bed');
  await page.keyboard.press(';');
  await page.keyboard.press('3');
  await upright();
  console.log('PASS the bed, waiting and coming along');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
