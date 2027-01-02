// The avenue at the beach, the two roads that lead to it, the promenade and
// the two resorts: every floor, the elevator, the pools and the marina.
import assert from 'node:assert/strict';

const base = new URL('../../../page/game/hydratation-city/', import.meta.url);
const load = (name) => import(new URL(name, base));
const { action, command, join, move, step, restoreCrowd, vehicle, world, dt } = await load('core.js');
const W = await load('world.js');
const S = await load('seafront.js');
const A = await load('addresses.js');
const { plan, zoneAt } = await load('resort-rooms.js');
const { createPilot } = await load('pilot.js');
const { boatOf, docks, marinas, resortPier } = await load('harbor.js');
const { elevatorRide } = await load('elevators.js');
const { radius, walk } = await load('contacts.js');
const { benches } = await load('gestures.js');
const { crown, sheds } = await load('roofs.js');
const { roadPosts } = await load('roadside.js');
const { shore } = await load('shore.js');
const { bank, dist, height, medians, point, regional, river, route, solid } = W;
// The other two lead to the lake, see lake.mjs.
const { avenue, beachRoads: accessRoads, blocks, promenade, resorts } = S;

// ------------------------------------------------------------------ Avenue
{
  assert(avenue.west < -4500 && avenue.east > -200, 'it runs along the whole beach');
  for (let x = avenue.west; x <= avenue.east; x += 2) {
    for (const v of [-9.4, -6.4, -3.3, 3.3, 6.4, 9.4]) {
      assert(!solid(x, avenue.z + v, 1.1, true), `a car fits at ${x},${v}`);
      assert(!river(x, avenue.z + v));
    }
    assert(Math.abs(height(x, avenue.z) - height(x + 2, avenue.z)) < 0.05, 'level');
  }
  // A garden in the middle, open where the roads arrive
  const beds = medians.filter((m) => m.axis === avenue.z);
  assert.equal(beds.length, S.beds.length);
  for (const f of accessRoads) assert(!beds.some((b) => b.lo - 8 < f.gate.x && b.hi + 8 > f.gate.x));
  // On foot along the promenade, from one end to the other
  let blocked = 0;
  for (let x = promenade.west + 2; x < promenade.east - 2; x += 0.5) if (solid(x, 4840.2, 0.35, false)) blocked++;
  assert.equal(blocked, 0, 'the bicycle lane is free');
  assert(promenade.to < shore - 100, 'and the sand begins after it');
  for (const s of S.seats) assert(benches.some((b) => b.x === s.x && b.z === s.z), 'one can sit on its benches');
}
assert.equal(accessRoads.length, 2);
for (const f of accessRoads) {
  const start = point(regional, f.station);
  assert(dist(start, f.segments[0].a) < 12, f.id + ' leaves the ring');
  let before;
  for (const s of f.segments) for (let k = 0; k <= 1; k += 1 / s.len) {
    const x = s.a.x + s.dx * k, z = s.a.z + s.dz * k, y = height(x, z);
    if (before !== undefined) assert(Math.abs(y - before) < 0.1, 'no steps');
    assert(!solid(x, z, 1.4, true));
    before = y;
  }
  assert(Math.abs(f.gate.z - avenue.z) < 0.01, 'and ends at the avenue');
  assert.equal(roadPosts.filter((o) => o.beach && !o.lake && Math.hypot(o.x - start.x, o.z - start.z) < 110).length, 2, 'a sign on both sides of the exit');
}
console.log('PASS the avenue, its promenade and two roads from the ring');

