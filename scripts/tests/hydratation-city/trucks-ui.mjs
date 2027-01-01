import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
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
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  // Change only the test profile's starting point between scenes.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const expect = (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  const key = (s) => page.keyboard.press(s);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  await key('m');
  await key('c');
  await expect('#choices', 'Caminhão-baú');
  await expect('#choices', 'Caminhão-plataforma');
  await snap('map');
  const carrier = page.locator('#choices .choice-list button').filter({ hasText: 'Caminhão-plataforma' });
  await key(await carrier.getAttribute('aria-keyshortcuts'));
  await expect('#goal', 'Caminhão-plataforma');
  const approach = (id) =>
    page.evaluate(async (id) => {
      const { w, p, cam } = window.game();
      const { pose } = await import('./core.js');
      const truck = w.cars.find((c) => c.id === id);
      Object.assign(p, pose(truck.x, truck.z + 2.5, truck.a));
      cam.yaw = 0;
    }, id);
  await approach('platform-car');
  await expect('#use', 'Roubar veículo');
  await key('f');
  await expect('#passenger', 'G · Subir na plataforma');
  await snap('before');
  await key('o');
  await expect('#action-options', 'Subir na plataforma');
  await key('g');
  await expect('#goal', 'Subindo');
  await page.waitForFunction(() => window.game().w.cars.find((c) => c.id === 'flatbed0').ramp?.elapsed >= 33);
  await snap('ramp');
  await expect('#passenger', 'G · Descer o carro');
  await snap('loaded');
  await key('o');
  await page.evaluate(() => (window.game().cam.yaw = 0.98));
  await snap('profile');
  await key('r');
  await key('c');
  await snap('cab');
  await key('c');
  await key('2');
  await expect('#speed', 'D2');
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().p.v > 3);
  assert(await page.locator('#passenger').isHidden());
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await expect('#passenger', 'Descer o carro');
  await page.keyboard.up('Space');
  await page.reload();
  await expect('#passenger', 'Descer o carro');
  await page.setViewportSize({ width: 390, height: 780 });
  await snap('mobile');
  await page.tap('#passenger');
  await expect('#goal', 'Descendo');
  await expect('#passenger', 'Subir na plataforma');
  assert.equal(
    await page.evaluate(() => window.game().w.cars.find((c) => c.driver === 'local').id),
    'platform-car',
  );
  await key('f');
  await expect('#backpack', 'Mochila');
  await page.setViewportSize({ width: 960, height: 640 });
  await approach('box0');
  await expect('#use', 'Roubar veículo');
  await key('f');
  await expect('#car-name', 'Caminhão-baú');
  await snap('box');
  await page.evaluate(() => (window.game().cam.yaw = -1.2));
  await snap('box-side');
  await page.evaluate(() => (window.game().cam.yaw = -2.6));
  await snap('box-front');
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().p.v > 1);
  await page.keyboard.up('w');
  assert.deepEqual(errors, []);
  console.log('PASS map, car loading, truck cabin, persistence, mobile unloading and box truck');
} finally {
  await browser.close();
}
