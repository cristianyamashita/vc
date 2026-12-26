import assert from 'node:assert/strict';
import { visitors } from '../../../page/game/hydratation-city/pier.js';
import {
  command,
  restoreCrowd,
  join,
  move,
  pose,
  step,
  vehicle,
  world,
  dt,
} from '../../../page/game/hydratation-city/core.js';
import {
  touchesCar,
  fallTicks,
  radius,
  vehiclesTouch,
} from '../../../page/game/hydratation-city/contacts.js';
import { dist } from '../../../page/game/hydratation-city/world.js';

function scene(x = -200, z = 3, speed = 12) {
  const w = world();
  const p = join(w, 'walker', 'Kai');
  Object.assign(p, pose(x, z));
  const c = Object.assign(vehicle('cab', 'taxi', -224, 3), { ai: true, v: speed });
  w.cars = [c];
  w.people = [];
  return { w, p, c };
}
function play(w, n, inputs = {}) {
  for (let i = 0; i < n; i++) step(w, inputs);
}

for (const weather of ['rain', 'clear']) {
  const { w, p, c } = scene();
  w.weather = weather;
  w.rain = Number(weather === 'rain');
  const follower = { ...c, id: 'rear', x: c.x - 10 };
  w.cars.push(follower);
  let slowed = false;
  for (let i = 0; i < 230; i++) {
    const v = c.v;
    step(w);
    assert.ok(v - c.v <= 8.4 * dt + 1e-6);
    if (c.v < v && c.v > 0) slowed = true;
    assert.ok(!touchesCar(c, p.x, p.y, p.z) && !p.fall);
    assert.ok(c.x - follower.x > 4.8);
  }
  assert.ok(slowed && c.v === 0 && follower.v === 0 && c.braking);
  assert.ok(p.x - c.x > 2.73 && p.x - c.x < 4);
  play(w, 40, { walker: { side: 1 } });
  play(w, 90);
  assert.ok(c.x > p.x && follower.v > 0);
}
{
  // The player runs across a live lane just before the front bumper arrives.
  const { w, p, c } = scene(-214, 0);
  play(w, 22, { walker: { side: 1 } });
  assert.ok(p.fall);
  const tick = p.fall.tick,
    x = p.x,
    z = p.z;
  assert.equal(c.v, 0);
  assert.equal(command(w, p, 'enter'), '');
  play(w, fallTicks - (w.tick - tick) - 1, { walker: { go: 1, side: 1 } });
  assert.equal(p.x, x);
  assert.equal(p.z, z);
  assert.equal(p.fall.tick, tick);
  assert.ok(!touchesCar(c, x, p.y, z));
  step(w, { walker: { go: 1 } });
  assert.ok(!p.fall && p.x > x);
}
{
  const { w, p, c } = scene(-221.25, 3, 0.45);
  play(w, 30);
  assert.ok(!p.fall && c.v === 0);
  // A stopped car has a full body, not just a disc around its centre.
  Object.assign(p, pose(c.x + 4, c.z, Math.PI));
  play(w, 50, { walker: { go: 1, run: true } });
  assert.ok(p.x - c.x >= 2.73);
}
{
  const { w, p, c } = scene(-200, 3);
  c.y = 12;
  c.ai = false;
  Object.assign(p, pose(-228, 3));
  play(w, 40, { walker: { go: 1, run: true } });
  assert.ok(p.x > c.x + 3);
}
{
  const { w, p } = scene(-251, -13);
  w.cars = [];
  const b = join(w, 'two', 'Lia');
  Object.assign(b, pose(-247, -13, Math.PI));
  play(w, 90, { walker: { go: 1, run: true }, two: { go: 1, run: true } });
  assert.ok(p.x < b.x && dist(p, b) >= 2 * radius && dist(p, b) < 1);
  assert.equal(p.v, 0);
  b.online = false;
  play(w, 10, { walker: { go: 1, run: true } });
  assert.ok(p.x > b.x);
}
{
  const { w, p } = scene(-234, -9);
  w.cars = [];
  const npc = { ...pose(-230, -9, Math.PI), id: 1 };
  // Use two pedestrians on the same sidewalk walking in opposite directions.
  w.people = [npc, { ...pose(-243, -9), id: 3 }];
  for (let i = 0; i < 280; i++) {
    step(w, { walker: { go: 1 } });
    for (let q of w.people) assert.ok(dist(q, p) >= 2 * radius);
    assert.ok(dist(...w.people) >= 2 * radius);
  }
  assert.ok(p.x > -232);
}
{
  const { w, p, c } = scene(-221, 3);
  const driver = join(w, 'driver', 'Sol');
  c.driver = driver.id;
  c.ai = false;
  c.v = 60;
  c.fast = true;
  c.type = 'sport';
  move(w, driver, { go: 1 });
  assert.ok(p.fall && c.v === 0 && !driver.fall);
}
{
  // A previously empty room gets a persistent crowd. Reconnecting onto a
  // space another walker has occupied must not spawn the two in one body.
  const { w, p, c } = scene();
  restoreCrowd(w);
  // Sixteen in Central, the fourteen neighbors of Nova and the visitors of the pier.
  assert.equal(w.people.filter((q) => q.route !== 'nova' && !q.route?.startsWith('pier')).length, 16);
  assert.equal(w.people.length, 30 + visitors.length);
  p.online = false;
  const other = join(w, 'other', 'Bob');
  Object.assign(other, pose(p.x, p.z));
  join(w, p.id, 'Kai');
  assert.ok(dist(other, p) >= 2 * radius);
  Object.assign(p, pose(c.x, c.z));
  join(w, p.id, 'Kai');
  assert.ok(!touchesCar(c, p.x, p.y, p.z));
}
{
  const { w, p, c } = scene(-220, 3);
  const walker = { ...pose(-221, 3), id: 2 };
  w.people = [walker];
  Object.assign(p, pose(-219, 9));
  step(w);
  assert.ok(walker.fall && !p.fall && !c.v);
}
console.log(
  'PASS braking and restart, queue, impact, recovery, parked vehicles, separate levels, pedestrian contacts and driver exclusion',
);

