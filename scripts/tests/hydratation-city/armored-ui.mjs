// The robbery of an armoured truck on the page: map, mission menu, shots, money and notice.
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
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
  });
  const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  const expect = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 15000 });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  await page.evaluate(() => {
    const { w, p } = window.game();
    Object.assign(w, { hour: 11, hourPaused: true });
    p.owned.push('pistol');
  });
  await page.waitForFunction(() => window.game().w.cars.filter((c) => c.armored).length === 4, null, { timeout: 60000 });
  // One waits at the kerb next to the player.
  const look = (back, side, turn) => page.evaluate(async ([back, side, turn]) => {
    const { w, p, cam } = window.game(), c = w.cars.find((o) => o.id === window.truck) ?? w.cars.find((o) => o.armored && !o.north && !o.arc && Math.abs(o.z) < 9) ?? w.cars.find((o) => o.armored);
    window.truck = c.id;
    const x = c.x + Math.cos(c.a) * back - Math.sin(c.a) * side, z = c.z + Math.sin(c.a) * back + Math.cos(c.a) * side;
    const { height } = await import('./world.js');
    Object.assign(p, { x, z, y: height(x, z), floor: 'G', a: Math.atan2(c.z - z, c.x - x) + turn });
    cam.yaw = cam.pitch = 0;
  }, [back, side, turn]);
  await look(9, -6.5, 0);
  await page.waitForTimeout(600);
  await snap('armored-front');
  await look(-9, -6.5, 0);
  await page.waitForTimeout(600);
  await snap('armored-side');
  await page.keyboard.press('.');
  await expect('[data-mission="armored"]', 'Assalto ao carro-forte');
  await expect('[data-mission="armored"]', '$550.000 – $2.200.000');
  await snap('armored-missions');
  await page.keyboard.press('6');
  await expect('#mission-board', 'esconderijo');
  await snap('armored-mission');
  await page.keyboard.press('Escape');
  await page.keyboard.press('m');
  await page.waitForTimeout(800);
  await snap('armored-map');
  await page.keyboard.press('Escape');
  // Shot until it stops. The police are kept away for the rest.
  await page.evaluate(() => {
    const { w, p } = window.game(), c = w.cars.find((o) => o.id === window.truck);
    c.damage = 0.6;
    Object.assign(c.armored, { by: p.id, hitAt: w.tick + 1 });
  });
  await page.waitForFunction(() => window.game().w.cars.find((c) => c.id === window.truck).armored.broken !== undefined, null, { timeout: 30000 });
  assert(await page.evaluate(() => !!window.game().p.pursuit), 'the police know');
  await look(-2, -13, 0);
  await page.waitForFunction(() => window.game().w.people.filter((n) => n.guard && n.weapon).length === 2, null, { timeout: 8000 });
  await page.waitForTimeout(300);
  await snap('armored-guards');
  await page.evaluate(() => {
    const { w, p } = window.game();
    w.people = w.people.filter((n) => !n.guard);
    for (const key of ['fall', 'damage', 'rescue']) delete p[key];
  });
  await look(-5.3, 0, 0);
  await expect('#use', 'Pegar o dinheiro');
  await snap('armored-open');
  await page.keyboard.press('f');
  await expect('#notice', 'Despiste a polícia');
  await snap('armored-taken');
  const due = await page.evaluate(() => {
    const { p } = window.game(), { value } = p.haul;
    delete p.pursuit;
    return p.cash + value;
  });
  await expect('#notice', 'O dinheiro é seu');
  assert.equal(await page.evaluate(() => window.game().p.cash), due);
  await snap('armored-paid');
  assert.deepEqual(errors, []);
  console.log('armored-ui ok');
} finally {
  await browser.close();
}
