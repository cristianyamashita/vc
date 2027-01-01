// The buildings of the centre: which kind stands where, their shapes, and what
// is solid for people, drones, shots and the camera.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { buildingNames, faceAt, glazes, porch, storeyAt, toMap, towerOf, towers } = await import(root + 'towers.js');
const { addresses, entranceAt, footing, homeKind, visit, visitPose } = await import(root + 'addresses.js');
const { approach } = await import(root + 'roadside.js');
const { footStep, planters, support } = await import(root + 'footing.js');
const { buildings, flightBlocked, height, shotBlocked, solid, street, within } = await import(root + 'world.js');
const { join, step, world } = await import(root + 'core.js');
const { radius } = await import(root + 'contacts.js');
const { agency } = await import(root + 'events.js');
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const count = (list) => list.reduce((n, k) => ({ ...n, [k]: (n[k] || 0) + 1 }), {});

// Variety
assert.equal(towers.length, 176);
assert.equal(buildings.filter((b) => !b.kind && b.style !== 'house').length, towers.length);
const kinds = count(towers.map((t) => t.kind));
assert.equal(kinds.clinic, 1);
assert.equal(kinds.precinct, 1);
assert.equal(Object.keys(kinds).length, 17);
for (const [kind, n] of Object.entries(kinds)) assert.ok(['clinic', 'precinct'].includes(kind) || (n >= 8 && n <= 16), kind + ' ' + n);
assert.equal(Object.keys(count(towers.filter((t) => !t.avenue).map((t) => t.door.type))).length, 8);
for (const t of towers) {
  const near = towers.filter((o) => o !== t).sort((a, b) => far(a, t) - far(b, t)).slice(0, 3);
  for (const o of near) {
    assert.notEqual(o.kind, t.kind, `${t.id} and ${o.id}: both ${t.kind}`);
    assert.ok(t.name === undefined || o.name !== t.name, buildingNames[t.name]);
  }
}
const named = count(towers.filter((t) => t.name !== undefined).map((t) => t.name));
assert.ok(Object.keys(named).length >= 60 && Math.max(...Object.values(named)) <= 3);

// The same plan every time, here and on the server
const again = await import(root + 'towers.js?again');
assert.deepEqual(again.towers.map((t) => [t.id, t.kind, t.F, t.door.type, t.name, t.volumes.length]), towers.map((t) => [t.id, t.kind, t.F, t.door.type, t.name, t.volumes.length]));

// Shapes: inside the old outline, turning the same way, up to the old roof
for (const t of towers) {
  const label = t.id + ' ' + t.kind, { base, roof } = t, f = footing(t.b);
  assert.ok(Math.abs(roof - f.roof) < 1e-6 && Math.abs(storeyAt(t, t.F) - roof) < 1e-6, label);
  assert.ok(Math.abs(roof - (t.b.y + t.b.h)) < 0.6, label + ': height');
  for (const v of t.volumes) {
    assert.ok(v.to > v.from && v.from >= 0, label);
    let area = 0;
    v.poly.forEach(([u, f], i) => {
      const [p, q] = v.poly[(i + 1) % v.poly.length];
      area += u * q - p * f;
      assert.ok(Math.abs(u) <= t.w + 0.8 && Math.abs(f) <= t.d + 0.8, label + ': outside its lot');
    });
    assert.ok(area > 0, label);
    assert.ok(v.glaze === undefined || glazes[v.glaze], label);
  }
  assert.equal(typeof (faceAt(t.b, 0) ?? ''), 'string');
  assert.equal(towerOf.get(t.b), t);
  assert.ok(t.b.parts.length > t.volumes.length);
}

// Doors: nothing on the way in, and people still walk through
let items = 0;
for (const t of towers) {
  const things = porch(t.b);
  items += things.length;
  if (t.avenue) assert.equal(things.length, 0);
  else {
    const { frontX, frontZ, alongX, sign } = approach(t.b);
    for (let r = 0; r < 6; r += 0.3) {
      const x = frontX + (alongX ? sign * r : 0), z = frontZ + (alongX ? 0 : sign * r);
      for (const side of [-1.4, 0, 1.4]) {
        const p = { x: x + (alongX ? 0 : side), z: z + (alongX ? side : 0) };
        for (const o of things) assert.ok(Math.abs(p.x - o.x) >= o.w / 2 + radius || Math.abs(p.z - o.z) >= o.d / 2 + radius, `${t.id} ${o.kind}`);
      }
    }
  }
  for (const o of things) assert.ok(street(o.x) > 9 && street(o.z) > 9, 'in the street');
}
assert.ok(items > 200);
assert.ok(buildings.every((b) => !porch(b).length || !planters(b).length));
const w = world(), p = join(w, 'visitor');
let visits = 0;
for (const t of towers) {
  const a = addresses.find((a) => a.b === t.b && a.type !== 'shop' && !a.kind);
  if (!a) continue;
  // Whoever comes out stands on the ground, in front of the same door.
  const out = visitPose(a, -1);
  assert.equal(entranceAt(out), a, t.id + ': another door');
  assert.ok(!solid(out.x, out.z, radius), t.id + ': door blocked');
  assert.ok(support({ ...w, cars: [] }, out.x, out.z, out.y) < out.y + 0.01, t.id + ': furniture on the way');
  visits++;
  // And can walk 5 m away from it. On the avenue there may be a bench ahead.
  if (t.avenue) continue;
  const walker = { ...p, ...out };
  for (let r = 0; r < 5; r += 0.2) {
    const x = walker.x + a.nx * 0.2, z = walker.z + a.nz * 0.2, f = footStep({ ...w, cars: [], aircraft: [] }, walker, x, z, []);
    assert.ok(f, `${t.id} ${t.door.type}: stuck after ${r.toFixed(1)} m`);
    Object.assign(walker, { x, z, y: f.y });
  }
}
assert.ok(visits >= 150, 'doors ' + visits);

