import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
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
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/ski-' + name + '.png' });
  };
  const expect = (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 15000 });
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  await page.tap('#map');
  await page.getByRole('button', { name: /Estação de esqui YUKI/ }).tap();
  await expect('#goal', 'YUKI');
  await page.tap('#map');
  await page.tap('#map-teleport');
  await expect('#use', 'YUKI');
  await page.tap('#use');
  await expect('#content', 'Esquis');
  await page.keyboard.press('1');
  await expect('#goal', 'Teleférico');
  await page.waitForTimeout(2300);
  await page.reload();
  await expect('#goal', 'Teleférico');
  await snap('ascent');
  await page.locator('#use').filter({ hasText: 'YUKI' }).waitFor({ timeout: 52000 });
  await snap('summit');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#theme-switcher');
  for (const [lang, item, returnLabel] of [
    ['en', 'Skis', 'Back to'],
    ['ja', 'スキー', '飛行場'],
    ['pt', 'Esquis', 'Volta ao'],
  ]) {
    await page.selectOption('#lang-switcher', lang);
    await page.tap('#use');
    await expect('#content button', item);
    await page.locator('#content button').first().tap();
    await expect('#content', returnLabel);
    await snap(lang);
    assert(await page.locator('#content').evaluate((e) => e.scrollWidth <= e.clientWidth));
    await page.locator('#content button').last().tap();
    await expect('#backpack', item);
    assert(await page.locator('#skate-modes').isHidden());
    await page.keyboard.press('0');
    await page.locator('main.skating').waitFor({ state: 'detached' });
  }
  await page.tap('#use');
  await page.locator('#content button').filter({ hasText: 'Snowboard' }).tap();
  await page.locator('#content button').filter({ hasText: 'Vale' }).tap();
  await expect('#backpack', 'Snowboard');
  await page.keyboard.down('w');
  await expect('#speed', /[1-9]\d[, ]/);
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await expect('#speed', /^0 km/);
  await page.keyboard.up('Space');
  assert.deepEqual(errors, []);
  console.log('PASS YUKI map, lift reload and arrival, touch, both sports, braking and EN/PT/JA');
} finally {
  await browser.close();
}
