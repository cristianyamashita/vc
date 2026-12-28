import assert from 'node:assert/strict';
import { command, join, pose, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { createDrill } from '../../../page/game/hydratation-city/drill.js';
import { noaOrders } from '../../../page/game/hydratation-city/noa-orders.js';
import { companion } from '../../../page/game/hydratation-city/tutor.js';
import { closestYard, dist } from '../../../page/game/hydratation-city/world.js';

const w = world(), p = join(w, 'local', 'Solo'), n = companion(), orders = noaOrders(n);
const car = Object.assign(vehicle('a', 'car', -240, 3, 0), { driver: p.id });
w.people = [];
w.cars = [car];
Object.assign(p, pose(-240, 3, 0));
n.step(w, p, 1 / 30);
orders.start('stay', car);
orders.tick(w, p);
assert.equal(command(w, p, 'exit'), 'ok');
orders.tick(w, p);
assert.equal(n.car, car.id);
assert.equal(n.soloDriver, false);
orders.stop();
assert.equal(command(w, p, 'enter'), 'ok');
assert.equal(command(w, p, 'exit'), 'ok');
orders.start('convoy', car);
for (let i = 0; i < 90; i++) {
  step(w, { local: { go: 1 } });
  orders.tick(w, p);
}
assert(car.x > -240 && n.soloDriver && !p.fall);
const lead = Object.assign(vehicle('b', 'car', p.x + 3, p.z, 0), { owner: p.id });
w.cars.push(lead);
assert.equal(command(w, p, 'enter'), 'ok');
assert.equal(lead.driver, p.id);
for (let i = 0; i < 270; i++) {
  step(w, { local: { go: i < 120 ? 1 : 0, brake: i >= 120 } });
  orders.tick(w, p);
  assert(!car.driver && n.car === car.id);
}
assert(car.x > -200 && dist(car, lead) < 10 && dist(car, lead) > 5 && car.v < 1);
orders.stop();
console.log('PASS waiting, following on foot, following another vehicle and braking');

w.cars = [];
Object.assign(p, pose(-240, 3, 0));
n.step(w, p, 1 / 30);
const officer = (x) => ({ ...pose(x, 3, 0), id: x, officer: true, duty: p.id, weapon: 'pistol' });
const behind = officer(-248), ahead = officer(-238);
w.people = [ahead, behind];
orders.start('rear');
orders.tick(w, p);
assert((behind.damage || behind.fall?.fatal) && !ahead.damage && !ahead.fall && w.shots.at(-1).companion);
orders.stop();
assert(!n.weapon);
console.log('PASS rear coverage targets a pursuer behind the player');

const city = world(), player = join(city, 'local', 'Solo');
const sports = vehicle('sports', 'ferrari', -240, 3, 0), next = vehicle('next', 'mustang', -265, 3, 0);
city.people = [];
city.cars = [sports, next, { ...vehicle('own', 'atlantic', -237, 3, 0), owner: player.id }];
Object.assign(player, pose(-240, 5, 0));
orders.start('hunt', null, orders.find(city, player));
orders.tick(city, player);
assert.equal(orders.goal[0], sports);
assert.equal(command(city, player, 'steal'), 'ok');
orders.tick(city, player);
const yard = closestYard(sports);
assert.equal(orders.goal[0], yard);
Object.assign(sports, pose(yard.x, yard.z, 0));
Object.assign(player, pose(yard.x, yard.z, 0));
assert.equal(command(city, player, 'sell'), 'offer');
assert.equal(command(city, player, 'yes'), 'buyer');
assert.equal(command(city, player, 'handoff'), 'paid');
orders.tick(city, player);
assert.equal(orders.goal[0], next);
orders.stop();
console.log('PASS valuable target, theft, buyer, payment and next target');

const drill = createDrill('fight', player), moves = new Set();
for (let i = 0; i < 100; i++) {
  step(drill.w, { local: { hit: i < 50 ? 1 : 2 } });
  n.step(drill.w, drill.p, 1 / 30);
  orders.tick(drill.w, drill.p);
  moves.add(n.fight?.kind);
}
assert(moves.has('punch') && moves.has('kick'));
assert(!drill.p.damage && !drill.p.daze && !n.damage && !n.daze);
console.log('PASS isolated sparring with both strikes and no damage');
