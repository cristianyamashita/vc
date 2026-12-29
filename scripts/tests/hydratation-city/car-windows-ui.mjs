// The window beside a front seat goes down before somebody leans out of it or holds a
// weapon out of it, and up again after that. HC_SHOTS=<dir> keeps pictures.
// Parts, all of them without an argument: bodies, noa, wheel, officer.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.HC_URL ?? 'http://127.0.0.1:8914/game/hydratation-city/', shots = process.env.HC_SHOTS;
const only = process.argv[2], part = (name) => !only || only === name;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'low', characterSeen: true, tour: { met: true, small: true },
    }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam, pair, pilot, guide, car: driver(w, p) });' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text(), hook = '    dome.position.copy(camera.position);';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, hook + '\n    window.actors = actors; window.drawn?.();') });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  const snap = async (name) => shots && page.screenshot({ path: `${shots}/windows-${name}.png` });

  // Every body with doors that have glass has two of these windows, and what is left
  // of the glass is as before: nothing is lost when they are up again, dented or not.
  const bodies = !part('bodies') ? {} : await page.evaluate(async () => {
    const T = await import('three');
    const { automobile } = await import('./models.js'), { carWindows } = await import('./car-windows.js');
    const { bodyDamage } = await import('./damage.js'), { belts, sillOf } = await import('./drive-by.js');
    const out = {};
    // The area of all glass, and how much of it is where a head or an arm goes through.
    // The rain visors of the Pajero are above that.
    const measure = (body, type) => {
      let area = 0, holes = [0, 0];
      const p = [0, 1, 2].map(() => new T.Vector3());
      for (const { isMesh, visible, material, geometry: g } of body.children) {
        if (!isMesh || !visible || material.userData.cityFinish !== 'tint') continue;
        const { start, count } = g.drawRange;
        for (let i = start; i < Math.min(g.index.count, start + count); i += 3) {
          p.forEach((v, k) => v.fromBufferAttribute(g.attributes.position, g.index.getX(i + k)));
          const middle = p[0].clone().add(p[1]).add(p[2]).divideScalar(3), cross = p[1].sub(p[0]).cross(p[2].sub(p[0]));
          area += cross.length() / 2;
          if (Math.abs(cross.z) > 0.55 * cross.length() && Math.abs(middle.z) > 0.45 && middle.x > -0.1 && middle.x < 0.5 && middle.y < sillOf({ type }) + 0.3 && cross.length() > 1e-6) holes[+(middle.z > 0)] += cross.length() / 2;
        }
      }
      return { area, holes };
    };
    for (const type of ['car', ...Object.keys(belts)]) {
      const body = automobile(new T.Group(), 0x336699, 'W-' + type, type), deform = bodyDamage(body), glass = carWindows();
      const move = (left, right, delta = 0) => glass.update(body, { id: 1 }, type, { [-1]: left, 1: right }, delta);
      const steps = { whole: measure(body, type) };
      move(1, 0); steps.left = measure(body, type);
      move(1, 1); steps.both = measure(body, type);
      deform({ front: { depth: 0.4, offset: 0.2 }, roof: { depth: 0.5, offset: 0 } });
      move(0, 0, 9); steps.dented = measure(body, type);
      deform(undefined);
      move(0, 0); steps.shut = measure(body, type);
      out[type] = { ...steps, panes: body.userData.windows.length };
    }
    return out;
  });
  const open = ['dawn', 'willys', 'bmw507'];
  for (const [type, { whole, left, both, dented, shut, panes }] of Object.entries(bodies)) {
    if (open.includes(type)) {
      assert.equal(panes, 0, type + ' has no side windows');
      continue;
    }
    assert.equal(panes, 2, type);
    assert(whole.holes[0] > 0.02 && whole.holes[1] > 0.02, type + ' starts with glass there');
    assert(left.holes[0] === 0 && left.holes[1] > 0.02, type + ': only the left one is down');
    assert.deepEqual(both.holes, [0, 0], type + ': both are down');
    assert(both.area > 0.3 * whole.area, type + ' keeps the rest of its glass');
    assert(dented.holes[0] > 0.01 && dented.holes[1] > 0.01, type + ' has glass after a dent');
    assert(Math.abs(shut.area - whole.area) < 1e-3 * whole.area, `${type}: ${shut.area} instead of ${whole.area}`);
  }
  if (part('bodies')) console.log('PASS', Object.keys(bodies).length, 'bodies');

  // How much glass is left beside both seats of the car in the picture.
  await page.evaluate(() => {
    window.side = (id) => {
      const g = [...actors].find(([k, o]) => k.startsWith('vehicle:' + id + ':') && o.visible)?.[1], out = { [-1]: 1, 1: 1 };
      const at = [0, 1, 2];
      if (!g?.userData.windows) return out;
      for (const s of [-1, 1]) {
        let low = Infinity, high = -Infinity;
        for (const { isMesh, visible, material, geometry: o } of g.children) {
          if (!isMesh || !visible || material.userData.cityFinish !== 'tint') continue;
          for (let i = 0; i < Math.min(o.index.count, o.drawRange.count); i += 3) {
            const [a, b, c] = at.map((k) => o.index.getX(i + k)), { position: p, normal: n } = o.attributes;
            if (Math.abs(n.getZ(a)) < 0.55 || p.getZ(a) * s < 0.45 || Math.max(p.getX(a), p.getX(b), p.getX(c)) < 0.05 || Math.min(p.getX(a), p.getX(b), p.getX(c)) > 0.4) continue;
            for (const v of [a, b, c]) (low = Math.min(low, p.getY(v))), (high = Math.max(high, p.getY(v)));
          }
        }
        out[s] = high > low ? high - low : 0;
      }
      return out;
    };
  });
  const put = (type, first = false) => page.evaluate(async ([type, first]) => {
    const { w, p, cam } = game(), { vehicle, pose } = await import('./core.js');
    delete w.market;
    Object.assign(p, pose(-900, 3, 0));
    w.people = [];
    w.cars = [Object.assign(vehicle('pair-' + type, type, -900, 3, 0), { driver: p.id, owner: p.id })];
    if (!p.owned.includes('pistol')) p.owned.push('pistol');
    p.pocket = 'pistol';
    delete p.weapon;
    Object.assign(w, { hour: 12, hourPaused: true, rain: 0 });
    cam.first = first;
  }, [type, first]);

  // Beside Noa: G goes out and back.
  for (const type of part('noa') ? ['model3', 'mustang'] : []) {
    const id = 'pair-' + type;
    await put(type);
    await page.waitForFunction((id) => game().guide.tutor?.car === id, id);
    // The pilot may still be letting go of the car before.
    await page.waitForFunction(() => {
      const { w, p, cam, car, pair } = game();
      if (!cam.ride) pair.start(w, p, { x: 900, z: 3, floor: 'G', place: 'workshop' });
      return cam.ride && car.v > 3;
    });
    // Every frame: how far out the player is, and how much glass is left.
    await page.evaluate((id) => {
      window.film = [];
      window.drawn = () => {
        const g = [...actors].find(([k]) => k.startsWith('gunner:'))?.[1];
        film.push({ through: g?.visible ? g.userData.leaning.through : 0, ...side(id) });
      };
    }, id);
    await snap(type + '-seat');
    await page.keyboard.press('g');
    if (shots) for (const n of [1, 2, 3]) await snap(`${type}-out-${n}`);
    await page.waitForFunction(() => film.at(-1)?.through === 1);
    await page.evaluate(() => { game().cam.yaw = 2.1; delete game().cam.steady; });
    await page.waitForTimeout(600);
    await snap(type + '-outside');
    const out = await page.evaluate(() => film.splice(0));
    assert(out.some((o) => o.through > 0.9), 'out');
    for (const o of out) if (o.through > 0.6) assert.equal(o[-1], 0, `${type}: no glass around the body, ${JSON.stringify(o)}`);
    assert(out.at(-1)[1] > 0.2, 'the window of Noa stays up');
    await page.keyboard.press('g');
    await page.waitForFunction(() => film.at(-1)?.through === 0 && film.at(-1)?.[-1] > 0.2);
    const back = await page.evaluate(() => film.splice(0));
    for (const o of back) if (o.through > 0.6) assert.equal(o[-1], 0, 'still down on the way in');
    assert(back.some((o) => o.through === 0 && o[-1] > 0.02 && o[-1] < 0.2), 'and it comes up slowly');
    await snap(type + '-back');
    await page.evaluate(() => { window.drawn = null; game().pair.stop(); });
  }
  if (part('noa')) console.log('PASS out of the window with G and back');

  // At the wheel the arm goes out of the own window, in both views.
  for (const [type, first] of part('wheel') ? [['sport', false], ['opala', true]] : []) {
    const id = 'pair-' + type;
    await put(type, first);
    await page.waitForFunction((id) => game().car?.id === id && [...actors.keys()].some((k) => k.startsWith('vehicle:' + id)), id);
    await page.waitForTimeout(400);
    const own = type === 'opala' ? -1 : 1;
    await page.keyboard.down('Shift');
    await page.waitForFunction(() => game().p.window && game().cam.wheel);
    await page.evaluate((own) => { const { cam, car } = game(); cam.steady = car.a + own * 1.4; }, own);
    await page.waitForFunction(([id, own]) => side(id)[own] === 0, [id, own]);
    await page.waitForTimeout(300);
    await snap(type + '-wheel');
    await page.keyboard.up('Shift');
    await page.waitForFunction(([id, own]) => side(id)[own] > 0.2, [id, own]);
  }
  if (part('wheel')) console.log('PASS the arm of the driver');

  // The officer who shoots back from the seat on the left of a patrol car.
  if (part('officer')) {
    await put('sport');
    await page.evaluate(async () => {
      const { w, p } = game(), { vehicle } = await import('./core.js');
      const unit = Object.assign(vehicle('unit', 'car', -900, -5, 0), { police: p.id, cops: 2 });
      w.cars.push(unit);
      window.aim = setInterval(() => {
        Object.assign(unit, { x: -900, z: -5, a: 0, v: 0 });
        unit.gunner = { from: w.tick, next: Infinity, at: w.tick, a: 1.2 };
      }, 10);
    });
    await page.waitForFunction(() => actors.get('gunner:unit')?.userData.leaning?.through === 1 && side('unit')[-1] === 0);
    assert(await page.evaluate(() => side('unit')[1] > 0.2), 'the window of the driver stays up');
    await snap('officer');
    await page.evaluate(() => { clearInterval(aim); const unit = game().w.cars.find((o) => o.id === 'unit'); if (unit) delete unit.gunner; });
    await page.waitForFunction(() => side('unit')[-1] > 0.2);
    console.log('PASS the officer');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
