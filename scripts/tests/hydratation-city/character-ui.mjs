import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 }, serviceWorkers: 'block', hasTouch: true,
  });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam});' });
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/character-' + name + '.png' });
  };
  const key = (k) => page.keyboard.press(k);
  const wait = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor();
  const look = () => page.evaluate(() => ({ ...game().p.hair, cash: game().p.cash }));
  const ready = () => page.waitForFunction(() => {
    const portrait = document.querySelector('#modal[open] .barber-portrait canvas');
    return portrait?.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0;
  });
  const checkout = page.locator('.barber-checkout button');
  const checkLayout = async (width, height) => {
    await page.setViewportSize({ width, height });
    const [x, y, cut] = await page.locator('#modal').evaluate((el) => [
      el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight,
      [...el.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent),
    ]);
    assert.deepEqual([x, y, cut], [0, 0, []], width + 'px');
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.selectOption('#lang-switcher', 'pt');
  await wait('#create', 'Criar personagem');
  const initial = await look();
  await key('y');
  await ready();
  await wait('#title', 'Seu personagem');
  assert(await page.locator('.clothing-tabs button').first().getAttribute('aria-pressed') === 'true');
  const preview = () => page.locator('.barber-portrait canvas').evaluate((c) => c.toDataURL());
  const before = await preview();
  await key('2');
  await page.waitForFunction((old) => document.querySelector('.barber-portrait canvas').toDataURL() !== old, before);
  assert(await page.locator('[data-value="beard"]').isHidden());
  await page.click('[data-part="tone"] [data-value="5"]');
  await page.click('[data-part="eyes"] [data-value="green"]');
  await key('6');
  for (const tab of ['g', 'b', 'h']) {
    await key(tab);
    for (const size of [[960, 640], [390, 780], [320, 640], [780, 380]]) await checkLayout(...size);
  }
  await page.setViewportSize({ width: 960, height: 640 });
  // Each body is offered its own cuts. Going back and forth keeps the choice.
  const cuts = () => page.locator('.barber-styles[data-part="hair"] button').evaluateAll((all) => all.map((b) => b.dataset.style));
  const womens = await cuts();
  assert(womens.length === 12 && womens.includes('pony') && !womens.includes('crop'), womens.join());
  await page.click('[data-style="braids"]');
  await key('g');
  await key('1');
  await key('h');
  const mens = await cuts();
  assert(mens.length === 12 && mens.includes('crop') && !mens.includes('pony'), mens.join());
  assert.equal(await page.locator('[data-style="crop"]').getAttribute('aria-pressed'), 'true');
  await key('g');
  await key('2');
  await key('h');
  assert.equal(await page.locator('[data-style="braids"]').getAttribute('aria-pressed'), 'true');
  await page.click('[data-style="long"]');
  await snap('pt');
  // Closing changes nothing. The offer moves to the actions panel.
  await key('Escape');
  assert.deepEqual(await look(), initial);
  await page.waitForSelector('#create', { state: 'hidden' });
  await page.reload();
  await page.waitForSelector('#time:not(:empty)');
  await page.waitForTimeout(500);
  assert(await page.locator('#create').isHidden());
  await key('o');
  await wait('.action-row, #actions, button', 'Seu personagem');
  await key('y');
  await ready();
  await key('2');
  await page.click('[data-part="tone"] [data-value="5"]');
  await key('b');
  await page.locator('input[data-part="arms"]').press('End');
  await page.locator('input[data-part="legs"]').press('End');
  await page.locator('input[data-part="glutes"]').press('End');
  await page.waitForFunction(() => game().cam.appearancePreview.draft.me === 'f5000b7f');
  await snap('build');
  await key('h');
  await page.click('[data-style="long"]');
  await key('p');
  await wait('#notice', 'Personagem salvo');
  const chosen = { style: 'long', color: '#251c1a', me: 'f5000b7f', cash: 0 };
  assert.deepEqual(await look(), chosen);
  await snap('chosen');
  await page.reload();
  await page.waitForSelector('#time:not(:empty)');
  assert.deepEqual(await look(), chosen);
  // Later, the hair is left to the barber and the body stays free.
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#theme-switcher');
  if (!await page.locator('button', { hasText: 'キャラクター' }).first().isVisible()) await key('o');
  await key('y');
  await ready();
  await wait('#title', 'キャラクター');
  assert.equal(await page.locator('.clothing-tabs button').count(), 2);
  await page.tap('[data-category="body"]');
  assert.equal(await page.locator('input[data-part="legs"]').inputValue(), '3');
  await page.tap('[data-category="character"]');
  assert(await checkout.isDisabled());
  await checkLayout(390, 780);
  await page.tap('[data-part="face"] [data-value="round"]');
  await snap('ja');
  await checkout.tap();
  assert.deepEqual(await look(), { ...chosen, me: 'f5200b7f' });
  await page.selectOption('#lang-switcher', 'en');
  await page.setViewportSize({ width: 960, height: 640 });
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { barber } = await import('./world.js');
    Object.assign(game().p, pose(barber.x, barber.z), { cash: 60 });
  });
  await wait('#use', 'Barbershop');
  await key('f');
  await ready();
  await key('g');
  await key('1');
  await wait('.barber-checkout button', 'Free');
  await page.click('[data-value="beard"]');
  await key('h');
  await key('2');
  await wait('.barber-checkout button', 'Pay · $50');
  await snap('barber');
  await key('p');
  await wait('#notice', 'Character saved');
  assert.deepEqual(await look(), { style: 'buzz', color: '#251c1a', me: 'm5201b7f', cash: 10 });
  assert.deepEqual(errors, []);
  console.log('PASS first look, cancel, actions entry, preview, reload, free body, paid hair, EN/PT/JA and touch layouts');
} finally {
  await browser.close();
}
