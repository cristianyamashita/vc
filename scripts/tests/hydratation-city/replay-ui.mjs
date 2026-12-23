// The replay on the screen, with keyboard and mouse and with touch: it opens on
// what just happened, moves through the time, looks from every camera, and the
// recording can be cut, saved with a name, exported, imported and deleted.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
async function visit(phone) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 640 },
    hasTouch: phone, isMobile: phone, serviceWorkers: 'block', acceptDownloads: true,
  });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,photo,replay,recorder,step,occupiedCar,settings});' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const hook = '    dome.position.copy(camera.position);';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, hook + '\n    window.lens = camera; window.actors = actors; window.drawn = [w, p];') });
  });
  const load = async () => {
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)');
  };
  // Real steps of the game, faster than on the screen.
  const drive = (n) =>
    page.evaluate((n) => {
      const { w, p, recorder, step, occupiedCar } = game();
      if (!occupiedCar(w, p)) {
        const car = w.cars.filter((c) => c.type === 'gtr' && !c.ai && !c.driver)[0];
        Object.assign(p, { x: car.x, z: car.z, y: car.y, floor: car.floor });
        car.driver = car.owner = p.id;
      }
      // Whatever stops the car, it backs off and goes on.
      for (let i = 0, back = 0; i < n; i++, back--) {
        if (i > 60 && back < 0 && Math.abs(occupiedCar(w, p).v) < 0.3) back = 50;
        step(w, { local: { go: back > 0 ? -1 : 1, turn: i % 90 < 30 ? 0.4 : -0.1 } });
        recorder.sample(w, p.id, occupiedCar(w, p));
      }
    }, n);
  const state = () =>
    page.evaluate(() => {
      const s = game().replay.state, { x, y, z } = lens.position, [w, p] = drawn;
      const d = lens.getWorldDirection(lens.position.clone()), to = [p.x - x, p.y + 1 - y, p.z - z], far = Math.hypot(...to);
      return {
        on: game().replay.on, at: s.at, ticks: s.ticks, playing: s.playing, speed: s.speed, angle: s.angle, from: s.from, to: s.to,
        tick: w.tick, live: game().w.tick, far, y: y - p.y, aim: (d.x * to[0] + d.y * to[1] + d.z * to[2]) / far, x: p.x, z: p.z, eye: [x, y, z],
      };
    });
  // Some time and some pictures: the camera glides, and a busy computer draws few.
  const settle = async (ms = 300) => {
    await page.waitForTimeout(ms);
    await page.evaluate(() => new Promise((done) => {
      let left = 8;
      const next = () => (--left ? requestAnimationFrame(next) : done());
      next();
    }));
  };
  const shot = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/replay-${name}${phone ? '-phone' : ''}.png` });
  };
  const seek = (t) =>
    page.evaluate((t) => {
      const bar = document.getElementById('replay-time');
      bar.value = t;
      bar.dispatchEvent(new Event('input'));
    }, t);
  await load();
  await drive(1300);
  if (phone) {
    await page.tap('#menu');
    await page.tap('#action-options button[data-shortcut="F8"]');
  } else await page.keyboard.press('F8');
  await page.waitForFunction(() => game().replay.on && window.drawn?.[0].tick < game().w.tick);
  await settle();
  let s = await state();
  assert.ok(s.playing && s.ticks >= 1290 && s.at > s.ticks - 620 && s.at < s.ticks, 'it opens on the last seconds');
  const first = s;
  await settle(700);
  s = await state();
  assert.ok(s.at > first.at, 'the replay runs');
  assert.equal(s.live, first.live, 'the city waits');
  const [width, height] = [page.viewportSize().width, page.viewportSize().height];
  // Only the picture and the controls remain, inside the window.
  for (const id of ['status', 'panels', 'radar', 'use', 'speed']) assert.ok(await page.locator('#' + id).isHidden(), id);
  assert.ok(await page.locator('header').isHidden());
  assert.deepEqual(await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]), [width, height]);
  const outside = await page.evaluate(() => {
    const bar = document.getElementById('replay').getBoundingClientRect();
    return [...document.querySelectorAll('#replay :is(button, select, input)')]
      .filter((o) => {
        const r = o.getBoundingClientRect();
        return r.left < bar.left || r.right > bar.right || r.top < bar.top || r.bottom > bar.bottom || bar.right > innerWidth || bar.bottom > innerHeight;
      })
      .map((o) => o.id);
  });
  assert.deepEqual(outside, []);
  for (const lang of [0, 1, 2])
    assert.deepEqual(await page.evaluate(async (lang) => {
      const { strings } = await import('./strings.js');
      return Object.keys(strings).filter((k) => /^(replay|angle-)/.test(k) && !strings[k][lang]);
    }, lang), []);

  // The bar goes anywhere, and the picture is the one of that moment.
  const press = phone ? (id) => page.tap('#' + id) : null;
  if (phone) await press('replay-play');
  else await page.keyboard.press(' ');
  await seek(300);
  await settle();
  s = await state();
  assert.ok(!s.playing && s.at === 300);
  const early = s.tick, there = s;
  await seek(900);
  await settle();
  s = await state();
  assert.ok(s.tick - early === 600 && Math.hypot(s.x - there.x, s.z - there.z) > 1, `600 steps later: ${s.tick - early}, ${s.x - there.x} and ${s.z - there.z} m`);
  await seek(300);
  await settle();
  s = await state();
  assert.ok(s.tick === early && Math.hypot(s.x - there.x, s.z - there.z) < 1e-6, 'going back shows the same');
  // Every camera shows the player.
  for (const angle of ['behind', 'front', 'side', 'above', 'street', 'around', 'inside', 'free']) {
    if (phone || angle === 'street') await page.selectOption('#replay-camera', angle);
    else await page.keyboard.press(String(1 + ['behind', 'inside', 'front', 'side', 'above', 'street', 'around', 'free'].indexOf(angle)));
    await settle(350);
    s = await state();
    assert.equal(s.angle, angle);
    if (angle === 'inside') assert.ok(s.far < 3, 'inside the car');
    else if (angle !== 'free') assert.ok(s.aim > 0.99 && s.far > 2 && s.far < 75, `${angle} ${s.aim} ${s.far}`);
    if (['above', 'street'].includes(angle)) await shot(angle);
  }
  if (phone) {
    const cdp = await context.newCDPSession(page);
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const stick = await page.locator('#stick').boundingBox(), bar = await page.locator('#replay').boundingBox();
    assert.ok(stick.y + stick.height <= bar.y, 'the stick stays above the bar');
    const from = await state(), x = stick.x + stick.width / 2, y = stick.y + stick.height / 2;
    await touch('touchStart', [x, y]);
    await touch('touchMove', [x, y - 38]);
    await settle(600);
    await touch('touchEnd');
    const moved = await state();
    assert.ok(Math.hypot(...moved.eye.map((n, i) => n - from.eye[i])) > 1, 'the stick flies the camera');
    await page.selectOption('#replay-camera', 'behind');
    await settle();
    const near = (await state()).far;
    await touch('touchStart', [150, 300], [230, 300]);
    await touch('touchMove', [130, 300], [250, 300]);
    await touch('touchMove', [100, 300], [280, 300]);
    await touch('touchEnd');
    await settle();
    assert.ok((await state()).far < near - 1, 'a pinch comes closer');
    await shot('open');
  } else {
    // The free camera flies, and then keeps the player in view.
    const before = await state();
    await page.keyboard.down('e');
    await page.keyboard.down('s');
    await settle(700);
    await page.keyboard.up('s');
    await page.keyboard.up('e');
    s = await state();
    assert.ok(Math.hypot(...s.eye.map((n, i) => n - before.eye[i])) > 2);
    await page.keyboard.press('r');
    await seek(420);
    await settle();
    assert.ok((await state()).aim > 0.999, 'R follows the player');
    // Turn and zoom with the mouse. Beside a wall the camera stays close, so look
    // for a moment with room around the car.
    const tries = [];
    for (const at of [420, 60, 700, 1000, 1250]) {
      await seek(at);
      await page.keyboard.press('1');
      await settle();
      const usual = await state();
      await page.mouse.move(400, 200);
      await page.mouse.down();
      await page.mouse.move(560, 200, { steps: 4 });
      await page.mouse.up();
      await page.mouse.wheel(0, 600);
      await settle();
      s = await state();
      tries.push([at, Math.hypot(s.eye[0] - usual.eye[0], s.eye[2] - usual.eye[2]), s.far - usual.far]);
      if (tries.at(-1)[1] > 2 && tries.at(-1)[2] > 0.5) break;
    }
    assert.ok(tries.at(-1)[1] > 2 && tries.at(-1)[2] > 0.5, 'drag and wheel: ' + JSON.stringify(tries));
    await seek(420);
    // Keys for the time and the speed.
    await page.keyboard.press('ArrowRight');
    assert.equal((await state()).at, 570);
    await page.keyboard.press('Shift+ArrowLeft');
    assert.equal((await state()).at, 0);
    await page.keyboard.press('.');
    assert.equal((await state()).at, 1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.equal((await state()).speed, 0.25);
    await page.keyboard.press(' ');
    await settle(1000);
    s = await state();
    assert.ok(s.at > 4 && s.at < 14, 'slow motion ' + s.at);
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowUp');
    assert.equal((await state()).speed, 4);
    await page.keyboard.press('End');
    await page.waitForFunction(() => !game().replay.state.playing);
    // A photo of a moment, from where the camera is, and back to the replay.
    await seek(500);
    await settle();
    s = await state();
    await page.keyboard.press('F4');
    await page.waitForFunction(() => game().photo.on);
    await settle();
    const still = await state();
    assert.ok(Math.hypot(...still.eye.map((n, i) => n - s.eye[i])) < 0.2, 'the photo starts from the same place');
    const [photo] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    assert.match(photo.suggestedFilename(), /\.jpg$/);
    await page.keyboard.press('Escape');
    await settle();
    assert.ok((await state()).on && (await page.locator('#replay').isVisible()));
  }

  // Cut a piece and keep it with a name.
  await seek(200);
  if (phone) await press('replay-from');
  else await page.keyboard.press('i');
  await seek(800);
  if (phone) await press('replay-to');
  else await page.keyboard.press('o');
  await settle();
  s = await state();
  assert.deepEqual([s.from, s.to], [200, 800]);
  await shot('cut');
  if (phone) await press('replay-save');
  else await page.keyboard.press('Enter');
  const name = page.locator('#content .replay-name input');
  await name.fill('Curva & <b>batida</b>');
  await name.press('Enter');
  await page.waitForFunction(() => !document.getElementById('modal').open);
  if (phone) await press('replay-list');
  else await page.keyboard.press('l');
  const row = page.locator('.replay-row').first();
  await row.waitFor();
  assert.equal(await row.locator('strong').textContent(), 'Curva & <b>batida</b>');
  assert.match(await row.locator('small').textContent(), /0:20/);
  await settle();
  await shot('list');
  assert.ok(await page.evaluate(() => document.getElementById('content').scrollWidth <= document.getElementById('content').clientWidth + 1));
  // Out as a file and in again.
  const [download] = await Promise.all([page.waitForEvent('download'), row.getByRole('button', { name: 'Export' }).click()]);
  assert.equal(download.suggestedFilename(), 'hydratation-city-Curva-b-batida-b.json');
  const text = await readFile(await download.path(), 'utf8'), data = JSON.parse(text);
  assert.deepEqual([data.format, data.version, data.name, data.to - data.from], ['hydratation-city-replay', 1, 'Curva & <b>batida</b>', 600]);
  const file = join(tmpdir(), `hc-replay-${process.pid}-${phone}.json`);
  await writeFile(file, JSON.stringify({ ...data, name: 'From a friend' }));
  await page.setInputFiles('#replay-file', file);
  await page.waitForFunction(() => document.querySelectorAll('.replay-row').length === 2);
  // Files that are something else are refused and change nothing.
  for (const wrong of ['{"a":1}', 'text', JSON.stringify({ ...data, reels: [] })]) {
    await writeFile(file, wrong);
    await page.setInputFiles('#replay-file', file);
    await page.waitForFunction(() => document.querySelector('#content [role=alert]').textContent);
    await page.evaluate(() => (document.querySelector('#content [role=alert]').textContent = ''));
  }
  assert.equal(await page.locator('.replay-row').count(), 2);
  // It passes the checks of the file, but the game has no such place to draw.
  const odd = structuredClone(data);
  for (const reel of odd.reels) for (const c of reel.cars) c[3].dents = { front: 'x'.repeat(9), rear: 4, roof: 7 };
  odd.name = 'Odd';
  odd.reels[0].players.forEach((o) => (o[3].clothes = { top: 5 }));
  await writeFile(file, JSON.stringify(odd));
  await page.setInputFiles('#replay-file', file);
  await page.waitForFunction(() => document.querySelectorAll('.replay-row').length === 3);
  const before = errors.length;
  await page.locator('.replay-row', { hasText: 'Odd' }).locator('button').first().click();
  await settle(900);
  assert.ok(await page.evaluate(() => !document.getElementById('modal').open));
  if (await page.evaluate(() => game().replay.on)) await page.evaluate(() => game().replay.close());
  errors.length = before;
  // The city still draws after that.
  await settle();
  assert.ok(await page.evaluate(() => drawn[0] === game().w), 'back to the game');
  assert.ok(await page.locator('#status').isVisible());

  // Everything is still there after a reload, with the last minutes too.
  const recorded = await page.evaluate(() => game().recorder.ticks);
  await load();
  await page.waitForFunction((n) => game().recorder.ticks >= n, recorded - 5);
  if (phone) {
    await page.tap('#menu');
    await page.tap('#action-options button[data-shortcut="F8"]');
  } else await page.keyboard.press('F8');
  await page.waitForFunction(() => game().replay.on);
  await (phone ? press('replay-list') : page.keyboard.press('l'));
  const friend = page.locator('.replay-row', { hasText: 'From a friend' });
  await friend.locator('button').first().click();
  await page.waitForFunction(() => game().replay.state.ticks === 600);
  await settle();
  s = await state();
  assert.ok(s.playing && s.at < 60 && Math.abs(s.tick - (early - 300 + 200 + s.at)) <= 1, 'the imported piece starts at its own beginning');
  await (phone ? press('replay-list') : page.keyboard.press('l'));
  await friend.getByRole('button', { name: 'Rename' }).click();
  await name.fill('Novo nome');
  await name.press('Enter');
  const renamed = page.locator('.replay-row', { hasText: 'Novo nome' });
  await renamed.waitFor();
  // Deleting asks once more.
  await renamed.getByRole('button', { name: 'Delete' }).click();
  assert.equal(await page.locator('.replay-row').count(), 3);
  await renamed.getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.replay-row').length === 2);
  assert.equal(await page.evaluate(() => new Promise((ok) => {
    const open = indexedDB.open('HydratationCityReplaysDB');
    open.onsuccess = () => (open.result.transaction('tapes').objectStore('tapes').count().onsuccess = (e) => {
      open.result.close();
      ok(e.target.result);
    });
  })), 2);
  // Off means nothing is kept.
  await page.selectOption('#replay-minutes', '0');
  assert.deepEqual(await page.evaluate(() => [game().recorder.ticks, game().settings.replay, JSON.parse(localStorage['vc.hydratationCity.prefs.v1']).replay]), [0, 0, 0]);
  await page.selectOption('#replay-minutes', '15');
  await page.locator('#close').click();
  if (phone) await press('replay-close');
  else await page.keyboard.press('Escape');
  await settle();
  assert.ok(!(await page.evaluate(() => game().replay.on)));
  const after = await page.evaluate(() => game().w.tick);
  await settle();
  assert.ok((await page.evaluate(() => game().w.tick)) > after, 'the game goes on');
  assert.deepEqual(errors.filter((e) => !/Service Worker/i.test(e)), []);
  await context.close();
  console.log('PASS replay ' + (phone ? 'with touch' : 'with keyboard and mouse'));
}
try {
  const results = await Promise.allSettled([visit(false), visit(true)]);
  for (const r of results) if (r.status === 'rejected') throw r.reason;
} finally {
  await browser.close();
}
