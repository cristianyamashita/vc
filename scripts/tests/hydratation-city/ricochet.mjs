// Knocks below the limit of a severe crash: bounce, spin, broken posts, pushed cars,
// thrown riders, and how everything goes back to normal.
import assert from 'node:assert/strict';
import { command, join, leave, occupiedCar, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { bumperTouches, blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { bodyMass } from '../../../page/game/hydratation-city/tumble.js';
import { landmarks } from '../../../page/game/hydratation-city/roadside.js';
import { buildings, PI } from '../../../page/game/hydratation-city/world.js';

const { abs, atan2, cos, hypot, sin } = Math;
const empty = JSON.stringify(Object.assign(world(), { people: [], cars: [] }));
function crash({ x, z, a, v, type = 'sport', other, input = {}, ticks = 45, each }) {
  const w = JSON.parse(empty), p = join(w, 'd', 'Ana');
  const c = Object.assign(vehicle('mine', type, x, z, a), { driver: p.id, v, fast: true });
  w.cars = other ? [c, other] : [c];
  for (let i = 0; i < 60 && !c.impact; i++) step(w);
  assert(c.impact && !c.wreck, 'no contact');
  const at = { x: c.x, z: c.z, a: c.a }, o = other && { x: other.x, z: other.z, a: other.a };
  let spin = 0, last = c.a, fastest = 0;
  for (let i = 0; i < ticks; i++) {
    step(w, { d: input });
    spin += atan2(sin(c.a - last), cos(c.a - last));
    last = c.a;
    if (i < 3) fastest = Math.max(fastest, abs(c.v));
    each?.(w, c, i);
  }
  const along = (c.x - at.x) * cos(a) + (c.z - at.z) * sin(a);
  const pushed = other ? hypot(other.x - o.x, other.z - o.z) : 0;
  return { w, p, c, along, spin, after: fastest, pushed, turned: other ? abs(atan2(sin(other.a - o.a), cos(other.a - o.a))) : 0 };
}
const wall = buildings.find((b) => abs(b.x + 500) < 1 && abs(b.z - 441) < 1), face = wall.x + wall.w / 2;
const against = (degrees, v, more) => {
  const d = (degrees * PI) / 180;
  return crash({ x: face + 1.5 + 12 * sin(d), z: wall.z - 4 - 12 * cos(d), a: PI / 2 + d, v, ...more });
};

// The angle and the speed decide how much is left, and nothing enters the wall.
const outside = (w, c) => assert(!blockedGround(c) && !bumperTouches(c, c.x, c.z), 'inside the wall');
for (const v of [14, 25, 38, 52]) {
  const kept = [8, 20, 35, 50, 65].map((degrees) => against(degrees, v, { each: outside }).after / v);
  for (let i = 1; i < kept.length; i++) assert(kept[i] < kept[i - 1], v + ' ' + kept);
  assert(kept[0] > 0.8 && kept[1] > 0.72 && kept[4] < 0.45, v + ' ' + kept);
}
const front = against(90, 25);
assert(front.along < -1.5 && front.along > -8 && abs(front.spin) < 0.05, 'head-on ' + front.along);
assert(abs(against(65, 38).spin) > 1.2 && abs(against(8, 38).spin) < 0.4, 'a steep corner hit spins the car');
// Slow contacts still stop at the bumper.
{
  const w = JSON.parse(empty), p = join(w, 'd', 'Ana');
  const c = Object.assign(vehicle('mine', 'sport', face + 4, wall.z, PI), { driver: p.id, v: 3 });
  w.cars = [c];
  for (let i = 0; i < 90; i++) step(w);
  assert(!c.v && !c.damage && !c.skid && c.x - face > 2.3 && c.x - face < 2.6, 'the bumper touches the wall');
  for (let i = 0; i < 30; i++) step(w, { d: { go: -1 } });
  assert(c.x - face > 3, 'and it can reverse out');
}
console.log('PASS walls: speed kept by angle, head-on bounce, spin and slow contacts');

// Other cars take part of the momentum, by weight, and spin when hit off centre.
const parked = (type, offset, a = 0) =>
  crash({ x: -3200, z: offset, a: 0, v: 25, other: vehicle('other', type, -3185, 0, a) });
const centred = parked('car', 0), corner = parked('car', 1.5), heavy = parked('cybertruck', 0);
assert(centred.pushed > 5 && abs(centred.spin) < 0.05 && centred.turned < 0.05);
assert(corner.after > centred.after * 1.4 && abs(corner.spin) > 0.3 && corner.turned > 0.1, 'corner to corner');
assert(corner.pushed < centred.pushed && heavy.pushed < centred.pushed);
assert(parked('car', 0.8, PI / 2).turned > 0.3, 'hit behind the wheels it turns round');
for (const { w } of [centred, corner, heavy]) {
  assert(!vehiclesTouch(...w.cars));
  assert(w.cars[1].impact && w.cars[1].damage && w.cars[1].dents);
}
// Momentum never grows.
for (const [r, type] of [[centred, 'car'], [heavy, 'cybertruck']]) {
  const own = bodyMass({ type: 'sport' }), other = bodyMass({ type });
  const limit = (own * 25) / other;
  assert(r.pushed / 1.5 < limit, type + ' ' + r.pushed);
}
console.log('PASS parked cars: momentum by weight, offset, spin and damage on both sides');

// A post gives way and costs some speed. A trunk does not.
const pole = landmarks.find((o) => o.kind === 'avenue' && o.x === -256 && o.z > 0);
const post = crash({ x: pole.x, z: pole.z - 16, a: PI / 2, v: 25, ticks: 6 });
assert(post.w.broken[pole.id] && post.c.v > 15 && post.c.v < 24.5 && post.c.z > pole.z, 'post ' + post.c.v);
const trunk = crash({ x: -270.9, z: -3, a: PI / 2, v: 38 });
assert(!Object.keys(trunk.w.broken).length && abs(trunk.spin) > 0.8, 'the trunk turns the car');
assert(!roadsideHits(trunk.w, trunk.c).length);
console.log('PASS posts and trunks');

// The driver gets the car back, and an empty one comes to rest.
for (const input of [{ go: 1 }, { brake: true }, {}]) {
  const { c, w } = against(50, 45, { input, ticks: 170 });
  assert(!c.skid, 'still sliding with ' + JSON.stringify(input));
  for (let i = 0; i < 60; i++) step(w, { d: { brake: true } });
  assert.equal(c.v, 0);
}
{
  // Somebody else at the wheel is pushed as well, and so is a car without connection.
  for (const online of [true, false]) {
    const other = vehicle('other', 'car', -3185, 0);
    const w = JSON.parse(empty), p = join(w, 'd', 'Ana'), q = join(w, 'e', 'Bia');
    const c = Object.assign(vehicle('mine', 'sport', -3200, 0), { driver: p.id, v: 25, fast: true });
    other.driver = q.id;
    w.cars = [c, other];
    if (!online) q.online = false;
    for (let i = 0; i < 150; i++) step(w);
    assert(other.x > -3182 && !other.skid && q.x === other.x === online, 'pushed ' + other.x);
  }
}
console.log('PASS control returns, other drivers and absent ones');

// Traffic pushed out of its lane drives back into it. A parked car waits until nobody looks.
{
  const w = world(), p = join(w, 'd', 'Ana');
  w.people = [];
  const cab = w.cars.find((c) => c.ai && c.id === 'cab4');
  w.cars = [cab, vehicle('mine', 'sport', cab.x - 20, cab.z, 0)];
  Object.assign(cab, { v: 0 });
  Object.assign(w.cars[1], { driver: p.id, v: 24, fast: true });
  const lane = cab.z;
  for (let i = 0; i < 60 && !cab.moved; i++) step(w);
  assert(cab.moved && !cab.ai);
  leave(w, p);
  w.cars.pop();
  let offset = 0;
  for (let i = 0; i < 900 && (!cab.ai || cab.shift); i++) {
    step(w);
    offset = Math.max(offset, abs(cab.z - lane));
  }
  assert(cab.ai && !cab.moved && !cab.shift && abs(cab.z - lane) < 0.01, 'back in the lane');
  const x = cab.x;
  for (let i = 0; i < 60; i++) step(w);
  assert(hypot(cab.x - x) > 5, 'and on its way');
}
{
  const { w, c, p } = crash({ x: -3200, z: 0, a: 0, v: 25, other: vehicle('other', 'car', -3185, 0), ticks: 200 });
  const [, other] = w.cars;
  assert(other.moved?.back.x === -3185);
  Object.assign(c, { x: -200, z: 1.7 });
  Object.assign(p, { x: -200, z: 1.7 });
  for (let i = 0; i < 400 && other.moved; i++) step(w);
  assert(!other.moved && other.x === -3185 && !other.damage && !other.dents);
}
console.log('PASS traffic returns to its lane and parked cars to their place');

// Riders are thrown over what the motorcycle hit. They get up, or go to the hospital.
{
  const ride = (type, v) => {
    const w = JSON.parse(empty), p = join(w, 'd', 'Ana');
    p.cash = 5000;
    const c = Object.assign(vehicle('mine', type, -3208, 0), { driver: p.id, v, fast: true });
    w.cars = [c, vehicle('other', 'car', -3200, 0, PI / 2)];
    for (let i = 0; i < 90 && c.driver; i++) step(w);
    return { w, p, c };
  };
  assert(ride('moto', 4).c.driver, 'a slow contact keeps the rider on');
  const { w, p, c } = ride('moto', 15);
  assert(p.fall && !p.fall.fatal && !occupiedCar(w, p) && c.wreck);
  for (let i = 0; i < 150; i++) step(w);
  assert(!p.fall && p.x > -3198 && p.cash === 5000, 'over the car and up again ' + p.x);
  assert(c.wreck.rest && c.damage > 0 && c.damage < 0.9 && c.x < -3200, 'the motorcycle stays behind');
  // It lies on its side until somebody comes to lift it.
  const lean = () => abs(2 * (c.wreck.q[3] * c.wreck.q[0] - c.wreck.q[1] * c.wreck.q[2]));
  const fallen = lean();
  assert(fallen > 0.6, 'on its side ' + fallen);
  for (let i = 0; i < 60; i++) step(w);
  assert.equal(lean(), fallen);
  assert.notEqual(command(w, p, 'use'), 'ok');
  Object.assign(p, { x: c.x, z: c.z + 1.8 });
  for (let i = 0; i < 8; i++) step(w);
  assert(lean() < fallen * 0.8 && lean() > 0.02, 'it rises little by little ' + lean());
  for (let i = 0; i < 12; i++) step(w);
  assert(!c.wreck && !c.driver && abs(c.y - p.y) < 0.1);
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(occupiedCar(w, p), c);
  const hard = ride('moto', 34);
  assert(hard.p.fall.fatal);
  for (let i = 0; i < 100 && !hard.p.hospitalUntil; i++) step(hard.w);
  assert(hard.p.hospitalUntil && hard.p.cash === 5000 && hard.p.hospitalDue === 1000 && hard.w.ambulances.length === 1);
  assert(ride('bike', 9).p.fall, 'bicycles too');
}
console.log('PASS riders thrown from motorcycles and bicycles');
