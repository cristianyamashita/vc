import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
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
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  const key = (k) => page.keyboard.press(k);
  const wait = async (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  await page.selectOption('#lang-switcher', 'pt');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { armory } = await import('./world.js');
    Object.assign(game().p, pose(armory.x, armory.z, Math.PI / 2), { cash: 15000 });
  });
  await wait('#use', 'Loja de armas');
  await key('f');
  await wait('.weapon-option', 'Revólver');
  assert.equal(await page.locator('.weapon-option').count(), 2);
  await snap('light-arms');
  await key('1');
  await page.waitForSelector('#combat:visible');
  await page.reload();
  await wait('#backpack', 'Pistola');
  await key('h');
  await page.waitForSelector('#combat[hidden]', { state: 'attached' });
  await key('m');
  await page.getByRole('button', { name: /Loja clandestina/ }).click();
  await wait('#goal', 'Delta');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { blackMarket } = await import('./world.js');
    Object.assign(game().p, pose(blackMarket.x, blackMarket.z - 4, Math.PI / 2));
  });
  await page.waitForTimeout(500);
  await snap('delta-entrance');
  await page.keyboard.down('w');
  await wait('#use', 'Loja clandestina');
  await page.keyboard.up('w');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#use');
  await wait('.weapon-option', 'Lança-foguetes');
  assert.equal(await page.locator('.weapon-option').count(), 3);
  await snap('delta-stock');
  await page.locator('.weapon-option').first().tap();
  await wait('#backpack', 'Metralhadora');
  await page.tap('#use');
  await page.locator('.weapon-option').nth(2).tap();
  await wait('#backpack', 'Lança-foguetes');
  await snap('launcher-mobile');
  await page.tap('#use');
  await page.locator('.weapon-option').nth(1).tap();
  await wait('#backpack', 'Rifle de precisão');
  await page.tap('#view');
  await page.waitForSelector('#reticle.scope');
  await snap('scope');
  await page.tap('#holster');
  await page.tap('#backpack');
  await page.locator('#bag-options button').filter({ hasText: 'Pistola' }).tap();
  await wait('#backpack', 'Pistola');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { w, p } = game();
    Object.assign(p, pose(-250, 14, 0));
    w.people = [{ ...pose(-247, 14, Math.PI), id: 101, route: 'bar' }];
  });
  await wait('#use', 'Assaltar');
  await page.tap('#use');
  await wait('#notice', 'Assalto');
  await page.waitForFunction(() => !document.querySelector('#use').textContent.includes('Assaltar'));
  await snap('aim-touch');
  await page.tap('#fire');
  await page.waitForFunction(() => game().w.people[0].damage > 0);
  await page.setViewportSize({ width: 960, height: 640 });
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#theme-switcher');
  await key('i');
  await wait('#bag-options', '機関銃');
  await page.locator('#bag-options button').filter({ hasText: '機関銃' }).click();
  await page.selectOption('#lang-switcher', 'en');
  await wait('#backpack', 'Machine gun');
  await snap('aim-desktop');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => game().w.people[0].fall?.fatal);
  await page.keyboard.up('Space');
  await snap('fire');
  assert.deepEqual(errors, []);
  console.log('PASS shops, map, purchase, reload, backpack, robbery, touch and automatic fire');
} finally {
  await browser.close();
}
