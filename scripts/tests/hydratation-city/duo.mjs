import assert from 'node:assert/strict';
import { world, join, vehicle, move, command, pose, passengerShot } from '../../../page/game/hydratation-city/core.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { createPair, trust, pairCar, pairHurdle } from '../../../page/game/hydratation-city/duo.js';
import { passengerSide, windowPose, sightHeight } from '../../../page/game/hydratation-city/weapons.js';

function setup() {
  const w = world(), p = join(w, 'local', 'Solo');
  const c = Object.assign(vehicle('car', 'car', -240, 3, 0), { driver: p.id });
  w.people = [];
  w.cars = [c];
  Object.assign(p, pose(c.x, c.z, c.a));
  const cam = {}, messages = [];
  const pilot = createPilot((key) => {
    messages.push(key);
    if (key === 'arrived') pair.arrived();
  }, (key) => command(w, p, key));
  const pair = createPair(pilot, cam, (key) => messages.push(key));
  return { w, c, p, pair, pilot, cam, messages };
}

for (const [me, partner] of [['m2000', 'noa'], ['f2000', 'leo']]) {
  const { w, c, p, pair, pilot, cam, messages } = setup();
  p.hair.me = me;
  const destination = { x: -48, z: 3, floor: 'G' };
  assert.equal(pilot.start(c, destination), false);
  assert(pair.start(w, p, destination));
  for (let i = 0; i < 2300 && pilot.active; i++) {
    w.tick++;
    move(w, p, pilot.controls(w, c, {}, 1 / 30));
    pair.tick(w, p, true, false);
  }
  assert(messages.includes('arrived'), JSON.stringify([messages, c.x, c.z]));
  assert.equal(p[partner].trips, 1);
  assert.equal(p[partner === 'noa' ? 'leo' : 'noa'], undefined);
  assert(!cam.gunner && !cam.ride && !pair.active && !c.mods?.autopilot);
  assert(!pilot.start(c, destination));
  console.log('PASS arrival, trust, no permanent autopilot', partner);
}
{
  const { w, c, p, pair } = setup();
  assert(pair.start(w, p));
  const police = Object.assign(vehicle('pursuer', 'car', -258, 3, 0), { police: p.id, cops: 2 });
  const shield = vehicle('civilian', 'car', -248, 3, 0);
  w.cars.push(police, shield);
  w.tick = 30;
  pair.tick(w, p, true);
  assert(!w.shots?.length);
  p.pursuit = { limit: 500, trail: [], want: 1, active: 1 };
  w.tick += 30;
  pair.tick(w, p, true);
  assert(!w.shots?.length);
  w.cars.pop();
  w.tick += 30;
  pair.tick(w, p, true);
  assert(w.shots?.at(-1)?.companion && police.damage > 0);
  assert(!c.damage && !p.weapon);
  pair.tick(w, p, true);
  assert.equal(w.shots.length, 1);
  delete p.pursuit;
  p.escapedAt = w.tick;
  pair.tick(w, p, true);
  assert.equal(p.noa.escapes, 1);
  p.noa.trips++;
  assert.equal(trust(p), 2);
  c.wreck = {};
  pair.tick(w, p, true);
  assert(!pair.active);
  console.log('PASS cover only against pursuers, blocked sightline, cooldown, escape and crash');
}
{
  const { w, c, p, pair, cam, pilot } = setup();
  assert(pair.start(w, p, { x: -55, z: 3, floor: 'G' }));
  const inventory = [...p.owned];
  // On the seat first, where nobody shoots. Then out of the window, back in and out.
  assert(cam.ride && !cam.gunner);
  pair.tick(w, p, true, true);
  assert(!w.shots?.length);
  assert(pair.lean() && cam.gunner && cam.shoulder && !cam.first);
  assert(pair.lean() && !cam.gunner && !cam.first && !cam.shoulder && pair.active && pilot.companion);
  cam.first = true;
  assert(pair.lean(true) && !cam.shoulder && !cam.first);
  assert(!pair.lean(true));
  cam.yaw = Math.PI;
  w.cars.push(Object.assign(vehicle('patrol', 'car', -130, 3, 0), { police: 'beat', cops: 2 }));
  const target = vehicle('behind', 'car', -264, 3, 0);
  w.cars.push(target);
  pair.tick(w, p, true, true);
  const shot = w.shots.at(-1), eye = windowPose(c, cam.yaw, cam.pitch);
  assert.equal(shot.origin.y, eye.y + sightHeight);
  assert(shot.end.x < c.x && target.damage && p.pursuit);
  assert(!p.weapon && !c.damage && !p.damage && c.driver === p.id && c.a === 0);
  assert.deepEqual(p.owned, inventory);
  pair.tick(w, p, false, true);
  assert(!pair.active && !pilot.active && !cam.gunner && !cam.ride);
  assert(!pair.lean() && !cam.gunner);
  w.tick += 20;
  c.passenger = 'other';
  assert(!pairCar(w, p));
  assert(!passengerShot(w, p, c, 0, 0));
  delete c.passenger;
  for (const type of ['moto', 'bike', 'bus']) {
    c.type = type;
    assert(!pairCar(w, p));
  }
  c.type = 'car';
  join(w, 'other', 'Guest');
  assert(!pair.start(w, p));
  assert(!passengerShot(w, p, c, 0, 0));
  console.log('PASS rear shot, police response, inventory, dismissal, full seat and solo isolation');
}
{
  // What is in the way, by name. An arrest counts only until they are let go.
  const { w, p, c, pair } = setup();
  const goal = { x: -55, z: 3, floor: 'G' };
  const says = (change, back) => {
    change();
    const hurdle = pairHurdle(w, p);
    back();
    return hurdle;
  };
  assert.equal(pairHurdle(w, p), undefined);
  p.arrest = { at: w.tick, exitUntil: w.tick + 72 };
  assert.equal(pairHurdle(w, p), 'duoNotNow');
  w.tick += 100;
  assert(p.arrest && !pairHurdle(w, p) && pair.start(w, p, goal, true));
  p.readyAt = 0;
  assert(passengerShot(w, p, c, 1.5, 0), 'and they can shoot again');
  pair.stop();
  delete p.pursuit;
  assert.equal(says(() => { p.activity = { kind: 'nightRace' }; }, () => { delete p.activity; }), 'duoNoRace');
  assert.equal(says(() => { c.passenger = 'x'; }, () => { delete c.passenger; }), 'duoNoSeat');
  assert.equal(says(() => { c.type = 'bus'; }, () => { c.type = 'car'; }), 'duoNoModel');
  assert.equal(says(() => { c.type = 'moto'; }, () => { c.type = 'car'; }), 'duoNoModel');
  assert.equal(says(() => { c.service = 0; }, () => { delete c.service; }), 'duoNoModel');
  assert.equal(says(() => { delete c.driver; }, () => { c.driver = p.id; }), 'duoNoCar');
  // From the seat of the passenger, in a car of theirs with a free wheel.
  delete c.driver;
  c.passenger = p.id;
  c.v = 0;
  assert.equal(pairHurdle(w, p), 'duoNoWheel', 'not a stranger\'s car');
  assert.equal(command(w, p, 'slide'), 'busy');
  assert(c.passenger === p.id && !p.pursuit);
  c.owner = p.id;
  assert.equal(pairHurdle(w, p), undefined);
  assert.equal(pairCar(w, p), undefined, 'they move over first');
  assert.equal(command(w, p, 'slide'), 'ok');
  assert(c.driver === p.id && !c.passenger && pairCar(w, p) === c && pair.start(w, p, goal));
  console.log('PASS the reason by name, after an arrest, and from the seat of the passenger');
}
{
  // Out of the window beside the free seat: on the left in most cars, on the right in
  // those that have the wheel on the left.
  for (const [type, side] of [['car', -1], ['suv', -1], ['mustang', -1], ['cayenne', 1], ['bentayga', 1], ['cybertruck', 1], ['opala', 1]]) {
    const c = vehicle(type, type, -240, 3, 0), eye = windowPose(c, 0, 0);
    assert.equal(passengerSide(c), side, type);
    assert(Math.abs(eye.z - c.z - side * 0.86) < 1e-9 && Math.abs(eye.x - c.x) < 1e-9, type);
  }
  // Noa covers from there too, and hits who is behind.
  const { w, p, pair } = setup();
  const c = (w.cars[0] = Object.assign(vehicle('left', 'cayenne', -240, 3, 0), { driver: p.id }));
  assert(pair.start(w, p));
  const police = Object.assign(vehicle('pursuer', 'car', -262, 3, 0), { police: p.id, cops: 2 });
  w.cars.push(police);
  p.pursuit = { limit: 500, trail: [], want: 1, active: 1 };
  for (let i = 0; i < 60 && !w.shots?.length; i++, w.tick++) pair.tick(w, p, true);
  assert(w.shots?.at(-1)?.companion && w.shots.at(-1).origin.z > c.z && police.damage > 0 && !c.damage);
  console.log('PASS the window of the passenger on both sides, and cover from the right one');
}
