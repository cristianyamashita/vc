import assert from 'node:assert/strict';
import {
  world,
  join,
  move,
  command,
  vehicle,
  driver,
  action,
  pose,
  dt,
  restoreCrowd,
  rentalCar,
  rentalQuote,
} from '../../../page/game/hydratation-city/core.js';
import {
  fleet,
  speedway,
  services,
  rentalExtras,
  neonSettings,
  neonOrder,
  tuning,
  oval,
  trackOffset,
  onTrack,
  outsideEdge,
  trackRoll,
} from '../../../page/game/hydratation-city/speedway.js';
import { branches } from '../../../page/game/hydratation-city/airfields.js';
import { gearLimits, hasPilot, isTesla } from '../../../page/game/hydratation-city/drivetrain.js';
import { drivingSpecs } from '../../../page/game/hydratation-city/handling.js';
import { impactDamage } from '../../../page/game/hydratation-city/contacts.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { height, route, dist } from '../../../page/game/hydratation-city/world.js';
const w = world(),
  p = join(w, 'one', 'Test'),
  run = (k) => command(w, p, k);
assert.equal(run('track-ferrari'), 'busy');
Object.assign(p, pose(speedway.x, speedway.z));
assert.equal(run('use'), 'speedway');
assert.equal(run('track-ferrari'), 'poor');
assert.equal(run('track-toString'), 'busy');
for (const [type, price] of Object.entries(fleet)) {
  Object.assign(p, pose(speedway.x, speedway.z), { cash: price });
  assert.equal(run('track-' + type), 'trackRented');
  const c = driver(w, p);
  assert.equal(c.type, type);
  assert.equal(p.cash, 0);
  assert.equal(run('sell'), 'busy');
  assert.equal(run('fit-wing'), 'busy');
  assert.equal(run('use'), 'carReturned');
  assert(!w.cars.includes(c));
}
// All combinations must fit room actions, including the longest model name.
for (const extra of rentalExtras) assert.equal(extra.price * 5, services[extra.part]);
for (const model of [...Object.keys(fleet), 'sedan']) {
  for (let mask = 0; mask < 64; mask++) {
    const quote = rentalQuote(model, mask);
    assert(quote.key.length <= 18);
    assert.equal(
      quote.price,
      (fleet[model] ?? 500) +
        Object.keys(quote.mods ?? {}).reduce((sum, part) => sum + services[part] / 5, 0),
    );
  }
}
{
  const quote = rentalQuote('lamborghini', 63);
  assert.equal(quote.price, 2610);
  Object.assign(p, pose(speedway.x, speedway.z), { cash: quote.price });
  for (const key of ['car:sedan:1', 'car:toString:1', 'car:ferrari:64', 'car:ferrari:-1', 'car:ferrari:1:0'])
    assert.equal(run(key), 'busy');
  assert.equal(run(quote.key), 'trackRented');
  const c = driver(w, p);
  assert.equal(p.cash, 0);
  assert.deepEqual(c.mods, Object.fromEntries(Object.keys(services).map((part) => [part, true])));
  assert.equal(run('led:1:1:cc44ff'), 'neonSaved');
  assert.deepEqual(c.mods.neon, { mode: 'neonSolid', color: '#cc44ff', on: true });
  assert.equal(p.cash, 0);
  assert.equal(gearLimits(c).fast, 426);
  assert(hasPilot(c));
  assert.equal(run('boost'), 'ok');
  assert.equal(run('use'), 'carReturned');
  assert(!w.cars.includes(c));
}
// An uncollected branch rental used to prevent opening the track office.
{
  const owned = { ...vehicle('personal', 'sport', -4050, 8), owner: p.id };
  w.cars.push(owned);
  const desk = branches[0].desk;
  Object.assign(p, pose(desk.x, desk.z), { cash: 1310 });
  assert.equal(run(rentalQuote('mustang', 1).key), 'busy');
  assert.equal(run(rentalQuote('sedan', 33).key), 'carRented');
  const old = rentalCar(w, p);
  assert.deepEqual(old.mods, { turbo: true, neon: true });
  assert.equal(p.cash, 500);
  Object.assign(p, pose(speedway.x, speedway.z));
  assert.equal(run('use'), 'speedway');
  assert.equal(run('track-ferrari'), 'poor');
  p.cash = fleet.ferrari;
  const upgraded = rentalQuote('ferrari', 8);
  assert.equal(run(upgraded.key), 'poor');
  assert.equal(rentalCar(w, p), old);
  assert.equal(p.cash, fleet.ferrari);
  p.cash = 3000;
  old.passenger = 'guest';
  assert.equal(run('track-ferrari'), 'rentalOccupied');
  delete old.passenger;
  const blocked = [-14, -7, 0, 7, 14].map((offset) =>
    vehicle('blocked' + offset, 'car', speedway.x + offset, -5),
  );
  w.cars.push(...blocked);
  assert.equal(run(upgraded.key), 'busy');
  assert.equal(rentalCar(w, p), old);
  assert.equal(p.cash, 3000);
  w.cars = w.cars.filter((c) => !blocked.includes(c));
  assert.equal(run(upgraded.key), 'trackRented');
  assert(!w.cars.includes(old));
  const racer = driver(w, p);
  assert.deepEqual(racer.mods, { wing: true });
  assert.equal(run('exit'), 'ok');
  Object.assign(p, pose(speedway.x, speedway.z));
  assert.equal(run('use'), 'speedway');
  assert.equal(run('track-mustang'), 'trackRented');
  assert(!w.cars.includes(racer));
  assert(!driver(w, p).mods);
  assert.equal(run('exit'), 'ok');
  Object.assign(p, pose(desk.x, desk.z));
  assert.equal(run('use'), 'carRental');
  assert.equal(run('rentCar'), 'carRented');
  assert.equal(p.cash, 410);
  assert.equal(w.cars.filter((c) => c.rental && c.loan === p.id).length, 1);
  assert(w.cars.includes(owned));
}
console.log('PASS temporary rental upgrades, price, model, budget, parking and exchange checks');
Object.assign(p, pose(tuning.x, tuning.z), { cash: 5000 });
assert.equal(run('use'), 'tuning');
assert.equal(run('fit-neon'), 'busy');
p.cash = 0;
const car = vehicle('track-test', 'ferrari', tuning.x, tuning.z);
Object.assign(car, { driver: p.id, owner: p.id, fast: true });
w.cars = [car];
w.people = [];
assert.equal(run('use'), 'tuning');
assert.equal(run('fit-nitro'), 'poor');
assert.equal(run('fit-constructor'), 'busy');
assert.equal(run('led:1:1:cc44ff'), 'busy');
assert.equal(run('fit-led:1:1:cc44ff'), 'poor');
for (const invalid of ['fit-led:9:1:cc44ff', 'fit-led:1:2:000000', 'fit-led:1:1:tt1234', 'fit-led:1:1:ff']) {
  assert.equal(run(invalid), 'busy');
  assert(!car.mods);
}
p.cash = 20000;
for (const [part, price] of Object.entries(services)) {
  const balance = p.cash;
  assert.equal(run('fit-' + part), 'installed');
  assert.equal(run('fit-' + part), 'busy');
  assert.equal(p.cash, balance - price);
}
assert.deepEqual(neonSettings(car.mods.neon), { mode: 'neonSolid', color: '#00ffff', on: true });
const balance = p.cash;
assert.equal(run('fit-led:1:1:cc44ff'), 'busy');
for (const on of [true, false]) {
  const kit = { mode: 'neonSolid', color: '#498bfb', on };
  for (const [index, mode] of ['neonSolid', 'neonWings', 'neonFlames', 'neonRays', 'neonPulse', 'neonChase'].entries()) {
    assert.deepEqual(neonSettings({ ...kit, mode }), kit);
    assert.equal(run('led:' + index + ':' + Number(on) + ':498bfb'), 'neonSaved');
    assert.deepEqual(car.mods.neon, kit);
  }
  assert.equal(neonOrder(kit, true), 'fit-led:0:' + Number(on) + ':498bfb');
  assert.equal(run(neonOrder(kit, false)), 'neonSaved');
  assert.equal(run('fit-neon'), 'busy');
}
car.v = -2;
assert.equal(run('led:1:1:aa11ff'), 'stop');
car.v = 0;
assert.equal(run('led:1:1:77xx77'), 'busy');
assert.equal(p.cash, balance);
assert.equal(car.mods.neon.on, false);
console.log('PASS one-time underglow, rental controls, legacy kits, custom colors and power');
assert.equal(impactDamage(car, 0.9), 0.2);
assert(hasPilot(car) && !isTesla(car));
const basic = { type: 'suv' },
  fast = { type: 'ferrari' };