// ----------------------------------------------------------------- Resorts
const hotels = A.addresses.filter((a) => a.type === 'resort');
assert.equal(resorts.length, 2);
assert.equal(hotels.length, blocks.length);
assert.equal(hotels[0].id, A.addresses.length - hotels.length, 'after all others, so that nothing else changes its number');
const [beach, quiet] = resorts;
assert(beach.ground.z + beach.ground.d / 2 <= avenue.z - avenue.half + 0.01 && beach.ground.z > 4650, 'one at the beach');
assert(Math.abs(quiet.ground.x + quiet.ground.w / 2 - bank(quiet.marina, -1)) < 20, 'one at the river');
for (const r of resorts) {
  assert.deepEqual(r.blocks.map((b) => b.levels).every((n) => n === 4 || n === 5), true);
  assert.equal(r.blocks[0].levels, 5);
  for (const b of W.buildings) assert(!(Math.abs(b.x - r.ground.x) < (b.w + r.ground.w) / 2 && Math.abs(b.z - r.ground.z) < (b.d + r.ground.d) / 2));
  // From the city by road, to the canopy
  const way = route({ x: 0, y: height(0, 9), z: 9, a: 0, floor: 'G' }, r.arrival, true);
  assert(way.length > 5 && dist(way.at(-1), r.arrival) < 0.01);
  for (let i = 1; i < way.length; i++) assert(dist(way[i], way[i - 1]) <= 400.1, r.id + ' is reached by road');
  for (const bay of r.bays) assert(!solid(bay.x, bay.z, 1.2, true), 'cars can park');
  // Around the pool and in it. Nobody can drive there.
  for (const o of r.pool.parts) {
    assert(S.poolDepth(o.x, o.z) > 1 || Math.abs(o.x - r.pool.bridge.x) < r.pool.bridge.w / 2 || Math.abs(o.z - r.pool.bridge.z) < r.pool.bridge.d / 2);
    assert(solid(o.x, o.z, 1, true), 'cars stay out of the water');
    assert(!solid(o.x, o.z, 0.3, false), 'people do not');
  }
  assert.equal(S.poolDepth(r.pool.bridge.x, r.pool.bridge.z), 0, 'a bridge over it');
}
const at = (a, x, z, level) => ({ x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, y: A.floorY(level), floor: `I:${a.id}:${level}` });
const reach = 0.25;
for (const a of hotels) {
  let suites = 0;
  for (let level = 0; level < a.levels; level++) {
    const room = A.visit(`I:${a.id}:${level}`), { width: Wide, depth: D } = room;
    assert(room.lift && room.stair);
    const nx = Math.round(Wide / reach), nz = Math.round(D / reach), seen = new Uint8Array(nx * nz);
    const free = (i, j) => { const q = at(a, -Wide / 2 + (i + 0.5) * reach, -(j + 0.5) * reach, level); return !A.blocked(room, q.x, q.z, radius); };
    // Everything is reached from the elevator.
    const start = [Math.round((room.lift.x + Wide / 2) / reach), Math.round((D - 1.4) / reach)], queue = [start];
    assert(free(...start));
    seen[start[0] + start[1] * nx] = 1;
    while (queue.length) {
      const [i, j] = queue.pop();
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const I = i + u, J = j + v;
        if (I < 0 || J < 0 || I >= nx || J >= nz || seen[I + J * nx] || !free(I, J)) continue;
        seen[I + J * nx] = 1;
        queue.push([I, J]);
      }
    }
    const reached = (x, z) => { const i = Math.floor((x + Wide / 2) / reach), j = Math.floor(-z / reach); return [-1, 0, 1].some((u) => [-1, 0, 1].some((v) => seen[i + u + (j + v) * nx])); };
    if (!level) {
      assert(reached(0, -1), 'the front door');
      if (a.rear) assert(reached(a.rear.u, 1 - D), 'the door under the canopy');
      continue;
    }
    const doors = room.items.filter((o) => o.kind === 'lintel'), beds = room.items.filter((o) => o.kind === 'kingbed');
    // Where a building of the same resort arrives, a sitting room takes the
    // place of one suite, see linked-blocks.mjs.
    const lounge = room.items.find((o) => o.kind === 'lounge');
    assert.equal(doors.length, (level === a.levels - 1 ? 7 : 11) - (lounge && level < a.levels - 1 ? 1 : 0));
    assert.equal(beds.length, doors.length, 'a bed in every suite');
    assert.equal(new Set(doors.map((o) => o.number)).size, doors.length);
    assert(doors.every((o) => Math.floor(o.number / 100) === level + 1));
    suites += doors.length;
    for (const o of doors) for (const s of [-1, 1]) assert(reached(o.x, o.z + s * 0.6), `${a.id} ${o.number} can be entered`);
    for (const o of room.items) if (['kingbed', 'tub', 'toilet', 'vanity', 'jacuzzi', 'sofa3'].includes(o.kind)) {
      const near = [[o.w / 2 + 0.5, 0], [-o.w / 2 - 0.5, 0], [0, o.d / 2 + 0.5], [0, -o.d / 2 - 0.5]];
      assert(near.some(([u, v]) => Math.abs(o.x + u) < Wide / 2 && o.z + v < 0 && o.z + v > -D && reached(o.x + u, o.z + v)), `${o.kind} on floor ${level}`);
    }
    const n = level === a.levels - 1 ? 3 : 7;
    for (let i = 0; i < n; i++) if (!lounge || Math.abs((i - (n - 1) / 2) * (plan.width / n) - lounge.x) > lounge.w / 2) assert(reached((i - (n - 1) / 2) * (plan.width / n), -1) || reached((i - (n - 1) / 2) * (plan.width / n) + 1.5, -1), 'every one at the front has its balcony');
  }
  assert(suites >= 27);
}
assert.equal(zoneAt(2, 0, -1), 'balcony');
assert.equal(zoneAt(2, 0, -5), 'suite');
assert.equal(zoneAt(2, 0, -11), 'hall');
console.log('PASS', hotels.length, 'buildings with every suite, bathroom and balcony within reach');

