// Sent home while another car stands in the bay, the autopilot and Noa stop anywhere in
// the garden instead: straight, clear of everything, and with the drive left open.
import assert from 'node:assert/strict';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { bayTaken, homeYard } from '../../../page/game/hydratation-city/garden-parking.js';
import { blockedGround, bumperTouches, halfLength, halfWidth, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { garage, join, move, pose, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { firstId, residence } from '../../../page/game/hydratation-city/estate.js';
import { dist, home, PI } from '../../../page/game/hydratation-city/world.js';

const { abs, cos, sin } = Math;
function scene(lot = 0, primary) {
  const w = world(), p = join(w, 'local', 'Sol');
  Object.assign(p, { lot });
  if (primary) Object.assign(p, { primary: firstId(primary, lot), deeds: [{ id: firstId(primary, lot) }] });
  w.cars = [];
  w.people = [];
  const target = primary ? residence(p) : { ...garage(p), garage: true, floor: 'G' };
  return { w, p, target, yard: homeYard(target) };
}
// A trip of one car from 120 m down the street. `way` is 1 eastbound and -1 westbound.
function trip({ w, p, target, yard }, { type = 'suv', noa = true, way = 1, quick = false, crowd, each, seconds = 90, from } = {}) {
  const c = vehicle('car' + w.cars.length, type, yard.bay.x - way * 120, yard.street + way * 2.9, way > 0 ? 0 : PI);
  if (from) Object.assign(c, from);
  c.driver = p.id;
  w.cars.push(c);
  Object.assign(p, { x: c.x, y: c.y, z: c.z, floor: 'G' });
  const messages = [], pilot = createPilot((m) => messages.push(m), (g) => (c.fast = g === 'fast'));
  pilot.quick = quick;
  assert(pilot.start(c, target, noa));
  let i = 0;
  for (; i < seconds * 30 && pilot.active; i++) {
    each?.(c, pilot, i);
    const input = pilot.controls(w, c, {}, 1 / 30);
    if (crowd) step(w, { local: input });
    else w.tick++, move(w, p, input);
  }
  delete c.driver;
  return { c, pilot, message: messages.at(-1), time: i / 30 };
}
const inBay = (c, yard) => dist(c, yard.bay) < 2.5;
function parked({ w, yard }, c, label) {
  const { lawn, drive, facing } = yard, along = abs(cos(c.a)) > 0.7, u = along ? halfLength(c) : halfWidth(c), v = along ? halfWidth(c) : halfLength(c);
  assert(abs(sin(2 * c.a)) < 0.13, label + ' straight ' + c.a);
  assert(abs(c.x - lawn.x) < lawn.w / 2 - u + 0.4 && abs(c.z - lawn.z) < lawn.d / 2 - v + 0.4, `${label} in the garden ${c.x - lawn.x} ${(c.z - lawn.z) * facing}`);
  assert(!blockedGround(c) && !bumperTouches(c, c.x, c.z, null) && !roadsideHits(w, c).length && !c.damage && !c.v, label + ' clear');
  for (const o of w.cars) if (o !== c) assert(!vehiclesTouch(c, o), label + ' touches ' + o.id);
  assert(abs(c.x - drive.x) > drive.w / 2 + u - 0.4 || abs(c.z - drive.z) > drive.d / 2 + v - 0.4, label + ' leaves the drive open');
}

{
  // The bay first. After that the garden fills up, whoever drives and whatever the side.
  let n = 0;
  for (const [lot, noa, way, type] of [[0, true, 1, 'suv'], [0, false, -1, 'tesla'], [5, true, 1, 'suv'], [13, true, -1, 'hilux'], [27, false, 1, 'cybertruck'], [41, true, -1, 'gtr']]) {
    const s = scene(lot);
    assert(!bayTaken(s.w, { id: 'x', type }, s.yard));
    for (let k = 0; k < 4; k++) {
      const { c, message } = trip(s, { type, noa, way }), label = `lot ${lot}, car ${k + 1}, ${way}`;
      assert.equal(message, k ? 'inGarden' : 'arrived', label);
      if (!k) assert(inBay(c, s.yard), label);
      else parked(s, c, label), n++;
    }
  }
  console.log('PASS', n, 'cars parked in the gardens of 6 homes, 3 in each, next to a taken bay');
}
{
  // A villa somebody bought has a garage and a garden too.
  for (const [lot, way] of [[0, 1], [7, -1], [31, 1]]) {
    const s = scene(lot, 'mansion');
    for (let k = 0; k < 3; k++) {
      const { c, message } = trip(s, { way });
      assert.equal(message, k ? 'inGarden' : 'arrived');
      if (!k) assert(inBay(c, s.yard));
      else parked(s, c, `villa ${lot}, car ${k + 1}`);
    }
  }
  // A flat has none.
  for (const key of ['flat', 'penthouse']) assert.equal(homeYard({ ...residence({ lot: 0, primary: firstId(key, 0), deeds: [{ id: firstId(key, 0) }] }) }), undefined);
  // The front door and the house itself lead to the same garden as the bay.
  const h = home(4), yard = homeYard({ x: h.x + 13, z: h.z, garage: true });
  for (const [x, z] of [[4, 8.8], [2, 9], [0, 0]]) assert.equal(homeYard({ x: h.x + x, z: h.z + z, place: 'home' }).b.lot, yard.b.lot);
  assert.equal(homeYard({ x: h.x, z: h.z }), undefined, 'only when home is the destination');
  console.log('PASS garage and garden of the villas, none for flats');
}
{
  // Somebody takes the bay while the car is on its way.
  const s = scene(3), other = vehicle('late', 'suv', s.yard.bay.x, s.yard.bay.z, PI / 2);
  const { c, message } = trip(s, { each: (c, pilot) => pilot.remaining < 75 && !s.w.cars.includes(other) && s.w.cars.push(other) });
  assert.equal(message, 'inGarden');
  parked(s, c, 'late');
  // Or parks on the drive, with the bay behind still free.
  const d = scene(3);
  d.w.cars.push(vehicle('drive', 'suv', d.yard.bay.x, d.yard.bay.z + 15, PI / 2));
  const r = trip(d, { way: -1 });
  assert.equal(r.message, 'inGarden');
  parked(d, r.c, 'blocked drive');
  console.log('PASS a bay that is taken on the way, and a blocked drive');
}
{
  // It waits for somebody on foot and knocks nobody down.
  const s = scene(1);
  s.w.cars.push(vehicle('bay', 'suv', s.yard.bay.x, s.yard.bay.z, PI / 2));
  let person, waited = 0;
  const { c, message } = trip(s, {
    each(c, pilot, i) {
      const ahead = pilot.route?.[7];
      if (!person && c.z < s.yard.street - 5 && ahead) s.w.people.push((person = { ...pose(ahead.x, ahead.z), id: 333, since: i }));
      if (person && !c.v) waited++;
      if (person && i - person.since === 90) s.w.people = [];
    },
  });
  assert(person && !person.fall && waited > 20, 'waits ' + waited);
  assert.equal(message, 'inGarden');
  parked(s, c, 'after waiting');
  // The player takes the wheel in the middle of it.
  const m = scene(1);
  m.w.cars.push(vehicle('bay', 'suv', m.yard.bay.x, m.yard.bay.z, PI / 2));
  const { w, p, target, yard } = m, own = vehicle('own', 'tesla', yard.bay.x - 60, yard.street + 2.9, 0), messages = [];
  own.driver = p.id;
  w.cars.push(own);
  const pilot = createPilot((k) => messages.push(k));
  assert(pilot.start(own, target));
  while (pilot.active && own.z > yard.street - 3) w.tick++, move(w, p, pilot.controls(w, own, {}, 1 / 30));
  const keys = { go: 1 };
  assert(pilot.active && pilot.controls(w, own, keys, 1 / 30) === keys && !pilot.active && messages.at(-1) === 'manual');
  console.log('PASS people on the way and taking over');
}
{
  // No place left: the kerb in front of the house.
  const s = scene(2), { lawn, bay } = s.yard;
  s.w.cars.push(vehicle('bay', 'suv', bay.x, bay.z, PI / 2));
  for (let x = lawn.x - 6.5; x < lawn.x + 9; x += 5.5) for (const z of [-3.6, 0, 3.6]) s.w.cars.push(vehicle('f' + x + z, 'suv', x, lawn.z + z, 0));
  s.w.cars.push(vehicle('drive', 'suv', bay.x, bay.z + 14, PI / 2));
  const { c, message } = trip(s);
  assert.equal(message, 'arrived');
  assert(abs(c.z - s.yard.street) < 9 && abs(c.x - s.yard.x) < 9 && !c.damage, `kerb ${c.x - s.yard.x} ${c.z - s.yard.street}`);
  console.log('PASS a full garden');
}
{
  // Off again from the garden, and with the traffic of the city around.
  const s = scene(0);
  s.w.cars.push(vehicle('bay', 'suv', s.yard.bay.x, s.yard.bay.z, PI / 2));
  const { c } = trip(s);
  const away = { x: s.yard.x - 300, z: s.yard.street, floor: 'G' };
  s.w.cars.splice(s.w.cars.indexOf(c), 1);
  const off = trip({ ...s, target: away }, { from: { x: c.x, y: c.y, z: c.z, a: c.a } });
  assert(off.message === 'arrived' && dist(off.c, away) < 10 && !off.c.damage, 'leaves the garden');
  for (const way of [1, -1]) {
    const w = world(), p = join(w, 'local', 'Sol'), target = { ...garage(p), garage: true, floor: 'G' }, yard = homeYard(target);
    restoreCrowd(w);
    w.cars = w.cars.filter((o) => dist(o, yard.bay) > 7 && Math.hypot(o.x - yard.bay.x + way * 120, o.z - yard.street) > 25);
    w.cars.push(vehicle('bay', 'suv', yard.bay.x, yard.bay.z, PI / 2));
    const r = trip({ w, p, target, yard }, { way, crowd: true });
    assert.equal(r.message, 'inGarden', 'in traffic');
    parked({ w, yard }, r.c, 'in traffic');
  }
  console.log('PASS leaving the garden and arriving in traffic');
}
