import assert from 'node:assert/strict';
import {
  world,
  join,
  restoreCrowd,
  command,
  action,
  driver,
  move,
  step,
  pose,
  barPrices,
  catalog,
  salePrice,
  destination,
} from '../../../page/game/hydratation-city/core.js';
import {
  dent,
  blockedGround,
  roadsideHits,
  impactDamage,
} from '../../../page/game/hydratation-city/contacts.js';
import { bodyType, neighborhoodModels, premiumModels } from '../../../page/game/hydratation-city/drivetrain.js';
import {
  dealer,
  armory,
  bars,
  venues,
  barAt,
  barFront,
  dist,
  buyer,
  drop,
  takeaway,
  showroom,
  route,
  solid,
} from '../../../page/game/hydratation-city/world.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
for (const key of [
  'dealer',
  'showroom',
  'bars',
  'armory',
  'courier',
  'cab',
  'taxiOnly',
  'collectFood',
  'loadFood',
  'drink',
  ...Object.keys(barPrices),
  'purchased',
  'cheers',
  'bar',
  'barMenu',
  'barUpdate',
  'leaveBar',
  'courierBike',
  'districtHelp',
  'sedan',
  'sport',
  'suv',
]) {
  assert.equal(strings[key].filter(Boolean).length, 3, key);
}
assert.deepEqual(
  new Set(Object.keys(catalog)),
  new Set([...showroom.map(s => s.type), ...Object.keys(neighborhoodModels), ...Object.keys(premiumModels), 'boxTruck', 'flatbed']),
);
for (const [type, price] of Object.entries(catalog)) {
  const w = world(),
    p = join(w, 'buyer', 'Ana');
  p.cash = price;
  command(w, p, 'buy-' + type);
  assert.equal(p.cash, price);
  Object.assign(p, pose(dealer.x, dealer.z));
  assert.equal(command(w, p, 'use'), 'dealer');
  assert.equal(command(w, p, 'buy-' + type), 'purchased');
  assert.equal(p.cash, 0);
  const bought = w.cars.find((c) => c.id === p.purchase);
  assert.equal(bodyType(bought), type);
  assert.equal(!!bought.mods?.turbo, Object.hasOwn(neighborhoodModels, type));
  assert(salePrice(bought) > 0 && salePrice(bought) < price, type);
  if (['lancer', 'supra', 'gtr', 'rx7'].includes(type)) assert.equal(salePrice(bought), price / 2);
  assert.equal(bought.owner, p.id);
  assert(!blockedGround(bought) && !roadsideHits(w, bought).length);
  Object.assign(p, pose(bought.x + 2, bought.z));
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(driver(w, p), bought);
  assert.equal(command(w, p, 'taxi'), type === 'taxi' ? 'ok' : 'taxiOnly');
  if (type === 'taxi') assert.equal(p.job.kind, 'taxi');
  else assert(!p.job);
  assert.equal(impactDamage(bought, 0.6), 0.6 / 3);
  dent(bought, 37.5, 1, 0);
  assert.equal(bought.damage, 0.5 / 3);
  assert.equal(impactDamage({ type: 'moto' }, 0.6), 0.6);
}
{
  const w = world(),
    p = join(w, 'driver', 'Rui'),
    other = join(w, 'two', 'Mia');
  Object.assign(p, pose(armory.x, armory.z));
  assert.equal(command(w, p, 'use'), 'armory');
  Object.assign(p, pose(bars.x, bars.z));
  assert.equal(command(w, p, 'use'), 'bar');
  assert.equal(command(w, p, 'drink'), 'cheers');
  assert(p.toastUntil > w.tick);
  assert.equal(w.people.filter((o) => o.route === 'bar').length, 24);
  assert(w.cars.filter((o) => o.ai && o.courier).length >= 4);
  const rider = w.cars.find((o) => o.courier && o.ai);
  const x = rider.x;
  for (let i = 0; i < 25; i++) step(w);
  assert.notEqual(x, rider.x);
  const c = w.cars.find((o) => o.courier && !o.ai);
  Object.assign(p, pose(c.x, c.z - 2));
  assert.equal(action(w, p), 'steal');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(driver(w, p), c);
  assert(p.pursuit);
  assert.equal(command(w, p, 'courier'), 'collectFood');
  assert.equal(command(w, p, 'loadFood'), 'busy');
  assert.equal(command(w, other, 'loadFood'), 'stop');
  move(w, p, {});
  assert.deepEqual(destination(p), takeaway);
  Object.assign(c, pose(takeaway.x, takeaway.z));
  assert.equal(command(w, p, 'use'), 'delivery');
  move(w, p, {});
  assert.deepEqual(destination(p), drop);
  Object.assign(c, pose(drop.x, drop.z));
  assert.equal(command(w, p, 'finish'), 'paid');
  assert.equal(driver(w, p), c);
  assert.equal(p.cash, 600);
  assert.notEqual(command(w, p, 'finish'), 'paid');
  assert.equal(command(w, p, 'sell'), 'offer');
  assert.equal(command(w, p, 'yes'), 'buyer');
  for (const z of [6, 16, 19, 25]) {
    Object.assign(c, pose(buyer.x, buyer.streetZ + z, Math.PI / 2));
    assert.notEqual(command(w, p, 'handoff'), 'paid');
  }
  assert(route(c, buyer).at(-1) === buyer);
  for (let z = 1; z <= buyer.z - buyer.streetZ; z++) {
    Object.assign(c, pose(buyer.x, buyer.streetZ + z, Math.PI / 2));
    assert(!blockedGround(c) && !roadsideHits(w, c).length, 'gate ' + z);
  }
  assert(solid(buyer.x + 10, buyer.z - 21, 1, true));
  assert(solid(buyer.x - 22.65, buyer.z, 1, true));
  assert(solid(buyer.x, buyer.z + 21, 1, true));
  const value = p.offer.price;
  assert.equal(command(w, p, 'handoff'), 'paid');
  assert.equal(p.cash, 600 + value);
  restoreCrowd(w);
  assert(!w.cars.some((o) => o.id === c.id));
}
{
  const w = world();
  const added = (c) => c.courier || /^(city|avenue)/.test(c.id);
  assert(w.cars.filter(added).length >= 34);
  w.cars = w.cars.filter((c) => !added(c));
  w.people = w.people.filter((p) => p.route !== 'bar');
  delete w.cityLife;
  restoreCrowd(w);
  const n = w.cars.length;
  restoreCrowd(w);
  assert.equal(n, w.cars.length);
  assert.equal(w.people.filter((p) => p.route === 'bar').length, 24);
  assert.equal(new Set(w.cars.map((c) => c.id)).size, n);
  console.log('PASS dealership models, driver jobs, bar, shop, yard, durability, save migration', n, 'vehicles');
}

