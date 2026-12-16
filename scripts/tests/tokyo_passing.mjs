// Run with page/ served at VC_URL. Use the actual Tesla steering and tyre model
// on a repeatable straight block, then drive a delivery in live city traffic.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
async function check(model) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const start = Tokyo.life;
      // Let the test clock advance the city, so rendering and map clicks
      // cannot put traffic in a different phase before the drive.
      Tokyo.life = (...args) => {
        window.honks = 0;
        const sound = args[2];
        const honk = sound.honk;
        sound.honk = () => {
          window.honks++;
          honk();
        };
        window.life = start(...args);
        window.step = life.step;
        life.step = () => {};
        return life;
      };
    }),
  );
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
  await ready();
  await page.keyboard.press('m');
  await page.click('#' + model);
  await ready();
  await page.keyboard.press('f');
  await page.waitForSelector('#pilot:visible');
  assert.equal(await page.evaluate(() => life.player.car.type), model);
  if (model === 'cybertruck') {
    const restored = await page.evaluate(() => {
      const url = new URL(Tokyo.position.link(life, false));
      const pose = Tokyo.position.fromLink(url.hash.slice(6), life, () => {});
      return pose?.driving && life.cars[pose.vehicle.id] === life.player.car;
    });
    assert(restored);
    await page.reload();
    await ready();
    await page.waitForFunction(() => life.player.car?.type === 'cybertruck');
  }
  const results = await page.evaluate(() => {
    const { network, floor, walkable, express } = Tokyo;
    const { car } = life.player;
    const driving = Tokyo.driving({
      rain: { value: 0 },
      snow: { value: 0 },
      night: { value: 0 },
      clock: { value: 0 },
    });
    const edge = {
      a: { x: 0, z: 0, edges: [] },
      b: { x: 0, z: -700, edges: [] },
      angle: 0,
      one: true,
      w: 5,
      len: 700,
    };
    const results = {};
    const dt = 1 / 60;
    try {
      Tokyo.network = { snap: (p) => ({ ...p, edge, f: -p.z / 700 }) };
      for (const mode of ['clear', 'pass', 'sidewalk', 'blocked', 'crossing', 'express']) {
        const highway = mode === 'express',
          crossing = mode === 'crossing';
        const track = express.roads[0];
        const p = { x: 0, z: 0, angle: 0, view: 0, speed: 0, car };
        if (highway) Object.assign(p, express.pose(track, 100, express.leftLane));
        Object.assign(car, { auto: true, steer: 0, throttle: 0, slip: 0, shift: 0, pavement: 0 });
        car.g.rotation.z = 0;
        const traffic = {
          x: 0,
          z: -41,
          angle: 0,
          type: 'sedan',
          velocity: 6,
          g: { visible: mode !== 'clear' && !crossing },
        };
        if (highway) traffic.express = { id: track.id, s: 152, side: express.leftLane };
        const narrow = mode === 'sidewalk' || mode === 'blocked';
        Tokyo.floor = (p) => (narrow && p.x < -1.8 ? 0.125 : 0);
        Tokyo.walkable = (p) => p.x >= -3.65 && p.x <= (narrow ? 0.55 : 3.65);
        const walkers =
          mode === 'blocked' ? [{ root: { visible: true, position: { x: -2.7, z: -39 } } }] : [];
        if (crossing) {
          Tokyo.walkable = (p) => Math.abs(p.x) < 0.65;
          walkers.push({
            root: { visible: true, rotation: { y: 0 }, position: { x: -4.7, z: -40 } },
            pace: 1.4,
          });
        }
        if (narrow) traffic.velocity = 0;
        const pilot = Tokyo.pilot(
          p,
          highway ? [] : [traffic],
          walkers,
          () => true,
          driving,
          highway ? [traffic] : [],
        );
        pilot.hacked = true;
        if (!pilot.start({ key: 'custom', parking: { x: 0, z: -650 } })) throw Error('No route');
        let peak = 0,
          min = Infinity,
          passed = false,
          curb = false,
          returned = false;
        for (let i = 0; i < 900 && pilot.active; i++) {
          const cmd = pilot.controls({ turn: 0, drive: 0, look: 0 }, dt, i * dt);
          driving.drive(p, dt, cmd, () => true);
          if (crossing) {
            const person = walkers[0].root.position;
            person.x += dt * walkers[0].pace;
            if (Math.abs(p.z - person.z) < 2.6 && Math.abs(p.x - person.x) < 1.35)
              throw Error('Crossing pedestrian contact');
          }
          if (highway) traffic.express.s += dt * traffic.velocity;
          else traffic.z -= dt * traffic.velocity;
          const gap = highway ? traffic.express.s - p.express.s : p.z - traffic.z;
          const side = highway ? p.express.side - express.leftLane : p.x;
          if (Math.abs(gap) < 4.8) min = Math.min(min, Math.abs(side));
          if (gap < -5) passed = true;
          if (passed && Math.abs(side) < 0.3) returned = true;
          curb ||= Tokyo.floor(p) > 0;
          peak = Math.max(peak, p.speed);
          if (mode !== 'clear' && returned) break;
        }
        results[mode] = { peak, min, passed, returned, curb, speed: p.speed, x: p.x, z: p.z };
      }
      // A wide two-way block, then its mirror-image right and left corners.
      // Run the real tyre model, recording the slip and heading at the exit.
      function manoeuvre(bend, hacked, occupied = false) {
        const back = bend === Math.PI;
        const road = { ...edge, one: !back, w: back ? 20 : 5, len: 100,
          a: { x: 0, z: 0, edges: [] }, b: { x: 0, z: -100, edges: [] } };
        const exit = { ...road, angle: bend, a: road.b, b: { x: 100 * Math.sign(bend), z: -100, edges: [] } };
        if (!back) road.b.edges.push(exit);
        const p = { x: back ? -4.48 : 0, z: -50, angle: 0, view: 0, speed: 0, car };
        const goal = back ? { x: 4.48, z: -5 } : { x: 70 * Math.sign(bend), z: -100 };
        Tokyo.network = { snap: q => q === goal && !back ? { ...goal, edge: exit, f: 0.7 } :
          { x: 0, z: q.z, edge: road, f: -q.z / 100 } };
        Tokyo.floor = () => 0;
        Tokyo.walkable = () => true;
        Object.assign(car, { steer: 0, throttle: 0, slip: 0, shift: 0, pavement: 0 });
        const walkers = occupied ? [{ root: { visible: true, position: { x: -3, z: -55 } } }] : [];
        let slip = 0;
        const pilot = Tokyo.pilot(p, [], walkers, () => true, driving, [], undefined, [],
          at => !back || Math.abs(at.x) < 9);
        pilot.hacked = hacked;
        const started = pilot.start({ key: 'custom', parking: goal });
        for (let i = 0; i < 1500 && pilot.active; i++) {
          const cmd = pilot.controls({ drive: 0, turn: 0, look: 0 }, dt, i * dt);
          driving.drive(p, dt, cmd, () => true);
          slip = Math.max(slip, Math.abs(car.slip));
        }
        return { started, slip, angle: p.angle, distance: Tokyo.distance(p, goal) };
      }
      results.turns = [Math.PI, Math.PI / 2, -Math.PI / 2].map(angle => manoeuvre(angle, true));
      results.normal = manoeuvre(Math.PI / 2, false);
      results.occupied = manoeuvre(Math.PI, true, true);
      const node = (x, z) => ({ x, z, edges: [] });
      function link(a, b) {
        const road = { a, b, angle: Tokyo.bearing(a, b), len: Tokyo.distance(a, b), one: true, w: 5 };
        a.edges.push(road);
        b.edges.push(road);
        return road;
      }
      // At a blocked junction the initial GPS turn has no clearance.
      // The opposite branch leads back to the same destination via a loop.
      function junction(sign, hacked, obstacle) {
        const mirror = (x, z) => node(sign * x, z);
        const cross = mirror(0, 0), left = mirror(-30, 0), right = mirror(30, 0);
        const far = mirror(30, -30), back = mirror(-30, -30);
        const approach = link(mirror(0, 40), cross);
        link(cross, left);
        link(cross, right);
        link(right, far);
        link(far, back);
        link(back, left);
        const finish = link(left, mirror(-60, 0));
        const goal = { x: -50 * sign, z: 0 };
        const p = { x: 0, z: obstacle === 'late' ? 0.5 : 2.5, speed: 0, angle: 0, view: 0, car };
        Tokyo.network = { snap: q => q === goal ? { ...goal, edge: finish, f: 2 / 3 } :
          { x: 0, z: q.z, edge: approach, f: 1 - q.z / 40 } };
        Object.assign(car, { steer: 0, throttle: 0, slip: 0, shift: 0, pavement: 0 });
        const clear = at => {
          if (obstacle === 'boxed') return false;
          if (at.z > -3 && at.z < 3 && at.x * sign < 0 && at.x * sign > -8) return false;
          return obstacle !== 'reverse' || at.z > 2.49 || at.z < 0 || Math.abs(at.x) > 0.35;
        };
        const pilot = Tokyo.pilot(p, [], [], () => true, driving, [], undefined, [], clear);
        pilot.hacked = hacked;
        const destination = { key: 'custom', parking: goal };
        if (!pilot.start(destination) || pilot.guide().points.find(q => Math.abs(q.x) > 1).x * sign >= 0) throw Error('Initial turn');
        let opposite = false, reversed = false;
        const signals = Tokyo.signals;
        try {
          Tokyo.signals = { ...signals, stopDistance: () => obstacle === 'red' ? 0 : Infinity, mandatory: () => Infinity };
          for (let i = 0; i < 2400 && pilot.active; i++) {
            const cmd = pilot.controls({ drive: 0, turn: 0, look: 0 }, dt, i * dt);
            driving.drive(p, dt, cmd, clear);
            if (pilot.active && pilot.destination !== destination) throw Error('Destination lost');
            opposite ||= p.x * sign > 10;
            reversed ||= p.speed < -0.2;
            if (i === 480 && (obstacle === 'red' || obstacle === 'boxed')) break;
          }
          return { opposite, reversed, x: p.x, z: p.z, active: pilot.active, gap: Tokyo.distance(p, goal) };
        } finally {
          Tokyo.signals = signals;
        }
      }
      results.detours = [
        junction(1, true), junction(-1, false), junction(1, true, 'reverse'), junction(1, false, 'late'),
      ];
      results.wait = [junction(1, false, 'red'), junction(1, true, 'boxed')];

      // A one-way block faces us. Normal navigation must go around it,
      // even if the driver changes modes with the shortcut selected.
      const near = node(0, 0), far = node(0, -170);
      const approach = link(node(0, 40), near);
      link(far, near);
      const right = node(50, 0), back = node(50, -170);
      link(near, right);
      link(right, back);
      link(back, far);
      const finish = link(far, node(0, -230));
      const goal = { x: 0, z: -210 };
      Tokyo.network = { snap: q => q === goal ? { ...goal, edge: finish, f: 2 / 3 } :
        { x: 0, z: q.z, edge: approach, f: 1 - q.z / 40 } };
      const input = { drive: 0, turn: 0, look: 0 };
      const p = { x: 0, z: 20, speed: 0, angle: 0, view: 0, car };
      Object.assign(car, { steer: 0, throttle: 0, slip: 0, shift: 0, pavement: 0 });
      const pilot = Tokyo.pilot(p, [], [], () => true, driving, []);
      pilot.start({ key: 'custom', parking: goal });
      results.routes = [false, true, false, true].map(hacked => {
        pilot.hacked = hacked;
        return pilot.guide().length;
      });
      const signals = Tokyo.signals;
      try {
        Tokyo.signals = { stopDistance: () => 0, mandatory: () => 0 };
        let peak = 0;
        for (let i = 0; i < 1200 && pilot.active; i++) {
          driving.drive(p, dt, pilot.controls(input, dt, i * dt), () => true);
          peak = Math.max(peak, p.speed);
        }
        results.shortcut = { peak, gap: Tokyo.distance(p, goal) };
      } finally {
        Tokyo.signals = signals;
      }

      // An oncoming car enters the horizon after we cross the centre line.
      results.avenues = [8, 13].map(width => {
        const avenue = { ...edge, one: false, w: width };
        Tokyo.network = { snap: q => ({ x: 0, z: q.z, edge: avenue, f: -q.z / 700 }) };
        Tokyo.walkable = q => Math.abs(q.x) < width / 2 - 1;
        const lane = Tokyo.trafficLane(avenue, 1);
        Object.assign(p, { x: lane, z: 0, speed: 0, angle: 0 });
        Object.assign(car, { steer: 0, throttle: 0, slip: 0, shift: 0, pavement: 0 });
        const oncoming = { x: -lane, z: -215, angle: Math.PI, velocity: 13, type: 'sedan', g: { visible: true } };
        const driver = Tokyo.pilot(p, [oncoming], [], () => true, driving, []);
        driver.hacked = true;
        const end = { x: lane, z: -600 };
        driver.start({ key: 'custom', parking: end });
        let across = 0, clearance = Infinity, peak = 0;
        for (let i = 0; i < 1800 && driver.active; i++) {
          driving.drive(p, dt, driver.controls(input, dt, i * dt), () => true);
          oncoming.z += dt * oncoming.velocity;
          if (p.z > oncoming.z) across = Math.max(across, p.x);
          if (Math.abs(oncoming.z - p.z) < 5) clearance = Math.min(clearance, oncoming.x - p.x);
          peak = Math.max(peak, p.speed);
        }
        return { width, across, clearance, peak, gap: Tokyo.distance(p, end) };
      });
    } finally {
      Object.assign(Tokyo, { network, floor, walkable });
      Object.assign(car, { steer: 0, slip: 0, throttle: 0, pavement: 0, auto: false });
    }
    return results;
  });

  assert.deepEqual(results.routes, [330, 230, 330, 230]);
  assert(results.shortcut.peak > 35 && results.shortcut.gap < 2, JSON.stringify(results.shortcut));
  for (const test of results.avenues) {
    const { across, clearance, peak, gap } = test;
    assert(across > 1 && clearance > 2.2 && clearance < Infinity && gap < 2, JSON.stringify(test));
    assert(peak > (model === 'cybertruck' ? 55 : 60), JSON.stringify(test));
  }
  for (const r of results.detours) assert(r.opposite && r.gap < 2, JSON.stringify(r));
  assert(results.detours[2].reversed);
  for (const r of results.wait) assert(r.active && !r.reversed && r.x === 0 && r.z === 2.5, JSON.stringify(r));
  for (const [i, turn] of results.turns.entries()) {
    const angle = [Math.PI, Math.PI / 2, -Math.PI / 2][i];
    assert(turn.started && turn.slip > 0.24, JSON.stringify(turn));
    assert(Math.abs(turn.angle - angle) < 0.1 && turn.distance < 2, JSON.stringify(turn));
  }
  assert(results.normal.started && !results.normal.slip);
  assert(!results.occupied.started && !results.occupied.slip);
  assert(results.clear.peak > (model === 'cybertruck' ? 54 : 60));
  for (const mode of ['pass', 'sidewalk', 'express']) {
    const r = results[mode];
    assert(r.passed && r.returned && r.min > 2, mode);
  }
  assert(results.sidewalk.curb && !results.pass.curb);
  assert(results.crossing.passed);
  assert(!results.blocked.passed && results.blocked.z > -36 && results.blocked.speed < 0.2);
  await page.click('#hacked');
  await page.click('#pilot');
  await page.click('#auto-job');
  assert.equal(await page.evaluate(() => window.honks), 0);
  await page.click('#horn');
  assert.equal(await page.evaluate(() => window.honks), 1);
  const trip = await page.evaluate(() => {
    const { player, pilot, fares, pursuit } = life;
    if (!pilot.active || !pilot.hacked || pilot.destination !== fares.target) throw Error('Missing route');
    const car = player.car,
      input = { drive: 0, turn: 0, look: 0, strafe: 0 };
    const start = fares.balance,
      fare = fares.fare;
    let peak = 0;
    for (let i = 0; i < 5400 && player.car; i++) {
      window.step(1 / 60, i / 60, input);
      peak = Math.max(peak, player.speed);
      if (pursuit.wanted || life.people.some((a) => a.recovery)) throw Error('Pedestrian contact');
    }
    return { peak, damage: car.damage, delivered: !player.car && fares.balance === start + fare };
  });
  assert.equal(await page.evaluate(() => window.honks), 1, 'Autopilot honked without input');
  assert(trip.delivered && trip.damage === 0 && trip.peak > 14, JSON.stringify(trip));
  assert.deepEqual(errors, []);
  console.log(
    'PASS ' + model + ' wrong-way shortcuts, oncoming traffic, detours, reversing, manual horn, sliding turns, overtaking, pedestrian stop, express lane changes and city delivery.',
    trip,
  );
  await page.close();
}
try {
  await check('tesla');
  await check('cybertruck');
} finally {
  await browser.close();
}
