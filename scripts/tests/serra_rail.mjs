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
  // A ray through the lower windshield should reach the actual locomotive,
  // while the horizontal view past the cab and the side window stay clear.
  assert(
    await page.evaluate(() =>
      [1, 2, 3].every((model) => {
        const { cars, seat, cabShell } = Serra.train(model);
        const head = cars[0];
        head.updateMatrixWorld();
        for (const part of cabShell) part.layers.set(1);
        const sees = (x, y, z) => {
          const ray = new THREE.Raycaster(seat.eye, Serra.vec(x, y, z).normalize());
          return ray.intersectObject(head, true)[0];
        };
        const nose = model === 1 ? sees(1, -0.1, 0.22) : sees(1, -Math.tan(seat.tilt + 0.18), 0);
        return nose && nose.distance > 1 && !sees(1, 0, 0) && !sees(0, 0, -1);
      })
    )
  );
  // The E5 glazing must face outwards and sit flush with the shell on
  // both shoulders. A single reversed panel disappears under backface culling.
  assert(
    await page.evaluate(() => {
      const { cars } = Serra.train(2);
      const pane = cars[0].getObjectByName('E5 windscreen');
      if (!pane || cars.at(-1).getObjectByName('E5 windscreen')?.geometry !== pane.geometry) return false;
      const ray = new THREE.Raycaster();
      const flush = () => {
        const hit = ray.intersectObject(pane)[0];
        const outside = ray.intersectObject(cars[0], true)[0];
        return hit && Math.abs(hit.distance - outside.distance) < 1e-5 && hit.face.normal.dot(ray.ray.direction) < 0;
      };
      for (const sign of [-1, 1]) {
        ray.ray.direction.set(0, -1, 0);
        for (const x of [0.7, 1.5, 2.2]) {
          for (const z of [0.001, 0.6, 1]) {
            ray.ray.origin.set(x, 5, sign * z);
            if (!flush()) return false;
          }
        }
        ray.ray.direction.set(0, 0, -sign);
        ray.ray.origin.set(-0.3, 2.9, sign * 4);
        if (!flush()) return false;
      }
      return true;
    })
  );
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
  // A drag must move the siding as a unit and leave the parent loop alone.
  await drag(600, 209, 740, 192);
  const movedSiding = await saved();
  assert(movedSiding.sidings[0].at < layout.sidings[0].at - 0.08);
  assert.deepEqual(movedSiding.nodes, layout.nodes);
  assert.equal(movedSiding.sidings[0].length, layout.sidings[0].length);
  await click('#undo');
  assert.deepEqual(await saved(), layout);
  await click('#redo');
  assert.deepEqual(await saved(), movedSiding);
  await click('#undo');
  await click('#sidings .pickSiding');
  assert.equal(await page.inputValue('#sidingAt'), '279');
  await drag(428, 221, 477, 208);
  const resized = (await saved()).sidings[0];
  assert(resized.length < layout.sidings[0].length - 10);
  assert.equal(resized.at, layout.sidings[0].at);
  await click('#undo');
  assert.deepEqual(await saved(), layout);
  // A selected siding has independent waypoints. Insert on a segment,
  // bend it away from the main loop, then add another point off the rail.
  await click('#sidings .pickSiding');
  await drag(600, 209, 598, 143);
  const bent = await saved();
  assert.equal(bent.sidings[0].nodes.length, 3);
  assert(bent.sidings[0].nodes[1][1] < -110);
  assert.deepEqual(bent.nodes, layout.nodes);
  assert.equal(bent.sidings[0].length, layout.sidings[0].length);
  assert.equal(bent.sidings[0].at, layout.sidings[0].at);
  await page.mouse.click(650, 159);
  assert.equal((await saved()).sidings[0].nodes.length, 4);
  await drag(650, 159, 659, 131);
  const inserted = await saved();
  assert(inserted.sidings[0].nodes[1][1] < -120);
  await click('#addSidingPoint');
  await page.mouse.click(549, 143);
  const alternate = await saved();
  assert.equal(alternate.sidings[0].nodes.length, 5);
  assert.equal(await page.textContent('#sidingPoints'), '5 pontos');
  assert(parseInt(await page.textContent('#sidingDistance')) > 260);
  await drag(549, 143, 545, 335);
  assert.deepEqual(await saved(), alternate, 'a crossing at grade must not overwrite the valid path');
  await page.keyboard.press('Delete');
  assert.deepEqual(await saved(), inserted);
  await click('#undo');
  assert.deepEqual(await saved(), alternate);
  await page.reload();
  await ready();
  assert.deepEqual(await saved(), alternate);
  await click('#build');
  await tool('track');
  await click('#sidings .pickSiding');
  assert.equal(await page.textContent('#sidingPoints'), '5 pontos');
  await click('#resetSiding');
  assert.deepEqual(await saved(), layout);
  await click('#endSiding');
  // The length on the parent track is a switch interval. An enabled
  // detour must consume its own metres, even across zero on a reversed loop.
  assert(
    await page.evaluate(() => {
      for (const track of [0, 1]) {
        const l = Serra.newLayout({ extent: 2, biome: 0 });
        const line = Serra.routes(l)[track];
        const at = Serra.wrap(-40 * line.sign, line.length) / line.length;
        const z = track ? -22 : 190;
        l.sidings.push({ track, at, length: 80, side: 1, spur: false, enabled: true, nodes: [[0, z]] });
        const lines = Serra.routes(l),
          r = lines[track],
          b = r.branches[0],
          start = at * r.length;
        if (Serra.conflicts(lines) || b.distance < 120) return false;
        const end = r.advance(start, r.sign * b.distance);
        if (Math.abs(end - start - 80 * r.sign) > 0.001 || r.travel(end).distanceTo(r.point(end)) > 0.001) return false;
        if (Math.abs(r.advance(end, -r.sign * b.distance) - start) > 0.001) return false;
        if (Math.abs(r.travel(start + 40 * r.sign).z - z) > 0.1) return false;
        if (track === 0) {
          // The street meets the main and alternative routes at separate gates.
          l.streets = [[[0, 56], [0, 215]]];
          const land = Serra.ground(l, [...lines, b]);
          land.network = Serra.streets.network(l, lines, land, []);
          land.onRoad = land.network.covers;
          const { gates, equipment } = Serra.roads.install(lines, land);
          const tr = { model: 0, id: 0, cars: Array(5) };
          Serra.ops.place(tr, r);
          tr.distance = 0;
          for (const enabled of [true, false]) {
            b.active = enabled;
            Serra.roads.animate(gates, lines, [tr], [0], 0, true);
            const warnings = gates.children.map((item) => item.userData.warning);
            if (warnings.length !== 2 || warnings[0] !== !enabled || warnings[1] !== enabled) return false;
          }
          Serra.dispose(gates);
          Serra.dispose(equipment);
        }
        b.active = false;
        if (r.travel(start + 40 * r.sign).distanceTo(r.point(0)) > 0.001) return false;
      }
      return true;
    })
  );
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
  // A hill straddling the lap marker must have one continuous grade or bore.
  await tool('terrain');
  assert(await page.isVisible('#noHills'));
  await page.mouse.click(633, 484);
  assert.equal(await page.getAttribute('[data-mode="cut"]', 'aria-pressed'), 'true');
  assert(await page.isHidden('[data-mode="tunnel"]'));
  await click('[data-mode="climb"]');
  assert.equal((await saved()).structures[0].kind, 'climb');
  await click('#undo');
  for (let i = 0; i < 3; i++) await page.mouse.click(633, 484);
  await tool('track');
  await click('[data-mode="tunnel"]');
  assert.equal((await saved()).structures[0].kind, 'tunnel');
  assert(
    await page.evaluate(() => {
      const layout = JSON.parse(localStorage.getItem('vc.serraRail.v1')).lines[0];
      const lines = Serra.routes(layout),
        line = lines[0],
        p = line.point(0);
      const ground = Serra.ground(layout, lines);
      if (line.tunnels.length !== 1 || !line.tunnelAt(0) || !line.tunnelAt(line.length - 1)) return false;
      if (p.y !== 0 || ground.height(p.x, p.z) < 10 || ground.bedHeight(p.x, p.z) > 0) return false;
      layout.structures[0].kind = 'climb';
      const ramp = Serra.routes(layout)[0],
        step = ramp.length / (ramp.path.length - 1);
      if (ramp.point(0).y < 10 || ramp.path.some((q, i) => i && Math.abs(q.y - ramp.path[i - 1].y) / step > 0.2001))
        return false;
      layout.structures[0].kind = 'tunnel';
      layout.strokes = [];
      return !Serra.routes(layout)[0].tunnels.length;
    })
  );
  await click('#drive');
  await page.keyboard.press('2');
  await click('#build');
  await click('#undo');
  assert.equal((await saved()).structures.length, 0);
  await click('#redo');
  assert.equal((await saved()).structures[0].kind, 'tunnel');
  for (let i = 0; i < 5; i++) await click('#undo');
  assert.equal((await saved()).strokes.length, 0);
  await tool('select');
  assert(await page.isHidden('#extent'));
  await tool('terrain');
  assert(await page.isVisible('#terrain #extent'));
  await page.selectOption('#extent', '1.5');
  assert.equal((await saved()).extent, 1.5);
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
  await tool('terrain');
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
  assert(
    await page.evaluate(() => {
      const layout = Serra.initial(23);
      const lines = Serra.routes(layout);
      if (Serra.conflicts(lines) || lines.flatMap((l) => l.tunnels).length !== 2) return false;
      for (const s of layout.structures) if (s.kind === 'tunnel') s.kind = 'climb';
      const raised = Serra.routes(layout);
      return !Serra.conflicts(raised) && raised.slice(0, 2).every((l) => l.path.some((p) => p.fillHeight > 9));
    })
  );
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
  // Sweep both directions of the loop, including the entry and exit of
  // the curved siding. Measure the actual ends, not the centre spacing.
  const joints = await page.evaluate(() => {
    const { ops, vec } = Serra;
    const layout = Serra.initial(1);
    layout.sidings[0].enabled = true;
    const lines = Serra.routes(layout);
    let minimum = Infinity,
      maximum = 0,
      error = 0;
    for (const line of lines)
      for (const model of [0, 1, 2, 3, 4]) {
        const tr = { model, cars: Array.from({ length: [5, 4, 5, 5, 4][model] }, () => new THREE.Group()) };
        ops.place(tr, line);
        const size = (i) =>
          model === 2 ? 8.78 : i === 0 ? [7.5, 7.4, 8.78, 7.6, 7.5][model] : model === 4 && i === 3 ? 7.5 : 8.75;
        for (let d = 0; d < line.length; d += 1.25) {
          tr.distance = d;
          ops.pose(tr, line);
          error = Math.max(error, Math.abs(d - line.advance(line.advance(d, -60), 60)));
          for (let i = 1; i < tr.cars.length; i++) {
            const prev = tr.cars[i - 1],
              next = tr.cars[i];
            const a = vec(1, 0, 0).applyQuaternion(prev.quaternion),
              b = vec(1, 0, 0).applyQuaternion(next.quaternion);
            const axis = a.clone().add(b).normalize();
            const gap = prev.position
              .clone()
              .addScaledVector(a, -size(i - 1))
              .sub(next.position)
              .addScaledVector(b, -size(i));
            minimum = Math.min(minimum, gap.dot(axis) - 1.48 * a.distanceTo(b));
            maximum = Math.max(maximum, gap.length());
          }
        }
      }
    return { minimum, maximum, error };
  });
  assert(joints.minimum > 0 && joints.maximum < 2 && joints.error < 1e-6, JSON.stringify(joints));

  // Wait on both approaches, including a second train on the parallel
  // track. No car should start through while either barrier is moving.
  const traffic = await page.evaluate(() => {
    const { ops, roads } = Serra,
      layout = Serra.initial(0);
    layout.streets = [
      [
        [12, 124],
        [12, 65],
        [15, 49],
        [12, 19],
        [24, -18],
        [16, -61],
        [15, -111],
      ],
    ];
    const lines = Serra.routes(layout);
    const land = Serra.ground(layout, lines);
    const net = Serra.streets.network(layout, lines, land, []);
    Object.assign(land, { network: net, height: net.height, onRoad: net.covers });
    const { equipment, gates } = roads.install(lines, land);
    const { lanes, cars } = gates.userData.traffic;
    const gate = gates.children[0].userData;
    const trains = lines.map((line, id) => {
      const tr = { id, model: id, cars: Array(5) };
      ops.place(tr, line);
      return tr;
    });
    const position = (track, offset) => {
      const hit = gate.r.rails.find((h) => h.track === track);
      trains[track].distance = hit.d + offset * lines[track].sign;
    };
    const tick = (dt) => roads.animate(gates, lines, trains, [0, 1], dt, false);
    position(0, -40);
    position(1, 160);
    trains[0].speed = 55;
    tick(12);
    const waiting = () =>
      lanes.every((lane) => {
        const c = lane.crossings.find((c) => c.signals.includes(gate));
        return (
          lane.vehicles.some((v) => Math.abs(v.s - c.stop) < 0.001 && v.speed === 0 && v.braking) &&
          lane.vehicles.every((v, i) => !i || lane.vehicles[i - 1].s - v.s > 5)
        );
      });
    const stopped = waiting() && gate.closed === 1;
    const freeze = cars.map((c) => c.s);
    tick(0);
    const paused = cars.every((c, i) => c.s === freeze[i]);
    position(0, 160);
    position(1, 0);
    tick(3);
    const held = gate.closed === 1 && waiting();
    position(1, 160);
    tick(1);
    const opening = gate.closed > 0 && gate.closed < 1 && waiting();
    tick(1);
    tick(1.25);
    const moving = gate.closed === 0 && gate.busy && !waiting();
    // A car beyond the stop line must have time to leave the crossing.
    position(0, -55);
    tick(0.15);
    const clears = gate.warning && gate.closed === 0 && gate.busy;
    tick(6);
    const lowered = gate.closed === 1 && !gate.busy;
    Serra.dispose(gates);
    Serra.dispose(equipment);
    return { stopped, paused, held, opening, moving, clears, lowered };
  });
  assert.deepEqual(traffic, {
    stopped: true,
    paused: true,
    held: true,
    opening: true,
    moving: true,
    clears: true,
    lowered: true,
  });
  // Draw across both pairs of tracks and through the village on the standard 1x map.
  await page.evaluate(() => localStorage.removeItem('vc.serraRail.v1'));
  await page.reload();
  await ready();
  await click('#build');
  await tool('streets');
  await click('#newStreet');
  const roadPoint = (x, z) => [633 + x / 0.578, 342 + z / 0.578];
  const streetNodes = [
    [12, 113],
    [12, 68],
    [15, 43],
    [11, 14],
    [24, -22],
    [16, -61],
    [15, -111],
  ];
  for (const [x, z] of streetNodes) await page.mouse.click(...roadPoint(x, z));
  assert.equal(await page.textContent('#streetGates'), '2');
  assert.equal(await page.textContent('#streetAccess'), '2');
  await click('#finish');
  assert.equal((await saved()).streets[0].length, streetNodes.length);
  await drag(...roadPoint(11, 14), ...roadPoint(10, 5));
  assert((await saved()).streets[0][3][1] < 9);
  await page.mouse.click(...roadPoint(12, 94));
  assert.equal((await saved()).streets[0].length, streetNodes.length + 1);
  await click('#delete');
  assert.equal((await saved()).streets[0].length, streetNodes.length);
  await tool('scenery');
  await click('[data-tid="house"]');
  await page.mouse.click(...roadPoint(38, -8));
  await tool('streets');
  assert.equal(await page.textContent('#streetAccess'), '3');
  await tool('select');
  await drag(...roadPoint(38, -9), ...roadPoint(63, -8));
  await tool('streets');
  assert.equal(await page.textContent('#streetAccess'), '2');
  const drawn = await saved();
  const [roadsFile] = await Promise.all([page.waitForEvent('download'), click('#export')]);
  await click('#dropStreet');
  assert.equal((await saved()).streets.length, 0);
  await click('#undo');
  assert.deepEqual(await saved(), drawn);
  await click('#redo');
  await page.setInputFiles('#file', await roadsFile.path());
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('vc.serraRail.v1')).lines[0].streets.length === 1);
  assert.deepEqual(await saved(), drawn);
  await page.reload();
  await ready();
  assert.deepEqual(await saved(), drawn);
  // The old short crossing should remain editable and can become a longer curved road.
  await click('#scene');
  await click('#menu button:nth-child(2)');
  await click('#build');
  await tool('streets');
  await click('#extendStreet');
  await page.mouse.click(...roadPoint(90, 115));
  await click('#finish');
  assert.equal((await snow()).crossings.length, 0);
  assert.equal((await snow()).streets[0].length, 3);
  assert.equal(await page.textContent('#streetGates'), '1');
  // A curved road traverses raised banks, a second road and a level crossing.
  // Probe the rendered triangles to catch terrain poking through between grid points.
  const grading = await page.evaluate(() => {
    const l = Serra.initial(0);
    l.items = [];
    l.sidings = [];
    l.density = 0;
    l.streets = [
      [
        [-77, 108],
        [-56, 62],
        [-32, 52],
        [-10, 56],
        [24, 56],
        [61, 42],
        [94, 43],
      ],
      [
        [5, 10],
        [4, 92],
      ],
    ];
    for (let i = 0; i < 7; i++) l.strokes.push([4, 46, 21, 'raise']);
    for (let i = 0; i < 6; i++) l.strokes.push([34, 40, 21, 'raise']);
    const lines = Serra.routes(l);
    const land = Serra.ground(l, lines);
    const natural = land.height;
    const net = Serra.streets.network(l, lines, land, []);
    Object.assign(land, { network: net, height: net.height, onRoad: net.covers });
    const world = Serra.landscape(l, 0, land, lines);
    const pavement = Serra.streets.mesh(net, land);
    const ray = new THREE.Raycaster();
    ray.ray.direction.set(0, -1, 0);
    const surface = (mesh) => ray.intersectObject(mesh, false)[0].point.y;
    let tilt = 0,
      gap = Infinity,
      cut = 0,
      fill = 0,
      peak = 0,
      grade = 0;
    const crossings = [];
    for (const road of net.roads) {
      for (const { rails } of road.groups) for (const hit of rails) crossings.push(road.at(hit.z).y);
      for (let i = 1; i < road.path.length; i++) {
        const p = road.path[i];
        const d = road.distances[i];
        grade = Math.max(grade, Math.abs(p.y - road.path[i - 1].y) / (d - road.distances[i - 1]));
        peak = Math.max(peak, p.y);
        if (i % 9 || i === road.path.length - 1) continue;
        for (const offset of [-3.95, 0, 3.95]) {
          const { x, z } = road.at(d, offset);
          ray.ray.origin.set(x, 80, z);
          const y = surface(pavement);
          const ground = surface(world.earth);
          tilt = Math.max(tilt, Math.abs(y - p.y));
          gap = Math.min(gap, y - ground);
          const change = ground - natural(x, z);
          cut = Math.max(cut, -change);
          fill = Math.max(fill, change);
        }
      }
    }
    Serra.dispose(pavement);
    Serra.dispose(world.scene);
    return { tilt, gap, cut, fill, grade, peak, crossings };
  });
  assert(grading.tilt < 0.001 && grading.gap > 0, JSON.stringify(grading));
  assert(grading.cut > 1 && grading.fill > 1 && grading.peak > 3, JSON.stringify(grading));
  assert(grading.grade <= 0.24001, JSON.stringify(grading));
  assert(grading.crossings.length && grading.crossings.every((y) => Math.abs(y + 0.041) < 0.001));
  // Exercise real layouts at simulation speed, independently of browser frame timing.
  const services = await page.evaluate(() => {
    const { ops, service: S, junctions: J } = Serra;
    const layout = Serra.initial(24),
      lines = Serra.routes(layout);
    const land = Serra.ground(
      layout,
      lines.flatMap((r) => [r, ...r.branches, ...r.links])
    );
    const net = Serra.streets.network(layout, lines, land, Serra.roads.plans(layout, lines, land) || []);
    land.onRoad = net.covers;
    const stops = Serra.stations.plan(layout, lines, land);
    let saves = 0;
    const ctx = {
      lines,
      layout,
      stops,
      weather: 'clear',
      physics: ops.levels.easy,
      events: {
        lap() {},
        buffer() {},
        derailed() {
          throw Error('Unexpected derailment');
        },
      },
      save() {
        saves++;
      },
    };
    const trains = layout.models.map((model, id) => ({ model, id, cars: Array(id ? 4 : 5) }));
    function reset() {
      trains.forEach((tr, i) => {
        ops.place(tr, lines[i]);
        S.reset(tr, layout);
      });
    }
    const [tr, lead] = trains;
    let gap = Infinity;
    function run(seconds) {
      for (let i = 0; i < seconds * 40; i++) {
        for (const train of trains) {
          const blocks = J.traffic(trains, lines);
          gap = Math.min(gap, J.gap(train, lines[train.track], blocks));
          S.step(train, ctx, blocks, 0.025);
        }
      }
    }
    const itineraries = [];
    for (const type of [0, 1, 2]) {
      reset();
      const calls = S.schedule(tr, lines[0], stops, type);
      itineraries.push(calls.map((c) => c.name));
      S.start(tr, calls, type);
      for (const call of calls) {
        tr.served = null;
        tr.distance = call.marker;
        tr.mission.travel = call.metres;
        tr.mission.clock = call.due;
        if (S.openCommand(tr, ctx)) throw Error('Doors failed');
        run(1);
        if (tr.speed || tr.doors !== 1 || S.openCommand(tr, ctx) !== 'boarding') throw Error('Door interlock');
        run(3.3);
        if (S.openCommand(tr, ctx)) throw Error('Could not depart');
        run(0.8);
      }
      if (!tr.mission.done || tr.platform || tr.mass <= Serra.fleet[tr.model].mass) throw Error('No passengers');
    }
    reset();
    S.start(tr, S.schedule(tr, lines[0], stops, 2), 2);
    tr.mission.travel = tr.mission.calls[0].metres + 2.1;
    if (S.openCommand(tr, ctx) !== 'alignPrecise') throw Error('Precision margin ignored');
    run(0.05);
    if (!tr.mission.calls[0].missed || tr.mission.score !== 0) throw Error('Missed stop scored');
    reset();
    const link = lines[0].links[0];
    lead.distance = link.end + 8;
    lead.power = 0;
    lead.brake = 100;
    lead.auto = false;
    tr.auto = true;
    tr.request = 0;
    ctx.weather = 'snowing';
    run(24);
    const held = [tr.blocked, tr.speed, tr.track, tr.aspect];
    lead.auto = true;
    run(55);
    const changed = tr.track === 1 && !tr.transfer && tr.passengers > 0;
    reset();
    const gradeTest = (grade, grip = 1, passengers = 0) => {
      const track = { ...lines[0], graded: true, travel: (d) => ({ y: d * grade * lines[0].sign }) };
      Object.assign(tr, { speed: 15, grip, passengers, power: 85 });
      ops.step(tr, track, 0.025, null, ctx.events);
      return tr.speed;
    };
    const level = gradeTest(0);
    const forces =
      gradeTest(0.15) < level &&
      gradeTest(-0.15) > level &&
      gradeTest(0, S.adhesion('heavy')) < level &&
      gradeTest(0, 1, 120) < level;
    return { stations: stops.length, itineraries, saves, scores: layout.scores, held, changed, gap, forces };
  });
  assert.equal(services.stations, 6);
  assert.deepEqual(services.itineraries[0], ['Kawaguchiko', 'Arakura', 'Ōishi']);
  assert.deepEqual(services.itineraries[1], ['Kawaguchiko', 'Ōishi']);
  assert.deepEqual(services.scores, [3000, 2000, 3000]);
  assert.equal(services.saves, 3);
  assert.deepEqual(services.held, [true, 0, 0, 2]);
  assert(services.changed && services.gap > 0 && services.forces, JSON.stringify(services));

  await click('#drive');
  // New starts independently of the edited landscape, with clean records
  // and enough rail to drive both trains immediately.
  const custom = () =>
    page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('vc.serraRail.v1'));
      return state.lines[state.id];
    });
  const previous = await custom();
  await click('#scene');
  assert.equal(await page.textContent('#menu button:last-child'), 'Novo');
  await click('#menu button:last-child');
  await click('#cancelCopy');
  assert.deepEqual(await custom(), previous);
  await click('#scene');
  await click('#menu button:last-child');
  await page.fill('#layoutName', 'Planalto');
  await page.selectOption('#sceneBiome', '2');
  await click('#saveScene');
  assert.equal(await page.textContent('#scene span'), 'Planalto');
  assert(await page.isVisible('#trackSettings'));
  const starter = await custom();
  assert(starter.flat && starter.biome === 2 && !starter.items.length && !starter.sidings.length);
  assert.equal(starter.assign.length, 2);
  await page.selectOption('#junction', 'spur');
  await page.locator('#length').press('Home');
  await click('#place');
  await page.mouse.click(675, 467);
  assert(await page.isVisible('#sidingPosition'));
  await click('#place');
  await page.mouse.click(602, 218);
  assert.equal((await custom()).sidings.length, 2);
  const beforeOverlap = await custom();
  await page.fill('#sidingMetres', '25');
  await page.locator('#sidingMetres').press('Enter');
  assert.deepEqual(await custom(), beforeOverlap);
  await page.fill('#sidingMetres', '250');
  await page.locator('#sidingMetres').press('Enter');
  await page.selectOption('#side', '-1');
  await page.selectOption('#junction', 'loop');
  const edited = await custom();
  assert.equal(edited.sidings[1].side, -1);
  assert.equal(edited.sidings[1].spur, false);
  assert.equal(await page.inputValue('#sidingAt'), '250');
  await page.reload();
  await ready();
  assert.equal(await page.textContent('#scene span'), 'Planalto');
  assert.deepEqual(await custom(), edited);
  await click('#build');
  await click('#restore');
  assert.deepEqual(await custom(), starter);
  await click('#dropCopy');
  assert.deepEqual(await saved(), drawn);
  assert.deepEqual(await snow(), previous);
  await click('#drive');
  await click('#scene');
  await click('#menu button:nth-child(5)');
  await click('#pilot');
  await page.reload();
  await ready();
  assert.equal(await page.getAttribute('#pilot', 'aria-pressed'), 'true');
  await page.keyboard.press('a');
  assert.equal(await page.getAttribute('#pilot', 'aria-pressed'), 'false');
  await page.keyboard.press('m');
  await page.selectOption('#serviceType', '1');
  assert.equal(await page.locator('#calls > div').count(), 2);
  await click('#mission');
  await page.keyboard.press('d');
  assert.equal(await page.getAttribute('#doors', 'aria-pressed'), 'true');
  assert(await page.isDisabled('#power'));
  assert(await page.isDisabled('#pilot'));

  // Themed presets share the editor's checks for platforms, roads and railway geometry.
  const presets = [
    ['Costa dos Faróis', 'crane', 5, 'clear'],
    ['Expresso Glacial', 'lift', 5, 'snowing'],
    ['Cânion Rubro', 'mine', 3, 'clear'],
    ['Metrópole Central', 'highrise', 10, 'rain'],
    ['Delta dos Moinhos', 'field', 8, 'clear'],
  ];
  for (const [i, [name, landmark, count, weather]] of presets.entries()) {
    await click('#scene');
    await click('#menu button:nth-child(' + (6 + i) + ')');
    assert.equal(await page.textContent('#scene span'), name);
    const layout = await custom();
    assert.equal(layout.sky.weather, weather);
    assert(layout.items.some((item) => item.kind === landmark));
    assert.equal(layout.stops.length, count);
    assert(
      await page.evaluate((l) => {
        const lines = Serra.routes(l);
        const land = Serra.ground(l, lines.flatMap((r) => [r, ...r.branches, ...r.links]));
        const crossings = Serra.roads.plans(l, lines, land);
        if (Serra.conflicts(lines) || !crossings || lines.flatMap((r) => r.links).length !== l.links.length)
          return false;
        const net = Serra.streets.network(l, lines, land, crossings);
        if (net.error || !net.roads.some((r) => r.groups.length)) return false;
        land.onRoad = net.covers;
        return Serra.stations.plan(l, lines, land).filter((s) => s.index >= 0).length === l.stops.length;
      }, layout),
      name
    );
  }
  await click('#weather');
  await click('#menu button:last-child');
  assert.equal((await custom()).sky.weather, 'fog');
  await click('#build');
  await click('#copy');
  await page.fill('#layoutName', 'Delta II');
  await click('#saveScene');
  await page.reload();
  await ready();
  assert.equal(await page.textContent('#scene span'), 'Delta II');
  await click('#build');
  await click('#restore');
  assert.equal((await custom()).sky.weather, 'clear');
  await click('#drive');
  await click('#scene');
  await click('#menu button:nth-child(10)');
  assert.equal((await custom()).sky.weather, 'fog');

  assert.deepEqual(errors, []);
  console.log(
    'PASS Serra Rail drive controls, editor, persistence, localization, physics, laps, turnouts, barriers, roads, grading, house connections, traffic, couplings, cuts, climbs, tunnels, Fuji, transfers, signals, stations, timetables, train automation, siding waypoints and new landscapes'
  );
} finally {
  await browser.close();
}
