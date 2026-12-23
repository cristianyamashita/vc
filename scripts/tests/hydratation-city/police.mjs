import assert from 'node:assert/strict';
import {
  world,
  join,
  leave,
  move,
  step,
  command,
  vehicle,
  pose,
  restoreCrowd,
  nearest,
  leavingStation,
  action,
  driver,
  dt,
} from '../../../page/game/hydratation-city/core.js';
import { dist, home, inner, point, policeStation } from '../../../page/game/hydratation-city/world.js';
import {
  arrestTicks,
  report,
  responseTicks,
  updatePursuit,
} from '../../../page/game/hydratation-city/police.js';
import { fallTicks } from '../../../page/game/hydratation-city/contacts.js';

function scene() {
  const w = world(),
    p = join(w, 'local', 'Kai'),
    c = vehicle('test', 'sport', -3200, 0);
  Object.assign(p, pose(-3200, 3));
  w.cars = [c];
  w.people = [];
  return { w, p, c };
}
const patrols = (w, p) => w.cars.filter((c) => c.police === p.id);
function ticks(w, n, input = {}) {
  for (let i = 0; i < n; i++) step(w, { local: input });
}
{
  const { w, p, c } = scene();
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(driver(w, p), c);
  assert.equal(p.pursuit.limit, 500);
  // Stay within the pursuit radius while waiting for the patrol and braking.
  assert.equal(command(w, p, 'slow'), 'slow');
  ticks(w, 299, { go: 1 });
  assert.equal(patrols(w, p).length, 0);
  const saved = JSON.parse(JSON.stringify(w)),
    resumed = saved.players.local;
  restoreCrowd(saved);
  step(saved);
  const units = patrols(saved, resumed);
  assert.equal(units.length, 1);
  assert.equal(units[0].x, -3200);
  assert.equal(units[0].z, 0);
  const gap = dist(units[0], resumed);
  assert(gap > 150);
  ticks(saved, 120, { brake: 1 });
  assert(dist(units[0], resumed) < gap);
  for (let i = 0; i < 1100 && resumed.pursuit.nearest >= 15; i++) step(saved);
  assert(resumed.pursuit.nearest < 15);
  assert.equal(command(saved, resumed, 'use'), 'ok');
  assert(!driver(saved, resumed));
  assert(!nearest(saved, { ...resumed, x: units[0].x, z: units[0].z })?.police);
  Object.assign(resumed, pose(units[0].x + 499.9, units[0].z));
  step(saved);
  assert(resumed.pursuit);
  Object.assign(resumed, pose(units[0].x + 500, units[0].z));
  step(saved);
  assert(!resumed.pursuit);
  assert.equal(patrols(saved, resumed).length, 0);
  console.log('PASS theft, countdown, restore, on-foot pursuit, 500 m separation');
}
{
  const { w, p, c } = scene();
  command(w, p, 'use');
  Object.assign(c, pose(-2700, 0));
  ticks(w, 300);
  assert(!p.pursuit && !patrols(w, p).length);
  console.log('PASS already outside the radius when police arrive');
}
for (const speed of [8, 24]) {
  const { w, p, c } = scene();
  const person = { ...pose(-3197.1, 0), id: 2 };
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
  assert.equal(p.pursuit.calls.length, 1);
  assert.equal(p.pursuit.calls[0].count, 2);
  Object.assign(c, pose(-2950, 0));
  ticks(w, 299);
  assert.equal(patrols(w, p).length, 0);
  assert(!w.people.includes(person));
  step(w);
  const units = patrols(w, p);
  assert.equal(units.length, 2);
  assert(units.every((unit) => dist(unit, person) < 10));
  ticks(w, 150);
  assert(units.every((unit) => dist(unit, p) < 225));
  assert(dist(...units) > 4);
  const nearestX = Math.max(...units.map((u) => u.x));
  for (const unit of units) unit.z = 0;
  Object.assign(c, pose(nearestX + 999.9, 0));
  step(w);
  assert(p.pursuit);
  Object.assign(c, pose(Math.max(...units.map((u) => u.x)) + 1000, 0));
  step(w);
  assert(!p.pursuit);
  assert.equal(patrols(w, p).length, 0);
  console.log('PASS injury vs death, two responding patrols, scene location, nearest unit and 1 km escape');
}
{
  const { w, p, c } = scene();
  command(w, p, 'use');
  const strikes = [-0.85, 0, 0.85].map((z, i) => ({ ...pose(-3197, z), id: i + 1 }));
  w.people = strikes;
  ticks(w, 6);
  c.v = 25;
  move(w, p, { go: 1 });
  assert.equal(p.pursuit.calls.length, 4);
  assert.equal(p.pursuit.limit, 1000);
  // A victim can only be counted once.
  c.v = 25;
  move(w, p, { go: 1 });
  assert.equal(p.pursuit.calls.length, 4);
  ticks(w, 4);
  w.people.push(...[-0.85, 0, 0.85].map((z, i) => ({ ...pose(-3157, z), id: i + 5 })));
  Object.assign(c, pose(-3160, 0), { v: 25 });
  move(w, p, { go: 1 });
  Object.assign(c, pose(-2950, 0));
  ticks(w, 290);
  assert.equal(patrols(w, p).length, 1);
  ticks(w, 6);
  assert.equal(patrols(w, p).length, 7);
  ticks(w, 4);
  assert.equal(patrols(w, p).length, 10);
  ticks(w, 140);
  const units = patrols(w, p);
  assert.equal(units.length, 10);
  assert(units.some((u) => u.z > 2) && units.some((u) => u.z < -2));
  assert(units.every((u) => Number.isFinite(u.x + u.z + u.v)));
  assert(units.every((u) => units.every((o) => o === u || dist(u, o) > 4)));
  Object.assign(c, pose(-2500, 0));
  const b = join(w, 'other', 'Ren');
  report(w, b, b);
  ticks(w, 300);
  assert.equal(patrols(w, b).length, 1);
  leave(w, b);
  assert.equal(patrols(w, b).length, 0);
  assert.equal(patrols(w, p).length, 10);
  command(w, p, 'reset');
  assert(!p.pursuit && !w.cars.some((c) => c.police));
  console.log(
    'PASS separate deadlines, multiple simultaneous victims, escalation, flanking, 10-car cap and player isolation',
  );
}
{
  const { w, p, c } = scene();
  const other = join(w, 'other', 'Ren');
  Object.assign(other, pose(-3197, 0));
  Object.assign(c, { driver: p.id, v: 30, fast: true });
  step(w);
  assert(other.fall.fatal);
  assert(p.pursuit && !other.pursuit);
  ticks(w, 150);
  assert(!other.fall && other.rescue && !other.cash);
  assert.equal(w.ambulances[0].patients[0], other.id);
  const deck = point(inner, 1000);
  Object.assign(p, deck, { floor: inner.id });
  delete p.pursuit;
  report(w, p, p);
  w.tick += 300;
  updatePursuit(w, p, dt, []);
  assert.equal(patrols(w, p)[0].floor, inner.id);
  console.log('PASS driver attribution, player respawn, dispatch on correct road deck');
}

