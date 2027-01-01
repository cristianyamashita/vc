// Draw a signature at Laguna Tuning, save the style and use it on another car, there
// and at a shop for used cars, in the three languages.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,c:driver(w,p)});' });
  });
  await page.addInitScript(() => localStorage.getItem('app_lang') || localStorage.setItem('app_lang', 'pt'));
  const load = async () => {
    await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
    await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  };
  const shot = async (name) => {
    if (!process.env.HC_SHOTS) return;
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${process.env.HC_SHOTS}/signature-${name}.png` });
  };
  const key = (k) => page.keyboard.press(k);
  const fits = async (what) => assert(await page.evaluate(() => {
    const box = document.querySelector('#modal').getBoundingClientRect(), list = document.querySelector('#content');
    return box.top >= 0 && box.bottom <= innerHeight && box.right <= innerWidth && list.scrollWidth <= list.clientWidth + 1;
  }), what + ' fits');
  const sit = (id, type) => page.evaluate(async ([id, type]) => {
    const { pose, vehicle } = await import('./core.js'), { tuning } = await import('./speedway.js'), { w, p } = game();
    Object.assign(w, { hour: 12, hourPaused: true, rain: 0 });
    Object.assign(p, pose(tuning.x, tuning.z), { cash: 6000 });
    w.cars = [{ ...vehicle(id, type, tuning.x, tuning.z, Math.PI / 2), driver: p.id, owner: p.id }];
  }, [id, type]);
  const openPaint = async () => {
    await page.locator('#use').filter({ hasText: 'Oficina Laguna' }).waitFor();
    await key('f');
    await page.waitForSelector('.garage-stats');
    await key('v');
    await page.waitForSelector('.style-shelf');
  };
  await load();
  await sit('one', 'sport');
  await openPaint();
  assert.equal(await page.locator('.style-row button').count(), 0);
  await page.locator('.wrap-editor .neon-colors').first().locator('[data-color="#1747ee"]').click();
  await key('5');
  await page.locator('.wrap-editor .neon-colors').last().locator('[data-color="#ffcf08"]').click();
  await fits('the paint menu');
  await shot('paint');
  await key('e');
  const grid = page.locator('.sign-desk canvas');
  await grid.waitFor();
  const marks = () => page.evaluate(() => game().cam.shopPreview.wrap.marks);
  const ones = (s) => [...s].reduce((n, d) => n + parseInt(d, 16).toString(2).replaceAll('0', '').length, 0);
  await key('c');
  assert.equal(ones(await marks()), 0);
  const box = await grid.boundingBox();
  const at = (col, row) => [box.x + (col + 0.5) * box.width / 12, box.y + (row + 0.5) * box.height / 36];
  const drag = async (a, b) => {
    await page.mouse.move(...at(...a));
    await page.mouse.down();
    await page.mouse.move(...at(...b));
    await page.mouse.up();
  };
  await drag([2, 0], [2, 35]);
  assert.equal(ones(await marks()), 36, 'a fast drag leaves no gaps');
  await drag([2, 5], [2, 9]);
  assert.equal(ones(await marks()), 31, 'a stroke from a painted cell erases');
  await key('z');
  assert.equal(ones(await marks()), 36);
  await key('2');
  for (const row of [3, 6, 7, 30]) await page.mouse.click(...at(7, row));
  assert.equal(ones(await marks()), 36 + 4 * 11);
  await key('1');
  await drag([3, 12], [6, 12]);
  await drag([3, 15], [9, 15]);
  await grid.focus();
  await key('Space');
  await fits('the grid');
  await shot('grid');
  const drawn = await marks();
  await key('Escape');
  await page.waitForSelector('.style-shelf');
  assert.equal(await marks(), drawn);
  await key('k');
  const name = page.locator('.style-shelf input');
  assert.equal(await name.inputValue(), 'Estilo 1');
  await name.fill('Minha marca');
  await name.press('Enter');
  await page.locator('.style-row button', { hasText: 'Minha marca' }).waitFor();
  await shot('saved');
  await key('s');
  const painted = () => page.evaluate(() => [game().c.bodyColor, game().c.mods?.vinyl]);
  const wanted = [0x1747ee, { pattern: 4, ink: '#ffcf08', marks: drawn }];
  assert.deepEqual(await painted(), wanted);
  await shot('street');
  await load();
  assert.deepEqual(await painted(), wanted, 'kept after a reload');

  // Other models take the same style.
  for (const type of ['hilux', 'beetleGreen', 'modely']) {
    await sit('next-' + type, type);
    await openPaint();
    const chip = type === 'hilux' ? '[data-style="last"]' : '[data-style="0"]';
    await page.locator('.style-row ' + chip).click();
    await shot(type);
    await key('s');
    assert.deepEqual(await painted(), wanted);
  }
  for (const [lang, width] of [['ja', 960], ['en', 1440]]) {
    await page.setViewportSize({ width, height: width === 960 ? 640 : 900 });
    await page.keyboard.press('Escape');
    await page.selectOption('#lang-switcher', lang);
    await page.click('#theme-switcher');
    await key('f');
    await page.waitForSelector('.garage-stats');
    await key('v');
    await fits('paint ' + lang);
    await shot('paint-' + lang);
    await key('e');
    await fits('grid ' + lang);
    await shot('grid-' + lang);
    const keys = await page.locator('#modal [data-shortcut]:visible').evaluateAll((rows) => rows.map((row) => row.dataset.shortcut));
    assert.equal(keys.length, new Set(keys).size);
    await key('Enter');
    await page.waitForSelector('.style-shelf');
    await key('Escape');
  }
  // On foot at the counter of a shop for used cars
  await page.evaluate(async () => {
    const { usedLots } = await import('./car-lots.js'), { height } = await import('./world.js'), { w, p } = game(), { desk } = usedLots[0];
    const c = w.cars[0];
    delete c.driver;
    delete c.bodyColor;
    delete c.mods;
    Object.assign(c, { x: desk.x + 6, z: desk.z, y: height(desk.x + 6, desk.z), v: 0 });
    Object.assign(p, { x: desk.x, z: desk.z, y: height(desk.x, desk.z), a: -Math.PI / 2, drove: c.id });
  });
  await page.waitForFunction(async () => (await import('./core.js')).action(game().w, game().p) === 'usedCars');
  await page.waitForTimeout(250);
  await key('f');
  await page.locator('#extra-services').click();
  await page.locator('#content button', { hasText: 'Paint the car' }).click();
  await page.locator('[data-style="0"]').click();
  await shot('counter');
  await key('s');
  assert.deepEqual(await page.evaluate(() => [game().w.cars[0].bodyColor, game().w.cars[0].mods?.vinyl]), wanted);
  assert.deepEqual(errors, []);
  console.log('PASS signature drawing, undo, saved styles, other models, counter, reload and languages');
} finally {
  await browser.close();
}
