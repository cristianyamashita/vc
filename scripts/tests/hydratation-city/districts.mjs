import assert from 'node:assert/strict';
import { districts, districtAt, avenue } from '../../../page/game/hydratation-city/districts.js';
import {
  world,
  join,
  step,
  command,
  restoreCrowd,
  garage,
  vehicle,
  pose,
  destination,
  action,
} from '../../../page/game/hydratation-city/core.js';
import {
  yards,
  home,
  accesses,
  dist,
  route,
  buildings,
  streets,
  localStreets,
  novaParking,
  bank,
  bars,
  dealer,
  armory,
} from '../../../page/game/hydratation-city/world.js';
import { blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { contactMask } from '../../../page/game/hydratation-city/handling.js';
import { pilotRoute } from '../../../page/game/hydratation-city/pilot-route.js';
const w = world();
const area = (p) => districtAt(p.x, p.z);
assert.equal(new Set(districts.map((d) => d.name)).size, 9);
for (const d of districts) {
  const blocks = buildings.filter((b) => area(b) === d);
  const movers = w.cars.filter((c) => c.ai && !c.loop && !c.police && c.type !== 'bus' && area(c) === d);
  assert(blocks.length > 20 && movers.length >= 4, d.name);
  if (d.id === 5) {
    assert(blocks.some((b) => b.h > 100));
    assert([bars, dealer, armory].every((o) => area(o) === d));
    for (const type of ['car', 'taxi', 'suv', 'sport', 'tesla', 'model3', 'cybertruck', 'moto'])
      assert(
        movers.some((c) => c.type === type),
        type,
      );
  } else if ([2, 8].includes(d.id)) {
    assert(blocks.every((b) => b.kind === 'villa' && b.w > 26));
    assert(blocks.some((b) => b.pool) && blocks.some((b) => !b.pool));
    assert(movers.every((c) => ['tesla', 'model3', 'cybertruck', 'sport', 'suv'].includes(c.type)));
  } else if ([4, 6].includes(d.id)) {
    assert(blocks.every((b) => b.kind === 'town' && [2, 3].includes(b.floors)));
  } else {
    assert(blocks.filter((b) => b.floors === 1).length > blocks.length * 0.65);
    assert(blocks.some((b) => b.kind === 'flats') && blocks.some((b) => b.kind === 'trailer'));
    assert(movers.some((c) => c.type === 'moto') && movers.every((c) => ['car', 'moto'].includes(c.type)));
    assert.equal(yards.filter((y) => area(y) === d).length, 1);
  }
}
const roads = new Set();
for (const [a, b] of streets.filter(avenue)) {
  const east = a.z === b.z,
    axis = east ? a.z : a.x;
  if (!east || axis !== 0)
    assert(Math.max(Math.abs(a.x), Math.abs(a.z), Math.abs(b.x), Math.abs(b.z)) <= 1200);
  roads.add((east ? 'Z' : 'X') + axis);
}
assert.deepEqual(roads, new Set(['X-1200', 'X-600', 'X600', 'X1200', 'Z-1200', 'Z0', 'Z1200']));
for (const s of [-1, 1])
  for (let z = -1599; z < 1600; z += 2)
    assert(!buildings.some((b) => Math.abs(b.x - bank(z, s)) < b.w / 2 + 7 && Math.abs(b.z - z) < b.d / 2));
assert(
  dist(
    home(0),
    accesses.find((a) => a.code === 'I-2'),
  ) < 250,
);
function check(c, game = w) {
  assert(!blockedGround(c) && !roadsideHits(game, c).length, JSON.stringify([c.x, c.z]));
}
for (let lot = 0; lot < 42; lot++) {
  assert.equal(area(home(lot)).id, 9);
  const g = garage({ lot });
  for (let z = g.z; z < g.z + 34; z++) {
    const c = vehicle('test', 'car', g.x, z, Math.PI / 2);
    check(c);
    assert(!w.cars.some((o) => !o.ai && vehiclesTouch(c, o)), lot);
  }
}
// Fill both rows with the largest passenger vehicle. Every driver must be
// able to leave, and a second pickup must still fit through each approach.
const parking = world(),
  driver = join(parking, 'test', 'Ana');
const { aisle, rows, bayWidth, count: bays } = novaParking;
parking.people = [];
parking.cars = rows.flatMap(({ x, z, side }, row) =>
  Array.from({ length: bays }, (_, i) =>
    vehicle('bay-' + row + '-' + i, 'cybertruck', x + (i - (bays - 1) / 2) * bayWidth, z, (side * Math.PI) / 2),
  ),
);
assert.equal(parking.cars.length, 48);
function clearParking(c) {
  check(c, parking);
  assert.equal(contactMask(c), 0);
  assert(!parking.cars.some((o) => o.id !== c.id && vehiclesTouch(c, o)), JSON.stringify([c.x, c.z]));
}
for (const c of parking.cars) {
  clearParking(c);
  c.driver = driver.id;
  Object.assign(driver, pose(c.x, c.z, c.a));
  assert.equal(command(parking, driver, 'use'), 'ok');
  assert(!c.driver);
  for (let i = 1; i <= 16; i++) clearParking({ ...c, z: c.z + ((aisle.z - c.z) * i) / 16 });
}
for (const side of [-1, 1])
  for (let x = 600; x <= 800; x++)
    clearParking(vehicle('pass', 'cybertruck', x, aisle.z + (side * aisle.d) / 4, side > 0 ? Math.PI : 0));
for (let lot = 0; lot < 6; lot++) {
  const g = garage({ lot });
  for (let z = aisle.z; z <= g.z; z++) clearParking(vehicle('drive', 'cybertruck', g.x, z, -Math.PI / 2));
}
console.log('PASS 48 occupied bays in Nova, dismounts, both entrances and six rear driveways');
assert(localStreets.length >= 100);
for (const line of localStreets) {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      angle = Math.atan2(dz, dx);
    for (let t = 0; t <= 1; t += 1 / 32)
      for (const s of [-1, 1]) {
        check(
          vehicle(
            'test',
            'car',
            a.x + dx * t + s * 1.85 * Math.sin(angle),
            a.z + dz * t - s * 1.85 * Math.cos(angle),
            angle,
          ),
        );
      }
  }
}
for (const yard of yards) {
  const game = world(),
    p = join(game, 'test', 'Ana');
  const c = vehicle('sale', 'car', yard.x, yard.streetZ, Math.PI / 2);
  game.cars.push(c);
  c.driver = c.stolen = p.id;
  Object.assign(p, pose(c.x, c.z));
  assert.equal(command(game, p, 'sell'), 'offer');
  assert.equal(command(game, p, 'yes'), 'buyer');
  assert.equal(destination(p), yard);
  assert.equal(route(p, yard).at(-2).z, yard.streetZ + 18);
  for (let z = yard.streetZ; z <= yard.z; z++) {
    Object.assign(c, pose(yard.x, z, Math.PI / 2));
    check(c);
  }
  delete c.driver;
  const other = yards.find((y) => y !== yard);
  Object.assign(p, pose(other.x, other.z));
  assert.notEqual(action(game, p), 'handoff');
  Object.assign(p, pose(yard.x, yard.z - 8));
  assert.equal(command(game, p, 'use'), 'paid');
  assert(!game.cars.includes(c));
}
const old = world(),
  owner = join(old, 'p', 'Sol');
