import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let browser = returning(await chromium.launch({ channel: 'chrome' }));
let base = process.env.VC_URL || 'http://127.0.0.1:8914';
let p = await browser.newPage({ viewport: { width: 960, height: 640 } }),
  errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text() + ' ' + m.location().url);
});
const snap = async (name) => {
  if (process.env.HC_SHOTS) await p.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
};
const key = (k) => p.keyboard.press(k);
const until = async (sel, text) =>
  p.locator(sel).filter({ hasText: text }).first().waitFor({ state: 'visible', timeout: 50000 });
const hold = async (code, sel, re) => {
  await p.keyboard.down(code);
  await until(sel, re);
  await p.keyboard.up(code);
};
async function approach(code, metres) {
  await p.keyboard.down(code);
  await p.waitForFunction(
    (m) => parseInt(document.querySelector('#goal').textContent.split('·')[1]) <= m,
    metres,
    { timeout: 52000 },
  );
  await p.keyboard.up(code);
}
try {
  // Start this walking test on the same sidewalk as Maré. The new
  // residential spawn is covered separately by free-roam.mjs.
  await p.route('**/test-setup.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,">',
    }),
  );
  await p.goto(base + '/game/hydratation-city/test-setup.html');
  await p.evaluate(async () => {
    const { world, join, pose } = await import('./core.js');
    const w = world(),
      player = join(w, 'local', 'Sol');
    Object.assign(player, pose(-172, -16.5));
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
  await p.goto(base + '/game/hydratation-city/');
  await until('#fps', 'FPS');
  await snap('start');
  for (let lang of ['pt', 'ja', 'en']) {
    await p.selectOption('#lang-switcher', lang);
    await p.click('#theme-switcher');
    await p.locator('#city').focus();
    await key('?');
    await p.waitForSelector('dialog[open]');
    assert(
      await p.evaluate(
        () =>
          document.body.scrollHeight <= innerHeight && document.querySelector('header').offsetHeight <= 44,
      ),
    );
    await key('Escape');
  }
  // The restaurant is now a choice on the map, never the starting objective.
  assert.equal(await p.locator('#goal').textContent(), '');
  await key('m');
  await p.getByRole('button', { name: 'Maré', exact: true }).click();
  await until('#goal', 'Map');
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  await p.waitForFunction(() => !document.querySelector('#goal').textContent, null, { timeout: 52000 });
  await p.keyboard.up('w');
  await until('#use', 'Open door');
  await p.keyboard.up('Shift');
  await snap('door');
  await key('f');
  await hold('a', '#use', 'Talk');
  await snap('cafe');
  await key('f');
  await p.getByRole('button', { name: 'Car', exact: true }).click();
  await p.keyboard.down('d');
  await p.waitForTimeout(6650);
  await p.keyboard.up('d');
  await p.waitForTimeout(150);
  await p.keyboard.down('w');
  await until('#use', 'Get in');
  await p.keyboard.up('w');
  await key('f');
  await until('#speed', 'km/h');
  await until('#speed', 'D1');
  await key('2');
  await until('#speed', 'D2');
  await p.click('#menu');
  await until('#action-options button[aria-pressed="true"]', 'High gear');
  await p.getByRole('button', { name: /Low gear/ }).click();
  await until('#speed', 'D1');
  assert(await p.locator('#action-options').isVisible());
  await p.click('#menu');
  await snap('car');
  await key('c');
  await p.waitForSelector('main.driving');
  await p.waitForTimeout(400);
  assert.doesNotMatch(await p.locator('#speed').textContent(), /km\/h/);
  await snap('driver');
  await p.mouse.move(240, 300);
  await p.mouse.down();
  await p.mouse.move(640, 300, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(800);
  await snap('look-right');
  await key('r');
  await p.waitForTimeout(350);
  await snap('straight');
  await key('c');
  await until('#speed', 'km/h');
  await key('c');
  await p.waitForSelector('main.driving');
  await approach('w', 18);
  await p.keyboard.down('Space');
  await until('#use', 'Complete');
  await p.keyboard.up('Space');
  await key('f');
  await until('#cash', '600');
  await p.reload();
  await until('#cash', '600');
  await key('b');
  await until('#use', 'Recall');
  await snap('drone');
  assert.deepEqual(errors, []);
  console.log(
    'PASS driver view, keyboard solo food delivery, receipt after reload, drone, 960 × 640 and three locales',
  );
} finally {
  console.log(await p.locator('body').innerText(), errors);
  await snap('last');
  await browser.close();
}
