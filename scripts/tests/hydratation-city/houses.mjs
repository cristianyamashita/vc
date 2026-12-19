import assert from 'node:assert/strict';
import {
  world,
  join,
  pose,
  action,
  command,
  move,
  restoreCrowd,
  dt,
  vehicle,
} from '../../../page/game/hydratation-city/core.js';
import { home, houseAt, solid, dist } from '../../../page/game/hydratation-city/world.js';
import { clearStep, blockedGround, walkers } from '../../../page/game/hydratation-city/contacts.js';
import {
  roomName,
  isIndoors,
  upperLevel,
  housePlan,
  houseCameraBlocked,
} from '../../../page/game/hydratation-city/house-plan.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
for (const key of [
  'livingRoom',
  'kitchen',
  'bathroom',
  'stairs',
  'hall',
  'landing',
  'bedroomOne',
  'bedroomTwo',
  'openDoor',
  'closeDoor',
  'doorBlocked',
  'balcony',
  'residence',
  'houseGuide',
  'houseUpdate',
])
  assert.equal(strings[key].filter(Boolean).length, 3);
const w = world();
const p = join(w, 'guest', 'Yui');
let house;
function visit(x, z, room) {
  const point = { x: house.x + x, z: house.z + z };
  for (let i = 0; i < 120 && dist(p, point) > 0.001; i++) {
    const dx = point.x - p.x,
      dz = point.z - p.z;
    const before = p.y;
    move(w, p, { go: -dz / (6.4 * dt), side: dx / (3 * dt), run: 1 });
    assert(Math.abs(p.y - before) < 0.25, 'no vertical jumps');
  }
  assert(
    dist(p, point) < 0.001,
    JSON.stringify([house.lot, room, p.x - house.x, p.z - house.z, x, z, p.floor]),
  );
  if (room) assert.equal(roomName(p, house), room);
}
function toggle(expected) {
  assert.equal(action(w, p), expected);
  const before = { ...p };
  assert.equal(command(w, p, 'use'), 'ok');
  assert.deepEqual(p, before);
  assert.equal(action(w, p), expected === 'openDoor' ? 'closeDoor' : 'openDoor');
}
function openAt(x, z) {
  const X = house.x + x,
    Z = house.z + z;
  assert(!clearStep(w, p, X, Z, walkers(w)));
  assert(houseCameraBlocked(house, X, p.y + 1.7, Z, w.houseDoors[house.lot]));
  toggle('openDoor');
  assert(!houseCameraBlocked(house, X, p.y + 1.7, Z, w.houseDoors[house.lot]));
  visit(x, z);
  assert.equal(command(w, p, 'use'), 'doorBlocked');
}
for (let i = 0; i < 42; i++) {
  const h = home(i);
  house = houseAt(h.x, h.z);
  assert.equal(house.lot, i);
  Object.assign(p, pose(h.x + 4, h.z + 10, -Math.PI / 2));
  visit(4, 9);
  openAt(4, 6.88);
  assert(blockedGround(vehicle('test', 'car', h.x + 4, h.z + 7)));
  assert(!solid(h.x + 13, h.z, 1, true));
  visit(4, 5.32, 'hall');
  assert.equal(p.floor, 'H0');
  assert.notEqual(command(w, p, 'drone'), 'ok');
  visit(5.27, 3, 'hall');
  visit(5.27, -1);
  openAt(5.27, -2.29);
  visit(5.27, -3.9, 'bathroom');
  toggle('closeDoor');
  toggle('openDoor');
  visit(5.27, 3);
  visit(4, 3);
  visit(4, 5.32);
  visit(-6.62, 5.32, 'livingRoom');
  visit(-6.62, 1, 'livingRoom');
  visit(-6.62, -1.85, 'kitchen');
  visit(-3.6, -1.85, 'kitchen');
  assert(!clearStep(w, p, h.x - 4.7, h.z - 3.5, walkers(w)));
  visit(-6.62, -1.85);
  visit(-6.62, 5.32);
  visit(0, 5.32);
  visit(0, 1, 'stairs');
  assert(p.y > house.y + 1);
  assert(!clearStep(w, p, h.x + 1, h.z + 1, walkers(w)));
  visit(0, -4.3, 'landing');
  assert(Math.abs(p.y - house.y - upperLevel) < 0.001);
  const { glazing, offset } = housePlan(house);
  visit(-2.86, -4.3);
  visit(-2.86, -3.5);
  openAt(-2.86, -2.41);
  visit(-2.86, 0, 'bedroomOne');
  visit(-2.86, 1.6);
  visit(glazing[0].x, 1.6);
  visit(glazing[0].x, 4.8);
  openAt(glazing[0].x, 5.76);
  visit(glazing[0].x, 6.7, 'balcony');
  toggle('closeDoor');
  visit(0, 6.7, 'balcony');
  visit(0, 8, 'balcony');
  assert(!clearStep(w, p, house.x, house.z + 8.3, walkers(w)));
  assert(!clearStep(w, p, house.x + offset + 7, house.z + 6.7, walkers(w)));
  assert(!clearStep(w, p, house.x + offset - 5.72, house.z + 7.74, walkers(w)));
  assert.equal(p.floor, 'H1');
  if (i === 0) {
    const saved = structuredClone(w);
    restoreCrowd(saved);
    restoreCrowd(saved);
    const resumed = join(saved, p.id, p.name);
    assert.equal(resumed.floor, 'H1');
    assert.equal(resumed.y, p.y);
    assert.equal(dist(resumed, p), 0);
    assert.deepEqual(saved.houseDoors, w.houseDoors);
  }
  visit(0, 6.7);
  visit(glazing[1].x, 6.7, 'balcony');
  openAt(glazing[1].x, 5.76);
  visit(glazing[1].x, 4.8, 'bedroomTwo');
  toggle('closeDoor');
  visit(glazing[1].x, 1.6);
  visit(2.86, 1.6);
  visit(2.86, -1.2);
  openAt(2.86, -2.41);
  visit(2.86, -3.5, 'landing');
  toggle('closeDoor');
  visit(2.86, -4.3);
  visit(0, -4.3);
  visit(0, 1.42, 'stairs');
  visit(0, 5.32, 'hall');
  visit(4, 5.32, 'hall');
  visit(4, 9);
  assert(!isIndoors(p));
  toggle('closeDoor');
  assert.equal(p.floor, 'G');
}
console.log('PASS all 42 houses, six doors, shared balcony, stairs, rooms and save/rejoin');
const a = join(w, 'host', 'Kai');
toggle('openDoor');
Object.assign(a, pose(house.x + 4, house.z + 6.88, -Math.PI / 2), { floor: 'H0', y: house.y + 0.16 });
assert.equal(command(w, p, 'use'), 'doorBlocked');
assert(!clearStep(w, p, a.x, a.z, walkers(w)));
assert.equal(command(w, a, 'reset'), 'ok');
toggle('closeDoor');
assert.equal(command(w, p, 'closeDoor'), 'busy');
delete w.houseDoors;
restoreCrowd(w);
restoreCrowd(w);
assert.equal(action(w, p), 'openDoor');
console.log('PASS occupied doorway, stale action and legacy save');
