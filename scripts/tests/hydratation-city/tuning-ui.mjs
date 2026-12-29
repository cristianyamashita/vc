import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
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
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,c:driver(w,p)});',
    });
  });
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) {
      await page.waitForTimeout(480);
      await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
    }
  };
  const key = (k) => page.keyboard.press(k);
  const wait = (s, hasText) => page.locator(s).filter({ hasText }).first().waitFor({ timeout: 8000 });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.evaluate(async () => {
    const { pose, vehicle } = await import('./core.js');
    const { tuning } = await import('./speedway.js');
    const { w, p } = game();
    Object.assign(p, pose(tuning.x, tuning.z), { cash: 6000 });
    w.cars.push({
      ...vehicle('wrap-test', 'sport', tuning.x, tuning.z, Math.PI / 2),
      driver: p.id, owner: p.id,
    });
  });
  await wait('#use', 'Oficina Laguna');
  const open = async () => {
    await key('f');
    await page.waitForSelector('.garage-stats');
  };
  const fits = () => page.evaluate(() => {
    const m = document.querySelector('#modal');
    return m.scrollWidth <= m.clientWidth + 1 && m.getBoundingClientRect().right <= innerWidth + 1;
  });
  const part = name => page.locator('[data-part="' + name + '"]');
  await open();
  assert(await part('turbo2').isDisabled());
  await part('turbo').click();
  await open();
  await snap('tuning');
  assert(await fits());
  await wait('.garage-stats', '300 km/h');
  await part('turbo2').click();
  for (const name of ['tires', 'brakes']) {
    await open();
    await part(name).click();
  }
  await open();
  await wait('.garage-stats', '330 km/h');
  assert(await part('turbo2').isDisabled());
  const cash = await page.evaluate(() => game().p.cash);
  assert.equal(cash, 1500);
  await key('v');
  const body = page.locator('.wrap-editor .neon-colors').first();
  await body.locator('[data-color="#1747ee"]').click();
  await key('2');
  await snap('wrap');
  assert(await page.evaluate(() => !game().c.mods.vinyl && game().c.bodyColor == null));
  await key('Escape');
  await open();
  assert(await page.evaluate(() => !game().c.mods.vinyl && game().c.bodyColor == null));
  await page.locator('.wrap-open').click();
  await body.locator('[data-color="#ff640e"]').click();
  await page.locator('[data-pattern="2"]').tap();
  await page.locator('.wrap-editor .neon-colors').last().locator('[data-color="#101218"]').tap();
  await snap('wrap-offset');
  await key('s');
  const saved = () => page.evaluate(() => {
    const { p, c } = game();
    return [p.cash, c.bodyColor, c.mods];
  });
  const modified = [cash, 0xff640e, {
    turbo: true, turbo2: true, tires: true, brakes: true, vinyl: { pattern: 2, ink: '#101218' },
  }];
  assert.deepEqual(await saved(), modified);
  await page.reload();
  await page.waitForSelector('#time:not(:empty)');
  await wait('#use', 'Oficina Laguna');
  assert.deepEqual(await saved(), modified);
  await snap('wrap-street');
  for (const [lang, label, width] of [['ja', '塗装とストライプ', 390], ['en', 'Paint & stripes', 960]]) {
    await page.setViewportSize({ width, height: width === 390 ? 780 : 640 });
    await page.selectOption('#lang-switcher', lang);
    await page.click('#theme-switcher');
    await open();
    assert(await fits());
    await wait('.wrap-open', label);
    await snap('tuning-' + lang);
    await page.locator('.wrap-open').tap();
    await page.locator('[data-pattern="3"]').tap();
    assert(await fits());
    await snap('wrap-' + lang);
    await key('Escape');
    assert.deepEqual(await saved(), modified);
  }
  await open();
  await key('v');
  await key('1');
  await key('s');
  assert.equal((await saved())[2].vinyl, undefined);
  await page.selectOption('#lang-switcher', 'pt');
  await page.evaluate(async () => {
    const { vehicle } = await import('./core.js');
    const { p, w, c } = game();
    w.cars = [{ ...vehicle('second', 'sport', c.x, c.z), driver: p.id, owner: p.id }];
  });
  await open();
  await key('r');
  const box = part => page.locator('.repeat-list input[value="' + part + '"]');
  const confirm = page.locator('.rental-footer button:last-child');
  await wait('.rental-footer', 'Saldo insuficiente');
  assert.equal(await page.locator('.repeat-list :checked').count(), 6);
  assert(await confirm.isDisabled());
  assert(await fits());
  await box('turbo').uncheck();
  assert(await box('turbo2').isDisabled());
  assert(!(await box('turbo2').isChecked()));
  await wait('.rental-footer', 'Total · $1500');
  await box('brakes').uncheck();
  await wait('.rental-footer', 'Total · $850');
  await snap('repeat-tuning');
  await confirm.tap();
  assert.deepEqual(await saved(), [650, 0xff640e, { tires: true }]);
  await page.evaluate(() => {
    const { p, c } = game();
    p.cash = 1000;
    c.id = 'third';
    delete c.mods;
    delete c.bodyColor;
  });
  await open();
  await key('r');
  await wait('.rental-footer', 'Total · $850');
  await key('Enter');
  assert.deepEqual(await saved(), [150, 0xff640e, { tires: true }]);
  assert.deepEqual(errors, []);
  console.log('PASS workshop purchases, paint and vinyl preview, cancellation, reload, removal, touch and languages');
} finally {
  await browser.close();
}
