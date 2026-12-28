// A pursuit from the first call to its end: who comes, how fast, how long the
// next ones take, and when it is over.
import assert from 'node:assert/strict';
import {
  world, join, leave, move, step, command, vehicle, pose, restoreCrowd, nearest, leavingStation, action, driver, dt,
} from '../../../page/game/hydratation-city/core.js';
import { dist, home, inner, policeStation } from '../../../page/game/hydratation-city/world.js';
import { arrestTicks, maxPatrols, radioTicks, replaceTicks, report, updatePursuit } from '../../../page/game/hydratation-city/police.js';
import { patrolCars, urgent } from '../../../page/game/hydratation-city/precinct.js';
import { fallTicks } from '../../../page/game/hydratation-city/contacts.js';
import { callPolice } from './on-call.mjs';

function scene(x = -900) {
  const w = world(), p = join(w, 'local', 'Kai'), c = vehicle('test', 'sport', x, 0);
  Object.assign(p, pose(x, 3));
  // Only the patrol cars, so that a tick takes little time.
  w.cars = [c, ...w.cars.filter((o) => o.police)];
  w.people = [];
  return { w, p, c };
}
const patrols = (w, p) => w.cars.filter((c) => c.police === p.id);
const fleet = (w) => w.cars.filter((c) => c.police);
function ticks(w, n, input = {}) {
  for (let i = 0; i < n; i++) step(w, { local: input });
}
// Somebody the officers cannot arrest, to look only at the driving.
const elusive = (p) => p.pursuit && (p.pursuit.held = 0);

