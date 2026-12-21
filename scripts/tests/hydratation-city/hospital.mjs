import assert from 'node:assert/strict';
import {
  command,
  dt,
  join,
  leave,
  occupiedCar,
  pose,
  restoreCrowd,
  step,
  vehicle,
  world,
} from '../../../page/game/hydratation-city/core.js';
import { dist, hospital, inner, point, office, PI } from '../../../page/game/hydratation-city/world.js';

function scene(v, angle = 0) {
  const w = world();
  const p = join(w, 'driver', 'Sol');
  const c = Object.assign(vehicle('test', 'sport', -3200, 0, angle), {
    driver: p.id,
    owner: p.id,
    v,
    fast: true,
  });
  w.cars = [c, vehicle('parked', 'car', -3194, angle ? 3.25 : 0)];
  w.people = [];
  return { w, p, c };
}
for (const speed of [199, 200, 201]) {
  // Compensate for one tick of braking to test the exact impact speed.
  const { w, c, p } = scene(speed / 3.6 + 16 * dt);
  step(w, { driver: { brake: 1 } });
  assert(c.impact);
  assert.equal(!!c.wreck, speed > 200);
  assert.equal(p.cash, speed > 200 ? -1000 : 0);
}
// A head-on crash must evaluate each car before either loses its speed.
// Reverse the join order, including when only one car exceeds 200 km/h.
for (const order of [['west', 'east'], ['east', 'west']]) {
  for (const eastSpeed of [61, 35]) {
    const w = world();
    for (const id of order) join(w, id, id);
    w.people = [];
    w.cars = ['west', 'east'].map((id, i) =>
      Object.assign(vehicle(id, 'sport', -3200 + i * 5, 0, i * PI), {
        driver: id, fast: true, v: i ? eastSpeed : 61,
      }),
    );
    step(w);
    step(w);
    for (const c of w.cars) {
      const p = w.players[c.driver];
      const severe = c.id === 'west' || eastSpeed === 61;
      assert.equal(!!c.wreck, severe);
      assert.equal(!!p.hospitalUntil, severe);
      assert.equal(p.cash, severe ? -1000 : 0);
      assert(!c.wreck || !c.recoil);
    }
    assert.equal(w.ambulances.length, eastSpeed === 61 ? 2 : 1);
  }
}
console.log('PASS head-on crashes and independent hospital fees in both join orders');
for (const degrees of [29, 31]) {
  const { w, c, p } = scene(64);
  Object.assign(c, pose(-130, -16.5, (-degrees * PI) / 180), { v: 64 });
  step(w);
  assert(c.impact);
  assert.equal(!!c.wreck, degrees > 30);
  assert.equal(p.cash, degrees > 30 ? -1000 : 0);
}
{
  const { w, p, c } = scene(67, 0.2);
  for (let i = 0; i < 7; i++) step(w);
  assert(c.impact && c.v > 55 && !c.wreck && !p.hospitalUntil && c.a < 0);
}
{
  const { w, p, c } = scene(60);
  const q = point(inner, 296);
  Object.assign(c, q, { floor: inner.id, a: q.a + PI / 2 });
  for (let i = 0; i < 8; i++) step(w);
  assert(c.wreck && p.cash === -1000);
}
{
  const { w, p, c } = scene(62);
  Object.assign(c, pose(-128, -16, -PI / 2), { v: 62 });
  step(w);
  assert(c.wreck && p.cash === -1000);
  leave(w, p);
  for (let i = 0; i < 1800 && p.rescue; i++) step(w);
  join(w, p.id, p.name);
  assert.equal(p.cash, -1000);
  assert(dist(p, hospital) < 1 && !occupiedCar(w, p));
}
{
  const { w, p, c } = scene(62);
  const rider = join(w, 'passenger', 'Ana');
  c.passenger = rider.id;
  rider.cash = 1700;
  p.cash = 250;
  p.job = { kind: 'race', car: c.id, goal: { x: 0, z: 0 } };
  p.wanted = 20;
  step(w);
  assert.equal(c.damage, 1);
  assert(c.wreck && !p.job && !p.wanted);
  assert.equal(p.cash, -750);
  assert.equal(rider.cash, 700);
  for (const key of ['exit', 'repair', 'reset', 'sell', 'fast', 'ride']) assert.equal(command(w, p, key), '');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  restoreCrowd(saved);
  const driver = saved.players.driver,
    passenger = saved.players.passenger;
  const wreck = occupiedCar(saved, driver);
  for (let i = 0; i < 149; i++) step(saved, { driver: { go: 1 } });
  assert(driver.hospitalUntil && occupiedCar(saved, driver) === wreck && !wreck.v && wreck.x < c.x);
  const phases = new Set();
  let departure, cuts = 0;
  for (let i = 0; i < 1000 && driver.rescue; i++) {
    const unit = saved.ambulances[0];
    phases.add(unit.phase);
    if (unit.phase === 'stretcher') {
      assert(dist(unit.site, wreck) < 0.01, 'Responders should find the wreck after it finished sliding');
      assert(dist(unit, wreck) >= 5.99, 'Leave space to unload the stretcher');
    }
    if (unit.phase === 'transport') {
      departure ??= saved.tick;
      const before = { x: unit.x, z: unit.z };
      step(saved);
      if (dist(unit, before) > 1.11) {
        assert.equal(saved.tick, unit.cut);
        cuts++;
      }
      assert.equal(dist(driver, unit), 0);
      assert.equal(dist(passenger, unit), 0);
    } else {
      if (unit.phase === 'admit') assert(dist(unit, hospital) < 0.01);
      step(saved);
    }
  }
  assert.deepEqual([...phases], ['respond', 'stretcher', 'transport', 'admit']);
  assert.equal(cuts, 1);
  assert.equal((driver.dischargedAt - departure) * dt, 10);
  assert.equal(passenger.dischargedAt, driver.dischargedAt);
  assert(!occupiedCar(saved, driver) && !occupiedCar(saved, passenger) && !saved.cars.includes(wreck));
  assert(dist(driver, hospital) < 1 && dist(passenger, hospital) < 1 && dist(driver, passenger) >= 0.68);
  assert.equal(driver.cash, -750);
  assert.equal(passenger.cash, 700);
  assert(!driver.hospitalUntil);
  // Negative cash survives a police fine and is repaid by ordinary earnings.
  driver.wanted = 4;
  command(saved, driver, 'reset');
  assert.equal(driver.cash, -750);
  const taxi = Object.assign(vehicle('taxi', 'taxi', office.x, office.z), { driver: driver.id });
  saved.cars.push(taxi);
  for (const balance of [-250, 250]) {
    assert.equal(command(saved, driver, 'taxi'), 'ok');
    assert.equal(command(saved, driver, 'finish'), 'paid');
    assert.equal(driver.cash, balance);
  }
  taxi.type = 'sport';
  Object.assign(taxi, pose(-3200, 0), { fast: true, v: 61 });
  // The parked car can be pushed forward by the first crash.
  for (let i = 0; i < 3 && !taxi.wreck; i++) step(saved);
  assert(taxi.wreck);
  assert.equal(driver.cash, -750);
}
console.log(
  'PASS high-speed scrapes, severe wall, car and rail collisions, ambulance dispatch and transport, save, reconnect, passenger, debt, income and readmission',
);
