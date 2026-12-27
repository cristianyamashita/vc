import assert from 'node:assert/strict';
import {
  world,
  restoreCrowd,
  join,
  step,
  command,
  action,
  driver,
  vehicle,
  pose,
  nearest,
  canSell,
  availableSeat,
  leave,
} from '../../../page/game/hydratation-city/core.js';
import {
  vehiclesTouch,
  contact,
  roadsideHits,
  blockedGround,
  touchesCar,
} from '../../../page/game/hydratation-city/contacts.js';
import { isTruck, gearLimits } from '../../../page/game/hydratation-city/drivetrain.js';
import { platformAction, deckHeight } from '../../../page/game/hydratation-city/trucks.js';
import { dist } from '../../../page/game/hydratation-city/world.js';
import { noPatrols } from './on-call.mjs';
import { strings } from '../../../page/game/hydratation-city/strings.js';
// Parked in the city. The regional ring has lorries of its own in traffic.
const trucks = (w) => w.cars.filter((c) => isTruck(c) && c.ring === undefined);
const byId = (w, id) => w.cars.find((c) => c.id === id);
function advance(w, n, input = {}) {
  for (let i = 0; i < n; i++) step(w, { local: input });
}
{
  const w = world();
  assert.equal(trucks(w).filter((c) => c.type === 'flatbed').length, 4);
  assert.equal(trucks(w).filter((c) => c.type === 'boxTruck').length, 4);
  for (const c of trucks(w)) {
    assert(gearLimits(c).fast > gearLimits(c).slow);
    assert(!blockedGround(c) && !roadsideHits(w, c).length && !contact(c, w.people));
    assert(!w.cars.some((o) => o !== c && vehiclesTouch(c, o)));
    assert(touchesCar(c, c.x + 3.98, c.y, c.z));
  }
  for (const key of [
    'boxTruck',
    'flatbed',
    'loadCar',
    'unloadCar',
    'loadingCar',
    'unloadingCar',
    'rampBlocked',
    'loadedCar',
    'truckHelp',
  ])
    assert.equal(strings[key].filter(Boolean).length, 3, key);
  delete w.trucks;
  w.cars = w.cars.filter((c) => !isTruck(c) && c.id !== 'platform-car');
  delete w.market;
  restoreCrowd(w);
  assert.equal(trucks(w).length, 8);
  w.cars = w.cars.filter((c) => c.id !== 'box1');
  delete w.market;
  restoreCrowd(w);
  assert.equal(trucks(w).length, 7);
  assert.equal(new Set(w.cars.map((c) => c.id)).size, w.cars.length);
  console.log('PASS truck parking, contacts, languages, old saves and no duplicates');
}
function setup() {
  const w = noPatrols(world()),
    p = join(w, 'local', 'Sol');
  const truck = byId(w, 'flatbed0'),
    car = byId(w, 'platform-car');
  w.cars = [truck, car];
  delete w.market;
  w.people = [];
  car.owner = p.id;
  truck.stolen = p.id;
  Object.assign(p, pose(car.x, car.z + 2.4));
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(driver(w, p), car);
  return { w, p, truck, car };
}
{
  const { w, p, truck, car } = setup();
  const tryInvalid = (target, fields) => {
    const before = { ...target };
    Object.assign(target, fields);
    assert.equal(platformAction(w, p, car), undefined);
    assert.equal(command(w, p, 'loadCar'), 'rampBlocked');
    assert.equal(driver(w, p), car);
    assert.equal(truck.cargo, fields.cargo);
    assert(!car.carrier);
    for (const key of Object.keys(fields)) {
      if (key in before) target[key] = before[key];
      else delete target[key];
    }
  };
  for (const patch of [
    { v: 1 },
    { z: car.z + 2 },
    { a: 0 },
    { x: truck.x - 9 },
    { type: 'moto' },
    { type: 'bus' },
    { type: 'flatbed' },
    { passenger: 'guest' },
    { loan: p.id },
  ])
    tryInvalid(car, patch);
  for (const patch of [
    { v: -0.5 },
    { driver: 'peer' },
    { passenger: 'peer' },
    { type: 'boxTruck' },
    { cargo: 'other' },
    { owner: 'peer' },
    { floor: 'I' },
  ])
    tryInvalid(truck, patch);
  assert.equal(platformAction(w, p, car), 'loadCar');
  assert.equal(command(w, p, 'loadCar'), 'ok');
  assert.equal(driver(w, p), truck);
  assert(!canSell(p, truck) && !canSell(p, car));
  assert(!action(w, p));
  assert.equal(command(w, p, 'exit'), '');
  const x = truck.x;
  advance(w, 35, { go: 1, turn: 1 });
  assert.equal(truck.x, x);
  assert(car.y > truck.y && car.y < truck.y + deckHeight && car.pitch > 0);
  assert(!vehiclesTouch(car, truck));
  assert.equal(truck.cargo, car.id);
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  const restored = byId(saved, car.id);
  assert.equal(restored.y, car.y);
  advance(saved, 60);
  assert(!byId(saved, truck.id).ramp && restored.carrier === truck.id);
  advance(w, 60);
  assert.equal(car.y, truck.y + deckHeight);
  assert(!truck.ramp && !car.onRamp);
  assert.equal(command(w, p, 'loadCar'), 'rampBlocked');
  const second = join(w, 'second', 'Lua');
  Object.assign(second, pose(truck.x, truck.z + 2.4));
  assert(!nearest(w, second));
  assert.notEqual(availableSeat(w, second), car);
  leave(w, second);
  advance(w, 75, { go: 1 });
  assert(truck.x < x - 6 && truck.v > 5);
  assert(!platformAction(w, p, truck));
  assert.equal(command(w, p, 'unloadCar'), 'rampBlocked');
  assert.equal(car.a, truck.a);
  assert(Math.abs(dist(truck, car) - 1.07) < 1e-6);
  advance(w, 35, { brake: true });
  assert.equal(truck.v, 0);
  assert.equal(command(w, p, 'exit'), 'ok');
  assert.equal(nearest(w, p), truck);
  assert.equal(command(w, p, 'use'), 'ok');
  const obstacle = vehicle('block', 'car', truck.x + 8, truck.z);
  w.cars.push(obstacle);
  assert.equal(command(w, p, 'unloadCar'), 'rampBlocked');
  assert(!truck.ramp && truck.cargo === car.id);
  w.cars.pop();
  assert.equal(command(w, p, 'unloadCar'), 'ok');
  advance(w, 26);
  w.cars.push(obstacle);
  advance(w, 90);
  assert.equal(truck.cargo, car.id);
  assert(!truck.ramp && !vehiclesTouch(car, obstacle));
  w.cars.pop();
  assert.equal(command(w, p, 'unloadCar'), 'ok');
  advance(w, 85);
  assert.equal(driver(w, p), car);
  assert.equal(car.owner, p.id);
  assert(!car.carrier && !truck.cargo && !vehiclesTouch(car, truck));
  assert.equal(w.cars.length, 2);
  assert.equal(platformAction(w, p, car), 'loadCar');
  console.log(
    'PASS alignment, ownership, capacity, ramp lock, mid-ramp reload, movement, exit, obstructed unload, rollback and driver handoff',
  );
}
{
  const { w, p, truck, car } = setup();
  Object.assign(truck, pose(-3100, 0, 0));
  Object.assign(car, pose(-3109.7, 0, 0), { type: 'cybertruck', sedan: false });
  assert.equal(command(w, p, 'loadCar'), 'ok');
  advance(w, 85);
  advance(w, 42, { go: 1, turn: 0.6 });
  assert(truck.a > 0.08 && Math.abs(truck.a - car.a) < 1e-6);
  assert(Math.abs(dist(truck, car) - 1.07) < 1e-6);
  advance(w, 30, { brake: true });
  assert.equal(command(w, p, 'unloadCar'), 'ok');
  leave(w, p);
  advance(w, 86);
  assert(!truck.driver && !car.driver && !car.carrier && !truck.cargo);
  console.log('PASS turning with cargo and disconnect while unloading');
}
