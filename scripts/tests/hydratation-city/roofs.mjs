// Up the downpipes and ladders to every roof, what one can do up there, and the
// ways down again.
import assert from 'node:assert/strict';
import { action, command, join, restoreCrowd, step, teleportKey, world } from '../../../page/game/hydratation-city/core.js';
import { crown, ladderAt, onRungs, screenHeight, sheds, upHigh } from '../../../page/game/hydratation-city/roofs.js';
import { towerOf } from '../../../page/game/hydratation-city/towers.js';
import { maxPitch, sightHeight } from '../../../page/game/hydratation-city/weapons.js';
import { callPolice } from './on-call.mjs';
import { barber, buildings, dist, height, policeStation, solid } from '../../../page/game/hydratation-city/world.js';

const { abs, atan2, floor, hypot, min } = Math;
const near = (a, b, by) => assert(abs(a - b) <= by, a + ' and ' + b);
const kinds = {};
for (const b of buildings) (kinds[towerOf.get(b)?.kind ?? b.kind ?? b.style] ??= []).push(b);
// The shops, halls, kiosks, clubs and beach houses.
for (const b of sheds) (kinds[(b.wide ? 'beach house ' : b.open ? 'open shop ' : 'hall ') + (b.to - b.y).toFixed(1)] ??= []).push(b);
{
  let pipes = 0, steel = 0, tallest = 0;
  for (const b of [...buildings, ...sheds]) {
    const { ladders } = crown(b), [l] = ladders;
    assert(l, 'no way up at ' + [b.x, b.z]);
    assert(abs(l.foot - height(l.x, l.z)) < 0.01 && !solid(l.x, l.z, 0.3), 'a free place at its foot');
    for (const [i, q] of ladders.entries()) {
      assert(q.top > q.foot + 0.5 && dist(q, q.land) < 3.5 && abs(hypot(q.nx, q.nz) - 1) < 1e-9);
      if (i) assert(abs(q.foot - ladders[i - 1].top) < 2.4, 'one flight after the other');
    }
    if (l.kind === 'pipe') pipes++;
    else steel++;
    tallest = Math.max(tallest, ladders.at(-1).top - l.foot);
  }
  assert(pipes > 2000 && steel > 150 && tallest > 60);
  console.log('PASS', pipes, 'downpipes and', steel, 'ladders, up to', tallest.toFixed(0), 'm');
}
function scene(b) {
  const w = world(), p = join(w, 'local', 'Kai'), [l] = crown(b).ladders;
  delete w.force;
  Object.assign(w, { cars: [], people: [] });
  p.owned.push('sniper', 'pistol', 'machineGun', 'revolver');
  Object.assign(p, { x: l.x + l.nx * 0.5, z: l.z + l.nz * 0.5, y: l.foot, floor: 'G', a: atan2(-l.nz, -l.nx), v: 0 });
  return { w, p, l, ladders: crown(b).ladders };
}
const run = (w, n, input = {}) => {
  for (let i = 0; i < n; i++) step(w, { local: typeof input === 'function' ? input(i) : input });
};
const face = (p, q) => (p.a = atan2(q.z - p.z, q.x - p.x));
function climb(w, p, l, input = { go: 1 }) {
  assert.equal(command(w, p, 'use'), 'climbUp');
  let before = { x: p.x, y: p.y, z: p.z }, rungs = 0, i = 0;
  for (; p.climb && i < 3000; i++) {
    run(w, 1, input);
    assert(hypot(p.x - before.x, p.y - before.y, p.z - before.z) < 0.5, 'hand over hand');
    if (onRungs(p)) rungs++;
    before = { x: p.x, y: p.y, z: p.z };
  }
  assert(!p.climb && rungs > 3);
  return i / 30;
}
let tries = 0, hits = 0;
for (const [kind, list] of Object.entries(kinds)) {
  const times = [];
  for (let k = 0; k < min(3, list.length); k++) {
    const b = list[floor(((k + 0.5) * list.length) / min(3, list.length))], { w, p, ladders } = scene(b);
    let long = 0;
    for (const l of ladders) {
      if (l.stage) {
        for (let i = 0; i < 260 && !(dist(p, l) < 0.7 && abs(p.y - l.foot) < 0.7); i++) {
          face(p, l);
          run(w, 1, { go: 1 });
        }
        // The next flight may start around a corner.
        if (dist(p, l) > 0.7) Object.assign(p, { x: l.x + l.nx * 0.3, z: l.z + l.nz * 0.3, y: l.foot });
        p.a = atan2(-l.nz, -l.nx);
      }
      assert.equal(action(w, p), 'climbUp', kind);
      long += climb(w, p, l, { go: 1, run: +(k === 1) });
      assert(abs(p.y - l.top) < 0.4, kind + ' ' + (p.y - l.top));
    }
    times.push(long.toFixed(0));
    const l = ladders.at(-1);
    assert(upHigh(p));
    run(w, 40);
    assert(abs(p.y - l.top) < 0.4, 'the roof holds');
    // From the edge, somebody in the street is a target, with every weapon.
    const far = 26 + 1.4 * (l.top - ladders[0].foot), aim = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1].map((turn) => {
      const a = atan2(l.nz, l.nx) + turn;
      return { x: p.x + Math.cos(a) * far, z: p.z + Math.sin(a) * far };
    });
    let hit = false;
    for (const q of aim) {
      if (solid(q.x, q.z, 0.4)) continue;
      const target = { ...q, y: height(q.x, q.z), a: 0, v: 0, floor: 'G', id: 77 };
      w.people = [target];
      face(p, target);
      p.weapon = 'sniper';
      const pitch = atan2(target.y + 1.1 - (p.y + sightHeight), far);
      p.readyAt = 0;
      run(w, 1, { brake: -1, lift: pitch / maxPitch });
      if ((hit = !!(target.damage || target.fall))) break;
    }
    tries++;
    if (hit) hits++;
    delete p.weapon;
    delete p.pursuit;
    w.people = [];
    // Down again from the top.
    Object.assign(p, { x: l.land.x, z: l.land.z, y: l.top, v: 0, a: atan2(l.nz, l.nx) });
    w.jumps = {};
    assert.equal(action(w, p), 'climbDown', kind);
    command(w, p, 'use');
    run(w, 30);
    assert.equal(action(w, p), 'slideDown', kind);
    command(w, p, 'use');
    for (let i = 0; i < 900 && p.climb; i++) run(w, 1);
    assert(!p.climb && abs(p.y - l.foot) < 0.5 && !p.damage && !p.fall, 'slides down unhurt');
  }
  console.log('PASS', kind, 'up in', times.join(', '), 's');
}
assert(hits > tries * 0.8, hits + ' of ' + tries);
console.log('PASS a clear shot down to the street from', hits, 'of', tries, 'roofs');
{
  // A roof overhead changes nothing for whoever walks into the shop.
  for (const b of sheds.filter((b) => b.open)) {
    const w = world(), p = join(w, 'local', 'Kai');
    delete w.force;
    Object.assign(w, { cars: [], people: [] });
    let free = 0;
    for (let i = 0; i < 40; i++) {
      const x = b.x + b.w * (((i * 0.37) % 1) - 0.5) * 0.8, z = b.z + b.d * (((i * 0.71) % 1) - 0.5) * 0.8;
      if (solid(x, z, 0.4)) continue;
      Object.assign(p, { x, z, y: height(x, z), floor: 'G', a: i, v: 0 });
      w.jumps = {};
      run(w, 8, { go: 1 });
      assert(abs(p.y - height(p.x, p.z)) < 0.5 && !upHigh(p), 'still on the floor');
      if (dist(p, { x, z }) > 0.2) free++;
    }
    assert(free > 4, 'can walk in ' + [b.x, b.z]);
  }
  console.log('PASS walking inside the shops with a roof');
}
{
  // A teleport in the middle of a jump, on the rungs or on a roof is no fall.
  for (const how of ['jump', 'rungs', 'roof', 'falling']) {
    const { w, p, l } = scene(kinds.town[2]);
    if (how === 'jump') run(w, 6, { jump: 1 });
    else command(w, p, 'use');
    if (how === 'rungs') run(w, 60, { go: 1 });
    if (how === 'roof' || how === 'falling') run(w, 300, { go: 1 });
    if (how === 'falling') (p.y += 14), (w.jumps[p.lot] = { vy: 0, at: w.tick, base: l.foot });
    if (how !== 'jump') assert(p.y > l.foot + 2, how);
    run(w, 1);
    if (how === 'falling') assert(p.y > l.top + 13 && w.jumps[p.lot]);
    assert.equal(command(w, p, teleportKey(barber)), 'teleported', how);
    run(w, 60, { go: 1 });
    assert(!p.fall && !p.damage && !p.climb && !p.hospitalUntil && dist(p, barber) < 60, how + ' ' + JSON.stringify([p.fall, p.damage, p.climb, p.x, p.z]));
    near(p.y, height(p.x, p.z), 0.3);
  }
  console.log('PASS teleports from a jump, a ladder and a roof');
}
{
  // A game saved on the rungs or on a roof goes on there.
  const { w, p, l } = scene(kinds.compact[5]);
  command(w, p, 'use');
  run(w, 24, { go: 1 });
  const middle = JSON.parse(JSON.stringify(w));
  restoreCrowd(middle);
  assert(abs(middle.players.local.y - p.y) < 0.05 && middle.players.local.climb);
  for (const v of [w, middle]) run(v, 200, () => ({ go: +!!v.players.local.climb }));
  assert(upHigh(p) && upHigh(middle.players.local));
  const above = JSON.parse(JSON.stringify(w));
  restoreCrowd(above);
  assert(abs(above.players.local.y - p.y) < 0.05, 'still on the roof');
  // Weapons are put away on the rungs, and Space lets go of them.
  Object.assign(p, { x: l.x + l.nx * 0.5, z: l.z + l.nz * 0.5, y: l.foot, a: atan2(-l.nz, -l.nx), v: 0, weapon: 'pistol' });
  w.jumps = {};
  assert(ladderAt(p));
  assert.equal(command(w, p, 'use'), 'climbUp');
  assert(!p.weapon && command(w, p, 'draw-pistol') !== 'armed');
  run(w, 20, { go: 1 });
  run(w, 1, { jump: 1 });
  assert(!p.climb);
  run(w, 60);
  assert(abs(p.y - height(p.x, p.z)) < 0.05 && !p.fall);
  console.log('PASS saves on the rungs and on the roof, no weapon while climbing, and letting go');
}
{
  // The drop: from a low roof nothing happens, from a high one it hurts.
  const outcome = {};
  for (const kind of ['compact', 'town', 'mansard']) {
    const { w, p, ladders } = scene(kinds[kind][3]), l = ladders.at(-1);
    Object.assign(p, { x: l.land.x, z: l.land.z, y: l.top, a: atan2(l.nz, l.nx) });
    const drop = l.top - ladders[0].foot;
    for (let i = 0; i < 300 && !(p.y < ladders[0].foot + 1 && !w.jumps[p.lot]) && !p.fall; i++) run(w, 1, { go: 1, run: 1 });
    run(w, 3);
    outcome[kind] = [drop.toFixed(1), !!p.damage || !!p.fall];
    assert.equal(!!p.damage || !!p.fall, drop > 5, kind + ' ' + drop);
  }
  console.log('PASS jumping off', JSON.stringify(outcome));
}
{
  // Up there against the police: they shoot from the street and come up.
  const { w, p, l } = scene(kinds.villa[2]);
  Object.assign(p, { x: l.land.x - l.nx * 0.4, z: l.land.z - l.nz * 0.4, y: l.top, weapon: 'machineGun' });
  w.force = undefined;
  restoreCrowd(w);
  w.cars = [];
  w.people = [];
  const car = callPolice(w, p, { x: p.x - 60, z: Math.round(p.z / 600) * 600 });
  let shotAt = 0, climbing = 0, fell = 0;
  const wounded = new Set();
  for (let i = 0; i < 5400 && fell < 2; i++) {
    p.damage = 0;
    delete p.fall;
    const cops = w.people.filter((n) => n.unit === car.id && !n.fall);
    shotAt += (w.shots ?? []).filter((s) => s.tick === w.tick && cops.some((n) => n.id === s.by)).length;
    const onLadder = cops.find((n) => n.climb && n.y > l.foot + 1);
    // The first one is hit on the way up, the second one after the shoot-out.
    const target = fell ? shotAt > 4 && cops[0] : onLadder;
    if (onLadder) climbing++;
    if (target && !wounded.has(target.id)) {
      wounded.add(target.id);
      target.fall = { tick: w.tick, a: 0, fatal: true, by: p.id };
      fell++;
    }
    run(w, 1);
    for (const n of w.people) if (n.fall?.fatal && w.tick - n.fall.tick > 60) assert(abs(n.y - height(n.x, n.z)) < 0.3 || upHigh(n), 'not left hanging');
  }
  assert(shotAt > 0 && fell === 2, JSON.stringify({ shotAt, climbing, fell }));
  console.log('PASS officers below and on the ladder', JSON.stringify({ shotAt, climbing }));
}
{
  // Neither hanging from the ladder nor standing at the top of it keeps them away.
  for (const place of ['rungs', 'top']) {
    const { w, p, l } = scene(kinds.flats[2]);
    p.cash = 400;
    if (place === 'top') Object.assign(p, { x: l.land.x, z: l.land.z, y: l.top });
    else {
      command(w, p, 'use');
      run(w, 60, { go: 1 });
      assert(p.climb && p.y > l.foot + 2);
    }
    w.force = undefined;
    restoreCrowd(w);
    w.cars = [];
    w.people = [];
    callPolice(w, p, { x: p.x - 60, z: Math.round(p.z / 600) * 600 });
    for (let i = 0; i < 2700 && !p.arrest; i++) run(w, 1);
    assert(p.arrest?.stage, 'arrested on the ' + place);
    for (let i = 0; i < 1500 && p.arrest.stage; i++) run(w, 1);
    assert(!p.climb && dist(p, policeStation) < 2 && p.cash === 400 && p.bill.total === 150);
  }
  console.log('PASS arrests on the rungs and at the top of a ladder');
}
assert(screenHeight < 1.3);
