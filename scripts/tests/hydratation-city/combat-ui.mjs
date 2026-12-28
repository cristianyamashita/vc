// The mouse that aims by itself, reloads, the panel with the rounds, the views out of
// the window and both exercises with Noa. Needs a server, VC_URL or port 8914.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] });
const errors = [];
const snapTo = process.env.HC_SHOTS;
async function open({ width = 1100, height = 640, lang = 'pt', prefs = {}, query = '' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(+(process.env.HC_WAIT ?? 30000));
  page.on('pageerror', (e) => { errors.push(e.message); console.error(e.stack); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0, 300)); } });
  await page.addInitScript(([lang, prefs]) => {
    localStorage.setItem('app_lang', lang);
    if (!localStorage.getItem('vc.hydratationCity.prefs.v1')) localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'balanced', characterSeen: true, tour: { met: true, hidden: true }, ...prefs }));
  }, [lang, prefs]);
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() +
      '\nwindow.game = () => ({ w, p, cam, pair, pilot, guide, mouse, drill, solo, settings, yaw, act, car: driver(w, p) });' });
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/' + query);
  await page.waitForSelector('#time:not(:empty)');
  await page.waitForFunction(() => !document.querySelector('#loading')?.checkVisibility?.());
  return page;
}
const box = (page, id) => page.evaluate((id) => {
  const e = document.querySelector(id);
  if (!e?.checkVisibility()) return null;
  const { x, y, width, height } = e.getBoundingClientRect();
  return { x, y, width, height };
}, id);
const apart = (a, b) => a.x >= b.x + b.width - 0.5 || b.x >= a.x + a.width - 0.5 || a.y >= b.y + b.height - 0.5 || b.y >= a.y + a.height - 0.5;
async function clear(page, label) {
  const panel = await box(page, '#combat');
  assert(panel, label);
  const size = page.viewportSize();
  assert(panel.x >= 0 && panel.y >= 0 && panel.x + panel.width <= size.width + 1 && panel.y + panel.height <= size.height + 1, `${label}: off the screen ${JSON.stringify(panel)}`);
  for (const other of ['#speed', '#radar', '#status', '#clock', '#menu', '#explore', '#missions']) {
    const b = await box(page, other);
    if (b && b.width) assert(apart(panel, b), `${label}: the weapon panel covers ${other} ${JSON.stringify([panel, b])}`);
  }
}

