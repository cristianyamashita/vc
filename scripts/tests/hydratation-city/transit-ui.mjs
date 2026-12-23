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
  await page.tap('#map');
  await page.getByRole('button', { name: 'Parada de ônibus' }).tap();
  await expect('#goal', 'Parada de ônibus');
  await page.keyboard.down('d');
  await expect('#use', 'Ônibus');
  await page.keyboard.up('d');
  await snap('approach');
  await key('f');
  await expect('#title', 'Linha 101');
  assert.equal(await page.locator('[data-bus-key]').count(), 2);
  await snap('menu');
  await key('1');
  await expect('#goal', 'Passageiro');
  await expect('#use', 'Pedir para parar');
  await snap('passenger');
  await key('c');
  await page.waitForFunction(() => window.game().cam.first);
  await snap('interior');
  await key('c');
  await key('f');
  await expect('#goal', 'Parada solicitada');
  await page.waitForSelector('#backpack:not([hidden])', { timeout: 70000 });
  await expect('#use', 'Ônibus');
  await page.tap('#use');
  await expect('#title', 'Linha 101');
  await key('2');
  await expect('#goal', 'Motorista de ônibus');
  await expect('#goal', 'Mira');
  await expect('#goal', 'Procurado');
  await expect('#speed', 'D1');
  await snap('driver');
  await key('c');
  await page.waitForFunction(() => window.game().cam.first);
  await snap('cockpit');
  await key('c');
  await key('2');
  await expect('#speed', 'D2');
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().p.v > 1);
  await page.keyboard.up('w');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { w, p } = window.game(),
      bus = w.cars.find((c) => c.driver === p.id);
    const { x, z, a } = p.job.goal;
    Object.assign(bus, pose(x, z, a));
  });
  await expect('#use', 'Atender parada');
  await key('f');
  await expect('#cash', '$ 200');
  await expect('#goal', 'Central');
  await snap('paid');
  await page.reload();
  await expect('#cash', '$ 200');
  await expect('#goal', 'Motorista de ônibus');
  await expect('#goal', 'Central');
  await key('f');
  await expect('#backpack', 'Mochila');
  await key('1');
  await expect('#backpack', 'Patins');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#theme-switcher');
  for (const [lang, label] of [
    ['en', 'Ride as a passenger'],
    ['ja', '乗客として乗る'],
    ['pt', 'Entrar como passageiro'],
  ]) {
    await page.selectOption('#lang-switcher', lang);
    await page.tap('#use');
    await expect('[data-bus-key="1"]', label);
    assert(await page.locator('#modal').evaluate((el) => el.scrollWidth <= el.clientWidth));
    await snap('bus-' + lang);
    await page.tap('#close');
  }
  await page.tap('#use');
  await page.tap('[data-bus-key="2"]');
  await expect('#goal', 'Motorista de ônibus');
  assert.deepEqual(errors, []);
  console.log(
    'PASS bus stop, F menu, passenger, both cameras, driver, payment, reload and touch with skates',
  );
} finally {
  await browser.close();
}