// In by one door, up with the elevator, into a suite, down again and out by
// the other one
const setup = () => { const w = world(), p = join(w, 'one', 'Ana'); restoreCrowd(w); w.people = []; w.cars = w.cars.filter((c) => c.exhibit); return { w, p }; };
const go = (w, p, a, x, z, level) => {
  const goal = at(a, x, z, level);
  for (let i = 0; i < 900 && dist(p, goal) > 0.12; i++) {
    const d = dist(p, goal), k = Math.min(0.1, d) / d, on = () => walk(w, p, (goal.x - p.x) * k, (goal.z - p.z) * k, []);
    if (on()) continue;
    // The door of a suite is closed until somebody opens it.
    p.a = Math.atan2(goal.z - p.z, goal.x - p.x);
    assert(action(w, p) === 'openDoor' && command(w, p, 'use') === 'ok' && on(), `stuck at ${JSON.stringify(A.local(a, p.x, p.z))} on the way to ${x},${z}`);
  }
};
for (const r of resorts) {
  const { w, p } = setup(), a = hotels.find((h) => h.b === r.blocks[0]);
  const outside = A.visitPose(a.rear, -1);
  Object.assign(p, { ...outside, floor: 'G' });
  assert(dist(p, r.arrival) < 22, 'the door is beside the place where cars stop');
  p.a += Math.PI;
  assert.equal(action(w, p), 'enterBuilding');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.floor, `I:${a.id}:0`);
  const lift = A.visit(p.floor).lift;
  const back = A.local(a, p.x, p.z);
  assert(Math.abs(back.x - a.rear.u) < 0.8 && back.z < -plan.depth + 3, 'inside, beside that door');
  go(w, p, a, a.rear.u, -18.8, 0), go(w, p, a, lift.x, -18.8, 0), go(w, p, a, lift.x, lift.z + 1.2, 0);
  assert.equal(action(w, p), 'elevator');
  const top = a.levels - 1;
  assert.equal(command(w, p, 'elevator:' + top), 'ok');
  for (let i = 0; elevatorRide(w, p); i++) { assert(i < 300); w.tick++; move(w, p, {}, dt, [p]); }
  assert.equal(p.floor, `I:${a.id}:${top}`);
  const door = A.visit(p.floor).items.find((o) => o.number === (top + 1) * 100 + 2);
  go(w, p, a, lift.x, -18.6, top), go(w, p, a, lift.x, -10.7, top), go(w, p, a, door.x, -10.7, top), go(w, p, a, door.x, -7.4, top);
  assert.equal(zoneAt(top, door.x, -7.4), 'suite');
  // The room is kept with the game.
  const saved = JSON.parse(JSON.stringify(p));
  assert(A.visit(saved.floor) && saved.y === A.floorY(top));
  go(w, p, a, door.x, -10.7, top), go(w, p, a, lift.x, -10.7, top), go(w, p, a, lift.x, lift.z + 1, top);
  assert.equal(command(w, p, 'elevator:0'), 'ok');
  for (let i = 0; elevatorRide(w, p); i++) { assert(i < 300); w.tick++; move(w, p, {}, dt, [p]); }
  go(w, p, a, lift.x, -18.4, 0), go(w, p, a, 4.4, -18.4, 0), go(w, p, a, 4.4, -3, 0), go(w, p, a, 0, -1.2, 0);
  assert.equal(action(w, p), 'leaveBuilding');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.floor, 'G');
  assert(dist(p, r.door) < 3, 'out to the terrace');
  assert(!solid(p.x, p.z, 0.3, false));
  // Into the pool and out of it on the other side
  const part = r.pool.parts[0], from = { x: p.x, z: p.z };
  const side = r.id === 'beach' ? { x: part.x - 9, z: part.z } : { x: part.x, z: part.z - 9 };
  let wet = 0;
  for (const goal of [side, r.id === 'beach' ? { x: part.x - 9, z: part.z + 13.4 } : { x: part.x + 12.6, z: part.z - 9 }]) {
    for (let i = 0; i < 1200 && dist(p, goal) > 0.3; i++) {
      p.a = Math.atan2(goal.z - p.z, goal.x - p.x);
      w.tick++;
      const inside = S.swimming(p);
      move(w, p, { go: 1 }, dt, [p]);
      if (inside) assert(p.v < 1.7, 'slower in the water ' + p.v), wet++;
    }
    assert(dist(p, goal) < 0.5, `${r.id}: ${JSON.stringify(p.x)} ${p.z} to ${JSON.stringify(goal)} from ${JSON.stringify(from)}`);
  }
  assert(wet > 20, 'through the water');
  assert(!S.swimming(p) && Math.abs(p.y - height(p.x, p.z)) < 0.2 && p.y > -0.2, 'and out again');
}
console.log('PASS in by one door, up to a suite, out by the other one and through the pool');

