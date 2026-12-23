import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 }, serviceWorkers: 'block', hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam});' });
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/barber-' + name + '.png' });
  };
  const key = (k) => page.keyboard.press(k);
  const wait = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 15000 });
  const look = () => page.evaluate(() => {
    const { hair, cash } = game().p;
    return { hair, cash };
  });
  const ready = () => page.waitForFunction(() => {
    const portrait = document.querySelector('#modal[open] .barber-portrait canvas');
    return portrait?.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0;
  });
  const checkout = page.locator('.barber-checkout button');
  const checkLayout = async (width, height) => {
    await page.setViewportSize({ width, height });
    const overflow = await page.locator('#modal').evaluate((el) =>
      [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
    assert.deepEqual(overflow, [0, 0], width + 'px ' + overflow);
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.selectOption('#lang-switcher', 'pt');
  await key('m');
  await page.getByRole('button', { name: /Barbearia/ }).click();
  await wait('#goal', 'Barbearia');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { barber } = await import('./world.js');
    Object.assign(game().p, pose(barber.x, 14, Math.PI / 2), { cash: 100 });
  });
  await wait('#cash', '100');
  await snap('shop');
  await page.keyboard.down('w');
  await wait('#use', 'Barbearia');
  await page.keyboard.up('w');
  await snap('inside');
  const before = await look();
  await key('f');
  await ready();
  assert.equal(await page.locator('.barber-styles button').count(), 12);
  assert.equal(await page.locator('.barber-colors button').count(), 14);
  assert(await checkout.isDisabled());
  await key('8');
  await wait('.barber-checkout button', '$50');
  await page.click('[data-color="#9755eb"]');
  await wait('.barber-checkout button', 'Saldo insuficiente · $130');
  assert(await checkout.isDisabled());
  await key('r');
  assert(await checkout.isDisabled());
  await key('9');
  await key('Escape');
  assert.deepEqual(await look(), before);
  await page.evaluate(() => { game().p.cash = 260; });
  await wait('#cash', '260');
  await key('f');
  await ready();
  await key('9');
  await page.click('[data-color="#9755eb"]');
  await wait('.barber-checkout button', 'Pagar · $130');
  await checkLayout(960, 640);
  await snap('pt');
  const preview = () => page.locator('.barber-portrait canvas').evaluate((c) => c.toDataURL());
  const front = await preview();
  await key('e');
  await page.waitForFunction((front) => document.querySelector('.barber-portrait canvas').toDataURL() !== front, front);
  await key('p');
  await wait('#notice', 'Novo visual salvo');
  await wait('#cash', '130');
  const paid = { cash: 130, hair: { style: 'waves', color: '#9755eb' } };
  assert.deepEqual(await look(), paid);
  await snap('paid');
  await page.reload();
  await wait('#use', 'Barbearia');
  assert.deepEqual(await look(), paid);
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#theme-switcher');
  await checkLayout(390, 780);
  await page.tap('#use');
  await ready();
  await wait('#title', '理髪店');
  assert(await checkout.isDisabled());
  await page.tap('[data-style="fade"]');
  await checkLayout(390, 780);
  await snap('ja');
  await checkout.tap();
  assert.deepEqual(await look(), { cash: 80, hair: { style: 'fade', color: '#9755eb' } });
  await page.selectOption('#lang-switcher', 'en');
  await page.tap('#use');
  await ready();
  await wait('#title', 'Barbershop');
  await page.locator('.barber-line input').fill('#18ac42');
  await wait('.barber-checkout button', 'Pay · $80');
  await checkLayout(320, 640);
  await snap('en');
  await checkLayout(780, 380);
  await checkout.tap();
  assert.deepEqual(await look(), { cash: 0, hair: { style: 'fade', color: '#18ac42' } });
  await page.tap('#use');
  await ready();
  await page.tap('[data-style="buzz"]');
  assert(await checkout.isDisabled());
  await page.tap('#close');
  assert.deepEqual(errors, []);
  console.log('PASS map, walk-in, preview, reset, cancellation, costs, reload, EN/PT/JA, touch and custom dye');
} finally {
  await browser.close();
}
