import assert from 'node:assert/strict';
import { cells, prison, rooms } from '../../../page/game/hydratation-city/prison.js';
import { flightBlocked, height, route, solid } from '../../../page/game/hydratation-city/world.js';
import { pilotRoute } from '../../../page/game/hydratation-city/pilot-route.js';

const blocked = (x, z) => solid(prison.x + x, prison.z + z, 0.35, false);
assert.equal(cells.length * 2, 40);
for (const { x, side } of cells) {
  assert(blocked(x, side * 24));
  assert(!blocked(x, side * 22));
  assert.equal(height(prison.x + x, prison.z + side * 27), prison.y);
}
for (const { x, z, w, front } of rooms) {
  assert(blocked(x + (front * w) / 2, z));
  assert(blocked(x - (front * w) / 2, z));
  assert(flightBlocked(prison.x + x, prison.y + 4.1, prison.z + z, 0.1));
}
assert(blocked(-44, 3));
assert(blocked(-44, 0));
assert(!blocked(0, 0));
assert(!flightBlocked(prison.x, prison.y + 4, prison.z, 0.1));
const start = { x: -128, z: -3, y: 0, a: 0, floor: 'G' };
for (const path of [route(start, prison.arrival, true), pilotRoute(start, prison.arrival)]) {
  assert(path.some((p) => Math.abs(p.x - prison.gate.x) < 3 && Math.abs(p.z - prison.gate.z) < 5));
  assert.equal(path.at(-1).x, prison.arrival.x);
}
console.log('PASS prison capacity, bars, corridors, courtyard, gate, roofs and road access');

import {
  action,
  command,
  join,
  move,
  pose,
  restoreCrowd,
  step,
  world,
} from '../../../page/game/hydratation-city/core.js';
import { updatePrison } from '../../../page/game/hydratation-city/prison-life.js';
import { buildingsWithin, laddersOf } from '../../../page/game/hydratation-city/roofs.js';
const w = world(),
  p = join(w, 'local', 'Sol');
const put = (x, z, a = 0) => Object.assign(p, pose(prison.x + x, prison.z + z, a));
const go = (count, d = 1) => {
  for (let i = 0; i < count; i++) move(w, p, { go: d });
};
const staff = (role) => w.people.filter((n) => n.prisonRole === role);
const at = (h) => {
  w.hour = h;
  step(w);
};
w.hourPaused = true;
put(-51, 0);
at(15);
assert.equal(staff('gate')[0].says.line, 'visitGranted');
assert.equal(staff('inmate').length, 40);
assert.equal(staff('patrol').length, 3);
assert.equal(staff('watch').length, 4);
assert.equal(staff('cook').length, 2);
go(130);
assert(p.x > prison.x - 42);
const patrol = staff('patrol').map((n) => [n.x, n.z]);
w.tick += 120;
step(w);
assert(staff('patrol').every((n, i) => Math.hypot(n.x - patrol[i][0], n.z - patrol[i][1]) > 4));
for (const r of rooms) {
  const door = r.x + (r.front * r.w) / 2;
  put(door + r.front * 1.8, r.z, r.front === 1 ? Math.PI : 0);
  go(35);
  assert((p.x - prison.x - door) * r.front < 0, r.name);
}
put(32, -14, -Math.PI / 2);
go(60);
assert(p.z < prison.z - 18);
at(22);
for (const c of cells) {
  put(c.x, c.side * 22, (c.side * Math.PI) / 2);
  go(25);
  assert((p.z - prison.z) * c.side < 24);
  assert.equal(action(w, p), 'openDoor');
  assert.equal(command(w, p, 'use'), 'ok');
  go(19);
  assert((p.z - prison.z) * c.side > 24.8);
  assert.equal(action(w, p), 'closeDoor');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(command(w, p, 'use'), 'ok');
  go(25, -1);
  assert((p.z - prison.z) * c.side < 24);
  assert.equal(command(w, p, 'use'), 'ok');
}
const towers = buildingsWithin(prison.x, prison.z, 80).filter((b) => b.watch);
assert.equal(towers.length, 4);
for (const b of towers) {
  const [l] = laddersOf(b);
  put(l.x - prison.x, l.z - prison.z, Math.atan2(0, -l.nx));
  assert.equal(command(w, p, 'use'), 'climbUp');
  for (let i = 0; i < 320 && p.climb; i++) go(1);
  assert.equal(p.y, l.top);
  go(10);
  assert(Math.abs(p.x - l.land.x) > 0.7);
  go(10, -1);
  assert.equal(command(w, p, 'use'), 'climbDown');
  for (let i = 0; i < 320 && p.climb; i++) go(1, -1);
  assert.equal(p.y, l.foot);
}
console.log('PASS visitor admission, kitchen, all rooms, 20 cell locks and four climbable watchtowers');
put(-30, 0);
for (const [hour, state] of [
  [1, 'cell'],
  [7, 'eat'],
  [9, 'yard'],
  [12, 'eat'],
  [16, 'yard'],
  [18, 'eat'],
  [20, 'cell'],
]) {
  at(hour);
  assert.equal(staff('inmate').filter((n) => n.routine === state).length, 40);
}
const patrols = staff('patrol');
for (let i = 0; i < 2100; i++) {
  w.hour = 6 + i / 150;
  w.tick += 30;
  updatePrison(w);
  for (const n of w.people)
    if (n.routine === 'walk' || patrols.includes(n))
      assert(!solid(n.x, n.z, 0.3, false, false, w), n.id + ' at ' + w.hour);
}
restoreCrowd(w);
step(w);
assert.equal(staff('inmate').length, 40);
Object.assign(p, pose(-140, -11));
step(w);
assert(!w.people.some((n) => n.prisonRole));
console.log('PASS daily routines, walking routes, save restoration and unloading');
