import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = process.env.HC_SERVER || 'http://127.0.0.1:8787';
const errors = [];
async function open(name, touch) {
  let page = await browser.newPage({
    viewport: touch ? { width: 780, height: 380 } : { width: 960, height: 640 },
    hasTouch: touch,
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  if (touch) {
    await page.tap('#view');
    await page.tap('#view');
    assert.equal(await page.locator('#stick').isVisible(), true);
  }
  assert(await page.locator('#latency').isHidden());
  await page.click('#lan');
  await page.fill('input[placeholder="Nickname"]', name);
  await page.locator('#content button').first().click();
  await page.waitForSelector('#chat:visible');
  // Noa is company for whoever plays alone.
  await page.waitForSelector('#noa', { state: 'hidden' });
  await page
    .locator('#latency')
    .filter({ hasText: /^\d+ ms$/ })
    .waitFor();
  const fps = await page.locator('#fps').boundingBox();
  const latency = await page.locator('#latency').boundingBox();
  assert(latency.x >= fps.x + fps.width && latency.y === fps.y);
  return page;
}
try {
  const a = await open('Ana', false),
    b = await open('Ren', true);
  await a.click('#config');
  await a.uncheck('#hc-fps');
  await a.waitForSelector('#latency', { state: 'hidden' });
  await a.check('#hc-fps');
  await a.keyboard.press('Escape');
  await a
    .locator('#latency')
    .filter({ hasText: /^\d+ ms$/ })
    .waitFor();
  await a.click('#chat');
  await a.locator('#content input').fill('Olá <i>praia</i>');
  await a.keyboard.press('Enter');
  await b.locator('#feed').filter({ hasText: 'Olá <i>praia</i>' }).waitFor({ timeout: 5000 });
  assert.equal(await b.locator('#feed i').count(), 0);
  await a.click('#fly');
  await a.locator('#use').filter({ hasText: 'Recall' }).waitFor({ timeout: 3000 });
  // Keep the same live session, even if a second reload needs the rotated token.
  const count = async () => (await (await fetch(base + '/api/rooms')).json())[0].count;
  const before = await count();
  for (let i = 0; i < 2; i++) {
    await a.reload();
    await a.waitForSelector('#chat:visible');
    await a
      .locator('#latency')
      .filter({ hasText: /^\d+ ms$/ })
      .waitFor();
    await a.locator('#use').filter({ hasText: 'Recall' }).waitFor();
    assert.equal(await count(), before);
  }
  await a.click('#use');
  await a.waitForSelector('#use:empty', { state: 'attached', timeout: 5000 });
  for (let page of [a, b]) {
    await page.click('#lan');
    await page.locator('#content button').first().click();
    await page.waitForSelector('#chat', { state: 'hidden' });
    assert(await page.locator('#latency').isHidden());
  }
  await a.reload();
  await a.waitForSelector('#time:not(:empty)');
  assert(await a.locator('#chat').isHidden());
  assert.equal(await count(), before - 2);
  const data = await a.evaluate(async () => {
    let keys = await import('./identity.js');
    let copy = await keys.exportKey('test-passphrase');
    try {
      await keys.importKey(copy, 'bad');
      throw Error('bad password accepted');
    } catch (e) {
      if (e.message === 'bad password accepted') throw e;
    }
    return copy;
  });
  assert.equal(
    await b.evaluate(async (str) => {
      let keys = await import('./identity.js');
      await keys.importKey(str, 'test-passphrase');
      return JSON.parse(await keys.exportKey('another')).pub;
    }, data),
    JSON.parse(data).pub,
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS browser pair, server latency, FPS toggle, touch viewport, text chat, drone, repeated reload, post-reload actions, explicit solo return, key transfer and wrong passphrase',
  );
} finally {
  await browser.close();
}