for (const base of [basic, fast]) {
  const upgraded = { ...base, mods: car.mods };
  assert.equal(gearLimits(upgraded).fast, gearLimits(base).fast * 1.2);
  assert.equal(drivingSpecs(upgraded).pull, drivingSpecs(base).pull * 1.2);
  assert.equal(drivingSpecs(upgraded).corner, drivingSpecs(base).corner * 1.25);
}
const copy = structuredClone(w);
restoreCrowd(copy);
restoreCrowd(copy);
assert.deepEqual(driver(copy, copy.players.one).mods, car.mods);
for (const dest of [tuning, speedway]) {
  Object.assign(car, dest === tuning ? pose(-500, 797, 0) : pose(-3720, 2.9, Math.PI));
  assert.deepEqual(route(car, dest).at(-1), dest);
  const pilot = createPilot();
  assert(pilot.start(car, dest));
  for (let i = 0; i < 1500 && pilot.active; i++) {
    w.tick++;
    move(w, p, pilot.controls(w, car, {}, dt));
  }
  assert(!pilot.active && dist(car, dest) < 3 && car.damage === 0);
}
const before = p.cash;
assert.equal(run('exit'), 'ok');
assert.equal(run('use'), 'speedway');
assert.equal(run('enter'), 'ok');
assert.equal(driver(w, p), car);
assert.equal(before, p.cash);
Object.assign(car, pose(-4125, 220, Math.PI / 2), { v: gearLimits(car).fast / 3.6 });
assert.equal(run('boost'), 'ok');
for (let i = 0; i < 60; i++) {
  move(w, p, { go: 1 });
  w.tick++;
}
assert(Math.abs(car.v * 3.6 - 408 * 1.15) < 0.001);
w.tick = car.nitroUntil;
assert.equal(run('boost'), 'busy');
w.tick = car.nitroReady;
assert.equal(run('boost'), 'ok');
assert.equal(action(w, p), '');
assert(Math.abs(height(oval.x, oval.south + 268) - 36 * Math.tan((25 * Math.PI) / 180)) < 0.001);
assert(Math.abs(trackRoll(pose(oval.x, oval.south + 250, Math.PI)) - (25 * Math.PI) / 180) < 0.001);
// Drive through every ground transition using actual throttle and steering.
const racer = vehicle('stock', 'ferrari', -4125, 70, Math.PI / 2);
Object.assign(racer, { driver: p.id, fast: true, v: 62 });
w.cars = [racer];
for (let i = 0; i < 3600 && !racer.bestLap; i++) {
  w.tick++;
  const { x, z, a, v } = racer;
  const offset = trackOffset(x, z);
  const bend = z > oval.south || z < oval.north;
  const tangent = Math.atan2(z - Math.min(oval.south, Math.max(oval.north, z)), x - oval.x) + Math.PI / 2;
  const turn = (bend ? 0.83 : 0) + Math.sin(tangent - a) * 6 + offset * 0.055;
  move(w, p, { go: v < 62 ? 1 : 0, turn });
  assert(Math.abs(offset) < 2);
}
assert(racer.bestLap * dt > 110 && racer.bestLap * dt < 116);
assert.equal(racer.damage, 0);
racer.x += 24;
move(w, p, {});
assert(!racer.lap);
console.log('PASS rentals, upgrades, saves, pilot, nitro and full lap', racer.bestLap * dt);
assert.equal(outsideEdge(oval.south - 400), 18);
assert.equal(outsideEdge(oval.north), 50);
assert.equal(outsideEdge(oval.south), 50);
assert(Math.abs(trackRoll(pose(oval.x, oval.south + 285, Math.PI)) - (50 * Math.PI) / 180) < 0.001);
assert(!onTrack({ x: oval.x, z: oval.north - 301 }));
// Reproduce a held steering key at top speed, with a late turn-in.
// Test both ends, both driving directions, and wet and dry asphalt.
for (const type of Object.keys(fleet))
  for (const end of [-1, 1])
    for (const side of [-1, 1])
      for (const rain of [0, 1]) {
        const start = end === 1 ? oval.south : oval.north;
        const c = vehicle('racer', type, oval.x + side * oval.radius, start, (end * Math.PI) / 2);
        w.cars = [c];
        w.rain = rain;
        Object.assign(c, {
          driver: p.id,
          fast: true,
          v: gearLimits(c).fast / 3.6,
          lap: { start: w.tick, direction: 1 },
        });
        let widest = 0,
          exited = false;
        for (let i = 0; i < 350; i++) {
          w.tick++;
          const turning = (c.z - start) * end >= 60 || (c.x - oval.x) * side < 0;
          move(w, p, { go: 1, turn: turning ? side * end : 0 });
          widest = Math.max(widest, trackOffset(c.x, c.z));
          assert(c.lap && onTrack(c), type + ' left the banking');
          if ((c.z - start) * end < 0 && (c.x - oval.x) * side < 0) {
            exited = true;
            break;
          }
        }
        assert(exited && widest > oval.half && c.damage === 0);
      }
console.log('PASS both banked turns at rental top speeds, both directions, rain and dry');
