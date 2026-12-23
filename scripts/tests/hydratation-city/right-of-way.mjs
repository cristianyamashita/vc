// The ambulance never drives through a vehicle or a person. The traffic makes way,
// the ambulance steers around or waits, and everybody goes back to their lane.
import assert from 'node:assert/strict';
import { command, join, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { touchesCar, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { departed, units, vehicles } from '../../../page/game/hydratation-city/dispatch.js';
import { drive, sirens } from '../../../page/game/hydratation-city/right-of-way.js';
import { hospital, inner, PI, point } from '../../../page/game/hydratation-city/world.js';

const { abs, cos, hypot, sin } = Math;
const near = (w, q, reach) => w.cars.filter((c) => hypot(c.x - q.x, c.z - q.z) < reach);
function untouched(w) {
  for (const u of units(w)) {
    const hit = vehicles(w).find((c) => c.id !== u.id && abs(c.x - u.x) < 8 && abs(c.z - u.z) < 8 && vehiclesTouch(u, c));
    assert(!hit, `${u.phase} drove over ${hit?.id} at tick ${w.tick}`);
    const walker = [...w.people, ...Object.values(w.players)].find((p) => !p.rescue && !p.fall && touchesCar(u, p.x, p.y, p.z));
    assert(!walker, 'and over somebody at tick ' + w.tick);
  }
}
// A crash on the avenue with the usual traffic around it.
function accident(x, z, a, keep = 230, floor) {
  const w = world(), p = join(w, 'd', 'Ana');
  for (let i = 0; i < 40; i++) step(w);
  w.cars = w.cars.filter((c) => hypot(c.x - x, c.z - z) < keep && hypot(c.x - x, c.z - z) > 9);
  w.people = w.people.filter((n) => hypot(n.x - x, n.z - z) < 160);
  const c = Object.assign(vehicle('mine', 'sport', x, z, a), { driver: p.id, v: 61, fast: true }, floor);
  const o = Object.assign(vehicle('stopped', 'boxTruck', x + 9 * cos(a), z + 9 * sin(a), a + PI / 2), floor);
  w.cars.push(c, o);
  Object.assign(p, { x, z });
  for (let i = 0; i < 20 && !c.wreck; i++) step(w);
  assert(c.wreck && p.rescue);
  return { w, p, c };
}
function follow({ w, p }, limit, each) {
  const phases = new Set(), yielded = new Set();
  let ticks = 0;
  for (; ticks < limit && p.rescue; ticks++) {
    step(w);
    untouched(w);
    for (const u of w.ambulances) if (departed(w, u)) phases.add(u.phase);
    for (const c of w.cars) if (c.shift?.why === 'yield' && abs(c.shift.o) > 0.8) yielded.add(c.id);
    each?.(w, ticks);
  }
  assert(!p.rescue, 'the patient never arrived');
  return { phases: [...phases], yielded: yielded.size, ticks };
}

{
  const scene = accident(-330, 1.7, 0);
  const { phases, yielded, ticks } = follow(scene, 2400);
  assert.deepEqual(phases, ['respond', 'stretcher', 'transport', 'admit']);
  assert(yielded >= 3, 'only ' + yielded + ' cars pulled over');
  const { w } = scene;
  for (let i = 0; i < 500; i++) step(w);
  const away = w.cars.filter((c) => c.ai && c.shift);
  assert(away.length <= 1, away.map((c) => c.id + JSON.stringify(c.shift)).join());
  console.log('PASS', yielded, 'cars made way, the patient arrived after', (ticks / 30).toFixed(0), 's, traffic back in its lanes');
}
{
  // On the ring road, with a save in the middle of the way.
  const q = point(inner, 900);
  const scene = accident(q.x, q.z, q.a, 260, { floor: inner.id, y: q.y });
  for (let i = 0; i < 260; i++) step(scene.w);
  const w = JSON.parse(JSON.stringify(scene.w));
  restoreCrowd(w);
  follow({ w, p: w.players.d }, 2600);
  console.log('PASS ring road and a save during the rescue');
}

// Alone with the unit: a street that somebody blocks completely.
const road = (block) => {
  const w = world(), p = join(w, 'd', 'Ana');
  w.people = [];
  w.cars = block;
  Object.assign(p, { x: -3300, z: 300 });
  const u = { id: 'ems', type: 'suv', x: -3300, y: 0, z: 1.7, a: 0, floor: 'G', phase: 'transport', at: 0, patients: [], path: [{ x: -3000, y: 0, z: 1.7, floor: 'G' }] };
  return { w, p, u };
};
const barrier = (x) => [-14, -9.5, -5, -0.5, 4, 8.5, 13].map((z, i) => vehicle('b' + x + i, 'car', x, z, PI / 2));
{
  const { w, u } = road([]);
  let ticks = 0;
  while (!drive(w, u, 33, [])) ticks++;
  assert(abs(ticks - 272) <= 2 && !u.late, 'a free road costs no time ' + ticks);
}
{
  const { w, u } = road([vehicle('one', 'car', -3240, 1.7, 0)]);
  let aside = 0, ticks = 0;
  while (!drive(w, u, 33, []) && ticks++ < 900) {
    aside = Math.max(aside, abs(u.z - 1.7));
    assert(!vehiclesTouch(u, w.cars[0]));
  }
  assert(aside > 2 && ticks < 420 && u.late > 5 && abs(u.z - 1.7) < 0.01, 'around a parked car ' + [aside, ticks]);
}
{
  const { w, u } = road(barrier(-3240));
  for (let i = 0; i < 300; i++) {
    drive(w, u, 33, []);
    assert(!w.cars.some((c) => vehiclesTouch(u, c)));
  }
  assert(u.x < -3243 && !u.v, 'it waits behind a blocked street ' + u.x);
  w.cars = [];
  let ticks = 0;
  while (!drive(w, u, 33, []) && ticks++ < 900);
  assert(ticks < 420 && u.late > 200, 'and goes on when it opens');
}
{
  // Nobody can keep a patient there for ever.
  const { w, u } = road(barrier(-3240));
  let ticks = 0;
  while (!drive(w, u, 33, []) && ticks++ < 2000) assert(!w.cars.some((c) => vehiclesTouch(u, c)));
  assert(ticks > 500 && ticks < 1500, 'a permanent block ' + ticks);
}
{
  // Someone standing on the road.
  const { w, u } = road([]);
  const walker = { id: 'n', x: -3250, y: 0, z: 1.7, a: 0 };
  let ticks = 0;
  while (!drive(w, u, 33, [walker]) && ticks++ < 900) assert(!touchesCar(u, walker.x, walker.y, walker.z));
  assert(ticks < 500);
}
console.log('PASS free road, parked car, blocked street, permanent block and somebody on foot');

// Traffic passes a wreck instead of waiting behind it, and does not hit an ambulance at work.
for (const kind of ['wreck', 'ambulance']) {
  const w = world();
  w.people = [];
  const cab = w.cars.find((c) => c.id === 'cab4');
  Object.assign(cab, { x: -3300 + 2900, z: -1.7 });
  const x = cab.x + 45;
  w.cars = [cab];
  if (kind === 'wreck') w.cars.push(Object.assign(vehicle('w', 'car', x, -1.7, 0.4)));
  else w.ambulances = [{ id: 'ems', type: 'suv', x, y: cab.y, z: -1.7, a: 0, floor: 'G', phase: 'stretcher', load: 1e9, at: 0, patients: ['ghost'], path: [], site: { x: x + 6, z: -1.7, y: 0 } }];
  if (kind === 'ambulance') w.players.ghost = { id: 'ghost', rescue: 'ems', online: false, x, y: cab.y, z: 60, a: 0, v: 0, lot: 9, owned: [], homes: [], cash: 0, floor: 'G', wanted: 0 };
  let aside = 0, past = 0;
  for (let i = 0; i < 700 && !past; i++) {
    step(w);
    aside = Math.max(aside, abs(cab.z + 1.7));
    assert(!vehicles(w).some((c) => c !== cab && vehiclesTouch(c, cab)));
    if (cab.x > x + 25 && !cab.shift) past = i;
  }
  assert(past && aside > 2 && abs(cab.z + 1.7) < 0.01, kind + ' ' + [past, aside, cab.x - x]);
}
console.log('PASS traffic passes a wreck and an ambulance at work');

// The siren of a player on duty counts as well, and only while there is an emergency.
{
  const w = world(), p = join(w, 'd', 'Ana');
  w.people = [];
  const cab = w.cars.find((c) => c.id === 'cab4');
  const unit = Object.assign(vehicle('mine', 'suv', cab.x - 40, cab.z, 0), { driver: p.id, v: 10, fast: true });
  w.cars = [cab, unit];
  p.activity = { role: 0, car: unit.id, kind: 'service', id: 'x', goal: { x: 0, z: 0 } };
  assert.equal(sirens(w).length, 0);
  w.tick++;
  p.activity.patient = { x: 0, y: 0, z: 0, a: 0, state: 50 };
  assert.equal(sirens(w).length, 1);
}
console.log('PASS sirens of players on duty');
void [command, hospital, sin, near];
