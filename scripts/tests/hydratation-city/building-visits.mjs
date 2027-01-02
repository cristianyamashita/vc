import assert from 'node:assert/strict';
import {
  world,
  join,
  command,
  action,
  pose,
  restoreCrowd,
} from '../../../page/game/hydratation-city/core.js';
import {
  addresses,
  entranceAt,
  visit,
  visitPose,
  blocked,
  floorY,
  storey,
  stairwell,
} from '../../../page/game/hydratation-city/addresses.js';
import { buildings } from '../../../page/game/hydratation-city/world.js';
import { clearStep, walkers, radius, walk } from '../../../page/game/hydratation-city/contacts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const w = world(),
  p = join(w, 'test', 'Ana'),
  people = walkers(w);
const covered = new Set(addresses.map((a) => a.b));
assert(buildings.every((b) => b.style === 'house' || b.mansion || covered.has(b)));
const failed = [];
let flights = 0;
// Follow a polyline from the middle of the front wall using the actual walker.
function follow(a, person, points) {
  for (const [u, v] of points) {
    const x = a.cx + a.nz * u + a.nx * v,
      z = a.cz - a.nx * u + a.nz * v;
    const n = Math.ceil(Math.hypot(x - person.x, z - person.z) / 0.2);
    for (let i = n; i > 0; i--) {
      const before = person.y;
      assert(walk(w, person, (x - person.x) / i, (z - person.z) / i, []), person.floor + ' to ' + [u, v]);
      assert(Math.abs(person.y - before) < 0.16);
    }
  }
}
for (const a of addresses) {
  if (a.brand == null) assert.equal(strings['place_' + a.type]?.length, 3, a.type);
  const door = visitPose(a, -1);
  Object.assign(p, pose(door.x, door.z, door.a + Math.PI));
  if (a.type === 'villa') {
    // Hollow houses, see manors.mjs: the door opens instead of leading elsewhere.
    assert(a.b.manor && !entranceAt(p) && action(w, p) === 'openDoor', `door of ${a.id}`);
    continue;
  }
  if (!clearStep(w, p, p.x, p.z, people) || entranceAt(p) !== a || action(w, p) !== 'enterBuilding') {
    failed.push([a.id, a.type, a.x, a.z, action(w, p)]);
    continue;
  }
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(visit(p.floor).a, a);
  assert.equal(action(w, p), 'leaveBuilding');
  // Walk straight in from the door, detouring around the lobby counter. Upstairs
  // the way is in the middle.
  for (let level = 0; level < a.levels; level++) {
    const origin = visitPose(a, level);
    const plan = visit(origin.floor);
    assert(!blocked(plan, origin.x, origin.z, radius));
    if (a.levels === 1) continue;
    const { stair } = plan;
    assert(stair);
    if (level + 1 === a.levels) continue;
    const reception = plan.items.find((o) => o.kind === 'reception');
    // The fountain in the lobby of a resort and the buffet of its restaurant
    const middle = plan.items.find((o) => o.kind === 'fountain' || o.kind === 'buffet');
    // Upstairs in a resort the suites are at the front, and the corridor behind them.
    // In a residential or office building one arrives on the landing, see home-rooms.mjs
    // and work-rooms.mjs.
    for (let d = a.type === 'resort' && level ? 10 : (plan.home || plan.work) && level ? -stair.front - 0.9 : 1; d < -stair.front - 0.8; d += 0.2) {
      const offset = reception && Math.abs(d + reception.z) < 1.6 ? 2.95 : middle && Math.abs(d + middle.z) < middle.d / 2 + 0.5 ? middle.w / 2 + 0.6 : 0;
      const u = offset + (level ? 0 : a.shift);
      const x = a.cx - a.nx * d + a.nz * u;
      const z = a.cz - a.nz * d - a.nx * u;
      assert(!blocked(plan, x, z, radius), origin.floor);
    }
    const aisle = stair.front + 1,
      left = -stairwell.half - 0.7,
      right = -left;
    const route = [
      [level ? 0 : a.shift, aisle],
      [left, aisle],
      [left, stair.z],
      [right, stair.z],
      [right, aisle],
      [0, aisle],
    ];
    const [[start]] = route;
    const walker = { ...origin, x: a.cx + a.nx * aisle + a.nz * start, z: a.cz + a.nz * aisle - a.nx * start };
    follow(a, walker, route);
    assert.equal(walker.y, floorY(level + 1));
    assert.equal(visit(walker.floor).level, level + 1);
    follow(a, walker, route.reverse());
    assert.equal(walker.floor, origin.floor);
    assert.equal(walker.y, origin.y);
    flights++;
  }
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.floor, 'G');
  assert(clearStep(w, p, p.x, p.z, people));
}
assert.deepEqual(failed, []);
console.log('PASS', addresses.length, 'doorways, arrival and return to street');
const tower = addresses.find((a) => a.type === 'office');
Object.assign(p, visitPose(tower, 0));
const room = visit(p.floor);
assert(blocked(room, tower.x, tower.z, radius));
assert.equal(command(w, p, 'leaveBuilding'), 'ok');
Object.assign(p, visitPose(tower, 0));
const counter = room.items.find((i) => i.kind === 'reception' || i.kind === 'frontdesk');
assert(!clearStep(w, p, tower.cx + tower.nz * counter.x + tower.nx * counter.z, tower.cz - tower.nx * counter.x + tower.nz * counter.z, people));
const { stair } = room;
follow(tower, p, [
  [0, -3],
  [0, stair.front + 1],
  [-3.3, stair.front + 1],
  [-3.3, stair.z],
  [0, stair.z],
]);
assert.equal(action(w, p), '');
assert(Math.abs(p.y - floorY(0) - storey / 2) < 0.01);
const copy = structuredClone(w);
restoreCrowd(copy);
const resumed = copy.players.test;
assert.equal(resumed.floor, p.floor);
assert.equal(resumed.y, p.y);
follow(tower, resumed, [[3.3, stair.z]]);
assert.equal(resumed.y, floorY(1));
resumed.y = -106;
restoreCrowd(copy);
assert.equal(resumed.y, floorY(1));
console.log('PASS', flights, 'staircases in both directions, mid-flight save and legacy restore');
