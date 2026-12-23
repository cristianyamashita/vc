// node scripts/tests/bay_flight.mjs
// Optional Chrome integration: serve page/ at VC_URL, make Playwright
// available on NODE_PATH and pass --browser.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { testFlightDeck } from './bay_flight_cockpit.mjs';
import { lessonFlight } from '../../page/game/bay-flight/lesson.js';
import {
  engageSelected,
  guidance,
  sampleFlight,
  selectTarget,
  speedLimits,
  targets,
} from '../../page/game/bay-flight/avionics.js';
import {
  airports,
  at,
  destinations,
  distance,
  hits,
  loadTerrain,
  relative,
  solid,
  strips,
  terrain,
  rad,
  wrap,
} from '../../page/game/bay-flight/geography.js';
import {
  atmosphere,
  autopilot,
  fleet,
  ft,
  glideHeight,
  kt,
  indicated,
  linkThrottles,
  setThrottle,
  spawn,
  stallSpeed,
  stepFlight,
} from '../../page/game/bay-flight/flight.js';

const original = globalThis.fetch;
globalThis.fetch = async (path) =>
  new Response(await readFile(new URL('../../page/game/bay-flight/' + path, import.meta.url)));
await loadTerrain();
globalThis.fetch = original;
const step = (s, input, seconds, stop = () => false) => {
  for (let i = 0; i < seconds * 100 && !s.fail && !stop(s); i++) stepFlight(s, input, 0.01);
  return s;
};
assert.equal(airports.length, 12);
assert.equal(strips.length, 26);
assert.equal(destinations.length, 52);
assert.ok(terrain(-15000, -15000) < 0);
// The default Easy flight is a straight-in approach. Each axis can be
// taken over without fighting the other assists or losing the centreline.
const initial = spawn();
const approach = initial.final;
assert.equal(approach.code + approach.id, 'SFO28R');
const [along, cross] = relative(approach, initial);
assert.ok(Math.abs(cross) < 0.01 && Math.abs(along + 3200) < 0.01);
assert.ok(!initial.ground && initial.gearDown && initial.flaps === 3 && initial.vs < 0);
assert.equal(spawn({ mode: 'sim' }).final, null);
assert.equal(spawn({ start: 'bay' }).final, null);
for (const sign of [-1, 1]) {
  const speedRun = step(spawn(), { power: sign }, 1.5);
  const throttle = speedRun.throttle;
  step(speedRun, {}, 3.5);
  assert.equal(speedRun.throttle, throttle);
  assert.ok(sign * (indicated(speedRun) - indicated(initial)) * kt > 4);
  const heightRun = step(spawn(), { pitch: sign }, 1.5);
  step(heightRun, {}, 3.5);
  assert.ok(Math.abs(indicated(heightRun) - indicated(initial)) * kt < 2);
  for (const s of [speedRun, heightRun]) {
    const [v, u] = relative(approach, s);
    const error = s.y - approach.y - s.a.gearY - glideHeight(approach, v);
    assert.ok(s === heightRun ? sign * error > 10 : Math.abs(error) < 1);
    assert.ok(Math.abs(u) < 1 && !s.fail && s.final === approach);
  }
}
step(initial, { pitch: 1, power: 1 }, 0.5);
assert.ok(initial.final && initial.manualPitch && initial.manualPower);
step(initial, { bank: 1 }, 0.5);
assert.equal(initial.final, null);
for (const r of destinations) {
  const trainer = lessonFlight('final', r);
  step(trainer, {}, 60, (s) => s.ground);
  assert.ok(trainer.landed && !trainer.fail, 'Short final ' + r.code + r.id);
  step(trainer, { brake: true }, 15);
  assert.ok(trainer.gs === 0 && !trainer.fail, 'Braking ' + r.code + r.id);
  for (let v = 0; v <= r.length; v += 60) {
    const p = at(r, v);
    assert.ok(Math.abs(terrain(p.x, p.z) - r.y) < 0.001, r.code + r.id);
  }
}
for (const a of fleet) {
  for (const mode of ['easy', 'sim']) {
    const s = spawn({ a, mode, start: 'runway' });
    step(s, { power: 1, pitch: mode === 'sim' ? 1 : 0 }, 80, (s) => !s.ground);
    assert.ok(!s.ground && !s.fail, a.name + ' takeoff ' + mode);
    step(s, {}, 22);
    assert.ok(!s.fail && s.agl > 35, a.name + ' climb ' + mode);
  }
  const f = spawn({ a, start: 'final' });
  step(f, {}, 295, (s) => s.ground);
  assert.ok(f.landed && !f.fail, a.name + ' approach');
  step(f, { brake: true }, 30);
  assert.equal(f.gs, 0);
  assert.ok(!f.fail);
}
// Compare identical flights with the same power setting. A press commands
// the panels (or idle on a prop), never the wheel brakes while airborne.
for (const a of fleet) {
  const options = { a, start: 'air' };
  const coast = step(spawn(options), {}, 5);
  const slow = spawn(options),
    target = slow.throttle;
  step(slow, { brake: true }, 0.2);
  assert.ok(slow.airbrake > 0 && slow.airbrake < 1);
  step(slow, { brake: true }, 4.8);
  assert.ok(!slow.wheelBrake && !slow.groundSpoilers && !slow.fail);
  assert.equal(slow.airbrake, 1);
  assert.ok((indicated(coast) - indicated(slow)) * kt > 8, a.name + ' brake effect');
  const braking = sampleFlight(slow, approach);
  assert.ok(braking.braking && braking.engines.every((e) => e.throttle === (a.prop ? 0 : target)));
  if (a.prop) assert.ok(slow.power < 0.01 && slow.burn < coast.burn);
  else assert.ok(stallSpeed(slow) > stallSpeed(coast) * 1.04);
  step(slow, {}, 0.2);
  assert.ok(!slow.brake && slow.airbrake > 0 && slow.airbrake < 1);
  step(slow, {}, 1.8);
  assert.equal(slow.airbrake, 0);
  assert.equal(slow.throttle, target);
  assert.ok(Math.abs(slow.power - target) < 0.01);
  const guided = step(spawn({ a }), { brake: true }, 3);
  assert.ok(guided.final && !guided.manualPitch && !guided.manualPower);
  step(guided, { brake: true }, 295, (s) => s.ground);
  assert.ok(guided.landed && guided.wheelBrake && !guided.fail, a.name + ' assisted braking');
  step(guided, {}, 0.7);
  assert.ok(!guided.wheelBrake && !guided.brake);
  assert.equal(guided.groundSpoilers, a.prop ? 0 : 1);
  step(guided, { brake: true }, 30);
  assert.ok(guided.gs === 0 && !guided.groundSpoilers && !guided.airbrake && !guided.fail);
}
const pulse = spawn({ start: 'air' });
autopilot(pulse, approach, 2300, 250);
step(pulse, { brake: true }, 0.01);
assert.equal(pulse.ap, null);
step(pulse, {}, 0.31);
assert.ok(pulse.airbrake > 0.45 && !pulse.wheelBrake);
step(pulse, {}, 0.6);
assert.ok(!pulse.brake && !pulse.airbrake);
const protectedFlight = spawn({ start: 'air' });
protectedFlight.speed = stallSpeed(protectedFlight) * 1.06;
step(protectedFlight, { brake: true }, 0.1);
assert.ok(protectedFlight.brake && !protectedFlight.airbrake);
const splitProp = spawn({ start: 'air', a: fleet.find((a) => a.name === 'King Air 350') });
linkThrottles(splitProp, false);
setThrottle(splitProp, 0.51, 0);
setThrottle(splitProp, 0.27, 1);
step(splitProp, { brake: true }, 1);
assert.deepEqual(
  sampleFlight(splitProp, approach).engines.map((e) => e.throttle),
  [0, 0],
);
step(splitProp, {}, 1);
assert.deepEqual(
  sampleFlight(splitProp, approach).engines.map((e) => e.throttle),
  [0.51, 0.27],
);
const sim = spawn({ mode: 'sim', start: 'air' });
const clean = step(spawn({ mode: 'sim', start: 'air' }), {}, 1);
step(sim, { brake: true }, 1);
assert.ok(sim.gLoad < clean.gLoad && sim.vs < clean.vs && sim.speed < clean.speed);
// Release a short tap just before touchdown. Only the ground spoilers
// should open, and adding thrust to go around must retract them again.
const touch = step(spawn(), {}, 90, (s) => s.agl < 0.35);
step(touch, { brake: true }, 0.01);
step(touch, {}, 1);
assert.ok(touch.landed && !touch.wheelBrake && !touch.brake && touch.groundSpoilers === 1);
step(touch, { power: 1 }, 1);
assert.equal(touch.groundSpoilers, 0);
assert.equal(touch.airbrake, 0);
const manualLanding = spawn({ mode: 'sim', start: 'final' });
Object.assign(manualLanding, at(approach, 150), {
  y: approach.y + manualLanding.a.gearY + 0.2,
  gamma: -0.025,
});
setThrottle(manualLanding, 0.6);
step(manualLanding, {}, 1);
assert.ok(manualLanding.landed && !manualLanding.fail && manualLanding.throttle === 0.6);
assert.equal(manualLanding.groundSpoilers, 0);
setThrottle(manualLanding, 0);
step(manualLanding, {}, 0.7);
assert.equal(manualLanding.groundSpoilers, 1);
function taxi(kind, brake) {
  const s = spawn({ start: 'runway', weather: { ...atmosphere(kind), wind: 0 } });
  s.gs = s.speed = 12;
  step(s, { brake }, 1);
  assert.ok(s.ground && !s.airbrake && !s.groundSpoilers && s.wheelBrake === brake);
  return s.gs;
}
assert.ok(taxi('clear', true) < taxi('snow', true) && taxi('snow', true) < taxi('clear', false));
function roll(payload, wind = 0) {
  const r = airports[0].strips[0];
  const s = spawn({ start: 'runway', payload, weather: { ...atmosphere('clear'), wind, from: 298 } });
  step(s, { power: 1 }, 80, (s) => !s.ground);
  assert.ok(!s.fail && !s.ground);
  return relative(r, s)[0];
}
assert.ok(roll(95) > roll(0) + 120);
assert.ok(roll(50, 28) < roll(50, 0) - 100);
assert.ok(stallSpeed(spawn({ fuel: 99 })) > stallSpeed(spawn({ fuel: 1 })));
const test = spawn({ mode: 'sim' }),
  dest = airports[0].strips[0];
