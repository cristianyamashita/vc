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
import { hiluxColors, instruments } from '../../../page/game/hydratation-city/drivetrain.js';
import { tuning } from '../../../page/game/hydratation-city/speedway.js';
import { blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';

const speeds = { lamborghini: 355, ferrari: 340, hilux: 220, fordGT: 347, mustang: 320 };
const resale = { lamborghini: 35000, ferrari: 45000, hilux: 12000, fordGT: 30000, mustang: 18000 };
const w = world();
const fleet = w.cars.filter((c) => Object.hasOwn(speeds, c.type) && !c.sale && c.home === undefined);
const pickups = fleet.filter((c) => c.type === 'hilux');
assert.deepEqual(new Set(pickups.map((c) => c.paint)), new Set(Object.keys(hiluxColors)));
assert.equal(new Set(Object.values(hiluxColors)).size, 9);
{
  const game = world();
  const owner = join(game, 'local', 'Aki');
  const cars = game.cars.filter((c) => c.type === 'hilux');
  for (const c of cars) delete c.paint;
  const car = cars[1];
  car.owner = owner.id;
  cars[2].bodyColor = 0x667788;
  restoreCrowd(game);
  assert.equal(car.paint, 'graphite');
  assert.equal(cars[2].bodyColor, 0x667788);
  assert.equal(cars[3].paint, pickups[3].paint);
  car.driver = owner.id;
  assert.equal(command(game, owner, 'fit-paint-blue'), 'busy');
  Object.assign(car, pose(tuning.x, tuning.z), { mods: { wing: true } });
  Object.assign(owner, pose(tuning.x, tuning.z));
  assert.equal(command(game, owner, 'fit-paint-unknown'), 'busy');
  assert.equal(car.paint, 'graphite');
  for (const color of Object.keys(hiluxColors)) {
    const key = 'fit-paint-' + color;
    assert(key.length <= 18);
    assert.equal(command(game, owner, key), 'repainted');
    assert.equal(car.paint, color);
  }
  const saved = structuredClone(game);
  restoreCrowd(saved);
  const restored = saved.cars.find((c) => c.id === car.id);
  assert.equal(restored.paint, 'orange');
  assert.equal(restored.owner, owner.id);
  assert.deepEqual(restored.mods, { wing: true });
  assert.equal(owner.cash, 0);
  console.log('PASS Hilux street colours, legacy saves, workshop and repaint persistence');
}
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
  assert(!player.pursuit && car.theft.knownAt === game.tick + 1800);
  assert.equal(instruments(car).gear, 2);
  command(game, player, 'slow');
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
  assert.equal(player.offer.price, Math.round(resale[type] * 0.7));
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
  delete player.offer.base;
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
  assert.equal(player.cash, accepted ? 31500 : 45000);
}
console.log('PASS saved Ferrari offers, accepted quote and payout after reload');

delete w.premiumParking;
w.cars = w.cars.filter((c) => !fleet.includes(c));
restoreCrowd(w);
assert.deepEqual(
  w.cars.filter((c) => Object.hasOwn(speeds, c.type) && !c.sale && c.home === undefined),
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
