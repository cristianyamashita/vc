import assert from 'node:assert/strict';
import {
  action,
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
import { dealer, dist, hospital, inner, point, office, PI } from '../../../page/game/hydratation-city/world.js';
import { vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';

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

function outsideDealer(w, id) {
  const matches = w.cars.filter((c) => c.id === id);
  assert.equal(matches.length, 1);
  const [car] = matches;
  assert.equal(car.floor, 'G');
  assert.equal(car.z, 19);
  assert(Math.abs(car.x - dealer.x) >= 8 && Math.abs(car.x - dealer.x) < 31);
  assert(!w.cars.some((other) => other !== car && vehiclesTouch(car, other)));
  assert(!car.owner && !car.stolen && !car.loan && !car.driver && !car.passenger && !car.exhibit);
  assert(!car.wreck && !car.dents && !car.impact && !car.damage && !car.v);
  return car;
}

for (const speed of [199, 200, 201]) {
  // Compensate for one tick of braking to test the exact impact speed.
  const { w, c, p } = scene(speed / 3.6 + 16 * dt);
  step(w, { driver: { brake: 1 } });
  assert(c.impact);
  assert.equal(!!c.wreck, speed > 200);
  // Nothing is paid before the way out.
  assert.equal(p.cash, 0);
  assert.equal(p.hospitalDue ?? 0, speed > 200 ? 1000 : 0);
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
      assert.equal(p.hospitalDue ?? 0, severe ? 1000 : 0);
      assert(!c.wreck || !c.recoil);
    }
    assert.equal(w.ambulances.length, eastSpeed === 61 ? 2 : 1);
    if (eastSpeed === 61) {
      for (let i = 0; i < 1000 && w.ambulances.length; i++) step(w);
      for (const id of order) outsideDealer(w, id);
    }
  }
}
console.log('PASS head-on crashes and independent hospital fees in both join orders');
for (const degrees of [29, 31]) {
  const { w, c, p } = scene(64);
  Object.assign(c, pose(-130, -16.5, (-degrees * PI) / 180), { v: 64 });
  step(w);
  assert(c.impact);
  assert.equal(!!c.wreck, degrees > 30);
  assert.equal(p.hospitalDue ?? 0, degrees > 30 ? 1000 : 0);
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
  assert(c.wreck && p.hospitalDue === 1000);
}
{
  const { w, p, c } = scene(62);
  Object.assign(c, pose(-128, -16, -PI / 2), { v: 62 });
  step(w);
  assert(c.wreck && p.hospitalDue === 1000);
  leave(w, p);
  for (let i = 0; i < 1800 && p.rescue; i++) step(w);
  join(w, p.id, p.name);
  // The bill waits for whoever left in the ambulance.
  assert(p.cash === 0 && p.bill.total === 1000 && !p.hospitalDue);
  assert.equal(command(w, p, 'payBill'), 'billOwed');
  assert.equal(p.cash, -1000);
  assert(dist(p, hospital) < 1 && !occupiedCar(w, p));
  outsideDealer(w, c.id);
}
{
  const { w, p, c } = scene(62);
  const rider = join(w, 'passenger', 'Ana');
  c.passenger = rider.id;
  c.bodyColor = 0x123456;
  c.mods = { wing: true, turbo: true, neon: { mode: 'neonWings', color: '#24bbff', on: true } };
  rider.cash = 1700;
  p.cash = 250;
  p.job = { kind: 'race', car: c.id, goal: { x: 0, z: 0 } };
  p.wanted = 20;
  step(w);
  assert.equal(c.damage, 1);
  assert(c.wreck && !p.job && !p.wanted);
  assert(p.cash === 250 && rider.cash === 1700 && p.hospitalDue === 1000 && rider.hospitalDue === 1000);
  for (const key of ['exit', 'repair', 'reset', 'sell', 'fast', 'ride']) assert.equal(command(w, p, key), '');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  restoreCrowd(saved);
  const driver = saved.players.driver,
    passenger = saved.players.passenger;
  const wreck = occupiedCar(saved, driver);
  for (let i = 0; i < 149; i++) step(saved, { driver: { go: 1 } });
  assert(driver.hospitalUntil && occupiedCar(saved, driver) === wreck && !wreck.v);
  assert(wreck.x > -3194 + 15, 'The car should roll over the parked one and stop beyond it');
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
      assert(!saved.cars.some((car) => car.id === wreck.id));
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
  assert(driver.a === Math.PI / 2 && passenger.a === Math.PI / 2, 'with the hospital behind them');
  assert(!occupiedCar(saved, driver) && !occupiedCar(saved, passenger) && !saved.cars.includes(wreck));
  assert(dist(driver, hospital) < 1 && dist(passenger, hospital) < 1 && dist(driver, passenger) >= 0.68);
  // The driver also pays for the parked car, the passenger only for the hospital.
  assert.deepEqual(passenger.bill.items, [{ kind: 'hospital', n: 1, sum: 1000 }]);
  assert.deepEqual(driver.bill.items.map(({ kind, n }) => [kind, n]), [['hospital', 1], ['dents', 1]]);
  const dent = driver.bill.items[1].sum;
  assert(dent > 100 && dent < 1850, 'dent ' + dent);
  assert.equal(command(saved, driver, 'payBill'), 'billOwed');
  assert.equal(command(saved, driver, 'payBill'), '', 'once');
  assert.equal(command(saved, passenger, 'payBill'), 'billPaid');
  assert.equal(driver.cash, -750 - dent);
  assert.equal(passenger.cash, 700);
  assert(!driver.bill && !driver.charges);
  driver.cash = -750;
  assert(!driver.hospitalUntil);
  assert.equal(driver.towedAt, driver.dischargedAt);
  assert.equal(passenger.towedAt, driver.towedAt);
  const repaired = outsideDealer(saved, wreck.id);
  assert.equal(repaired.type, c.type);
  assert.equal(repaired.bodyColor, c.bodyColor);
  assert.deepEqual(repaired.mods, c.mods);
  Object.assign(passenger, pose(repaired.x, repaired.z - 3.5));
  assert.equal(action(saved, passenger), 'steal');
  assert.equal(command(saved, passenger, 'use'), 'ok');
  assert.equal(repaired.stolen, passenger.id);
  assert(!passenger.pursuit && repaired.theft.knownAt === saved.tick + 1800);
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
  // The first crash threw the parked car away. It may not be back yet.
  saved.cars = saved.cars.filter((car) => car.id !== 'parked');
  saved.cars.push(vehicle('parked', 'car', -3194, 0));
  Object.assign(taxi, pose(-3200, 0), { fast: true, v: 61 });
  for (let i = 0; i < 3 && !taxi.wreck; i++) step(saved);
  assert(taxi.wreck);
  assert(driver.cash === 250 && driver.hospitalDue === 1000);
}
{
  // An already stolen car survives a save in transit and a full forecourt.
  const { w, p, c } = scene(62);
  delete c.owner;
  Object.assign(c, { type: 'gtr', paint: 'blue', stolen: p.id });
  for (let dx = -28; dx <= 28; dx += 4)
    if (Math.abs(dx) >= 8) w.cars.push(vehicle('bay' + dx, 'car', dealer.x + dx, 19, -PI / 2));
  step(w);
  for (let i = 0; i < 700 && w.ambulances[0]?.phase !== 'transport'; i++) step(w);
  assert.equal(w.ambulances[0].phase, 'transport');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  restoreCrowd(saved);
  const driver = saved.players.driver;
  for (let i = 0; i < 400 && driver.rescue; i++) step(saved);
  assert(!driver.rescue && !saved.cars.some((car) => car.id === c.id));
  saved.cars = saved.cars.filter((car) => car.id !== 'bay-20');
  for (let i = 0; i < 60; i++) step(saved);
  restoreCrowd(saved);
  const car = outsideDealer(saved, c.id);
  assert.equal(car.paint, 'blue');
  saved.hour = 23;
  Object.assign(driver, pose(car.x, car.z - 3.5));
  assert.equal(action(saved, driver), 'steal');
  assert.equal(command(saved, driver, 'use'), 'ok');
  assert.equal(occupiedCar(saved, driver), car);
  assert(!driver.pursuit && car.theft.knownAt === saved.tick + 1800);
}
console.log('PASS towing after admission, simultaneous crashes, occupied bays, reload and repeat theft');
console.log(
  'PASS high-speed scrapes, severe wall, car and rail collisions, ambulance dispatch and transport, save, reconnect, passenger, debt, income and readmission',
);
