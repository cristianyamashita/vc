import assert from 'node:assert/strict';
import {
  world,
  join,
  restoreCrowd,
  command,
  dt,
  driver,
  pose,
  move,
  action,
  garage,
  vehicle,
  nearest,
} from '../../../page/game/hydratation-city/core.js';
import {
  neighborhoodModels,
  instruments,
  gearLimits,
  axleLayout,
} from '../../../page/game/hydratation-city/drivetrain.js';
import { drivingSpecs, contactMask } from '../../../page/game/hydratation-city/handling.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
import { blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const w = world();
const fleet = (game) => game.cars.filter((c) => neighborhoodModels[c.type]);
const parked = fleet(w);
assert.equal(parked.length, 15);
assert.deepEqual(new Set(parked.map((c) => c.type)), new Set(Object.keys(neighborhoodModels)));
assert.deepEqual(
  new Set(parked.map((c) => districtAt(c.x, c.z).name)),
  new Set(['Nova', 'Nori', 'Delta', 'Porto']),
);
const player = join(w, 'local', 'Ana');
for (const car of parked) {
  assert.equal(districtAt(car.x, car.z).zone, 'compact');
  assert(
    !car.ai && !car.driver && !car.exhibit && !car.v && !blockedGround(car) && !roadsideHits(w, car).length,
  );
  assert.equal(contactMask(car), 0);
  assert(!w.cars.some((other) => other !== car && vehiclesTouch(car, other)));
  Object.assign(player, pose(car.x, car.z - 2.2 * Math.cos(car.a)));
  assert.equal(action(w, player), 'steal');
  assert.equal(nearest(w, player), car);
  assert.equal(car.bodyColor, neighborhoodModels[car.type].color);
  assert(car.mods.turbo);
  assert.equal(axleLayout(car).drive, ['willys', 'bentayga', 'cayenne'].includes(car.type) ? 'AWD' : 'RWD');
  assert.equal(drivingSpecs(car).pull, neighborhoodModels[car.type].pull * 1.2);
  assert.equal(strings[car.type].filter(Boolean).length, 3);

  const game = structuredClone(w);
  const p = game.players.local;
  assert.equal(command(game, p, 'use'), 'ok');
  const c = driver(game, p);
  assert.equal(c.id, car.id);
  Object.assign(c, pose(-3500, 0));
  command(game, p, 'fast');
  let toHundred;
  for (let i = 0; i < 360; i++) {
    move(game, p, { go: 1 });
    if (toHundred == null && instruments(c).speed >= 100) toHundred = (i + 1) * dt;
  }
  if (car.type === 'cayenne') {
    assert.equal(districtAt(car.x, car.z).name, 'Nova');
    assert.equal(car.bodyColor, 0xdb001d);
    assert.equal(gearLimits(c).fast, 275);
    assert(Math.abs(toHundred - 4.4) <= dt);
    console.log('PASS Cayenne 0–100 km/h in', toHundred, 'seconds');
  }
  if (car.type === 'bentayga') {
    assert.equal(axleLayout(car).bias, 0.4);
    assert.equal(districtAt(car.x, car.z).name, 'Nova');
    assert.equal(gearLimits(c).fast, 290);
    assert(Math.abs(toHundred - 4.5) <= dt);
    console.log('PASS Bentayga 0–100 km/h in', toHundred, 'seconds');
  }
  const { speed } = instruments(c);
  assert(speed > 200 && Math.abs(speed - gearLimits(c).fast) < 1e-6, c.type);
  assert.equal(c.damage, 0);
  console.log('PASS', car.type, speed, 'km/h');
}
// Migrate both the original collection and worlds that already have a Bentley.
for (const missing of [['bentayga', 'cayenne'], ['cayenne']]) {
  const previous = structuredClone(w);
  for (const type of missing) delete previous.classicParking[type];
  previous.cars = previous.cars.filter((c) => !missing.includes(c.type));
  restoreCrowd(previous);
  restoreCrowd(previous);
  assert.deepEqual(
    fleet(previous).sort((a, b) => a.id.localeCompare(b.id)),
    [...parked].sort((a, b) => a.id.localeCompare(b.id)),
  );
}
// An occupied curb must not reroute the Cayenne across a garage entrance.
const busy = structuredClone(w);
const bay = busy.cars.find((c) => c.type === 'cayenne');
busy.cars.splice(busy.cars.indexOf(bay), 1, vehicle('occupied', 'car', bay.x, bay.z));
delete busy.classicParking.cayenne;
restoreCrowd(busy);
const alternate = busy.cars.find((c) => c.type === 'cayenne');
assert(alternate && alternate.x !== bay.x);
assert(!busy.cars.some((c) => c !== alternate && vehiclesTouch(alternate, c)));
for (let lot = 0; lot < 42; lot++) {
  const g = garage({ lot });
  for (let z = g.z; z < g.z + 34; z++) {
    assert(!vehiclesTouch(alternate, vehicle('exiting', 'cybertruck', g.x, z, Math.PI / 2)));
  }
}
const old = structuredClone(w);
delete old.classicParking;
old.cars = old.cars.filter((c) => !neighborhoodModels[c.type]);
restoreCrowd(old);
assert.deepEqual(fleet(old), parked);
const [sold, kept] = fleet(old);
old.cars.splice(old.cars.indexOf(sold), 1);
Object.assign(kept, pose(-3200, 0), { owner: player.id, damage: 0.23 });
kept.mods.armor = true;
const save = JSON.parse(JSON.stringify(old));
restoreCrowd(save);
restoreCrowd(save);
assert.deepEqual(fleet(save), fleet(old));
console.log('PASS classic parking, theft and migration without resupply');
