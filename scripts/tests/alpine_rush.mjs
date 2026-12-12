// node scripts/tests/alpine_rush.mjs --simulation for just the deterministic physics checks.
// For the browser checks serve page/ at VC_URL and make Playwright available on NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = ['downhill', 'skiers']
  .map((file) => readFileSync(new URL('../../page/game/alpine-rush/' + file + '.js', import.meta.url), 'utf8'))
  .join('\n');
const D = runInNewContext(source + '\nDownhill');
const tick = (r, keys = {}, emit = () => {}) => D.step(r, keys, 1 / 120, emit);
for (const id of D.courses.keys()) {
  const c = D.course(id);
  for (const board of [false, true]) {
    const r = D.fresh(c, board);
    // Test the layout in isolation. The gate-following bot cannot anticipate other skiers.
    r.guests = [];
    let finishes = 0;
    const inputs = { up: true };
    // A steering input every 1/12 second, aiming at the centre of the next gate.
    for (let i = 0; i < 120 * 100 && !r.done; i++) {
      if (i % 10 === 0) {
        const g = c.gates[r.next];
        const target = g ? g.x - c.center(g.s) : 0;
        const error = target - (r.x - c.center(r.s)) - r.dx * (board ? 0.22 : 0.16);
        inputs.left = error < -0.6;
        inputs.right = error > 0.6;
      }
      tick(r, inputs, (event) => {
        if (event === 'finish') finishes++;
      });
      assert(Number.isFinite(r.x) && Math.abs(r.x - c.center(r.s)) < c.width);
    }
    assert.equal(finishes, 1);
    assert.equal(r.s, c.length);
    assert.equal(r.passed, c.gates.length);
    assert(r.score >= 100 * r.passed && r.maxSpeed > 20);
    const time = r.elapsed;
    tick(r);
    assert.equal(r.elapsed, time);
  }
}
for (const move of ['spin', 'front', 'back']) {
  const r = D.fresh(D.course(0), false);
  r.v = 12;
  D.jump(r);
  D.trick(r, move);
  for (let i = 0; i < 120; i++) tick(r);
  assert.equal(r.tricks, 1);
  assert.equal(r.score, move === 'spin' ? 250 : 350);
  assert.equal(r.height, 0);
}
const r = D.fresh(D.course(0), true);
r.v = 9;
D.jump(r);
for (let i = 0; i < 65; i++) tick(r);
D.trick(r, 'front');
for (let i = 0; i < 60; i++) tick(r);
assert.equal(r.crashes, 1);
assert.equal(r.score, 0);
for (let i = 0; i < 240; i++) tick(r);
assert.equal(r.fallen, 0);
const ramp = r.course.ramps[0];
r.s = ramp.s - 4;
r.next = r.course.gates.findIndex((g) => g.s > r.s);
r.x = ramp.x;
r.v = 20;
for (let i = 0; i < 30; i++) tick(r);
assert(r.height >= ramp.rise);
console.log('Passed all gates with both setups on every course, ramp, tricks and recovery.');

