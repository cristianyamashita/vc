import assert from 'node:assert/strict';
import {
  medians,
  atMedian,
  hitsBase,
  piers,
  street,
  river,
  PI,
  route,
} from '../../../page/game/hydratation-city/world.js';
import { world, join, vehicle, move, pose, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import { wheelHeights } from '../../../page/game/hydratation-city/handling.js';
import { vehicleHitsBase } from '../../../page/game/hydratation-city/contacts.js';

assert.ok(medians.length > 0);
for (const { x, z, median } of piers) {
  assert.ok(hitsBase(x, z, 0.34));
  if (!median) assert.ok(street(z) >= 17 && (river(x, z) || street(x) >= 17));
}
for (const bed of medians) {
  for (let u = bed.lo; u <= bed.hi; u++) {
    const p = atMedian(bed, u);
    assert.ok(hitsBase(p.x, p.z, 0.34));
    // The avenue at the beach has no cross streets every 200 metres.
    if (!river(p.x, p.z) && Math.abs(p.z) < 2000) assert.ok(street(u) >= 20);
    for (const lane of [-6.2, -3, 3, 6.2]) {
      const q = atMedian(bed, u, lane);
      assert.ok(!hitsBase(q.x, q.z, 1.01));
    }
  }
}
const w = world();
const p = join(w, 'driver', 'Test');
const car = vehicle('test', 'car', 0, 0);
car.driver = p.id;
w.cars = [car];
w.people = [];
for (const direction of [1, -1]) {
  const z = direction > 0 ? 0 : 200;
  const a = (direction * PI) / 2;
  for (const offset of [0, 3, 6.2]) {
    Object.assign(car, pose(-600 - direction * offset, z, a), { damage: 0, v: 20 });
    for (let i = 0; i < 260; i++) move(w, p, { go: 1 });
    if (offset) {
      assert.ok(car.damage === 0 && direction * (car.z - z) > 180);
    } else {
      assert.ok(car.damage > 0 && car.v === 0 && Math.abs(car.z - z) > 27 && Math.abs(car.z - z) < 29);
      for (let i = 0; i < 20; i++) move(w, p, { go: -1 });
      assert.ok(car.v < 0);
    }
  }
  const line = route(pose(-600, z), pose(-600, 200 - z));
  assert.ok(line.some((pt) => direction * (pt.x + 600) > 3));
  Object.assign(car, pose(-600, z, a), { floor: 'I', y: 12, v: 20, damage: 0 });
  for (let i = 0; i < 260; i++) move(w, p, { go: 1 });
  assert.ok(car.floor === 'I' && car.damage === 0 && direction * (car.z - z) > 180);
}
for (const type of ['sport', 'moto']) {
  const c = Object.assign(vehicle('cross', type, -605, 55), { driver: p.id, v: 14 });
  w.cars = [c];
  const heights = new Set();
  for (let i = 0; i < 25; i++) {
    move(w, p, { go: 1 });
    for (const h of wheelHeights(c)) heights.add(h);
  }
  assert(heights.has(0.25) && wheelHeights(c).every((h) => !h));
  assert(c.x > -596 && c.v > 10 && !c.damage);
}
w.cars = [car];
Object.assign(car, pose(-600, 77.333333333, PI / 2), { owner: p.id });
restoreCrowd(w);
assert.ok(!vehicleHitsBase(car) && car.owner === p.id && p.x === car.x && p.z === car.z);
console.log(
  'PASS',
  medians.length,
  'islands, clear intersections, two-way street lanes, maps, ground impacts, elevated deck and save recovery',
);
