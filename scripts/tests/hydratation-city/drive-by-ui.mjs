// The driver with a weapon out of the window, played with the keyboard and the mouse.
// Parts: keys, views, seats, noa, menus. HC_SHOTS=<dir> keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.HC_URL ?? 'http://127.0.0.1:8914/game/hydratation-city/', snapTo = process.env.HC_SHOTS;
const only = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] });
const errors = [];

async function open({ query = '', lang = 'pt', width = 960, height = 640, first = false, type = 'sport', guns = ['pistol', 'machineGun'], prefs = {} } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([lang, prefs]) => {
    localStorage.setItem('app_lang', lang);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ welcomed: true, sound: false, music: false, quality: 'low', characterSeen: true, tour: { met: true, hidden: true }, ...prefs }));
  }, [lang, prefs]);
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam, mouse, settings, car: driver(w, p) });' });
  });
  await page.goto(base + query);
  await page.waitForSelector('#time:not(:empty)');
  if (query) return page;
  await page.evaluate(async ([first, type, guns]) => {
    const { w, p, cam } = game(), { vehicle } = await import('./core.js'), { height } = await import('./world.js');
    const at = (x, z, a = 0) => ({ x, z, a, y: height(x, z), floor: 'G' });
    delete w.market;
    w.people = [];
    w.cars = [{ ...vehicle('mine', type, -900, 3.4, 0), ...at(-900, 3.4), driver: p.id, owner: p.id, damage: 0, v: 0 }];
    p.owned.push(...guns);
    p.pocket = guns[0];
    delete p.weapon;
    Object.assign(p, at(-900, 3.4));
    Object.assign(w, { hour: 11, hourPaused: true });
    cam.first = first;
  }, [first, type, guns]);
  await page.locator('#city').focus();
  await page.waitForFunction(() => game().car);
  return page;
}
const snap = async (page, name) => snapTo && page.screenshot({ path: `${snapTo}/drive-by-${name}.png` });
const state = (page) => page.evaluate(() => { const { w, p, cam, car } = game(); return { wheel: !!cam.wheel, out: p.window && { ...p.window }, yaw: cam.yaw, pitch: cam.pitch, v: car.v, x: car.x, z: car.z, clip: p.ammo[p.pocket].clip, item: p.pocket, tick: w.tick, brake: car.braking }; });
// Nothing of the page lies over the panel of the weapon.
const clear = async (page, label) => {
  const over = await page.evaluate(() => {
    const boxes = ['#combat', '#use', '#speed', '#radar', '#goal', '#status', '#panels'].map((q) => [q, document.querySelector(q)]).filter(([, o]) => o?.checkVisibility() && o.textContent.trim() + o.querySelectorAll('canvas').length).map(([q, o]) => [q, o.getBoundingClientRect()]);
    const out = [];
    for (const [i, [a, r]] of boxes.entries()) for (const [b, s] of boxes.slice(i + 1))
      if (r.width && s.width && Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1) out.push(a + b);
    const bar = document.querySelector('#combat').getBoundingClientRect();
    if (bar.right > innerWidth || bar.bottom > innerHeight) out.push('outside');
    return out;
  });
  assert.deepEqual(over, [], label);
};

