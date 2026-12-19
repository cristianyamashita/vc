import assert from 'node:assert/strict';
import {
  world,
  join,
  pose,
  action,
  nearest,
  command,
  driver,
  move,
  restoreCrowd,
} from '../../../page/game/hydratation-city/core.js';
import { districtAt, roadWidth } from '../../../page/game/hydratation-city/districts.js';
import { buildings } from '../../../page/game/hydratation-city/world.js';
import { instruments } from '../../../page/game/hydratation-city/drivetrain.js';
import { blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';

const speeds = { lamborghini: 355, ferrari: 340, hilux: 220, fordGT: 347, mustang: 320 };
const resale = { lamborghini: 35000, ferrari: 32000, hilux: 12000, fordGT: 30000, mustang: 18000 };
const w = world();
const fleet = w.cars.filter((c) => Object.hasOwn(speeds, c.type));
const p = join(w, 'local', 'Sol');
for (const name of ['Central', 'Sora', 'Laguna']) {
  const local = fleet.filter((c) => districtAt(c.x, c.z)?.name === name);
  assert.deepEqual(new Set(local.map((c) => c.type)), new Set(Object.keys(speeds)), name);
}
for (const c of fleet) {
  const zone = districtAt(c.x, c.z).zone;
  const curb = Math.round(c.z / 200) * 200;
  const side = Math.cos(c.a);
  assert((curb - c.z) * side > 0);
  assert(Math.abs(Math.abs(c.z - curb) - roadWidth(true, curb, c.x) + 1.6) < 1e-6);
  if (zone === 'villa')
    assert(
      buildings.some(
        (b) => b.kind === 'villa' && b.facing === side && b.x === c.x && Math.abs(b.z - c.z) < 55,
      ),
    );
  else assert.equal(zone, 'center');
  assert(!c.ai && !c.v && !blockedGround(c) && !roadsideHits(w, c).length);
  assert(!w.cars.some((other) => c !== other && vehiclesTouch(c, other)));
  Object.assign(p, pose(c.x, c.z - 2.2 * side));
  assert.equal(action(w, p), 'steal');
  assert.equal(nearest(w, p), c);
}

for (const [type, speed] of Object.entries(speeds)) {
  const game = world(),
    player = join(game, 'local', 'Sol');
  const car = game.cars.find((c) => c.type === type);
  Object.assign(player, pose(car.x, car.z - Math.cos(car.a) * 2));
  assert.equal(command(game, player, 'use'), 'ok');
  assert.equal(driver(game, player), car);
  assert.equal(car.stolen, player.id);
  assert.equal(player.pursuit.limit, 500);
  Object.assign(car, pose(-3500, 0));
  for (let i = 0; i < 120; i++) move(game, player, { go: 1 });
  assert.equal(instruments(car).speed, 80);
  command(game, player, 'fast');
  for (let i = 0; i < 300; i++) move(game, player, { go: 1 });
  assert(Math.abs(instruments(car).speed - speed) < 1e-6, type);
  assert.equal(car.damage, 0);
  car.v = 0;
  car.damage = 0.4;
  assert.equal(command(game, player, 'sell'), 'offer');
  assert.equal(player.offer.price, resale[type] * 0.7);
  assert.equal(command(game, player, 'no'), 'ok');
  car.damage = 0;
  assert.equal(command(game, player, 'sell'), 'offer');
  assert.equal(player.offer.price, resale[type]);
  assert.equal(command(game, player, 'yes'), 'buyer');
  const { x, z } = player.offer.goal;
  Object.assign(car, pose(x, z));
  Object.assign(player, pose(x, z));
  assert.equal(command(game, player, 'use'), 'paid');
  assert.equal(player.cash, resale[type]);
  assert(!game.cars.includes(car));
  console.log('PASS', type, speed, 'km/h, resale $' + player.cash);
}

// Esc closes the dialog without declining. A reload must update the old
// quote on the same car, whether the player has accepted it or not.
for (const accepted of [false, true]) {
  const game = world();
  const player = join(game, 'local', 'Sol');
  const car = game.cars.find((c) => c.id === 'premium-41');
  assert.equal(car.type, 'ferrari');
  Object.assign(player, pose(car.x, car.z, car.a));
  car.driver = car.stolen = player.id;
  car.damage = accepted ? 0.4 : 0;
  assert.equal(command(game, player, 'sell'), 'offer');
  if (accepted) assert.equal(command(game, player, 'yes'), 'buyer');
  const original = { ...player.offer };
  player.offer.price = accepted ? 1295 : 1850;
  restoreCrowd(game);
  if (!accepted) assert.equal(command(game, player, 'sell'), 'offer');
  assert.deepEqual(player.offer, original);
  if (!accepted) assert.equal(command(game, player, 'yes'), 'buyer');
  car.damage = 0.6;
  restoreCrowd(game);
  const { x, z } = player.offer.goal;
  Object.assign(car, pose(x, z));
  Object.assign(player, pose(x, z));
  assert.equal(command(game, player, 'use'), 'paid');
  assert.equal(player.cash, accepted ? 22400 : 32000);
}
console.log('PASS saved Ferrari offers, accepted quote and payout after reload');

delete w.premiumParking;
w.cars = w.cars.filter((c) => !fleet.includes(c));
restoreCrowd(w);
assert.deepEqual(
  w.cars.filter((c) => Object.hasOwn(speeds, c.type)),
  fleet,
);
const sold = w.cars.pop();
const kept = w.cars.at(-1);
Object.assign(kept, pose(-3200, 0), { stolen: p.id });
const save = JSON.parse(JSON.stringify(w));
restoreCrowd(save);
restoreCrowd(save);
assert.equal(save.cars.length, w.cars.length);
assert.equal(new Set(save.cars.map((c) => c.id)).size, save.cars.length);
assert(!save.cars.some((c) => c.id === sold.id));
assert.equal(save.cars.find((c) => c.id === kept.id).x, -3200);
console.log('PASS', fleet.length, 'parked vehicles, villa frontage, theft, police and save migration');
