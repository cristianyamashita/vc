// The pier on the page: found in City life and on the map, a ride from the queue
// to the way out, a snack and a boat that stays moored, in the three languages,
// in the desktop window and on phones.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  { lang: 'pt', width: 960, height: 640, kind: 'coaster', stall: 'hotdog', say: { list: 'Píer e parque de diversões', name: 'Píer Maré Alta', ride: 'Montanha-russa', off: 'Sair da fila', starts: 'começa em', stall: 'Cachorro-quente', moored: 'ancorado' } },
  { lang: 'en', width: 844, height: 390, touch: true, kind: 'tower', stall: 'candy', say: { list: 'Pier and amusement park', name: 'Maré Alta Pier', ride: 'Drop tower', off: 'Leave the queue', starts: 'starts in', stall: 'Candy floss', moored: 'moored' } },
  { lang: 'ja', width: 390, height: 780, touch: true, kind: 'ship', stall: 'soda', say: { list: '桟橋と遊園地', name: 'マレ・アルタ桟橋', ride: 'バイキング船', off: '列を離れる', starts: '開始まで', stall: 'ドリンク', moored: '係留' } },
];
const errors = [];
async function visit({ lang, width, height, touch = false, kind, stall, say }) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => localStorage.setItem('app_lang', l), lang);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,pin});' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(() => { const { w } = game(); w.hour = 11; w.hourPaused = true; w.cars = w.cars.filter((c) => !c.ai); });
  const snap = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/pier-${lang}-${name}.png` });
  const press = (selector) => (touch ? page.locator(selector).tap() : page.locator(selector).click());
  const use = async () => { await page.waitForTimeout(250); await (touch ? page.locator('#use').tap() : page.keyboard.press('f')); };
  const fits = async () => assert(await page.evaluate(() => {
    const m = document.querySelector('#modal'), b = m.getBoundingClientRect();
    return document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && (!m.open || (m.scrollWidth <= m.clientWidth && b.right <= innerWidth && b.bottom <= innerHeight));
  }), lang + ' fits');
  const stand = (x, z, a) => page.evaluate(async ([x, z, a]) => {
    const { height } = await import('./world.js'), { p, cam } = game();
    Object.assign(p, { x, z, y: height(x, z), a, v: 0, floor: 'G' });
    cam.yaw = cam.pitch = 0;
  }, [x, z, a]);
  await press('#tutor-later');
  await page.locator('#tutor .tutor-body').waitFor({ state: 'hidden' });

  // City life lists the pier, its moorings and the price of every ride.
  if (touch) await page.evaluate(() => document.querySelector('#modal').open && document.querySelector('#modal').close());
  await page.keyboard.press(',');
  await page.locator('#modal[open]').waitFor();
  await page.locator('#content .city-list button').filter({ hasText: say.list }).first().click();
  const row = page.locator('#content .city-list button').filter({ hasText: '★' });
  await row.waitFor();
  assert((await row.textContent()).includes(say.name));
  for (const price of ['$10', '$15', '$12', '$8']) assert((await page.locator('#content').textContent()).includes(price));
  await fits();
  await snap('list');
  await row.click();
  await page.waitForFunction(() => game().pin?.place === 'mareAlta');
  await page.waitForFunction(() => [...document.querySelectorAll('#modal[open] canvas')].some((c) => c.width > 300 && c.getBoundingClientRect().width));
  await page.waitForTimeout(500);
  await fits();
  await snap('map');
  await page.evaluate(() => document.querySelector('#modal').close());

  // In front of the ride: into the queue, then a seat once it stops
  const gate = await page.evaluate(async (kind) => (await import('./pier.js')).rides[kind].gate, kind);
  await page.evaluate(() => (game().p.cash = 1000));
  await stand(gate.x, gate.z, gate.a + Math.PI);
  await page.locator('#use').filter({ hasText: say.ride }).waitFor();
  assert.equal(await page.evaluate(() => game().pin), null, 'the mark goes away on arrival');
  await page.evaluate(async (kind) => {
    // It has just started, so there is time to look at the queue.
    const { rides } = await import('./pier.js'), { w } = game(), { rest, run } = rides[kind], cycle = rest + run;
    w.tick = Math.ceil(w.tick / cycle) * cycle + rest + 60;
  }, kind);
  await page.waitForTimeout(500);
  await snap('gate');
  await use();
  await page.locator('#goal').filter({ hasText: say.starts }).waitFor();
  await page.locator('#use').filter({ hasText: say.off }).waitFor();
  await fits();
  await snap('queue');
  await page.evaluate(async (kind) => {
    const { rides } = await import('./pier.js'), { w } = game(), { rest, run } = rides[kind], cycle = rest + run;
    w.tick = Math.ceil(w.tick / cycle) * cycle + rest - 40;
  }, kind);
  await page.waitForFunction(() => { const { w, p } = game(), r = w.funRides?.[p.lot]; return r && !r.wait; });
  const { cash, from } = await page.evaluate(() => ({ cash: game().p.cash, from: { ...game().p } }));
  assert(cash < 1000 && cash >= 985);
  let far = 0;
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(700);
    const now = await page.evaluate(() => ({ ...game().p }));
    far = Math.max(far, Math.hypot(now.x - from.x, now.y - from.y, now.z - from.z));
  }
  assert(far > 3, 'it moves: ' + far.toFixed(1));
  assert(await page.evaluate(() => document.querySelector('#pad').hidden || getComputedStyle(document.querySelector('#pad')).display === 'none' || !matchMedia('(pointer: coarse)').matches), 'nothing to steer');
  await snap('ride');
  await page.keyboard.press('c');
  await page.waitForTimeout(700);
  assert(await page.evaluate(() => game().cam.first), 'seen from the seat');
  await snap('ride-first');
  await page.keyboard.press('c');
  await page.evaluate(() => { const { w, p } = game(); w.funRides[p.lot].until = w.tick; });
  await page.waitForFunction(() => { const { w, p } = game(); return !w.funRides?.[p.lot]; });
  const out = await page.evaluate(() => ({ ...game().p }));
  assert(Math.hypot(out.x - gate.x, out.z - gate.z) < 3 && Math.abs(out.y - 1.4) < 0.1, 'back at the gate');

  // A snack
  const s = await page.evaluate(async (kind) => (await import('./pier.js')).stalls.find((o) => o.kind === kind), stall);
  await page.evaluate(() => (game().p.damage = 0.4));
  await stand(s.x + Math.cos(s.a) * 2.4, s.z + Math.sin(s.a) * 2.4, s.a + Math.PI);
  await page.locator('#use').filter({ hasText: say.stall }).waitFor();
  await use();
  await page.waitForFunction(() => game().p.barItem && !game().p.damage);
  await page.waitForTimeout(400);
  await snap('snack');

  // Rent a boat, leave, come back: it is still there.
  const dock = await page.evaluate(async () => { const { pierDock } = await import('./harbor.js'); return { x: pierDock.x, z: pierDock.z, berth: pierDock.berth }; });
  await stand(dock.x, dock.z, Math.PI / 2);
  await page.waitForTimeout(400);
  await use();
  const rent = page.locator('#content button').filter({ hasText: '350' });
  await rent.waitFor();
  assert((await page.locator('#content').textContent()).includes(say.moored));
  await fits();
  await snap('moorings');
  await (touch ? rent.tap() : rent.click());
  await page.waitForFunction(() => game().p.boat);
  await page.waitForTimeout(900);
  await snap('boat');
  await page.waitForTimeout(200);
  await use();
  await page.waitForFunction(() => !game().p.boat);
  assert.equal(await page.evaluate(() => game().w.boats.filter((b) => b.owner === game().p.id && !b.crew.length).length), 1, 'moored');
  await page.waitForTimeout(700);
  await snap('moored');
  await page.close();
  console.log('PASS', lang, width, 'x', height, say.ride);
}
try {
  await Promise.all(cases.map(visit));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
