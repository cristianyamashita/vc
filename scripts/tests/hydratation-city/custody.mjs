// The scene of an arrest: hands up, handcuffs, the walk to the car, the ride.
import assert from 'node:assert/strict';
import { action, command, driver, join, leave, move, occupiedCar, recovering, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { custodyCut, inCustody } from '../../../page/game/hydratation-city/officers.js';
import { arrestTicks } from '../../../page/game/hydratation-city/police.js';
import { dist, height, policeStation } from '../../../page/game/hydratation-city/world.js';
import { callPolice } from './on-call.mjs';

const stages = ['hands', 'cuff', 'walk', 'board', 'drive'];
function scene(x, z, a = 0) {
  const w = world(), p = join(w, 'local', 'Kai');
  w.hour = 11;
  w.hourPaused = true;
  Object.assign(p, { x, z, a, y: height(x, z), floor: 'G', v: 0, cash: 400 });
  // Only what is around, so that a tick takes little time.
  w.cars = w.cars.filter((c) => dist(c, p) < 90);
  w.people = w.people.filter((n) => dist(n, p) < 70);
  return { w, p };
}
const officerOf = (w, p) => w.people.find((n) => n.escort === p.id);
function caught(w, p) {
  callPolice(w, p);
  for (let i = 0; i < 1500 && !inCustody(p); i++) step(w);
  assert(inCustody(p), 'arrested');
}
// Runs one stage after the other and measures every step of the way.
for (const [name, x, z] of [['Central', -150, -14.5], ['pavement', 300, 14.5], ['pharmacy', -262, -14.6]]) {
  const { w, p } = scene(x, z), population = w.people.filter((n) => !n.unit).length;
  caught(w, p);
  assert(!p.pursuit && !p.weapon && recovering(w, p));
  assert.equal(officerOf(w, p).id, p.arrest.cop);
  const seen = [], long = {};
  let cut = 0, before = { x: p.x, z: p.z }, seat;
  for (let i = 0; i < 1100 && inCustody(p); i++) {
    const { stage } = p.arrest, cop = officerOf(w, p);
    if (seen.at(-1) !== stage) seen.push(stage);
    long[stage] = (long[stage] || 0) + 1;
    if (cop) assert.equal(cop.task, occupiedCar(w, p) ? 'wheel' : stage);
    if (custodyCut(w, p)) cut++;
    if (stage === 'cuff') assert(dist(cop, p) < 0.75, 'the officer reaches the hands');
    if (stage === 'drive') {
      const c = occupiedCar(w, p);
      assert(c?.prisoner && c.passenger === p.id && !c.out && !cop, 'the officer is at the wheel');
      assert(!driver(w, p));
      seat = c;
    }
    // Keys do nothing while the officer has them.
    move(w, p, { go: 1, side: 1, turn: 1 });
    step(w, { local: { go: 1, side: -1 } });
    const jump = Math.hypot(p.x - before.x, p.z - before.z);
    if (stage !== 'board' && inCustody(p)) assert(jump < (stage === 'drive' ? 1 : 0.2), stage + ' ' + jump);
    before = { x: p.x, z: p.z };
  }
  assert.deepEqual(seen, stages, name);
  assert(long.hands < 150 && long.cuff > 60 && long.cuff < 100 && long.walk < 320 && long.drive > 120 && long.drive < 400, JSON.stringify(long));
  assert(seat && cut > 5, 'fades before the station');
  assert(p.bill.place === 'station' && p.bill.total === 150 && p.cash === 400 && dist(p, policeStation) < 1);
  assert(!w.cars.some((c) => c.police === p.id || c.prisoner) && !w.people.some((n) => n.escort || n.unit));
  // Whoever stood in the way took a few steps, and nobody is missing.
  assert.equal(w.people.length, population);
  for (let i = 0; i < 120; i++) step(w);
  assert(!recovering(w, p));
  const at = { x: p.x, z: p.z };
  for (let i = 0; i < 15; i++) step(w, { local: { go: 1 } });
  assert(dist(p, at) > 0.3, 'free again');
  console.log('PASS every stage of an arrest,', name, JSON.stringify(long));
}
// Skipping, saving and leaving at every stage.
for (const stage of stages) {
  const { w, p } = scene(-150, -14.5);
  caught(w, p);
  for (let i = 0; i < 900 && p.arrest.stage !== stage; i++) step(w);
  assert.equal(p.arrest.stage, stage);
  const saved = JSON.stringify(w);
  // F is the only key that works.
  for (const key of ['draw-pistol', 'reset', 'drone', 'hop', 'enter']) command(w, p, key);
  assert.equal(p.arrest.stage, stage);
  assert.equal(action(w, p), 'skipArrest');
  command(w, p, 'use');
  let left = 0;
  while (inCustody(p) && left++ < 60) step(w);
  assert(left < 45 && p.bill.total === 150 && dist(p, policeStation) < 1.6, stage + ' ' + left);
  // A save made in the middle goes on, and so does a room somebody left.
  const again = JSON.parse(saved);
  restoreCrowd(again);
  const q = again.players.local;
  for (let i = 0; i < 1300 && inCustody(q); i++) step(again);
  assert(!inCustody(q) && q.bill.total === 150 && dist(q, policeStation) < 3, 'restored at ' + stage);
  assert(!again.people.some((n) => n.escort || n.unit) && !again.cars.some((c) => c.prisoner));
  const room = JSON.parse(saved), other = join(room, 'other', 'Ren'), r = room.players.local;
  leave(room, r);
  for (let i = 0; i < 30; i++) step(room);
  assert(!inCustody(r) && r.bill.total === 150 && !room.people.some((n) => n.escort) && !room.cars.some((c) => c.prisoner), 'left at ' + stage);
  assert(!inCustody(other));
}
console.log('PASS skipping, saving and leaving at every stage');
// From the wheel: out of the car first, and the car stays there.
{
  const { w, p } = scene(-150, 6), c = vehicle('mine', 'sport', -150, 4);
  w.cars = w.cars.filter((o) => dist(o, c) > 40);
  w.cars.push(c);
  c.driver = p.id;
  Object.assign(p, { x: c.x, z: c.z, a: c.a });
  caught(w, p);
  assert(!driver(w, p) && w.cars.includes(c) && dist(c, p) < 4);
  for (let i = 0; i < 1100 && inCustody(p); i++) step(w);
  assert(p.bill.items[0].kind === 'station' && w.cars.includes(c) && !c.driver);
  console.log('PASS the driver gets out before the handcuffs');
}
// An officer who goes down cannot take anybody along.
{
  const { w, p } = scene(-150, -14.5);
  caught(w, p);
  for (let i = 0; i < 900 && p.arrest.stage !== 'cuff'; i++) step(w);
  officerOf(w, p).fall = { tick: w.tick, fatal: true };
  step(w);
  assert(!inCustody(p) && !recovering(w, p));
  console.log('PASS free when the officer is down');
}
assert(arrestTicks > 0);
