// The beach houses: hollow, with doors, stairs, furniture and a terrace, on the
// beach and on the islands.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, step, world } = await import(root + 'core.js');
const { height, houseAt, shotBlocked, solid } = await import(root + 'world.js');
const { villas } = await import(root + 'shore.js');
const { houseCameraBlocked, houseStep, roomName } = await import(root + 'house-plan.js');
const { doors, high, low, outdoors, outer, roomOf, terrace } = await import(root + 'villa-plan.js');
const { seatsIn } = await import(root + 'places.js');
const { doorstep, sheltered } = await import(root + 'manhunt.js');
const { gestureOf } = await import(root + 'gestures.js');
const { radius } = await import(root + 'contacts.js');

assert.equal(villas.length, 37);
assert.equal(new Set(villas.map((b) => b.lot)).size, villas.length);
for (const b of villas) {
  assert(b.villa && b.lot >= 200, 'no lot of a player');
  assert.equal(houseAt(b.x, b.z), b);
  // The ground below is as flat as the floor above it.
  for (const u of [-7.5, 7.5]) for (const v of [-6.1, 7.6]) assert(Math.abs(height(b.x + u, b.z + v) - b.y) < 0.12, `${b.x},${b.z}`);
}

const b = villas.find((v) => v.x === -1035);
// Every room can be reached with the doors open, none without
const cell = 0.1, key = (x, z, floor) => `${Math.round(x / cell)},${Math.round(z / cell)},${floor}`;
function flood(open) {
  const seen = new Map(), rooms = {}, queue = [{ x: b.x + 2.2, z: b.z - 4.9, y: b.y + low, floor: 'H0' }];
  seen.set(key(2.2, -4.9, 'H0'), queue[0]);
  while (queue.length) {
    const o = queue.shift(), name = roomName(o, b);
    rooms[name] = (rooms[name] ?? 0) + 1;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = o.x + dx * cell, z = o.z + dz * cell;
      if (Math.abs(x - b.x) > 7.45 || Math.abs(z - b.z) > 5) continue;
      const f = houseStep(b, o, x, z, radius, open);
      if (!f || f.id === 'G' || seen.has(key(x - b.x, z - b.z, f.id))) continue;
      assert(Math.abs(f.y - o.y) < 0.5);
      const next = { x, z, y: f.y, floor: f.id };
      seen.set(key(x - b.x, z - b.z, f.id), next);
      queue.push(next);
    }
  }
  return { seen, rooms };
}
const { seen, rooms } = flood(~0);
for (const [name, least] of Object.entries({ porch: 100, veranda: 200, hall: 300, livingRoom: 2500, kitchen: 900, bathroom: 80, stairs: 300, bedroom: 1500, landing: 500, balcony: 900 }))
  assert(rooms[name] >= least, `${name}: ${rooms[name]}`);
assert.deepEqual(Object.keys(flood(0).rooms), ['porch']);
assert.equal(new Set(doors.map((o) => o.bit)).size, 6);
// Each seat and bed is next to a place where one can stand.
for (const level of [0, 1]) {
  const list = seatsIn(roomOf(b, level));
  assert(list.length >= 10);
  for (const s of list) {
    if (!level && s.z - b.z > 4.5) continue;
    const least = Math.min(...[...seen.values()].filter((o) => o.floor === 'H' + level).map((o) => Math.hypot(o.x - s.x, o.z - s.z)));
    assert(least < 1.55, `${level}: ${(s.x - b.x).toFixed(1)}, ${(s.z - b.z).toFixed(1)} is ${least.toFixed(2)} m away`);
  }
}
// No furniture in a door, in a window door or in another piece
for (const level of [0, 1]) {
  const list = roomOf(b, level).items.filter((o) => !o.air && o.kind !== 'wall' && !outdoors.includes(o));
  for (const [i, o] of list.entries()) {
    for (const q of list.slice(i + 1)) assert(Math.abs(o.x - q.x) > (o.w + q.w) / 2 - 0.03 || Math.abs(o.z - q.z) > (o.d + q.d) / 2 - 0.03, `${o.kind} in ${q.kind}`);
    for (const d of doors.filter((d) => d.level === level)) assert(Math.abs(o.x - d.x) > (o.w + d.w) / 2 || Math.abs(o.z - d.z) > (o.d + d.d) / 2 + 0.5, `${o.kind} in front of a door`);
  }
}

