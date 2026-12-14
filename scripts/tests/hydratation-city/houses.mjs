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
import { roomName, isIndoors, upperLevel } from '../../../page/game/hydratation-city/house-plan.js';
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
  'enterHouse',
  'leaveHouse',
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
for (let i = 0; i < 42; i++) {
  const h = home(i);
  house = houseAt(h.x, h.z);
  assert.equal(house.lot, i);
  Object.assign(p, pose(h.x + 4, h.z + 10, -Math.PI / 2));
  visit(4, 9);
  assert.equal(action(w, p), 'enterHouse');
  assert(blockedGround(vehicle('test', 'car', h.x + 4, h.z + 7)));
  assert(!solid(h.x + 13, h.z, 1, true));
  visit(4, 5.32, 'hall');
  assert.equal(p.floor, 'H0');
  assert.notEqual(command(w, p, 'drone'), 'ok');
  visit(5.27, 3, 'hall');
  visit(5.27, -3.9, 'bathroom');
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
  for (const s of [-1, 1]) {
    visit(s * 2.86, -4.3);
    visit(s * 2.86, 1, s < 0 ? 'bedroomOne' : 'bedroomTwo');
    assert.equal(p.floor, 'H1');
    if (i === 0) {
      const saved = structuredClone(w);
      restoreCrowd(saved);
      const resumed = join(saved, p.id, p.name);
      assert.equal(resumed.floor, 'H1');
      assert.equal(resumed.y, p.y);
      assert.equal(dist(resumed, p), 0);
    }
    visit(s * 2.86, -4.3);
  }
  visit(0, -4.3);
  visit(0, 1.42, 'stairs');
  visit(0, 5.32, 'hall');
  visit(4, 5.32, 'hall');
  visit(4, 9);
  assert(!isIndoors(p));
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(action(w, p), 'leaveHouse');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.floor, 'G');
}
console.log(
  'PASS all 42 houses, both entrance methods, bathroom, kitchen, living room, stairs, both bedrooms and save/rejoin',
);
const a = join(w, 'host', 'Kai');
for (const player of [p, a]) {
  Object.assign(player, pose(house.x + 4, house.z + 9, -Math.PI / 2));
  assert.equal(command(w, player, 'use'), 'ok');
}
assert(dist(p, a) >= 0.68);
assert(!clearStep(w, p, a.x, a.z, walkers(w)));
assert.equal(command(w, a, 'reset'), 'ok');
assert.equal(a.floor, 'G');
console.log('PASS shared entrance and simultaneous visits');
