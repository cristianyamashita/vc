import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const errors = [];
// The buildings with the most floors, with a middle number and with the fewest.
const visitAll = (width, height, touch) => async () => {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam,act});' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)');
  for (const [floors, lang] of [[41, 'pt'], [12, 'en'], [4, 'ja']]) {
    await page.selectOption('#lang-switcher', lang);
    const levels = await page.evaluate(async (floors) => {
      const { addresses, liftPose } = await import('./addresses.js');
      const a = addresses.filter((o) => o.levels >= 3).sort((a, b) => Math.abs(a.levels - floors) - Math.abs(b.levels - floors))[0];
      Object.assign(game().p, liftPose(a, 0), { v: 0 });
      return a.levels;
    }, floors);
    // The panel opens by itself, or with the use button.
    const panel = page.locator('#modal[open] .lift-panel');
    await panel.waitFor({ timeout: 6000 }).catch(async () => {
      if (touch) await page.locator('#use').tap();
      else await page.keyboard.press('f');
      await panel.waitFor({ timeout: 6000 });
    });
    assert.equal(await panel.locator('button').count(), levels, 'one button for each floor');
    const cut = await page.evaluate(() => {
      const m = document.querySelector('#modal'), b = m.getBoundingClientRect();
      return [m.scrollWidth - m.clientWidth, b.right <= innerWidth && b.bottom <= innerHeight,
        [...m.querySelectorAll('.lift-panel :is(button, small)')].filter((o) => o.scrollWidth > o.clientWidth + 1).map((o) => o.innerText)];
    });
    assert.deepEqual(cut, [0, true, []], `${levels} floors at ${width}`);
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/lift-${width}-${levels}.png` });
    const last = panel.locator(`[data-floor="${levels - 1}"]`);
    if (touch) await last.tap();
    else {
      for (const digit of String(levels)) await page.keyboard.press(digit);
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(async (level) => {
      const { visit } = await import('./addresses.js');
      return visit(game().p.floor)?.level === level;
    }, levels - 1, { timeout: 25000 });
    await page.evaluate(() => document.querySelector('#modal').open && document.querySelector('#modal').close());
    await page.waitForTimeout(300);
  }
  await context.close();
  console.log('PASS', width, 'x', height);
};
try {
  await Promise.all([visitAll(960, 640, false)(), visitAll(390, 780, true)(), visitAll(844, 390, true)()]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
