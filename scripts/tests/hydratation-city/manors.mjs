// The villas of Sora and Laguna: one plan for all of them, hollow, with rooms,
// doors, windows, stairs, a veranda and a balcony.
import assert from 'node:assert/strict';

const G = '../../../page/game/hydratation-city/';
const { addresses, entranceAt, visitPose } = await import(G + 'addresses.js');
const { action, command, join, restoreCrowd, step, world } = await import(G + 'core.js');
const { gestureOf } = await import(G + 'gestures.js');
const { houseCameraBlocked, houseStep } = await import(G + 'house-plan.js');
const { doorstep } = await import(G + 'manhunt.js');
const { balcony, doors, half, high, items, manorNear, manors, outdoors, place, posts, roomName, roomOf, slabs, stair, veranda } = await import(G + 'manor-plan.js');
const { floorOf } = await import(G + 'house-plan.js');
const { seatsIn } = await import(G + 'places.js');
const { interiorKey, propertyAt } = await import(G + 'properties.js');
const { residence } = await import(G + 'estate.js');
const { crown, roofStops } = await import(G + 'roofs.js');
const { buildings, height, houseAt, shotBlocked, solid, terrain } = await import(G + 'world.js');
const radius = 0.3, { PI } = Math;

// ------------------------------------------------------------- On the land
// 169 in the districts and the five at the lake
assert.equal(manors.length, 174);
assert.equal(new Set(manors.map((b) => b.lot)).size, 174);
assert(doors.length <= 31 && new Set(doors.map((o) => o.bit)).size === doors.length);
assert(manors.some((b) => b.turn === 1) && manors.some((b) => b.turn === -1));
let steepest = 0;
for (const b of manors) {
  const at = (x, z) => { const p = place(b, x, z); return height(p.x, p.z); };
  // House, veranda, porch and pool are one level, and the land is below it.
  for (const [x, z] of [[0, 0], [13.9, 9.9], [-13.9, -9.9], [13.9, veranda.to - 0.1], [-13.9, 12], [0, -12], [2.9, -11]]) assert(Math.abs(at(x, z) - b.y) < 1e-9);
  if (b.pool) assert(Math.abs(b.pool.top - b.y) < 1e-9 && Math.abs(at(0, 15.5) - b.y) < 1e-9 && Math.abs(at(9.5, 21) - b.y) < 1e-9);
  for (let x = -14; x <= 14; x += 1) for (let z = -10; z <= veranda.to; z += 0.82) { const p = place(b, x, z); assert(terrain(p.x, p.z) < b.y - 0.02, 'grass through the floor'); }
  // Up from the street and from the garden without a jump
  for (const [from, to] of [[b.foot - 1, -11.5], ...(b.pool ? [] : [[24, 14]])]) {
    const way = Math.sign(to - from);
    for (let z = from; (to - z) * way > 0; z += way * 0.1) {
      const rise = Math.abs(at(0, z + way * 0.1) - at(0, z));
      steepest = Math.max(steepest, rise);
      assert(rise < 0.32, `a step of ${rise.toFixed(2)} at ${z.toFixed(1)} of ${b.lot}`);
    }
  }
  assert.equal(houseAt(b.x, b.z), b);
  assert.equal(manorNear(b.x + 30, b.z, 60), b);
  // The way up to the roof
  assert(crown(b).ladders.length === 1, 'no way up at ' + b.lot);
  const [l] = crown(b).ladders;
  assert(!solid(l.x, l.z, 0.3) && l.top > b.y + 6.8);
}
assert.equal(houseAt(manors[0].x + 40, manors[0].z), undefined);

// ------------------------------------------------- Rooms that can be reached
const b = manors.find((o) => o.turn === 1 && o.pool), other = manors.find((o) => o.turn === -1 && !o.pool);
const cell = 0.1;
function flood(b, open) {
  const key = (x, z, f) => `${Math.round(x / cell)},${Math.round(z / cell)},${f}`;
  const local = (p) => [(p.x - b.x) * b.turn, (p.z - b.z) * b.turn];
  const start = { ...place(b, 0, -11), y: b.y, floor: 'G' }, seen = new Map([[key(0, -11, 'G'), start]]), queue = [start], rooms = {};
  while (queue.length) {
    const o = queue.shift(), name = roomName(o, b), [x, z] = local(o);
    rooms[name] = (rooms[name] ?? 0) + 1;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = x + dx * cell, v = z + dz * cell, at = place(b, u, v);
      if (Math.abs(u) > 13.98 || v < -11.05 || v > (o.floor === 'H1' ? 15 : 10.25)) continue;
      const f = v < -10.3 && o.floor === 'G' ? { id: 'G', y: b.y } : houseStep(b, o, at.x, at.z, radius, open);
      if (!f || seen.has(key(u, v, f.id))) continue;
      assert(Math.abs(f.y - o.y) < 0.5);
      const next = { ...at, y: f.y, floor: f.id };
      seen.set(key(u, v, f.id), next);
      queue.push(next);
    }
  }
  return { seen, rooms };
}
const { seen, rooms } = flood(b, ~0);
if (process.env.SHOW) console.log(rooms);
for (const [name, least] of Object.entries({ hall: 2500, livingRoom: 9000, kitchen: 1800, diningRoom: 2500, homeOffice: 2500, homeGym: 1500, bathroom: 1000, stairs: 400, landing: 1800, lounge: 2000, mainBedroom: 4500, bedroomTwo: 3500, bedroomThree: 2200, closet: 1200, balcony: 7000 }))
  assert(rooms[name] >= least, `${name}: ${rooms[name]}`);
