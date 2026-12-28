import assert from 'node:assert/strict';
import {
  action,
  availableSeat,
  canSell,
  command,
  driver,
  join,
  leave,
  nearest,
  occupiedCar,
  pose,
  restoreCrowd,
  step,
  world,
} from '../../../page/game/hydratation-city/core.js';
import {
  shuttle,
  busGuide,
  busPose,
  busStops,
  lines,
  nextStop,
  stopPay,
} from '../../../page/game/hydratation-city/transit.js';
import { districts } from '../../../page/game/hydratation-city/districts.js';
import { dist, home } from '../../../page/game/hydratation-city/world.js';
import {
  blockedGround,
  clearStep,
  roadsideHits,
  touchesCar,
  vehiclesTouch,
  walkers,
} from '../../../page/game/hydratation-city/contacts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const capacity = lines.reduce((sum, route) => sum + (route === shuttle ? 1 : route.stops.length), 0);
const fleet = (w) => w.cars.filter((c) => c.type === 'bus');
const homeBus = (w) => fleet(w).find((c) => c.line === 0 && c.stop === 1);
function setup() {
  const w = world(),
    p = join(w, 'local', 'Sol'),
    c = homeBus(w);
  const { x, z } = lines[0].stops[0].sign;
  Object.assign(p, pose(x, z));
  return { w, p, c };
}