const prevFuel = test.fuel;
autopilot(test, dest, 3000, 200);
step(test, {}, 112);
assert.ok(Math.abs(test.y * ft - 3000) < 10 && Math.abs(indicated(test) * kt - 200) < 1);
assert.ok(distance(test, dest) < 9100 && prevFuel > test.fuel);
step(test, { bank: 1 }, 0.5);
assert.equal(test.ap, null);
test.fuel = 0.0001;
step(test, { power: 1 }, 1);
assert.equal(test.fuel, 0);
assert.equal(test.burn, 0);
const s = spawn({ start: 'bay' });
s.gearDown = true;
step(s, {}, 3);
assert.equal(s.gear, 1);
s.gearDown = false;
step(s, {}, 3);
assert.equal(s.gear, 0);
const p = at(s, 90);
solid(p.x, p.z, 700, 30, 30, 0, 350);
assert.ok(!hits(p.x, 100, p.z));
step(s, {}, 1);
assert.equal(s.fail, 'impact');
// The cabin, HUD and AP use the same units, approach path and aircraft.
for (const a of fleet) {
  const f = spawn({ a });
  const d = sampleFlight(f, approach);
  assert.equal(d.ias, indicated(f) * kt);
  assert.equal(d.alt, f.y * ft);
  assert.equal(d.vs, f.vs * ft * 60);
  assert.equal(d.gear, 'DN');
  assert.equal(d.engines.length, a.engines);
  assert.ok(d.engines.every((e) => Math.abs(e.flow * a.engines - f.burn) < 1e-7));
  assert.ok(Math.abs(d.approach.loc) + Math.abs(d.approach.gs) < 1e-8);
  assert.ok(d.approach.inbound);
  assert.ok(guidance({ ...f, ...at(approach, -1200, 50) }, approach).loc < 0);
  assert.ok(guidance({ ...f, y: f.y + 26 }, approach).gs > 0);
  if (!a.fixed) {
    f.gearDown = false;
    step(f, {}, 1.1);
    assert.equal(sampleFlight(f, approach).gear, '↕');
    step(f, {}, 2);
    assert.equal(sampleFlight(f, approach).gear, 'UP');
  }
  f.fuel = 0;
  const dry = sampleFlight(f, approach);
  assert.equal(dry.power, 0);
  for (const e of dry.engines) assert.equal(e.n1 + e.power + e.rpm + e.flow, 0);
  const air = spawn({ a, start: 'bay', weather: atmosphere('wind') });
  const { x, z } = air;
  step(air, { bank: 0.7, pitch: 0.6, yaw: 0.4, power: 1 }, 0.01);
  const moving = sampleFlight(air, approach, { yaw: 0.4 });
  assert.ok(Math.abs(wrap(moving.track - Math.atan2(air.x - x, z - air.z))) < 1e-6);
  assert.ok(moving.turn > 0 && moving.yaw === 0.4);
  selectTarget(air, approach, 'speed', 1000);
  selectTarget(air, approach, 'altitude', 2500);
  selectTarget(air, approach, 'h', 362 * rad);
  assert.equal(air.ap, null);
  assert.equal(targets(air, approach).speed, speedLimits(air)[1]);
  engageSelected(air, approach);
  assert.equal(air.ap.dest, null);
  assert.ok(Math.abs(air.ap.h - 2 * rad) < 1e-8);
  assert.equal(air.ap.altitude, 2500 / ft);
  selectTarget(air, approach, 'nav', true);
  assert.equal(air.ap.dest, approach);
  selectTarget(air, approach, 'altitude', 2000);
  assert.equal(air.ap.altitude, 2000 / ft);
  selectTarget(air, approach, 'speed', -18);
  assert.equal(air.ap.speed, speedLimits(air)[0] / kt);
  step(air, { pitch: 0.4 }, 0.02);
  assert.equal(air.ap, null);
  const ground = spawn({ a, start: 'runway' });
  engageSelected(ground, approach);
  assert.equal(ground.ap, null);
  assert.equal(sampleFlight(ground, approach).eta, null);
  // Separate lever response and differential thrust, also on four-engine jets.
  const plane = spawn({ a, start: 'air', weather: { ...atmosphere('clear'), wind: 0 } });
  setThrottle(plane, 0.35);
  linkThrottles(plane, false);
  if (a.engines === 1) {
    assert.ok(plane.linked);
    continue;
  }
  const h0 = plane.h;
  setThrottle(plane, 1, 0);
  assert.equal(plane.engines.at(-1).throttle, 0.35);
  assert.ok(Math.abs(plane.throttle - (0.35 + 0.65 / a.engines)) < 1e-7);
  step(plane, {}, 1);
  const eng = sampleFlight(plane, approach).engines;
  assert.ok(eng[0].power > eng[1].power && eng[0].power < 1);
  assert.ok(eng[0].flow > eng[1].flow && (a.prop ? eng[0].rpm > eng[1].rpm : eng[0].n1 > eng[1].n1));
  assert.equal(
    eng.reduce((sum, e) => sum + e.flow, 0),
    plane.burn,
  );
  assert.ok(plane.engineYaw > 0 && wrap(plane.h - h0) > 0);
  setThrottle(plane, 0, 0);
  setThrottle(plane, 1, a.engines - 1);
  step(plane, {}, 1);
  assert.ok(plane.engineYaw < 0);
  const total = plane.throttle;
  linkThrottles(plane);
  assert.ok(plane.engines.every((e) => e.throttle === total));
  step(plane, {}, 6);
  assert.ok(Math.abs(plane.asymmetry) < 0.002);
  linkThrottles(plane, false);
  setThrottle(plane, 0, 0);
  step(plane, { power: 1 }, 0.03);
  assert.ok(plane.linked && plane.engines.every((e) => e.throttle === plane.throttle));
  linkThrottles(plane, false);
  setThrottle(plane, 0.13, 0);
  engageSelected(plane, approach);
  assert.ok(plane.ap && plane.linked && plane.engines.every((e) => e.throttle === plane.throttle));
}
console.log(
  'All flight dynamics checks passed. Takeoff roll in metres (empty payload, 95%, 50% with 28 kt headwind)',
  [roll(0), roll(95), roll(50, 28)].map(Math.round),
);

