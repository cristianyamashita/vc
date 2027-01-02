// The police goes after people into houses, up the stairs, into the buildings of
// the city and up to the roofs. The car waits outside.
import assert from 'node:assert/strict';
import { command, join, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { addresses, visitPose } from '../../../page/game/hydratation-city/addresses.js';
import { inCustody } from '../../../page/game/hydratation-city/officers.js';
import { doorstep, placeOf, sheltered } from '../../../page/game/hydratation-city/manhunt.js';
import { crown, sheds, upHigh } from '../../../page/game/hydratation-city/roofs.js';
import { towerOf } from '../../../page/game/hydratation-city/towers.js';
import { blocks } from '../../../page/game/hydratation-city/bar-quarter.js';
import { barber, buildings, dist, height, policeStation } from '../../../page/game/hydratation-city/world.js';
import { callPolice } from './on-call.mjs';

const homes = buildings.filter((b) => b.style === 'house');
const near = (list) => list.toSorted((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
function scene(place) {
  const w = world(), p = join(w, 'local', 'Kai');
  w.houseInteriors ??= true;
  Object.assign(p, place, { v: 0, cash: 400 });
  delete p.packOff;
  w.cars = w.cars.filter((c) => dist(c, p) < 80 && !c.police);
  w.people = w.people.filter((n) => dist(n, p) < 40);
  return { w, p };
}
const room = (type, level) => {
  const [a] = near(addresses.filter((o) => o.type === type && o.levels > level));
  return visitPose(a, level);
};
const top = (kind) => {
  const [b] = near(buildings.filter((o) => (towerOf.get(o)?.kind ?? o.kind) === kind)), l = crown(b).ladders.at(-1);
  return { x: l.land.x - l.nx * 1.2, z: l.land.z - l.nz * 1.2, y: l.top, floor: 'G', a: 0 };
};
const shop = (x) => {
  const b = sheds.find((o) => Math.abs(o.x - x) < 1), [l] = crown(b).ladders;
  return { x: l.land.x - l.nx * 1.2, z: l.land.z - l.nz * 1.2, y: l.top, floor: 'G', a: 0 };
};
const [first] = homes;
const places = {
  'the living room': { x: first.x - 3, z: first.z - 3, y: first.y + 0.16, floor: 'H0', a: 0 },
  'the bedroom': { x: first.x - 3, z: first.z - 1, y: first.y + 3.72, floor: 'H1', a: 0 },
  'the roof of a house': { x: first.x, z: first.z - 2, y: crown(first).ladders[0].top, floor: 'G', a: 0 },
  'an apartment': room('compact', 0),
  'the third floor of an office': room('office', 3),
  'the roof of a villa': top('villa'),
  'the roof of a block of flats': top('flats'),
  'the roof of the barber shop': shop(barber.x),
  'the roof of the bars': shop(blocks[0].x),
  'the roof of the truck company': shop(748),
};
for (const [name, place] of Object.entries(places)) {
  const { w, p } = scene(place);
  assert(sheltered(p) && doorstep(p), name);
  const door = doorstep(p), car = callPolice(w, p, { x: door.x - 60 > -4900 ? door.x - 60 : door.x + 60, z: Math.round(door.z / 600) * 600 });
  const { x, z, y } = p, before = new Map(), inside = new Set();
  let arrested, parked;
  for (let i = 0; i < 4200 && !arrested; i++) {
    step(w);
    arrested = inCustody(p) && w.tick;
    for (const n of w.people) {
      if (n.unit !== car.id) continue;
      if (parked === undefined) parked = dist(car, door);
      const was = before.get(n.id), spot = placeOf(n);
      // On foot, by the stairs, by lift or hand over hand.
      if (was && was.floor === n.floor && !n.liftAt) assert(Math.hypot(n.x - was.x, n.z - was.z) < 0.4 && Math.abs(n.y - was.y) < 0.6, name + ': no jump ' + JSON.stringify([was, n.x, n.y, n.z]));
      before.set(n.id, { x: n.x, y: n.y, z: n.z, floor: n.floor });
      if (spot.house || spot.room || spot.roof) inside.add(n.id);
    }
    if (!arrested) assert(Math.hypot(p.x - x, p.z - z) < 0.6 && Math.abs(p.y - y) < 0.4, 'nobody moves the suspect');
  }
  assert(arrested, 'arrested in ' + name);
  assert(parked < 75, 'the car stops in front: ' + parked);
  assert(inside.size, 'and somebody goes in');
  for (let i = 0; i < 1300 && inCustody(p); i++) step(w);
  assert(!inCustody(p) && dist(p, policeStation) < 2 && p.floor === 'G' && p.cash === 400 && p.bill.total === 150, 'and out to the station from ' + name);
  assert(!w.people.some((n) => n.unit && placeOf(n).house), 'nobody stays behind');
  console.log('PASS arrest in', name, 'after', ((arrested) / 30).toFixed(0), 's, car', parked.toFixed(0), 'm from the door');
}
{
  // Armed at home: they come in, and whoever kills both has a while in peace.
  const { w, p } = scene(places['the living room']);
  p.owned.push('pistol');
  assert.equal(command(w, p, 'draw-pistol'), 'armed');
  const car = callPolice(w, p, { x: first.x - 60, z: Math.round(first.z / 600) * 600 });
  let shot = false, came = false;
  for (let i = 0; i < 2400 && !p.fall; i++) {
    step(w);
    came ||= w.people.some((n) => n.unit === car.id && placeOf(n).house === first);
    shot ||= (w.shots ?? []).some((s) => w.people.some((n) => n.id === s.by && n.unit));
  }
  assert(came && shot && p.fall, 'the officers come in and shoot');
  console.log('PASS a shoot-out in the living room');
}
{
  const { w, p } = scene(places['the living room']);
  const car = callPolice(w, p, { x: first.x - 60, z: Math.round(first.z / 600) * 600 });
  p.pursuit.want = 1;
  for (let i = 0; i < 2400 && !w.people.some((n) => n.unit === car.id && placeOf(n).house); i++) step(w);
  // The game can be saved with an officer in the hall.
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  const q = saved.players.local;
  for (let i = 0; i < 1500 && !inCustody(q); i++) step(saved);
  assert(inCustody(q), 'goes on after a save');
  for (const n of w.people) if (n.unit) n.fall = { tick: w.tick, a: 0, fatal: true, by: p.id };
  car.cops = 0;
  step(w);
  const lost = w.tick;
  let next;
  for (let i = 0; i < 9000 && !next; i++) {
    step(w);
    p.pursuit.held = 0;
    next = w.people.some((n) => n.duty === p.id && !n.fall) && w.tick;
  }
  assert(next - lost > 15 * 30 + 90, 'time to get away: ' + (next - lost) / 30);
  assert(p.pursuit.eta !== undefined && p.pursuit.left <= 28);
  console.log('PASS', ((next - lost) / 30).toFixed(0), 's until the next officers are at the door, and saves in between');
}
assert(!upHigh({ x: first.x, z: first.z + 20, y: height(first.x, first.z + 20), floor: 'G' }));