{
  const w = world();
  assert.equal(fleet(w).length, capacity);
  assert(dist(home(0), lines[0].stops[0].sign) < 30);
  assert.deepEqual(new Set(busStops.filter((s) => s.number !== shuttle.number).map((s) => s.name)), new Set(districts.map((d) => d.name)));
  for (const key of [
    'bus',
    'busRide',
    'busDrive',
    'busHelp',
    'busDriver',
    'serveStop',
    'stopPaid',
    'busStop',
    'nextStop',
    'nextBus',
  ])
    assert(strings[key].length === 3 && strings[key].every(Boolean), key);
  for (const [i, line] of lines.entries()) {
    if (line === shuttle) assert.deepEqual(line.stops.map(s => s.name), ['prison', 'Maré']);
    else assert(line.stops.some((s) => s.name === 'Central'));
    const bus = fleet(w).find((c) => c.line === i);
    for (const stop of line.stops) {
      const q = { ...bus, ...busPose(line, stop.s) };
      assert(dist(q, stop) < 0.001);
      assert(clearStep(w, q, stop.sign.x, stop.sign.z, walkers(w)), stop.name);
    }
    for (let s = 0; s < line.length; s += 2) {
      const q = { ...bus, ...busPose(line, s) };
      assert(!blockedGround(q) && !roadsideHits(w, q).length);
      assert(!w.cars.some((c) => !c.ai && vehiclesTouch(q, c)));
    }
  }
  // Run the same fixed-step traffic and signal logic with one bus per line.
  w.hour = 8;
  w.cars = lines.map((_, i) => fleet(w).find((c) => c.line === i));
  w.people = [];
  const served = w.cars.map(() => []);
  for (let i = 0; i < 26000 && served.some((list, j) => list.length < lines[j].stops.length); i++) {
    step(w);
    for (const bus of w.cars)
      if (bus.waitUntil === w.tick + 180) {
        assert.equal(bus.v, 0);
        const route = lines[bus.line];
        const stop = route.stops.at(bus.stop - 1);
        assert(dist(bus, stop) < 0.01);
        assert.equal(busGuide(bus, nextStop(bus)).at(-1), nextStop(bus));
        served[bus.line].push(stop.s);
      }
  }
  served.forEach((list, i) => assert.equal(new Set(list).size, lines[i].stops.length, lines[i].number));
  assert.deepEqual(w.broken, {});
  console.log('PASS all lines complete their circuits and serve all nine districts');
}
{
  // Line 104 heads north across Central. Recreate a saved queue with
  // walkers against the front corner and alongside the first bus.
  const route = lines.find((l) => l.number === 104);
  const stop = route.stops[2];
  const northbound = (z) => ({ ...busPose(route, stop.s + stop.z - z), stop: 2 });
  for (const [z, x] of [
    [-10.98, -204],
    [-11.76, -204.16],
  ]) {
    const w = world();
    w.tick = 2451;
    const buses = fleet(w).filter((c) => lines[c.line] === route);
    buses.forEach((c, i) => Object.assign(c, northbound(z + i * 9.69)));
    const taxi = w.cars.find((c) => c.id === 'cab0');
    Object.assign(taxi, pose(-210.4, -1.7));
    w.cars = [taxi, ...buses];
    w.people = Array.from({ length: 7 }, (_, i) => ({
      ...pose(x - i * 0.71, -15.37),
      id: 2 * (i + 1),
    }));
    restoreCrowd(w);
    for (let tick = 0; tick < 1000; tick++) {
      step(w);
      assert(!buses.some((c) => vehiclesTouch(c, taxi)));
      for (const p of w.people) {
        assert(!p.fall);
        assert(!w.cars.some((c) => touchesCar(c, p.x, p.y, p.z)));
      }
    }
    assert(w.people.every((p) => p.x > -192 || p.route?.startsWith('pier')), 'pedestrians clear the zebra');
    assert(buses.every((c) => c.z < -25), 'the whole queue clears the junction');
    assert(taxi.x > -175, 'cross traffic resumes');
  }
  console.log('PASS saved line 104 queues clear the crossing without hitting walkers');

  const w = world();
  const c = fleet(w).find((c) => lines[c.line] === route);
  Object.assign(c, northbound(-8), { v: 12, waitUntil: 0 });
  const p = { ...pose(c.x - 1.69, -15.37), id: 2 };
  w.cars = [c];
  w.people = [p];
  step(w);
  assert.equal(p.v, 0, 'wait when the bus is too close to stop');
  for (let i = 0; i < 300; i++) {
    step(w);
    assert(!p.fall && !touchesCar(c, p.x, p.y, p.z));
  }
  assert(p.x > -192 && c.z < -25);
  console.log('PASS walker waits for an approaching bus and crosses behind it');
}
{
  const { w, p, c } = setup();
  const ride = 'busRide:' + c.id;
  assert.equal(command(w, p, 'use'), 'bus');
  assert(!occupiedCar(w, p) && !nearest(w, p) && !availableSeat(w, p));
  assert.equal(command(w, p, 'steal'), 'busy');
  assert.equal(command(w, p, 'ride'), 'busy');
  assert.equal(command(w, p, ride + '9'), 'busy');
  command(w, p, 'roller');
  assert.equal(command(w, p, ride), 'busBoarded');
  assert.equal(w.skating[0], undefined);
  assert(!p.pursuit && c.ai && !driver(w, p));
  const destination = nextStop(c);
  for (let i = 0; i < 100; i++) step(w, { local: { go: -1, turn: 1, brake: 1 } });
  assert.equal(action(w, p), 'requestStop');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(action(w, p), 'cancelStop');
  assert.equal(command(w, p, 'busDrive:' + c.id), 'riding');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  assert.equal(occupiedCar(saved, saved.players.local).id, c.id);
  for (let i = 0; i < 1100 && c.passenger; i++) step(w);
  assert(!c.passenger && !c.stopRequested && !p.pursuit);
  assert(dist(destination.sign, p) < 0.1 && !touchesCar(c, p.x, p.y, p.z));
  assert.equal(action(w, p), 'bus');
  console.log('PASS F menu, reserved controls, skates, passenger ride and automatic exit on sidewalk');
}
{
  const { w, p, c } = setup();
  const drive = 'busDrive:' + c.id;
  const orig = pose(p.x, p.z);
  Object.assign(p, pose(-150, 0));
  assert.equal(command(w, p, drive), 'busy');
  Object.assign(p, orig);
  p.job = { kind: 'taxi' };
  assert.equal(command(w, p, drive), 'busy');
  p.job = null;
  assert.equal(command(w, p, drive), 'busBoarded');
  assert.equal(driver(w, p), c);
  assert.equal(c.stolen, p.id);
  assert(!c.ai && p.pursuit && !canSell(p, c));
  assert.equal(p.job.kind, 'busDriver');
  assert.equal(command(w, p, 'serveStop'), 'busy');
  const goal = nextStop(c);
  for (let i = 0; i < 900 && action(w, p) !== 'serveStop'; i++) {
    const brake = goal.x - c.x < 10;
    step(w, { local: { go: brake ? 0 : 1, brake } });
  }
  assert.equal(action(w, p), 'serveStop');
  assert.notEqual(command(w, p, 'finish'), 'paid');
  assert.equal(command(w, p, 'use'), 'stopPaid');
  assert.equal(p.cash, stopPay);
  assert.equal(p.job.goal.name, 'Mira');
  assert.equal(command(w, p, 'serveStop'), 'busy');
  assert.equal(p.cash, stopPay);
  restoreCrowd(w);
  assert.equal(driver(w, p), c);
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!driver(w, p) && !p.job);
  assert.equal(command(w, p, drive), 'busBoarded');
  assert.equal(command(w, p, 'serveStop'), 'busy');
  leave(w, p);
  assert(!c.driver && !p.job);
  w.cars = [c];
  w.people = [];
  const abandoned = structuredClone(w);
  Object.assign(abandoned.cars[0], pose(-1400, -1500));
  for (let i = 0; i < 960; i++) step(w);
  assert(fleet(w).length === 1 && c.ai && dist(c, goal) < 10);
  for (let i = 0; i < 960; i++) step(abandoned);
  assert(fleet(abandoned).length === 1 && fleet(abandoned)[0].ai);
  assert(busStops.some((s) => dist(s, fleet(abandoned)[0]) < 1));
  console.log(
    'PASS bus theft, pursuit, manual driving, sequential stop pay, no double claim and fleet recovery',
  );
}
{
  const { w, p, c } = setup();
  const guest = join(w, 'guest', 'Ana');
  Object.assign(guest, pose(p.x + 1, p.z));
  assert.equal(command(w, p, 'busRide:' + c.id), 'busBoarded');
  assert.equal(command(w, guest, 'busRide:' + c.id), 'busy');
  assert.equal(command(w, guest, 'busDrive:' + c.id), 'busBoarded');
  assert.equal(c.driver, guest.id);
  assert.equal(c.passenger, p.id);
  assert(!p.pursuit && guest.pursuit);
  step(w, { guest: { go: 1 } });
  assert.equal(p.x, c.x);
  leave(w, p);
  assert(!c.passenger && c.driver === guest.id);
  assert.equal(command(w, guest, 'reset'), 'ok');
  assert(!guest.job && !c.driver);
  w.cars = w.cars.filter((c) => c.type !== 'bus');
  delete w.transit;
  restoreCrowd(w);
  restoreCrowd(w);
  assert.equal(fleet(w).length, capacity);
  assert.equal(new Set(fleet(w).map((c) => c.id)).size, capacity);
  console.log('PASS shared bus, separate controls, reset and idempotent save migration');
}
{
  const w = world(), p = join(w, 'local', 'Sol');
  const service = () => fleet(w).filter((bus) => lines[bus.line] === shuttle);
  w.hourPaused = true;
  w.hour = 7.99;
  step(w);
  assert.equal(service().length, 0);
  w.hour = 8;
  step(w);
  restoreCrowd(w);
  assert.equal(service().length, 1);
  const [bus] = service();
  const [gate, mare] = shuttle.stops;
  assert(dist(gate, bus) < 0.01);
  Object.assign(p, pose(gate.sign.x, gate.sign.z));
  assert.equal(command(w, p, 'busDrive:' + bus.id), 'busy');
  assert.equal(command(w, p, 'busRide:' + bus.id), 'busBoarded');
  w.hour = 18.99;
  step(w);
  assert.equal(occupiedCar(w, p), bus);
  Object.assign(bus, busPose(shuttle, mare.s - 200));
  w.hour = 19;
  step(w);
  assert.equal(service().length, 0);
  assert(!occupiedCar(w, p));
  assert(dist(mare.sign, p) < 0.1);
  restoreCrowd(w);
  assert.equal(service().length, 0);
  console.log('PASS one prison shuttle, 08:00–19:00, safe closing and save restoration');
}