// The same house turned around, and closed
assert.deepEqual(flood(other, ~0).rooms, rooms);
assert.deepEqual(Object.keys(flood(b, 0).rooms), ['porch']);
// Each door leads somewhere: without it, something cannot be reached or the way is longer.
for (const level of [0, 1]) {
  const list = seatsIn(roomOf(b, level)), feet = [...seen.values()].filter((o) => o.floor === 'H' + level);
  assert(list.length >= 18, `${list.length} seats`);
  for (const s of list) {
    const least = Math.min(...feet.map((o) => Math.hypot(o.x - s.x, o.z - s.z))), [x, z] = [(s.x - b.x) * b.turn, (s.z - b.z) * b.turn];
    assert(least < 1.55, `${level}: ${x.toFixed(1)}, ${z.toFixed(1)} is ${least.toFixed(2)} m away`);
  }
}
// No furniture in a door, in a wall or in another piece
for (const [level, all] of [[0, items[0]], [1, items[1]], [2, outdoors]]) {
  const list = all.filter((o) => !o.air && !['wall', 'flank', 'rail'].includes(o.kind)), walls = all.filter((o) => ['wall', 'flank', 'rail'].includes(o.kind));
  const overlap = (o, q, gap = 0.02) => Math.abs(o.x - q.x) < (o.w + q.w) / 2 - gap && Math.abs(o.z - q.z) < (o.d + q.d) / 2 - gap;
  for (const [i, o] of list.entries()) {
    const name = `${level} ${o.kind} ${o.x}, ${o.z}`;
    for (const q of list.slice(i + 1)) assert(!overlap(o, q), `${name} in ${q.kind} ${q.x}, ${q.z}`);
    for (const q of walls) assert(!overlap(o, q), `${name} in a wall at ${q.x}, ${q.z}`);
    for (const d of doors.filter((d) => !d.sash && d.level === level % 2)) {
      const along = d.w > d.d;
      assert(!overlap(o, { x: d.x, z: d.z, w: d.w + (along ? 0 : 1), d: d.d + (along ? 1 : 0) }, 0), `${name} in front of a door`);
    }
    if (level < 2 && o.z < 10) assert(Math.abs(o.x) + o.w / 2 < 13.82 && Math.abs(o.z) + o.d / 2 < 9.82, `${name} through the outer wall`);
    if (level === 2) for (const [x, z, r] of posts) assert(!overlap(o, { x, z, w: 2 * r, d: 2 * r }), `${name} in a column`);
  }
}
// The floor above covers everything except the hall and the flight.
const covered = (x, z) => slabs.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
assert(!covered(0, -7) && !covered(stair.x, -5) && covered(0, 0) && covered(-10, -5) && covered(10, -8));
for (const o of seen.values()) if (o.floor === 'H1') { const [x, z] = [(o.x - b.x) * b.turn, (o.z - b.z) * b.turn]; if (z < 9.8 && Math.abs(x) < 13.8) assert(covered(x, z), `in the air at ${x}, ${z}`); }
// The roof is above the rooms, not in them: the camera has space behind somebody
// upstairs and on the flight, and a shot crosses the room.
for (const b of manors) {
  for (const [x, z, y] of [[stair.x, -5, 4.2], [stair.x, -1.6, high + 2.14], [0, 1, high + 2.14], [-8, 4, high + 2.14], [10, 6, high + 2.14], [10, -7, high + 2.14]]) {
    const q = place(b, x, z);
    assert(!roofStops(q.x, b.y + y, q.z, 0.15) && !houseCameraBlocked(b, q.x, b.y + y, q.z, 0), `no view at ${x}, ${z} of ${b.lot}`);
  }
  assert(roofStops(b.x, b.y + 6.9, b.z, 0.15), 'no roof on ' + b.lot);
}
console.log('Villas ok: 169 on their stone, every room, door, seat and step.');

