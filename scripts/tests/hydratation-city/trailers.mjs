// The trailers: a level slab that reaches the land on every side, wheels and
// steps on it, and a home inside where every room and seat can be reached.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, restoreCrowd, step, world } = await import(root + 'core.js');
const { buildings, height, lowWalls, solid, terrain, wall } = await import(root + 'world.js');
const { clearance, depth, trailerRoom, wheel } = await import(root + 'trailers.js');
const { addresses, blocked, entranceAt, local, visit, visitPose } = await import(root + 'addresses.js');
const { blockProps } = await import(root + 'roadside.js');
const { crown } = await import(root + 'roofs.js');
const { seatsIn } = await import(root + 'places.js');
const { gestureOf } = await import(root + 'gestures.js');
const { radius } = await import(root + 'contacts.js');
const reach = 1.5;
const { PI, abs, atan2, floor, hypot, round } = Math;

const trailers = buildings.filter((b) => b.kind === 'trailer'), homes = new Map(addresses.map((a) => [a.b, a]));
assert.equal(trailers.length, 358);
let slopes = 0;
for (const b of trailers) {
  const { level, top, bottom, steps, hitch } = b.trailer, name = `${b.x.toFixed()},${b.z.toFixed()}`;
  // The slab closes the gap below on every side, and the land stays under it.
  let low = Infinity;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 5; j++) {
    const y = terrain(b.x + (i / 12 - 0.5) * b.w, b.z + (j / 5 - 0.5) * b.d);
    assert(y < top + 0.03 && y > bottom + 0.2, `${name}: land at ${(y - top).toFixed(2)}`);
    low = Math.min(low, y);
  }
  if (top - low > 0.4) slopes++;
  // The wheels fit between it and the floor, partly beside the body.
  assert(abs(level - top - clearance + 0.02) < 1e-9 && 2 * wheel.radius > clearance);
  // The steps lead from the door to the ground, each of them a step.
  assert(steps.length >= 2 && steps.length < 9 && abs(steps[0].top - level) < 0.06, name);
  steps.forEach((o, i) => assert(!i || abs(steps[i - 1].top - o.top - 0.17) < 1e-9, name));
  const last = steps.at(-1), foot = terrain(last.x, last.z + b.facing * (last.d / 2 + 0.05));
  assert(last.top - foot < 0.36 && last.top > foot - 0.2, `${name}: ${(last.top - foot).toFixed(2)} at the foot`);
  for (const o of steps) assert(!wall(o.x, o.z, 0.3), `${name}: something on the steps`);
  // Nothing grows through the tow bar and the downpipe is elsewhere.
  for (let i = floor(b.x / 100) - 1; i <= floor(b.x / 100) + 1; i++) for (let j = floor(b.z / 100) - 1; j <= floor(b.z / 100) + 1; j++)
    for (const o of blockProps(i, j)) {
      assert(abs(o.x - hitch.x) > 1 || abs(o.z - hitch.z) > 0.8, `${name}: ${o.kind} in the tow bar`);
      if (o.kind === 'tree' || o.kind === 'bush') for (const s of steps) assert(abs(o.x - s.x) > 1.2 || abs(o.z - s.z) > 0.5, `${name}: ${o.kind} on the steps`);
    }
  for (const l of crown(b).ladders) assert(hypot(l.x - hitch.x, l.z - hitch.z) > 1.2, name);
  assert(solid(hitch.x, hitch.z, 0.3) && solid(steps[0].x, steps[0].z, 0.5, true), 'solid for a car');
}
assert(slopes > 100);
assert.equal(lowWalls().filter((o) => trailers.some((b) => b.trailer.hitch === o)).length, 358);
console.log(`PASS ${trailers.length} trailers on their slab, ${slopes} of them on a slope`);

