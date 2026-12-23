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
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  // Change only the test profile's starting point between scenes.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const expect = (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  const key = (s) => page.keyboard.press(s);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  const bag = page.locator('#bag-options'),
    actions = page.locator('#action-options');
  const both = async () => {
    assert((await bag.isVisible()) && (await actions.isVisible()));
    assert(!(await page.locator('#modal').isVisible()));
    for (const row of await page.locator('#panels section button').all()) {
      const code = await row.getAttribute('aria-keyshortcuts');
      assert(code && code === (await row.locator('kbd').textContent()));
    }
    const keys = await page.locator('#panels button:visible kbd').allTextContents();
    assert.equal(new Set(keys).size, keys.length);
  };
  await key('i');
  await page.tap('#menu');
  await both();
  await snap('side');
  const tick = await page.evaluate(() => window.game().w.tick);
  await key('3');
  await key('2');
  await page.waitForSelector('#skate-fast[aria-pressed=true]');
  await both();
  const caps = page.locator('#pressed-keys kbd');
  await page.keyboard.down('w');
  await expect('#speed', '50,5 km/h');
  assert.equal(await caps.count(), 0);
  await page.keyboard.up('w');
  assert((await page.evaluate(() => window.game().w.tick)) > tick);
  await key('3');
  await expect('#backpack', 'Mochila');
  await key('o');
  assert((await actions.isHidden()) && (await bag.isVisible()));
  await key('z');
  assert(!(await page.evaluate(() => window.game().cam.cinema)));
  await key('o');
  await key('z');
  assert(await page.evaluate(() => window.game().cam.cinema));
  await key('z');
  await page.tap('#backpack');
  assert((await actions.isVisible()) && (await bag.isHidden()));
  await key('3');
  assert(!(await page.evaluate(() => window.game().w.skating[0])));
  await key('i');
  await key('k');
  await expect('#title', 'Configurações');
  const showKeys = page.locator('#hc-showKeys');
  assert.equal(await showKeys.isChecked(), false);
  await key('9');
  assert.equal(await showKeys.isChecked(), true);
  const shadow = page.locator('#hc-shadows');
  const checked = await shadow.isChecked();
  await key('1');
  assert.notEqual(await shadow.isChecked(), checked);
  await key('q');
  await expect('#choices', 'Equilibrada');
  await key('3');
  assert.equal(await page.locator('#quality').inputValue(), 'balanced');
  assert(!(await page.evaluate(() => window.game().w.skating[0])));
  await key('Escape');
  await both();
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.keyboard.down('w');
  assert.deepEqual(await caps.allTextContents(), ['Shift', 'W']);
  await page.keyboard.up('w');
  await page.locator('#pressed-KeyW').waitFor({ state: 'detached' });
  assert.deepEqual(await caps.allTextContents(), ['Shift']);
  await key('m');
  await page.keyboard.up('Shift');
  assert.equal(await caps.count(), 0);
  await page.waitForSelector('.map-places');
  const shortcuts = await page
    .locator('#modal [data-shortcut]:visible')
    .evaluateAll((rows) => rows.map((row) => row.dataset.shortcut));
  assert.equal(shortcuts.length, new Set(shortcuts).size);
  await key('a');
  const name = page.locator('.map-editor input');
  await name.pressSequentially('iom1234sf');
  assert.equal(await name.inputValue(), 'iom1234sf');
  assert.equal(await caps.count(), 0);
  await key('Enter');
  await key('l');
  await expect('#choices', 'iom1234sf');
  await key('1');
  await both();
  await key('u');
  await key('3');
  await expect('#menu', '行動');
  await key('t');
  for (const [width, height] of [
    [390, 780],
    [320, 640],
    [780, 380],
    [960, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await both();
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('header,nav,#panels section,#panels button')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.id || el.textContent),
    );
    assert.deepEqual(overflow, [], width + 'px');
    await snap('side-' + width);
  }
  await page.tap('#lang-switcher');
  await expect('#choices', 'PT');
  await key('2');
  await page.setViewportSize({ width: 390, height: 780 });
  await key('2');
  await expect('#notice', 'hall');
  const message = await page.locator('#notice').boundingBox();
  assert(message.x + message.width < (await bag.boundingBox()).x);
  await page.setViewportSize({ width: 960, height: 640 });
  await key('b');
  await expect('#action-options', 'Voo de precisão');
  await key('2');
  await page.waitForSelector('#cruise[aria-pressed=true]');
  assert(await bag.locator('[data-shortcut="3"]').isDisabled());
  await both();
  await key('h');
  await page.evaluate(async () => {
    const { w, p } = window.game();
    const { pose } = await import('./core.js');
    const car = w.cars.find((c) => c.id === 'nova-compact');
    p.owned.push('skate');
    Object.assign(p, pose(car.x, car.z - 2.6));
  });
  await expect('#action-options', 'Roubar veículo');
  await key('4');
  await expect('#backpack', 'Skate');
  await key('f');
  await expect('#action-options', 'Marcha lenta');
  await key('2');
  await expect('#speed', 'D2');
  await both();
  await snap('driving');
  await key('7');
  await expect('#title', 'Motors');
  await key('2');
  await both();
  await key('f');
  await expect('#backpack', 'Mochila');
  await key('5');
  assert(!(await page.evaluate(() => window.game().p.owned.includes('skate'))));
  await both();
  assert.deepEqual(errors, []);
  console.log(
    'PASS independent persistent panels, live movement, keyboard and touch, modal choices, typing, localization and vehicle transitions',
  );
} finally {
  await browser.close();
}
