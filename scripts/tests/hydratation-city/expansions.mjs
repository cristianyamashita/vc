import assert from 'node:assert/strict';
import {
  action,
  command,
  garage,
  join,
  leave,
  move,
  occupiedCar,
  pose,
  step,
  vehicle,
  world,
} from '../../../page/game/hydratation-city/core.js';
import { docks, cup, marinas, secrets, discover } from '../../../page/game/hydratation-city/harbor.js';
import { south, sea, shore } from '../../../page/game/hydratation-city/shore.js';
import { agency, bases, bankFront, eventTarget, meet } from '../../../page/game/hydratation-city/events.js';
import { propertyAt, interiorKey } from '../../../page/game/hydratation-city/properties.js';
import { firstId, property, restoreEstate } from '../../../page/game/hydratation-city/estate.js';
import { addresses, visitPose } from '../../../page/game/hydratation-city/addresses.js';
import { endPursuit } from '../../../page/game/hydratation-city/police.js';
import { home, bank, height, waterLevel } from '../../../page/game/hydratation-city/world.js';
const at = (p, q) => Object.assign(p, pose(q.x, q.z));
function setup(pair = false) {
  const w = world(),
    p = join(w, 'a', 'Ana'),
    q = pair ? join(w, 'b', 'Ben') : null;
  p.cash = 90000;
  w.cars = [];
  w.people = [];
  w.hourPaused = true;
  return { w, p, q };
}
function drive(w, p, target) {
  const c = vehicle('car' + p.id, 'sport', target.x, target.z);
  c.owner = c.driver = p.id;
  w.cars.push(c);
  at(p, c);
  return c;
}
assert.equal((south - shore) * 10000, 50000000);
for (const side of [-1, 1]) {
  const x = bank(shore, side);
  assert.equal(waterLevel(x, shore), sea);
  assert.equal(height(x, shore), sea);
  assert(side * (x - bank(shore - 50, side)) > 0, 'The mouth should widen towards the sea');
}
for (let z = -1600; z <= 1600; z += 200) assert(height((bank(z, -1) + bank(z, 1)) / 2, z) - sea > 5);
{
  const { w, p, q } = setup(true);
  at(p, marinas[1]);
  at(q, marinas[1]);
  assert.equal(action(w, p), 'portMenu');
  assert.equal(command(w, p, 'speedboat'), 'ok');
  assert.equal(command(w, q, 'boardBoat'), 'ok');
  assert.equal(command(w, p, 'cup'), 'ok');
  const b = w.boats[0];
  for (const g of cup) {
    Object.assign(b, { x: g.x, z: g.z - 0.1, v: 14 });
    w.tick += 300;
    move(w, p, { go: 1 });
    move(w, q, {});
    assert.equal(q.z, p.z);
  }
  assert.equal(p.cash, 90850);
  assert.equal(p.records.speedboat, 2400);
  Object.assign(b, { x: -80, z: 4999.9, v: 22 });
  move(w, p, { go: 1 });
  assert(b.z > 5000);
  Object.assign(b, docks[4].berth, { v: 0 });
  move(w, p, {});
  move(w, q, {});
  assert(!p.found?.length);
  assert.equal(command(w, p, 'use'), 'ok');
  assert.deepEqual(p.found, ['farol']);
  assert(!q.found?.length);
  assert.equal(command(w, q, 'use'), 'ok');
  assert.deepEqual(q.found, ['farol']);
  for (const s of secrets) {
    at(p, s);
    discover(p);
    assert(p.found.includes(s.place));
    assert.equal(command(w, p, 'salvage'), 'salvaged');
    assert.equal(command(w, p, 'salvage'), 'busy');
  }
  const g = garage(p);
  at(p, { x: g.x + 5, z: g.z });
  assert.equal(command(w, p, 'coralGT'), 'delivered');
  assert.equal(w.cars.at(-1).mods.nitro, true);
  assert.equal(command(w, p, 'coralGT'), 'busy');
  at(q, docks[4]);
  assert.equal(command(w, q, 'boardBoat'), 'ok');
  leave(w, q);
  assert(!q.boat);
  console.log(
    'PASS bridges, south coast, pilot, passenger, time trial, island discovery, treasure and unique car',
  );
}
{
  const { w, p } = setup(),
    h = home(p.lot);
  Object.assign(p, pose(h.x, h.z), { floor: 'H0' });
  assert.equal(propertyAt(p), 'home');
  // Homes are not for sale here any more. A save from when they were keeps them.
  for (const k of ['flat', 'mansion', 'penthouse']) assert.equal(command(w, p, 'buy.' + k), 'busy');
  Object.assign(p, { homes: ['flat', 'penthouse'], primary: 'penthouse' });
  p.owned.push('estate');
  restoreEstate(w);
  assert.equal(p.deeds.length, 3);
  assert.equal(p.primary, firstId('penthouse', p.lot));
  assert.equal(command(w, p, 'expand.1'), 'delivered');
  assert.equal(command(w, p, 'expand.2'), 'delivered');
  assert.equal(p.slots, 4);
  const { a } = property(p.primary);
  Object.assign(p, visitPose(a, 0));
  assert.equal(command(w, p, 'lift'), 'ok');
  assert.equal(propertyAt(p), 'penthouse');
  assert.equal(command(w, p, 'style.02'), 'delivered');
  const after = p.cash;
  assert.equal(command(w, p, 'style.02'), 'delivered');
  assert.equal(p.cash, after);
  assert(w.decor[interiorKey(p)].couch);
  assert.equal(command(w, p, 'lift'), 'ok');
  const g = garage(p),
    c = drive(w, p, g);
  assert.equal(command(w, p, 'park'), 'park');
  c.id = 'stored';
  const second = drive(w, p, { x: g.x, z: g.z + 7 });
  second.mods = { nitro: true };
  assert.equal(command(w, p, 'park'), 'park');
  assert(p.storage[0].mods.nitro);
  at(c, { x: g.x, z: g.z + 19 });
  at(p, { x: g.x + 5, z: g.z });
  assert.equal(command(w, p, 'retrieve0'), 'ok');
  assert(w.cars.at(-1).mods.nitro);
  console.log('PASS homes of older saves, lift, decoration, expanded garage and retrieval');
}
for (let i = 0; i < 3; i++) {
  const { w, p } = setup();
  at(p, bases[i]);
  assert.equal(command(w, p, 'shift' + i), 'ok');
  assert.equal(command(w, p, 'abortEvent'), 'ok');
  assert(!occupiedCar(w, p));
  assert(!w.cars.length);
  // The paramedic treats the patient on foot. See medic.mjs.
  if (!i) continue;
  assert.equal(command(w, p, 'shift' + i), 'ok');
  const c = occupiedCar(w, p);
  at(c, p.activity.goal);
  at(p, c);
  assert.equal(command(w, p, 'use'), 'ok');
  at(c, p.activity.goal);
  at(p, c);
  assert.equal(command(w, p, 'use'), 'paid');
  assert.equal(p.cash, 91200 + i * 150);
  assert(!p.activity && !occupiedCar(w, p));
}
for (const path of [0, 1]) {
  const { w, p } = setup(),
    c = drive(w, p, meet);
  w.hour = 12;
  assert.equal(command(w, p, 'race' + path + '1'), 'busy');
  w.hour = 23;
  assert.equal(command(w, p, 'race' + path + '1'), 'ok');
  assert.equal(w.rivals.length, 3);
  w.tick = p.activity.start;
  for (let i = 0; i < 6; i++) {
    at(c, eventTarget(w, p));
    at(p, c);
    step(w);
  }
  assert(!p.activity && !w.rivals.length);
  assert.equal(p.cash, 90900);
  for (let k = 0; k <= 3; k++) {
    assert.equal(command(w, p, 'fm' + k), 'ok');
    assert.equal(c.fm, k);
  }
}
console.log('PASS three shifts, cancellation, radio, two night routes, bets and prize');
{
  const { w, p, q } = setup(true);
  const a = drive(w, p, bankFront),
    b = drive(w, q, { x: bankFront.x, z: bankFront.z + 7 });
  for (const o of [p, q]) assert.equal(command(w, o, 'crewJoin'), 'ok');
  assert.equal(command(w, p, 'crewShare'), 'ok');
  assert.equal(command(w, p, 'crewSwap'), 'ok');
  assert.equal(command(w, p, 'crewSwap'), 'ok');
  for (const o of [p, q]) assert.equal(command(w, o, 'crewReady'), 'ok');
  const h = w.crewJob;
  assert.equal(h.phase, 'puzzle');
  delete b.driver;
  Object.assign(q, visitPose(agency, 0));
  assert.equal(command(w, q, 'crew' + ((h.code[0] + 1) % 3)), 'wrong');
  for (const n of h.code) assert.equal(command(w, q, 'crew' + n), 'ok');
  assert.equal(h.phase, 'bags');
  assert(p.pursuit && q.pursuit);
  assert.equal(command(w, q, 'use'), 'ok');
  b.driver = q.id;
  at(q, b);
  assert.equal(command(w, q, 'use'), 'ok');
  assert.equal(h.phase, 'escape');
  const before = q.cash;
  for (const [o, c] of [
    [p, a],
    [q, b],
  ]) {
    endPursuit(w, o);
    at(c, eventTarget(w, o));
    at(o, c);
    assert.equal(command(w, o, 'use'), o === q ? 'paid' : 'ok');
  }
  assert.equal(p.cash, 97200);
  assert.equal(q.cash, before + 4800);
  assert(!w.crewJob);
  assert.equal(command(w, p, 'rally'), 'busy');
  assert.equal(p.cash, 97200);
  console.log(
    'PASS shared planning, vehicle assignments, role changes, symbols, escape and 60/40 payout once',
  );
}
{
  const { w, p } = setup();
  at(p, marinas[1]);
  assert.equal(command(w, p, 'speedboat'), 'ok');
  assert.equal(command(w, p, 'cup'), 'ok');
  const b = w.boats[0];
  for (let i = 0; i < 9000 && b.z < 5010; i++) {
    // Steer towards the fairway ahead without skipping any collision checks.
    const z = b.z + 20;
    b.a = Math.atan2(20, (bank(z, 1) + bank(z, -1)) / 2 - b.x);
    w.tick++;
    move(w, p, { go: 1 }, 1 / 30, []);
  }
  assert(b.z >= 5010, 'blocked at ' + b.z);
  assert(p.records?.speedboat);
  console.log('PASS continuous voyage through gates, city bridges, regional crossing and river mouth');
}
{
  const { strip } = await import('../../../page/game/hydratation-city/shore.js');
  const { w, p } = setup();
  const c = w.aircraft[0];
  Object.assign(c, strip.visitor, { renter: p.id, landed: true, crew: [p.id] });
  Object.assign(p, strip.visitor, { floor: 'air' });
  assert.equal(command(w, p, 'use'), 'visited');
  assert.equal(p.floor, 'G');
  discover(p);
  assert.deepEqual(p.found, ['bruma']);
  assert.equal(command(w, p, 'use'), 'boardedAircraft');
  assert(!c.landed);
  console.log('PASS island runway discovery, visit and reboarding');
}
