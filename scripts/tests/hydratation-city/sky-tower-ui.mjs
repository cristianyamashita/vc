// The lookout tower in the real page: up by elevator and both ladders with the keys
// of a player. With OUT it keeps pictures of every place, and PART runs only the
// `ground`, the `top`, the `keys` or the `night`, so that they can run side by side.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const out = process.env.OUT, part = process.env.PART, on = (name) => !part || part === name, url = process.env.URL_GAME ?? 'http://127.0.0.1:8914/game/hydratation-city/';
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 }, serviceWorkers: 'block' }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && /shader|sky-tower|THREE/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(() => { localStorage.setItem('app_lang', 'pt'); localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false })); });
  const patch = (f, c) => page.route(`**/hydratation-city/${f}`, async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: c(await q.text()) }); });
  await patch('app.js', (s) => s.replace('const paused = opening || ', 'const paused = opening || window.hold || ') + '\nwindow.game=()=>({w,p,cam,act});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};');
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  await page.evaluate(() => {
    window.hold = true;
    const { w, p, cam } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    delete w.force;
    window.put = (u, v, y, a, pitch = 0, first = false) => { Object.assign(p, { x: 106 + u, z: -82 + v, y, floor: 'G', a, v: 0 }); delete p.climb; w.jumps = {}; cam.dir = a; cam.yaw = 0; cam.pitch = pitch; cam.first = first; };
  });
  const shot = async (name, wait = 900) => { await page.waitForTimeout(wait); if (out) await page.screenshot({ path: `${out}/${name}.png` }); };
  const P = Math.PI;
  const ground = [
    ['outside', -75, 18, 0.1, -0.25, 0.35], ['front', -30, 5, 0, -0.15, 0.12], ['south', -10, 40, 0, -1.3, 0.25], ['hall', -12, 0, 0, 0, 0.05], ['hall-up', -10.5, 1, 0, 0, 0.9, true], ['north', 0, -3, 0, -P / 2, 0],
    ['books', -9.5, -3.4, 0, -P / 2, 0], ['volt', 12, -4, 0, -P / 2, 0], ['clothes', -9.5, 3.4, 0, P / 2, 0], ['food', 8, 3.2, 0, P / 2, 0],
  ], top = [
    ['lookout', -4.5, 1, 71, 0, 0], ['lookout-west', -5, 0, 71, P, -0.12, true], ['lookout-north', 2, -6, 71, -P / 2, -0.12], ['hatch', 2.7, 0, 71, 0, 0.35], ['roof', 5.5, 2, 76, P + 0.3, 0.3], ['tip', 0.9, 0, 103.5, 0.8, -0.2], ['tip-first', 1, 0, 103.5, P / 2, -0.25, true],
  ];
  for (const [name, ...at] of [...(on('ground') ? ground : []), ...(on('top') ? top : [])]) { await page.evaluate((q) => put(...q), at); await shot(name); }
  // With the keys: into the cabin, up, and up the two ladders
  if (on('keys')) {
  await page.evaluate(() => { put(-2.6, 0, 0, 0); window.hold = false; });
  await page.waitForFunction(() => /^F · Elevador até o mirante/.test(document.querySelector('#use').textContent));
  await page.keyboard.press('f');
  await shot('ride', 5500);
  await page.waitForFunction(() => game().p.y === 71 && !game().w.elevators[game().p.lot], null, { timeout: 40000 });
  for (const [u, a, y, text] of [[4.5, 0, 76, 'Subir ao telhado'], [1.85, P, 103.5, 'Subir até a ponta']]) {
    await page.evaluate(([u, a]) => { const { p, cam } = game(); put(u, 0, p.y, a); }, [u, a]);
    await page.waitForFunction((t) => document.querySelector('#use').textContent.includes(t), text);
    await page.keyboard.press('f');
    await page.keyboard.down('w');
    await shot('climb-' + y, y > 100 ? 4500 : 1700);
    await page.waitForFunction((y) => Math.abs(game().p.y - y) < 0.05 && !game().p.climb, y, { timeout: 60000 });
    await page.keyboard.up('w');
  }
  }
  await page.evaluate(() => { window.hold = true; Object.assign(game().w, { hour: 22 }); });
  if (on('night')) for (const [name, ...at] of [['night', -40, 12, 0.1, -0.25, 0.3], ['night-hall', -12, 0, 0, 0, 0.05], ['night-lookout', -4.5, 1, 71, 0, 0]]) { await page.evaluate((q) => put(...q), at); await shot(name, 1500); }
  assert.deepEqual(errors, []);
  console.log('PASS', part ?? 'the lookout tower', 'without errors');
} finally { await browser.close(); }
