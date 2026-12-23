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
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/clothing-' + name + '.png' });
  };
  const key = (k) => page.keyboard.press(k);
  const wait = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 15000 });
  const look = () => page.evaluate(() => {
    const { clothes, wardrobe, hair, cash } = game().p;
    return { clothes, wardrobe, hair, cash };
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
  await page.getByRole('button', { name: /Loja de roupas/ }).click();
  await wait('#goal', 'Loja de roupas');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { clothingStore } = await import('./world.js');
    Object.assign(game().p, pose(clothingStore.x, 14, Math.PI / 2), { cash: 100 });
  });
  await wait('#cash', '100');
  await snap('shop');
  await page.keyboard.down('w');
  await wait('#use', 'Loja de roupas');
  await page.keyboard.up('w');
  await snap('inside');
  const before = await look();
  await key('f');
  await ready();
  const swatch = (part, color) => page.locator('[data-part="' + part + '"] [data-color="' + color + '"]');
  const owned = page.locator('.clothing-editor select');
  const current = () => page.locator('.barber-portrait canvas').evaluate((c) => c.toDataURL());
  assert.equal(await page.locator('.barber-styles button').count(), 13);
  assert.equal(await page.locator('.barber-colors button').count(), 28);
  assert(await checkout.isDisabled());
  await key('5');
  await wait('.barber-checkout button', 'Saldo insuficiente · $180');
  assert(await checkout.isDisabled());
  await key('r');
  assert(await checkout.isDisabled());
  await key('2');
  await key('Escape');
  assert.deepEqual(await look(), before);
  await page.evaluate(() => { game().p.cash = 400; });
  await wait('#cash', '400');
  await key('f');
  await ready();
  await page.click('[data-style="hoodie"]');
  await swatch('top', '#ffc043').click();
  await key('9');
  await swatch('bottom', '#376048').click();
  await wait('.barber-checkout button', 'Pagar · $340');
  await checkLayout(960, 640);
  await snap('pt');
  const front = await current();
  await key('e');
  await page.waitForFunction((front) => document.querySelector('.barber-portrait canvas').toDataURL() !== front, front);
  await key('p');
  await wait('#notice', 'Roupa trocada');
  await wait('#cash', '60');
  const paid = await look();
  assert.equal(paid.cash, 60);
  assert.deepEqual(paid.clothes, {
    ...before.clothes,
    top: { style: 'hoodie', color: '#ffc043' },
    bottom: { style: 'cargo', color: '#376048' },
  });
  assert.deepEqual(paid.hair, before.hair);
  await snap('paid');
  await page.reload();
  await wait('#use', 'Loja de roupas');
  assert.deepEqual(await look(), paid);
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#theme-switcher');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#use');
  await ready();
  await wait('#title', '洋服店');
  assert(await checkout.isDisabled());
  await owned.first().selectOption({ index: 1 });
  await owned.last().selectOption({ index: 1 });
  await wait('.barber-checkout button', '着替える · 無料');
  await snap('ja');
  await checkLayout(390, 780);
  await checkout.tap();
  assert.deepEqual(await look(), { ...paid, clothes: before.clothes });
  await page.selectOption('#lang-switcher', 'en');
  await page.tap('#use');
  await ready();
  await wait('#title', 'Clothing store');
  await owned.last().selectOption({ index: 2 });
  await page.locator('.barber-line input').first().fill('#18ac42');
  await wait('.barber-checkout button', 'Pay · $60');
  await page.setViewportSize({ width: 320, height: 640 });
  await snap('en');
  await checkLayout(320, 640);
  await checkLayout(780, 380);
  await snap('landscape');
  assert(await page.locator('.clothing-editor .barber-options').evaluate((el) => el.scrollHeight <= el.clientHeight));
  await checkout.tap();
  const custom = await look();
  assert.equal(custom.cash, 0);
  assert.deepEqual(custom.clothes, { ...paid.clothes, top: { style: 'tee', color: '#18ac42' } });
  await page.tap('#use');
  await ready();
  await page.tap('[data-style="polo"]');
  assert(await checkout.isDisabled());
  await owned.first().selectOption({ index: 2 });
  await checkout.tap();
  assert.deepEqual((await look()).clothes, paid.clothes);
  await page.setViewportSize({ width: 960, height: 640 });
  await page.selectOption('#lang-switcher', 'pt');
  await page.click('#theme-switcher');
  await page.evaluate(() => { game().p.cash = 400; });
  await wait('#cash', '400');
  await key('f');
  await ready();
  await key('m');
  await page.click('[data-style="trek"]');
  await swatch('backpack', '#ef622c').click();
  await wait('.barber-checkout button', 'Pagar · $220');
  await checkLayout(960, 640);
  await snap('mochilas');
  await key('s');
  await page.click('[data-style="boots"]');
  await swatch('shoes', '#806548').click();
  await wait('.barber-checkout button', 'Saldo insuficiente · $410');
  assert(await checkout.isDisabled());
  await key('r');
  assert(await checkout.isDisabled());
  await key('m');
  assert.equal(await page.locator('[data-style="classic"]').getAttribute('aria-pressed'), 'true');
  await page.tap('[data-style="urban"]');
  await swatch('backpack', '#009c95').tap();
  await snap('urban');
  await page.tap('[data-category="shoes"]');
  await page.tap('[data-style="high"]');
  await swatch('shoes', '#a93635').tap();
  await wait('.barber-checkout button', 'Pagar · $275');
  await snap('calcados');
  await checkLayout(390, 780);
  await snap('shoes-touch');
  await page.tap('[data-category="backpack"]');
  await checkLayout(320, 640);
  await snap('pack-touch');
  await page.tap('[data-category="top"]');
  await wait('.barber-checkout button', 'Pagar · $275');
  await checkLayout(320, 640);
  await page.setViewportSize({ width: 960, height: 640 });
  await snap('complete');
  await checkout.tap();
  await wait('#cash', '125');
  const complete = await look();
  assert.deepEqual(complete.clothes, {
    ...paid.clothes,
    backpack: { style: 'urban', color: '#009c95' },
    shoes: { style: 'high', color: '#a93635' },
  });
  await snap('worn');
  await page.reload();
  await wait('#use', 'Loja de roupas');
  assert.deepEqual(await look(), complete);
  await key('f');
  await ready();
  for (const part of ['backpack', 'shoes']) {
    await page.tap('[data-category="' + part + '"]');
    await owned.selectOption({ index: 1 });
  }
  await wait('.barber-checkout button', 'Vestir · Grátis');
  await checkout.tap();
  assert.deepEqual(await look(), { ...complete, clothes: paid.clothes });
  // The other body gets its own rack. A dress hides everything below but leggings.
  await page.keyboard.press('Escape');
  await page.evaluate(() => Object.assign(game().p, { cash: 290, hair: { ...game().p.hair, me: 'f2000' } }));
  await page.setViewportSize({ width: 960, height: 640 });
  await page.selectOption('#lang-switcher', 'pt');
  await wait('#cash', '290');
  await key('f');
  await ready();
  assert.equal(await page.locator('[data-part="top"] [data-style="dress"]').count(), 1);
  assert.equal(await page.locator('[data-part="bottom"] [data-style="skirt"]').count(), 1);
  await page.click('[data-style="dress"]');
  await wait('.barber-line output', 'Só a legging aparece');
  await page.click('[data-style="legging"]');
  assert.equal(await page.locator('.barber-line output', { hasText: 'Só a legging' }).count(), 0);
  await wait('.barber-checkout button', 'Pagar · $290');
  for (const size of [[960, 640], [390, 780], [320, 640], [780, 380]]) await checkLayout(...size);
  await page.setViewportSize({ width: 960, height: 640 });
  await snap('feminino');
  await key('p');
  await wait('#cash', '0');
  const worn = (await look()).clothes;
  assert.deepEqual([worn.top.style, worn.bottom.style], ['dress', 'legging']);
  assert.deepEqual(errors, []);
  console.log('PASS map, walk-in, preview, cancel, prices, reload, EN/PT/JA, touch, custom colors and wardrobe');
} finally {
  await browser.close();
}
