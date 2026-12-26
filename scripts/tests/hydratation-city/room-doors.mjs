// The doors between the rooms of homes, apartments and suites: closed at first,
// in the way of people, bullets and looks until somebody opens them.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, restoreCrowd, step, world } = await import(root + 'core.js');
const { addresses, blocked, floorY, local, roomStops, visit, visitCameraBlocked, visitStep } = await import(root + 'addresses.js');
const { inLeaf, mostOpen, toggleLeaf } = await import(root + 'places.js');
const { radius, walk } = await import(root + 'contacts.js');
const { liftPose } = await import(root + 'addresses.js');
const { goTo } = await import(root + 'manhunt.js');
const { dist } = await import(root + 'world.js');

const scene = (...names) => {
  const w = world();
  w.cars = [];
  w.people = [];
  return { w, players: names.map((name, i) => join(w, 'p' + i, name)) };
};
const at = (room, x, z) => ({ x: room.a.cx + room.a.nz * x + room.a.nx * z, z: room.a.cz - room.a.nx * x + room.a.nz * z, y: floorY(room.level), floor: room.floor, v: 0 });
// Both sides of a door, `far` metres from it, looking at it.
const sides = (room, o, far = 0.75) => {
  const [u, v] = o.swing, there = at(room, o.x, o.z);
  return [1, -1].map((s) => { const q = at(room, o.x + s * u * far, o.z + s * v * far); return { ...q, a: Math.atan2(there.z - q.z, there.x - q.x) }; });
};

// Every room of every building with doors is within reach once they are open,
// and closed off by them.
{
  const seen = new Map(), reach = 0.2;
  let doors = 0;
  for (const a of addresses) for (let level = 0; level < a.levels; level++) {
    const room = visit(`I:${a.id}:${level}`);
    if (!room.doors.length) continue;
    // Some of each kind and size, all the resorts
    const key = a.type + (a.levels - level === 1) + !level, n = seen.get(key) ?? 0;
    if (a.type !== 'resort' && n >= 14) continue;
    seen.set(key, n + 1);
    const { width: W, depth: D } = room, nx = Math.round(W / reach), nz = Math.round(D / reach);
    const flood = (open) => {
      const got = new Uint8Array(nx * nz);
      const free = (i, j) => { const q = at(room, -W / 2 + (i + 0.5) * reach, -(j + 0.5) * reach); return !blocked(room, q.x, q.z, radius, false, q.y, open); };
      const from = level || a.type === 'resort' ? room.lift ? [room.lift.x, room.lift.z + 0.9] : [0, room.stair.front + 0.6] : [0, -0.9];
      const start = [Math.floor((from[0] + W / 2) / reach), Math.floor(-from[1] / reach)], queue = [start];
      assert(free(...start), `${a.type} ${a.id}:${level}`);
      got[start[0] + start[1] * nx] = 1;
      while (queue.length) {
        const [i, j] = queue.pop();
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const I = i + u, J = j + v;
          if (I < 0 || J < 0 || I >= nx || J >= nz || got[I + J * nx] || !free(I, J)) continue;
          got[I + J * nx] = 1;
          queue.push([I, J]);
        }
      }
      return (q) => { const { x, z } = local(a, q.x, q.z), i = Math.floor((x + W / 2) / reach), j = Math.floor(-z / reach); return [-1, 0, 1].some((u) => [-1, 0, 1].some((v) => got[i + u + (j + v) * nx])); };
    };
    const open = flood({ [room.floor]: room.doors.map((_, i) => i) }), shut = flood({});
    for (const o of room.doors) {
      const both = sides(room, o);
      assert(both.every(open), `${a.type} ${a.id}:${level}: both sides of the door at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`);
      assert(both.filter(shut).length < 2, `${a.type} ${a.id}:${level}: a way around the door at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`);
      doors++;
    }
    for (const o of room.items.filter((o) => ['bed', 'kingbed'].includes(o.kind))) assert([[o.w / 2 + 0.5, 0], [-o.w / 2 - 0.5, 0], [0, o.d / 2 + 0.5], [0, -o.d / 2 - 0.5]].some(([u, v]) => open(at(room, o.x + u, o.z + v))), 'a way to the bed');
  }
  console.log('PASS', doors, 'doors between', [...seen.values()].reduce((n, k) => n + k), 'floors of homes and hotels');
}