// Walk the same route the rendered entrance marks, in both directions.
// F from the terrace also has to work away from the centre of the door.
assert.deepEqual(venues.map((v) => v.name), ['TSUBOHACHI', 'TORIKIZOKU', 'HYDRATATION DEPARTMENT']);
for (const venue of venues) {
  const w = world(),
    a = join(w, 'a', 'Sol'),
    b = join(w, 'b', 'Luna');
  const { x } = venue;
  // Past the bench of the avenue, which stops whoever does not jump.
  Object.assign(a, pose(x, 20, Math.PI / 2));
  for (let i = 0; i < 70; i++) move(w, a, { go: 1, run: 1 });
  assert(a.z > 32 && barAt(a) === venue);
  assert.equal(action(w, a), 'barMenu');
  for (const [item, price] of Object.entries(barPrices)) {
    a.cash = price - 1;
    assert.equal(command(w, a, item), 'poor');
    assert.equal(a.cash, price - 1);
    a.cash = price;
    assert.equal(command(w, a, item), item);
    assert.equal(a.cash, 0);
    assert.equal(a.barItem, item);
    assert(a.toastUntil > w.tick);
  }
  for (let i = 0; i < 70; i++) move(w, a, { go: -1, run: 1 });
  assert(a.z < 20 && action(w, a) === 'bar');
  a.cash = 100;
  for (const item of Object.keys(barPrices)) assert.equal(command(w, a, item), 'busy');
  assert.equal(a.cash, 100);
  assert(solid(x + 5, barFront, 0.34, false));
  assert(solid(x, barFront, 1, true));
  assert(!solid(x, barFront, 0.34, false));
  Object.assign(a, pose(x - 12, 19));
  Object.assign(b, pose(x + 12, 19));
  for (const p of [a, b]) {
    assert.equal(command(w, p, 'use'), 'bar');
    assert.equal(barAt(p), venue);
    assert(p.z > barFront && p.z < 42);
    assert.equal(command(w, p, 'use'), 'barMenu');
    assert.equal(command(w, p, 'drink'), 'cheers');
    assert.equal(p.barItem, 'drink');
  }
  assert(dist(a, b) >= 0.68);
  for (const p of [a, b]) {
    assert.equal(command(w, p, 'leaveBar'), 'ok');
    assert(p.z < barFront);
    assert.equal(command(w, p, 'leaveBar'), 'busy');
  }
  assert(dist(a, b) >= 0.68);
  console.log('PASS walk, doors, car exclusion, simultaneous visits, toast and exit', venue.name);
}
{
  const w = world();
  delete w.barInteriors;
  w.people = w.people.filter((p) => p.route !== 'bar' || p.z < barFront);
  const n = w.cars.length;
  restoreCrowd(w);
  restoreCrowd(w);
  assert.equal(w.cars.length, n);
  const patrons = w.people.filter((p) => p.route === 'bar');
  assert.equal(new Set(patrons.map((p) => p.id)).size, 24);
  assert.equal(patrons.length, 24);
  assert(w.barInteriors);
}

