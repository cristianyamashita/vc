// On foot on an expressway, on the page: leave the car on the regional ring,
// walk, make a lorry of its traffic stop and take it, with the keys and by touch.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  { lang: 'pt', width: 960, height: 640, path: 'II', say: { exit: 'Sair', steal: 'Roubar' } },
  { lang: 'en', width: 844, height: 390, touch: true, path: 'R', say: { exit: 'Get out', steal: 'Steal' } },
];
const errors = [];
async function visit({ lang, width, height, touch = false, path, say }) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => localStorage.setItem('app_lang', l), lang);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const snap = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/expressway-${lang}-${name}.png` });
  const press = (selector) => (touch ? page.locator(selector).tap() : page.locator(selector).click());
  const use = async () => { await page.waitForTimeout(250); await (touch ? page.locator('#use').tap() : page.keyboard.press('f')); };
  await press('#tutor-later');
  await page.locator('#tutor .tutor-body').waitFor({ state: 'hidden' });
  // Parked in the outer lane, with a lorry on its way behind
  await page.evaluate(async (path) => {
    const { paths, point } = await import('./world.js'), { w, p, cam } = game(), deck = paths.find((q) => q.id === path);
    w.hour = 11;
    w.hourPaused = true;
    const q = point(deck, 900), row = path === 'R' ? 10.9 : 3.4, side = (d, o) => { const s = point(deck, d); return { x: s.x - Math.sin(s.a) * o, z: s.z + Math.cos(s.a) * o, y: s.y, a: s.a }; };
    const own = w.cars.find((c) => c.type === 'tesla');
    w.cars = [own, ...w.cars.filter((c) => c !== own && c.ring !== undefined)]; delete w.market;
    Object.assign(own, side(900, row), { a: q.a, floor: path, v: 0, driver: p.id, ai: false, owner: p.id });
    Object.assign(p, { x: own.x, z: own.z, y: own.y, floor: path, cash: 500 });
    cam.yaw = cam.pitch = 0;
  }, path);
  await page.waitForTimeout(800);
  await page.locator('#use').filter({ hasText: new RegExp(say.exit, 'i') }).waitFor();
  await snap('inside');
  await use();
  await page.waitForFunction(() => !game().w.cars.some((c) => c.driver === game().p.id));
  const stood = await page.evaluate(() => ({ ...game().p }));
  // The regional ring lies on the ground, the other ones are elevated.
  const foot = path === 'R' ? 'G' : path;
  assert.equal(stood.floor, foot, 'on the expressway');
  await page.waitForTimeout(900);
  await snap('standing');
  // A walk along the deck
  await page.keyboard.down('w');
  await page.waitForTimeout(1200);
  await page.keyboard.up('w');
  const walked = await page.evaluate(() => ({ ...game().p }));
  assert(Math.hypot(walked.x - stood.x, walked.z - stood.z) > 1, 'walks');
  assert(Math.abs(walked.y - stood.y) < 1 && walked.floor === foot);
  // A car of the traffic comes up and stops in front of the player.
  await page.evaluate(async (path) => {
    const { world } = await import('./core.js'), { point, paths } = await import('./world.js'), { ringLane, deckOf } = await import('./lanes.js'), { w, p } = game();
    const other = path === 'R' ? w.cars.find((c) => c.ring !== undefined && c.ai) : world().cars.find((c) => c.ai && c.loop);
    if (!w.cars.includes(other)) w.cars.push(other);
    const deck = paths.find((q) => q.id === path);
    let best = 0;
    for (let s = 0; s < deck.len; s += 0.5) if (Math.hypot(point(deck, s).x - p.x, point(deck, s).z - p.z) < Math.hypot(point(deck, best).x - p.x, point(deck, best).z - p.z)) best = s;
    window.other = other;
    window.best = best;
    w.cars = [other]; delete w.market;
    const q = point(deck, best);
    // Right in front of it, at rest behind somebody who stands in its lane
    const gap = path === 'R' ? 5.4 : 4.2, at = point(deck, best - gap), o = (p.x - q.x) * -Math.sin(q.a) + (p.z - q.z) * Math.cos(q.a);
    Object.assign(other, { x: at.x - Math.sin(at.a) * o, z: at.z + Math.cos(at.a) * o, y: at.y, a: at.a, floor: path, v: 0, ai: false });
    delete other.ring;
    delete other.loop;
  }, path);
  await page.locator('#use').filter({ hasText: say.steal }).waitFor();
  await snap('steal');
  await use();
  await page.waitForFunction(() => other.driver === game().p.id);
  assert.equal(await page.evaluate(() => other.floor), path);
  await page.keyboard.down('w');
  await page.waitForTimeout(1800);
  await page.keyboard.up('w');
  assert(await page.evaluate(() => Math.abs(other.v) > 1), 'and drives off');
  await snap('away');
  await page.close();
  console.log('PASS', lang, width, 'x', height, path);
}
try {
  await Promise.all(cases.map(visit));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
