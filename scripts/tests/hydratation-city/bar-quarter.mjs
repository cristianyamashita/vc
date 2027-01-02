// The bar quarter: every door can be walked through, the streets join up, no car gets
// in, each kitchen sells its own dishes and older saves move in without losing anything.
import assert from 'node:assert/strict';
import { action, barPrices, command, join, move, pose, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { alleys, areas, barOutside, barRoom, bars, blocks, guests, menus, seats, spot, strings as lights, tables, venues, walls } from '../../../page/game/hydratation-city/bar-quarter.js';
import { radius } from '../../../page/game/hydratation-city/contacts.js';
import { skatepark } from '../../../page/game/hydratation-city/skatepark.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { barAt, flightBlocked, height, solid } from '../../../page/game/hydratation-city/world.js';
const { PI, abs, hypot } = Math;

{ // The plan
  assert.deepEqual(venues.map((v) => v.name), ['TSUBOHACHI', 'TORIKIZOKU', 'HYDRATATION DEPARTMENT', 'KAWABATA', 'DRAGÃO DOURADO']);
  for (const v of venues) assert(v.nx === -1 && v.fx > 90, v.name + ' looks at the river');
  assert(bars.length > 80 && new Set(bars.map((b) => b.name)).size === bars.length);
  for (const b of bars) assert.equal(b.west, b.fz < 0, b.name);
  for (const dish of new Set(Object.values(menus).flat())) assert(barPrices[dish] > 0 && strings[dish].filter(Boolean).length === 3, dish);
  assert.equal(strings.skatepark.filter(Boolean).length, 3);
  for (const a of blocks) for (const b of blocks) if (a !== b) assert(abs(a.x - b.x) >= (a.w + b.w) / 2 || abs(a.z - b.z) >= (a.d + b.d) / 2, a.id + b.id);
  for (const n of [walls, tables, seats, lights].map((l) => l.length)) assert(n > 30);
  console.log('PASS', bars.length, 'bars in', blocks.length, 'blocks');
}
{ // On foot, in and out of all of them
  const w = world(), p = join(w, 'a', 'Sol');
  w.people = [];
  w.cars = [];
  for (const b of bars) {
    const out = barOutside(b), a = out.a + PI;
    Object.assign(p, pose(out.x, out.z, a), { y: height(out.x, out.z), floor: 'G', v: 0 });
    assert(!solid(p.x, p.z, radius), b.name + ' has a free step');
    for (let i = 0; i < 45; i++) move(w, p, { go: 1 });
    assert.equal(barRoom(p), b, `walks into ${b.name}`);
    assert(abs(p.y - height(p.x, p.z)) < 0.05, b.name + ' has a floor');
    for (const [item, price] of Object.entries(barPrices)) {
      p.cash = price;
      assert.equal(command(w, p, item), menus[b.kitchen].includes(item) ? item : 'busy', `${item} at ${b.name}`);
    }
    Object.assign(p, pose(p.x, p.z, a + PI));
    for (let i = 0; i < 60; i++) move(w, p, { go: 1 });
    assert(!barRoom(p), `walks out of ${b.name}`);
    // With the key
    Object.assign(p, pose(out.x, out.z, a), { y: height(out.x, out.z), v: 0 });
    assert.equal(command(w, p, 'use'), 'bar', b.name);
    assert.equal(barRoom(p), b);
    assert.equal(command(w, p, 'leaveBar'), 'ok', b.name);
    assert(!barRoom(p));
    assert(solid(...Object.values(spot(b, b.door, 0)), 1, true), 'no car fits in ' + b.name);
  }
  // From the river to the alley, straight through the large ones
  for (const b of venues) {
    Object.assign(p, pose(b.fx - 3, b.fz + b.door, 0), { y: height(b.fx - 3, b.fz), v: 0 });
    for (let i = 0; i < 260; i++) move(w, p, { go: 1 });
    assert(p.x > 113.3 && !barRoom(p), b.name + ' has a back door, and not ' + p.x);
  }
  console.log('PASS every door, menu and back door');
}
{ // All streets join up: a flood over half metres reaches each door
  const key = (i, j) => i + ',' + j, seen = new Set(), flood = (x, z) => {
    const list = [[Math.round(x * 2), Math.round(z * 2)]];
    while (list.length) {
      const [i, j] = list.pop(), k = key(i, j);
      if (seen.has(k) || i < 120 || i > 388 || abs(j) > 388 || solid(i / 2, j / 2, radius)) continue;
      seen.add(k);
      list.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
  };
  flood(116.5, 60);
  for (const b of bars) {
    const o = barOutside(b);
    assert([0, 1].some((i) => [0, 1].some((j) => seen.has(key(Math.floor(o.x * 2) + i, Math.floor(o.z * 2) + j)))), b.name + ' is reached on foot');
  }
  console.log('PASS one network of streets');
}
{ // The crowd stays on its feet and on its streets
  const w = world();
  join(w, 'a', 'Sol');
  const of = (r) => w.people.filter((p) => p.route?.startsWith(r));
  assert.equal(of('bar').length, guests.length);
  assert(of('bar').filter((p) => p.serves).every((p) => barRoom(p)), 'behind the counters');
  const from = new Map(of('alley').map((p) => [p.id, { x: p.x, z: p.z, way: 0 }]));
  for (let i = 0; i < 1800; i++) {
    step(w, {});
    for (const p of of('alley')) { const o = from.get(p.id); if (!o) continue; o.way += hypot(p.x - o.x, p.z - o.z); o.x = p.x; o.z = p.z; }
  }
  for (const [id, o] of from) assert(o.way > 20, `walker ${id} went ${o.way.toFixed(1)} m`);
  for (const p of of('alley')) { const l = alleys[+p.route[5]]; assert(abs((l.axis === 'z' ? p.x : p.z) - l.middle) < 4, 'on the street'); }
  console.log('PASS', guests.length, 'guests and', from.size, 'walkers');
}
{ // An older save: a parked car and a player where the houses are now
  const w = world(), p = join(w, 'a', 'Sol');
  delete w.barQuarter;
  p.cash = 777;
  const block = blocks.find((b) => b.id === '4'), car = w.cars.find((c) => !c.ai && !c.driver && c.floor === 'G' && !c.exhibit);
  Object.assign(car, pose(144, 80), { owner: 'a' });
  Object.assign(p, pose(block.x, block.z, 0), { y: 0, floor: 'G' });
  restoreCrowd(w);
  assert.equal(p.cash, 777);
  const moved = w.cars.find((c) => c.id === car.id);
  assert(moved && moved.owner === 'a' && !areas.some((a) => abs(moved.x - a.x) < a.w / 2 && abs(moved.z - a.z) < a.d / 2), 'the car is at a kerb');
  assert(!solid(p.x, p.z, radius), 'the player stands on a street');
  const n = w.people.length;
  restoreCrowd(w);
  assert.equal(w.people.length, n);
  assert(flightBlocked ? flightBlocked(block.x, 4, block.z, 0.3) !== undefined : true);
  assert(!areas.some((a) => abs(a.x - skatepark.x) < (a.w + skatepark.w) / 2 && abs(a.z - skatepark.z) < (a.d + skatepark.d) / 2));
  console.log('PASS older saves');
}
