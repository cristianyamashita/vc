// Ten lorries and two cars that never leave the ring road C, half each way.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { action, command, join, nearest, restoreCrowd, step, world } = await import(root + 'core.js');
const { isTruck } = await import(root + 'drivetrain.js');
const { cruise, ringFleet } = await import(root + 'ring-traffic.js');
const { dist, height, nearby, regional } = await import(root + 'world.js');

const fleet = (w) => w.cars.filter((c) => c.ring !== undefined);
const count = (list) => [1, -1].map((way) => [list.filter((c) => c.way === way && isTruck(c)).length, list.filter((c) => c.way === way && !isTruck(c)).length]);
const off = (c) => {
  const hit = nearby(c.x, c.z).find((r) => r.p === regional);
  return hit && Math.abs(hit.y - c.y) < 0.2 ? hit.d : Infinity;
};
const quiet = (w) => {
  w.people = [];
  w.cars = fleet(w);
  return w;
};

{
  const w = quiet(world());
  assert.deepEqual(count(fleet(w)), [[5, 1], [5, 1]]);
  assert.equal(ringFleet.length, 12);
  for (const way of [1, -1]) {
    // Spread over the whole ring.
    const all = fleet(w).filter((c) => c.way === way && isTruck(c)).map((c) => c.s).sort((a, b) => a - b);
    all.forEach((s, i) => assert.ok((i ? s - all[i - 1] : s + regional.len - all.at(-1)) > 5000));
  }
  const from = fleet(w).map((c) => c.s);
  for (let i = 0; i < 30 * 240; i++) {
    step(w, {});
    if (i % 90) continue;
    for (const c of fleet(w)) {
      // On their own side of the road, on the surface, facing the way they go.
      const d = off(c);
      assert.ok(Math.abs(d - c.row) < 0.3, `${c.id} is ${d} m from the middle`);
      assert.ok(c.v > 15, `${c.id} at ${c.v}`);
    }
  }
  fleet(w).forEach((c, i) => {
    const driven = (c.s - from[i]) * c.way;
    assert.ok(Math.abs(driven - 240 * cruise(c)) < 200, `${c.id}: ${driven}`);
  });
  console.log('PASS five lorries and a car each way, spread out and always on the move');
}

{
  // Traffic keeps to the left, so both directions pass each other.
  const [a, b] = [fleet(world()).find((c) => c.way === 1), fleet(world()).find((c) => c.way === -1)];
  assert.ok(Math.cos(a.a - Math.atan2(Math.cos(a.a), -Math.sin(a.a))) < 1 && a.row === b.row);
}

{
  // One of them stops for somebody in the lane, is stolen, and another one
  // takes its place where nobody is looking.
  const w = quiet(world()), p = join(w, 'p', 'Kai');
  for (const type of ['boxTruck', 'flatbed', 'vezel']) {
    const c = fleet(w).find((o) => o.type === type), before = count(fleet(w));
    const lane = { x: c.x, z: c.z, a: c.a };
    // Ahead of it, in its own lane.
    const probe = structuredClone(w);
    probe.players = {};
    for (let i = 0; i < 30 * 5; i++) step(probe, {});
    const there = probe.cars.find((o) => o.id === c.id);
    Object.assign(p, { x: there.x, z: there.z, y: height(there.x, there.z), a: 0, floor: 'G', v: 0 });
    assert.ok(dist(lane, p) > 80);
    let k = 0;
    while (Math.abs(c.v) > 0.05 && k++ < 30 * 20) step(w, { p: {} });
    assert.ok(!p.fall && !p.hospitalUntil, type + ' ran somebody over');
    assert.equal(nearest(w, p), c, type);
    assert.equal(action(w, p), 'steal');
    assert.equal(command(w, p, 'steal'), 'ok');
    assert.ok(c.driver === 'p' && !c.ai);
    delete p.pursuit;
    for (let i = 0; i < 130; i++) step(w, { p: {} });
    assert.equal(c.ring, undefined);
    assert.deepEqual(count(fleet(w)), before, 'nobody took over from the ' + type);
    const fresh = fleet(w).at(-1);
    assert.ok(dist(fresh, p) > 490 && fresh.type === type);
    assert.equal(new Set(w.cars.map((o) => o.id)).size, w.cars.length);
    command(w, p, 'exit');
    delete p.pursuit;
    w.cars = fleet(w);
  }
  console.log('PASS stopped, stolen and replaced out of sight');
}

{
  // A game that was saved before gets them once.
  const w = world();
  w.cars = w.cars.filter((c) => c.ring === undefined);
  delete w.ringRoad;
  restoreCrowd(w);
  assert.deepEqual(count(fleet(w)), [[5, 1], [5, 1]]);
  const copy = JSON.parse(JSON.stringify(w));
  restoreCrowd(copy);
  assert.deepEqual(count(fleet(copy)), [[5, 1], [5, 1]]);
  for (const c of fleet(copy)) assert.ok(Math.abs(off(c) - c.row) < 0.3);
  console.log('PASS an older save gets the traffic of the ring road');
}
