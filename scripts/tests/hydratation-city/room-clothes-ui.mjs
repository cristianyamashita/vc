// Clothes, backpack and skateboard of two players in a private room. Needs a room
// server of its own: HC_SERVER=http://127.0.0.1:18787. HC_SHOTS=<dir> keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.HC_SERVER;
assert(base, 'HC_SERVER is missing');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const errors = [];
async function open(name) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.click('#lan');
  await page.fill('input[placeholder="Nickname"]', name);
  await page.locator('#content button').first().click();
  await page.waitForSelector('#chat:visible');
  return page;
}
try {
  const [a, b] = await Promise.all([open('Ana'), open('Ren')]);
  const id = await a.evaluate(() => game().p.id);
  const seen = (page, test) => page.waitForFunction(([id, test]) => {
    const clothes = game().w.players[id]?.clothes;
    return clothes && new Function('c', 'return ' + test)(clothes);
  }, [id, test], { timeout: 8000 });
  const wardrobe = async (tab) => {
    if (!await a.locator('#outfits').isVisible()) await a.keyboard.press('i');
    await a.click('#outfits');
    await a.waitForSelector('#modal[open] .barber-portrait');
    await a.keyboard.press(tab);
  };
  const wear = async () => {
    await a.keyboard.press('p');
    await a.waitForSelector('#modal[open]', { state: 'detached' });
  };
  // A whole outfit, with swimwear in the order.
  await wardrobe('s');
  await a.click('.closet-pieces [data-style="bare"]');
  await wear();
  for (const page of [a, b]) await seen(page, "c.shoes.style === 'bare'");
  // Out of sight on both screens, and back again.
  for (const [hidden, state] of [[['pack', 'board'], 'false'], [[], 'true']]) {
    await wardrobe('m');
    for (const item of ['pack', 'board']) {
      await a.click(`[data-back="${item}"]`);
      assert.equal(await a.locator(`[data-back="${item}"]`).getAttribute('aria-checked'), state);
    }
    await wear();
    for (const page of [a, b]) await seen(page, `JSON.stringify(c.hidden) === '${JSON.stringify(hidden)}'`);
    if (process.env.HC_SHOTS) {
      await a.waitForTimeout(600);
      await a.screenshot({ path: `${process.env.HC_SHOTS}/room-${hidden.length ? 'hidden' : 'shown'}.png` });
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS clothes, backpack and skateboard of a player in a room, on both screens');
} finally {
  await browser.close();
}
