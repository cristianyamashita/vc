import assert from 'node:assert/strict';
import {
  action,
  command,
  dt,
  join,
  leave,
  move,
  pose,
  restoreCrowd,
  step,
  world,
} from '../../../page/game/hydratation-city/core.js';
import { dist, flightBlocked, height, solid } from '../../../page/game/hydratation-city/world.js';
import { equipment } from '../../../page/game/hydratation-city/skating.js';
import {
  cabinAt,
  gates,
  hanger,
  liftRide,
  lifts,
  onPiste,
  runs,
  stations,
} from '../../../page/game/hydratation-city/yuki.js';
import { landmarks } from '../../../page/game/hydratation-city/roadside.js';

const w = world(),
  p = join(w, 'test', 'YUKI');
const place = (at) => Object.assign(p, pose(at.x, at.z));
assert.equal(command(w, p, 'skis'), 'busy');
assert.equal(command(w, p, 'takeLift'), 'busy');
for (const s of stations) {
  place(s);
  assert.equal(action(w, p), 'skiStation');
  for (const item of ['skis', 'snowboard']) {
    command(w, p, item);
    assert.equal(equipment(w, p), item);
    assert.equal(command(w, p, item), 'ok');
    assert(!equipment(w, p));
  }
}
for (const line of lifts) {
  for (const node of line.nodes) {
    for (const o of [node.mast, node.rack].filter(Boolean)) assert(solid(o.x, o.z, 0.34));
  }
  for (let s = 0; s < line.length; s += 0.5) {
    const q = cabinAt(line, s);
    assert(flightBlocked(q.x, q.y + hanger, q.z, 0.55));
    assert(q.y - height(q.x, q.z) > 0.17);
    for (const u of [-1.1, 1.1])
      for (const v of [-0.93, 0.93]) {
        const x = q.x + u * Math.cos(q.a) - v * Math.sin(q.a);
        const z = q.z + u * Math.sin(q.a) + v * Math.cos(q.a);
        assert(q.y - height(x, z) >= 0.15, 'cabin floor at ' + s);
      }
  }
  place(line.base);
  command(w, p, 'skis');
  assert.equal(command(w, p, 'takeLift'), 'ok');
  assert(!equipment(w, p));
  assert.equal(command(w, p, 'drone'), 'busy');
  assert.equal(command(w, p, 'snowboard'), 'busy');
  assert(!action(w, p));
  for (let i = 0; i < 3500 && liftRide(w, p); i++) {
    const at = { ...p };
    if (i < 10) step(w);
    else move(w, p, { turn: 1, go: -1 });
    if (i === 300) {
      const save = structuredClone(w);
      restoreCrowd(save);
      restoreCrowd(save);
      const rider = join(save, p.id, p.name);
      assert.equal(rider.y, p.y);
      assert.equal(liftRide(save, rider).s, liftRide(w, p).s);
      leave(save, rider);
      assert(!liftRide(save, rider));
      assert.equal(rider.y, height(rider.x, rider.z));
    }
    if (liftRide(w, p)) assert(dist(p, at) <= 15 * dt + 1e-6);
  }
  assert(!liftRide(w, p));
  assert(dist(p, line.top) <= 10);
  assert.equal(p.y, height(p.x, p.z));
  assert.equal(action(w, p), 'skiStation');
  assert.equal(command(w, p, 'takeLift'), 'busy');
  assert.equal(equipment(w, p), 'skis');
  command(w, p, 'skis');
}
for (const tree of landmarks.filter((o) => o.kind === 'tree')) assert(!onPiste(tree.x, tree.z));
for (const [i, path] of runs.entries()) {
  const grades = [];
  assert(gates[i].posts.every((o) => solid(o.x, o.z, 0.34)));
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1],
      b = path[k];
    let prev = height(a.x, a.z);
    const n = Math.ceil(dist(a, b));
    for (let j = 1; j <= n; j++) {
      const x = a.x + ((b.x - a.x) * j) / n,
        z = a.z + ((b.z - a.z) * j) / n;
      const y = height(x, z);
      const grade = ((prev - y) * n) / dist(a, b);
      assert(grade >= -1e-6 && grade < (i === 2 ? 0.68 : 0.45), [i, x, z, prev, y].join(' '));
      if (k === 1 && j > 65 && j < n - 25) grades.push(grade);
      assert(!solid(x, z, 0.34));
      prev = y;
    }
  }
  // Check the rollers on the long straight, away from the start and runout.
  assert(Math.max(...grades) - Math.min(...grades) > 0.1);
  assert(Math.max(...grades) > (i === 2 ? 0.55 : 0.3));
  for (const gear of ['skis', 'snowboard']) {
    const top = lifts[gear === 'skis' ? 0 : 1].top;
    place({ x: top.x, z: top.z + 8 });
    assert.equal(command(w, p, gear), 'chooseRun');
    assert.equal(command(w, p, 'run' + (i + 1)), 'ok');
    // Follow the centreline using only steering, a push at launch and the brake.
    let target = 1,
      max = 0;
    const end = path.at(-1);
    for (let j = 0; j < 6000; j++) {
      if (dist(p, end) < 6 && p.v < 0.01) break;
      while (target < path.length - 1 && dist(p, path[target]) < 18) target++;
      const b = path[target];
      const yaw = Math.atan2(b.z - p.z, b.x - p.x) - p.a;
      const brake = dist(p, end) < 3 + (p.v * p.v) / 15;
      move(
        w,
        p,
        { yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), go: j < 230 || p.v < 3 ? 1 : 0, brake },
        dt,
        [],
      );
      max = Math.max(max, p.v);
      assert.equal(p.y, height(p.x, p.z));
      if (j > 480) assert(onPiste(p.x, p.z), [gear, i, j, p.x, p.z].join(' '));
    }
    const board = gear === 'snowboard';
    assert(max > (i === 2 ? 28 : board ? 23 : 25) && max <= (board ? 29 : 32));
    assert(dist(p, end) < 6 && p.v < 0.01, [gear, i, p.x, p.z, p.v].join(' '));
    assert.equal(command(w, p, gear), 'ok');
  }
}
// Approach a padded mast at speed and verify the substeps never tunnel through.
const mast = lifts[1].nodes[7].mast;
place({ x: mast.x - 2, z: mast.z });
w.skating[p.lot] = 'skis';
p.v = 32;
assert.equal(command(w, p, 'skis'), 'skiStop');
for (let i = 0; i < 8; i++) move(w, p, {}, dt, []);
assert(p.x < mast.x - mast.w / 2);
assert.equal(p.v, 0);
assert.equal(command(w, p, 'skis'), 'ok');

// Two people cannot claim the same cabin. Other lines stay independent.
const guest = join(w, 'other', 'Test');
place({ x: lifts[0].base.x + 4, z: lifts[0].base.z });
Object.assign(guest, pose(p.x + 2, p.z));
assert.equal(command(w, p, 'takeLift'), 'ok');
assert.equal(command(w, guest, 'takeLift'), 'busy');
Object.assign(guest, pose(lifts[1].base.x + 4, lifts[1].base.z));
assert.equal(command(w, guest, 'takeLift'), 'ok');
for (let i = 0; i < 200; i++) move(w, p, {});
assert(flightBlocked(p.x, p.y + 1, p.z, 0.55, w.liftRides));
assert.equal(command(w, p, 'reset'), 'ok');
assert(!liftRide(w, p));
assert(liftRide(w, guest));
console.log('PASS YUKI lifts, saves, clearance, equipment, grades and all six descents');
