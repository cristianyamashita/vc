// Two windows with the same saved game: the last one opened has it, and the other
// stops before it can write over what was bought there.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { soleWindow } from '../../../page/game/hydratation-city/one-window.js';
const { chromium } = createRequire(import.meta.url)('playwright');

{
  const data = new Map(), windows = [];
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
  const make = () => {
    const o = { taken: 0 };
    o.sole = soleWindow(() => o.taken++, store, { addEventListener: (_, fn) => (o.hear = fn) });
    windows.push(o);
    return o;
  };
  const [key] = [(make().sole.claim(), [...data.keys()][0])];
  const a = make(), b = make();
  assert(!a.sole.holds() && !a.taken, 'nothing is saved before the game is open');
  a.sole.claim();
  assert(a.sole.holds());
  data.delete(key);
  assert(a.sole.holds() && data.has(key), 'cleared by hand is not taken');
  b.sole.claim();
  // It did not hear of it, and still does not save.
  assert(!a.sole.holds() && a.sole.lost && b.sole.holds());
  a.hear({ key });
  a.sole.holds();
  assert.equal(a.taken, 1, 'told once');
  b.hear({ key: 'something else' });
  assert(!b.taken && b.sole.holds());
  console.log('PASS the last window that was opened holds the saved game');
}

const base = (process.env.VC_URL || 'http://127.0.0.1:8914').replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  await context.addInitScript(() => {
    localStorage.setItem('app_lang', localStorage.getItem('app_lang') ?? 'pt');
    if (!localStorage.getItem('vc.hydratationCity.prefs.v1'))
      localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ welcomed: true, sound: false, quality: 'low', characterSeen: true, tour: { met: true } }));
  });
  await context.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, modal, save });' });
  });
  const open = async () => {
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/game/hydratation-city/');
    await playing(page);
    return page;
  };
  const playing = (page) => page.waitForFunction(() => window.game && document.querySelector('#time')?.textContent && game().w.tick > 20);
  const stopped = (page) => page.waitForSelector('#elsewhere');
  const buy = (page, item) => page.evaluate((item) => { game().p.owned.push(item); dispatchEvent(new Event('blur')); }, item);
  const owned = (page) => page.evaluate(() => [...game().p.owned]);
  const saved = (page) => page.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open('HydratationCityDB');
    r.onsuccess = () => {
      const get = r.result.transaction('saves').objectStore('saves').get('solo');
      get.onsuccess = () => { r.result.close(); ok(get.result.world.players.local.owned); };
    };
  }));

  const first = await open();
  assert.equal(await first.locator('#elsewhere').count(), 0, 'one window alone is told nothing');
  await buy(first, 'pistol');
  const second = await open();
  assert.deepEqual(await owned(second), ['pistol'], 'the other window starts from the last moment');
  await stopped(first);
  assert.equal(await first.locator('#title').innerText(), 'Aberto em outra janela');
  assert(await first.locator('#close').isHidden());
  // Neither Esc nor another key gets past the notice, and the city stands still.
  const tick = await first.evaluate(() => game().w.tick);
  for (const key of ['Escape', '?', 'm', 'w', 'Escape']) await first.keyboard.press(key);
  await first.waitForTimeout(400);
  assert(await first.locator('#elsewhere').isVisible());
  assert.equal(await first.evaluate(() => game().w.tick), tick);
  if (process.env.HC_SHOTS) await first.screenshot({ path: process.env.HC_SHOTS + '/one-window.png' });

  await buy(second, 'machineGun');
  // The first one tries everything that used to save, and closes at last.
  await first.evaluate(() => { game().save(); dispatchEvent(new Event('blur')); dispatchEvent(new Event('pagehide')); });
  await second.waitForTimeout(5500);
  await first.close({ runBeforeUnload: true });
  await second.waitForTimeout(300);
  assert.deepEqual(await saved(second), ['pistol', 'machineGun']);
  assert(await second.evaluate(() => !game().modal.open), 'the second one plays on');
  console.log('PASS what is bought in the new window stays');

  // Back and forth: whoever continues has the latest, and the other one stops.
  const third = await open();
  await stopped(second);
  assert.deepEqual(await owned(third), ['pistol', 'machineGun']);
  await buy(third, 'revolver');
  await second.bringToFront();
  await Promise.all([second.waitForNavigation(), second.keyboard.press('Enter')]);
  await playing(second);
  await stopped(third);
  assert.deepEqual(await owned(second), ['pistol', 'machineGun', 'revolver']);
  assert.equal(await second.locator('#elsewhere').count(), 0);
  await second.reload();
  await playing(second);
  assert.equal(await second.locator('#elsewhere').count(), 0, 'reloading the same window is no other window');
  console.log('PASS continue here, with the latest progress');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
