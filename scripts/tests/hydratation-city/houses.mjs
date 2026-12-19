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
  'homeGuide',
  'removePack',
  'wearPack',
  'eat',
  'ate',
  'sit',
  'standUp',
  'sleep',
  'wakeUp',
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
function rest(start, end) {
  const before = { ...p };
  if (house.lot !== p.lot) {
    assert.equal(command(w, p, start), 'busy');
    return;
  }
  assert.equal(action(w, p), start);
  assert.equal(command(w, p, 'use'), 'ok');
  const still = { ...p };
  assert(dist(p, before) > 0.6);
  move(w, p, { go: 1, turn: 1, side: 1 });
  assert.deepEqual(p, still);
  assert.equal(action(w, p), end);
  const saved = structuredClone(w);
  restoreCrowd(saved);
  const resumed = join(saved, p.id, p.name);
  assert.equal(action(saved, resumed), end);
  assert.equal(command(saved, resumed, 'use'), 'ok');
  assert.equal(dist(resumed, before), 0);
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(dist(p, before), 0);
  assert.equal(p.a, before.a);
  assert.equal(p.floor, before.floor);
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
  assert.equal(command(w, p, 'eat'), 'busy');
  assert.equal(command(w, p, 'removePack'), i === 0 ? 'ok' : 'busy');
  visit(6.7, 5.32, 'hall');
  if (!i) {
    assert.equal(action(w, p), 'wearPack');
    assert.equal(command(w, p, 'use'), 'ok');
    assert(!p.packOff);
    assert.equal(action(w, p), 'removePack');
    assert.equal(command(w, p, 'use'), 'ok');
    assert(p.packOff);
  }
  visit(5.27, 3, 'hall');
  visit(5.27, -1);
  openAt(5.27, -2.29);
  visit(5.27, -3.9, 'bathroom');
  toggle('closeDoor');
  toggle('openDoor');
  visit(5.27, 3);
  visit(4, 3);
  visit(4, 5.32);
  visit(-3.58, 5.32, 'livingRoom');
  visit(-3.58, 2.46, 'livingRoom');
  rest('sit', 'standUp');
  visit(-3.58, 5.32);
  visit(0, 5.32);
  visit(0, 1, 'hall');
  visit(0, -1.98);
  visit(-2.5, -1.98, 'kitchen');
  if (!i) {
    assert.equal(action(w, p), 'eat');
    p.damage = 0.4;
    p.healAt = w.tick + 100;
    assert.equal(command(w, p, 'use'), 'ate');
    assert(!p.damage && !p.healAt && p.toastUntil > w.tick);
  }
  assert(!clearStep(w, p, h.x - 4.7, h.z - 1.98, walkers(w)));
  visit(-2.5, -3.54);
  visit(-4.95, -3.54);
  visit(-4.95, -5.68);
  visit(0, -5.68, 'stairs');
  if (!i) {
    const saved = structuredClone(w);
    const old = saved.players[p.id];
    Object.assign(old, { x: h.x, z: h.z + 0.5 });
    restoreCrowd(saved);
    restoreCrowd(saved);
    const resumed = join(saved, p.id, p.name);
    assert.equal(resumed.floor, 'HS');
    assert(dist(resumed, p) < 0.001);
    assert.equal(resumed.a, 0);
  }
  assert(p.y > house.y + 1);
  assert(!clearStep(w, p, h.x, h.z - 4.76, walkers(w)));
  visit(4.5, -5.68, 'landing');
  assert(!clearStep(w, p, h.x, h.z - 4.42, walkers(w)), 'upper guard rail');
  visit(4.5, -3.5);
  assert(Math.abs(p.y - house.y - upperLevel) < 0.001);
  const { glazing, offset } = housePlan(house);
  visit(-2.86, -3.5);
  openAt(-2.86, -2.41);
  visit(-2.86, 0, 'bedroomOne');
  rest('sleep', 'wakeUp');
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
  visit(3.36, 0);
  rest('sleep', 'wakeUp');
  visit(2.86, -1.2);
  openAt(2.86, -2.41);
  visit(2.86, -3.5, 'landing');
  toggle('closeDoor');
  visit(4.5, -3.5);
  visit(4.5, -5.68);
  visit(4.5, -5.06);
  visit(0, -5.06, 'stairs');
  visit(-4.95, -5.06);
  assert.equal(p.floor, 'H0');
  visit(-4.95, -3.54);
  visit(0, -3.54);
  visit(0, 5.32, 'hall');
  visit(4, 5.32, 'hall');
  visit(4, 9);
  assert(!isIndoors(p));
  assert(!p.packOff);
  toggle('closeDoor');
  assert.equal(p.floor, 'G');
}
console.log('PASS 42 houses, doors, balcony, stairs, backpack, sofa, food, both beds and save/rejoin');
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
