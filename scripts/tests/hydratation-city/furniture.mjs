// Sitting and lying down on every bed, sofa, chair, stool, bench and sun
// lounger, in the buildings and in the street, and getting up again.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, move, restoreCrowd, step, world: newWorld } = await import(root + 'core.js');
const { addresses, blocked, floorY, local, visit } = await import(root + 'addresses.js');
const { gestureOf, onBench } = await import(root + 'gestures.js');
const { benches, placeNear, planters, seatsIn, sunshades } = await import(root + 'places.js');
const { radius } = await import(root + 'contacts.js');
const { resorts } = await import(root + 'seafront.js');
const { tables, top: pierTop } = await import(root + 'pier.js');
const { barberChairs, buildings, dist, height, houseAt, home, solid } = await import(root + 'world.js');
const { seats: barSeats } = await import(root + 'bar-quarter.js');

const world = (...names) => {
  const w = newWorld();
  w.cars = [];
  w.people = [];
  return { w, players: names.map((name, i) => join(w, 'p' + i, name)) };
};

// Whoever stands beside a piece of furniture in any building finds a place on
// it. The furniture of a floor is the same all over the city, so each different
// plan is looked at once.
{
  const { w, players: [p] } = world('Kai');
  const seen = new Set(), used = {};
  let places = 0, company = 0;
  for (const a of addresses) for (let level = 0; level < a.levels; level++) {
    const room = visit(`I:${a.id}:${level}`), key = room.items.map((o) => [o.kind, o.w, o.d, Math.round(o.x * 2), Math.round(o.z * 2)].join()).join(';');
    // All the buildings are like one of the first of their size.
    const kinds = a.type + level + '/' + Math.round(a.width) + (room.items.some((o) => o.kind === 'leaf') ? 'd' : '');
    if (seen.has(key) || (a.type !== 'resort' && seen.has(kinds))) continue;
    seen.add(key).add(kinds);
    for (const seat of seatsIn(room)) {
      const at = local(a, seat.x, seat.z);
      assert(Math.abs(at.x) < room.width / 2 && at.z < 0 && at.z > -room.depth, 'inside the room');
      assert.equal(seat.y, floorY(level));
      let found;
      for (let r = 0.4; r < 1.55 * (seat.far ?? 1) && !found; r += 0.2) for (let i = 0; i < 24 && !found; i++) {
        const t = (i * Math.PI) / 12, x = seat.x + r * Math.cos(t), z = seat.z + r * Math.sin(t);
        if (blocked(room, x, z, radius, false, seat.y)) continue;
        const q = { x, z, y: seat.y, floor: room.floor, a: t + Math.PI }, near = placeNear(q, 1.55, (o) => !!seat.bath && dist(o, seat) > 0.01); // in the water the far places fill up last
        if (near && dist(near, seat) < 0.01) found = q;
      }
      // The far side of a tub in a corner is for whoever comes along.
      if (!found && seat.bath && seatsIn(room).some((o) => o.bath && o !== seat && dist(o, seat) < 1.4)) { company++; continue; }
      assert(found, `${a.type} ${a.id}:${level}: nobody reaches the seat at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
      places++;
      const kind = room.items.map((o) => ({ o, d: Math.hypot(Math.max(0, Math.abs(at.x - o.x) - o.w / 2), Math.max(0, Math.abs(at.z - o.z) - o.d / 2)) })).filter(({ o }) => !o.air).sort((m, n) => m.d - n.d)[0].o.kind;
      if (used[kind]) continue;
      // One of each kind with the key itself.
      Object.assign(p, found, { v: 0 });
      delete w.gestures[p.lot];
      const key = action(w, p);
      if (key !== 'sit' && key !== 'sleep') continue;
      used[kind] = key;
      assert.equal(command(w, p, 'use'), 'ok');
      assert(onBench(w, p) && action(w, p) === (seat.pose === 'sleep' ? 'wakeUp' : 'standUp') && p.floor === room.floor && p.y === seat.y);
      const { x, z } = p;
      for (let i = 0; i < 20; i++) move(w, p, { go: 1, turn: 1 }), step(w);
      assert.deepEqual([p.x, p.z], [x, z], 'stays there');
      assert.equal(command(w, p, 'use'), 'ok');
      assert(!onBench(w, p) && dist(p, found) < 0.8 && !blocked(room, p.x, p.z, radius, false, p.y));
    }
  }
  for (const kind of ['wardbed', 'kingbed', 'double-bed', 'massage']) assert.equal(used[kind], 'sleep', kind);
  for (const kind of ['sofa3', 'armchair', 'pod', 'meeting', 'waitrow', 'stool', 'bar-stool', 'banquette', 'dining-chair', 'office-chair', 'deckchair', 'bench', 'jacuzzi', 'tub']) assert.equal(used[kind], 'sit', kind);
  assert(company < places / 200, company + ' places out of reach');
  console.log('PASS', places, 'places on', Object.keys(used).length, 'kinds of furniture in', seen.size, 'plans');
}

// The street, the beach, the pools, the pier and the shops with an open front
{
  const { w, players: [p] } = world('Kai');
  const use = (what, x, z, y = height(x, z), out = 1) => {
    for (let r = 0.75 * out; r < 1.9; r += 0.2) for (let i = 0; i < 24; i++) {
      const t = (i * Math.PI) / 12, u = x + r * Math.cos(t), v = z + r * Math.sin(t);
      if (solid(u, v, radius, false)) continue;
      Object.assign(p, { x: u, z: v, y, floor: 'G', a: t + Math.PI, v: 0 });
      if (action(w, p) !== 'sit') continue;
      const from = { x: p.x, z: p.z };
      assert.equal(command(w, p, 'use'), 'ok');
      if (dist(p, { x, z }) > 1.2) { delete w.gestures[p.lot]; continue; }
      const g = gestureOf(w, p);
      assert(Math.abs(p.y - y) < 0.6, what + ' at the height of the floor');
      assert.equal(command(w, p, 'use'), 'ok', what);
      assert(dist(p, from) < 1.6, what);
      return g;
    }
    assert.fail(`${what} at ${x}, ${z}`);
  };
  for (const o of sunshades.filter((_, i) => i % 40 === 0)) assert.equal(use('beach', o.x + 0.986 * Math.cos(o.turn), o.z - 0.986 * Math.sin(o.turn)).pose, 'recline');
  for (const r of resorts) {
    for (const o of r.loungers.filter((_, i) => i % 6 === 0)) {
      const t = Math.atan2(o.fx, o.fz);
      assert.equal(use('pool', o.x + 0.986 * Math.cos(t), o.z - 0.986 * Math.sin(t)).pose, 'recline');
    }
    const { bar } = r;
    use('pool bar', bar.x + (bar.a ? 2.3 : 0.75), bar.z + (bar.a ? 0.75 : 2.3));
  }
  for (const o of tables) use('pier', o.x, o.z, pierTop);
  for (const o of barSeats.filter((_, i) => i % 24 === 0)) use('bar', o.x, o.z, o.y, 0.55);
  for (const o of barberChairs) use('barber', o.x, o.z);
  const outside = buildings.flatMap(planters);
  let street = 0;
  for (const kind of ['cafeset', 'hatchstool', 'bench']) for (const o of outside.filter((o) => o.kind === kind)) use(kind, o.x, o.z), street++;
  assert(street > 20 && benches.length > 200);
  console.log('PASS sun loungers, stools, barber chairs and', street, 'seats on the pavement');
}

// Every bed is long enough for whoever lies on it, from the pillow to the toes. The
// quilt goes over them and off again, and getting up leaves it behind.
{
  const { w, players: [p] } = world('Kai'), seen = new Map();
  for (const a of addresses) for (let level = 0; level < Math.min(a.levels, 4); level++) {
    if (seen.size === 5) break;
    const room = visit(`I:${a.id}:${level}`);
    for (const o of room?.items ?? []) {
      if (!['kingbed', 'singlebed', 'wardbed', 'double-bed', 'massage'].includes(o.kind) || seen.has(o.kind)) continue;
      const bed = { ...room, items: [o] }, [place] = seatsIn(bed);
      const X = room.a.cx + room.a.nz * o.x + room.a.nx * o.z, Z = room.a.cz - room.a.nx * o.x + room.a.nz * o.z;
      const along = (place.x - X) * Math.cos(place.a) + (place.z - Z) * Math.sin(place.a), long = o.turn === undefined && Math.abs(o.fx) > 0.5 ? o.w : o.d;
      assert(long / 2 - along > 1.04 && long / 2 + along > 1.1, `${o.kind}: ${long} m`);
      assert.equal(!!place.quilt, o.kind !== 'massage', o.kind);
      seen.set(o.kind, place);
      Object.assign(p, { x: place.x, z: place.z, y: place.y, a: place.a, floor: room.floor });
      w.gestures[p.lot] = { kind: 'bench', at: w.tick, ...place, from: { x: p.x, y: p.y, z: p.z, a: p.a, floor: p.floor } };
      assert.equal(command(w, p, 'uncover'), 'busy');
      assert.equal(command(w, p, 'coverUp'), place.quilt ? 'ok' : 'busy', o.kind);
      assert.equal(!!gestureOf(w, p).covered, !!place.quilt);
      assert(onBench(w, p) && action(w, p) === 'wakeUp', 'still in bed');
      if (!place.quilt) continue;
      assert.equal(command(w, p, 'coverUp'), 'busy');
      assert.equal(command(w, p, 'uncover'), 'ok');
      assert(!gestureOf(w, p).covered && onBench(w, p));
    }
  }
  assert.equal(seen.size, 5);
  delete w.gestures[p.lot];
  assert.equal(command(w, p, 'coverUp'), 'busy', 'nobody covers up on their feet');
  console.log('PASS the length of the beds and their quilts');
}

// Two people share a double bed, never the same half. A weapon goes away.
{
  const { w, players: [p, q, r] } = world('Kai', 'Lia', 'Bo');
  const a = addresses.find((a) => a.type === 'resort'), room = visit(`I:${a.id}:1`);
  const [one, two] = seatsIn(room).filter((s) => s.pose === 'sleep');
  assert(dist(one, two) < 1.5);
  // Around the bed: at its foot and on both sides.
  const spots = [];
  for (let i = 0; i < 48; i++) for (const far of [1.1, 1.4, 1.7, 1.9]) {
    const t = (i * Math.PI) / 24, x = one.x + far * Math.cos(t), z = one.z + far * Math.sin(t);
    if (!blocked(room, x, z, radius, false, one.y)) spots.push({ x, z, y: one.y, floor: room.floor, a: t + Math.PI, v: 0 });
  }
  const lie = (who) => spots.some((at) => (Object.assign(who, at), action(w, who) === 'sleep' && command(w, who, 'use') === 'ok'));
  p.owned.push('pistol');
  Object.assign(p, spots[0]);
  command(w, p, 'draw-pistol');
  assert.equal(p.weapon, 'pistol');
  assert(lie(p) && !p.weapon);
  assert(lie(q) && dist(p, q) > 0.6 && dist(p, q) < 1.6);
  assert(!lie(r), 'the bed is full');
  // Hit while lying down: on the floor beside the bed, not inside it.
  p.fall = { tick: w.tick, a: 0 };
  step(w);
  assert(!onBench(w, p) && !blocked(room, p.x, p.z, radius, false, p.y));
  // A saved game keeps whoever lies down.
  const saved = structuredClone(w);
  restoreCrowd(saved);
  const again = join(saved, q.id, q.name);
  assert.equal(action(saved, again), 'wakeUp');
  // In somebody else's house too, but its kitchen is not theirs.
  const h = home(q.lot + 1), house = houseAt(h.x, h.z);
  assert.notEqual(house.lot, q.lot);
  delete w.gestures[q.lot];
  Object.assign(q, { x: house.x - 3.58, z: house.z + 2.46, y: house.y + 0.16, floor: 'H0', a: 0 });
  Object.assign(r, { ...q, id: r.id, name: r.name, lot: r.lot, z: q.z + 1.2 });
  assert.equal(command(w, q, 'sit'), 'ok');
  assert.equal(command(w, r, 'sit'), 'ok');
  assert(dist(q, r) > 0.9, 'side by side on the sofa');
  assert.equal(command(w, q, 'use'), 'ok');
  Object.assign(q, { x: house.x - 6.74, z: house.z - 5, y: house.y + 0.16, floor: 'H0' });
  assert.notEqual(action(w, q), 'fridge');
  console.log('PASS a shared bed, a hit while lying down, a saved game and the house of a neighbour');
}
