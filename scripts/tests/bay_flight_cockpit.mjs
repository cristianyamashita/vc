// Imported by bay_flight.mjs --browser. Drive the real scene with a fixed
// clock so changes to instruments can be isolated from changes to scenery.
import assert from 'node:assert/strict';

function setupCockpitTests() {
  function render() {
    for (let i = 0; i < 4; i++) deck.prepare(cam, model.group, state, atlas, 0.3, 0);
    deck.draw(state, dest, pilot(), sky.env, (time += 0.1), 0.1, prefs.light);
    refresh();
  }
  function switchPlane(index) {
    config.a = fleet[index];
    config.start = 'bay';
    reset();
    setCamera(true);
    render();
    return deck.list;
  }
  const canvas = $('flightDeck');
  function pixels() {
    const gl = canvas.getContext('webgl2');
    const width = canvas.width,
      height = canvas.height;
    const rgba = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    if (gl.getError() !== gl.NO_ERROR) throw Error('Could not read cockpit framebuffer');
    return rgba;
  }
  function compare(index) {
    const list = switchPlane(index);
    const width = canvas.width,
      height = canvas.height;
    const initial = pixels();
    const alphaAt = (x, y) => initial[(Math.floor(height * (1 - y)) * width + Math.floor(width * x)) * 4 + 3];
    if (alphaAt(0.5, 0.28) > 128 || alphaAt(0.5, 0.72) < 200) throw Error('Missing window or panel');
    // Fix the camera to the instrument. Head movement caused by the bank
    // should never count as a change in the instrument's own pixels.
    deck.focusInstrument(list[0]);
    render();
    const baseline = pixels();
    Object.assign(state, { pitch: 0.21, bank: 0.38, vs: 4, time: 1, h: 1, throttle: 0.92, power: 0.85 });
    render();
    const changed = pixels();
    let count = 0;
    for (let y = Math.round(0.27 * height); y < 0.73 * height; y++)
      for (let x = Math.round(0.25 * width); x < 0.75 * width; x++) {
        const p = 4 * (y * width + x);
        if (
          Math.abs(baseline[p] - changed[p]) +
            Math.abs(baseline[p + 1] - changed[p + 1]) +
            Math.abs(baseline[p + 2] - changed[p + 2]) >
          72
        )
          count++;
      }
    return { list, count };
  }
  // The point is found by actual raycasts, including the transforms of knobs
  // and levers. Use a real browser event at that location in the tests.
  function point(id, focus = false) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const matches = [];
    for (let x = 8; x < width - 2; x += 9)
      for (let y = 8; y < height - 2; y += 9) {
        const hit = deck.pick({ clientX: x + left, clientY: y + top });
        if (hit?.id === id && !!hit.focus === focus) matches.push({ x: left + x, y: top + y });
      }
    if (!matches.length) throw Error(id + ' cannot be reached');
    return matches[Math.floor(matches.length / 2)];
  }
  window.flightDeckTest = {
    render,
    switchPlane,
    compare,
    point,
    info: () => ({
      throttle: state.throttle,
      linked: state.linked,
      rose: deck.rose,
      throttles: state.engines.map((e) => e.throttle),
      gear: state.gearDown,
      lights: state.lights,
      flaps: state.flaps,
      ap: !!state.ap,
      ...targets(state, dest),
      mode: deckMode,
      brake: pilot().brake,
      airbrake: state.airbrake,
      wheels: state.wheelBrake,
      bank: pilot().bank,
      pitch: pilot().pitch,
      yaw: pilot().yaw,
    }),
  };
}