for (const onFoot of [true, false]) {
  const { w, p, c } = scene();
  const h = home(p.lot);
  p.cash = onFoot ? 45 : 270;
  command(w, p, 'use');
  if (onFoot) assert.equal(command(w, p, 'use'), 'ok');
  ticks(w, responseTicks - 1);
  assert(!p.arrest && !p.pursuit.held);
  ticks(w, arrestTicks - 1);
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
  assert.equal(player.arrest.fine, onFoot ? 45 : 150);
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
  assert.equal(player.cash, onFoot ? 0 : 120);
  assert(!restored.cars.find((o) => o.id === c.id).driver);
  console.log(
    'PASS arrest after uninterrupted proximity, restore, single capped fine, station exit and manual return home',
    onFoot ? 'on foot' : 'driving',
  );
}
{
  const { w, p, c } = scene();
  command(w, p, 'use');
  const passenger = join(w, 'guest', 'Sol');
  Object.assign(passenger, pose(-3200, -3), { cash: 200 });
  assert.equal(command(w, passenger, 'ride'), 'ok');
  report(w, p, c, true);
  ticks(w, responseTicks + 28);
  assert.equal(patrols(w, p).length, 3);
  assert.equal(p.pursuit.held, 29);
  for (let i = 0; i < 25 && p.pursuit.held; i++) ticks(w, 1, { go: 1 });
  assert(p.v >= 2);
  assert.equal(p.pursuit.held, 0, 'driving away resets the countdown');
  ticks(w, 450, { brake: 1 });
  assert(p.arrest && !p.pursuit);
  assert.equal(c.passenger, passenger.id);
  assert(!passenger.arrest && passenger.cash === 200);
  console.log('PASS multiple patrols, interrupted arrest and innocent passenger');
}
{
  const { w, p } = scene();
  report(w, p, p);
  ticks(w, responseTicks);
  const unit = patrols(w, p)[0];
  Object.assign(unit, pose(-133, -15));
  Object.assign(p, pose(-133, -20));
  ticks(w, 1100);
  assert.equal(p.pursuit.active, 1, 'no timeout while out of reach');
  assert(!p.pursuit.held, 'room wall blocks arrest');
  Object.assign(unit, pose(-3200, 0));
  Object.assign(p, pose(-3200, 4), { floor: inner.id, y: unit.y + 9 });
  for (let i = 0; i <= arrestTicks; i++) {
    w.tick++;
    updatePursuit(w, p, dt, []);
    assert.equal(p.pursuit.held, 0, 'no arrest on a separate road deck');
  }
  console.log('PASS no arrest through walls or across decks, no fixed timeout');
}
