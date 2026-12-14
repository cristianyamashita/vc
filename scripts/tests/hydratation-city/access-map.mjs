import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { accesses } from '../../../page/game/hydratation-city/world.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const snap = async (name) => {
  if (process.env.HC_SHOTS)
    await page.screenshot({ path: process.env.HC_SHOTS + '/access/' + name + '.png' });
};
const until = (sel, text) => page.locator(sel).filter({ hasText: text }).first().waitFor({ timeout: 15000 });
try {
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await until('#fps', 'FPS');
  await page.keyboard.press('m');
  const btns = page.locator('[data-access]');
  await btns.first().waitFor();
  assert.equal(await btns.count(), 4);
  assert.equal(await btns.first().getAttribute('data-access'), 'I-west');
  await snap('map');
  await btns.first().click();
  await until('#goal', 'Via Expressa I · Oeste');
  await snap('guidance');
  await page.click('#radar');
  await page.click('[data-span="10000"]');
  await snap('full');
  const canvas = page.locator('.map-layout canvas');
  const rect = await canvas.boundingBox();
  const east = accesses.find((a) => a.ring === 'II' && a.side === 'east');
  await canvas.click({ position: { x: rect.width * (0.5 + east.x / 10000), y: rect.height * 0.436 } });
  await until('#goal', 'Via Expressa II · Leste');
  await page.click('#map');
  await page.click('[data-span="600"]');
  await snap('local');
  await canvas.click({ position: { x: 55, y: 75 } });
  await until('#goal', 'Mapa');
  for (const [lang, width, height] of [
    ['ja', 780, 380],
    ['en', 380, 780],
  ]) {
    await page.setViewportSize({ width, height });
    await page.selectOption('#lang-switcher', lang);
    await page.click('#radar');
    await snap('mobile-' + lang);
    assert(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await btns.last().click();
    await until('#goal', lang === 'en' ? 'Expressway II' : '高速道路 II');
  }
  // Seed a separate disposable browser profile at a ramp, with a delivery in progress.
  const trip = await browser.newPage({ viewport: { width: 960, height: 640 } });
  trip.on('pageerror', (e) => errors.push(e.message));
  await trip.goto(page.url() + 'world.js');
  await trip.evaluate(async () => {
    localStorage.setItem('app_lang', 'pt');
    const { world, join, vehicle } = await import('./core.js');
    const { accesses, drop } = await import('./world.js');
    const w = world(),
      p = join(w, 'local', 'Solo');
    const access = accesses.find((a) => a.ring === 'I' && a.side === 'west');
    const c = vehicle('test', 'sport', access.x + 2, 0, -Math.PI / 2);
    c.driver = p.id;
    w.cars.push(c);
    Object.assign(p, {
      x: c.x,
      z: c.z,
      a: c.a,
      job: { kind: 'delivery', car: c.id, goal: drop, loaded: true },
    });
    await new Promise((resolve, reject) => {
      const open = indexedDB.open('HydratationCityDB', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('saves', { keyPath: 'id' });
      open.onerror = reject;
      open.onsuccess = () => {
        const tx = open.result.transaction('saves', 'readwrite');
        tx.objectStore('saves').put({ id: 'solo', world: w });
        tx.oncomplete = () => resolve();
        tx.onabort = reject;
      };
    });
  });
  await trip.goto(page.url());
  const goal = (txt) => trip.locator('#goal').filter({ hasText: txt }).waitFor({ timeout: 15000 });
  await goal('Entrega de comida');
  await trip.click('#map');
  await trip.click('[data-access="I-west"]');
  await goal('Via Expressa I');
  await trip.keyboard.down('w');
  await goal('Entrega de comida');
  await trip.keyboard.up('w');
  await trip.close();
  assert.deepEqual(errors, []);
  console.log(
    'PASS ramp selection via map, radar, custom destination, three languages, mobile and resuming delivery on ramp',
  );
} finally {
  console.log(errors);
  await browser.close();
}