// ----------------------------------------------------------- A walk through it
for (const b of [manors.find((o) => o.turn === 1 && o.pool), manors.find((o) => o.turn === -1 && !o.pool && o.y - terrain(o.x, o.z - 16) > 0.8)]) {
  const w = world(), p = join(w, 'p0', 'A');
  Object.assign(w, { cars: [], people: [] });
  const s = b.turn, face = (a) => (s > 0 ? a : a + PI);
  const run = (n, input = {}) => { for (let i = 0; i < n; i++) step(w, { p0: input }, 1 / 30); };
  const where = () => [(p.x - b.x) * s, (p.z - b.z) * s];
  const here = () => `${where().map((v) => v.toFixed(2)).join(', ')}, ${(p.y - b.y).toFixed(2)} up, on ${p.floor}`;
  const go = (x, z) => {
    for (let i = 0; i < 600; i++) {
      const at = place(b, x, z), dx = at.x - p.x, dz = at.z - p.z;
      if (Math.hypot(dx, dz) < 0.12) return;
      p.a = Math.atan2(dz, dx);
      run(1, { go: 1 });
    }
    assert.fail(`stuck at ${here()} on the way to ${x}, ${z}`);
  };
  const use = (key, a, result = 'ok') => {
    if (a !== undefined) p.a = face(a);
    assert.equal(action(w, p), key, here());
    assert.equal(command(w, p, key), result, here());
  };
  const first = place(b, 0, b.foot - 1);
  Object.assign(p, first, { y: height(first.x, first.z), floor: 'G' });
  // Up the steps. The door is shut, and it leads to no room of its own.
  p.a = face(PI / 2);
  run(200, { go: 1 });
  assert(where()[1] < -10 && where()[1] > -10.6, here());
  assert(Math.abs(p.y - b.y) < 0.02, here());
  assert.equal(entranceAt(p), undefined);
  use('openDoor');
  go(0, -7);
  assert.equal(p.floor, 'H0');
  assert.equal(roomName(p, b), 'hall');
  // Through the living room and the glass to the veranda
  go(0, 9);
  use('openDoor', PI / 2);
  go(0, 12);
  assert.equal(p.floor, 'G');
  assert(Math.abs(p.y - b.y) < 0.02, here());
  // The sofa outside
  go(-3.2, 11.3);
  use('sit', PI);
  assert.equal(gestureOf(w, p).kind, 'bench');
  run(3);
  use('standUp');
  go(-1.6, 11.6);
  // Down to the garden or on to the pool, and back
  go(0, 15.5);
  if (b.pool) assert(Math.abs(p.y - b.y) < 0.02, here());
  else {
    go(0, 22);
    assert(p.y < b.y - 0.3, here());
    go(0, 14);
    assert(Math.abs(p.y - b.y) < 0.02, here());
  }
  go(0, 9);
  // A window opens and closes, but it is no door.
  go(-6.5, 9);
  go(-6.6, 6.6);
  go(-9, 6.6);
  go(-13, 6.1);
  use('openWindow', PI);
  assert(w.houseDoors[b.lot] > 1);
  run(30, { go: 1 });
  assert(where()[0] > -13.6 && p.floor === 'H0', here());
  use('closeWindow', PI);
  // The office
  go(-9, 6.6);
  go(-6.6, 6.6);
  go(-6.6, 4.4);
  go(-6.4, -1.2);
  go(-9, -1.1);
  use('openDoor', -PI / 2);
  go(-9, -3.4);
  assert.equal(roomName(p, b), 'homeOffice');
  go(-9, -1.1);
  go(-6.4, -1.2);
  go(-2, -1.2);
  go(-2, -4);
  // Up the stairs
  go(-2.4, -9);
  go(-4.15, -9.2);
  go(-4.15, -5);
  assert.equal(p.floor, 'HS');
  go(-4.15, -1.4);
  assert.equal(p.floor, 'H1');
  assert(Math.abs(p.y - b.y - high) < 0.02, here());
  assert.equal(roomName(p, b), 'landing');
  // The rail over the hall holds.
  go(0, -2.6);
  p.a = face(-PI / 2);
  run(40, { go: 1 });
  assert(where()[1] > -3.4 && p.floor === 'H1', here());
  // To bed
  go(-1.8, 1.4);
  use('openDoor', PI);
  go(-4.2, 1.4);
  go(-4.6, 3.9);
  use('sleep', PI / 2);
  assert.equal(gestureOf(w, p).pose, 'sleep');
  run(3);
  use('wakeUp');
  // Out to the balcony, along the rail and down
  go(-7.6, 3.9);
  go(-9.6, 9);
  use('openDoor', PI / 2);
  go(-9.6, 12);
  assert.equal(roomName(p, b), 'balcony');
  p.a = face(PI / 2);
  run(90, { go: 1 });
  assert(where()[1] < balcony.z && p.floor === 'H1', here());
  use('jumpOff', PI / 2);
  run(80);
  assert(p.y < b.y + 0.5 && where()[1] > balcony.z && !p.fall?.fatal, here());

  // ------------------------------------------------------ Shots and the camera
  const spot = (x, y, z) => ({ ...place(b, x, z), y: b.y + y });
  w.houseDoors = {};
  const stops = (x, y, z, blast) => !!shotBlocked(w, spot(x, y, z), blast);
  assert(stops(-9.6, 1.6, -9.9) && stops(0, 1.6, -9.9), 'the wall and the door towards the street');
  assert(!stops(-3, 1.6, 9.9) && stops(-3, 1.6, 9.9, true), 'glass, for a bullet and for a rocket');
  assert(!stops(-6, 1.6, 6) && stops(-6, 3.35, 6) && !stops(-6, 5, 7) && stops(-6, 6.9, 7), 'living room, floor, bedroom, roof');
  assert(!stops(0, 3.35, -7), 'the hall is open to the roof');
  const sash = doors.find((o) => o.sash && o.level === 0 && o.x < -13);
  assert(stops(sash.x, 1.6, sash.z, true));
  w.houseDoors = { [b.lot]: 1 | sash.bit };
  assert(!stops(0, 1.6, -9.9) && !stops(sash.x, 1.6, sash.z, true), 'open');
  const look = (x, y, z) => { const at = spot(x, y, z); return houseCameraBlocked(b, at.x, at.y, at.z, 0); };
  assert(look(-9.6, 1.8, -9.9) && !look(-3, 1.8, 9.9) && look(0, 3.35, 12) && !look(0, 1.8, 12) && look(0, 3.05, -11));
  for (const [x, z] of [[0, 0], [0, 12], [0, -11], [13, 13]]) { const at = place(b, x, z); assert(solid(at.x, at.z, 1, true), 'no way for a car'); }

  // ------------------------------------------------- Police at the front door
  Object.assign(p, place(b, -6.5, 6), { y: b.y, floor: 'H0' });
  delete p.fall;
  const out = doorstep(p), [, z] = [(out.x - b.x) * s, (out.z - b.z) * s];
  assert(z < -12.4 && !solid(out.x, out.z, radius), `doorstep at ${z}`);
  assert(Math.abs(out.y - height(out.x, out.z)) < 0.05);
}

