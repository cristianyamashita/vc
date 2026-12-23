// The paving beside the shops of the avenue: where it is, what stands on it and
// that people and cars get through.
import assert from 'node:assert/strict';
import { bays, outside } from '../../../page/game/hydratation-city/addresses.js';
import { benches } from '../../../page/game/hydratation-city/gestures.js';
import { pavement } from '../../../page/game/hydratation-city/handling.js';
import { plazas, plazaAt, plazaLamps, plazaSeats, plazaTrees } from '../../../page/game/hydratation-city/plazas.js';
import { blockProps, landmarks, visitProps } from '../../../page/game/hydratation-city/roadside.js';
import { nearby, onAccess, onLocalStreet, river, solid, street } from '../../../page/game/hydratation-city/world.js';
import { move, pose, world, join } from '../../../page/game/hydratation-city/core.js';

const { abs } = Math;
// Every shop on a side wall opens onto paving, unless it is on the pavement already.
let doors = 0;
for (const b of bays) {
  if (!b.side || b.alley) continue;
  for (const off of [0.3, 2, 3.9]) assert.ok(pavement(b.x + b.side * off, b.z), `${b.x} ${b.z} ${off} m from the wall`);
  doors++;
}
// Nothing solid was already there: no wall, road, ramp or water.
for (const o of plazas) {
  assert.ok(o.w > 0.4 && o.d > 20 && o.w <= 19, 'size ' + JSON.stringify(o));
  for (let x = o.x - o.w / 2 + 0.3; x < o.x + o.w / 2 - 0.2; x += 1.1)
    for (let z = o.z - o.d / 2 + 0.3; z < o.z + o.d / 2 - 0.2; z += 1.1) {
      assert.ok(!solid(x, z, 0.1) && !river(x, z), `wall or water at ${x} ${z}`);
      assert.ok(!nearby(x, z).length && !onAccess(x, z) && !onLocalStreet(x, z, 4), `road at ${x} ${z}`);
      assert.ok(street(x) >= 15 - 0.3 || abs(z) > 20, `street at ${x} ${z}`);
    }
  for (const q of plazas) {
    const apart = q === o || abs(q.x - o.x) >= (q.w + o.w) / 2 - 1e-6 || abs(q.z - o.z) >= (q.d + o.d) / 2 - 1e-6;
    assert.ok(apart, 'two layers of paving at ' + o.x);
  }
  // The planting of the city keeps off the slabs.
  for (let i = Math.floor((o.x - o.w / 2) / 100); i <= Math.floor((o.x + o.w / 2) / 100); i++)
    for (let j = Math.floor((o.z - o.d / 2) / 100); j <= Math.floor((o.z + o.d / 2) / 100); j++)
      for (const q of blockProps(i, j))
        if (q.kind === 'bush' || q.garden) assert.ok(plazaAt(q.x, q.z) !== o, `${q.kind} on the paving at ${q.x} ${q.z}`);
}
console.log('PASS', plazas.length, 'paved areas,', doors, 'fronts on the sides');

// Trees and lamps are solid, benches can be used, and none is in front of a door
// or inside what the shops put outside.
const things = [...new Set(bays.map((b) => b.b))].flatMap(outside);
for (const o of [...plazaTrees, ...plazaLamps]) {
  assert.ok(landmarks.some((q) => q.x === o.x && q.z === o.z && q.r > 0), 'not solid');
  assert.ok(visitProps(o.x, o.z, (q) => q.x === o.x && q.z === o.z));
}
for (const s of plazaSeats) assert.ok(benches.some((q) => q.x === s.x && q.z === s.z && q.places.length === 3));
for (const o of [...plazaTrees, ...plazaLamps, ...plazaSeats]) {
  assert.ok(plazaAt(o.x, o.z, -0.8), 'on the edge');
  for (const b of bays) if (b.side) assert.ok(abs(o.x - b.x) > 3.4 || abs(o.z - b.z) > b.width / 2 + 1 || (o.x - b.x) * b.side < 0, `in front of ${b.x} ${b.z}`);
  for (const q of things) assert.ok(abs(q.x - o.x) > q.w / 2 + 0.5 || abs(q.z - o.z) > q.d / 2 + 0.5, `on ${q.kind} at ${o.x} ${o.z}`);
}
console.log('PASS', plazaTrees.length, 'trees,', plazaLamps.length, 'lamps,', plazaSeats.length, 'benches');

// Somebody walks from the avenue to the back of every promenade.
const w = world(), p = join(w, 'local', 'Walker');
let walked = 0;
for (const o of plazas) {
  if (o.w < 2) continue;
  const s = Math.sign(o.z), x = o.open ? o.x : o.x + (o.w > 8 ? o.w / 4 : 0);
  Object.assign(p, { x, z: s * (abs(o.z) - o.d / 2 - 1), floor: 'G', car: null, hp: 100, a: (s * Math.PI) / 2 });
  Object.assign(p, pose(p.x, p.z, p.a));
  const goal = o.z + s * (o.d / 2 - 1);
  let n = 0;
  for (; n < 900 && (goal - p.z) * s > 0; n++) move(w, p, { go: 1 });
  walked += (goal - p.z) * s <= 0;
}
assert.equal(walked, plazas.filter((o) => o.w >= 2).length);
console.log('PASS', walked, 'walks');
// The tables of the shops are not in the way of the next door either.
for (const b of bays) {
  if (!b.side || b.alley || typeof b.shop === 'string' || !b.address) continue;
  const { x, z } = b.address;
  assert.ok(!things.some((q) => abs(q.x - (x + b.side * 0.9)) < q.w / 2 + 0.25 && abs(q.z - z) < q.d / 2 + 0.25), `thing in the door ${x} ${z}`);
}
console.log('PASS doors');