export async function testFlightDeck(page) {
  await page.route('**/bay-flight/app.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replaceAll('requestAnimationFrame(frame);', 'window.tick=frame;');
    await route.fulfill({ response, body: body + '\n(' + setupCockpitTests.toString() + ')();' });
  });
  await page.goto(new URL('?view=cockpit&airport=SFO', page.url()).href);
  await page.waitForFunction(() => typeof window.tick === 'function');
  await page.evaluate(() => window.tick(100));
  await page.waitForSelector('body.ready.cabin');
  const changed = [];
  for (let index = 0; index < 12; index++) {
    const result = await page.evaluate((index) => window.flightDeckTest.compare(index), index);
    const { list, count } = result;
    assert.equal(list[0], index === 10 ? 'six' : 'pfd');
    for (const id of ['nd', 'trip', 'selectors', 'quadrant', index >= 10 ? 'rpm' : 'engines'])
      assert.ok(list.includes(id), id);
    assert.equal(new Set(list).size, list.length);
    assert.ok(count > 1000, 'Static pilot display for plane ' + index + ' (' + count + ' pixels changed)');
    changed.push(count);
  }
  const info = () => page.evaluate(() => window.flightDeckTest.info());
  const render = () => page.evaluate(() => window.flightDeckTest.render());
  const mouse = page.mouse;
  async function hover(id, focus = false) {
    const point = await page.evaluate(([id, focus]) => window.flightDeckTest.point(id, focus), [id, focus]);
    await mouse.move(point.x, point.y);
    return point;
  }
  async function click(id, focus = false) {
    const { x, y } = await hover(id, focus);
    await mouse.click(x, y);
    await render();
  }
  const select = async (id) => {
    await page.selectOption('#deckList', id);
    await render();
    assert.equal((await info()).mode, id);
  };
  await page.evaluate(() => window.flightDeckTest.switchPlane(0));
  assert.equal((await info()).rose, false);
  await click('rose');
  assert.equal((await info()).rose, true);
  await click('rose');
  assert.equal((await info()).rose, false);
  await click('pfd', true);
  assert.equal((await info()).mode, 'pfd');
  await page.click('#deckNext');
  await render();
  assert.equal((await info()).mode, 'nd');
  for (const lang of ['en', 'ja', 'pt']) {
    await page.selectOption('#lang-switcher', lang);
    assert.doesNotMatch(await page.textContent('#deckList'), /instrument_/);
  }
  await select('selectors');
  await click('hold');
  const current = await info();
  assert.equal(current.nav, false);
  const dial = await hover('altitude');
  await mouse.down();
  await mouse.move(dial.x, dial.y - 51, { steps: 4 });
  await mouse.up();
  await click('ap');
  const selected = await info();
  assert.ok(selected.ap && !selected.nav && selected.altitude > current.altitude + 800);
  await click('nav');
  assert.equal((await info()).nav, true);
  await select('quadrant');
  await click('gear');
  assert.equal((await info()).gear, true);
  await click('flaps');
  assert.equal((await info()).flaps, 1);
  const handle = await hover('throttle');
  await mouse.down();
  await mouse.move(handle.x, handle.y - 77, { steps: 5 });
  await mouse.up();
  await render();
  const manual = await info();
  assert.ok(!manual.ap && manual.throttle > current.throttle + 0.4);
  assert.ok(manual.linked && manual.throttles.every((t) => t === manual.throttle));
  await click('sync');
  assert.equal((await info()).linked, false);
  const lever = await hover('throttle');
  await mouse.down();
  await mouse.move(lever.x, lever.y + 72, { steps: 6 });
  await mouse.up();
  await render();
  const split = await info();
  assert.ok(Math.abs(split.throttles[1] - split.throttles[0]) > 0.4);
  await click('sync');
  assert.ok((await info()).throttles.every((t) => t === split.throttle));
  await hover('brake');
  await mouse.down();
  assert.equal((await info()).brake, true);
  await mouse.up();
  assert.equal((await info()).brake, false);
  await page.keyboard.press('Escape');
  await render();
  assert.equal((await info()).mode, '');
  await page.keyboard.press('l');
  await render();
  assert.equal((await info()).lights, true);
  await page.evaluate(() => window.flightDeckTest.switchPlane(10));
  assert.equal((await info()).rose, true);
  const stick = await hover('stick');
  await mouse.down();
  await mouse.move(stick.x + 34, stick.y - 40);
  const flying = await info();
  assert.ok(flying.bank > 0.6 && flying.pitch > 0.6);
  await mouse.up();
  await page.waitForFunction(() => !window.flightDeckTest.info().bank);
  await page.keyboard.press('x');
  await render();
  assert.equal((await info()).mode, 'six');
  await click('att', true);
  assert.equal((await info()).mode, 'att');
  await select('trip');
  await page.keyboard.press('x');
  await render();
  await page.click('#deckControls');
  for (const [width, height] of [
    [960, 640],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await render();
    const layoutIssues = await page.evaluate(() => {
      const bottom = document.querySelector('#flightDeck').getBoundingClientRect().bottom;
      // Gecko can return 960.0000305 for a right-aligned element at 960px.
      const epsilon = 0.0001;
      const controls = [
        ...document.querySelectorAll('#engine,#inflight,#engine :is(button,input),#inflight button'),
      ];
      const issues = [];
      for (const control of controls) {
        const r = control.getBoundingClientRect();
        if (
          !r.width ||
          !r.height ||
          r.left < -epsilon ||
          r.right > innerWidth + epsilon ||
          r.top < bottom - epsilon ||
          r.bottom > innerHeight + epsilon
        )
          issues.push(control.id);
        if (!control.matches('button,input')) continue;
        for (const other of controls) {
          if (other === control || !other.matches('button,input')) continue;
          const b = other.getBoundingClientRect();
          if (
            Math.min(r.right, b.right) - Math.max(r.left, b.left) > epsilon &&
            Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > epsilon
          )
            issues.push(control.id + ' + ' + other.id);
        }
      }
      if (document.body.scrollWidth > innerWidth || document.body.scrollHeight > innerHeight)
        issues.push('body');
      return issues;
    });
    assert.deepEqual(layoutIssues, [], 'Controls overlap at ' + width + 'x' + height + ' ' + layoutIssues);
  }
  await page.keyboard.press('c');
  assert.ok(!(await page.isVisible('#flightDeck')));
  // The clock is frozen between calls. Even a full tap between two
  // frames must start a visible deployment, then retract by itself.
  await page.keyboard.press('Space');
  await page.evaluate(() => window.tick(220));
  const pulse = await info();
  assert.ok(!pulse.brake && pulse.airbrake > 0 && !pulse.wheels);
  assert.match(await page.innerText('#brakeState'), /Arrasto da hélice/);
  const button = await page.locator('#brake').boundingBox();
  await mouse.move(button.x + button.width / 2, button.y + button.height / 2);
  await mouse.down();
  await page.evaluate(() => {
    for (let ms = 340; ms <= 940; ms += 120) window.tick(ms);
  });
  assert.equal((await info()).airbrake, 1);
  await mouse.up();
  await page.evaluate(() => {
    for (let ms = 1060; ms <= 1660; ms += 120) window.tick(ms);
  });
  assert.equal((await info()).airbrake, 0);
  assert.equal(await page.isVisible('#brakeState'), false);
  console.log('All 12 cockpits rendered, pilot display changes', changed);
}
