// The buildings of a resort are joined upstairs: the corridor of the main one
// runs on into each wing, for walkers, officers, bullets and the camera alike.
import assert from 'node:assert/strict';

const base = new URL('../../../page/game/hydratation-city/', import.meta.url);
const load = (name) => import(new URL(name, base));
const { join, vehicle, world } = await load('core.js');
const A = await load('addresses.js');
const { plan, passage } = await load('resort-rooms.js');
const { clearStep, radius, walk } = await load('contacts.js');
const { goTo } = await load('manhunt.js');
const { inSight } = await load('weapons.js');
const { dist } = await load('world.js');

const hotels = A.addresses.filter((a) => a.type === 'resort'), mains = hotels.filter((a) => a.b.use === 'lobby');
const at = (a, level, x, z) => ({ x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, y: A.floorY(level), floor: `I:${a.id}:${level}`, a: 0, v: 0 });
const corridor = -(plan.front + plan.hall) / 2;

assert.deepEqual(mains.map((a) => a.links.length), [2, 1], 'one opening for each wing');
for (const main of mains) {
  const wings = hotels.filter((a) => a !== main && a.b.resort === main.b.resort);
  assert.deepEqual(new Set(main.links.map((g) => g.to)), new Set(wings));
  for (const wing of wings) assert.deepEqual(wing.links.map((g) => g.to), [main]);
  for (const a of [main, ...wings]) assert(a.levels >= 4 && A.visit(`I:${a.id}:1`).lift, 'each building keeps its own elevator');
  // Neither the lobby nor the highest floor has a neighbour.
  assert.equal(A.visit(`I:${main.id}:0`).gates.length, 0);
  assert.equal(A.visit(`I:${main.id}:${main.levels - 1}`).gates.length, 0);
}
console.log('PASS each wing meets the main building, and each one has its elevator');

// From the middle of the main corridor to the far end of the one of the wing
// and back, one small step at a time, on every floor they share.
for (const main of mains) for (const { to: wing, end } of main.links) for (const level of [1, 2, 3]) {
  const w = world(1), p = join(w, 'a', 'A');
  w.people = [];
  const gate = wing.links[0].at, turn = at(wing, level, gate, corridor), far = -Math.sign(gate) * (plan.width / 2 - 1.2);
  Object.assign(p, at(main, level, end * 9, corridor));
  const seen = new Set();
  const lead = (goal) => {
    for (let n = 0; n < 4000 && dist(p, goal) > 0.08; n++) {
      const d = dist(p, goal), k = Math.min(0.08, d) / d;
      if (!walk(w, p, (goal.x - p.x) * k, (goal.z - p.z) * k, [p])) break;
      seen.add(p.floor);
    }
    assert(dist(p, goal) < 0.1, `${main.b.resort.id} ${wing.b.use} ${level}: stuck ${dist(p, goal).toFixed(1)} m away in ${p.floor}`);
  };
  lead(turn);
  assert.equal(p.floor, `I:${wing.id}:${level}`);
  lead(at(wing, level, far, corridor));
  lead(turn);
  lead(at(main, level, -end * 9, corridor));
  assert.equal(p.floor, `I:${main.id}:${level}`);
  assert.deepEqual([...seen].sort(), [`I:${main.id}:${level}`, `I:${wing.id}:${level}`].sort());
  assert.equal(p.y, A.floorY(level));

  // Only through the opening, with elbow room
  const room = A.visit(`I:${main.id}:${level}`), edge = plan.width / 2;
  for (const off of [-2.2, -1.4, -1, 1, 1.4, 2.2]) for (const u of [0.1, 0.4]) {
    const q = at(main, level, end * (edge + u), corridor + off);
    assert.equal(!!A.visitStep(room, { ...q }, q.x, q.z, radius), Math.abs(off) + radius <= passage.half, `${off}`);
  }
  // A shot along the corridor flies on into the wing, and one a little
  // higher ends at the wall over the opening.
  const inside = at(wing, level, gate, -4);
  for (const [height, open] of [[1.4, true], [2.8, false]]) {
    let free = true;
    for (let u = 0; u <= 6; u += 0.1) {
      const q = at(main, level, end * (edge - 1.5 + u), corridor);
      if (A.roomStops(room, q.x, q.y + height, q.z)) free = false;
    }
    assert.equal(free, open, 'at ' + height);
  }
  assert(inSight(w, at(main, level, end * 12, corridor), { ...inside, y: inside.y }, 40), 'they see one another');
  assert(!inSight(w, at(main, level, end * 12, corridor - 5), inside, 40), 'but not through the walls');
  // Two people do not walk through each other in the passage.
  const q = at(main, level, end * (edge + 0.2), corridor), next = at(wing, level, gate, -0.3);
  assert(!clearStep(w, { ...q, id: 'q' }, q.x, q.z, [next]), 'somebody is there');
  assert(clearStep(w, { ...q, id: 'q' }, q.x, q.z, []));
}
console.log('PASS on foot from corridor to corridor on every shared floor, both ways');

// Officers take the same way. Nobody has to go down to the street and up again.
for (const [from, to, level] of [[mains[0], mains[0].links[0].to, 2], [mains[0].links[0].to, mains[0].links[1].to, 1], [mains[1].links[0].to, mains[1], 4]]) {
  const w = world(1), p = join(w, 'a', 'A');
  w.people = [];
  const cop = { id: 9000, officer: true, ...at(from, 1, 8, corridor) };
  Object.assign(p, at(to, level, 8, corridor));
  const floors = new Set();
  let n = 0;
  for (; n < 30 * 90 && !(dist(cop, p) < 1.6 && cop.floor === p.floor); n++) {
    w.tick++;
    goTo(w, cop, p, [p, cop], 4.8);
    floors.add(cop.floor);
  }
  assert(n < 30 * 90, `the officer arrives (${cop.floor}, ${dist(cop, p).toFixed(1)} m)`);
  assert(!floors.has('G') && ![...floors].some((f) => f.endsWith(':0')), 'without leaving the building');
}
console.log('PASS an officer follows through the passages');