// On foot with the mouse: capture, both axes, speed, inversion, R, N, Esc and menus.
async function foot() {
  const page = await open();
  await page.evaluate(async () => {
    const { w, p } = game(), { pose } = await import('./core.js');
    Object.assign(p, pose(-240, -9, 0), { owned: ['pistol', 'machineGun'], weapon: 'pistol', cash: 5000 });
    w.people = []; w.cars = []; w.hour = 12;
  });
  await page.waitForSelector('#ammo');
  await page.waitForSelector('#ammo small:not([hidden])');
  await page.mouse.move(500, 330);
  await page.mouse.click(500, 330);
  await page.waitForFunction(() => game().mouse.on);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => game().p.ammo.pistol?.clip ?? 15), 15, 'the first click only brings the mouse in');
  assert(await page.locator('#ammo small').isHidden());
  const turnBy = async (dx, dy) => {
    // The simulation takes the turn in its next step.
    const now = async () => {
      await page.waitForTimeout(90);
      return page.evaluate(() => [game().p.a, game().cam.pitch]);
    };
    await page.mouse.move(500, 330);
    const from = await now();
    await page.mouse.move(500 + dx, 330 + dy);
    const to = await now();
    return [((to[0] - from[0] + 9 * Math.PI) % (2 * Math.PI)) - Math.PI, to[1] - from[1]];
  };
  let [dx, dy] = await turnBy(100, 50);
  assert(Math.abs(dx - 0.22) < 0.002 && Math.abs(dy + 0.11) < 0.002, `at once and in proportion: ${dx} ${dy}`);
  await page.evaluate(() => Object.assign(game().settings, { aimSpeed: 2, invertAim: true }));
  [dx, dy] = await turnBy(100, 50);
  assert(Math.abs(dx - 0.44) < 0.003 && Math.abs(dy - 0.22) < 0.003, `twice as fast and inverted: ${dx} ${dy}`);
  await page.evaluate(() => { Object.assign(game().settings, { aimSpeed: 1, invertAim: false }); game().cam.pitch = 0; });
  // More than a full turn, far beyond the edge of the window.
  let turned = 0;
  for (let i = 0; i < 9; i++) turned += (await turnBy(400, 0))[0];
  assert(turned > 2 * Math.PI, 'no edge');
  await page.mouse.down();
  await page.waitForFunction(() => game().p.ammo.pistol?.clip <= 12);
  await page.mouse.up();
  assert(/PISTOLA/i.test(await page.locator('#ammo').innerText()));
  await page.keyboard.press('r');
  await page.waitForFunction(() => game().p.reload);
  await page.waitForFunction(() => document.querySelector('#ammo').classList.contains('changing') && /\d+%/.test(document.querySelector('#ammo').textContent));
  await page.waitForFunction(() => !game().p.reload && game().p.ammo.pistol.clip === 15);
  await page.evaluate(() => (game().cam.pitch = 0.5));
  await page.keyboard.press('n');
  assert(Math.abs(await page.evaluate(() => game().cam.pitch)) < 0.02, 'N levels the view');
  // The wheel takes the next weapon.
  await page.mouse.wheel(0, 120);
  await page.waitForFunction(() => game().p.weapon === 'machineGun');
  await clear(page, 'on foot');
  // A menu lets go of the mouse, and closing it takes it back.
  await page.keyboard.press(',');
  await page.waitForFunction(() => !game().mouse.on);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game().mouse.on);
  // With the right button down when the mouse leaves, the sight comes down.
  await page.mouse.down({ button: 'right' });
  await page.waitForFunction(() => game().cam.zoom);
  await page.evaluate(() => document.exitPointerLock());
  await page.waitForFunction(() => !game().mouse.on && !game().cam.zoom);
  await page.mouse.up({ button: 'right' });
  // In the settings, and kept.
  await page.keyboard.press('k');
  await page.waitForSelector('#content .slider');
  if (snapTo) await page.screenshot({ path: snapTo + '/combat-settings.png' });
  await page.locator('#content .slider input').first().evaluate((e) => { e.value = 1.5; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('vc.hydratationCity.prefs.v1')).aimSpeed), 1.5);
  // Without the free mouse, dragging and clicking work as before.
  await page.evaluate(() => (game().settings.mouseAim = false));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const rounds = await page.evaluate(() => game().p.ammo.machineGun?.clip ?? 30);
  await page.mouse.click(500, 330);
  await page.waitForFunction((n) => (game().p.ammo.machineGun?.clip ?? 30) < n, rounds);
  assert(!(await page.evaluate(() => game().mouse.on)));
  console.log('PASS free mouse, speed, inversion, full turns, reload, wheel, menus, settings and dragging');
}

// Beside Noa: both views, reload, holding the aim while the car turns, H and Esc.
async function window_() {
  const page = await open({ query: '?drill=2' });
  await page.waitForFunction(() => game().drill?.kind === 'escape' && game().cam.gunner && game().pilot.fleeing);
  await page.waitForFunction(() => game().car.v > 14);
  await clear(page, 'beside Noa');
  if (!(await page.evaluate(() => game().mouse.on))) await page.mouse.click(500, 330);
  await page.waitForFunction(() => game().mouse.on);
  await page.mouse.move(500, 330);
  await page.mouse.move(100, 330);
  assert(await page.evaluate(() => Math.abs(game().cam.yaw) > 0.6), 'the view turns with the mouse alone');
  await page.mouse.down();
  await page.waitForFunction(() => game().p.ammo.shared?.clip <= 12);
  const steady = await page.evaluate(async () => {
    const g = game(), at = () => g.car.a + g.cam.yaw, from = at();
    let most = 0;
    for (let i = 0; i < 20; i++) { await new Promise(requestAnimationFrame); most = Math.max(most, Math.abs(at() - from)); }
    return most;
  });
  assert(steady < 0.03, 'the aim stays on the target ' + steady);
  await page.mouse.up();
  if (snapTo) await page.screenshot({ path: snapTo + '/combat-window.png' });
  await page.keyboard.press('r');
  await page.waitForFunction(() => game().p.reload?.inCar);
  await page.keyboard.press('c');
  await page.waitForFunction(() => game().cam.shoulder);
  await page.waitForTimeout(700);
  if (snapTo) await page.screenshot({ path: snapTo + '/combat-outside.png' });
  await page.waitForFunction(() => !game().p.reload && game().p.ammo.shared.clip === 15);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => game().p.ammo.shared.clip === 14);
  await page.keyboard.press('c');
  await page.waitForFunction(() => !game().cam.shoulder);
  // The police gone, she drives on calmly, and the result appears.
  await page.keyboard.press('h');
  await page.waitForFunction(() => !game().cam.gunner && !game().pilot.active && !game().mouse.on);
  await page.evaluate(() => delete game().p.pursuit);
  await page.waitForSelector('#drill-result');
  if (snapTo) await page.screenshot({ path: snapTo + '/combat-result.png' });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game().w === game().solo && !game().drill);
  console.log('PASS window seat, steady aim, reload in both views, taking the wheel and the result');
}