{
  const { w, p } = scene();
  assert.equal(fleet(w).length, patrolCars);
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!p.pursuit);
  report(w, p, p);
  assert.equal(p.pursuit.limit, 500);
  assert.equal(command(w, p, 'use'), 'ok', 'gets out again');
  ticks(w, radioTicks - 2);
  assert.equal(patrols(w, p).length, 0, 'the radio first');
  ticks(w, 3);
  const [unit] = patrols(w, p);
  assert(unit && fleet(w).length === patrolCars, 'one of the ten, and no new car');
  const others = fleet(w).filter((c) => c !== unit && !c.reserve), gap = dist(unit, p);
  assert(others.every((c) => dist(c, p) > gap - 30), 'the nearest one');
  assert(gap > 100, 'from where it was');
  // Through the streets, at 80 km/h and without a jump, also after a save.
  let { w: now, p: q, u, n, eta } = { w, p, u: unit, n: 0, eta: 0 };
  for (; !q.pursuit.came && n < 4500; n++) {
    if (n === 200) {
      now = JSON.parse(JSON.stringify(w));
      restoreCrowd(now);
      q = now.players.local;
      u = now.cars.find((c) => c.id === unit.id);
      assert(u.path?.length && u.police === q.id);
    }
    const { x, z } = u;
    step(now, {});
    elusive(q);
    if (n === 60) eta = q.pursuit.eta;
    if (n !== 200) assert(Math.hypot(u.x - x, u.z - z) < urgent * dt * 1.6 + 0.05, 'no jump ' + Math.hypot(u.x - x, u.z - z));
    assert((u.v || 0) < 84 / 3.6, 'no faster than on any call');
  }
  assert(q.pursuit.came, 'gets there');
  assert(n * dt > gap / urgent - 3, 'not before the way is done');
  assert(Math.abs((n - 60) * dt - eta) < 14 + eta * 0.5, 'as announced: ' + eta + ' s, it was ' + ((n - 60) * dt).toFixed(0));
  assert(!nearest(now, { ...q, x: u.x, z: u.z })?.police);
  // Losing it: 500 m away from everybody who was called.
  Object.assign(q, pose(u.x + 480, u.z));
  step(now);
  assert(q.pursuit);
  Object.assign(q, pose(u.x + 540, u.z));
  now.people = now.people.filter((o) => !o.unit);
  u.cops = 2;
  step(now);
  assert(!q.pursuit && q.escapedAt === now.tick);
  assert(patrols(now, q).length === 0 && ['home', 'beat'].includes(u.police), 'back to its round');
  console.log('PASS theft, the nearest patrol through the streets in', (n * dt).toFixed(0), 's for', gap.toFixed(0), 'm, restore, 500 m separation');
}
{
  const { w, p } = scene();
  report(w, p, p, true);
  const first = callPolice(w, p, { again: true, x: 0, z: p.z });
  delete first.path;
  p.pursuit.came = true;
  callPolice(w, p, { again: true, x: -400 });
  p.x = -999;
  updatePursuit(w, p, dt, []);
  assert(p.pursuit, 'still within 1 km');
  Object.assign(first, { x: 0, z: p.z });
  p.x = -1000;
  updatePursuit(w, p, dt, []);
  assert(!p.pursuit && p.escapedAt === w.tick, 'escape at 1 km even with backup en route');
  assert.equal(patrols(w, p).length, 0);
}
for (const speed of [8, 24]) {
  const { w, p, c } = scene();
  const person = { ...pose(-897.1, 0), id: 2 };
  Object.assign(c, { driver: p.id, v: speed, fast: true });
  w.people = [person];
  move(w, p, { go: 1 });
  assert(person.fall);
  assert(!p.pursuit === (speed === 8));
  if (speed === 8) {
    ticks(w, fallTicks);
    assert(!person.fall);
    continue;
  }
  assert(person.fall.fatal);
  assert.equal(p.pursuit.limit, 1000);
  assert.equal(p.pursuit.want, 2);
  c.v = 0;
  ticks(w, radioTicks + 60);
  elusive(p);
  assert.equal(patrols(w, p).length, 2);
  assert(fleet(w).every((c) => c.round !== undefined || c.reserve), 'from their rounds or from the station');
  console.log('PASS injury vs death and two patrols on their way');
}
{
  // More of them for more victims, up to five, and every player apart.
  const { w, p } = scene();
  for (let i = 0; i < 8; i++) report(w, p, p, true);
  assert.equal(p.pursuit.want, maxPatrols);
  const other = join(w, 'other', 'Ren');
  Object.assign(other, pose(900, 3));
  report(w, other, other);
  ticks(w, radioTicks + 50 * maxPatrols);
  assert.equal(patrols(w, p).length, maxPatrols);
  assert.equal(patrols(w, other).length, 1);
  assert(!patrols(w, p).some((c) => patrols(w, other).includes(c)));
  assert(new Set(patrols(w, p).map((c) => c.slot)).size === maxPatrols, 'one place each');
  leave(w, other);
  assert.equal(patrols(w, other).length, 0);
  assert.equal(patrols(w, p).length, maxPatrols);
  command(w, p, 'reset');
  assert(!p.pursuit && !patrols(w, p).length);
  console.log('PASS up to five cars after one person, and every player apart');
}
{
  const { w, p, c } = scene();
  const other = join(w, 'other', 'Ren');
  Object.assign(other, pose(-897, 0));
  Object.assign(c, { driver: p.id, v: 30, fast: true });
  step(w);
  assert(other.fall.fatal);
  assert(p.pursuit && !other.pursuit);
  ticks(w, 150);
  assert(!other.fall && other.rescue && !other.cash);
  assert.equal(w.ambulances[0].patients[0], other.id);
  console.log('PASS driver attribution and the ambulance');
}
{
  // A crew that is gone is not replaced at once, and the others have to drive.
  const { w, p } = scene();
  const first = callPolice(w, p);
  p.pursuit.want = 1;
  for (let i = 0; i < 900 && !p.pursuit.came; i++) step(w), elusive(p);
  first.cops = 0;
  w.people = w.people.filter((n) => !n.unit);
  step(w);
  assert(first.police === 'off' && first.down);
  const lost = w.tick;
  while (!patrols(w, p).length && w.tick - lost < 2000) step(w), elusive(p);
  assert(w.tick - lost >= replaceTicks - 1 && w.tick - lost < replaceTicks + 70, 'sent after ' + (w.tick - lost));
  const [next] = patrols(w, p), way = dist(next, p);
  while (next.path && w.tick - lost < 6000) step(w), elusive(p);
  const took = (w.tick - lost) * dt;
  assert(!next.path && took > replaceTicks * dt + way / urgent - 4, 'and then the drive');
  console.log('PASS the next crew arrives', took.toFixed(0), 's after the first one is gone, from', way.toFixed(0), 'm');
}
for (const onFoot of [true, false]) {
  const { w, p, c } = scene();
  const h = home(p.lot);
  p.cash = onFoot ? 45 : 270;
  command(w, p, 'use');
  if (onFoot) assert.equal(command(w, p, 'use'), 'ok');
  callPolice(w, p);
  for (let i = 0; i < 1200 && p.pursuit.held !== arrestTicks - 1; i++) {
    const before = p.pursuit.held || 0;
    step(w);
    assert([0, before + 1].includes(p.pursuit.held) && !p.arrest, 'two seconds without a gap');
  }
  assert.equal(p.pursuit.held, arrestTicks - 1);
  assert.equal(p.cash, onFoot ? 45 : 270);
  const restored = JSON.parse(JSON.stringify(w));
  restoreCrowd(restored);
  const player = restored.players.local;
  step(restored);
  // Handcuffs and the ride come first. F leaves them out.
  assert.equal(player.arrest.stage, 'hands');
  assert(!player.pursuit && !driver(restored, player) && player.cash === (onFoot ? 45 : 270));
  assert.equal(command(restored, player, 'reset'), 'busy');
  assert.equal(action(restored, player), 'skipArrest');
  assert.equal(command(restored, player, 'use'), 'ok');
  for (let i = 0; i < 40 && player.arrest.stage; i++) step(restored);
  // The station charges its fee, and more for whatever was done before.
  assert(player.bill.place === 'station' && player.bill.items[0].sum === 150 && player.cash === (onFoot ? 45 : 270));
  const { total } = player.bill;
  assert(!player.pursuit && !player.escapedAt && !driver(restored, player));
  assert.equal(patrols(restored, player).length, 0);
  assert(dist(player, policeStation) < 1 && leavingStation(restored, player));
  assert.equal(command(restored, player, 'reset'), '');
  ticks(restored, 18, { go: -1, turn: 1 });
  assert(player.z > policeStation.z + 1 && player.z < policeStation.z + 1.5);
  restoreCrowd(restored);
  ticks(restored, 72);
  assert(!leavingStation(restored, player));
  assert(Math.abs(player.x - policeStation.x) < 1 && Math.abs(player.z + 14.7) < 0.1);
  const z = player.z;
  ticks(restored, 5, { go: 1 });
  assert(player.z > z);
  assert.equal(command(restored, player, 'reset'), 'ok');
  assert(dist(player, { x: h.x + 7, z: h.z + 15.5 }) < 7);
  assert.equal(command(restored, player, 'payBill'), total > (onFoot ? 45 : 270) ? 'billOwed' : 'billPaid');
  assert.equal(player.cash, (onFoot ? 45 : 270) - total);
  assert(!restored.cars.find((o) => o.id === c.id).driver);
  console.log('PASS arrest after uninterrupted proximity, restore, the bill, station exit and manual return home', onFoot ? 'on foot' : 'driving');
}
{
  const { w, p, c } = scene();
  command(w, p, 'use');
  const passenger = join(w, 'guest', 'Sol');
  Object.assign(passenger, pose(-900, -3), { cash: 200 });
  assert.equal(command(w, passenger, 'ride'), 'ok');
  callPolice(w, p);
  callPolice(w, p, { again: true, x: -840, a: Math.PI });
  for (let i = 0; i < 900 && !(p.pursuit.held > 20); i++) step(w);
  for (let i = 0; i < 25 && p.pursuit.held; i++) ticks(w, 1, { go: 1 });
  assert(p.v >= 2);
  assert.equal(p.pursuit.held, 0, 'driving away resets the countdown');
  ticks(w, 900, { brake: 1 });
  assert(p.arrest && !p.pursuit);
  assert.equal(c.passenger, passenger.id);
  assert(!passenger.arrest && passenger.cash === 200);
  console.log('PASS multiple patrols, interrupted arrest and innocent passenger');
}
{
  const { w, p } = scene();
  const unit = callPolice(w, p);
  delete unit.path;
  Object.assign(unit, pose(-133, -15));
  Object.assign(p, pose(-133, -20));
  p.pursuit.came = true;
  for (let i = 0; i < 3; i++) step(w);
  assert(!p.pursuit.held, 'room wall blocks arrest');
  Object.assign(unit, pose(-900, 0));
  Object.assign(p, pose(-900, 4), { floor: inner.id, y: unit.y + 9 });
  for (let i = 0; i <= arrestTicks; i++) {
    w.tick++;
    updatePursuit(w, p, dt, []);
    assert.equal(p.pursuit.held, 0, 'no arrest on a separate road deck');
  }
  console.log('PASS no arrest through walls or across decks');
}
