import assert from 'node:assert/strict';
import { command, dt, join, move, world } from '../../../page/game/hydratation-city/core.js';
import { crown, onRungs } from '../../../page/game/hydratation-city/roofs.js';
import { companion } from '../../../page/game/hydratation-city/tutor.js';
import { buildings, dist } from '../../../page/game/hydratation-city/world.js';

const w = world(), p = join(w, 'local', 'Kai');
Object.assign(w, { cars: [], people: [] });
const { atan2, abs } = Math;
function check(ladders, wait) {
  const noa = companion(), first = ladders[0];
  function approach(l, gap) {
    Object.assign(p, { x: l.x + l.nx * gap, z: l.z + l.nz * gap, y: l.foot, floor: 'G', a: atan2(-l.nz, -l.nx), v: 0 });
  }
  approach(first, wait ? 6 : 0.5);
  noa.step(w, p, dt);
  assert.equal(noa.way, 'foot');
  const start = [noa.x, noa.y, noa.z], seen = new Set();
  function tick(waiting) {
    w.tick++;
    const before = { ...noa };
    noa.step(w, p, dt, p.a, waiting);
    if (waiting) assert.deepEqual([noa.x, noa.y, noa.z], start);
    if (noa.climb && onRungs(noa)) seen.add(noa.climb.on);
    assert(Math.hypot(dist(before, noa), before.y - noa.y) < 0.5);
  }
  if (wait) for (let i = 60; i >= 5; i--) {
    approach(first, i / 10);
    tick(true);
  }
  const expected = [];
  for (const l of ladders) {
    approach(l, 0.5);
    assert.equal(command(w, p, 'use'), 'climbUp');
    expected.push(p.climb.on);
    for (let i = 0; p.climb && i < 2000; i++) {
      move(w, p, { go: 1, run: true });
      tick(wait);
      if (!wait && !l.stage && p.y > l.foot + 3 && p.y < l.top - 1) assert(noa.climb);
    }
    assert(!p.climb);
  }
  for (let i = 0; i < 2200; i++) tick(false);
  assert.deepEqual([...seen], expected);
  assert(!noa.climb && abs(noa.y - p.y) < 0.6 && dist(noa, p) < 3, JSON.stringify([p.y, noa.y, dist(noa, p), noa.climb]));
}
const plans = buildings.map(b => crown(b).ladders);
for (const flights of [plans.find(ls => ls[0].kind === 'pipe'), plans.find(ls => ls.length > 1)]) {
  for (const wait of [false, true]) check(flights, wait);
}
// A pause on the rungs keeps the gap. Reversing takes both back down.
{
  const [l] = plans.find(ls => ls[0].top - ls[0].foot > 15);
  const noa = companion();
  Object.assign(p, { x: l.x, z: l.z, y: l.foot, a: atan2(-l.nz, -l.nx) });
  noa.step(w, p, dt);
  assert.equal(command(w, p, 'use'), 'climbUp');
  function advance(go, waiting = false) {
    w.tick++;
    if (p.climb) move(w, p, { go });
    noa.step(w, p, dt, p.a, waiting);
  }
  for (let i = 0; i < 60; i++) advance(1);
  assert(noa.climb);
  const held = noa.y;
  for (let i = 0; i < 35; i++) advance(1, true);
  assert.equal(noa.y, held);
  for (let i = 0; i < 60; i++) advance(0);
  assert(noa.y > held && p.y - noa.y > 1.7);
  for (let i = 0; i < 240; i++) advance(-1);
  assert(!noa.climb && abs(noa.y - l.foot) < 0.5);
}
console.log('PASS companion follows downpipes and successive ladders, immediately or after waiting');