// Opened and closed with the key, from both sides
{
  const { w, players: [p, q] } = scene('Kai', 'Lia');
  const resort = addresses.find((a) => a.type === 'resort'), tower = addresses.find((a) => a.type === 'office' && visit(`I:${a.id}:1`).doors.length);
  for (const room of [visit(`I:${resort.id}:1`), visit(`I:${tower.id}:1`)]) for (const [i, o] of room.doors.entries()) for (const side of sides(room, o)) {
    w.roomDoors = {};
    Object.assign(p, side);
    if (blocked(room, p.x, p.z, radius, false, p.y)) continue;
    const middle = at(room, o.x, o.z), over = () => { const { x, z } = p, dx = middle.x - x, dz = middle.z - z; for (let n = 0; n < 16; n++) walk(w, p, dx / 8, dz / 8, []); const d = Math.hypot(p.x - x, p.z - z); Object.assign(p, side); return d; };
    assert.equal(action(w, p), 'openDoor');
    assert(over() < 0.5, 'closed');
    assert(roomStops(room, middle.x, p.y + 1.4, middle.z, w.roomDoors) && visitCameraBlocked(room, middle.x, p.y + 1.4, middle.z, w.roomDoors));
    assert.equal(command(w, p, 'use'), 'ok');
    assert.deepEqual(w.roomDoors, { [room.floor]: [i] });
    assert(over() > 1.2, 'open');
    assert(!roomStops(room, middle.x, p.y + 1.4, middle.z, w.roomDoors) && !visitCameraBlocked(room, middle.x, p.y + 1.4, middle.z, w.roomDoors));
    assert.equal(action(w, p), 'closeDoor');
    // Not on somebody who stands in it
    Object.assign(q, middle);
    assert(inLeaf(room, o, q, radius));
    assert.equal(command(w, p, 'use'), 'doorBlocked');
    Object.assign(q, { floor: 'G', y: 0 });
    assert.equal(command(w, p, 'use'), 'ok');
    assert.deepEqual(w.roomDoors, {});
  }
  // A game from before the doors, and one with a door open
  const room = visit(`I:${resort.id}:1`), [o] = room.doors;
  Object.assign(p, sides(room, o)[0], { v: 0 });
  toggleLeaf(w, room, 0);
  const saved = structuredClone(w);
  restoreCrowd(saved);
  assert.deepEqual(saved.roomDoors, { [room.floor]: [0] });
  const old = structuredClone(w);
  delete old.roomDoors;
  assert.equal(command(old, old.players[p.id], 'openDoor'), 'busy', 'a room on an older server');
  assert(visitStep(room, p, at(room, o.x, o.z).x, at(room, o.x, o.z).z, radius, old.roomDoors));
  restoreCrowd(old);
  assert.deepEqual(old.roomDoors, {});
  // Doors left open all over the city do not add up for ever.
  let n = 0;
  for (const a of addresses) if (n < mostOpen + 30) { const r = visit(`I:${a.id}:0`); if (r.doors.length) toggleLeaf(w, r, 0), n++; }
  assert.equal(Object.keys(w.roomDoors).length, mostOpen);
  assert(w.roomDoors[room.floor], 'the door of the floor where somebody is stays as it was');
  console.log('PASS open, close, blocked by somebody, saved and an older game');
}

// An officer comes into the bathroom of a suite behind two closed doors.
{
  const { w, players: [p] } = scene('Kai');
  const a = addresses.find((a) => a.type === 'resort'), room = visit(`I:${a.id}:1`);
  const tub = room.items.find((o) => o.kind === 'toilet'), bath = room.items.filter((o) => o.kind === 'bathfloor').sort((m, n) => Math.hypot(m.x - tub.x, m.z - tub.z) - Math.hypot(n.x - tub.x, n.z - tub.z))[0];
  Object.assign(p, at(room, bath.x, bath.z));
  for (let r = 0; blocked(room, p.x, p.z, radius, false, p.y); r += 0.1) Object.assign(p, at(room, bath.x + r * Math.cos(r * 9), bath.z + r * Math.sin(r * 9)));
  const o = { id: 900, officer: true, ...liftPose(a, 1, 0, 1.3), v: 0 };
  assert(dist(o, p) > 5);
  let ticks = 0;
  for (; ticks < 1500 && dist(o, p) > 1.2; ticks++) w.tick++, goTo(w, o, p, [o, p], 4);
  assert(dist(o, p) <= 1.2, 'the officer is ' + dist(o, p).toFixed(1) + ' m away');
  assert.equal(w.roomDoors[room.floor].length, 2, 'only the two doors on the way are open');
  step(w);
  console.log('PASS an officer opens the doors on the way,', (ticks / 30).toFixed(1), 's');
}