// Homes above the lobby of a residential tower, offices everywhere else. The
// bank of the heist stays in an office building.
let flats = 0;
for (const t of towers) {
  const a = addresses.find((a) => a.b === t.b && a.type === 'office');
  assert.equal(!!t.b.homes, t.homes);
  if (!a) continue;
  for (let level = 0; level < a.levels; level++) {
    const { items, units } = visit(`I:${a.id}:${level}`), top = a.penthouse && level === a.levels - 1;
    const kind = homeKind(a, level);
    assert.equal(kind, top ? 'penthouse' : t.homes ? (level ? 'tower' : 'lobby') : undefined);
    if (kind === 'tower') {
      // At least two apartments at the street and one on each side of the landing
      assert.ok(units.length >= 4 && units.every((u) => !u.own), `${t.id} ${level}`);
      for (const kind of ['kingbed', 'counter', 'sofa3', 'toilet']) assert.ok(units.every((u) => items.some((o) => o.unit === u.index && o.kind === kind)), `${t.id} ${level} ${kind}`);
      assert.ok(!items.some((o) => o.kind === 'reception'));
      const solid = items.filter((o) => !o.air && !['rail', 'guard', 'wall', 'glass'].includes(o.kind));
      for (const [i, o] of solid.entries())
        for (const q of solid.slice(i + 1))
          assert.ok(Math.abs(o.x - q.x) >= (o.w + q.w) / 2 - 0.02 || Math.abs(o.z - q.z) >= (o.d + q.d) / 2 - 0.02, `${t.id} ${level}: ${o.kind} in ${q.kind}`);
      flats++;
    }
  }
}
assert.ok(flats > 200, 'flats ' + flats);
assert.ok(!agency.b.homes);

// Air: over the setbacks and through the open gardens, never through a wall
const y0 = (t) => height(t.x, t.z);
let free = 0, gardens = 0;
for (const t of towers) {
  const middle = storeyAt(t, 0.5);
  assert.ok(flightBlocked(t.x, storeyAt(t, 0) - 1, t.z, 0.4), t.id + ': ground floor');
  assert.ok(!flightBlocked(t.x, t.roof + 60, t.z, 0.4));
  for (const v of t.volumes) {
    if (v.open) continue;
    const u = v.poly.reduce((n, p) => n + p[0], 0) / v.poly.length, f = v.poly.reduce((n, p) => n + p[1], 0) / v.poly.length, at = toMap(t, u, f);
    const y = storeyAt(t, (v.from + v.to) / 2);
    assert.ok(flightBlocked(at.x, y, at.z, 0.3), `${t.id} ${t.kind}: hollow`);
    assert.ok(shotBlocked(w, { ...at, y }) && within(t.b, at.x, y, at.z, 0.15));
  }
  // Corners of the lot just below the roof
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const at = toMap(t, s * (t.w - 0.6), k * (t.d - 0.6)), y = t.roof - 0.7;
    if (!within(t.b, at.x, y, at.z)) free++, assert.ok(!shotBlocked(w, { ...at, y }) || y < y0(t), t.id + ': invisible wall');
  }
  if (t.kind === 'garden' && t.volumes.length > 1) {
    const levels = Array.from({ length: t.F * 2 }, (_, i) => storeyAt(t, i / 2 + 0.25)), at = toMap(t, 0, t.d - 0.9);
    if (levels.some((y) => y > middle && !within(t.b, at.x, y, at.z, 0.3))) gardens++;
  }
}
assert.ok(free > 200, 'corners free ' + free);
assert.ok(gardens > 6, 'gardens ' + gardens);

// A walk around a building with a drone's eye costs next to nothing.
const start = performance.now();
for (let i = 0; i < 200000; i++) flightBlocked(-300 + (i % 400), 12 + (i % 60), -300 + ((i * 7) % 400), 0.5);
assert.ok(performance.now() - start < 1500);
for (let i = 0; i < 60; i++) step(w, 1 / 30);
console.log(`towers ok: ${towers.length} buildings, ${Object.keys(kinds).length} kinds, ${visits} doors, ${items} things beside them, ${free} open corners, ${gardens} sky gardens`);