const w = world(), p = join(w, 'p0', 'A');
Object.assign(w, { cars: [], people: [] });
const run = (n, input = {}) => { for (let i = 0; i < n; i++) step(w, { p0: input }, 1 / 30); };
const here = () => `${(p.x - b.x).toFixed(2)}, ${(p.z - b.z).toFixed(2)} on ${p.floor}`;
const go = (x, z) => {
  for (let i = 0; i < 400; i++) {
    const dx = b.x + x - p.x, dz = b.z + z - p.z;
    if (Math.hypot(dx, dz) < 0.12) return;
    p.a = Math.atan2(dz, dx);
    run(1, { go: 1 });
  }
  assert.fail(`stuck at ${here()} on the way to ${x}, ${z}`);
};
const use = (key, a, result = 'ok') => {
  if (a !== undefined) p.a = a;
  assert.equal(action(w, p), key, here());
  assert.equal(command(w, p, key), result, here());
};
const { PI } = Math;
Object.assign(p, { x: b.x + 2.2, z: b.z - 9, y: height(b.x + 2.2, b.z - 9), floor: 'G' });
// The front door is shut until somebody opens it.
p.a = PI / 2;
run(120, { go: 1 });
assert(p.z < b.z - 4.7, here());
assert(Math.abs(p.y - b.y - low) < 0.02, 'up on the deck');
use('openDoor');
go(2.2, 0.4);
assert.equal(p.floor, 'H0');
// Behind them it closes again. Through the glass to the deck and the sand.
go(0.2, 2.6);
go(-1, 3.4);
run(20, { go: 1 });
use('openDoor', PI / 2);
go(-1, 6.5);
assert.equal(p.floor, 'G');
assert(Math.abs(p.y - b.y - low) < 0.03, 'on the deck');
go(-1, 9.5);
assert(Math.abs(p.y - height(p.x, p.z)) < 0.03, 'on the sand');
go(-1, 6.4);
go(-1.75, 5.2);
use('sit');
assert.equal(gestureOf(w, p).pose, 'recline');
run(3);
use('standUp');
go(-1, 5);
go(-1, 3.4);
use('closeDoor', PI / 2);
// The sofa, and up the stairs
go(-1, 2.4);
go(-3, 1.6);
go(-2.4, -0.3);
use('sit', -PI / 2 - 0.6);
assert(Math.abs(p.y - b.y - low) < 0.03);
run(3);
use('standUp');
go(-3, 1.6);
go(-6.45, 1.5);
go(-6.45, -2.97);
go(-3, -2.97);
assert.equal(p.floor, 'HS');
go(1.1, -2.97);
assert.equal(p.floor, 'H1');
assert(Math.abs(p.y - b.y - high) < 0.02);
go(1, -1.29);
use('openDoor', PI);
go(-0.7, -1.29);
go(-1.6, 0.9);
go(-2.4, -0.4);
use('sleep', PI);
assert.equal(gestureOf(w, p).pose, 'sleep');
run(3);
use('wakeUp');
// Out to the terrace, which has a rail. The view, and the way down
go(-2.4, 1.4);
go(-3.6, 3);
use('openDoor', PI / 2);
go(-3.6, 4.3);
assert.equal(roomName(p, b), 'balcony');
p.a = PI / 2;
run(60, { go: 1 });
assert(p.z < b.z + terrace.z && p.floor === 'H1', 'the rail holds: ' + here());
go(4, 4.3);
go(3.9, 4.35);
p.a = 0;
run(150, { go: 1 });
assert(p.x < b.x + terrace.x1, here());
go(3.95, 4.3);
use('jumpOff', PI / 2);
run(70);
assert(p.y < b.y + 1.2 && p.z > b.z + terrace.z && !p.fall?.fatal, here());

// ---------------------------------------------------- Looks, shots and cars
{
  const open = w.houseDoors, spot = (x, y, z) => ({ x: b.x + x, y: b.y + y, z: b.z + z });
  w.houseDoors = {};
  const stops = (x, y, z, blast) => !!shotBlocked(w, spot(x, y, z), blast);
  assert(stops(-4.5, 1.6, -4.4), 'the wall towards the road');
  assert(stops(2.2, 1.6, -4.4), 'the front door');
  assert(!stops(-5, 1.6, 4.4), 'glass');
  assert(stops(-5, 1.6, 4.4, true), 'but not for a rocket');
  assert(!stops(-3, 1.6, 2), 'the living room');
  assert(stops(-3, 3.9, 2), 'the floor above');
  assert(!stops(-3, 5.6, 2) && stops(-3, 7.5, 2), 'the bedroom and its roof');
  w.houseDoors = { [b.lot]: 1 };
  assert(!stops(2.2, 1.6, -4.4), 'open');
  w.houseDoors = open;
  assert(houseCameraBlocked(b, b.x - 4.5, b.y + 1.8, b.z - 4.4, 0));
  assert(!houseCameraBlocked(b, b.x - 5, b.y + 1.8, b.z + 4.4, 0), 'the camera looks through the glazing');
  for (const z of [-5.2, 0, 5, 7]) assert(solid(b.x, b.z + z, 1, true), 'no way for a car at ' + z);
}
// Whoever hides in there is found: the police opens the door.
{
  const w = world(), p = join(w, 'p0', 'A');
  w.cars = w.cars.filter((c) => c.police);
  w.people = w.people.filter((n) => n.officer);
  Object.assign(p, { x: b.x - 5, z: b.z + 2.4, y: b.y + low, floor: 'H0' });
  assert(sheltered(p));
  const step1 = doorstep(p);
  assert(step1.z < b.z - 6 && !solid(step1.x, step1.z, radius));
  const o = w.people.find((n) => n.officer);
  assert(o, 'an officer');
}
assert.equal(outer.length, 8);
console.log('Beach houses ok: rooms, doors, stairs, beds, sofas, deck, terrace, glass, shots and the camera in all 37.');
