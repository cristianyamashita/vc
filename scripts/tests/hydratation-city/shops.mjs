// The shops of the avenue: which one goes where, rooms that can be walked and
// what they leave on the pavement.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { addresses, bays, blocked, brands, entranceAt, floorY, outside, visit, visitPose } = await import(root + 'addresses.js');
const { doorAt, furnish, groundRoom, kinds, openings, pavement, shops, upstairs } = await import(root + 'shops.js');
const { planters } = await import(root + 'footing.js');
const { benches } = await import(root + 'gestures.js');
const { props, shapes } = await import(root + 'shop-props.js');
const { buildings } = await import(root + 'world.js');
const { join, restoreCrowd, step, world } = await import(root + 'core.js');
const { radius } = await import(root + 'contacts.js');

// Which shops there are
assert.equal(shops.length, 32);
assert.equal(new Set(brands).size, 32);
assert.equal(kinds.length, 16);
for (const type of kinds) {
  const pair = shops.filter((s) => s.type === type);
  assert.equal(pair.length, 2, type);
  assert.notEqual(pair[0].front, pair[1].front, type + ': two different fronts');
  assert.equal(pair[0].flip, -pair[1].flip);
}
assert.equal(new Set(shops.map((s) => s.front)).size, 7);
assert.equal(new Set(shops.map((s) => s.sign)).size, 4);

// Where they are
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const avenue = bays.filter((b) => !b.side);
assert.ok(avenue.length >= 80);
for (const s of shops) assert.ok(avenue.some((b) => b.shop === s), s.name + ' has a door on the avenue');
let nearest = Infinity;
for (const a of avenue)
  for (const b of avenue) {
    if (a === b) continue;
    if (a.shop === b.shop) nearest = Math.min(nearest, gap(a, b));
    if (a.b === b.b && Math.abs(a.i - b.i) === 1) {
      assert.notEqual(a.shop.type, b.shop.type, 'neighbours sell different things');
      assert.notEqual(a.shop.front, b.shop.front, 'neighbours look different');
    }
  }
assert.ok(nearest >= 150, 'same name at ' + nearest.toFixed(0) + ' m');
for (const b of bays) if (b.side && !b.row) assert.equal(b.shop, b.corner.shop, 'a corner shop keeps both fronts');
for (const b of bays) if (b.alley && b.row) assert.equal(typeof b.shop, 'string', 'no shop window in a narrow passage');
// The address numbers are kept in saved games: one per bay, in the same order.
assert.ok(bays.every((b, i) => !i || b.address.id > bays[i - 1].address.id));
assert.deepEqual([addresses.length, bays.length, bays[0].address.id, bays.at(-1).address.id], [2762, 258, 2472, 2739]);
for (const { address: a, shop, width } of bays) {
  assert.equal(a.type, shop.type ?? shop);
  assert.ok(Math.abs(a.shift - (shop.type ? doorAt(shop, width) : 0)) < 1e-9);
  assert.ok(Math.abs(gap(a, { x: a.cx, z: a.cz }) - Math.abs(a.shift)) < 1e-9);
}

// Furniture stays inside, apart from the rest and out of the way in.
const widths = [...new Set(bays.map((b) => b.width))].sort((a, b) => a - b), D = 11;
assert.ok(widths[0] >= 7.9);
const partners = new Set(['dining-chair+round-table', 'dining-chair+rug']);
function room(name, items, W, door) {
  const solid = items.filter((o) => !o.air), drawn = new Set();
  for (const o of items) {
    assert.ok(o.turn >= 0 && o.turn < 4 && Number.isInteger(o.turn), name + ' ' + o.kind);
    assert.ok(o.w > 0 && o.d > 0 && o.h >= 0, name + ' ' + o.kind);
    drawn.add(o.kind);
  }
  for (const [i, o] of solid.entries()) {
    const what = `${name} ${W.toFixed(2)} ${o.kind} ${o.x.toFixed(2)} ${o.z.toFixed(2)}`;
    assert.ok(Math.abs(o.x) + o.w / 2 <= W / 2 + 0.01 && o.z - o.d / 2 >= -D - 0.02 && o.z + o.d / 2 <= -0.05, 'outside: ' + what);
    assert.ok(Math.abs(o.x - door) >= o.w / 2 + 0.55, 'in the way: ' + what);
    for (const p of solid.slice(0, i)) {
      const apart = Math.abs(o.x - p.x) >= (o.w + p.w) / 2 - 0.04 || Math.abs(o.z - p.z) >= (o.d + p.d) / 2 - 0.04;
      assert.ok(apart || partners.has([o.kind, p.kind].sort().join('+')), what + ' inside ' + p.kind);
    }
  }
  return drawn;
}
const used = new Set();
for (const W of widths) {
  for (const s of shops) {
    for (const k of room(s.name, furnish(s.type, W, D, s.flip), W, doorAt(s, W))) used.add(k);
    // The door and the panes fit in the front and do not touch.
    const { door, windows } = openings(s, W);
    assert.ok(Math.abs(door.u) + door.w / 2 < W / 2 && windows.length >= 1, s.name);
    for (const o of windows) assert.ok(o.to > o.from && (o.to < door.u - door.w / 2 || o.from > door.u + door.w / 2), s.name);
  }
  for (const type of ['lobby', 'depot']) for (const k of room(type, groundRoom(type, W), W, 0)) used.add(k);
  for (const level of [1, 2, 3, 4]) for (const k of room('level ' + level, upstairs(3, level, W), W, 0)) used.add(k);
}
// Everything has a drawing, either its own or a House Planner object.
const drawing = (await import('node:fs')).readFileSync(new URL(root + 'shop-rooms.js', import.meta.url), 'utf8');
const missing = [...used, ...shops.flatMap((s) => pavement(s, 9.5).map((o) => o.kind))].filter(
  (k) => !props[k] && !new RegExp(`^    ('${k}'|${k})(\\(|: )`, 'm').test(drawing));