// The autopilot takes either direction of the ring and stops under the canopy.
for (const [i, r] of resorts.entries()) for (const sign of [-1, 1]) {
  const { w, p } = setup(), c = world().cars.find((o) => o.type === 'tesla'), q = point(regional, accessRoads[i].station - 300 * sign);
  w.cars = [c];
  Object.assign(c, q, { a: q.a + (sign < 0 ? Math.PI : 0), driver: p.id, floor: 'R', fast: true });
  let result, k = 0;
  const pilot = createPilot((m) => (result = m));
  assert(pilot.start(c, r.arrival), r.id);
  for (; pilot.active && k < 9000; k++) {
    move(w, p, pilot.controls(w, c, {}, dt));
    w.tick++;
    assert(!c.damage && !c.recovery && !c.wreck, `${r.id}: ${c.x.toFixed(1)},${c.z.toFixed(1)}`);
  }
  assert.equal(result, 'arrived', `${r.id}: ${c.x.toFixed(1)},${c.z.toFixed(1)} after ${(k * dt).toFixed(0)} s`);
  assert(dist(c, r.arrival) < 9);
}
// Lane assist holds its lane along the whole avenue, at any speed and both ways.
{
  const { laneAssist } = await load('lane-assist.js');
  for (const [type, way, speed] of [['car', 1, 30], ['gtr', -1, 75]]) {
    const x = way > 0 ? avenue.west + 60 : avenue.east - 60, side = avenue.z - way * 6.4;
    const { w, p } = setup(), help = laneAssist(), c = vehicle('lane', type, x, side);
    w.cars = [c];
    Object.assign(c, { y: height(x, side), a: way > 0 ? 0 : Math.PI, floor: 'G', v: speed, driver: p.id, fast: true });
    let off = 0, lost = 0, k = 0;
    for (; k < 6000 && Math.abs(c.x - x) < 4300; k++) {
      const input = help.controls(w, c, { go: c.v < speed ? 1 : 0, turn: 0, lift: 0, brake: 0, steering: 1 }, dt);
      if (!help.lane) lost++;
      move(w, p, input, dt);
      w.tick++;
      if (k > 60) off = Math.max(off, Math.abs(c.z - side));
    }
    assert(Math.abs(c.x - x) >= 4300 && !c.damage && !lost && off < 1.2, JSON.stringify({ way, x: c.x, z: c.z, off, lost, damage: c.damage }));
  }
}
console.log('PASS the autopilot drives to both canopies and lane assist along the avenue');

// The marina: one can rent both boats, go out to the river and come back.
{
  const { w, p } = setup(), pier = marinas.find((m) => m.resort);
  assert.equal(pier.place, 'serenoPier');
  assert.equal(docks.at(-7), pier, 'after the islands, whose number is in saved games');
  assert(dist(pier, quiet.ground) < 110 && Math.abs(pier.z - quiet.marina) < 1, 'at the resort of the river');
  for (const [kind, price] of [['speedboat', 350], ['jet', 150]]) {
    Object.assign(p, { x: pier.x, z: pier.z, floor: 'G', y: height(pier.x, pier.z), cash: 1000 });
    assert.equal(action(w, p), 'portMenu');
    assert.equal(command(w, p, kind), 'ok');
    assert.equal(p.cash, 1000 - price);
    const b = boatOf(w, p);
    assert(river(b.x, b.z) && b.x > resortPier.arm.x + 6, 'in open water');
    // Straight ahead, past the yachts of the guests
    for (let i = 0; i < 500 && b.z < pier.z + 80; i++) {
      w.tick++;
      move(w, p, { go: 1 }, dt, []);
    }
    assert(b.z > pier.z + 60, `free to leave: ${b.x.toFixed(1)},${b.z.toFixed(1)}`);
    Object.assign(b, { x: pier.berth.x, z: pier.berth.z, v: 0 });
    move(w, p, {}, dt, []);
    assert.equal(command(w, p, 'use'), 'ok');
    assert(!p.boat && p.floor === 'G' && !river(p.x, p.z), 'back on land');
    w.boats = [];
  }
  // On the road as well: the car park is beside it.
  assert(resorts[1].bays.length > 20);
}
// Up on the roofs by the ladder at the back
for (const b of blocks) {
  const shed = sheds.find((s) => Math.abs(s.x - b.x) < 2 && Math.abs(s.z - b.z) < 2), { ladders } = crown(shed);
  assert(ladders.length, 'a ladder at ' + b.x);
  assert(!solid(ladders[0].x + ladders[0].nx * 0.6, ladders[0].z + ladders[0].nz * 0.6, 0.3, false));
}
// Nothing of it disturbs a world that keeps running.
{
  const { w } = setup();
  for (let i = 0; i < 90; i++) step(w, {});
}
console.log('PASS the marina rents its boats and the roofs can be climbed');