// ------------------------------------------------------- Whoever lives there
{
  const w = world(), p = join(w, 'p0', 'A');
  Object.assign(w, { cars: [], people: [] });
  const a = addresses.filter((o) => o.type === 'villa')[p.lot], home = a.b;
  assert.equal(home.manor, true);
  const inside = (x, z, level = 0) => Object.assign(p, place(home, x, z), { y: home.y + level * high, floor: 'H' + level });
  inside(9.1, -3.3);
  p.a = Math.atan2(-home.turn, 0);
  assert.equal(propertyAt(p), undefined);
  assert.equal(interiorKey(p), 'a' + a.id);
  assert.notEqual(action(w, p), 'fridge');
  p.deeds = [{ id: 'a' + a.id, kind: 'mansion', paid: 400000, since: 0, level: 0, works: [] }];
  p.primary = 'a' + a.id;
  assert.equal(propertyAt(p), 'mansion');
  assert.equal(action(w, p), 'fridge');
  assert.equal(command(w, p, 'fridge'), 'fridge');
  p.cash = 1000;
  inside(-6, 6);
  assert.equal(command(w, p, 'style.01'), 'delivered');
  assert(w.decor['a' + a.id].couch);
  // Not at home in the villa next door
  const next = manors.find((o) => o !== home);
  Object.assign(p, place(next, -6, 6), { y: next.y });
  assert.equal(propertyAt(p), undefined);
  // Its front door is on the porch.
  const spot = residence(p), z = (spot.z - home.z) * home.turn;
  assert(z < -10.3 && z > -12.4 && Math.abs(spot.y - home.y) < 0.01, `${z}`);
  // A game that was saved in one of the old rooms
  Object.assign(p, visitPose(a, 1));
  assert(p.floor.startsWith('I:'));
  const again = JSON.parse(JSON.stringify(w));
  restoreCrowd(again);
  const q = Object.values(again.players)[0];
  assert.equal(q.floor, 'G');
  assert(Math.hypot(q.x - spot.x, q.z - spot.z) < 0.01 && Math.abs(q.y - home.y) < 0.01);
}
assert.equal(floorOf(b, 1).items, items[1]);
assert(half.x === 14 && buildings.filter((o) => o.kind === 'villa').every((o) => o.manor));
console.log('Villas ok: walk, seats, windows, stairs, bed, balcony, shots, camera, police, owner and older games.');
