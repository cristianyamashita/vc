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
  const arrive = () =>
    page.evaluate(async () => {
      const { w, p, cam } = window.game();
      const { pose, driver } = await import('./core.js');
      const { truckCompany } = await import('./world.js');
      const point = p.job?.goal ?? truckCompany;
      const location = pose(point.x, point.z, p.job ? Math.PI : Math.PI / 2);
      Object.assign(p, location);
      if (p.job) Object.assign(driver(w, p), location);
      cam.yaw = 0;
    });
  await key('m');
  await expect('.map-places', 'Transportadora');
  await expect('.map-places', 'Oficina');
  await snap('company-map');
  await key('e');
  await expect('#goal', 'Transportadora');
  await arrive();
  await expect('#use', 'Transportadora');
  await snap('depot');
  await key('f');
  await expect('#content', '$1200');
  await snap('offer');
  await key('1');
  await expect('#goal', 'Entregar carga');
  await expect('#goal', 'Laguna');
  await snap('freight');
  await arrive();
  await expect('#use', 'Entregar carga');
  await key('f');
  await expect('#goal', 'Central');
  assert.equal(await page.evaluate(() => window.game().p.cash), 800);
  await key('o');
  await expect('#action-options', 'Cancelar trabalho');
  await key('8');
  await page.waitForFunction(() => !window.game().p.job);
  await key('o');
  await arrive();
  await expect('#use', 'Transportadora');
  await key('f');
  await expect('#content', '$1200');
  await key('2');
  await expect('#goal', 'Carro quebrado');
  await arrive();
  await expect('#use', 'Guinchar');
  await key('f');
  await expect('#goal', 'Subindo');
  await snap('winch');
  await expect('#goal', 'Oficina');
  await page.reload();
  await expect('#goal', 'Oficina');
  await arrive();
  await expect('#use', 'Entregar carro');
  await page.evaluate(() => (window.game().cam.yaw = -1.55));
  await snap('workshop');
  await page.tap('#use');
  await expect('#goal', 'Carro quebrado');
  assert.equal(await page.evaluate(() => window.game().p.cash), 2000);
  assert.deepEqual(errors, []);
  console.log('Trucking company, two contracts, payouts, cancel and reload OK');
} finally {
  await browser.close();
}