// Injected into the game module only for this test. Render the same instant twice
// with a 1 cm camera shift. Large changes below the horizon expose z-fighting.
async function sampleGround() {
  const gl = gpu.getContext();
  const w = gl.drawingBufferWidth,
    h = Math.floor(gl.drawingBufferHeight * 0.64);
  const sample = (x, y, z, heading) => {
    Object.assign(state, { x, y, z, h: heading });
    landscape(state);
    model.group.visible = false;
    cam.position.set(x, y, z);
    cam.rotation.set(-0.15, -heading, 0, 'YXZ');
    cam.updateProjectionMatrix();
    sky.paint(cam, state, 1, 'day', model.group, false);
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels;
  };
  const counts = [];
  for (const [x, y, z, heading] of [
    [-15440, 445, -14070, -0.88],
    [-1600, 260, -13400, Math.PI],
    [-8400, 320, 7030, -2.05],
    [1920, 250, -11800, -2.4],
    [-15500, 220, -20900, 2.9],
    [20640, 480, 27510, 2.2],
  ]) {
    sample(x, y, z, heading);
    await new Promise((resolve) => setTimeout(resolve, 450));
    const a = sample(x, y, z, heading),
      b = sample(x + 0.01, y, z, heading);
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) {
      const diff = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      if (diff > 110) changed++;
    }
    if (!a.some((channel) => channel > 0 && channel < 255)) throw new Error('Empty framebuffer');
    counts.push(changed);
  }
  return counts;
}

