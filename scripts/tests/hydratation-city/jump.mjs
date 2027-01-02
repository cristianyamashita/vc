// Jumping on foot, on a skateboard and on inline skates, and what can be climbed.
import assert from 'node:assert/strict';
import { towerWalls } from '../../../page/game/hydratation-city/sky-tower.js';
const root = '../../../page/game/hydratation-city/';
const { catalog, command, join, leave, restoreCrowd, roomInput, step, vehicle, world } = await import(root + 'core.js');
const { airborne, planters, support } = await import(root + 'footing.js');
const { bodyTop, climbable, roof } = await import(root + 'car-tops.js');
const { halfLength, walk } = await import(root + 'contacts.js');
const { premiumModels, neighborhoodModels } = await import(root + 'drivetrain.js');
const { benches, gestureOf } = await import(root + 'gestures.js');
const { blockProps, landmarks, yard } = await import(root + 'roadside.js');
const { entranceAt, addresses } = await import(root + 'addresses.js');
const { createRoomMotion } = await import(root + 'room-motion.js');
const { poolBy } = await import(root + 'yard-pools.js');
const { manorAt } = await import(root + 'manor-plan.js');
const { buildings, deckBelow, fixtures, height, lowWalls, medians, river, solid } = await import(root + 'world.js');

function scene(gear) {
  const w = world(), p = join(w, 'p', 'Kai');
  w.people = [];
  w.cars = [];
  p.owned.push('skate');
  if (gear) w.skating[p.lot] = gear;
  return { w, p };
}
const put = (p, x, z, a = 0) => Object.assign(p, { x, z, y: height(x, z), a, v: 0, floor: 'G' });
const above = (p) => p.y - height(p.x, p.z);
const near = (a, b, e = 0.03) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const run = (w, seconds, input = {}) => {
  let top = 0;
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    step(w, { p: input });
    top = Math.max(top, above(w.players.p));
  }
  return top;
};
const X = 640, Z = 813;

