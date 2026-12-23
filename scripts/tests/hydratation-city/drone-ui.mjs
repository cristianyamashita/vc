import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|feedback loop/i.test(m.text())) errors.push(m.text());
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS)
      await page.screenshot({ path: process.env.HC_SHOTS + '/flight-' + name + '.png' });
  };
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.keyboard.press('b');
  await page.waitForSelector('#precision[aria-pressed=true]');
  await snap('start');
  await page.keyboard.press('2');
  await page.waitForSelector('#cruise[aria-pressed=true]');
  await page.keyboard.down('e');
  await page.waitForFunction(() => parseInt(document.querySelector('#altitude').textContent.slice(2)) >= 24);
  await page.keyboard.up('e');
  await page.mouse.move(450, 105);
  await page.mouse.down();
  await page.mouse.move(450, 356, { steps: 3 });
  await page.mouse.up();
  await snap('overhead');
  await page.keyboard.press('1');
  await page.waitForSelector('#precision[aria-pressed=true]');
  await page.mouse.move(729, 592);
  await page.mouse.down();
  await page.mouse.move(729, 60, { steps: 5 });
  await page.mouse.up();
  await snap('sky');
  await page.tap('#level');
  await page.keyboard.press('c');
  await snap('first');
  await page.keyboard.press('c');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#cruise');
  await page.waitForSelector('#cruise[aria-pressed=true]');
  await page.tap('#theme-switcher');
  await snap('mobile');
  const box = await page.locator('#city').boundingBox();
  assert.equal(box.x, 0);
  assert.equal(box.width, 390);
  assert((await page.locator('#stick').boundingBox()).x > 0);
  const y = () => page.locator('#altitude').evaluate((el) => parseInt(el.textContent.slice(2)));
  const top = await y();
  const down = await page.locator('#descend').boundingBox();
  await page.mouse.move(down.x + 10, down.y + 10);
  await page.mouse.down();
  await page.waitForFunction(
    (start) => parseInt(document.querySelector('#altitude').textContent.slice(2)) < start,
    top,
  );
  await page.mouse.up();
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [left, right] of [
    ['#stick', '#flight'],
    ['#radar', '#use'],
  ]) {
    const a = await page.locator(left).boundingBox(),
      b = await page.locator(right).boundingBox();
    assert(a.x + a.width <= b.x && b.x + b.width <= 320);
  }
  await page.keyboard.press('h');
  await page.waitForSelector('#flight', { state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('PASS drone keyboard, touch controls, camera views, altitude, recall');
} finally {
  await browser.close();
}
