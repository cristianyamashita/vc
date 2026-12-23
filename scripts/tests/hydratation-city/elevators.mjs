import assert from 'node:assert/strict';
import { world, join, command, action, move, step, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import { addresses, atLift, blocked, cabin, floorY, footing, liftPose, visit, visitPose } from '../../../page/game/hydratation-city/addresses.js';
import { elevatorRide, rideState, rideTime, waiting } from '../../../page/game/hydratation-city/elevators.js';
import { radius, walk } from '../../../page/game/hydratation-city/contacts.js';
import { towers } from '../../../page/game/hydratation-city/towers.js';

const w = world(), p = join(w, 'one', 'Ana'), q = join(w, 'two', 'Bia');
const local = (a, o) => ({ u: (o.x - a.cx) * a.nz - (o.z - a.cz) * a.nx, v: (o.x - a.cx) * a.nx + (o.z - a.cz) * a.nz });

// Every building of three floors or more has the elevator on every floor, always
// in the same place and free of furniture, from the cabin to the stairs.
let count = 0, floors = 0;
for (const a of addresses) {
  const rooms = Array.from({ length: a.levels }, (_, i) => visit(`I:${a.id}:${i}`));
  if (a.levels < cabin.floors) {
    assert(rooms.every((r) => !r.lift));
    continue;
  }
  count++;
  const [{ lift }] = rooms;
  assert(lift.half >= 0.69 && lift.door >= 1.28, `cabin of ${a.id}`);
  assert(lift.x - lift.half >= 2.6 - 1e-9 && lift.x + lift.half <= rooms[0].width / 2 + 1e-9, 'clear of the flight and inside the building');
  for (const [level, room] of rooms.entries()) {
    floors++;
    assert.deepEqual(room.lift, lift);
    const inside = { ...liftPose(a, level) };
    assert.equal(atLift(room, inside), 'cabin');
    assert(!blocked(room, inside.x, inside.z, radius));
    assert(!room.items.some((o) => !o.air && Math.abs(o.x - lift.x) < o.w / 2 + lift.door / 2 && o.z - o.d / 2 < lift.z + 1.4 && !['rail', 'guard'].includes(o.kind)), 'nothing before the doors');
    // Out of the cabin, along the aisle to the middle and back in
    for (const [u, v] of [[lift.x, lift.z + 3.2], [0, lift.z + 3.3], [lift.x, lift.z + 3.2], [lift.x, lift.z - 0.9]]) {
      for (let i = 0; i < 120; i++) {
        const at = local(a, inside), du = u - at.u, dv = v - at.v, d = Math.hypot(du, dv);
        if (d < 0.03) break;
        const k = Math.min(0.12, d) / d;
        assert(walk(w, inside, (a.nz * du + a.nx * dv) * k, (a.nz * dv - a.nx * du) * k, []), `floor ${level} of ${a.id} towards ${u},${v}`);
      }
      const at = local(a, inside);
      assert(Math.hypot(at.u - u, at.v - v) < 0.05);
    }
    assert.equal(inside.y, floorY(level));
    // The walls of the cabin are solid.
    for (const [u, v] of [[lift.half, 0], [-lift.half, 0], [0, -cabin.deep / 2]]) {
      const o = liftPose(a, level, u, v);
      assert(blocked(room, o.x, o.z, radius));
    }
  }
}
console.log('PASS', count, 'elevators over', floors, 'floors');

// The number of floors is the one drawn on the front.
for (const t of towers) {
  const own = addresses.filter((a) => a.b === t.b && a.type === 'office');
  for (const a of own) assert.equal(a.levels, footing(a.b).floors);
}

// All floors of the tallest building, and requests that make no sense
const tall = addresses.reduce((a, b) => (b.levels > a.levels ? b : a));
const ride = (key, limit = 400) => {
  const result = command(w, p, key);
  if (result !== 'ok') return result;
  let t = 0;
  const before = { x: p.x, z: p.z };
  while (elevatorRide(w, p)) {
    assert(t++ < limit);
    assert.equal(action(w, p), '');
    assert.equal(command(w, p, 'elevator:0'), 'busy');
    w.tick++;
    move(w, p, { go: 1, side: 1, turn: 1, jump: true }, 1 / 30, [p, q]);
    assert(Math.hypot(p.x - before.x, p.z - before.z) < 1.3, 'nobody walks while it moves');
  }
  return t;
};
Object.assign(p, liftPose(tall, 0, 0, 2.2));
assert.equal(action(w, p), 'elevator');
for (const key of ['elevator:0', `elevator:${tall.levels}`, 'elevator:-1', 'elevator:', 'elevator:1.5', 'elevator:999']) assert.notEqual(command(w, p, key), 'ok', key);
let level = 0;
for (const to of [tall.levels - 1, 1, 7, 6, tall.levels - 2, 0]) {
  const ticks = ride('elevator:' + to);
  assert.equal(ticks, rideTime(level, to));
  assert(ticks < 150, 'five seconds at most');
  assert.equal(p.floor, `I:${tall.id}:${to}`);
  assert.equal(p.y, floorY(to));
  assert.equal(atLift(visit(p.floor), p), 'cabin');
  // Facing the way out
  assert(Math.cos(p.a) * tall.nx + Math.sin(p.a) * tall.nz > 0.99);
  level = to;
}
// Out of reach
Object.assign(p, visitPose(tall, 3));
assert.equal(action(w, p), '');
assert.equal(command(w, p, 'elevator:5'), 'busy');

// The display counts every floor and the doors are shut when the floor changes.
const trip = { from: 2, to: 9, at: 100 }, seen = [];
for (let t = 100; t <= 100 + rideTime(2, 9); t++) {
  const s = rideState(trip, t);
  assert(s.doors >= 0 && s.doors <= 1);
  if (seen.at(-1) !== s.floor) seen.push(s.floor);
}
assert.deepEqual(seen, [2, 3, 4, 5, 6, 7, 8, 9]);
assert.equal(rideState(trip, 100 + rideTime(2, 9) - 30).doors, 0);

// Two people fit in the cabin and travel on their own. The one who stays keeps the doors open.
Object.assign(q, liftPose(tall, 0));
Object.assign(p, liftPose(tall, 0, 0, 2));
assert.equal(command(w, p, 'elevator:4'), 'ok');
assert(Math.hypot(p.x - q.x, p.z - q.z) >= 2 * radius - 1e-9);
assert(waiting(w, visit(q.floor), [p, q]));
// A save in the middle of the ride wakes up on the floor where it was.
const copy = structuredClone(w);
restoreCrowd(copy);
assert.equal(elevatorRide(copy, copy.players.one), undefined);
assert.equal(action(copy, copy.players.one), 'elevator');
for (let i = 0; i < 200 && elevatorRide(w, p); i++) step(w, {});
assert.equal(p.floor, `I:${tall.id}:4`);
assert.equal(q.floor, `I:${tall.id}:0`);

// A full cabin upstairs does not trap anybody.
Object.assign(p, liftPose(tall, 0, 0, 2));
Object.assign(q, liftPose(tall, 5));
const crowd = [[0.62, 0.1], [-0.62, 0.1], [0, 0.6], [0, -0.55]].map(([u, v], i) => ({ ...w.people[0], id: 'c' + i, ...liftPose(tall, 5, u, v), v: 0 }));
const others = w.people;
w.people = crowd;
Object.assign(q, liftPose(tall, 9));
assert.equal(command(w, p, 'elevator:5'), 'ok');
for (let i = 0; i < 400 && elevatorRide(w, p); i++) {
  w.tick++;
  move(w, p, {}, 1 / 30, [...crowd, p, q]);
}
assert.equal(p.floor, `I:${tall.id}:5`);
assert.equal(atLift(visit(p.floor), p) === 'cabin', false);
w.people = others;

// A room whose server does not know elevators yet keeps the stairs only.
delete w.elevators;
Object.assign(p, liftPose(tall, 0, 0, 2));
assert.equal(action(w, p), '');
assert.equal(command(w, p, 'elevator:4'), 'busy');
console.log('PASS rides, display, company, saves and older rooms');
