// On the page: the lake in the menu, on the map and in the search, the mansions and
// their piers in three languages, and no errors on the way.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: ['Lago Esmeralda', 'Mansão Coral', 'Mansões do lago'],
  en: ['Emerald Lake', 'Coral Mansion', 'Lake mansions'],
  ja: ['エメラルド湖', 'コーラル邸', '湖畔の邸宅'],
};
try {
  await Promise.all(Object.entries(texts).map(async ([lang, [lake, coral, homes]]) => {
    const page = await browser.newPage({ viewport: { width: 1180, height: 720 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript((l) => {
      localStorage.setItem('app_lang', l);
      localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
    }, lang);
    await page.route('**/hydratation-city/app.js', async (route) => {
      const response = await route.fetch(), code = await response.text();
      const next = code.replace('const paused = opening || ', 'const paused = opening || window.hold || ');
      assert.notEqual(next, code);
      await route.fulfill({ response, body: next + '\nwindow.game=()=>({w,p,cam,pin});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};' });
    });
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
    await page.evaluate(async () => {
      window.L = await import('./lake.js');
      window.W = await import('./world.js');
      window.hold = true;
      const { w, p, cam } = game();
      Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
      window.put = (x, z, a = 0) => { Object.assign(p, { x, z, a, v: 0, vy: 0, floor: 'G' }); p.y = W.height(x, z); cam.dir = a; cam.yaw = 0; turn(2); };
      const h = L.mansions[2];
      put(h.arrival.x, h.arrival.z, (h.out * Math.PI) / 2);
    });
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(700), page.screenshot({ path: `${process.env.HC_SHOTS}/lake-${lang}-${name}.png` }));
    await snap('court');
    // Somewhere else: a mark disappears where one already is.
    await page.evaluate(() => { const { arrival: a } = L.mansions[0]; put(a.x, a.z); });
    // City life: the page of the lake, and a mansion as the destination
    await page.keyboard.press(',');
    await page.locator('#modal button').filter({ hasText: lake }).first().click();
    assert.equal(await page.locator('#modal button').filter({ hasText: '⌂' }).count(), 5);
    await page.locator('#modal button').filter({ hasText: coral }).click();
    await page.waitForFunction(() => game().pin?.place === 'lake_coral');
    await page.keyboard.press('Escape');
    // The map knows them too
    await page.keyboard.press('m');
    await page.locator('#modal canvas').first().waitFor();
    assert((await page.locator('#modal').textContent()).includes(homes), 'legend');
    await snap('map');
    await page.keyboard.press('r');
    await page.locator('input[type=search]').fill(coral);
    await page.locator('.address-list button').filter({ hasText: coral }).first().waitFor();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    // At the pier a boat can be rented, at night too
    await page.evaluate(() => { const h = L.mansions[3], q = L.place(h, 0, 80); game().w.hour = 22; put(q.x, q.z, (h.out * Math.PI) / 2); });
    await page.locator('#use:not([hidden])').waitFor();
    await snap('pier');
    assert.deepEqual(errors, [], lang);
    await page.close();
  }));
  console.log('PASS the lake in the menu, on the map and in the search, in three languages');
} finally {
  await browser.close();
}