{
  // One jump per press, straight up and back down.
  const { w, p } = scene();
  put(p, X, Z);
  near(run(w, 0.4, { jump: 1 }), 1.04);
  assert.ok(airborne(w, p));
  assert.ok(run(w, 2, { jump: 1 }) > 0.9);
  assert.equal(p.y, height(p.x, p.z));
  assert.ok(!airborne(w, p) && p.x === X && p.z === Z);
  assert.equal(run(w, 1, { jump: 1 }), 0, 'holding the key does not repeat it');
  run(w, 0.1);
  assert.ok(run(w, 0.3, { jump: 1 }) > 0.9);
  // It ends a dance, and there are no gestures in the air.
  run(w, 1);
  command(w, p, 'dance');
  step(w, { p: { jump: 1 } });
  assert.equal(gestureOf(w, p), undefined);
  assert.notEqual(command(w, p, 'dance'), 'ok');
  // The arc does not depend on the direction, and running carries on.
  run(w, 2);
  put(p, X, Z);
  run(w, 0.5, { go: 1, run: 1, jump: 1 });
  near(p.x - X, 3.2, 0.3);
}
{
  // Skates and board jump lower and keep their speed, whatever the keys say.
  for (const [gear, peak] of [['roller', 0.94], ['skate', 0.87]]) {
    const { w, p } = scene(gear);
    put(p, X, Z);
    run(w, 1.4, { go: 1 });
    const v = p.v;
    step(w, { p: { jump: 1, go: -1 } });
    near(run(w, 0.4, { go: -1 }), peak);
    near(p.v, v, 0.02);
    run(w, 1.5, { go: -1 });
    assert.equal(p.v, 0, 'S brakes on the ground');
    // From standstill a hop still gets onto a bench.
    const b = benches[0];
    put(p, b.x - 2.2, b.z);
    run(w, 1, { go: 1 });
    assert.ok(p.x < b.x - 1.5 && !p.v, 'the bench is in the way');
    run(w, 0.8, { go: 1, jump: 1 });
    near(above(p), 0.52);
  }
  // A room on an older server has no jumps: Space brakes as before.
  const { w, p } = scene('roller');
  delete w.jumps;
  put(p, X, Z);
  run(w, 1, { go: 1 });
  assert.equal(run(w, 1.5, { jump: 1, brake: 1 }), 0);
  assert.equal(p.v, 0);
}
{
  // Everything low, one jump away from a free place beside it. What is wide or stands
  // in a narrow cell needs another distance, measured from its edge.
  const { w, p } = scene();
  const climb = (x, z, top, { w: wide = 0, d: deep = 0 } = {}) => {
    let best = 0;
    const starts = [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]], from = (reach) => [[wide / 2 + reach, 0], [-wide / 2 - reach, 0], [0, deep / 2 + reach], [0, -deep / 2 - reach]];
    for (const [dx, dz] of wide ? [...starts, ...from(0.6), ...from(1.6)] : starts) {
      if (solid(x + dx, z + dz, 0.34)) continue;
      w.jumps = {};
      put(p, x + dx, z + dz, Math.atan2(-dz, -dx));
      delete p.sprung;
      for (let i = 0; i < 70; i++) {
        const left = Math.hypot(p.x - x, p.z - z), edge = Math.max(Math.abs(p.x - x) - wide / 2, Math.abs(p.z - z) - deep / 2);
        step(w, { p: { go: +(left > 0.25), jump: +(Math.min(left, edge) < 1.9 && i % 25 < 3) } });
        p.a = Math.atan2(z - p.z, x - p.x);
        if (!airborne(w, p)) best = Math.max(best, above(p));
      }
      if (best > top - 0.05) break;
    }
    assert.ok(Math.abs(best - top) < 0.1, `${x},${z}: ${best} instead of ${top}`);
  };
  for (const b of benches.slice(0, 9)) climb(b.x, b.z, b.seat);
  const pots = buildings.flatMap(planters);
  assert.ok(pots.length > 100);
  // One of each thing that the shops leave outside. Drink machines are too tall.
  const kinds = [...new Map(pots.map((o) => [o.kind, o])).values()];
  assert.ok(kinds.length > 12);
  for (const o of kinds) if (o.h < 1.4) climb(o.x, o.z, o.h);
  const beside = lowWalls().filter((b) => poolBy(b.x, b.z)), veranda = lowWalls().filter((b) => !beside.includes(b) && manorAt(b.x, b.z, 0, 6));
  const hitches = buildings.flatMap((b) => b.trailer?.hitch ?? []);
  const tables = lowWalls().filter((b) => !b.type && !beside.includes(b) && !veranda.includes(b) && !hitches.includes(b) && !towerWalls.includes(b)
    // The walls that carry a bridge end below its road.
    && !deckBelow(b.x, b.z, height(b.x, b.z) + 9));
  // The shops below the lookout tower are too narrow for a run-up, the hall is not.
  for (const b of towerWalls.filter((b) => [0.46, 1.12].includes(b.cover))) climb(b.x, b.z, b.cover);
  assert.ok(beside.length > 100);
  for (const b of beside.filter((_, i) => i % 25 === 0)) climb(b.x, b.z, b.low);
  // The furniture outside the villas, except the big pots at the edge of the stone
  assert.ok(veranda.length > 1000);
  for (const b of veranda.filter((b) => b.low < 1.2).filter((_, i) => i % 131 === 0)) climb(b.x, b.z, b.low);
  for (const b of tables.filter((_, i) => i % 5 === 0)) climb(b.x, b.z, (b.low ?? b.h ?? b.cover) + (b.y === undefined ? 0 : b.y - height(b.x, b.z)), b);
  // The tow bars of the trailers, where the land is not too far below
  assert.equal(hitches.length, 358);
  for (const b of hitches.filter((b) => b.low < 1).filter((_, i) => i % 60 === 0)) climb(b.x, b.z, b.low);
  for (const [x, z, , , h] of fixtures.filter((f) => f[4] < 1.5)) climb(x, z, h);
  for (const o of landmarks.filter((o) => o.kind === 'bollard').slice(0, 3)) climb(o.x, o.z, 0.88);
  const house = buildings.find((b) => b.style === 'house');
  const fence = yard(house.x, house.z).filter((o) => o.kind === 'timber');
  for (const o of fence.slice(0, 3)) climb(o.x, o.z, 1.19);
  const rail = [-2, -1, 0, 1].flatMap((i) => blockProps(i, 0)).find((o) => o.kind === 'rail');
  climb(rail.x, rail.z, 0.98);

  // Walking alone does not climb, but the strip between the lanes is a step.
  const o = fence[0];
  put(p, o.x, o.z - 2, Math.PI / 2);
  assert.equal(run(w, 1.5, { go: 1 }), 0);
  assert.ok(p.z < o.z - 0.3);
  const m = medians[0], u = (m.lo + m.hi) / 2 + 7;
  if (m.east) put(p, u, m.axis - 4, Math.PI / 2);
  else put(p, m.axis - 4, u, 0);
  near(run(w, 1.7, { go: 1 }), 0.23);
  // Residents keep to the flat rules, on the pavement and around the fence.
  const npc = { id: 1, x: o.x, z: o.z - 0.7, y: height(o.x, o.z), floor: 'G' };
  assert.equal(walk(w, npc, 0, 0.3, []), false);
}
{
  // The bonnet and the roof follow the body of each model.
  const { w, p } = scene();
  const types = [...new Set([...Object.keys(catalog), ...Object.keys(premiumModels), ...Object.keys(neighborhoodModels)])]
    .filter((type) => climbable({ type }));
  assert.ok(types.length > 25);
  for (const type of types) {
    const c = vehicle('c' + type, type, X + 6, Z, Math.PI), half = halfLength(c);
    const profile = Array.from({ length: 33 }, (_, i) => roof(c, (i / 16 - 1) * half, half));
    assert.ok(profile.every((h) => h > 0.2 && h < 2.1), type);
    w.cars = [c];
    w.jumps = {};
    put(p, X, Z);
    let on = 0, top = 0;
    for (let i = 0; i < 260; i++) {
      step(w, { p: { go: 1, jump: +(p.x > X + 2 && i % 45 < 3) } });
      if (airborne(w, p) || p.x < c.x - half || p.x > c.x + half) continue;
      on++;
      top = Math.max(top, above(p));
      near(above(p), roof(c, c.x - p.x, half), 0.35);
    }
    assert.ok(on > 5 && top > 0.7, type + ' can be climbed');
  }
  // Nobody stands on two wheels, on a bus or on a truck.
  for (const type of ['moto', 'bus', 'boxTruck']) {
    w.cars = [vehicle('t', type, X + 9, Z, 0)];
    w.jumps = {};
    put(p, X, Z);
    for (let i = 0; i < 150; i++) {
      step(w, { p: { go: 1, jump: +(i % 25 < 3) } });
      if (!airborne(w, p)) assert.equal(above(p), 0, type);
    }
  }
  // A car that drives off leaves the player behind, on the ground and unhurt.
  const c = vehicle('off', 'model3', X, Z, 0);
  w.cars = [c];
  w.jumps = {};
  put(p, X - 0.3, Z);
  p.y += 1.45;
  run(w, 0.5);
  near(above(p), 1.47, 0.05);
  for (let i = 0; i < 60; i++) {
    c.x += 0.2;
    step(w, {});
  }
  assert.equal(above(p), 0);
  assert.ok(!p.fall && !airborne(w, p));
  // On a slope the body leans with the street.
  const tilted = vehicle('hill', 'car', -3940, -2700, 0), half = halfLength(tilted);
  for (let a = 0; a < 6; a += 0.7) {
    tilted.a = a;
    const at = (u) => height(tilted.x + Math.cos(a) * u, tilted.z + Math.sin(a) * u) + roof(tilted, u, half);
    for (const u of [-1.6, 0, 1.6]) near(bodyTop(tilted, u, half), at(u), 0.12);
  }
  // Beside a car and beneath its roof it is still a wall.
  c.x = X + 3.4;
  put(p, X, Z);
  run(w, 1, { go: 1 });
  assert.ok(p.x < c.x - halfLength(c) - 0.3);
}
{
  // Other people are not furniture, nor is the river.
  const { w, p } = scene();
  const q = join(w, 'q', 'Bia');
  put(p, X, Z);
  put(q, X + 1.6, Z);
  let top = 0;
  for (let i = 0; i < 90; i++) {
    step(w, { p: { go: 1, jump: +(i % 25 < 3) } });
    if (!airborne(w, p)) top = Math.max(top, above(p));
  }
  assert.equal(top, 0);
  leave(w, q);
  let x = 0;
  while (river(x, 60)) x += 0.5;
  put(p, x + 3, 60, Math.PI);
  for (let i = 0; i < 150; i++) {
    step(w, { p: { go: 1, run: 1, jump: +(i % 25 < 3) } });
    assert.ok(!river(p.x, p.z));
  }
}
{
  // Rooms, stairs and visited buildings: a hop ends on the same floor.
  const { w, p } = scene();
  const house = buildings.find((b) => b.style === 'house');
  w.houseInteriors = true;
  for (const [floor, base, x, z] of [['H0', 0.16, 4, 5], ['H1', 3.72, -4, 4.4]]) {
    Object.assign(p, { x: house.x + x, z: house.z + z, y: house.y + base, floor, a: 0, v: 0 });
    step(w, {});
    const y = p.y;
    w.jumps = {};
    let top = 0;
    for (let i = 0; i < 60; i++) {
      step(w, { p: { jump: 1, go: +(i < 20) } });
      top = Math.max(top, p.y - y);
      assert.equal(p.floor, floor);
      assert.ok(p.y > y - 0.001);
    }
    near(top, 1.04);
    assert.equal(p.y, y);
    delete p.sprung;
  }
  // The flight of stairs, with a jump every second.
  Object.assign(p, { x: house.x - 4.4, z: house.z - 5.68, y: house.y + 0.16, floor: 'H0', a: 0, v: 0 });
  w.jumps = {};
  for (let i = 0; i < 260 && p.floor !== 'H1'; i++) step(w, { p: { go: 1, jump: +(i % 30 < 3) } });
  assert.equal(p.floor, 'H1');
  run(w, 1);
  near(p.y - house.y, 3.72);
  const door = addresses.find((a) => a.kind !== 'house') ?? addresses[0];
  put(p, door.x, door.z);
  const at = [[0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0], [0, 0]].find(([x, z]) => entranceAt({ ...p, x: door.x + x, z: door.z + z }));
  if (at) {
    put(p, door.x + at[0], door.z + at[1]);
    if (command(w, p, 'enterBuilding') === 'ok') {
      step(w, {});
      const { y, floor } = p;
      w.jumps = {};
      for (let i = 0; i < 50; i++) step(w, { p: { jump: 1 } });
      assert.deepEqual([p.y, p.floor], [y, floor]);
    }
  }
}
{
  // A jump does not outlive a knock, a car, a save or the player.
  const { w, p } = scene();
  put(p, X, Z);
  run(w, 0.2, { jump: 1 });
  p.fall = { tick: w.tick, a: 0 };
  run(w, 1);
  assert.equal(above(p), 0);
  delete p.fall;
  delete p.sprung;
  const c = vehicle('mine', 'car', X + 2, Z + 1.6, 0);
  w.cars = [c];
  run(w, 0.2, { jump: 1 });
  c.driver = p.id;
  p.car = c.id;
  step(w, {});
  assert.ok(!airborne(w, p));
  c.driver = null;
  delete p.car;
  w.cars = [];
  put(p, X, Z);
  run(w, 0.5);
  run(w, 0.2, { jump: 1 });
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  assert.equal(above(saved.players.p), 0);
  for (let i = 0; i < 30; i++) step(saved, {});
  assert.ok(!airborne(saved, saved.players.p));
  leave(w, p);
  step(w, {});
  assert.deepEqual(w.jumps, {});
  const old = world();
  delete old.jumps;
  restoreCrowd(old);
  assert.deepEqual(old.jumps, {});
}
{
  // Random walks around the avenue: always above the ground and never stuck.
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const gear of [undefined, 'roller', 'skate'])
    for (let k = 0; k < 14; k++) {
      const { w, p } = scene(gear);
      const b = benches[k % 9];
      const c = vehicle('r', 'car', b.x + 6, b.z, rnd() * 6);
      w.cars = [c];
      put(p, b.x - 3, b.z + (b.z > 0 ? -2 : 2));
      if (solid(p.x, p.z, 0.34)) continue;
      let input = {};
      for (let i = 0; i < 700; i++) {
        if (i % 12 === 0) input = { go: rnd() < 0.8 ? 1 : -1, side: rnd() * 2 - 1, turn: rnd() * 2 - 1, run: rnd() < 0.4, jump: +(rnd() < 0.5) };
        step(w, { p: input });
        assert.ok(Number.isFinite(p.y) && above(p) > -0.001 && above(p) < 4, `${gear} ${k} ${i}: ${above(p)}`);
      }
      // Whatever is there, a jump and a few steps in some direction get away.
      const from = [p.x, p.z];
      let far = 0;
      for (let d = 0; d < 6 && far < 1.5; d++) {
        p.a = d;
        for (let i = 0; i < 45; i++) step(w, { p: { go: 1, jump: +(i > 20 && i < 24) } });
        far = Math.max(far, Math.hypot(p.x - from[0], p.z - from[1]));
      }
      assert.ok(far > 1.5, `${gear} ${k} stuck at ${from}`);
    }
}
{
  // Rooms accept the key, and other screens draw a smooth arc.
  assert.equal(roomInput({ jump: 1 }).jump, 1);
  assert.equal(roomInput({ jump: 7 }).jump, undefined);
  const { w, p } = scene();
  put(p, X, Z);
  const motion = createRoomMotion(1 / 30), seen = [];
  motion.receive(structuredClone(w));
  for (let i = 0; i < 45; i++) {
    step(w, { p: { jump: +(i > 2 && i < 6) } });
    if (i % 3 === 0) motion.receive(structuredClone(w));
    motion.frame(w.tick - (i % 3), i % 3, 1, 1 / 30);
    seen.push([motion.pose(p).y - height(X, Z), above(p)]);
  }
  assert.ok(Math.max(...seen.map((s) => s[0])) > 0.85);
  assert.ok(Math.min(...seen.map((s) => s[0])) > -0.001);
  for (let i = 1; i < seen.length; i++) assert.ok(Math.abs(seen[i][0] - seen[i - 1][0]) < 0.32, 'jump at ' + i);
  near(seen.at(-1)[0], 0);
}
assert.ok(support(world(), X, Z, height(X, Z)) >= height(X, Z));
console.log('jump ok');