// The keys drive on, Space shoots only while the weapon is out, and it goes in again.
async function keys() {
  const page = await open();
  await page.waitForFunction(() => /Shift/.test(document.querySelector('#notice').innerText));
  await page.keyboard.down('w');
  await page.waitForFunction(() => game().car.v > 7);
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => game().p.window && !document.querySelector('#combat').hidden && !document.querySelector('#reticle').hidden);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => game().cam.yaw > 0.7);
  await page.keyboard.up('ArrowRight');
  let now = await state(page);
  assert(Math.abs(now.z - 3.4) < 1.2, 'the arrows aim and do not steer');
  const { clip, v } = now;
  await page.keyboard.press('Space');
  await page.waitForFunction((n) => game().p.ammo.pistol.clip < n, clip);
  now = await state(page);
  assert(now.v >= v - 0.5, 'Space is no brake now');
  await clear(page, 'third person');
  // The aim stays on the target while the car turns.
  const world = await page.evaluate(() => game().cam.steady);
  await page.keyboard.down('d');
  await page.waitForTimeout(350);
  await page.keyboard.up('d');
  now = await page.evaluate(() => ({ steady: game().cam.steady, a: game().car.a, yaw: game().cam.yaw }));
  assert(Math.abs(now.steady - world) < 1e-6 && now.a > 0.03 && now.yaw < world - 0.02, JSON.stringify(now));
  await page.evaluate(() => Object.assign(game().car, { z: 3.4, a: 0 }));
  await page.keyboard.up('Shift');
  await page.waitForFunction(() => !game().cam.wheel && !game().p.window && document.querySelector('#combat').hidden && Math.abs(game().cam.yaw) < 0.05);
  const left = (await state(page)).clip;
  await page.keyboard.down('Space');
  await page.waitForFunction((v) => game().car.v < v - 2, (await state(page)).v);
  await page.keyboard.up('Space');
  assert.equal((await state(page)).clip, left, 'Space is the brake again');
  await page.keyboard.up('w');
  // The right button does the same, with the left one on the trigger.
  await page.mouse.move(480, 300);
  await page.mouse.down({ button: 'right' });
  await page.waitForFunction(() => game().p.window);
  const from = await state(page);
  await page.mouse.move(560, 300, { steps: 6 });
  await page.waitForFunction((y) => game().cam.yaw > y + 0.05, from.yaw);
  await page.mouse.down();
  await page.waitForFunction((n) => game().p.ammo.pistol.clip < n, left);
  await page.mouse.up();
  // The wheel changes the weapon and R reloads, all with the arm out.
  if (await page.evaluate(() => game().mouse.on)) {
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => game().p.pocket === 'machineGun');
    await page.waitForFunction(() => /Metralhadora/i.test(document.querySelector('#ammo').innerText));
    await page.mouse.down();
    await page.waitForFunction(() => game().p.ammo.machineGun.clip < 27);
    await page.mouse.up();
  }
  await page.keyboard.press('r');
  await page.waitForFunction(() => game().p.reload);
  await page.mouse.up({ button: 'right' });
  await page.waitForFunction(() => !game().cam.wheel && Math.abs(game().cam.yaw) < 0.05);
  // Without a weapon for a window there is nothing to put out.
  await page.evaluate(() => { const { p } = game(); p.owned = p.owned.filter((k) => k !== 'pistol' && k !== 'machineGun'); delete p.pocket; });
  await page.keyboard.down('Shift');
  await page.waitForTimeout(300);
  assert(!(await page.evaluate(() => game().cam.wheel || game().p.window)));
  await page.close();
}

// Both views, three languages, and the officer who shoots back.
async function views() {
  await Promise.all([['pt', 960, 640, false], ['en', 1280, 720, true], ['ja', 960, 640, true]].map(async ([lang, width, height, first]) => {
    const page = await open({ lang, width, height, first });
    await page.keyboard.down('Shift');
    await page.waitForFunction(() => game().p.window && game().cam.reticle);
    await page.waitForTimeout(500);
    const sight = await page.evaluate(() => game().cam.reticle);
    assert(Math.abs(sight.x - 0.5) < 0.08 && Math.abs(sight.y - 0.47) < 0.1, JSON.stringify(sight));
    await clear(page, lang + ' ' + (first ? 'first' : 'third'));
    await snap(page, `${lang}-${first ? 'first' : 'third'}`);
    const words = await page.evaluate(async (i) => { const { strings } = await import('./strings.js'); return [strings.wheelHelp, strings.wheelTip].map((s) => s[i]); }, ['en', 'pt', 'ja'].indexOf(lang));
    assert(words.every((s) => s?.includes('Shift')));
    if (!first) {
      // On the move, or they would get out and shoot from the street.
      await page.keyboard.down('w');
      await page.waitForFunction(() => game().car.v > 9);
      await page.evaluate(async () => {
        const { w, p, car } = game(), { vehicle } = await import('./core.js'), { report } = await import('./police.js'), { height } = await import('./world.js');
        report(w, p, p, false, false);
        Object.assign(p.pursuit, { want: 1, came: true, firedAt: w.tick });
        w.cars.push({ ...vehicle('u0', 'car', car.x - 20, 3.4, 0), y: height(car.x - 20, 3.4), floor: 'G', police: p.id, service: 2, cops: 2, slot: 0, v: car.v, reserve: true });
      });
      await page.waitForFunction(() => game().w.shots?.some((s) => s.by === 'u0'), null, { polling: 30, timeout: 15000 });
      await snap(page, 'officer');
    }
    await page.close();
  }));
}

