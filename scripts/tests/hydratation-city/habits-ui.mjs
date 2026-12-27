import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
// Once with the character pack and once with the plain shapes that stand in for it.
async function visit(plain) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !(plain && /people\.glb|Failed to load resource/.test(m.text()))) errors.push(m.text());
  });
  if (plain) await page.route('**/people.glb*', (route) => route.abort());
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const hook = '    for (const [i, look] of [cam.appearancePreview,';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, '    window.actors = actors;\n' + hook) });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  if (!plain) await page.waitForFunction(async () => (await import('./people.js')).peopleReady());
  await page.evaluate(() => {
    const { w, p, cam } = game();
    w.cars = []; delete w.market;
    Object.assign(p, { x: -260.4, z: 11.4, y: 0, a: Math.PI / 2, v: 0 });
    cam.first = true;
    const F = -Math.PI / 2;
    const make = (id, x, z, a, kind, extra) => ({
      id, x, z, a, y: 0, v: 0, floor: 'G',
      habit: { kind, stage: 'stay', home: 0, x, z, a, late: 1e9, until: 1e9, ...extra },
    });
    w.people = [
      make(1, -262, 14.6, F, 'phone'), make(3, -261, 14.6, F, 'call'), make(5, -260, 14.6, 0, 'chat', { with: 9 }),
      make(9, -259, 14.6, Math.PI, 'chat', { with: 5 }), make(10, -269.34, 13.2, 0, 'lean'),
    ];
  });
  // Until all five are drawn and the pair looks over, however slow the computer is.
  await page.waitForFunction(() => {
    const gaze = (id) => Math.abs(window.actors?.get('n' + id)?.userData.gaze ?? 0);
    return [1, 3, 5, 9, 10].every((id) => window.actors?.get('n' + id)?.visible) && gaze(5) > 0.42 && gaze(9) > 0.42;
  }, null, { timeout: 25000 });
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + `/habits${plain ? '-plain' : ''}.png` });
  const state = await page.evaluate(() =>
    Object.fromEntries(
      game().w.people.map((q) => {
        const g = actors.get('n' + q.id);
        return [q.id, { drawn: !!g?.visible, gaze: g?.userData.gaze ?? 0, stage: q.habit?.stage }];
      }),
    ),
  );
  for (const [id, s] of Object.entries(state)) {
    assert(s.drawn, 'drawn ' + id);
    assert.equal(s.stage, 'stay');
  }
  // The pair stands sideways to the player and looks over.
  assert(Math.abs(state[5].gaze) > 0.4, 'glance of 5: ' + state[5].gaze);
  assert(Math.abs(state[9].gaze) > 0.4 && Math.sign(state[9].gaze) !== Math.sign(state[5].gaze), 'both turn to the player');
  assert(Math.abs(state[10].gaze) < 0.05, 'too far away to notice');
  // A glance, not a stare, unless the player carries a weapon.
  await page.waitForFunction(() => Math.abs(actors.get('n5').userData.gaze) < 0.2, null, { timeout: 15000 });
  await page.evaluate(() => Object.assign(game().p, { owned: ['pistol'], weapon: 'pistol' }));
  await page.waitForFunction(() => Math.abs(actors.get('n5').userData.gaze) > 0.4);
  // Ending the break sends everyone back to the walkway.
  await page.evaluate(() => {
    const { w } = game();
    for (const q of w.people) q.habit.until = w.tick;
  });
  // The last one may need 14 seconds on an idle computer.
  await page.waitForFunction(() => game().w.people.every((q) => !q.habit && q.a === 0), null, { timeout: 40000 });
  assert.deepEqual(errors, []);
  await page.close();
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log('PASS breaks drawn with both kinds of characters, glances and the way back');
} finally {
  await browser.close();
}
