import assert from 'node:assert/strict';
import {
  world,
  catalog,
  join,
  restoreCrowd,
  step,
  pose,
  command,
  move,
  driver,
  action,
  availableSeat,
} from '../../../page/game/hydratation-city/core.js';
import { dealer, showroom, PI } from '../../../page/game/hydratation-city/world.js';
import { tuning } from '../../../page/game/hydratation-city/speedway.js';
import { maverickPaints } from '../../../page/game/hydratation-city/classics.js';
import { hiluxColors, modelYColors, vezelColors, sportsPaints } from '../../../page/game/hydratation-city/drivetrain.js';
import { radioTicks } from '../../../page/game/hydratation-city/police.js';
const exhibits = (w) => w.cars.filter((c) => c.exhibit);
const w = world(),
  p = join(w, 'a', 'Ana'),
  q = join(w, 'b', 'Ren');
const demo = exhibits(w).find((c) => c.type === 'model3');
Object.assign(p, pose(demo.x, demo.z - 3.5), { cash: 20000 });
Object.assign(q, pose(demo.x + 2, demo.z));
for (const hour of [8, 12, 19.999]) {
  w.hour = hour;
  assert.equal(command(w, p, 'use'), 'dealer');
  assert(!availableSeat(w, p));
  for (const cmd of ['steal', 'ride', 'enter']) assert.equal(command(w, p, cmd), 'busy');
  assert(!driver(w, p));
}
for (const hour of [20, 23.99, 0, 7.999]) {
  w.hour = hour;
  assert.equal(action(w, p), 'steal');
  assert.equal(command(w, p, 'buy-taxi'), 'dealerClosed');
  assert.equal(p.cash, 20000);
}
w.hour = 22;
assert.equal(command(w, p, 'use'), 'ok');
assert.equal(p.cash, 20000);
assert.equal(driver(w, p), demo);
assert.equal(demo.stolen, p.id);
assert(!demo.exhibit && !demo.owner);
assert(!p.pursuit);
assert.equal(demo.theft.knownAt, w.tick + 1800);
assert.equal(command(w, q, 'steal'), 'busy');
assert(!driver(w, q));
assert.equal(command(w, q, 'ride'), 'ok');
assert.equal(demo.passenger, q.id);
assert.equal(exhibits(w).length, showroom.length - 1);
const saved = structuredClone(w);
restoreCrowd(saved);
assert.equal(exhibits(saved).length, showroom.length - 1);
assert.equal(driver(saved, saved.players.a).id, demo.id);
for (let i = 0; i <= radioTicks; i++) step(w);
assert.equal(w.cars.filter((c) => c.police === p.id).length, 0);
w.hour = 7.99999;
step(w);
assert(w.hour >= 8);
assert.equal(exhibits(w).length, showroom.length - 1, 'occupied platform');
Object.assign(demo, pose(-380, 19));
for (let i = 0; i < 151; i++) step(w);
assert.equal(exhibits(w).length, showroom.length);
assert.notEqual(exhibits(w).find((c) => c.type === demo.type).id, demo.id);
assert.equal(driver(w, p), demo);
assert.equal(new Set(w.cars.map((c) => c.id)).size, w.cars.length);
const old = world();
delete old.dealerStock;
old.cars = old.cars.filter((c) => !c.exhibit);
restoreCrowd(old);
restoreCrowd(old);
assert.equal(exhibits(old).length, showroom.length);

// Stock migration must neither return a taken car nor duplicate the new EV.
const prior = world();
prior.dealerStock = true;
delete prior.electricParking.modely;
delete prior.vezelParking;
prior.cars = prior.cars.filter((c) => !['modely', 'vezel'].includes(c.type) && !(c.exhibit && c.type === 'sport'));
for (const car of exhibits(prior)) {
  if (car.type === 'tesla') car.x = dealer.x + 8.4;
  if (car.type === 'model3') car.x = dealer.x + 16.8;
  if (car.type === 'cybertruck') car.x = dealer.x + 25.2;
}
restoreCrowd(prior);
restoreCrowd(prior);
assert.equal(prior.cars.filter((c) => c.type === 'modely' && !c.exhibit).length, 1);
assert.equal(exhibits(prior).length, showroom.length - 1);
for (const slot of showroom) {
  const car = exhibits(prior).find((c) => c.type === slot.type);
  if (slot.type === 'sport') assert(!car);
  else assert.equal(car.x, slot.x);
}

const eight = world();
eight.dealerStock = 8;
delete eight.vezelParking;
eight.cars = eight.cars.filter((c) => c.type !== 'vezel' && !(c.exhibit && c.type === 'taxi'));
for (const car of exhibits(eight)) {
  if (car.type === 'suv') car.x = dealer.x - 8.4;
  if (car.type === 'car') car.x = dealer.x - 25.2;
}
restoreCrowd(eight);
restoreCrowd(eight);
assert.equal(eight.dealerStock, showroom.length);
assert.equal(exhibits(eight).length, showroom.length - 1);
assert(!exhibits(eight).some((c) => c.type === 'taxi'));
assert.equal(exhibits(eight).filter((c) => c.type === 'vezel').length, 1);
const parked = (w) => w.cars.filter((c) => c.id.startsWith('vezel-'));
assert.deepEqual(parked(eight).map((c) => [c.paint, c.x, c.z]), [['black', -328, 19], ['red', -324, 19]]);
eight.cars = eight.cars.filter((c) => c.id !== 'vezel-black');
restoreCrowd(eight);
assert.deepEqual(parked(eight).map((c) => c.paint), ['red']);