// Every car: the arm where the window is, the driver in the right seat, the same
// height of the glass as in the model.
async function seats() {
  const page = await open();
  const wrong = await page.evaluate(async () => {
    const m = await import('./models.js'), { ownSide, belts, sillOf } = await import('./drive-by.js'), { isCar, isHeavy } = await import('./drivetrain.js');
    const types = Object.keys(belts), out = [];
    for (const type of types) {
      const c = { type, id: 'x' };
      if (!isCar(c) || isHeavy(c)) out.push(type + ' is no car');
      if (Math.abs(m.beltHeight(type) + 0.14 - sillOf(c)) > 0.002) out.push(type + ' sill');
      if (Math.sign(m.seatPlan(type, true).z) !== ownSide(c)) out.push(type + ' side');
    }
    return types.length > 30 ? out : ['too few'];
  });
  assert.deepEqual(wrong, []);
  await page.close();
}

// Noa covers from the other window: both shoot, neither waits for the other, and
// nobody shoots across her.
async function noa() {
  const page = await open({ query: '?drill=1' });
  await page.waitForFunction(() => game().w.drill === 'guard' && game().car && game().cam.guard);
  await page.evaluate(() => {
    const { w } = game();
    window.fired = { own: 0, hers: 0, seen: w.tick, blocked: 0 };
    window.follow = setInterval(() => {
      const { w, p, cam, car } = game();
      if (!car) return;
      for (const s of w.shots ?? []) if (s.tick > fired.seen) s.companion ? fired.hers++ : s.by === p.id && fired.own++;
      fired.seen = w.tick;
      // Backwards, over the window of the driver.
      if (cam.wheel && !window.left) cam.steady = car.a + 2.7;
      if (p.window?.blocked) fired.blocked++;
      car.damage = 0;
      // Slow enough for the patrol cars to stay in reach of her.
      car.v = Math.min(car.v, 12);
    }, 15);
  });
  await page.keyboard.down('w');
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => game().p.window && !game().p.window.blocked);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => fired.own > 5 && fired.hers > 1, null, { timeout: 25000 });
  await snap(page, 'noa');
  await page.keyboard.up('Space');
  assert.equal(await page.evaluate(() => fired.blocked), 0);
  await page.evaluate(() => { window.left = 1; const { cam, car } = game(); cam.steady = car.a - 1.6; });
  await page.waitForFunction(() => game().p.window?.blocked && document.querySelector('#reticle').classList.contains('blocked'));
  await page.close();
}

// A menu, Esc and leaving the window end it, and nothing stays pressed.
async function menus() {
  const page = await open();
  const out = () => page.waitForFunction(() => game().p.window && game().cam.wheel);
  const back = () => page.waitForFunction(() => !game().p.window && !game().cam.wheel);
  await page.keyboard.down('Shift');
  await out();
  await page.keyboard.press('F1');
  await page.waitForFunction(() => document.querySelector('dialog[open]'));
  assert.match(await page.locator('dialog[open]').first().innerText(), /WASD continua dirigindo/);
  // The city stands still behind the menu, so the arm goes in afterwards.
  await page.waitForFunction(() => !game().cam.wheel);
  await page.keyboard.up('Shift');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await back();
  await page.keyboard.down('Shift');
  await out();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await back();
  await page.keyboard.up('Shift');
  // The lane assist steers while the hands are busy.
  await page.keyboard.press('3');
  await page.keyboard.down('w');
  await page.waitForFunction(() => game().car.v > 8);
  await page.keyboard.down('Shift');
  await out();
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowLeft');
  const { z } = await state(page);
  assert(Math.abs(z - 3.4) < 1.5, 'still in the lane: ' + z);
  // Getting out: the weapon is in the hand again, and the arm is gone.
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await page.evaluate(() => { game().car.v = 0; });
  await page.keyboard.press('f');
  await page.waitForFunction(() => !game().car && game().p.weapon === 'pistol' && !game().p.window && !game().cam.wheel);
  await page.close();
}

const all = { keys, views, seats, noa, menus };
for (const [name, run] of Object.entries(all)) if (!only || only === name) await run();
await browser.close();
assert.deepEqual(errors, []);
console.log('drive-by ui ok');
