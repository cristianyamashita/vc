import assert from 'node:assert/strict';
import { join, vehicle, world, step, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import {
  signalColor,
  junctions,
  stopLine,
  paths,
  inner,
  outer,
  regional,
  point,
  nearby,
  buildings,
  height,
  floor,
  home,
  piers,
  dist,
} from '../../../page/game/hydratation-city/world.js';

for (const group of new Set(junctions.map((j) => j.group))) {
  for (let tick = 0; tick < 630; tick++) {
    assert(signalColor(tick, group, true) === 'red' || signalColor(tick, group, false) === 'red');
  }
}
for (const { x, z, group } of junctions) {
  if (Math.abs(x) > 500 || Math.abs(z) > 200) continue;
  for (const dir of [1, -1]) {
    const w = world();
    // Run a straight approach in each direction without a bend before the light.
    w.tick = (396 - group * 210 + 630) % 630;
    const car = vehicle('driver', 'car', x - dir * 52, z - dir * 2.6, dir === 1 ? 0 : Math.PI);
    car.ai = true;
    car.v = 12;
    car.next = dir === 1 ? 1 : 3;
    car.north = dir < 0;

    w.cars = [car];
    w.people = [];
    for (let i = 0; i < 230; i++) {
      step(w);
      assert((x - car.x) * dir > stopLine + 2.39);
    }
    assert.equal(car.v, 0);
    for (let i = 0; i < 146; i++) step(w);
    assert((car.x - x) * dir > 0);
  }
}
for (const loop of [inner, outer, regional]) {
  let left = 0,
    right = 0;
  for (let s = 0; s < loop.len; s += 20) {
    const d = Math.sin(point(loop, s + 20).a - point(loop, s).a);
    if (d > 0.01) right++;
    if (d < -0.01) left++;
  }
  assert(right > 5 && left > 5);
}
for (const p of paths)
  for (const a of p.pts) {
    for (const b of buildings) {
      const clearance = Math.hypot(
        Math.max(0, Math.abs(a.x - b.x) - b.w / 2),
        Math.max(0, Math.abs(a.z - b.z) - b.d / 2),
      );
      if (a.y <= b.y + b.h + 2)
        assert(clearance > p.width / 2 + 1, 'Building beside ' + p.id + ' at ' + b.x + ',' + b.z);
    }
  }
for (const { x, z, y } of piers) assert(nearby(x, z).some((p) => Math.abs(p.y - y) < 0.25));
for (let lot = 0; lot < 42; lot++) {
  const { x, z } = home(lot);
  assert.equal(height(x, z), height(x + 13, z + 15));
}
for (const direction of [true, false]) {
  let up = 0,
    down = 0;
  for (let i = -1600; i < 1600; i++) {
    const y = (u) => (direction ? height(u, 0) : height(-400, u));
    const slope = y(i + 1) - y(i);
    assert(Math.abs(slope) < 0.11);
    if (slope > 0.025) up++;
    if (slope < -0.025) down++;
  }
  assert(up > 200 && down > 200);
}
const w = world();
const p = join(w, 'owner', 'Test');
const saved = vehicle('owned', 'sport', -1400, 1100);
Object.assign(saved, { owner: p.id, driver: p.id, y: 24, floor: 'II' });
w.cars.push(saved);
restoreCrowd(w);
assert(nearby(saved.x, saved.z).some((h) => h.id === 'II' && h.y === saved.y));
assert.equal(dist(p, saved), 0);
assert.equal(p.y, saved.y);
assert.equal(saved.owner, p.id);
console.log(
  'PASS',
  junctions.length,
  'signals, staggered phases, urban hills, reverse curves, structure clearances and moving a saved car to its new deck',
);

// Sweep the full width, including the high northern hairpins, both river
// crossings and the closing seam. Enter from ground as a player would.
let maxGrade = 0,
  crossfall = 0,
  minClearance = Infinity;
const half = regional.width / 2;
for (const [i, b] of regional.pts.entries()) {
  if (i === 0) continue;
  const a = regional.pts[i - 1];
  maxGrade = Math.max(maxGrade, Math.abs(b.y - a.y) / (b.s - a.s));
}
assert(maxGrade > 0.05 && maxGrade <= 0.080001);
// Conservative upper bound for the terrain triangles under the asphalt.
// Outside the city the mesh spacing is 25 m and the soil is lowered by
// 35 cm. The cut along the river can only increase the clearance.
function meshHeight(x, z) {
  const a = Math.floor(x / 25) * 25,
    b = Math.floor(z / 25) * 25;
  const u = (x - a) / 25,
    v = (z - b) / 25;
  const B = height(a + 25, b),
    C = height(a, b + 25);
  return (
    (u + v <= 1
      ? height(a, b) * (1 - u - v) + B * u + C * v
      : height(a + 25, b + 25) * (u + v - 1) + B * (1 - v) + C * (1 - u)) - 0.35
  );
}
for (let s = 0; s < regional.len; s += 2) {
  const { x, z, a, y } = point(regional, s);
  for (const side of [-half, -7, 0, 7, half]) {
    const X = x - Math.sin(a) * side,
      Z = z + Math.cos(a) * side;
    const hit = floor({ floor: 'G', y }, X, Z, true);
    assert.equal(hit?.id, 'R', 'Missing regional road at ' + s + ' m, offset ' + side);
    crossfall = Math.max(crossfall, Math.abs(hit.y - y), Math.abs(height(X, Z) - y));
    minClearance = Math.min(minClearance, y - meshHeight(X, Z));
  }
}
assert(crossfall < 1e-6);
assert(minClearance > 0.1);
for (const side of [-1, 1])
  for (let x = 1600; x <= 3900; x += 2) {
    assert(Math.abs(height(side * x, -15) - height(side * x, 15)) < 0.001);
  }
console.log(
  'PASS regional lanes and both approaches, peak grade',
  (maxGrade * 100).toFixed(1) + '%',
  'transverse error',
  crossfall.toFixed(6),
  'm, clearance',
  minClearance.toFixed(3),
  'm',
);