// ------------------------------------------------------------------ The rooms
for (let w = 10; w <= 15.001; w += 0.1) {
  const { items, windows } = trailerRoom(w), L = w / 2, things = items.filter((o) => !o.air && o.kind !== 'partition'), walls = items.filter((o) => o.kind === 'partition');
  const overlap = (o, q) => abs(o.x - q.x) < (o.w + q.w) / 2 - 0.02 && abs(o.z - q.z) < (o.d + q.d) / 2 - 0.02;
  for (const [i, o] of things.entries()) {
    const name = `${w.toFixed(1)} m: ${o.kind}`;
    assert(abs(o.x) + o.w / 2 <= L + 0.001 && o.z + o.d / 2 <= 0 && o.z - o.d / 2 >= -depth, `${name} through a wall`);
    for (const q of [...things.slice(i + 1), ...walls]) assert(!overlap(o, q), `${name} in ${q.kind}`);
    for (const q of items.filter((q) => q.kind === 'leaf')) assert(!overlap(o, { ...q, w: q.w < q.d ? 1.1 : q.w, d: q.w < q.d ? q.d : 1.1 }), `${name} in front of a door`);
    assert(abs(o.x) - o.w / 2 > 0.55 || o.z < -2, `${name} behind the front door`);
    // Only low things below a window
    for (const v of windows) {
      const [x, z] = v.side === 'front' ? [v.at, 0] : v.side === 'back' ? [v.at, -depth] : [v.side === 'left' ? -L : L, v.at], long = v.side === 'left' || v.side === 'right';
      if (o.h > v.low + 0.06) assert(!overlap(o, { x, z, w: long ? 0.9 : v.w, d: long ? v.w : 0.9 }), `${name} in front of the ${v.side} window`);
    }
  }
}
const narrow = trailers.reduce((p, b) => (b.w < p.w ? b : p)), wide = trailers.reduce((p, b) => (b.w > p.w ? b : p)), turned = trailers.find((b) => b.facing === -narrow.facing);
assert(narrow.w < 10.2 && wide.w > 14.8);
const cell = 0.1;
for (const b of [narrow, wide, turned]) {
  const a = homes.get(b), room = visit(`I:${a.id}:0`), start = visitPose(a, 0), L = b.w / 2;
  assert.equal(room.doors.length, 2);
  const at = (x, z) => ({ x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z });
  const flood = (doors) => {
    const seen = new Map(), first = local(a, start.x, start.z), queue = [[round(first.x / cell), round(first.z / cell)]];
    while (queue.length) {
      const [i, j] = queue.pop(), k = `${i},${j}`, q = at(i * cell, j * cell);
      if (seen.has(k) || blocked(room, q.x, q.z, radius, false, undefined, doors)) continue;
      seen.set(k, q);
      queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    return [...seen.values()];
  };
  const all = flood({ [room.floor]: [0, 1] }), shut = flood({}), inside = (list, test) => list.filter((q) => { const { x, z } = local(a, q.x, q.z); return test(x, z); }).length;
  const bed = room.doors[0].x, bath = bed + 2.6;
  assert(inside(all, (x) => x < bed) > 250, `bedroom ${inside(all, (x) => x < bed)}`);
  assert(inside(all, (x, z) => x > bed && x < bath && z < -3.2) > 25, `bathroom ${inside(all, (x, z) => x > bed && x < bath && z < -3.2)}`);
  assert(inside(all, (x, z) => x > bath && z < -3) > 150, `kitchen ${inside(all, (x, z) => x > bath && z < -3)}`);
  assert.equal(inside(shut, (x, z) => x < bed || (x < bath && z < -3.2)), 0, 'closed doors');
  // Two people in the bed, one at the desk, two or three on the sofa and one on
  // each side of the table
  const seats = seatsIn(room);
  assert(seats.length >= 7 && seats.filter((s) => s.pose === 'sleep').length === 2, `${seats.length} seats`);
  for (const s of seats) {
    const { x, z } = local(a, s.x, s.z), least = Math.min(...all.map((q) => hypot(q.x - s.x, q.z - s.z)));
    assert(abs(x) < L && least < reach * (s.far ?? 1) - 0.05, `a seat at ${x.toFixed(1)}, ${z.toFixed(1)} is ${least.toFixed(2)} m away`);
  }
}
console.log('PASS the rooms of every width, their doors and seats');

// ------------------------------------------------------- In and out on foot
for (const b of [trailers.find((o) => o.trailer.steps.length === 2), trailers.reduce((p, o) => (o.trailer.steps.length > p.trailer.steps.length ? o : p))]) {
  const w = world(), p = join(w, 'p0', 'A'), a = homes.get(b), last = b.trailer.steps.at(-1);
  Object.assign(w, { cars: [], people: [] });
  const run = (n, input = {}) => { for (let i = 0; i < n; i++) step(w, { p0: input }, 1 / 30); };
  Object.assign(p, { x: b.x, z: last.z + b.facing * 1.6, floor: 'G', a: (-b.facing * PI) / 2, v: 0 });
  p.y = height(p.x, p.z);
  let rise = 0;
  for (let i = 0; i < 260 && abs(p.z - b.z) > b.d / 2 + 0.6; i++) { const { y } = p; run(1, { go: 1 }); rise = Math.max(rise, p.y - y); }
  run(6);
  assert(abs(p.y - b.trailer.steps[0].top) < 0.02 && rise < 0.3, `on the landing: ${(p.y - b.trailer.level).toFixed(2)}, ${rise.toFixed(2)}`);
  assert.equal(entranceAt(p), a);
  assert.equal(action(w, p), 'enterBuilding');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.floor, `I:${a.id}:0`);
  const room = visit(p.floor), go = (x, z) => {
    for (let i = 0; i < 300; i++) {
      const o = local(a, p.x, p.z), dx = x - o.x, dz = z - o.z;
      if (hypot(dx, dz) < 0.1) return;
      p.a = atan2(a.nz * dz - a.nx * dx, a.nz * dx + a.nx * dz);
      run(1, { go: 1 });
    }
    assert.fail(`stuck at ${JSON.stringify(local(a, p.x, p.z))} on the way to ${x}, ${z}`);
  };
  const bed = room.doors[0].x;
  go(bed + 0.7, -2);
  assert.equal(action(w, p), 'openDoor');
  assert.equal(command(w, p, 'openDoor'), 'ok');
  go(bed - 0.6, -2);
  const sleep = room.items.find((o) => o.kind === 'kingbed');
  go(sleep.x + 0.3, -1.6);
  p.a = atan2(-a.nz, -a.nx);
  assert(['lie', 'sleep', 'lieDown'].includes(action(w, p)), action(w, p));
  assert.equal(command(w, p, action(w, p)), 'ok');
  assert(gestureOf(w, p));
  run(3);
  assert.equal(command(w, p, 'standUp'), 'ok');
  go(bed - 0.6, -2);
  go(bed + 0.7, -2);
  go(0, -1.4);
  p.a = atan2(a.nz, a.nx);
  assert.equal(action(w, p), 'leaveBuilding');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(p.floor === 'G' && abs(p.y - b.trailer.steps[0].top) < 0.02, `outside at ${(p.y - b.trailer.level).toFixed(2)}`);
  run(90, { go: 1 });
  assert(!p.damage && abs(p.y - height(p.x, p.z)) < 0.05 && (p.z - b.z) * b.facing > last.d + (last.z - b.z) * b.facing, 'down on the lawn');
}
console.log('PASS up the steps, through the bedroom door, into bed and out again');

// ------------------------------------- Games saved in a room of the old plan
{
  const a = homes.get(narrow), floor = `I:${a.id}:0`, L = narrow.w / 2;
  let moved = 0;
  for (let x = -L + 0.4; x < L - 0.3; x += 0.7) for (let z = -0.4; z > -4.7; z -= 0.6) {
    const w = world(), p = join(w, 'p0', 'A'), at = { x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z };
    Object.assign(w, { cars: [], people: [] });
    Object.assign(p, at, { y: visitPose(a, 0).y, floor, a: 0, v: 0 });
    restoreCrowd(w);
    if (hypot(p.x - at.x, p.z - at.z) > 0.01) moved++;
    let far = 0;
    const from = { x: p.x, z: p.z };
    for (let d = 0; d < 8 && far < 0.3; d++) {
      p.a = (d * PI) / 4;
      for (let i = 0; i < 20; i++) step(w, { p0: { go: 1 } }, 1 / 30);
      far = Math.max(far, hypot(p.x - from.x, p.z - from.z));
    }
    assert(p.floor === floor && far >= 0.3, `stuck at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert(moved > 20, `${moved} moved`);
}
console.log('PASS whoever saved the game in one of the old rooms can walk');
