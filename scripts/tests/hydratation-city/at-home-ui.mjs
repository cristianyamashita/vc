// At home in the browser: a weapon without the backpack, shooting from the
// balcony, the jump over the rail and the menu of the fridge.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: true }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.locator('#backpack').filter({ hasText: 'Mochila' }).waitFor();
  const put = (floor, x, z, a, view = {}) =>
    page.evaluate(async ([floor, x, z, a, view]) => {
      const { w, p, cam } = window.game(), { home, houseAt } = await import('./world.js');
      const { upperLevel } = await import('./house-plan.js'), { weapons } = await import('./weapons.js');
      const h = home(p.lot), b = houseAt(h.x, h.z);
      Object.assign(w, { hour: 11, people: [], cars: [], jumps: {}, weather: 'clear', rain: false });
      w.houseDoors[p.lot] = 7;
      for (const gun of Object.keys(weapons)) if (!p.owned.includes(gun)) p.owned.push(gun);
      Object.assign(p, { floor, x: b.x + x, z: b.z + z, y: b.y + (floor === 'H1' ? upperLevel : 0.16), a, v: 0, packOff: true });
      Object.assign(cam, { yaw: 0, pitch: 0, first: false, ...view });
      window.house = b;
    }, [floor, x, z, a, view]);
  const state = () =>
    page.evaluate(() => {
      const { w, p } = window.game();
      return {
        floor: p.floor, weapon: p.weapon, item: p.barItem, left: (p.toastUntil || 0) - w.tick, shots: w.shots?.at(-1)?.at ?? w.shots?.length ?? 0, pack: !!p.packOff,
        x: p.x - window.house.x, y: p.y - window.house.y, z: p.z - window.house.z,
      };
    });
  const settle = (ms = 900) => page.waitForTimeout(ms);
  const out = Math.PI / 2;

  // Indoors, from the menu of the backpack that was left by the door.
  await put('H0', 4.6, 3.4, Math.PI);
  await page.keyboard.press('i');
  await page.locator('#bag-options button', { hasText: 'Pistola' }).first().click();
  await page.waitForFunction(() => window.game().p.weapon === 'pistol');
  await settle();
  assert((await state()).pack);
  await snap('home-gun');
  await put('H1', 0, 7.9, out);
  await settle();
  await snap('balcony-gun');
  const before = (await state()).shots;
  await page.keyboard.press('z');
  await page.keyboard.press('Space');
  await page.waitForFunction((n) => window.game().w.shots?.length && (window.game().w.shots.at(-1).at ?? 1) > n, before);
  await page.keyboard.press('z');
  await snap('balcony-shot');
  assert.match(await page.locator('#use').textContent(), /F · Pular da varanda/);

  // Down with F, also with the pistol in hand.
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.game().p.floor === 'G');
  await snap('balcony-jump');
  await page.waitForFunction(() => !window.game().w.jumps[window.game().p.lot]);
  let s = await state();
  assert(s.z > 9 && s.y < 0.7 && s.weapon === 'pistol', JSON.stringify(s));
  await settle();
  assert(!(await state()).pack);
  await snap('balcony-landed');
  await page.keyboard.press('h');
  await page.waitForFunction(() => !window.game().p.weapon);

  // And with Space.
  await put('H1', 0.5, 8, out);
  await page.keyboard.down('w');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.game().p.floor === 'G');
  await snap('balcony-leap');
  await page.waitForFunction(() => window.game().p.y - window.house.y < 0.7);
  await page.keyboard.up('w');

  // The fridge.
  await put('H0', -6.4, -4.9, -out);
  await page.locator('#use', { hasText: 'F · Abrir a geladeira' }).waitFor();
  await settle();
  await page.keyboard.press('f');
  const menu = page.locator('#modal[open]');
  await menu.waitFor();
  assert.equal(await menu.locator('#title').textContent(), 'Geladeira');
  const names = (await menu.locator('#content button').allTextContents()).join('|');
  for (const name of ['Comer um sanduíche', 'Beber uma cerveja', 'Levar uma cerveja na mão']) assert(names.includes(name), names);
  await snap('fridge-menu');
  await menu.locator('button', { hasText: 'sanduíche' }).click();
  await put('H0', -5.2, -3.4, 0, { yaw: 2.5 });
  await settle(700);
  assert.equal((await state()).item, 'sandwich');
  await snap('fridge-sandwich');
  await put('H0', -6.4, -4.9, -out);
  await settle(300);
  await page.keyboard.press('f');
  await menu.locator('button', { hasText: 'Beber' }).click();
  await put('H0', -5.2, -3.4, 0, { yaw: 2.5 });
  await settle(700);
  assert.equal((await state()).item, 'bottle');
  await snap('fridge-beer');
  await put('H0', -6.4, -4.9, -out);
  await settle(300);
  await page.keyboard.press('f');
  await menu.locator('button', { hasText: 'Levar' }).click();
  await put('H0', 0, 3.6, 0);
  await page.evaluate(() => (window.game().cam.yaw = 2.4));
  await page.keyboard.down('w');
  await settle(1100);
  await snap('walk-beer');
  await page.keyboard.up('w');
  s = await state();
  assert(s.item === 'carriedBeer' && s.left > 6000 && s.x > 0.8, JSON.stringify(s));
  // Away from everything else, F finishes it. The menu can put it down.
  await put('H0', 5.2, 3, 0);
  await page.locator('#use', { hasText: 'F · Beber a cerveja' }).waitFor();
  await page.locator('#menu').click();
  await page.locator('#action-options button', { hasText: 'Largar a cerveja' }).click();
  await page.waitForFunction(() => !(window.game().p.toastUntil > window.game().w.tick));
  assert.deepEqual(errors, []);
  console.log('PASS weapons, balcony and fridge at home in the browser');
} finally {
  await browser.close();
}