if (process.argv.includes('--browser')) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await b.newPage({ viewport: { width: 960, height: 640 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.addInitScript(() => {
      localStorage.setItem('app_lang', 'pt');
      window.AudioContext = class extends AudioContext {
        createDynamicsCompressor() {
          const node = super.createDynamicsCompressor();
          const analyser = this.createAnalyser();
          node.connect(analyser);
          window.amplitude = () => {
            const buf = new Float32Array(analyser.fftSize);
            analyser.getFloatTimeDomainData(buf);
            return Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / buf.length);
          };
          return node;
        }
      };
    });
    await page.goto((process.env.VC_URL || 'http://127.0.0.1:8778/page') + '/game/bay-flight/');
    await page.waitForSelector('body.ready');
    assert.match(await page.textContent('#status'), /SFO 28R · Aproximação assistida/);
    await page.click('#mode');
    assert.equal(await page.inputValue('#start'), 'final');
    await page.selectOption('#difficulty', 'sim');
    assert.equal(await page.inputValue('#start'), 'bay');
    await page.selectOption('#difficulty', 'easy');
    assert.equal(await page.inputValue('#start'), 'final');
    await page.click('#close');
    const lessonStep = (name) => page.waitForSelector('#coach[data-step="' + name + '"]');
    const holdUntil = async (key, name) => {
      await page.keyboard.down(key);
      await lessonStep(name);
      await page.keyboard.up(key);
    };
    await page.click('#learn');
    await holdUntil('w', 'lessonTakeoff');
    await lessonStep('lessonClimb');
    await holdUntil('ArrowUp', 'lessonTurn');
    await holdUntil('ArrowLeft', 'lessonCamera');
    await page.keyboard.press('c');
    await lessonStep('lessonPanel');
    await page.waitForSelector('#inspect.focusControl');
    await page.keyboard.press('x');
    await page.waitForFunction(() => document.querySelector('#deckList').value === 'six');
    assert.match(await page.textContent('#lessonText'), /horizonte/);
    await page.click('#inspect');
    await lessonStep('lessonMap');
    await page.keyboard.press('m');
    await page.selectOption('#dest', 'SJC');
    await page.click('#direct');
    await lessonStep('lessonLand');
    await lessonStep('lessonStop');
    await holdUntil('Space', 'lessonDone');
    await page.click('#continueLesson');
    assert.equal(await page.isVisible('#learn'), false);
    assert.match(await page.textContent('#pick strong'), /A320neo/);
    await page.click('#fly');
    await page.waitForFunction(() => window.amplitude?.() > 0.001);
    await page.keyboard.down('Space');
    await page.waitForFunction(() => document.querySelector('#brakeState').innerText === 'Aerofreio · 100%');
    assert.ok(await page.isVisible('#brakeState'));
    await page.keyboard.press('c');
    await page.waitForSelector('body.cabin #brakeState');
    await page.keyboard.up('Space');
    await page.waitForSelector('#brakeState', { state: 'hidden' });
    await page.keyboard.press('c');
    assert.match(await page.innerText('#status'), /Aproximação assistida/);
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('Altitude manual'),
    );
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('w');
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('Alinhamento assistido'),
    );
    await page.keyboard.up('w');
    await page.keyboard.press('p');
    await page.click('#retryApproach');
    assert.match(await page.textContent('#status'), /Aproximação assistida/);
    await page.click('#sound');
    await page.click('#mute');
    await page.waitForFunction(() => window.amplitude() < 0.0001);
    await page.keyboard.press('c');
    await page.waitForSelector('body.cabin');
    await page.keyboard.press('p');
    for (const lang of ['ja', 'en', 'pt']) {
      await page.selectOption('#lang-switcher', lang);
      await page.keyboard.press('?');
      await page.waitForSelector('#manual');
      await page.keyboard.press('Escape');
      assert.ok(
        await page.evaluate(() => document.body.scrollHeight <= 640 && document.body.scrollWidth <= 960),
      );
    }
    await page.keyboard.press('m');
    await page.selectOption('#dest', 'SJC');
    await page.click('#direct');
    assert.match(await page.textContent('#target'), /SJC/);
    for (const kind of ['storm', 'snow', 'wind', 'rain', 'overcast', 'clear']) {
      await page.keyboard.press('k');
      await page.selectOption('#sky', kind);
      await page.click('#apply');
    }
    await page.keyboard.press('c');
    await page.keyboard.press('b');
    assert.equal(await page.locator('#airfieldList button').count(), 12);
    await page.click('[data-code="RHV"]');
    await page.click('[data-code="OAK"]');
    await page.selectOption('#departRunway', '13L');
    await page.click('#lightPlane');
    await page.click('#depart');
    await page.keyboard.press('p');
    assert.match(await page.textContent('#target'), /OAK/);
    assert.match(await page.textContent('#pick small'), /RHV · 13L/);
    await page.click('#help');
    await page.click('#replay');
    await page.click('#leave');
    assert.match(await page.textContent('#target'), /OAK/);
    assert.match(await page.textContent('#pick small'), /RHV · 13L/);
    await page.click('#fields');
    await page.click('#toAirport');
    await page.click('[data-code="CA35"]');
    await page.click('#practice');
    await page.keyboard.press('p');
    assert.match(await page.textContent('#target'), /CA35/);
    await page.keyboard.press('h');
    await page.selectOption('#origin', 'SFO');
    await page.selectOption('#start', 'bay');
    await page.selectOption('#origin', 'OAK');
    assert.equal(await page.inputValue('#start'), 'runway');
    await page.click('#close');
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('h');
      await page.selectOption('#aircraft', String(i));
      await page.selectOption('#start', 'runway');
      await page.click('#new');
      await page.keyboard.press('p');
    }
    // Use the scene's actual spatial index, including bridge supports and terminals.
    const checkRegion = async (count) =>
      page.evaluate(async (expected) => {
        const { destinations, overflights, coordinates, project } = await import('./geography.js');
        const { spawn, stepFlight, fleet } = await import('./flight.js');
        const { lessonFlight } = await import('./lesson.js');
        const bad = [];
        if (destinations.length !== expected) bad.push(['runway count', destinations.length]);
        for (const r of destinations) {
          const { lat, lon } = coordinates(r),
            pos = project(lon, lat);
          if (Math.hypot(r.x - pos.x, r.z - pos.z) > 0.001) bad.push(['projection', r.code, r.id]);
          const s = spawn({ start: 'final', a: r.length < 1800 ? fleet[10] : fleet[0], r });
          while (!s.ground && !s.fail && s.time < 300) stepFlight(s, {}, 1 / 60);
          if (!s.landed) bad.push(['arrival', r.code, r.id, s.fail]);
          const d = spawn({ start: 'runway', a: fleet[10], r });
          for (let i = 0; i < 1800; i++) stepFlight(d, { power: 1 }, 1 / 60);
          if (d.fail || d.ground) bad.push(['departure', r.code, r.id, d.fail]);
          const short = lessonFlight('final', r);
          while (!short.ground && !short.fail && short.time < 60) stepFlight(short, {}, 1 / 60);
          if (!short.landed) bad.push(['short final', r.code, r.id, short.fail]);
        }
        for (const city in overflights) {
          const s = spawn({ start: 'bay', city });
          for (let i = 0; i < 3600; i++) stepFlight(s, {}, 1 / 60);
          if (s.fail) bad.push(['sightseeing', city, s.fail]);
        }
        return bad;
      }, count);
    assert.deepEqual(await checkRegion(52), []);
    const travel = async (selector) => {
      await page.keyboard.press('v');
      await page.click('#worlds ' + selector);
      await page.waitForSelector('body.ready');
    };
    await travel('[data-plan="tokyo"]');
    await page.waitForSelector('#directory');
    assert.equal(await page.locator('#airfieldList button').count(), 3);
    assert.match(await page.textContent('#distance'), /HND → NRT/);
    await page.click('#reverse');
    assert.match(await page.textContent('#distance'), /NRT → HND/);
    await page.click('#reverse');
    await page.click('#depart');
    await page.keyboard.press('p');
    assert.match(await page.textContent('#target'), /NRT/);
    assert.match(await page.textContent('#pick small'), /HND/);
    await page.click('#systems');
    assert.match(await page.textContent('#telemetry'), /139\.8/);
    await page.click('#close');
    assert.deepEqual(await checkRegion(14), []);
    // Cross the complete HND–NRT corridor in both directions using the
    // loaded collision index, with no repositioning or map change.
    const routes = await page.evaluate(async () => {
      const { airports, distance } = await import('./geography.js');
      const { spawn, autopilot, stepFlight } = await import('./flight.js');
      const results = [];
      for (const [from, to] of [
        [0, 1],
        [1, 0],
      ]) {
        const r = airports[from].strips[0],
          target = airports[to].strips[0];
        const s = spawn({ start: 'runway', r });
        while (!s.fail && s.time < 100 && s.agl < 150) stepFlight(s, { power: 1 }, 0.01);
        s.gearDown = false;
        s.flaps = 0;
        autopilot(s, target, 4000, 222);
        while (!s.fail && s.time < 900 && distance(s, target) > 950) stepFlight(s, {}, 1 / 60);
        if (!s.fail && distance(s, target) <= 950) results.push(r.code + '-' + target.code);
      }
      return results;
    });
    assert.deepEqual(routes, ['HND-NRT', 'NRT-HND']);
    await travel('[data-airport="NRT"]');
    assert.match(await page.textContent('#status'), /NRT 34L/);
    await travel('[data-city="tokyo"]');
    assert.match(await page.textContent('#pick small'), /Tóquio/);
    await page.click('#help');
    await page.click('#replay');
    assert.match(await page.textContent('#target'), /NRT/);
    await page.click('#leave');
    await travel('[data-airport="SFO"]');
    assert.match(await page.textContent('#status'), /SFO 28R/);
    await page.route('**/bay-flight/app.js', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replaceAll(
        'requestAnimationFrame(frame);',
        'window.sampleGround = sampleGround;',
      );
      await route.fulfill({ response, body: body + '\n' + sampleGround.toString() });
    });
    await page.reload();
    await page.waitForFunction(() => typeof window.sampleGround === 'function');
    const changes = await page.evaluate(() => window.sampleGround());
    console.log('Strong ground pixel changes after a 1 cm camera shift', changes);
    assert.ok(
      changes.every((n) => n < 250),
      'Excessive ground shimmer',
    );
    // Look straight at each flight deck from outside. Both windshields
    // must be visible from the front, with no fuselage covering the glass.
    const issues = await page.evaluate(async () => {
      const T = await import('three');
      const { aircraft } = await import('./aircraft.js');
      const { fleet, spawn } = await import('./flight.js');
      const failures = [];
      const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, 1));
      for (const a of fleet) {
        const plane = aircraft(a, { horizon: { value: new T.Color() } });
        const nose = plane.group.children.filter((m) => ['fuselage', 'windshield'].includes(m.name));
        for (const mesh of nose) {
          const { attributes, index } = mesh.geometry;
          if (!Object.values(attributes).every((attr) => attr.array.every(Number.isFinite)))
            failures.push([a.name, 'invalid vertex']);
          if (index.array.some((i) => i >= attributes.position.count)) failures.push([a.name, 'index']);
        }
        for (const side of [-1, 1]) {
          let glass = 0;
          for (let y = 0.1; y < 1; y += 0.04) {
            ray.ray.origin.set(side * 0.18 * a.radius, y * a.radius, -a.length);
            const [hit] = ray.intersectObjects(nose);
            if (hit?.object.name === 'windshield' && hit.face.normal.z < 0) glass++;
          }
          if (glass < 4) failures.push([a.name, 'obstructed windshield', side]);
        }
        // Check actual vertex heights on both wings, independent of the
        // location and pitch of the aircraft. A lamp alone is not a brake.
        const panels = plane.group.children.filter((m) => m.name === 'spoiler');
        if (a.prop ? panels.length !== 0 : panels.length < 4) failures.push([a.name, 'spoiler count']);
        const s = spawn({ a, start: 'air' });
        Object.assign(s, { x: 0, y: 0, z: 0, h: 0, pitch: 0 });
        function heights(airbrake, groundSpoilers) {
          plane.update({ ...s, airbrake, groundSpoilers }, 0, 0);
          plane.group.updateMatrixWorld(true);
          return panels.map((m) => new T.Box3().setFromObject(m, true).max.y);
        }
        const retracted = heights(0, 0),
          flight = heights(1, 0),
          landing = heights(1, 1);
        const raised = flight.filter((h, i) => h > retracted[i] + 0.1);
        if (!a.prop && raised.length < 4) failures.push([a.name, 'flight spoilers not raised']);
        for (let i = 0; i < panels.length; i++) {
          if (!(landing[i] > flight[i] + 0.02)) failures.push([a.name, 'ground spoilers', i]);
          const other = panels.findIndex((m) => m.position.x === -panels[i].position.x);
          if (other < 0 || Math.abs(flight[other] - flight[i]) > 1e-6)
            failures.push([a.name, 'asymmetric spoiler', i]);
        }
        if (heights(0, 0).some((y, i) => y !== retracted[i])) failures.push([a.name, 'stuck spoiler']);
        plane.dispose();
      }
      return failures;
    });
    assert.deepEqual(issues, []);
    await testFlightDeck(page);
    assert.deepEqual(errors, []);
    console.log(
      'Chrome passed with both maps, sightseeing, tutorial, airports, rendering, audio, locale, weather, route, aircraft, 66 approaches and 66 departures.',
    );
  } finally {
    await b.close();
  }
}
