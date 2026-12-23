import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
  const snap = async (name) => {
    if (process.env.HC_SHOTS)
      await page.screenshot({ path: process.env.HC_SHOTS + '/electric/' + name + '.png' });
  };
  await page.goto(url + 'world.js');
  await page.evaluate(async () => {
    localStorage.setItem('app_lang', 'pt');
    const { world, join, pose } = await import('./core.js');
    const w = world(),
      p = join(w, 'local', 'Sol');
    Object.assign(p, pose(-325, -10.5));
    w.cars = w.cars.filter(
      (c) => !c.type.startsWith('tesla') && c.type !== 'cybertruck' && c.type !== 'model3' && c.type !== 'modely',
    );
    delete w.electricParking;
    delete w.sedanParking;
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
  await page.goto(url);
  await page.waitForSelector('#use:not(:empty)');
  await page.click('#map');
  for (const type of ['tesla', 'cybertruck', 'model3', 'modely'])
    assert.equal(await page.locator('.map-cars option[value=' + type + ']').count(), 1);
  await snap('map');
  await page.selectOption('.map-cars', 'tesla');
  await page.click('#use');
  await page.waitForSelector('#pilot:visible');
  await page.keyboard.press('p');
  await page.waitForSelector('.map-options');
  const mode = page.getByRole('button', { name: 'Hacked Bad Boy', exact: true });
  await mode.click();
  assert.equal(await mode.getAttribute('aria-pressed'), 'true');
  await snap('pick');
  await mode.click();
  assert.equal(await mode.getAttribute('aria-pressed'), 'false');
  await page.getByRole('button', { name: 'Ferro-velho', exact: true }).click();
  await page.waitForSelector('#pilot[aria-pressed="true"]');
  assert(await page.locator('#touch [data-key="KeyQ"]').evaluate((button) => button.hidden));
  await page.keyboard.down('q');
  await page.waitForFunction(() => parseInt(document.getElementById('speed').textContent) > 10);
  await page.keyboard.up('q');
  assert.equal(await page.locator('#pilot').getAttribute('aria-pressed'), 'true');
  await snap('running');
  await page.keyboard.down('Space');
  await page.waitForSelector('#pilot[aria-pressed="false"]');
  await page.keyboard.up('Space');
  await page.click('#menu');
  await page.getByRole('button', { name: 'Hacked Bad Boy' }).click();
  await page.locator('#goal').filter({ hasText: 'Hacked Bad Boy' }).waitFor();
  await page.click('#pilot');
  await page.waitForSelector('#pilot[aria-pressed="true"]');
  await page.keyboard.press('c');
  await snap('fast');
  await page.keyboard.press('p');
  await page.waitForSelector('#pilot[aria-pressed="false"]');
  await page.keyboard.press('1');
  await page.waitForFunction(() => !document.getElementById('goal').textContent.includes('Hacked Bad Boy'));
  await page.setViewportSize({ width: 390, height: 780 });
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#map');
  await snap('mobile');
  assert(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  assert.deepEqual(errors, []);
  console.log('PASS old save, map, steering takeover, fast mode, first person and mobile');
} finally {
  await browser.close();
}