// HC 4618 alongside HC 4614. Starting less than 3.55 m apart used to
// prevent the taxi from taking even its first step toward the crossing.
for (const reverse of [false, true]) {
  const w = world(),
    p = join(w, 'local', 'Sol');
  const taxi = Object.assign(vehicle('cab6', 'taxi', -179, 5.5, reverse ? 0 : Math.PI), { driver: p.id });
  const sedan = vehicle('cab2', 'car', -181.65, 3.15);
  w.people = [];
  w.cars = [taxi, sedan];
  play(w, 56, { local: { go: reverse ? -1 : 1 } });
  assert(taxi.x < sedan.x - 4.78 && !taxi.damage);
}
{
  // Opposing NPCs also have room to pass without braking.
  const w = world();
  const east = Object.assign(vehicle('cab2', 'car', -256, 3), { ai: true, v: 9 });
  const west = Object.assign(vehicle('cab6', 'taxi', -251, 5.2, Math.PI), {
    ai: true,
    v: 9,
    next: 3,
    north: true,
  });
  w.cars = [east, west];
  w.people = [];
  play(w, 22);
  assert(east.x > west.x + 4.78 && east.v >= 9 && west.v >= 9);
}
for (const a of [0, Math.PI / 4, 1.45, Math.PI]) {
  const taxi = vehicle('cab6', 'taxi', 0, 0, a);
  for (const [u, v, angle, hit] of [
    [0, 2.03, Math.PI, false],
    [0, 2.01, 0, true],
    [4.79, 0, 0, false],
    [4.77, 0, 0, true],
    [0, 3.39, Math.PI / 2, true],
    [0, 3.41, Math.PI / 2, false],
    [4.77, 2.01, 0, true],
  ]) {
    const other = vehicle(
      'cab2',
      'car',
      u * Math.cos(a) - v * Math.sin(a),
      v * Math.cos(a) + u * Math.sin(a),
      a + angle,
    );
    assert.equal(vehiclesTouch(taxi, other), hit);
    assert.equal(vehiclesTouch(other, taxi), hit);
    other.y += 4;
    assert(!vehiclesTouch(taxi, other));
  }
}
// The test strip ends at x = 4989 for a car with a one-metre clearance.
function wallStrike(angle, speed) {
  const w = world(), p = join(w, 'driver', 'Sol');
  const car = vehicle('test', 'sport', 4987, 0, angle);
  Object.assign(car, { v: speed, fast: true, driver: p.id });
  w.cars = [car];
  w.people = [];
  for (let i = 0; i < 60 && !car.impact; i++) step(w);
  assert(car.impact && car.x <= 4989);
  const { x, z } = car;
  play(w, 25);
  assert(!car.recoil && p.x === car.x && car.x <= 4989);
  assert(car.v < 0 || angle, 'A frontal crash throws the car back');
  return { distance: x - car.x, travel: car.z - z, damage: car.damage };
}
const front = wallStrike(0, 20);
const scrape = wallStrike(1.2, 20);
assert(front.distance > 1 && front.distance < 3.5, 'rebound ' + front.distance);
assert(wallStrike(0, 10).distance < front.distance);
assert(scrape.travel > 8 && scrape.damage < front.damage && scrape.distance > 0);

