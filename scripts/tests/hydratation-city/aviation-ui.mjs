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
  await page.click('#map-addresses');
  await page.fill('#choices input', 'aerodromo mira');
  await snap('air-map');
  await page.locator('.address-list button').filter({ hasText: /^Aeródromo MIRA/ }).click();
  await expect('#goal', 'Aeródromo');
  await page.evaluate(async () => {
    const { p } = window.game();
    const { pose } = await import('./core.js');
    Object.assign(p, pose(1666, 97, -Math.PI / 2), { cash: 1800 });
  });
  await expect('#use', 'Aeródromo');
  await snap('air-office');
  await key('f');
  await expect('#content', '$1000');
  await expect('#content', '$800');
  await snap('air-rates');
  await key('1');
  await expect('#goal', 'Avião');

  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await expect('#use', 'Embarcar');
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await snap('air-walk');
  await key('f');
  await expect('#use', 'Devolver');
  await snap('air-plane');
  assert.equal(await page.evaluate(() => window.game().p.cash), 800);
  await key('c');
  await page.waitForTimeout(300);
  await snap('air-cockpit');
  await key('c');
  await key('p');
  const ap = page.locator('#air-pilot');
  const home = ap.getByRole('button', { name: /Retornar para casa · MIRA/ });
  assert.equal(await home.count(), 0);
  const alt = ap.locator('[name=altitude]'),
    speed = ap.locator('[name=airspeed]');
  await alt.fill('100');
  await speed.fill('130');
  await snap('air-ap-settings');
  await speed.press('Enter');
  await expect('#goal', 'AP pronto');
  await page.keyboard.down('w');
  await page.keyboard.down('e');
  await page.waitForFunction(() => window.game().p.y > 32);
  await page.keyboard.up('e');
  await page.keyboard.up('w');
  await page.keyboard.down('d');
  await page.waitForFunction(() => window.game().w.aircraft[0].lean > 0.52);
  await snap('air-flight');
  await page.keyboard.up('d');
  await page.reload();
  await expect('#goal', 'Vel. de pouso');
  await expect('#goal', 'AP · 100 m · 130 km/h');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.tap('#pilot');
  await ap.locator('[type=range]').first().fill('55');
  assert.equal(await alt.inputValue(), '55');
  await speed.fill('20');
  await ap.locator('[type=submit]').tap();
  assert(await ap.isVisible());
  await speed.fill('125');
  await snap('air-ap-mobile');
  await ap.locator('[type=submit]').tap();
  await expect('#goal', 'AP · 55 m · 125 km/h');
  await page.tap('#pilot');
  await home.tap();
  await expect('#goal', 'Voltando para casa · MIRA');
  await page.tap('#pilot');
  assert(await home.isDisabled());
  await page.tap('#close');
  await page.keyboard.press('Space');
  await page.waitForSelector('#pilot[aria-pressed=false]');
  await page.tap('#pilot');
  await home.tap();
  await expect('#goal', 'Voltando para casa · MIRA');
  const joystick = await page.locator('#stick').boundingBox(),
    flight = await page.locator('#flight').boundingBox();
  assert(joystick.x + joystick.width <= flight.x);
  await page.tap('#airBrake');
  await page.waitForSelector('#pilot[aria-pressed=false]');
  await page.setViewportSize({ width: 960, height: 640 });
  assert(await page.evaluate(() => window.game().p.y > 32));
  await page.evaluate(async () => {
    const { p, w } = window.game();
    const { standOf } = await import('./airfields.js');
    const c = w.aircraft[0];
    Object.assign(c, standOf(c), { v: 0, vy: 0, pitch: 0, lean: 0, airborne: false });
  });
  await expect('#use', 'Devolver');
  await page.tap('#use');
  await expect('#notice', 'devolvida');
  await page.evaluate(async () => {
    const { p } = window.game();
    const { pose } = await import('./core.js');
    Object.assign(p, pose(1666, 97, -Math.PI / 2));
  });
  await expect('#use', 'Aeródromo');
  await key('f');
  await key('2');
  await expect('#goal', 'Trike');
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await expect('#use', 'Embarcar');
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await page.tap('#use');
  await expect('#use', 'Devolver');
  await snap('air-trike');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.tap('#theme-switcher');
  await snap('air-mobile');
  const stick = await page.locator('#stick').boundingBox();
  const panel = await page.locator('#flight').boundingBox();
  assert(stick.x + stick.width <= panel.x);
  for (const [lang, label] of [
    ['ja', '返却'],
    ['en', 'Return aircraft'],
  ]) {
    await page.selectOption('#lang-switcher', lang);
    await expect('#use', label);
    await expect('#pilot', lang === 'ja' ? '自動操縦' : 'Autopilot');
  }
  await page.evaluate(async () => {
    const { w } = window.game();
    const { vehicle } = await import('./core.js');
    const c = w.aircraft[1];
    w.cars.push(vehicle('traffic', 'boxTruck', c.x, c.z + 9));
  });
  await page.keyboard.down('w');
  await expect('#goal', 'Ambulance en route');
  await page.keyboard.up('w');
  await page.click('#explore');
  await page.getByText('Speed up transfer').click();
  await snap('air-hospital');
  await page.waitForFunction(() => !window.game().p.rescue, undefined, { timeout: 65000 });
  // The hospital and the wrecked plane.
  await page.locator('#bill .cars').waitFor();
  const total = await page.evaluate(() => window.game().p.bill.total);
  assert(total >= 5000);
  await page.click('#bill-ok');
  assert.equal(await page.evaluate(() => window.game().p.cash), -total);
  assert.deepEqual(errors, []);
  console.log('PASS rental, walking to aircraft, flight, reload, return, touch, translations');
} finally {
  await browser.close();
}
