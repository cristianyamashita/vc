import assert from 'node:assert/strict';
import { world, join, vehicle, move, restoreCrowd, dt } from '../../../page/game/hydratation-city/core.js';
import {
  inner,
  outer,
  point,
  nearby,
  hasBarrier,
  accesses,
} from '../../../page/game/hydratation-city/world.js';
import {
  contactMask,
  pavement,
  reversePath,
  specs,
  steeringSpeed,
  stickTurn,
} from '../../../page/game/hydratation-city/handling.js';
import { halfLength, halfWidth } from '../../../page/game/hydratation-city/contacts.js';

const w = world(),
  p = join(w, 'driver', 'Test');
w.people = [];
function start(x, z, a, v) {
  const c = vehicle('park3', 'sport', x, z, a);
  w.cars = [c];
  return Object.assign(c, { v, fast: true, driver: p.id });
}
function run(n, input = {}) {
  for (let i = 0; i < n; i++) move(w, p, input);
}
assert.equal(pavement(-135, 12), false);
assert.equal(pavement(-135, 17), true);
for (const a of accesses)
  for (const sign of [-1, 1])
    assert.equal(pavement(a.x + (a.east ? 0 : sign * 9), a.z + (a.east ? sign * 9 : 0)), false);
for (const sign of [1, -1]) {
  const c = start(-264, sign === 1 ? 5 : 15, (sign * Math.PI) / 2, 7);
  const masks = new Set();
  let bounce = 0;
  for (let i = 0; i < 45; i++) {
    run(1, { go: i % 5 === 0 ? 1 : 0 });
    masks.add(contactMask(c));
    bounce = Math.max(bounce, c.heave * sign);
  }
  assert.deepEqual([...masks], sign === 1 ? [0, 10, 15] : [15, 5, 0]);
  assert(c.v > 0 && !c.damage && bounce > 0.015 && bounce < 0.1);
  run(60, { brake: true });
  assert(Math.abs(c.heave) < 0.001);
}
console.log('PASS curb ascent, descent, independent axle contact, suspension settling, bay and ramp entries');
for (const sign of [-1, 1]) {
  const c = start(-3200, 0, 0, 20);
  run(15, { go: 1, lift: sign });
  assert(c.slip * sign > 0.45 && c.a * sign > 0.35 && c.z * sign < 0);
  run(16, { turn: -sign });
  assert.equal(c.slip, 0);
  const normal = start(-3200, 0, 0, 20);
  run(20, { brake: true, turn: sign });
  assert(normal.v > 0 && normal.v < 10 && !normal.brakeSlide && !normal.slip);
  run(70, { brake: true, turn: sign });
  assert.equal(normal.v, 0);
  assert(Math.abs(normal.a) < 1.4);
  const u = start(-3200, 0, 0, 20);
  run(33, { turn: sign, brake: true, lift: sign });
  run(10);
  assert(Math.abs(Math.PI - u.a * sign) < 0.32);
  assert(u.v > 0 && !u.damage);
}
const slow = start(-3200, 0, 0, 3);
run(5, { lift: 1 });
assert.equal(slow.slip, 0);
console.log(
  'PASS controlled drift, countersteering, service brake grip and left and right handbrake turns, low-speed grip',
);

