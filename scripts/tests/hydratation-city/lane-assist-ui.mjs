// The lane assistant in the game itself: the key, the button, the
// settings, and a drive around bends with only the accelerator pressed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const prefs = 'vc.hydratationCity.prefs.v1';
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/lane-' + name + '.png' });
  };
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    const hook = '\nwindow.game = () => ({ w, p, lane, settings, pilot });';
    await route.fulfill({ response, body: (await response.text()) + hook });
  });
  await page.addInitScript((key) => {
    localStorage.getItem('app_lang') || localStorage.setItem('app_lang', 'pt');
    localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify({ quality: 'low', sound: false }));
  }, prefs);
  const open = async () => {
    await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
    await page.waitForFunction(() => window.game?.().w && document.getElementById('backpack')?.textContent, null, { timeout: 25000 });
    await page.evaluate(async () => {
      const core = await import('./core.js'), { height, paths, point } = await import('./world.js');
      window.drive = (type, x, z, a, floor = 'G', y = height(x, z), v = 0) => {
        const { w, p } = game();
        w.people = [];
        w.cars = []; delete w.market;
        const c = Object.assign(core.vehicle('mine', type, x, z, a), { driver: p.id, owner: p.id, fast: true, floor, y, v });
        w.cars.push(c);
        Object.assign(p, { x, z, y, a, floor });
        window.car = c;
      };
      window.ring = (type, id, s, off, v) => {
        const path = paths.find((q) => q.id === id), q = point(path, s);
        drive(type, q.x - Math.sin(q.a) * off, q.z + Math.cos(q.a) * off, q.a, id, q.y, v);
      };
    });
  };
  await open();
  const button = page.locator('#lane'), saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).laneAssist, prefs);

  // Only at the wheel, off until the driver asks for it.
  assert(await button.isHidden(), 'nothing on foot');
  await page.evaluate(() => drive('car', -380, -1.7, 0));
  await button.waitFor();
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
  assert.equal((await button.innerText()).replace(/\s+/g, ' ').trim(), '3 Faixa');
  await page.keyboard.press('3');
  await page.locator('#notice').filter({ hasText: 'Assistente de faixa · ligado' }).waitFor();
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  assert.equal(await saved(), true);
  assert(!/keeping/.test(await button.getAttribute('class') || ''), 'nothing to keep while it stands still');
  // Green says it is on, also at a standstill, and only that: not the pointer
  // over it, nor a finger that has just left it.
  const green = 'rgb(0, 116, 101)', colour = () => button.evaluate((o) => getComputedStyle(o).backgroundColor);
  assert.equal(await colour(), green, 'lit while it stands still');
  await snap('on');
  const plain = await page.locator('#view').evaluate((o) => getComputedStyle(o).backgroundColor);
  for (let i = 0; i < 6; i++) {
    await button.click();
    const on = i % 2 === 1;
    // At once, with the pointer still there, and the same after the screen has been drawn again.
    for (const wait of [0, 260]) {
      await page.waitForTimeout(wait);
      assert.deepEqual([await colour(), await button.getAttribute('aria-pressed'), await saved()], [on ? green : plain, String(on), on], 'click ' + i);
    }
    assert(await page.evaluate(() => document.activeElement.id !== 'lane'), 'the keys go to the game');
    if (!i) await snap('off');
  }
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  assert.equal(await saved(), true, 'neither the handbrake nor Enter touches it');
  await page.mouse.move(480, 400);
  assert.equal(await colour(), green);

  // One key from here on: away, along the avenue, straight as an arrow.
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => car.x > -335, null, { timeout: 30000 });
  await page.waitForFunction(() => document.getElementById('lane').classList.contains('keeping'));
  await snap('avenue');
  assert(await page.evaluate(() => Math.abs(car.z + 1.7) < 0.1), 'in its lane');
  // The driver changes lane, and it stays in the new one.
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => car.a > 0.1 || car.z > 0, null, { polling: 5 });
  assert(await page.evaluate(() => !game().lane.lane), 'the driver has the wheel');
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const off = Math.min(Math.abs(car.z - 1.7), Math.abs(car.z - 5));
    return game().lane.lane && off < 0.15 && Math.abs(car.a) < 0.02;
  }, null, { timeout: 20000 });

  // Around the bends of the inner ring, at a pace they allow.
  await page.evaluate(() => ring('car', 'I', 700, 2.7, 20));
  const bend = await page.evaluate(async () => {
    const from = car.a;
    let worst = 0;
    for (let i = 0; i < 900 && Math.abs(car.a - from) < 0.75; i++) {
      await new Promise(requestAnimationFrame);
      car.v = Math.min(car.v, 26);
      if (i > 20) worst = Math.max(worst, Math.abs(game().lane.gap));
    }
    return { turned: Math.abs(car.a - from), worst, damage: car.damage, floor: car.floor };
  });
  assert(bend.turned > 0.7 && bend.worst < 0.6 && !bend.damage && bend.floor === 'I', JSON.stringify(bend));
  await snap('ring');
  // Flat out with turbo and nitro around an empty ring: it never slows down and
  // meets no rail. Then the driver steers into a bend too, and stays in the lane.
  await page.evaluate(() => {
    ring('lamborghini', 'I', 700, 2.7, 134);
    Object.assign(car, { mods: { turbo: true, nitro: true }, nitroUntil: Infinity });
  });
  const flat = await page.evaluate(async () => {
    const r = { slowest: Infinity, worst: 0, turned: 0, metres: 0, lost: 0 };
    let { a, x, z } = car;
    for (let from = performance.now(); performance.now() - from < 14000; ) {
      await new Promise(requestAnimationFrame);
      r.slowest = Math.min(r.slowest, car.v * 3.6);
      r.worst = Math.max(r.worst, Math.abs(game().lane.gap));
      r.turned += Math.abs(Math.atan2(Math.sin(car.a - a), Math.cos(car.a - a)));
      r.metres += Math.hypot(car.x - x, car.z - z);
      r.lost += !game().lane.lane;
      ({ a, x, z } = car);
    }
    return { ...r, damage: car.damage, floor: car.floor, end: car.v * 3.6, yaw: car.a };
  });
  await snap('fast');
  assert(flat.slowest > 470 && flat.end > 485 && flat.worst < 0.4 && !flat.damage && !flat.lost && flat.turned > 3, JSON.stringify(flat));
  await page.evaluate(() => ring('ferrari', 'I', 700, 2.7, 48));
  const start = await page.evaluate(() => car.a);
  await page.waitForFunction((a) => Math.abs(car.a - a) > 0.12, start, { timeout: 15000 });
  const side = (await page.evaluate((a) => car.a > a, start)) ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(side);
  const pressed = await page.evaluate(async () => {
    const from = car.a, d = game().lane.lane.d;
    let lost = 0;
    for (let i = 0; i < 600 && Math.abs(car.a - from) < 0.5; i++) {
      await new Promise(requestAnimationFrame);
      if (!game().lane.lane) lost++;
    }
    return { lost, same: game().lane.lane?.d === d, damage: car.damage, turned: Math.abs(car.a - from), floor: car.floor };
  });
  await page.keyboard.up(side);
  assert(pressed.turned > 0.4 && !pressed.lost && pressed.same && !pressed.damage && pressed.floor === 'I', JSON.stringify(pressed));

  // A short press at the crossing takes the street on that side.
  await page.evaluate(() => (game().lane.release(), drive('car', -238, -1.7, 0, 'G', undefined, 9)));
  await page.waitForFunction(() => car.x > -214, null, { polling: 5, timeout: 20000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => game().lane.lane?.plan, null, { polling: 5, timeout: 5000 });
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => Math.abs(car.a - Math.PI / 2) < 0.03 && Math.abs(car.x + 198) < 0.3, null, { timeout: 20000 });
  assert(await page.evaluate(() => !car.damage && !!game().lane.lane), 'straight in the next street');
  await snap('turned');
  await page.keyboard.up('ArrowUp');

  // Off again: the same car goes straight on where the road bends.
  await page.evaluate(() => ring('car', 'I', 700, 2.7, 20));
  await button.click();
  await page.locator('#notice').filter({ hasText: 'Assistente de faixa · desligado' }).waitFor();
  assert.equal(await saved(), false);
  await page.waitForFunction(() => !game().lane.lane);
  const before = await page.evaluate(() => car.a);
  await page.waitForTimeout(700);
  assert(await page.evaluate((a) => car.damage || Math.abs(car.a - a) < 0.02, before), 'nobody steers');

  // The key next to the gears is only there once, with the menus open too, and
  // the settings have the same choice.
  await page.evaluate(() => drive('boxTruck', -380, -1.7, 0));
  const keys = (scope) => page.locator(scope + ' [data-shortcut]:visible').evaluateAll((all) => all.map((o) => o.dataset.shortcut));
  const once = (all) => assert.equal(new Set(all).size, all.length, 'no key twice: ' + all);
  await page.keyboard.press('o');
  await page.locator('#action-options button').first().waitFor();
  once([...(await keys('header')), ...(await keys('#panels'))]);
  await page.keyboard.press('3');
  assert.equal(await saved(), true, 'with the menu open');
  await page.keyboard.press('z');
  assert.equal(await saved(), true, 'Z is still the cinematic view');
  await page.keyboard.press('z');
  await page.keyboard.press('o');
  await page.keyboard.press('k');
  const box = page.locator('#hc-laneAssist');
  assert(await box.isChecked());
  await snap('settings');
  once(await keys('#modal'));
  await page.keyboard.press('z');
  assert(!(await box.isChecked()));
  await box.check();
  assert.equal(await saved(), true, 'from the settings');
  await page.keyboard.press('Escape');

  // The electric autopilot has the wheel while it is on, and gives it back.
  await page.evaluate(() => drive('tesla', -380, -1.7, 0, 'G', undefined, 9));
  await page.waitForFunction(() => game().lane.lane);
  await page.evaluate(() => game().pilot.start(car, { x: 180, z: 6, floor: 'G' }));
  if (await page.evaluate(() => game().pilot.active)) {
    await page.waitForFunction(() => !game().lane.lane);
    await page.evaluate(() => game().pilot.cancel());
    await page.waitForFunction(() => game().lane.lane || Math.abs(car.v) < 2.2);
  }
  // A motorcycle has no assistant.
  await page.evaluate(() => drive('moto', -380, -1.7, 0));
  await page.waitForFunction(() => document.getElementById('lane').hidden);

  // It is remembered, and it speaks the three languages.
  for (const [language, label, help] of [['en', 'Lane', 'Every car, van, bus'], ['ja', '車線', '車線維持アシスト']]) {
    await page.evaluate((l) => localStorage.setItem('app_lang', l), language);
    await open();
    await page.evaluate(() => drive('car', -380, -1.7, 0));
    await button.waitFor();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await button.locator('span').innerText(), label);
    await page.click('#help');
    await page.locator('#content p').filter({ hasText: help }).first().waitFor();
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors, []);
  console.log('lane-assist-ui ok');
} finally {
  await browser.close();
}
