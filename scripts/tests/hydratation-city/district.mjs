import { noPatrols } from './on-call.mjs';
import assert from 'node:assert/strict';
import { visitors } from '../../../page/game/hydratation-city/pier.js';
import {
  world,
  step,
  restoreCrowd,
  join,
  garage,
  vehicle,
} from '../../../page/game/hydratation-city/core.js';
import { home, solid, street, stopLine, signals, dist } from '../../../page/game/hydratation-city/world.js';
import { poseSample, renderPose } from '../../../page/game/hydratation-city/motion.js';

for (let i = 0; i < 42; i++) {
  const h = home(i),
    g = garage({ lot: i });
  assert.ok(street(h.x) >= 15 + 8.5 && street(g.x) >= 15 + 3.7);
  for (let z = g.z; z <= g.z + 28; z++) assert.ok(!solid(g.x, z, 1, true));
}
// Existing saves gain street parking once. Cars sold or driven away stay gone.
const district = world();
// Dealer demonstrators have separate migration flags and IDs like street-lancer.
const streetParking = (c) => /^street\d/.test(c.id);
const streetCars = district.cars.filter(streetParking);
assert.equal(streetCars.length, 14);
delete district.streetParking;
district.cars = district.cars.filter((c) => !streetCars.includes(c));
restoreCrowd(district);
const car = district.cars.find((c) => c.id === streetCars[0].id);
assert(car && !car.loan && !car.owner && !car.driver);
district.cars = district.cars.filter((c) => c !== car);
restoreCrowd(district);
assert.equal(district.cars.filter(streetParking).length, 13);

const save = world();
delete save.returnCircuit;
save.people = save.people.filter((p) => !p.route);
save.cars = save.cars.filter((c) => !c.north);
for (let i = 0; i < 6; i++) {
  const p = join(save, 'p' + i, 'Test');
  save.cars.push({ ...vehicle('owned' + i, 'car', -307 - 34 * i, -32), owner: p.id, stored: true });
}
restoreCrowd(save);
for (const c of save.cars.filter((c) => c.stored)) assert.equal(dist(c, garage(save.players[c.owner])), 0);
assert.equal(save.people.filter((p) => p.route !== 'nova' && !p.route?.startsWith('pier')).length, 30);
assert.equal(save.people.length, 44 + visitors.length);
assert.equal(save.cars.filter((c) => c.north && !c.police).length, 16);
save.cars = save.cars.filter((c) => c.id !== 'cross0');
restoreCrowd(save);
assert.equal(save.cars.filter((c) => c.north && !c.police).length, 15);

for (const x of signals) {
  const w = world(),
    c = w.cars.find((c) => c.id === 'cross0');
  w.tick = 396;
  w.cars = [c];
  w.people = [];
  Object.assign(c, { x: x + 52, v: 12 });
  for (let i = 0; i < 231; i++) {
    step(w);
    assert.ok(c.x - 2.39 > x + stopLine);
  }
  assert.equal(c.v, 0);
  for (let i = 0; i < 145; i++) step(w);
  assert.ok(c.x < x);
}
// One virtual lap of both city circuits. Cornering must move the car,
// stay clear of the central supports and maintain a continuous heading.
const w = noPatrols(world());
w.people = [];
w.cars = w.cars.filter((c) => c.id === 'cab0' || c.id === 'cross0');
const seen = [new Set(), new Set()];
for (let i = 0; i < 9100; i++) {
  const last = w.cars.map((c) => ({ ...c }));
  step(w);
  w.cars.forEach((c, j) => {
    const travel = dist(last[j], c);
    assert.ok(travel <= 0.401 && !solid(c.x, c.z, 1, true));
    if (c.arc) {
      assert.ok(travel > 0 && c.v <= 5.01);
      seen[j].add(c.next);
    }
  });
}
assert.deepEqual(
  seen.map((s) => s.size),
  [4, 4],
);
const bike = vehicle('m', 'bike', 1, 0, Math.PI - 0.08),
  sample = poseSample(bike);
bike.x = 2;
bike.a = -Math.PI + 0.08;
const mid = renderPose(bike, sample, 0.5);
assert.equal(mid.x, 1.5);
assert.ok(Math.abs(mid.a - Math.PI) < 1e-6);
assert.equal(bike.x, 2);
bike.x = 99;
assert.equal(renderPose(bike, sample, 0.5).x, 99);
console.log(
  'PASS 42 properties, saved garages, one-time population, westbound lights, both circuits and camera interpolation',
);