assert.equal(steeringSpeed(start(-3200, 0, 0, 120 / 3.6)), 0);
assert.equal(steeringSpeed(start(-3200, 0, 0, 180 / 3.6)), 0.5);
assert.equal(stickTurn(0.05, 0), 0.05);
for (const turn of [-1, 1]) {
  const c = start(-3200, 0, 0, 250 / 3.6);
  const speed = steeringSpeed(c);
  assert.equal(speed, 1);
  assert(stickTurn(turn * 0.06, speed) === 0);
  assert(Math.abs(stickTurn(turn * 0.5, speed)) < 0.4);
  assert.equal(stickTurn(turn, speed), turn);
  run(1, { go: 1, turn });
  run(2, { go: 1 });
  const tap = (c.a * turn * 180) / Math.PI;
  assert(tap > 0 && tap < 0.1 && !c.steer);
  run(30, { go: 1, turn });
  assert((c.a * turn * 180) / Math.PI > 12);
  const lock = c.steer * turn;
  run(1, { go: 1, turn: -turn });
  assert(c.steer * turn > 0 && c.steer * turn < lock);
  run(2, { go: 1, turn: -turn });
  assert(c.steer * turn < 0 && Math.abs(c.steer) < lock / 3);
  run(8, { go: 1, turn: -turn });
  run(2, { go: 1 });
  assert.equal(c.steer, 0);
}
console.log('PASS high-speed taps, sustained turns, reversals, centering and touch steering');

// Compare both projected bumper corners with the actual motion on a clear road.
for (const type of Object.keys(specs)) {
  for (const turn of [-1, -0.4, 0, 0.4, 1]) {
    const c = start(-3200, 0, 0, -3.5);
    c.type = type;
    c.steer = turn * 0.7;
    const predict = reversePath(c);
    let distance = 0;
    for (let i = 0; i < 30; i++) {
      move(w, p, { turn });
      distance -= c.v * dt;
      for (const side of [-halfWidth(c), halfWidth(c)]) {
        const [right, back] = predict(distance, side);
        const x = c.x - halfLength(c) * Math.cos(c.a) - side * Math.sin(c.a);
        const z = c.z - halfLength(c) * Math.sin(c.a) + side * Math.cos(c.a);
        assert(Math.hypot(x + 3200 + back, z - right) < 0.001, type + ' reverse turn ' + turn);
      }
    }
    assert(distance >= 2.25);
  }
}
console.log('PASS reverse guides match both bumper corners across the fleet');

let cases = 0;
for (const path of [inner, outer]) {
  for (let s = 0; s < path.len; s += 53) {
    const q = point(path, s);
    for (const side of [-1, 1])
      for (const sign of [-1, 1]) {
        // Leave a full approach clear of the legal exits.
        if ([-24, 0, 24].some((k) => !hasBarrier(path, side, point(path, s + k)))) continue;
        const c = start(q.x, q.z, q.a + (sign === 1 ? 0 : Math.PI) + sign * side * 0.67, 36);
        Object.assign(c, { floor: path.id, y: q.y });
        let best = Infinity;
        for (let i = 0; i < 75; i++) {
          run(1, { go: 1 });
          const r = nearby(c.x, c.z).find((h) => h.p === path);
          const label = path.id + ' s=' + s + ' side=' + side + ' sign=' + sign + ' tick=' + i;
          assert(r && c.floor === path.id && c.v > 0, label);
          const angle = point(path, r.s).a - c.a;
          const radius = halfWidth(c) * Math.abs(Math.cos(angle)) + halfLength(c) * Math.abs(Math.sin(angle));
          assert(r.d + radius <= path.width * 0.5, label + ' corner outside guardrail');
          if (c.impact) best = Math.min(best, r.d);
        }
        assert(best < 0.55 && c.dents?.front && c.damage > 0, path.id + ' failed recovery at ' + s);
        cases++;
      }
  }
}
console.log(
  'PASS',
  cases,
  'impacts on both sides and directions, projected body, damage and return to centre',
);
const q = point(inner, 296);
const saved = start(q.x + 10.97 * Math.sin(q.a), q.z - 10.97 * Math.cos(q.a), q.a, 0);
Object.assign(saved, { floor: inner.id, y: q.y });
restoreCrowd(w);
assert.equal(saved.floor, inner.id);
assert(nearby(saved.x, saved.z).find((h) => h.p === inner).d < 0.1);
assert.equal(p.x, saved.x);
assert.equal(p.z, saved.z);
assert(!saved.damage && !saved.v);
console.log('PASS save recovery from the top of a guardrail by the curve sign');