assert.deepEqual([...new Set(missing)], []);
for (const { size, parts } of Object.values(props)) assert.ok(size.length === 3 && parts.every(([s]) => shapes[s]));

// The plans of the game agree with the ones above, and each door leads in.
for (const { address: a } of bays) {
  const plan = visit(`I:${a.id}:0`), pose = visitPose(a, 0), out = visitPose(a, -1);
  assert.ok(!blocked(plan, pose.x, pose.z, radius));
  assert.equal(entranceAt({ ...out, a: out.a + Math.PI }), a);
}
// A lamp or a rug stops nobody.
const cafe = bays.find((b) => b.shop.type === 'coffee').address, plan = visit(`I:${cafe.id}:0`);
const lamp = plan.items.find((o) => o.air && o.kind === 'pendant' && !plan.items.some((q) => !q.air && Math.abs(q.x - o.x) < q.w / 2 + 0.3 && Math.abs(q.z - o.z) < q.d / 2 + 0.3));
if (lamp) assert.ok(!blocked(plan, cafe.cx + cafe.nz * lamp.x + cafe.nx * lamp.z, cafe.cz - cafe.nx * lamp.x + cafe.nz * lamp.z, radius));

// On the pavement: near the wall, clear of doors, benches and each other.
const things = buildings.flatMap(planters);
assert.ok(things.length > 100);
const doors = bays.map((b) => b.address);
for (const [i, o] of things.entries()) {
  const name = `${o.shop.name} ${o.kind} ${o.x.toFixed(1)},${o.z.toFixed(1)}`;
  assert.ok(o.f + o.deep / 2 <= 1.45 && o.f - o.deep / 2 > 0.05, name);
  for (const a of doors) {
    if (gap(a, o) > 4) continue;
    // The 1.3 m in front of a door stay free.
    const u = Math.abs((o.x - a.x) * a.nz - (o.z - a.z) * a.nx), f = (o.x - a.x) * a.nx + (o.z - a.z) * a.nz;
    const across = a.nx ? o.d : o.w, along = a.nx ? o.w : o.d;
    if (f + along / 2 > 0 && f - along / 2 < 1.6) assert.ok(u >= across / 2 + 0.65, name + ' in front of the door of ' + (brands[a.brand] ?? a.type));
  }
  for (const b of benches) assert.ok(gap(b, o) > 1, name + ' in a bench');
  for (const p of things.slice(0, i)) assert.ok(Math.abs(o.x - p.x) >= (o.w + p.w) / 2 - 0.02 || Math.abs(o.z - p.z) >= (o.d + p.d) / 2 - 0.02, name + ' in ' + p.kind);
}
assert.ok(buildings.flatMap(outside).length >= things.length);

// Somebody saved where a counter now stands wakes up at the entrance.
const w = world(), p = join(w, 'test', 'Ana');
const bar = plan.items.find((o) => o.kind === 'coffeebar');
Object.assign(p, { floor: `I:${cafe.id}:0`, y: floorY(0), x: cafe.cx + cafe.nz * bar.x + cafe.nx * bar.z, z: cafe.cz - cafe.nx * bar.x + cafe.nz * bar.z });
assert.ok(blocked(plan, p.x, p.z, radius));
restoreCrowd(w);
assert.equal(p.floor, `I:${cafe.id}:0`);
assert.ok(!blocked(plan, p.x, p.z, radius));
const { x, z } = p;
restoreCrowd(w);
assert.ok(p.x === x && p.z === z, 'and stays there');

// The pedestrians of the avenue keep to their side of the pavement.
const city = world();
join(city, 'test', 'Ana');
let inside = 0, seen = 0;
for (let i = 0; i < 2400; i++) {
  step(city, {});
  if (i % 40) continue;
  for (const n of city.people) {
    if (n.floor !== 'G' || Math.abs(n.z) > 40 || Math.abs(n.x) > 570) continue;
    seen++;
    inside += things.some((o) => Math.abs(n.x - o.x) < o.w / 2 && Math.abs(n.z - o.z) < o.d / 2);
  }
}
assert.ok(inside <= seen * 0.01, `${inside} of ${seen} inside the things of the shops`);
console.log('PASS', bays.length, 'bays, same name', nearest.toFixed(0), 'm apart,', things.length, 'things outside,', inside, 'of', seen, 'people in them');