function vehicleStrike(type, angle, boxed = false) {
  const w = world(), p = join(w, 'driver', 'Sol');
  const car = vehicle('test', 'sport', -3200, 0);
  Object.assign(car, { driver: p.id, v: 20, fast: true });
  const target = vehicle('b', type, -3193, 0, angle);
  const backstop = vehicle('stop', 'sport', -3188, 0);
  w.cars = boxed ? [car, target, backstop] : [car, target];
  w.people = [];
  for (let i = 0; i < 30 && !car.impact; i++) step(w);
  assert(car.damage && target.damage && target.impact);
  for (let i = 0; i < 30; i++) {
    step(w);
    assert(!vehiclesTouch(car, target));
    if (boxed) assert(!vehiclesTouch(target, backstop));
  }
  // The heavier the target, the less the car follows it.
  assert(!car.recoil && !target.recoil && Math.abs(car.v) < 12);
  return target.x + 3193;
}
// A small closing speed should not stop or wreck cars travelling together.
for (const speed of [15, 60]) {
  const w = world(), p = join(w, 'driver', 'Sol');
  const car = vehicle('test', 'sport', -3200, 0);
  const lead = vehicle('lead', 'taxi', -3195.1, 0);
  Object.assign(car, { driver: p.id, v: speed + 1, fast: true });
  lead.v = speed;
  w.people = [];
  w.cars = [car, lead];
  move(w, p, {});
  assert(car.v > speed * 0.9 && car.v <= lead.v && !car.damage && !lead.damage && !car.wreck);
}
const pushed = vehicleStrike('car', 0);
assert(pushed > 3 && pushed < 9, 'pushed ' + pushed);
assert(vehicleStrike('cybertruck', 0) < pushed);
assert(vehicleStrike('sport', Math.PI / 2) > 3);
assert(vehicleStrike('car', 0, true) < pushed);
console.log('PASS frontal recoil, glancing scrape, rear and side impacts, mass and blocked motion');

for (const gap of [9, 3.6]) {
  // Full-speed contact and recovery from an old save with overlapping bumpers.
  const w = world(),
    p = join(w, 'local', 'Sol');
  const c = Object.assign(vehicle('cab6', 'taxi', -256, 3), { driver: p.id, v: 19 });
  const other = vehicle('cab2', 'car', c.x + gap, 3, Math.PI);
  w.people = [];
  w.cars = [c, other];
  play(w, 18, { local: { go: 1 } });
  if (gap === 9) {
    assert(other.x > -246 && other.x < -236, 'slid to ' + other.x);
    assert(c.damage && other.damage && c.dents.front && other.dents.front);
    assert(!vehiclesTouch(c, other) && c.v < 10);
  } else {
    // Pushed apart. The driver, still on the throttle, sets off again from there.
    assert(c.v < 5 && c.x < -254 && !vehiclesTouch(c, other) && other.x - c.x > gap);
  }
  play(w, 60, { local: { go: -1 } });
  assert(c.v < 0 && !vehiclesTouch(c, other));
}
console.log(
  'PASS taxi passes oncoming sedan, reversing, NPC clearance, corners, crossing, bumpers and old saves',
);
