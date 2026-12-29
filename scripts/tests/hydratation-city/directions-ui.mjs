import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      quality: 'low', sound: false, byStreets: true, tour: { met: true, small: true },
    }));
  });
  await page.route('**/hydratation-city/app.js', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + `
      window.placeCar = async (x, z, a) => {
        const {pose} = await import('./core.js');
        const c = w.cars.find(c => c.id === 'test-route') || { id: 'test-route', type: 'mustang', damage: 0 };
        if (!w.cars.includes(c)) w.cars.push(c);
        Object.assign(c, pose(x,z,a), {driver:p.id});
        Object.assign(p, pose(x,z,a));
        cam.dir = a;
      };
      window.setGoal = target => { pin = target; };
    ` });
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  const cards = page.locator('#directions > div:visible');
  const destination = { x: 200, z: 600, floor: 'G' };
  await page.evaluate(target => setGoal(target), destination);
  await page.waitForTimeout(300);
  assert.equal(await cards.count(), 0);
  await page.evaluate(() => placeCar(-695, 397, 0));
  await cards.first().filter({hasText:'Vire à direita'}).waitFor();
  assert.equal(await cards.count(), 2);
  assert.match(await cards.first().textContent(), /495 m/);
  assert.match(await cards.last().textContent(), /200 mVire à esquerda/);
  const shot = async name => {
    if (process.env.HC_SHOTS) await page.screenshot({path: process.env.HC_SHOTS + '/' + name + '.png'});
  };
  await shot('directions');
  for (const [width, height] of [[390, 780], [780, 380], [960, 640]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(300);
    await shot('directions-' + width);
    assert(await cards.evaluateAll(rows => rows.every(row => {
      const r = row.getBoundingClientRect(), tutor = document.querySelector('#tutor-menu').getBoundingClientRect();
      return r.top >= 0 && r.right <= innerWidth && (r.bottom < tutor.top || r.left > tutor.right);
    })));
  }
  await page.evaluate(() => placeCar(-295, 397, 0));
  await cards.first().filter({hasText:/^Siga por 95 m/}).waitFor();
  await page.evaluate(() => placeCar(-197, 450, Math.PI / 2));
  await cards.first().filter({hasText:'Vire à esquerda'}).waitFor();
  await page.evaluate(() => setGoal(null));
  await cards.first().waitFor({state:'hidden'});
  await page.evaluate(target => setGoal(target), destination);
  await cards.first().waitFor();
  await page.keyboard.press('f');
  await cards.first().waitFor({state:'hidden'});
  assert.deepEqual(errors, []);
  console.log('PASS two driving directions, countdown, turn, clearing destination and responsive layouts');
} finally {
  await browser.close();
}