delete old.districts;
old.cars = old.cars.filter((c) => !c.district && !/^(curb|nova-)/.test(c.id));
Object.assign(owner, pose(-313, -16.5), { cash: 1234 });
old.cars.push({ ...vehicle('owned', 'car', -307, -32), stored: true, owner: owner.id });
restoreCrowd(old);
const count = old.cars.length;
restoreCrowd(old);
assert.equal(count, old.cars.length);
assert.equal(new Set(old.cars.map((c) => c.id)).size, count);
assert.equal(owner.cash, 1234);
assert(dist(owner, home(0)) < 20);
assert.equal(
  dist(
    garage(owner),
    old.cars.find((c) => c.id === 'owned'),
  ),
  0,
);
for (const s of [-1, 1]) {
  const a = pose(-s * 110, 0, s < 0 ? Math.PI : 0);
  const line = pilotRoute(a, { x: s * 110, z: 0, floor: 'G' });
  assert(line.every((q) => s * q.z < 0));
}
const moving = w.cars.filter((c) => c.ai && !c.loop);
for (let i = 0; i < 450; i++) {
  step(w);
  if (i % 15 === 0)
    for (const c of moving) {
      if (c.arc) continue;
      const offset = (u) => u - Math.round(u / 200) * 200;
      assert(Math.cos(c.a) * offset(c.z) - Math.sin(c.a) * offset(c.x) < 0, c.id);
    }
}
assert.deepEqual(w.broken, {});
console.log(
  'PASS nine districts,',
  localStreets.length,
  'side streets, seven avenues, 42 driveways, four scrapyards, migration and left-hand traffic',
);
