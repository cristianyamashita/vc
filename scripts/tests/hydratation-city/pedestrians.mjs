import assert from 'node:assert/strict';
import { dt, pose, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { radius } from '../../../page/game/hydratation-city/contacts.js';
import { bank, dist } from '../../../page/game/hydratation-city/world.js';

function advance(w, seconds) {
  const previous = structuredClone(w.people);
  for (let tick = 0; tick < seconds / dt; tick++) {
    step(w);
    for (const [i, p] of w.people.entries()) {
      assert(dist(p, previous[i]) <= 2.6 * dt + 1e-8, 'no jumps when sidestepping');
      for (let j = 0; j < i; j++) assert(dist(p, w.people[j]) >= 2 * radius, 'no overlap');
      previous[i].x = p.x;
      previous[i].z = p.z;
    }
  }
}

{
  // Two faster walkers used to cut inside the bend on their way to the zebra,
  // locking both directions even with no vehicles on the road.
  const w = world();
  w.cars = [];
  w.people = w.people.filter((p) => p.id < 16 && p.id % 2);
  advance(w, 60);
  const x = w.people.map((p) => p.x);
  advance(w, 10);
  for (const [i, p] of w.people.entries()) assert(Math.abs(p.x - x[i]) > 8, 'keep moving past the bend');
}

for (const reverse of [false, true]) {
  // Positions from a blocked save. Two westbound walkers are wedged against
  // the front of a six-person eastbound queue on the south sidewalk.
  const w = world();
  w.cars = [];
  w.people = [
    [1, -212.535, 14.127],
    [3, -211.856, 14.173],
    [5, -211.188, 13.95, Math.PI],
    [7, -213.121, 13.767],
    [9, -213.685, 13.347],
    [11, -214.286, 13.023],
    [13, -214.885, 12.684],
    [15, -211.384, 14.68, Math.PI],
  ].map(([id, x, z, a]) => ({ ...pose(x, z, a), id }));
  if (reverse) w.people.reverse();
  restoreCrowd(w);
  advance(w, 10);
  for (const p of w.people.filter((o) => o.id < 16))
    assert(p.id === 5 || p.id === 15 ? p.x < -220 : p.x > -207, 'both directions clear the queue');
}

for (const route of ['shops', 'quay']) {
  const w = world();
  w.cars = [];
  const quay = route === 'quay';
  const pair = [1, -1].map((direction, i) => {
    const along = (quay ? 100 : 300) - direction * 0.35;
    const angle = (quay ? Math.PI / 2 : 0) + i * Math.PI;
    const start = quay ? pose(bank(100, 1) + 4, along, angle) : pose(along, 14, angle);
    return { ...start, id: (quay ? 17 : 25) + i * 2, route };
  });
  w.people = pair;
  advance(w, 4);
  const [a, b] = pair;
  assert(quay ? a.z > b.z + 6 : a.x > b.x + 6, 'pass without turning back');
  assert(
    quay ? a.x < bank(a.z, 1) + 4 && b.x > bank(b.z, 1) + 4 : a.z > 14 && b.z < 14,
    'each keeps right relative to their heading',
  );
}
console.log('PASS two-way foot traffic at the zebra, in saved queues, by the shops and along the river');