// Migrate a nine-stand save once, preserving an empty spot overnight.
const nine = world();
nine.dealerStock = 9;
delete nine.sportsParking;
nine.cars = nine.cars.filter(c => !sportsPaints[c.type] && !(c.exhibit && c.type === 'taxi'));
const former = ['car', 'taxi', 'suv', 'vezel', 'sport', 'tesla', 'model3', 'modely', 'cybertruck'];
for (const c of exhibits(nine)) c.x = dealer.x + 6.8 * (former.indexOf(c.type) - 4);
restoreCrowd(nine);
restoreCrowd(nine);
assert.equal(exhibits(nine).length, showroom.length - 1);
for (const slot of showroom) {
  const demo = exhibits(nine).find(c => c.type === slot.type);
  if (slot.type === 'taxi') assert(!demo);
  else assert.equal(demo.x, slot.x);
}
for (const type of Object.keys(sportsPaints)) {
  const parked = nine.cars.filter(c => !c.exhibit && c.type === type);
  assert.equal(parked.length, 1);
  assert.equal(parked[0].id, 'street-' + type);
  nine.cars.splice(nine.cars.indexOf(parked[0]), 1);
}
restoreCrowd(nine);
assert(!nine.cars.some(c => !c.exhibit && sportsPaints[c.type]));

for (const [type, paints] of Object.entries({ modely: modelYColors, vezel: vezelColors, ...sportsPaints, hilux: hiluxColors, maverick: maverickPaints })) {
  for (const paint of Object.keys(paints)) {
    const w = world(),
      p = join(w, 'local', 'Sol');
    Object.assign(p, pose(dealer.x, dealer.z), { cash: catalog[type] });
    for (const bad of [
      'model3-blue', 'modely-orange', 'modely-blue-extra', 'modely-constructor',
      'vezel-white', 'vezel-blue', 'vezel-constructor',
    ]) {
      assert.equal(command(w, p, 'buy-' + bad), 'busy');
      assert.equal(p.cash, catalog[type]);
    }
    const prefix = 'buy-' + type + '-';
    const buy = prefix + (prefix.length + paint.length > 18 ? Object.keys(paints).indexOf(paint) : paint);
    assert(buy.length <= 18);
    assert.equal(command(w, p, buy), 'purchased');
    assert.equal(p.cash, 0);
    const saved = structuredClone(w);
    restoreCrowd(saved);
    const car = saved.cars.find((c) => c.id === p.purchase);
    assert.equal(car.type, type);
    assert.equal(car.paint, paint);
    assert.equal(car.owner, p.id);
    if (sportsPaints[type]) {
      const owner = saved.players.local;
      Object.assign(car, pose(tuning.x, tuning.z), { driver: owner.id });
      Object.assign(owner, pose(tuning.x, tuning.z));
      const repaint = paint === 'black' ? 'white' : 'black';
      assert.equal(command(saved, owner, 'fit-paint-unknown'), 'busy');
      assert.equal(command(saved, owner, 'fit-paint-' + repaint), 'repainted');
      restoreCrowd(saved);
      assert.equal(saved.cars.find(c => c.id === car.id).paint, repaint);
      assert.equal(owner.cash, 0);
    }
  }
}
console.log('PASS showroom migrations, street cars, purchases, workshop and ownership after reload');

// Pull off each stand, turn into the aisle, then drive through the glass storefront's central opening.
for (const slot of showroom) {
  const w = world(),
    p = join(w, 'a', 'Ana');
  Object.assign(p, pose(slot.x, slot.z - 3.6));
  w.hour = 20;
  assert.equal(command(w, p, 'use'), 'ok');
  const c = driver(w, p);
  assert.equal(c.type, slot.type);
  const direction = Math.sign(dealer.x - slot.x);
  let stage = 0;
  for (let i = 0; i < 390 && c.z >= 15; i++) {
    const a = (c.a + PI / 2) * direction;
    if (
      (stage === 0 && c.z <= 32.8) ||
      (stage === 1 && a >= PI / 2 - 0.09) ||
      (stage === 2 && (dealer.x - c.x) * direction <= 2.55) ||
      (stage === 3 && a <= 0.09)
    )
      stage++;
    move(w, p, { go: c.v < 4 ? 1 : 0, turn: stage === 1 ? direction : stage === 3 ? -direction : 0 });
  }
  assert(c.z < 15 && c.v > 0 && !c.damage, c.type + ' exit');
}
console.log(
  'PASS shop hours, stock locking, two players, silent theft, save/load, morning restock and all showroom exit drives',
);
