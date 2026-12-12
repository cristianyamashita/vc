// Serve page/ at VC_RAIL_URL and install Playwright or set NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_RAIL_URL || 'http://127.0.0.1:8742';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error' && /WebGL|shader/i.test(message.text())) errors.push(message.text());
});
const click = (selector) => page.click(selector);
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.serraRail.v1')).lines[0]);
const ready = () => page.waitForSelector('#loading', { state: 'hidden' });
try {
  await page.goto(base + '/index.html');
  const card = page.locator('#games article[data-card-id="serra-rail"]');
  assert.equal(await card.locator('.row').getAttribute('data-seq'), '#140');
  await page.goto(base + '/' + (await card.locator('a.link').getAttribute('href')));
  await ready();
  assert.equal(await page.textContent('#play span'), 'Iniciar');
  assert.equal(await page.textContent('#difficulty'), 'Fácil');
  assert(
    await page.evaluate(() => document.body.scrollHeight === innerHeight && document.body.scrollWidth === innerWidth)
  );
  assert(
    await page.evaluate(() =>
      [0, 1, 2].every((i) => {
        const layout = Serra.initial(i);
        return (
          Serra.valid(layout.nodes) &&
          Serra.routes(layout).every((r) => r.point(0).distanceTo(r.point(r.length)) < 0.001)
        );
      })
    )
  );
  await click('#showMap');
  await click('#switch');
  assert.equal(await page.textContent('#switch span'), 'Desvio');
  await click('#play');
  await page.waitForFunction(() => Number(document.getElementById('speed').textContent) > 0);
  await click('#play');
  assert.notEqual(await page.textContent('#t1 span'), '0 km/h');
  await click('#direction');
  assert(await page.isVisible('#toast'));
  await click('#stop');
  assert.equal(await page.inputValue('#brake'), '100');
  await click('#direction');
  assert.equal(await page.textContent('#direction span'), 'Recuar');
  await click('#t1');
  assert.equal(await page.inputValue('#brake'), '0');
  await click('#reset');
  await page.keyboard.press('2');
  const cameraName = () => page.textContent('#camera span');
  assert.equal(await cameraName(), 'Cabine');
  assert.equal(await page.textContent('#name'), 'Brasa 12');
  const drag = async (x, y, u, v) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(u, v, { steps: 4 });
    await page.mouse.up();
  };
  const frame = () => page.screenshot({ clip: { x: 300, y: 180, width: 380, height: 260 } });
  const front = await frame();
  await drag(750, 280, 500, 280);
  assert(!front.equals(await frame()));
  await page.keyboard.press('r');
  assert.equal(await cameraName(), 'Cabine');
  assert(front.equals(await frame()));
  await drag(300, 320, 550, 280);
  assert(!front.equals(await frame()));
  await page.mouse.dblclick(550, 280);
  assert(front.equals(await frame()));
  await click('#t0');
  assert.equal(await page.textContent('#name'), 'Aurora E6');
  assert(await page.evaluate(() => Serra.fleet.every((tr, i) => !!Serra.train(i).cars[0].getObjectByName(tr.name))));
  await click('#time');
  await click('#menu button:last-child');
  assert.equal(await page.textContent('#time span'), 'Amanhecer');
  await click('#weather');
  await click('#menu button:nth-child(3)');
  assert.equal(await page.textContent('#weather span'), 'Chuva');
  await click('#play');
  await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 0);
  await click('#play');
  for (const key of ['3', '4', '5', '6', '1']) await page.keyboard.press(key);
  assert.notEqual(await cameraName(), 'Cabine');
  await click('#build');
  const tool = (kind) => click('#brushes [data-tid="' + kind + '"]');
  await tool('scenery');
  await click('[data-tid="house"]');
  await page.mouse.click(650, 323);
  const layout = await saved();
  assert.equal(layout.items.at(-1).kind, 'house');
  await click('#undo');
  assert.equal((await saved()).items.length, layout.items.length - 1);
  await click('#redo');
  assert.deepEqual(await saved(), layout);
  await click('[data-tid="details"]');
  await click('[data-tid="fence"]');
  await page.keyboard.press('e');
  await click('#bigger');
  await drag(600, 325, 700, 325);
  assert((await saved()).items.length > layout.items.length + 4);
  assert.equal((await saved()).items.at(-1).size, 1.1);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await saved(), layout);
  await tool('terrain');
  await click('[data-tid="water"]');
  await drag(580, 310, 705, 310);
  const painted = await saved();
  assert(painted.strokes.length > 3);
  assert(
    await page.evaluate((l) => Serra.ground(l, Serra.routes(l)).height(...l.strokes[0].slice(0, 2)) === -4, painted)
  );
  await click('[data-tid="flatten"]');
  await page.mouse.click(580, 310);
  assert(
    await page.evaluate((l) => Serra.ground(l, Serra.routes(l)).height(...l.strokes[0].slice(0, 2)) > -1, await saved())
  );
  await click('[data-tid="coast"]');
  assert.equal((await saved()).biome, 3);
  await click('#undo');
  await click('#undo');
  await click('#undo');
  assert.deepEqual(await saved(), layout);
  await tool('track');
  await page.mouse.click(703, 488);
  assert.equal((await saved()).nodes.length, layout.nodes.length + 1);
  await click('#delete');
  assert.deepEqual(await saved(), layout);
  await page.selectOption('#route', '1');
  await click('#redraw');
  const loop = [
    [546, 290],
    [723, 290],
    [723, 394],
    [546, 394],
  ];
  for (const [x, y] of [...loop, loop[0]]) await page.mouse.click(x, y);
  assert.equal((await saved()).extra[0].length, 4);
  await click('#undo');
  assert.deepEqual(await saved(), layout);
  await page.selectOption('#route', '0');
  await drag(633, 485, 632, 499);
  const modified = await saved();
  assert.notDeepEqual(modified.nodes, layout.nodes);
  assert.deepEqual(modified.extra, layout.extra);
  await click('#newTrack');
  for (const [x, y] of loop) await page.mouse.click(x, y);
  await click('#finish');
  assert.equal((await saved()).extra.length, 2);
  await page.locator('#assignments select').first().selectOption('2');
  assert.deepEqual((await saved()).assign, [2, 1]);
  await click('#signals');
  await click('#wires');
  assert.equal((await saved()).signals, false);
  assert.equal((await saved()).wires, false);
  await click('#dropTrack');
  assert.deepEqual((await saved()).assign, [0, 1]);
  await click('#signals');
  await click('#wires');
  assert.deepEqual(await saved(), modified);
  await click('#copy');
  await page.fill('#layoutName', 'Linha do Vale');
  await click('#copyForm button[type=submit]');
  assert.equal(await page.textContent('#scene span'), 'Linha do Vale');
  await tool('track');
  await page.selectOption('#junction', 'spur');
  await page.locator('#length').press('Home');
  await click('#place');
  await page.mouse.click(710, 491);
  const copy = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.serraRail.v1')).lines[3]);
  assert.equal((await copy()).sidings.length, 2);
  assert.equal((await copy()).sidings[1].spur, true);
  await click('#drive');
  await click('#switch');
  await click('#menu button:nth-child(2)');
  assert.equal((await copy()).sidings[1].enabled, true);
  await page.locator('#power').press('End');
  await click('#rate');
  await click('#menu button:last-child');
  await click('#play');
  await page.waitForFunction(() => document.getElementById('brake').value === '100', null, { timeout: 25000 });
  assert.equal(await page.textContent('#speed'), '0');
  await click('#direction');
  await page.locator('#brake').press('Home');
  await page.locator('#power').press('End');
  await page.waitForFunction(() => Number(document.getElementById('speed').textContent) > 0);
  await click('#play');
  assert.deepEqual(await saved(), modified);
  await page.reload();
  await ready();
  assert.equal(await page.textContent('#scene span'), 'Linha do Vale');
  assert.equal((await copy()).sidings[1].enabled, true);
  await click('#scene');
  await click('#menu button:first-child');
  await page.selectOption('#lang-switcher', 'ja');
  await click('#theme-switcher');
  await page.reload();
  await ready();
  assert.equal(await page.getAttribute('html', 'lang'), 'ja');
  assert.equal(await page.textContent('#time span'), '夜明け');
  assert.equal(await page.textContent('#weather span'), '雨');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  assert.deepEqual(await saved(), modified);
  await page.keyboard.press('?');
  assert(await page.isVisible('#guide'));
  await page.keyboard.press('Escape');
  await click('#build');
  const [download] = await Promise.all([page.waitForEvent('download'), click('#export')]);
  page.on('dialog', (dialog) => dialog.accept());
  await click('#restore');
  assert.notDeepEqual(await saved(), modified);
  await page.setInputFiles('#file', await download.path());
  await page.waitForFunction(
    (n) => JSON.parse(localStorage.getItem('vc.serraRail.v1')).lines[0].items.length === n,
    modified.items.length
  );
  assert.deepEqual(await saved(), modified);
  await click('#drive');
  for (const width of [1280, 900, 720, 390]) {
    await page.setViewportSize({ width, height: 640 });
    assert(
      await page.evaluate(() =>
        ['play', 'stop', 'power', 'brake', 'help'].every((id) => {
          const { x, right, width, bottom } = document.getElementById(id).getBoundingClientRect();
          return width > 0 && x >= 0 && right <= innerWidth && bottom <= innerHeight;
        })
      ),
      String(width)
    );
  }
  await page.keyboard.press('2');
  assert.equal(await cameraName(), '運転席');
  await click('#build');
  assert(await page.isVisible('#editor'));
  await tool('scenery');
  assert(await page.isVisible('#models img'));
  // Load a layout saved before tracks could be edited independently.
  await page.evaluate(() => {
    const { nodes, items, hills, density } = Serra.initial(0);
    localStorage.setItem(
      'vc.serraRail.v1',
      JSON.stringify({ id: 0, branch: true, lines: { 0: { nodes, items, hills, density } } })
    );
  });
  await page.reload();
  await ready();
  assert.equal(await page.textContent('#switch span'), '迂回線');
  await click('#build');
  await click('#fold');
  await click('#unfold');
  assert(await page.isVisible('#editor'));
  // Extend an older layout, then check grade separation and train assignments.
  await page.setViewportSize({ width: 960, height: 640 });
  await page.selectOption('#lang-switcher', 'pt');
  await tool('track');
  await page.selectOption('#structure', 'tunnel');
  await click('#addSpan');
  await page.mouse.click(633, 485);
  assert.equal((await saved()).structures[0].kind, 'tunnel');
  await click('#drive');
  await page.keyboard.press('2');
  await click('#build');
  await click('#undo');
  await tool('select');
  await page.selectOption('#extent', '1.5');
  await tool('track');
  await click('#newTrack');
  // This loop intersects each original line twice at the 1.5x editor scale.
  for (const [x, z] of [
    [-64, 130],
    [35, 140],
    [52, 35],
    [50, -90],
    [23, -141],
    [-52, -138],
    [-70, -33],
  ]) {
    await page.mouse.click(633 + x / 0.867, 342 + z / 0.867);
  }
  await click('#finish');
  assert.equal((await saved()).structures.filter((s) => s.kind === 'bridge').length, 4);
  await page.locator('#assignments select').nth(2).selectOption('2');
  await tool('select');
  await page.selectOption('#extent', '1');
  assert.equal((await saved()).extent, 1.5);
  await page.selectOption('#extent', '2');
  await click('#drive');
  await page.reload();
  await ready();
  assert.equal((await saved()).extent, 2);
  await click('#t2');
  assert.equal(await page.textContent('#name'), 'Shinkansen E5');
  await click('#scene');
  await click('#menu button:nth-child(4)');
  assert.equal(await page.textContent('#scene span'), 'Vale dos Viadutos');
  await click('#help');
  assert.equal(await page.getAttribute('#credit a', 'href'), 'https://www.youtube.com/@matthew_berman');
  await page.keyboard.press('Escape');
  // Verify the controls, storage and generated scenery with a fresh course.
  await click('#scene');
  await click('#menu button:nth-child(2)');
  const snow = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.serraRail.v1')).lines[1]);
  assert.equal((await snow()).crossings.length, 1);
  await click('#goRight');
  assert.equal((await snow()).sidings[0].enabled, true);
  assert.equal(await page.textContent('#difficulty'), 'Fácil');
  const difficulty = async (n) => {
    await click('#physics');
    await click('#menu button:nth-child(' + n + ')');
  };
  await click('#physics');
  assert.deepEqual(await page.locator('#menu button').allTextContents(), ['Fácil', 'Normal', 'Difícil', 'Desligada']);
  await click('#menu button:nth-child(3)');
  await page.reload();
  await ready();
  assert.equal(await page.getAttribute('#goRight', 'aria-pressed'), 'true');
  assert.equal(await page.textContent('#difficulty'), 'Difícil');
  await difficulty(4);
  assert.equal(await page.textContent('#limit'), 'Desligada');
  await difficulty(2);
  assert.equal(await page.textContent('#difficulty'), 'Normal');
  await page.keyboard.press('ArrowLeft');
  assert.equal((await snow()).sidings[0].enabled, false);
  await click('#build');
  await tool('track');
  await click('#crossings button');
  assert.equal((await snow()).crossings.length, 0);
  await click('#addRoad');
  await page.mouse.click(654, 485);
  assert.equal((await snow()).crossings.length, 1);
  await click('#undo');
  assert.equal((await snow()).crossings.length, 0);
  await click('#redo');
  await click('#drive');
  await page.locator('#power').press('End');
  await click('#rate');
  await click('#menu button:last-child');
  await click('#play');
  await page.waitForSelector('#incident', { timeout: 20000 });
  await click('#play');
  assert.equal(await page.textContent('#reason'), 'Excesso de velocidade na curva');
  await click('#rerail');
  assert.equal(await page.isVisible('#incident'), false);
  assert.equal(await page.inputValue('#brake'), '0');

  // Integrate fixed simulation steps independently of wall clock and WebGL frame rate.
  const checks = await page.evaluate(() => {
    const { ops, roads, routes, initial } = Serra;
    const layout = initial(1),
      lines = routes(layout),
      r = lines[0];
    const tr = { model: 0, id: 0, cars: Array(5) };
    const times = [];
    const events = { lap: (train, time) => times.push(time), derailed() {}, buffer() {} };
    const run = (n, physics = ops.levels.normal) => {
      for (let i = 0; i < n; i++) ops.step(tr, r, 0.025, physics, events);
    };
    ops.place(tr, r);
    tr.power = 100;
    run(1000, ops.levels.off);
    const free = !tr.derail;
    ops.place(tr, r);
    const curve = r.path.findIndex((_, i) => Math.abs(ops.bend(r, (i * r.length) / (r.path.length - 1))) > 0.018);
    tr.distance = (curve * r.length) / (r.path.length - 1);
    tr.speed = 50;
    ops.brake(tr, r, ops.levels.normal, 100);
    const abrupt = tr.derail?.cause;
    ops.place(tr, r);
    tr.speed = 50;
    ops.brake(tr, r, ops.levels.normal, 100);
    const straight = !tr.derail;
    // Cross the post once in reverse after a short movement. No lap yet.
    ops.place(tr, r);
    tr.speed = 36;
    tr.power = 3600 / 140;
    run(60);
    tr.direction = -1;
    run(80);
    const partial = times.length;
    run(Math.ceil(r.length * 4) * 2);
    const laps = times.length;
    const accurate = times.every((t) => Math.abs(t - r.length / 10) < 0.001);
    ops.place(tr, r);
    const forward = ops.nextFork(tr, r);
    tr.direction = -1;
    const reverse = ops.nextFork(tr, r);
    const mirrored = forward.chosen === -reverse.chosen;
    const land = Serra.ground(layout, lines);
    land.roads = roads.plans(layout, lines, land);
    land.onRoad = (x, z) => land.roads.some((r) => r.covers(x, z));
    const { gates, equipment } = roads.install(lines, land);
    const state = gates.children[0].userData;
    const d = state.r.rails[0].d;
    ops.place(tr, r);
    const tick = (dt) => roads.animate(gates, lines, [tr], [0], dt, false);
    tr.distance = d - 45;
    tr.speed = 55;
    tick(2);
    const down = state.arms.length === 2 && state.arms.every((o) => Math.abs(o.rotation.z) < 1e-6);
    const before = state.lights[0].material.color.getHex();
    tick(1 / 2.8);
    const blink = state.lights[0].material.color.getHex() !== before;
    tr.distance = d + ops.tail(tr);
    tick(2);
    const hold = state.closed === 1;
    tr.distance += 10;
    tick(2);
    const up = state.closed === 0;
    tr.direction = -1;
    tick(2);
    const back = state.closed === 1;
    const parallel = state.r.rails.length;
    Serra.dispose(gates);
    Serra.dispose(equipment);
    return { free, abrupt, straight, partial, laps, accurate, mirrored, down, blink, hold, up, back, parallel };
  });
  assert.deepEqual(checks, {
    free: true,
    abrupt: 'hardBrake',
    straight: true,
    partial: 0,
    laps: 2,
    accurate: true,
    mirrored: true,
    down: true,
    blink: true,
    hold: true,
    up: true,
    back: true,
    parallel: 2,
  });
  // Hold the train, curve and driver inputs constant across all three levels.
  const tolerances = await page.evaluate(() => {
    const { ops, vec } = Serra;
    const circle = {
      start: 0,
      sign: 1,
      length: Math.PI * 60,
      branches: [],
      travel: (d) => vec(30 * Math.cos(d / 30), 0, 30 * Math.sin(d / 30)),
    };
    return ['easy', 'normal', 'hard'].map((key) => {
      const physics = ops.levels[key];
      const tr = { model: 0, id: 0, cars: Array(5) };
      const test = (speed, brake = 0) => {
        ops.place(tr, circle);
        tr.speed = speed;
        tr.power = (speed / Serra.fleet[0].max) * 100;
        if (brake) ops.brake(tr, circle, physics, brake);
        else for (let i = 0; i < 40; i++) ops.step(tr, circle, 0.025, physics, { derailed() {} });
        return !!tr.derail;
      };
      const speed = [60, 90, 135].map((v) => test(v));
      const braking = [test(50, 55), test(50, 100), test(95, 100)];
      return { speed, braking, advisory: ops.advisory(tr, circle, physics) };
    });
  });
  assert.deepEqual(tolerances, [
    { speed: [false, false, true], braking: [false, false, true], advisory: 120 },
    { speed: [false, true, true], braking: [false, true, true], advisory: 65 },
    { speed: [true, true, true], braking: [true, true, true], advisory: 52 },
  ]);
  assert.deepEqual(errors, []);
  console.log(
    'PASS Serra Rail drive controls, editor, persistence, localization, physics, laps, turnouts and barriers'
  );
} finally {
  await browser.close();
}