// An accepted car may be handed over on foot even beyond boarding range.
// A second vehicle, a different driver, or a retry cannot complete the sale.
{
  const w = world(),
    seller = join(w, 'seller', 'Rui'),
    other = join(w, 'buyer', 'Ana');
  const car = w.cars.find((o) => o.id === 'park0');
  const sell = (key) => command(w, seller, key);
  Object.assign(seller, pose(car.x, car.z - 2.5));
  assert.equal(sell('use'), 'ok');
  assert.equal(driver(w, seller), car);
  assert.equal(sell('sell'), 'offer');
  const { id, price } = seller.offer;
  assert.equal(sell('sell'), 'offer');
  assert.equal(seller.offer.id, id);
  assert.equal(sell('yes'), 'buyer');
  Object.assign(car, pose(buyer.x, buyer.z, Math.PI / 2));
  move(w, seller, {});
  assert.equal(action(w, seller), 'handoff');
  assert.equal(sell('exit'), 'ok');
  Object.assign(seller, pose(buyer.x, buyer.z - 10));
  assert.equal(action(w, seller), 'handoff');
  Object.assign(other, pose(buyer.x + 2.5, buyer.z));
  assert.equal(command(w, other, 'handoff'), 'busy');
  assert.equal(command(w, other, 'enter'), 'ok');
  assert.equal(sell('handoff'), 'busy');
  assert.equal(command(w, other, 'exit'), 'ok');
  for (const [x, z] of [
    [4.2, 0],
    [0, 5.7],
  ]) {
    Object.assign(car, pose(buyer.x + x, buyer.z + z));
    assert.equal(sell('handoff'), 'busy');
  }
  Object.assign(car, pose(buyer.x - 3, buyer.z));
  Object.assign(seller, pose(buyer.x, buyer.streetZ + 15));
  assert.equal(sell('handoff'), 'busy');
  Object.assign(seller, pose(buyer.x, buyer.z - 10));
  const wrong = w.cars.find((o) => o.id === 'park3');
  Object.assign(wrong, pose(buyer.x + 3, buyer.z), { driver: seller.id });
  assert.equal(sell('handoff'), 'busy');
  delete wrong.driver;
  assert.equal(seller.cash, 0);
  assert.equal(sell('use'), 'paid');
  assert.equal(sell('handoff'), 'busy');
  assert(!w.cars.includes(car) && w.cars.includes(wrong));
  assert.equal(seller.receipts[id], price);
  assert.equal(seller.cash, price);
  assert.equal(other.cash, 0);
  assert(!seller.offer && !destination(seller));
  console.log(
    'PASS Motors offer ID, on-foot delivery, bay edges, wrong driver, wrong car and single payment',
  );
}
