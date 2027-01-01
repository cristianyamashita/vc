// The lookout tower: in from the street, up by elevator, both ladders and a fence
// at the top that nobody gets over.
import assert from 'node:assert/strict';
import { action, command, join, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { deck, gates, inBoutique, inLookout, landing, sky, skyRideTime, stores, tip, tower, towerWalls } from '../../../page/game/hydratation-city/sky-tower.js';
import { flightBlocked, height, shotBlocked, solid } from '../../../page/game/hydratation-city/world.js';
import { goTo } from '../../../page/game/hydratation-city/manhunt.js';

const { abs, atan2, cos, hypot, sin, PI } = Math, { x: X, z: Z } = tower;
const scene = () => {
  const w = world(), p = join(w, 'local', 'Kai');
  delete w.force;
  Object.assign(w, { cars: [], people: [], aircraft: [] });
  return { w, p };
};
const run = (w, n, input = {}) => { for (let i = 0; i < n; i++) step(w, { local: input }); };
const far = (p) => hypot(p.x - X, p.z - Z);
function walkTo(w, p, x, z, most = 400) {
  for (let i = 0; i < most && hypot(p.x - x, p.z - z) > 0.2; i++) {
    p.a = atan2(z - p.z, x - p.x);
    run(w, 1, { go: 1 });
  }
  assert(hypot(p.x - x, p.z - z) < 0.4, `reaches ${x}, ${z} and not ${p.x}, ${p.z}`);
}
for (const key of ['liftUp', 'liftDown', 'mastUp', 'mastDown', 'skyMall', 'skyTip']) assert.equal(strings[key]?.filter(Boolean).length, 3, key);
for (const { u, v, nx, nz } of gates) {
  const { w, p } = scene();
  Object.assign(p, { x: X + u + nx * 4, z: Z + v + nz * 4, floor: 'G', y: 0, v: 0 });
  walkTo(w, p, X + u - nx * 3, Z + v - nz * 3);
}
// Every free place of the ground floor can be reached from the door.
{
  const cell = 0.25, seen = new Set(), queue = [[-56, 0]], free = (i, j) => !solid(X + i * cell, Z + j * cell, 0.34);
  for (const [i, j] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = i + a + ',' + (j + b);
    if (seen.has(k) || abs(i + a) > 57 || j + b < -72 || j + b > 46 || !free(i + a, j + b)) continue;
    seen.add(k);
    queue.push([i + a, j + b]);
  }
  for (const o of stores) assert([...seen].filter((k) => { const [i, j] = k.split(',').map((n) => n * cell); return abs(i - o.u) < o.w / 2 - 0.5 && (j - o.front) * (o.back - o.front) > 1 && abs(j - o.front) < abs(o.back - o.front); }).length > 60, o.id);
  assert(seen.has('0,0'), 'into the elevator');
}
console.log('PASS four entrances, every shop and the elevator');
{
  const { w, p } = scene();
  Object.assign(p, { x: X - 9.5, z: Z + 6, floor: 'G', y: 0, cash: 100 });
  assert(inBoutique(p));
  assert.equal(action(w, p), 'clothingStore');
  Object.assign(p, { x: X + 6.7, z: Z + 8.3 });
  assert.equal(action(w, p), 'snack');
  assert.equal(command(w, p, 'snack'), 'ateSnack');
  assert.equal(p.cash, 92);
}
console.log('PASS clothes and snacks');
{
  const { w, p } = scene();
  Object.assign(p, { ...landing(0), y: height(X, Z), a: 0, v: 0 });
  assert.equal(action(w, p), 'liftUp');
  assert.equal(command(w, p, 'use'), 'ok');
  let last = p.y;
  for (let i = 0; i < skyRideTime + 3 && w.elevators[p.lot]; i++) {
    run(w, 1, { go: 1, side: 1, jump: true });
    assert(p.y >= last - 1e-6 && p.y - last < 0.8 && !p.fall);
    last = p.y;
  }
  assert(!w.elevators[p.lot] && abs(p.y - deck.y) < 0.01);
  run(w, 30);
  walkTo(w, p, X - 4, Z);
  assert(inLookout(p) && abs(p.y - deck.y) < 0.01);
  assert(solidGlass(w, p), 'the glass holds');
  for (let i = 1; i <= 8; i++) walkTo(w, p, X - 5.8 * cos((i * PI) / 4), Z + 5.8 * sin((i * PI) / 4));
  for (const [x, z] of [[X - 4, Z - 4], [X, Z - 4], [X + 4, Z]]) walkTo(w, p, x, z);
  const [first, second] = sky.ladders;
  for (const l of [first, second]) {
    if (l === second) walkTo(w, p, l.x + 0.3, l.z);
    else walkTo(w, p, l.x - 0.3, l.z);
    p.a = atan2(-l.nz, -l.nx);
    assert.equal(action(w, p), 'climbUp');
    command(w, p, 'use');
    for (let i = 0; i < 1500 && p.climb; i++) run(w, 1, { go: 1 });
    assert(!p.climb && abs(p.y - l.top) < 0.05, 'up to ' + l.top + ' and not ' + p.y);
    run(w, 30);
    assert(abs(p.y - l.top) < 0.05);
    // Nobody gets over the fence, not even with a run and a jump.
    const r = l === first ? deck.r : tip.r;
    for (let i = 0; i < 16; i++) {
      p.a = (i * PI) / 8;
      for (let k = 0; k < 90; k++) {
        run(w, 1, { go: 1, run: 1, jump: k % 40 < 20 });
        assert(far(p) < r && p.y > l.top - 0.1, `stays at ${l.top}, not ${far(p)} ${p.y}`);
      }
      run(w, 40);
    }
  }
  assert(p.y > 103);
  assert(!shotBlocked(w, { x: X + 2.3, y: tip.y + 1.4, z: Z }), 'bars let a shot through');
  // And back to the street
  for (const l of [second, first]) {
    for (let i = 0; i < 200 && action(w, p) !== 'climbDown'; i++) { p.a = atan2(l.land.z - p.z, l.land.x - p.x); if (hypot(l.land.x - p.x, l.land.z - p.z) < 1.2) p.a += i % 3 - 1; run(w, 1, { go: 1 }); }
    if (l === first) { walkTo(w, p, l.land.x, l.land.z); }
    assert.equal(action(w, p), 'climbDown');
    command(w, p, 'use');
    for (let i = 0; i < 1500 && p.climb; i++) run(w, 1, { go: -1 });
    assert(!p.climb && abs(p.y - l.foot) < 0.1 && !p.damage && !p.fall, 'down to ' + l.foot + ' and not ' + p.y);
    if (l === second) walkTo(w, p, X + 2.6, Z + 1.6), walkTo(w, p, X + 4, Z + 2.5), walkTo(w, p, X + 6, Z + 1.5);
  }
  for (const [x, z] of [[X + 3, Z + 3], [X, Z + 4], [X - 3.5, Z + 3], [X - 3, Z]]) walkTo(w, p, x, z);
  assert.equal(action(w, p), 'liftDown');
  command(w, p, 'use');
  run(w, 100);
  // A game saved on the way wakes up at the door.
  const saved = JSON.parse(JSON.stringify(w)); restoreCrowd(saved); const q = Object.values(saved.players)[0];
  assert(q.y < 1 && !q.fall, 'nobody hangs in the shaft');
  run(w, skyRideTime);
  assert(p.y < 0.1 && !p.fall && !p.damage);
}
function solidGlass(w, p) {
  const { x, z } = p;
  p.a = PI;
  run(w, 150, { go: 1, run: 1, jump: true });
  const ok = far(p) < deck.glass && p.y > deck.y - 0.01;
  run(w, 40);
  walkTo(w, p, x, z);
  return ok;
}
console.log('PASS elevator, lookout, both ladders, the fences and the way down');
{
  assert(flightBlocked(X, deck.y + 2, Z + 8.2, 0.5) && flightBlocked(X, tip.y, Z, 0.5) && !flightBlocked(X + 20, 60, Z, 0.5));
  assert(shotBlocked({}, { x: X, y: deck.y - 1, z: Z + 4 }) && !shotBlocked({}, { x: X + 6, y: 40, z: Z }));
  assert(towerWalls.length > 40);
}
{
  // An officer takes the elevator too, and the ladder to the roof.
  const { w, p } = scene(), cop = { id: 901, officer: true, x: X - 20, z: Z, y: 0, a: 0, v: 0, floor: 'G' };
  Object.assign(p, { x: X + 5, z: Z + 3, y: deck.y, floor: 'G' });
  for (let i = 0; i < 2400 && !(abs(cop.y - p.y) < 1 && hypot(cop.x - p.x, cop.z - p.z) < 1.5); i++) w.tick++, goTo(w, cop, p, [p, cop], 4);
  assert(abs(cop.y - p.y) < 1 && hypot(cop.x - p.x, cop.z - p.z) < 1.5, 'up to the lookout: ' + [cop.x - X, cop.y, cop.z - Z]);
  Object.assign(p, { x: X - 20, z: Z, y: 0 });
  for (let i = 0; i < 2400 && !(cop.y < 1 && hypot(cop.x - p.x, cop.z - p.z) < 1.5); i++) w.tick++, goTo(w, cop, p, [p, cop], 4);
  assert(cop.y < 1 && hypot(cop.x - p.x, cop.z - p.z) < 1.5, 'and down again: ' + [cop.x - X, cop.y, cop.z - Z]);
}
console.log('PASS drones, shots and officers');
