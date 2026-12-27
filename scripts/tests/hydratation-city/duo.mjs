import assert from 'node:assert/strict';
import { world, join, vehicle, move, command, pose, passengerShot } from '../../../page/game/hydratation-city/core.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { createPair, trust, pairCar } from '../../../page/game/hydratation-city/duo.js';
import { windowPose, sightHeight } from '../../../page/game/hydratation-city/weapons.js';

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

{
  const { w, c, p, pair, pilot, cam, messages } = setup();
  const destination = { x: -48, z: 3, floor: 'G' };
  assert.equal(pilot.start(c, destination), false);
  assert(pair.start(w, p, destination));
  for (let i = 0; i < 2300 && pilot.active; i++) {
    w.tick++;
    move(w, p, pilot.controls(w, c, {}, 1 / 30));
    pair.tick(w, p, true, false);
  }
  assert(messages.includes('arrived'), JSON.stringify([messages, c.x, c.z]));
  assert.equal(p.noa.trips, 1);
  assert(!cam.gunner && !pair.active && !c.mods?.autopilot);
  assert(!pilot.start(c, destination));
  console.log('PASS travel with Noa, arrival, trust, no permanent autopilot');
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
  assert(!pair.active && !pilot.active && !cam.gunner);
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