// Noa covers: she leans out, reloads by herself and goes back in. Nothing is saved.
async function guard() {
  const page = await open({ lang: 'en', width: 960, height: 640 });
  const before = await page.evaluate(() => { const q = game().solo.players.local; return [q.x, q.z, q.cash]; });
  await page.keyboard.press(';');
  await page.click('#duoTraining');
  await page.click('#drill-guard');
  await page.waitForFunction(() => game().drill?.kind === 'guard' && game().cam.guard && game().p.pursuit);
  await page.evaluate(() => {
    (function hold() {
      const g = game(), c = g.car;
      if (window.calm || !c || !g.drill) return;
      c.v = 9; c.a = 0; c.z = window.z0 ??= c.z; c.damage = 0; g.p.damage = 0;
      // The same crew every time, whatever happens to it.
      const unit = (window.unit ??= g.w.cars.find((o) => o.police === g.p.id));
      for (const o of g.w.cars) if (o !== unit && o.police === g.p.id) o.x = c.x - 300;
      Object.assign(unit, { police: g.p.id, cops: 2, down: false, x: c.x - 13, z: c.z, a: 0, v: 9, damage: Math.min(unit.damage || 0, 0.4) });
      delete unit.slain;
      requestAnimationFrame(hold);
    })();
  });
  await page.waitForFunction(() => game().cam.cover?.out);
  await page.waitForFunction(() => game().w.shots?.some((s) => s.companion));
  await page.waitForFunction(() => game().cam.cover?.reload);
  await page.waitForFunction(() => !game().cam.cover?.reload && game().pair.clip > 10);
  await page.evaluate(() => { window.calm = true; const g = game(); for (const o of g.w.cars) if (o.police) { delete o.police; o.x += 900; } g.p.pursuit = { ...g.p.pursuit, nearest: 400 }; });
  await page.waitForFunction(() => !game().cam.cover?.out);
  await page.waitForFunction(() => !game().cam.cover);
  await page.waitForSelector('#drill-result', { timeout: 20000 }).catch(() => {});
  if (await page.evaluate(() => !document.querySelector('#drill-result'))) await page.keyboard.press(';').then(() => page.click('#drillLeave'));
  else await page.keyboard.press('3');
  await page.waitForFunction(() => game().w === game().solo);
  assert.deepEqual(await page.evaluate(() => { const q = game().solo.players.local; return [q.x, q.z, q.cash]; }), before);
  console.log('PASS cover from the window, reload by herself, back inside, saved game untouched');
}

// The window of the desktop shell and a large screen, in three languages: nothing on top of another.
async function sizes() {
  for (const [lang, width, height] of [['pt', 960, 600], ['ja', 960, 640], ['en', 1680, 940]]) {
    const page = await open({ lang, width, height, query: '?drill=2' });
    await page.waitForFunction(() => game().cam.gunner && document.querySelector('#ammo')?.checkVisibility());
    await page.waitForTimeout(400);
    if (snapTo) await page.screenshot({ path: `${snapTo}/combat-${lang}-${width}.png` });
    await clear(page, `${lang} ${width}x${height}`);
    await page.context().close();
  }
  console.log('PASS small window, large screen and three languages');
}
const parts = { foot, window: window_, guard, sizes };
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts);
try {
  for (const name of wanted) await parts[name]();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
