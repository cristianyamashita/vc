import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
  await page.goto(url + 'world.js');
  await page.evaluate(async () => {
    localStorage.setItem('app_lang', 'pt');
    const { world, pose, join, vehicle } = await import('./core.js');
    const w = world(),
      p = join(w, 'local', 'Sol');
    // Start at the first red light, next to the passenger door.
    w.tick = 397;
    w.cars = [Object.assign(vehicle('cab6', 'taxi', -221.6, -1.7), { ai: true })]; delete w.market;
    Object.assign(p, pose(-221.6, -4.1));
    await new Promise((resolve, reject) => {
      const db = indexedDB.open('HydratationCityDB', 1);
      db.onupgradeneeded = () => db.result.createObjectStore('saves', { keyPath: 'id' });
      db.onerror = reject;
      db.onsuccess = () => {
        const tx = db.result.transaction('saves', 'readwrite');
        tx.objectStore('saves').put({ id: 'solo', world: w });
        tx.oncomplete = resolve;
      };
    });
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS)
      await page.screenshot({ path: process.env.HC_SHOTS + '/ride/' + name + '.png' });
  };
  await page.goto(url);
  await page.waitForSelector('#passenger:visible');
  assert.match(await page.textContent('#use'), /Roubar veículo/);
  await snap('choice');
  await page.keyboard.press('g');
  await page.locator('#goal').filter({ hasText: 'Carona · NPC' }).waitFor();
  await page.reload();
  await page.locator('#goal').filter({ hasText: 'Carona · NPC' }).waitFor();
  await page.keyboard.press('c');
  await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 12);
  await snap('npc');
  await page.keyboard.press('f');
  await page.locator('#use').filter({ hasText: 'Sair do veículo' }).waitFor();
  await page.click('#use');
  await page.waitForSelector('#speed:empty', { state: 'attached' });
  assert.equal(await page.textContent('#goal'), '');
  assert.deepEqual(errors, []);
  console.log('PASS keyboard, solo NPC, reload, stop request and exit without theft');
} finally {
  await browser.close();
}
