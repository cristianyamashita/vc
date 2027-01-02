import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const errors = [];
const server = process.env.HC_SERVER;
const base = server || process.env.VC_URL || 'http://127.0.0.1:8914';
async function open() {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    hasTouch: true,
    serviceWorkers: 'block',
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, act });' });
  });
  await page.goto(base + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  return page;
}
async function join(page, name) {
  await page.click('#lan');
  await page.fill('input[placeholder="Nickname"]', name);
  await page.locator('#content button').first().click();
  await page.waitForSelector('#chat:visible');
  await page.waitForSelector('#latency:not(:empty)');
}
async function leave(page) {
  await page.click('#lan');
  await page.locator('#content button').first().click();
  await page.waitForSelector('#chat', { state: 'hidden' });
}
async function snap(page, name) {
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
}
try {
  const page = await open();
  if (server) await join(page, 'Sol');
  await page.tap('#time:enabled');
  await page.fill('#environment [name=hour]', '04:05');
  await page.check('#environment [name=paused]');
  await page.selectOption('#environment [name=weather]', 'fog');
  await snap(page, 'environment');
  await page.click('#environment button');
  await page.waitForFunction(() => game().w.hourPaused && game().w.fog === 1);
  await page.locator('#time').filter({ hasText: '04:05' }).waitFor();
  if (!server) {
    await page.reload();
    await page.locator('#time').filter({ hasText: '04:05' }).waitFor();
    assert(await page.evaluate(() => game().w.soloWeather === 'fog' && game().w.hourPaused));
  }
  await page.keyboard.press('m');
  const jump = page.locator('#map-teleport');
  await jump.waitFor();
  assert(await jump.isDisabled());
  if (!server) assert(await page.locator('#map-teleport-last').isHidden());
  if (server) {
    // Use a marked vehicle as the first destination, then drive it across town.
    await page.selectOption('.map-cars', 'car');
    await page.click('#map');
    await jump.click();
    await page.locator('#use').filter({ hasText: 'Steal' }).waitFor();
    await page.keyboard.press('f');
    await page.waitForFunction(() => game().w.cars.some((c) => c.driver === game().p.id));
    await page.click('#map');
  }
  const canvas = page.locator('.map-pane canvas');
  const rect = await canvas.boundingBox();
  await canvas.tap({ position: { x: rect.width * 0.2, y: rect.height * 0.2 } });
  assert(await jump.isEnabled());
  await snap(page, 'teleport');
  await jump.tap();
  await page.waitForFunction(() => game().p.x < -900 && game().p.z < -900);
  // Back to the start with the button, and over there again with its key
  const last = page.locator('#map-teleport-last');
  await page.click('#map');
  await last.waitFor();
  await snap(page, 'teleport-last');
  await last.click();
  await page.waitForFunction(() => game().p.x > -900 && game().p.cameFrom.x < -900);
  await page.keyboard.press('m');
  await last.waitFor();
  await page.keyboard.press('v');
  await page.waitForFunction(() => game().p.x < -900 && game().p.z < -900);
  if (server) {
    assert(await page.evaluate(() => {
      const { w, p } = game();
      return w.cars.some((c) => c.driver === p.id && c.x === p.x && c.z === p.z && !c.v);
    }));
    await page.click('#map');
    await jump.waitFor();
    const b = await open();
    await join(b, 'Luna');
    await page.waitForSelector('#time:disabled');
    await jump.waitFor({ state: 'hidden' });
    await b.waitForSelector('#time:disabled');
    assert.equal(await page.evaluate(() => Object.keys(game().w.players).length), 1);
    assert(await page.evaluate(() => !game().w.hourPaused && !game().w.soloWeather));
    await page.evaluate(() => game().act('t:0:0:0'));
    await page.locator('#notice').filter({ hasText: 'playing alone' }).waitFor();
    assert(await page.evaluate(() => game().p.x < -900));
    await leave(b);
    await jump.waitFor();
    await page.click('#close');
    await page.click('#time:enabled');
    await join(b, 'Luna');
    await page.waitForSelector('#modal', { state: 'hidden' });
    await leave(b);
    await page.waitForSelector('#time:enabled');
    await leave(page);
    console.log('PASS lone room, distant second player, denied action and live control updates');
  } else {
    await page.click('#config');
    await page.click('#environment-settings');
    await page.uncheck('#environment [name=paused]');
    await page.selectOption('#environment [name=weather]', 'rain');
    await page.click('#environment button');
    await page.waitForFunction(() => game().w.hour > 245 / 60 && game().w.rain === 1);
    await page.evaluate(async () => {
      const { w, p } = game();
      const car = w.cars.find((c) => c.id === 'nova-compact');
      const { pose } = await import('./core.js');
      Object.assign(p, pose(car.x, car.z - 2.6));
    });
    await page.keyboard.press('f');
    await page.waitForFunction(() => game().w.cars.some((c) => c.driver === game().p.id));
    await page.selectOption('#lang-switcher', 'pt');
    await page.click('#theme-switcher');
    await page.setViewportSize({ width: 390, height: 780 });
    await page.tap('#map');
    await canvas.tap({ position: { x: 50, y: 50 } });
    await snap(page, 'teleport-pt');
    await page.keyboard.press('z');
    await page.waitForFunction(() => game().p.x < -800);
    assert(await page.evaluate(() => {
      const { w, p } = game();
      const c = w.cars.find((v) => v.driver === p.id);
      return c && c.x === p.x && c.z === p.z && !c.v;
    }));
    for (const lang of ['pt', 'ja']) {
      await page.selectOption('#lang-switcher', lang);
      await page.tap('#time');
      await snap(page, 'environment-' + lang);
      assert(await page.evaluate(() => {
        const form = document.querySelector('#environment');
        return form.scrollWidth <= form.clientWidth && form.elements.weather.options.length === 5;
      }));
      await page.tap('#close');
    }
    console.log('PASS local clock, reload, weather, touch map, driving, keyboard and narrow layouts');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
