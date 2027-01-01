// Whoever goes along is in the replay too: on foot, on the seat beside the player,
// out of the window on cover, at the wheel with the player at the window, and behind
// them on a motorcycle and a jet ski.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(60000);
  const errors = [];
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
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam, pair, pilot, guide, replay, photo, recorder, car: driver(w, p) });' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const hook = '    dome.position.copy(camera.position);';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, hook + '\n    window.actors = actors; window.drawn = [w, p, cam];') });
  });
  const key = (k) => page.keyboard.press(k);
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/replay-noa-${name}.png` });
  };
  const settle = () => page.evaluate(() => new Promise((done) => {
    let left = 6;
    const next = () => (--left ? requestAnimationFrame(next) : done());
    next();
  }));
  // The figures of the last picture that belong to the pair, and where they are.
  const figures = () => page.evaluate(() => {
    const [, p, cam] = drawn, out = {};
    for (const [id, g] of actors) {
      const kind = /^(tutor|noa-cover|gunner)/.exec(id)?.[1] ?? (id.startsWith('vehicle:pair-car') ? 'car' : '');
      if (kind) out[kind] = { id, visible: g.visible, tag: !!g.userData.tag?.visible, far: Math.hypot(g.position.x - p.x, g.position.z - p.z), x: g.position.x, z: g.position.z, mate: g.userData.companion?.visible, turn: g.rotation.y };
    }
    return { ...out, replay: !!cam.replay, tick: drawn[0].tick };
  });
  const watch = async (angle = 'behind') => {
    await key(']');
    await page.waitForFunction(() => game().replay.on && drawn[2].replay);
    await key('Space');
    await page.selectOption('#replay-camera', angle);
  };
  // Stands still at the moment with this number of the game. Every time the replay
  // opens, the recording is cut there, which moves the bar by a step.
  const at = async (tick) => {
    let seen;
    for (let i = 0; i < 4 && seen?.tick !== tick; i++) {
      await page.evaluate((tick) => {
        const s = game().replay.state, bar = document.getElementById('replay-time');
        bar.value = Math.floor(s.at) + tick - s.frame.w.tick;
        bar.dispatchEvent(new Event('input'));
      }, tick);
      await settle();
      seen = await figures();
    }
    assert.ok(seen.replay && Math.abs(seen.tick - tick) <= 1, `${seen.tick} instead of ${tick}`);
    return seen;
  };
  const leave = async () => {
    await key('Escape');
    await page.waitForFunction(() => !game().replay.on && !drawn[2].replay);
  };
  const live = () => page.evaluate(() => {
    const { w, cam, guide: { tutor } } = game();
    return { tick: w.tick, x: tutor.x, z: tutor.z, way: tutor.way, yaw: cam.yaw, out: cam.cover?.out };
  });

  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForFunction(() => window.game && document.querySelector('#time')?.textContent);

  // On foot, walking side by side.
  await page.evaluate(async () => {
    const { w, p } = game(), { pose } = await import('./core.js');
    Object.assign(p, pose(-240, 5.2, 0));
    w.people = [];
    w.cars = [];
    w.hour = 12;
    w.rain = 0;
  });
  await page.waitForFunction(() => game().guide.tutor.way === 'foot');
  await page.keyboard.down('w');
  await page.waitForFunction(() => game().p.v > 1);
  await page.waitForTimeout(900);
  const walking = await live();
  await page.waitForTimeout(500);
  await page.keyboard.up('w');
  await page.waitForTimeout(400);
  const resting = await live();
  await watch();
  for (const then of [walking, resting, walking]) {
    const { tutor } = await at(then.tick);
    assert.ok(tutor?.visible, 'on foot she is in the picture');
    assert.ok(Math.hypot(tutor.x - then.x, tutor.z - then.z) < 0.4, `where she was: ${JSON.stringify([tutor, then])}`);
    assert.ok(!tutor.tag, 'without her name, like everybody in a replay');
  }
  await at(walking.tick);
  await snap('foot');
  await leave();
  console.log('PASS on foot');

  // In the car: on the seat, and out of the window when the police come.
  await page.evaluate(async () => {
    const { w, p } = game(), { pose, vehicle } = await import('./core.js');
    Object.assign(p, pose(-240, 3, 0));
    w.cars = [Object.assign(vehicle('pair-car', 'car', -240, 3, 0), { driver: p.id })];
  });
  await page.waitForFunction(() => game().guide.tutor.car === 'pair-car');
  await key(';');
  await key('1');
  await page.waitForFunction(() => game().pair.active);
  await page.waitForTimeout(500);
  const seated = await live();
  await page.waitForTimeout(400);
  await page.evaluate(async () => {
    const { w, p, car } = game(), { vehicle } = await import('./core.js'), { report, enlist } = await import('./police.js');
    const patrol = Object.assign(vehicle('unit', 'car', car.x - 22, car.z, 0), { police: 'beat', cops: 2 });
    w.cars.push(patrol);
    report(w, p, p);
    enlist(w, patrol, p);
  });
  await page.waitForFunction(() => game().cam.cover?.out && game().w.cars.find((c) => c.id === 'unit')?.damage > 0);
  await page.waitForTimeout(300);
  const covering = await live();
  await watch('front');
  let seen = await at(seated.tick);
  await snap('seat');
  assert.ok(seen.car.mate && !seen['noa-cover']?.visible, 'on the seat ' + JSON.stringify(seen));
  seen = await at(covering.tick);
  assert.ok(!seen.car.mate && seen['noa-cover']?.visible, 'out of the window ' + JSON.stringify(seen));
  await snap('cover');
  // A photo of that moment has her too.
  await key('[');
  await page.waitForFunction(() => game().photo.on);
  await settle();
  assert.ok((await figures())['noa-cover']?.visible, 'in the photo');
  await key('Escape');
  await page.waitForFunction(() => !game().photo.on);
  await leave();
  console.log('PASS on the seat and on cover');

  // She drives, and the player is out of the window with a weapon.
  await page.evaluate(async () => {
    const { w, p } = game(), { endPursuit } = await import('./police.js');
    endPursuit(w, p);
    w.cars.length = 1;
    game().pair.stop();
  });
  await key(';');
  await key('2');
  await page.waitForSelector('.map-layout');
  await key('W');
  await page.waitForFunction(() => game().cam.ride && game().car.v > 5);
  const driven = await live();
  await key('g');
  await page.waitForFunction(() => game().cam.gunner);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => game().cam.yaw > 0.6);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(900);
  const shooting = await live();
  await watch('front');
  seen = await at(driven.tick);
  assert.match(seen.car.id, /noa-driving/, 'Noa has the wheel');
  assert.ok(seen.car.mate && !seen.gunner?.visible, 'the player is on the other seat');
  await snap('drives');
  seen = await at(shooting.tick);
  assert.ok(/noa-driving/.test(seen.car.id) && !seen.car.mate && seen.gunner?.visible, 'the player is at the window ' + JSON.stringify(seen));
  await snap('window');
  // Through the eyes of the player the view goes where they aimed.
  await page.selectOption('#replay-camera', 'inside');
  seen = await at(shooting.tick);
  const aim = await page.evaluate(() => { const { a } = drawn[2].outside, car = drawn[0].cars.find((c) => c.id === 'pair-car'); return Math.atan2(Math.sin(a - car.a), Math.cos(a - car.a)); });
  assert.ok(Math.abs(aim - shooting.yaw) < 0.1, `${aim} instead of ${shooting.yaw}`);
  await snap('eyes');
  await leave();
  assert.ok(await page.evaluate(() => game().cam.ride && game().cam.gunner && game().pilot.companion), 'the ride goes on');
  console.log('PASS Noa at the wheel');

  // Behind the player on the motorcycle and on the jet ski.
  await key('h');
  await page.waitForFunction(() => !game().cam.ride);
  await page.evaluate(async () => {
    const { w, p } = game(), { vehicle } = await import('./core.js');
    w.cars = [Object.assign(vehicle('pair-car', 'moto', p.x, p.z, 0), { driver: p.id })];
  });
  await page.waitForFunction(() => game().guide.tutor.way === 'pillion');
  await page.waitForTimeout(400);
  const riding = await live();
  await page.evaluate(async () => {
    const { w, p } = game(), { command } = await import('./core.js'), { marinas } = await import('./harbor.js'), { height } = await import('./world.js');
    w.cars = [];
    Object.assign(p, { x: marinas[0].x, z: marinas[0].z, y: height(marinas[0].x, marinas[0].z), floor: 'G', cash: 1000, wanted: 0, v: 0 });
    if (command(w, p, 'jet') !== 'ok') throw Error('jet');
  });
  await page.waitForFunction(() => game().guide.tutor.way === 'boat');
  await page.waitForTimeout(400);
  const afloat = await live();
  await watch('side');
  await at(riding.tick);
  assert.ok(await page.evaluate(() => [...actors].find(([id]) => id.startsWith('vehicle:pair-car'))[1].userData.pillion), 'on the motorcycle');
  await snap('moto');
  await at(afloat.tick);
  assert.equal(await page.evaluate(() => [...actors].find(([id]) => id.startsWith('craft-' + drawn[1].boat))[1].userData.riders.length), 2, 'on the jet ski');
  await snap('jet');
  await leave();
  console.log('PASS motorcycle and jet ski');

  // Nobody goes along: nobody is shown.
  await page.evaluate(() => game().guide.invite(false));
  await page.waitForFunction(() => game().guide.tutor.way === 'away');
  await page.waitForTimeout(500);
  const alone = await live();
  await watch();
  seen = await at(alone.tick);
  assert.ok(!seen.tutor && !(await page.evaluate(() => game().replay.state.frame.mate)), 'alone');
  await leave();
  assert.deepEqual(errors, []);
  console.log('PASS alone');
} finally {
  await browser.close();
}