for (const board of [false, true]) {
  const rider = D.fresh(D.course(0), board);
  const [guest] = rider.guests;
  rider.guests = [guest];
  rider.v = 18;
  Object.assign(guest, { s: 0.2, offset: 0.77, v: 16 });
  let hits = 0;
  const count = (event) => {
    if (event === 'bump') hits++;
  };
  tick(rider, {}, count);
  assert.equal(hits, 1);
  assert(rider.stagger && guest.stagger);
  assert(rider.dx < 0 && guest.dx > 0 && rider.impact === -guest.impact);
  assert(rider.v < 18 && guest.v < 16);
  for (let i = 0; i < 145; i++) tick(rider, {}, count);
  assert.equal(hits, 1);
  assert(!rider.stagger && !guest.stagger);
  Object.assign(guest, { s: rider.s, offset: rider.x - rider.course.center(rider.s), height: 2 });
  tick(rider, {}, count);
  assert.equal(hits, 1, 'Passing above the other skier must clear them');
}
{
  const rider = D.fresh(D.course(1), false);
  const [a, b] = rider.guests;
  rider.guests = [a, b];
  Object.assign(a, { s: 7, offset: 3.8, v: 19 });
  Object.assign(b, { s: 7, offset: 3.2, v: 21 });
  tick(rider);
  assert(a.stagger && b.stagger && !rider.stagger);
  assert(a.dx > 0 && b.dx < 0);
}
for (const id of D.courses.keys()) {
  const c = D.course(id, true);
  const rider = D.fresh(c, id === 1);
  assert(!c.gates.length && !c.ramps.length && !c.obstacles.length);
  const events = [];
  const log = (event) => events.push(event);
  let distance = 0;
  for (let i = 0; i < 120 * 390; i++) {
    const old = c.origin;
    tick(rider, { up: true, right: i < 640 }, log);
    if (c.origin !== old) {
      const initial = D.course(id, true);
      assert(Math.abs(initial.center(rider.s + c.origin) - c.center(rider.s)) < 1e-7);
      assert(
        Math.abs(initial.surface(rider.x, rider.s + c.origin) + c.origin * c.grade - c.surface(rider.x, rider.s)) < 1e-7
      );
    }
    const next = c.origin + rider.s;
    assert(next >= distance && next - distance < 0.4);
    distance = next;
  }
  assert(distance > 8000 && !rider.done && !rider.score);
  assert(!events.some((e) => ['gate', 'miss', 'finish', 'crash'].includes(e)));
}
console.log('Passed two-way collisions, recovery, jumping over a skier and 8+ km of Relax on every course.');
if (process.argv.includes('--simulation')) process.exit(0);

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8876';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const errors = [];
function watch(p) {
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && /WebGL|shader/i.test(m.text())) errors.push(m.text());
  });
  p.setDefaultTimeout(12000);
}
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  watch(p);
  const click = (sel) => p.click(sel);
  const key = (code) => p.keyboard.press(code);
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('vc.alpineRush.v1')));
  await p.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  const card = p.locator('#games article[data-card-id="alpine-rush"]');
  assert.equal(await card.locator('.row').getAttribute('data-seq'), '#142');
  const url = base + '/' + (await card.locator('.link').getAttribute('href'));
  await p.goto(url);
  await p.waitForSelector('#loading', { state: 'hidden' });
  assert.equal(await p.textContent('#start span'), 'Iniciar descida');
  assert(
    await p.evaluate(() => document.body.scrollHeight === innerHeight && document.body.scrollWidth === innerWidth)
  );
  const drag = async (x, y, u, v) => {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(u, v, { steps: 8 });
    await p.mouse.up();
  };
  const view = () => p.screenshot({ clip: { x: 300, y: 152, width: 360, height: 316 } });
  const back = await view();
  await drag(740, 322, 260, 234);
  assert(await p.isVisible('#recenter'));
  assert(!(await view()).equals(back));
  await p.mouse.wheel(0, -320);
  await p.mouse.dblclick(410, 325);
  assert(await p.isHidden('#recenter'));
  await click('#conditions');
  for (let hour = 0; hour < 4; hour++) {
    await click('#daytime button:nth-child(' + (hour + 1) + ')');
    for (let weather = 0; weather < 3; weather++) {
      await click('#weather button:nth-child(' + (weather + 1) + ')');
      const settings = await save();
      assert.equal(settings.weather, weather);
      assert.equal(settings.daytime, hour);
      assert.equal(await p.getAttribute('#sky', 'data-hour'), String(hour));
    }
  }
  await key('Escape');
  await p.reload();
  assert.equal(await p.textContent('#weatherName'), 'Neve forte');
  assert.equal(await p.textContent('#hourName'), 'Noite');
  await click('#conditions');
  await click('#defaults');
  await key('Escape');
  assert.equal(await p.textContent('#hourName'), 'Dia');
  assert.equal(await p.textContent('#weatherName'), 'Sol');
  await key('?');
  assert.equal(await p.textContent('#dialogTitle'), 'Como jogar');
  await key('Escape');
  await click('#theme-switcher');
  await click('#board');
  await click('#sound');
  await click('#outfit');
  await click('.swatches button:nth-child(3)');
  assert.equal((await save()).jacket, 2);
  await click('#start');
  await p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 20);
  await key('Space');
  await key('q');
  await p.waitForFunction(() => Number(document.querySelector('#score').textContent) >= 350);
  await key('Escape');
  await p.waitForSelector('#resume');
  const frozen = await p.textContent('#clock');
  await p.waitForTimeout(200);
  assert.equal(await p.textContent('#clock'), frozen);
  await click('#resume');
  await drag(605, 313, 427, 298);
  await click('#recenter');
  await click('#conditions');
  await click('#daytime button:last-child');
  await key('Escape');
  assert(await p.isVisible('#pause'));
  assert.equal(await p.textContent('#hourName'), 'Noite');
  assert.notEqual(await p.textContent('#clock'), frozen);
  await click('#skis');
  await click('#cancel');
  assert((await save()).board);
  await key('m');
  assert(await p.isVisible('#bigMap'));
  await key('m');
  await key('r');
  await click('#choose');
  await click('[data-id="1"]');
  await p.selectOption('#lang-switcher', 'ja');
  await p.reload();
  assert.equal(await p.textContent('#trailName'), 'Pine Hollow');
  assert.equal(await p.textContent('#start span'), 'スタート');
  assert.equal(await p.getAttribute('html', 'data-theme'), 'light');
  assert.equal(await p.getAttribute('#board', 'aria-pressed'), 'true');
  for (let i = 0; i < 3; i++) await key('c');
  await click('#choose');
  await click('[data-id="2"]');
  assert.equal(await p.textContent('#distance'), '1340 m');
  await click('#choose');
  await click('[data-id="0"]');
  await p.selectOption('#lang-switcher', 'en');
  await p.keyboard.down('ArrowUp');
  await p.waitForSelector('#repeat', { timeout: 70000 });
  await p.keyboard.up('ArrowUp');
  const best = (await save()).records['0-board'];
  assert(best.time > 0 && best.score > 0 && best.splits.length === 14);
  assert.equal(await p.textContent('#distance'), '0 m');
  await click('#repeat');
  await p.waitForSelector('#split');
  await key('r');
  assert(await p.isVisible('#start'));
  await click('#relax');
  assert.equal(await p.getAttribute('#relax', 'aria-pressed'), 'true');
  assert((await save()).relax);
  await p.reload();
  assert.equal(await p.getAttribute('#relax', 'aria-pressed'), 'true');
  for (const sel of ['#clock', '#scoreBox', '#passed', '#progress', '#altBox']) assert(await p.isHidden(sel));
  await click('#choose');
  assert((await p.textContent('#content')).includes('Endless run'));
  await click('[data-id="2"]');
  await click('#start');
  await p.waitForFunction(() => parseFloat(document.querySelector('#distance').textContent) > 54);
  await key('m');
  assert((await p.textContent('#dialogTitle')).includes('Endless run'));
  assert(!/Infinity|NaN|Gates|Score/.test(await p.textContent('#panel')));
  await key('m');
  await click('#pause');
  assert(!/Gates|Score/.test(await p.textContent('#content')));
  await click('#reset');
  assert.equal(await p.textContent('#distance'), '0 m');
  await click('#race');
  assert.equal(await p.textContent('#distance'), '1340 m');
  assert(await p.isVisible('#scoreBox'));
  assert.deepEqual((await save()).records['0-board'], best);
  assert.deepEqual(errors, []);
  await p.close();
  const phone = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 375, height: 720 } });
  watch(phone);
  await phone.goto(url);
  await phone.tap('#conditions');
  await phone.tap('#weather button:last-child');
  await phone.tap('#daytime button:last-child');
  await phone.tap('#conditions');
  assert.equal(await phone.textContent('#hourName'), 'Night');
  assert.equal(await phone.textContent('#weatherName'), 'Heavy snow');
  await phone.tap('#start');
  await phone.tap('[data-key="jump"]');
  await phone.tap('[data-key="spin"]');
  await phone.waitForFunction(() => Number(document.querySelector('#score').textContent) >= 250);
  await phone.tap('#pause');
  assert(await phone.isVisible('#resume'));
  await phone.tap('#reset');
  await phone.tap('#relax');
  await phone.tap('#start');
  await phone.waitForFunction(() => parseInt(document.querySelector('#distance').textContent) > 0);
  assert(await phone.isVisible('[data-key="left"]'));
  assert.deepEqual(errors, []);
  console.log(
    'Passed index, desktop, all 12 conditions, orbit, locales, settings, full run, record splits, Relax and touch controls.'
  );
} finally {
  await browser.close();
}
