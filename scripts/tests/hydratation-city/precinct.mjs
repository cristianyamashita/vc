// The thirty officers of the city: who they are, how they get away with nobody
// noticing where they come from, and what happens when none of them is left.
import assert from 'node:assert/strict';
import { join, pose, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { report } from '../../../page/game/hydratation-city/police.js';
import { canSend, deskOfficers, footOfficers, forceSize, officersLeft, patrolCars, seats, shiftIn, shiftTicks } from '../../../page/game/hydratation-city/precinct.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

for (const key of ['pursuits', 'copsLeft', 'swept', 'roofs', 'climbUp', 'climbDown', 'slideDown']) assert.equal(strings[key]?.filter(Boolean).length, 3, key);
const patrols = (w) => w.cars.filter((c) => c.police);
const officers = (w) => w.people.filter((n) => n.officer && !n.fall?.fatal);
function scene(x = -900, z = 3) {
  const w = world(), p = join(w, 'local', 'Kai');
  Object.assign(p, pose(x, z), { floor: 'G' });
  p.y = height(x, z);
  w.cars = patrols(w);
  delete w.market;
  w.people = w.people.filter((n) => n.officer);
  return { w, p };
}
{
  const w = world(), cars = patrols(w);
  assert.equal(cars.length, 10);
  assert(cars.every((c) => c.cops === 2 && c.police === 'beat'));
  assert.equal(officers(w).length + w.force.desk, 10, 'and ten more of the station');
  assert.deepEqual(officers(w).map((n) => n.id).sort((a, b) => a - b), footOfficers);
  assert.equal(forceSize, 30);
  assert.equal(officersLeft(w), 30);
  assert.equal(patrolCars * seats + deskOfficers + footOfficers.length, 30);
  // All over the city, and on their way like everybody else.
  assert(new Set(cars.map((c) => districtAt(c.x, c.z).id)).size >= 8);
  const before = cars.map(({ x, z }) => ({ x, z })), way = cars.map(() => 0);
  w.cars = cars;
  w.convoy = { ready: [1e9, 1e9, 1e9, 1e9] };
  delete w.market;
  w.people = officers(w);
  join(w, 'local', 'Kai');
  for (let i = 0; i < 1500; i++) {
    step(w);
    for (const [k, c] of cars.entries()) {
      const d = dist(c, before[k]);
      assert(d < 0.75, 'no jump');
      way[k] += d;
      before[k] = { x: c.x, z: c.z };
    }
  }
  assert(way.every((d) => d > 60), way.map(Math.round).join());
  // Older saves have no force, and patrols that came from nowhere.
  const old = JSON.parse(JSON.stringify(world()));
  delete old.force;
  old.cars = old.cars.filter((c) => !c.police);
  old.cars.push({ ...vehicle('p0', 'car', -500, 0), police: 'gone', slot: 0 });
  restoreCrowd(old);
  assert.equal(officersLeft(old), 30);
  const again = JSON.parse(JSON.stringify(old));
  restoreCrowd(again);
  assert.equal(officersLeft(again), 30);
  assert.equal(patrols(again).length, 10);
  console.log('PASS ten patrol cars with two officers, ten more of the station, on their rounds and in saves');
}
{
  // Whoever arrives dies. The city runs out of police, and then there is peace.
  const { w, p } = scene(), since = {}, arrivals = [];
  report(w, p, p, true);
  let kills = 0, i = 0;
  const seen = new Set();
  for (; i < 30 * 60 * 14 && !p.sweptAt; i++) {
    if (p.pursuit) p.pursuit.held = 0;
    step(w);
    delete p.fall;
    delete p.damage;
    delete p.arrest;
    assert.equal(officersLeft(w), 30 - kills, 'everybody is counted, tick ' + i);
    for (const c of patrols(w)) if (c.police === p.id && !c.path && !seen.has(c.id + c.crew)) (seen.add(c.id + c.crew), arrivals.push(w.tick));
    for (const n of w.people) {
      if (!n.officer || n.fall || !n.duty) continue;
      since[n.id] ??= w.tick;
      if (w.tick - since[n.id] < 45 || dist(n, p) > 45) continue;
      n.fall = { tick: w.tick, a: 0, fatal: true, by: p.id };
      kills++;
      report(w, p, p, true, true);
    }
  }
  assert(p.sweptAt && !p.pursuit && kills === 30, 'all thirty ' + kills);
  assert(p.sweptAt > 90 * 30, 'not in a moment: ' + p.sweptAt / 30);
  assert(!canSend(w));
  const free = w.tick;
  report(w, p, p, true);
  assert(!p.pursuit, 'nobody is left to come');
  for (let k = 0; k < shiftTicks - 60; k++) step(w);
  assert.equal(officersLeft(w), 0);
  assert(shiftIn(w) < 3);
  for (let k = 0; k < 1000; k++) step(w);
  assert.equal(officersLeft(w), 30, 'the next shift');
  assert(!p.pursuit, 'who has nothing against them');
  assert.equal(patrols(w).filter((c) => c.police === 'beat').length, 10);
  report(w, p, p);
  assert(p.pursuit, 'until the next crime');
  console.log('PASS all thirty after', ((free) / 30).toFixed(0), 's, no more pursuits, and a new shift', shiftTicks / 30, 's later');
}
{
  // A few losses are made good too, but never in the middle of a pursuit.
  const { w, p } = scene();
  report(w, p, p);
  for (const c of patrols(w).slice(0, 3)) c.cops = 0;
  w.force.lostAt = w.tick - shiftTicks - 60;
  for (let i = 0; i < 90; i++) (step(w), p.pursuit && (p.pursuit.held = 0));
  assert(p.pursuit && officersLeft(w) === 24);
  console.log('PASS no new shift while somebody is wanted');
}
