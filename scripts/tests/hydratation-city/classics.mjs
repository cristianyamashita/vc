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
  salePrice,
} from '../../../page/game/hydratation-city/core.js';
import {
  neighborhoodModels,
  paintOptions,
  instruments,
  gearLimits,
  axleLayout,
} from '../../../page/game/hydratation-city/drivetrain.js';
import { drivingSpecs, contactMask } from '../../../page/game/hydratation-city/handling.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
import { blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { tuning } from '../../../page/game/hydratation-city/speedway.js';
import { maverickStripe } from '../../../page/game/hydratation-city/classics.js';

const w = world();
const fleet = (game) => game.cars.filter((c) => neighborhoodModels[c.type] && c.ring === undefined && !c.sale && c.home === undefined);
const parked = fleet(w);
assert.equal(parked.length, 16);
assert.deepEqual(new Set(parked.map((c) => c.type)), new Set(Object.keys(neighborhoodModels)));
assert.deepEqual(
  new Set(parked.map((c) => districtAt(c.x, c.z).name)),
  new Set(['Nova', 'Nori', 'Delta', 'Porto']),
);
const player = join(w, 'local', 'Ana');
{
  const game = structuredClone(w), p = game.players.local;
  const car = game.cars.find((c) => c.type === 'maverick');
  const paints = paintOptions(car.type);
  assert.equal(new Set(Object.values(paints)).size, 9);
  assert.equal(car.bodyColor, paints.orange);
  assert(maverickStripe(paints.white));
  assert.equal(maverickStripe(paints.mistBlue), null);
  car.driver = p.id;
  assert.equal(command(game, p, 'fit-paint-white'), 'busy');
  Object.assign(car, pose(tuning.x, tuning.z));
  Object.assign(p, pose(tuning.x, tuning.z));
  assert.equal(command(game, p, 'fit-paint-unknown'), 'busy');
  for (const paint of Object.keys(paints)) {
    assert.equal(strings[paint].filter(Boolean).length, 3);
    assert.equal(command(game, p, 'fit-paint-' + paint), 'repainted');
    assert.equal(car.paint, paint);
    assert.equal(car.bodyColor, undefined);
  }
  assert.equal(p.cash, 0);
  const saved = JSON.parse(JSON.stringify(game));
  restoreCrowd(saved);
  const restored = saved.cars.find((c) => c.id === car.id);
  assert.equal(restored.paint, 'wine');
  assert.equal(restored.bodyColor, undefined);
  assert.deepEqual(restored.mods, { turbo: true });
  console.log('PASS Maverick finishes, workshop access and paint persistence');
}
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
  assert.equal(axleLayout(car).drive, ['willys', 'bentayga', 'cayenne', 'pajero'].includes(car.type) ? 'AWD' : 'RWD');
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
  if (car.type === 'pajero') {
    assert.equal(districtAt(car.x, car.z).name, 'Nova');
    assert.equal(gearLimits(c).fast, 210);
    assert(toHundred > 5 && toHundred < 9);
    console.log('PASS Pajero 0–100 km/h in', toHundred, 'seconds');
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
  const value = salePrice(c);
  assert(value > 1850, c.type);
  c.v = 0;
  c.damage = 0.4;
  assert.equal(command(game, p, 'sell'), 'offer');
  const discounted = Math.round(value * 0.7);
  assert.equal(p.offer.price, discounted);
  assert.equal(command(game, p, 'yes'), 'buyer');
  // Recreate an accepted generic quote from an old save. A later repair
  // must not inflate the quote, even if the discounted price is below $1850.
  delete p.offer.base;
  p.offer.price = 1295;
  restoreCrowd(game);
  assert.equal(p.offer.price, discounted);
  c.damage = 0;
  restoreCrowd(game);
  assert.equal(p.offer.price, discounted);
  const { x, z } = p.offer.goal;
  Object.assign(c, pose(x, z));
  Object.assign(p, pose(x, z));
  assert.equal(command(game, p, 'handoff'), 'paid');
  assert.equal(p.cash, discounted);
  assert.equal(command(game, p, 'handoff'), 'busy');
  console.log('PASS', car.type, speed, 'km/h, resale $' + value + ', damaged payout $' + p.cash);
}
const valueOf = (type) => salePrice(parked.find((c) => c.type === type));
assert.equal(valueOf('beetleBlack'), valueOf('beetleGreen'));
for (const group of [
  ['beetleBlack', 'willys', 'pajero', 'deluxe', 'opala', 'maverick', 'eType', 'boss429'],
  ['cayenne', 'bentayga', 'dawn', 'singer', 'bmw507', 'zagato', 'atlantic'],
]) {
  const values = group.map(valueOf);
  assert(values.every((n, i) => !i || n > values[i - 1]));
}
// Migrate both the original collection and worlds that already have a Bentley.
for (const missing of [['bentayga', 'cayenne'], ['cayenne'], ['pajero']]) {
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
// The new factory paint reaches older saves, but never a car that was painted.
const faded = structuredClone(w);
const paintOn = (type) => faded.cars.find((c) => c.type === type);
paintOn('beetleGreen').bodyColor = 0x408f48;
paintOn('willys').bodyColor = 0x123456;
restoreCrowd(faded);
assert.equal(paintOn('beetleGreen').bodyColor, neighborhoodModels.beetleGreen.color);
assert.equal(paintOn('willys').bodyColor, 0x123456);
paintOn('willys').bodyColor = 0xe11818;
restoreCrowd(faded);
assert.equal(paintOn('willys').bodyColor, neighborhoodModels.willys.color);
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
