import assert from 'node:assert/strict';
import {
  world,
  join,
  vehicle,
  command,
  restoreCrowd,
  driver,
  garage,
  move,
  step,
  pose,
  dt,
  prices,
} from '../../../page/game/hydratation-city/core.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { gearLimits, isTesla } from '../../../page/game/hydratation-city/drivetrain.js';
import { halfWidth, halfLength, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import {
  accesses,
  buyer,
  drop,
  dist,
  point,
  inner,
  outer,
  regional,
  PI,
  stopLine,
} from '../../../page/game/hydratation-city/world.js';

const types = ['tesla', 'cybertruck', 'modely'];
const save = world();
save.cars = save.cars.filter((c) => !isTesla(c));
delete save.electricParking;
restoreCrowd(save);
restoreCrowd(save);
assert.deepEqual(
  save.cars.filter(isTesla).map((c) => c.type),
  types,
);
save.cars = save.cars.filter((c) => c.type !== 'tesla');
restoreCrowd(save);
assert.deepEqual(save.cars.filter(isTesla).map((c) => c.type), ['cybertruck', 'modely']);
assert.equal(createPilot().start(vehicle('c', 'car', -240, 3), drop), false);

function scene(type, quick = false) {
  const w = world(),
    p = join(w, 'local', 'Sol'),
    c = w.cars.find((o) => o.type === type && !o.ai);
  w.cars = [c];
  w.people = [];
  Object.assign(c, { driver: p.id, fast: true });
  const messages = [];
  const pilot = createPilot(
    (k) => messages.push(k),
    (key) => command(w, p, key),
  );
  pilot.quick = quick;
  const tick = (input = {}) => {
    const keys = pilot.controls(w, c, input, dt);
    for (const v of Object.values(keys)) assert(Number.isFinite(v));
    move(w, p, keys);
    w.tick++;
    return keys;
  };
  return { w, p, c, pilot, messages, tick };
}

// The east straight of II ends at 780 m. The normal pilot should hold
// top speed, brake into the bend and arrive without leaving its carriageway.
for (const lanes of [0, 1, 2]) {
  const { c, w, pilot, messages, tick } = scene('tesla');
  const start = point(outer, 10);
  Object.assign(c, start, { x: start.x + 3.6, floor: 'II', fast: false });
  const obstacle = point(outer, 710);
  for (let i = 0; i < lanes; i++) {
    const car = vehicle('queue' + i, 'car', obstacle.x + 3.6 + i * 3, obstacle.z, obstacle.a);
    w.cars.push(Object.assign(car, { y: obstacle.y, floor: 'II' }));
  }
  assert(pilot.start(c, { ...point(outer, 1250), floor: 'II' }));
  let atLimit = 0;
  for (let i = 0; i < 1200 && pilot.active; i++) {
    const keys = tick();
    assert(c.fast && !pilot.quick && !keys.lift && c.floor === 'II' && !c.damage && !c.recovery);
    if (keys.go && c.v * 3.6 >= gearLimits(c).fast - 0.01) atLimit++;
    if (c.z < 390) assert(c.x > start.x);
    if (Math.abs(c.z - 390) < 2) assert(c.v * 3.6 < 200);
  }
  assert(atLimit > 30 && !c.v);
  assert.equal(messages.at(-1), lanes === 2 ? 'takeOver' : 'arrived');
  if (lanes === 2) assert(c.z < obstacle.z - halfLength(c));
}
{
  const { c, w, p, pilot, tick } = scene('tesla');
  Object.assign(c, point(regional, 1000), { fast: false, floor: 'R', mods: { turbo: true, nitro: true } });
  assert(pilot.start(c, { ...point(regional, 5000), floor: 'R' }));
  const limit = gearLimits(c).fast / 3.6;
  for (let i = 0; i < 400 && c.v < limit; i++) tick();
  assert.equal(c.v, limit);
  assert.equal(command(w, p, 'boost'), 'ok');
  for (let i = 0; i < 120 && c.v < limit * 1.15; i++) tick();
  assert(Math.abs(c.v - limit * 1.15) < 0.01);
  assert.equal(command(w, p, 'slow'), 'slow');
  for (let i = 0; i < 240; i++) tick();
  assert(pilot.active && !c.fast && c.v * 3.6 <= gearLimits(c).slow + 0.01);
}
console.log('PASS normal expressway top speed, passing, blocked lanes, bend, turbo and manual downshift');

for (const type of types) {
  const w = world(),
    p = join(w, 'local', 'Sol'),
    g = garage(p);
  Object.assign(p, pose(g.x + 2, g.z));
  p.cash = prices[type];
  assert.equal(command(w, p, type), 'ok');
  assert.equal(p.cash, 0);
  assert.equal(command(w, p, 'enter'), 'ok');
  const c = driver(w, p);
  assert(c.type === type && c.owner === p.id);
  assert.equal(command(w, p, 'fast'), 'fast');
  assert.equal(gearLimits(c).fast, type === 'tesla' ? 250 : 210);
  assert.equal(gearLimits(c).slow, 80);
  const other = vehicle('other', type, c.x, c.z + 2 * halfLength(c) - 0.01);
  other.a = c.a;
  assert(vehiclesTouch(c, other));
  other.z += 0.02;
  assert(!vehiclesTouch(c, other));
  assert.equal(command(w, p, 'park'), 'park');
  assert(c.stored);
}
for (const type of [...types, 'model3']) {
  const g = garage(join(world(), 'local', 'Sol'));
  for (const key of ['turn', 'go', 'lift', 'brake']) {
    const { c, pilot, tick, messages } = scene(type);
    assert(pilot.start(c, buyer));
    const input = { [key]: 1 };
    assert.equal(tick(input), input);
    assert(!pilot.active && messages.at(-1) === 'manual');
  }
  {
    const { c, w, pilot, tick } = scene(type);
    Object.assign(c, pose(-252, -1.7), { v: 12 });
    w.tick = 396;
    pilot.start(c, drop);
    for (let i = 0; i < 220; i++) tick();
    assert(c.x + halfLength(c) < -200 - stopLine && c.v === 0 && pilot.active);
    for (let i = 0; i < 180; i++) tick();
    assert(c.x > -200);
  }
  {
    const { c, w, pilot, tick } = scene(type);
    Object.assign(c, pose(-266, -1.7), { v: 11 });
    const person = { ...pose(-241, -1.7), id: 333 };
    w.people = [person];
    pilot.start(c, drop);
    for (let i = 0; i < 155; i++) tick();
    assert(c.v === 0 && c.x < -241 - halfLength(c) && !person.fall);
    w.people = [];
    for (let i = 0; i < 74; i++) tick();
    assert(c.x > -241);
  }
  {
    // Red on the eastbound approach. Cross it at speed, then switch the
    // mode off mid-trip and verify that the normal pilot slows down.
    const { c, w, pilot, tick } = scene(type, true);
    Object.assign(c, pose(-295, -10 / 6), { v: 14 });
    w.tick = 396;
    assert(pilot.start(c, { x: 1150, z: 0 }));
    while (c.x < -200 && w.tick < 630) tick();
    assert(w.tick < 630 && c.v > 30 && Math.abs(c.z + 10 / 6) < 0.1 && !pilot.wrongWay, type + ' red light');
    pilot.quick = false;
    for (let i = 0; i < 165; i++) tick();
    assert(pilot.active && !pilot.wrongWay && c.z < -1 && c.v < 15 && !c.damage);
  }
  for (const lanes of [0, 1, 2, 3, 6]) {
    // With one blocker the outside lane suffices. A queue across our
    // carriageway requires an opposing lane. A full road needs the curb.
    const { w, c, pilot, tick, messages } = scene(type, true);
    Object.assign(c, pose(-175, -10 / 6));
    for (const x of [-140, -130, -115]) {
      for (const z of [-10 / 6, -5, -50 / 6, 10 / 6, 5, 50 / 6].slice(0, lanes)) {
        w.cars.push(vehicle('jam' + x + '/' + z, 'car', x, z));
      }
    }
    assert(pilot.start(c, { x: 1100, z: 0 }));
    let passed = false,
      curb = false,
      opposite = false,
      atLimit = 0;
    for (let i = 0; i < 1200 && pilot.active; i++) {
      const keys = tick();
      if (pilot.wrongWay) {
        assert(c.z > 0);
        opposite = true;
      }
      if (c.wheelsUp) curb = true;
      if (c.x >= -140 && c.x <= -115) {
        passed = true;
        if (lanes === 1) assert(c.z > -6 && c.z < -4);
        if (lanes === 2) assert(c.z < -7);
        if (lanes === 3) assert(c.z > 1);
        if (lanes === 6) assert(c.z < -10);
      }
      if (c.x > 40) assert(Math.abs(c.z + 10 / 6) < 0.25, [lanes, c.x, c.z].join());
      if (!lanes) assert(Math.abs(c.z + 10 / 6) < 0.1 && !keys.lift);
      if (c.v * 3.6 >= gearLimits(c).fast - 0.01 && keys.go) atLimit++;
      assert(!c.damage);
    }
    assert(passed && messages.at(-1) === 'arrived', [type, lanes, c.x, c.z, messages].join(','));
    assert.equal(opposite, lanes === 3);
    assert.equal(curb, lanes === 6);
    assert(atLimit > 30);
  }
  {
    // A blocked sidewalk is not a usable bypass.
    const { w, c, pilot, tick } = scene(type, true);
    Object.assign(c, pose(-175, -10 / 6));
    for (const z of [-10 / 6, -5, -50 / 6, 10 / 6, 5, 50 / 6])
      w.cars.push(vehicle('block' + z, 'car', -130, z));
    const person = { ...pose(-130, -12.1), id: 900 };
    w.people = [person];
    assert(pilot.start(c, { x: 1100, z: 0 }));
    for (let i = 0; i < 240; i++) {
      tick();
      assert(!c.wheelsUp && !pilot.wrongWay && !c.damage && !person.fall);
    }
    assert(!c.v && c.x < -130 - halfLength(c));
  }
  for (const sign of [-1, 1]) {
    const { c, pilot, tick, messages } = scene(type, true);
    Object.assign(c, pose(260, 197.1));
    assert(pilot.start(c, { x: 600, z: 200 + sign * 260, floor: 'G' }));
    let drift = false;
    for (let i = 0; i < 1500 && pilot.active; i++) {
      const keys = tick();
      if (keys.lift) {
        assert.equal(keys.lift, sign);
        assert(Math.abs(c.x - 600) < 17 && Math.abs(c.z - 200) < 10);
        if (c.slip * sign > 0.35 && c.v * 3.6 > 30) drift = true;
      }
      assert(!c.damage);
    }
    assert(drift && messages.at(-1) === 'arrived');
  }
  {
    // An oncoming car closes the gap faster than a stopped obstacle.
    const { c, w, pilot, tick, messages } = scene(type, true);
    Object.assign(c, pose(520, -10 / 6));
    const other = Object.assign(vehicle('opposing', 'car', 910, 10 / 6, PI), { v: 12 });
    w.cars.push(other);
    assert(pilot.start(c, { x: 1375, z: 0 }));
    let passed = false;
    for (let i = 0; i < 1200 && pilot.active; i++) {
      other.x -= other.v * dt;
      tick();
      assert(!vehiclesTouch(c, other) && !c.damage);
      if (Math.abs(c.x - other.x) < 4) {
        passed = true;
        assert(Math.abs(c.z - other.z) > halfWidth(c) + halfWidth(other));
      }
    }
    assert(passed && messages.at(-1) === 'arrived', [type, c.x, c.z, messages].join(','));
  }
  {
    const { c, pilot, tick, messages } = scene(type, true);
    Object.assign(c, point(inner, 0), { floor: 'I' });
    assert(pilot.start(c, { ...point(inner, 1030), floor: 'I' }));
    let opposite = 0;
    for (let i = 0; i < 1800 && pilot.active; i++) {
      tick();
      if (pilot.wrongWay) opposite += c.v * dt;
      assert(c.floor === 'I' && !c.damage);
    }
    assert(opposite === 0 && messages.at(-1) === 'arrived', type + ' deck ' + opposite);
  }
  {
    // Follow the actual curved deck with the NPC circuit running.
    const w = world(),
      p = join(w, 'local', 'Sol'),
      c = w.cars.find((o) => o.type === type && !o.ai);
    Object.assign(c, point(inner, 0), { floor: 'I', driver: p.id, fast: true });
    const pilot = createPilot();
    pilot.quick = true;
    const target = { ...point(inner, 1000), floor: 'I' };
    assert(pilot.start(c, target));
    for (let i = 0; i < 1800 && pilot.active; i++) {
      step(w, { local: pilot.controls(w, c, {}, dt) });
      assert(c.floor === 'I' && !c.damage);
    }
    assert(!pilot.active && !c.v && dist(c, target) < 6);
  }
  {
    // Raised central islands on the street below the inner expressway.
    const { c, pilot, tick, messages } = scene(type, true);
    Object.assign(c, pose(-350, 595.35));
    assert(pilot.start(c, { x: 345, z: 597 }));
    for (let i = 0; i < 1300 && pilot.active; i++) {
      tick();
      assert(!pilot.wrongWay && c.z < 597.2 && !c.damage);
    }
    assert.equal(messages.at(-1), 'arrived');
  }
  {
    // Pass moving traffic in the populated district, then reach top speed.
    const w = world(),
      p = join(w, 'local', 'Sol'),
      c = w.cars.find((o) => o.type === type && !o.ai);
    Object.assign(c, { driver: p.id, fast: true });
    const pilot = createPilot();
    pilot.quick = true;
    assert(pilot.start(c, { x: -1350, z: 0 }));
    let peak = 0;
    for (let i = 0; i < 1800 && pilot.active; i++) {
      const keys = pilot.controls(w, c, {}, dt);
      step(w, { local: keys });
      peak = Math.max(peak, c.v * 3.6);
    }
    assert.equal(peak, gearLimits(c).fast, type + ' ' + peak + 'km/h');
    assert(!pilot.active && c.x < -1344 && !c.v && !c.damage);
  }
  for (const quick of [false, true]) {
    for (const target of [buyer, drop, { ...g, garage: true, floor: 'G' }, ...accesses, 'exit']) {
      const { c, w, pilot, tick, messages } = scene(type, quick);
      if (target === 'exit') Object.assign(c, point(inner, 25), { floor: 'I', fast: quick });
      const d = target === 'exit' ? { x: -120, z: 0 } : target;
      assert(pilot.start(c, d));
      const floors = new Set();
      let drift = false;
      for (let i = 0; i < 14000 && pilot.active; i++) {
        const cmd = tick();
        if (cmd.lift) drift = true;
        floors.add(c.floor);
      }
      const label = [type, quick, d.ring || d.x, d.side, messages, c.x, c.z, c.floor, c.damage].join(' ');
      assert(messages.at(-1) === 'arrived' && !c.v && !c.damage, label);
      if (d.ramps) assert(c.floor === d.ring && d.ramps.some((r) => floors.has(r.id)), label);
      else assert(dist(c, d) < 9, label);
      if (target === 'exit') {
        assert(c.floor === 'G' && [...floors].some((f) => f.startsWith('A')), label);
        assert.equal(c.fast, quick);
      }
      if (quick && d === buyer) assert(drift);
    }
  }
  {
    const { w, c, pilot, tick } = scene(type, true);
    Object.assign(c, pose(-350, -10 / 6));
    const stopped = vehicle('block', 'car', -317, -10 / 6);
    w.cars.push(stopped);
    pilot.start(c, { x: -255, z: -10 / 6 });
    for (let i = 0; i < 500 && pilot.active; i++) {
      tick();
      assert(!vehiclesTouch(c, stopped));
      if (Math.abs(c.x - stopped.x) < 1)
        assert(Math.abs(c.z - stopped.z) > halfWidth(c) + halfWidth(stopped));
    }
    assert(c.x > -260 && !c.damage, type + ' overtake ' + c.x);
  }
}
console.log(
  'PASS EV save migration, garage, cancellation, lights, pedestrian, clear lanes, traffic passes, curb, drift, top speed, opposing traffic, medians, turns, all ten access points per car in both modes and expressway exits',
);
