import assert from 'node:assert/strict';
import {
  world,
  join,
  leave,
  restoreCrowd,
  pose,
  vehicle,
  command,
  action,
  occupiedCar,
  driver,
  availableSeat,
  move,
  step,
} from '../../../page/game/hydratation-city/core.js';
import { walkers, touchesCar } from '../../../page/game/hydratation-city/contacts.js';

function setup(type = 'taxi') {
  const w = world();
  const p = join(w, 'rider', 'Sol'),
    d = join(w, 'driver', 'Ana');
  const c = vehicle('cab6', type, -250, 3);
  w.cars = [c];
  w.people = [];
  Object.assign(p, pose(-250, 0.6));
  Object.assign(d, pose(-250, 5.4));
  return { w, p, c, d };
}

{
  const { w, p, c } = setup();
  c.ai = true;
  assert.equal(action(w, p), 'steal');
  assert.equal(command(w, p, 'ride'), 'ok');
  assert.equal(c.driver, undefined);
  assert.equal(c.stolen, undefined);
  assert.equal(p.pursuit, undefined);
  assert(!walkers(w).includes(p));
  assert.equal(availableSeat(w, p), undefined);
  for (let i = 0; i < 65; i++) step(w, { rider: { go: -1, turn: 1, brake: 1 } });
  assert(c.v > 5 && c.x > -246);
  assert.equal(p.x, c.x);
  assert.equal(action(w, p), 'requestStop');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(command(w, p, 'exit'), 'riding');
  const v = c.v;
  step(w);
  assert(c.v < v && c.v > 0);
  for (let i = 0; i < 60; i++) step(w);
  assert.equal(c.v, 0);
  assert.equal(action(w, p), 'exit');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(walkers(w).includes(p) && !touchesCar(c, p.x, p.y, p.z));
  assert(c.ai && !c.passenger && !c.stopRequested);
  step(w);
  assert(c.v > 0);
}
{
  const { w, p, c, d } = setup('tesla');
  c.owner = d.id;
  assert.equal(command(w, d, 'enter'), 'ok');
  assert.equal(command(w, p, 'ride'), 'ok');
  assert.equal(driver(w, p), undefined);
  assert.equal(occupiedCar(w, p), c);
  const another = join(w, 'third', 'Max');
  Object.assign(another, pose(-250, 6));
  assert.equal(command(w, another, 'ride'), 'busy');
  for (const k of ['fast', 'steal', 'sell', 'drone', 'race', 'park', 'repair', 'cancel', 'enter', 'ride'])
    assert.equal(command(w, p, k), 'riding');
  move(w, p, { go: 1, turn: 1 });
  assert.equal(c.v, 0);
  assert.equal(c.fast, false);
  for (let i = 0; i < 22; i++) step(w, { driver: { go: 1 }, rider: { go: -1, brake: 1 } });
  assert(c.v > 1);
  assert.equal(command(w, p, 'use'), 'ok');
  assert(c.stopRequested);
  const v = c.v;
  step(w, { driver: { go: 1 } });
  assert(c.v > v);
  for (const k of ['x', 'z', 'y', 'v', 'a', 'floor']) assert.equal(p[k], c[k]);
  leave(w, p);
  assert(!c.stopRequested && !c.passenger && c.v > 0);
  assert.equal(driver(w, d), c);
}
{
  const { w, p, c, d } = setup('car');
  assert.equal(command(w, p, 'ride'), 'ok');
  assert.equal(command(w, d, 'use'), 'ok');
  // Nobody calls about an empty car. A patrol can recognise it a minute later,
  // and only whoever took it is charged.
  assert(!d.pursuit && !p.pursuit);
  assert.equal(c.stolen, d.id);
  assert.equal(c.theft.knownAt, w.tick + 60 * 30);
  assert(d.charges.theft && !p.charges?.theft);
  leave(w, d);
  assert.equal(occupiedCar(w, p), c);
  assert.equal(c.v, 0);
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!occupiedCar(w, p));
}
{
  const { w, p, c } = setup('cybertruck');
  command(w, p, 'ride');
  const saved = structuredClone(w);
  restoreCrowd(saved);
  const rider = join(saved, p.id, p.name);
  assert.equal(occupiedCar(saved, rider).id, c.id);
  assert.equal(command(saved, rider, 'reset'), 'ok');
  assert(!occupiedCar(saved, rider));
  p.online = false;
  restoreCrowd(w);
  assert(!c.passenger);
}
for (const invalid of [
  { type: 'bike' },
  { type: 'moto' },
  { police: true },
  { v: 3 },
  { x: -270 },
  { y: 40 },
]) {
  const { w, p, c } = setup();
  Object.assign(c, invalid);
  assert.equal(command(w, p, 'ride'), 'busy');
}
console.log(
  'PASS NPC ride, stop, exit, player control, theft attribution, seat availability, save and disconnect',
);
