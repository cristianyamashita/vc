// The elevated roads: a rail along every edge with a drop beside it, and people
// on foot up there who leave their car, stop another one and take it.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { action, availableSeat, command, join, nearest, restoreCrowd, step, vehicle, world } = await import(root + 'core.js');
const { ringLane } = await import(root + 'lanes.js');
const { inCustody } = await import(root + 'officers.js');
const { report } = await import(root + 'police.js');
const { deckUnder, elevated, groundBelow, hasBarrier, height, nearby, paths, point, railed, railRuns, regional } = await import(root + 'world.js');

const roads = paths.filter((p) => p !== regional), deck = (id) => paths.find((p) => p.id === id);
const at = (path, s, o = 0) => {
  const q = point(path, s);
  return { x: q.x - Math.sin(q.a) * o, z: q.z + Math.cos(q.a) * o, y: q.y, a: q.a, floor: path.id, v: 0 };
};
function scene(place) {
  const w = world(), p = join(w, 'p', 'Kai');
  w.people = [];
  w.cars = [];
  if (place) Object.assign(p, place);
  return { w, p };
}
const run = (w, seconds, input = {}, until) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    step(w, { p: input });
    if (until?.()) return i / 30;
  }
};

{
  // No hole beside a drop, and what is drawn is what holds a car back.
  let metres = 0;
  for (const path of roads)
    for (const side of [-1, 1]) {
      const runs = railRuns(path, side);
      const drawn = (s) => runs.some((r) => r === path.pts || (s >= r[0].s - 0.2 && s <= r.at(-1).s + 0.2));
      for (let s = 0; s <= path.len; s += 1.7) {
        const q = at(path, s, side * (path.width / 2 + 0.3)), y = q.y;
        // Where two roads part, the rail begins at the tip, to within a car's width.
        const beside = [-2, 0, 2].some((d) => {
          const e = at(path, s + d, side * (path.width / 2 + 0.05));
          return nearby(e.x, e.z).some((r) => r.id !== path.id && Math.abs(r.y - e.y) < 1.4);
        });
        const foot = path.id.startsWith('A') && s <= 10;
        if (!beside && y - height(q.x, q.z) > 0.5 && !foot) {
          assert.ok(drawn(s), `${path.id} has a hole at ${s.toFixed(0)} m`);
          if (!hasBarrier(path, side, Object.assign(point(path, s), { s }))) metres += 1.7;
        }
        if (Math.abs(s % 5) < 1.7 && s > 2 && s < path.len - 2 && railed(path, side, s - 1) && railed(path, side, s + 1)) assert.ok(drawn(s));
      }
    }
  assert.ok(metres > 1500);
  console.log(`PASS every edge of the expressways has its rail, ${Math.round(metres)} m of it where there was a hole`);
}

{
  // Out of the car anywhere up there, on foot between the rails, and back in.
  let places = 0;
  for (const path of roads)
    for (const share of [0.12, 0.5, 0.83])
      for (const lane of [-1, 1]) {
        const { w, p } = scene();
        const spot = at(path, path.len * share, lane * path.width / 4);
        if (spot.y - height(spot.x, spot.z) < 3) continue;
        const c = { ...vehicle('mine', 'car', 0, 0), ...spot, owner: 'p', driver: 'p' };
        w.cars.push(c);
        Object.assign(p, { x: c.x, y: c.y, z: c.z, a: c.a, floor: c.floor });
        assert.equal(action(w, p), 'exit');
        assert.equal(command(w, p, 'exit'), 'ok');
        assert.ok(elevated(p.floor) && Math.abs(p.y - spot.y) < 1, `${path.id}: ${p.floor} ${p.y}`);
        assert.equal(action(w, p), 'enter');
        turns: for (let i = 0; i < 8; i++) {
          p.a = spot.a + (i * Math.PI) / 4;
          for (let k = 0; k < 30; k++) {
            const y = p.y;
            step(w, { p: { go: 1, run: 1 } });
            if (p.floor === 'G') {
              // Some of them come down to the ring road, and there the way is open.
              assert.ok(Math.abs(p.y - y) < 0.5 && nearby(p.x, p.z, 25).some((r) => r.p === regional), `${path.id} fell at ${p.x},${p.z}`);
              break turns;
            }
            assert.ok(p.y - deckUnder(p).y > -0.3 && p.y - deckUnder(p).y < 1.8, `${path.id}: ${p.y} at ${p.x},${p.z}`);
          }
        }
        places++;
      }
  assert.ok(places > 100);
  console.log(`PASS out of the car, on foot and kept in by the rail at ${places} places`);
}

{
  // From the street up a ramp to the ring and back down, all on foot.
  const ramp = deck('A600/1/1'), { w, p } = scene();
  const steer = (s) => {
    const q = point(ramp, s);
    p.a = Math.atan2(q.z - p.z, q.x - p.x);
  };
  const start = at(ramp, 0);
  Object.assign(p, { x: start.x - Math.cos(start.a) * 4, z: start.z - Math.sin(start.a) * 4, floor: 'G' });
  p.y = height(p.x, p.z);
  for (let s = 2; s < ramp.len - 20; s += 2) {
    steer(s);
    assert.notEqual(run(w, 3, { go: 1, run: 1 }, () => Math.hypot(p.x - point(ramp, s).x, p.z - point(ramp, s).z) < 1.5), undefined, 'stuck at ' + s);
  }
  assert.ok(elevated(p.floor) && p.y - height(p.x, p.z) > 5, p.floor + ' ' + p.y);
  for (let s = ramp.len - 24; s >= -4; s -= 2) {
    const q = s > 0 ? point(ramp, s) : { x: start.x + Math.cos(start.a) * s, z: start.z + Math.sin(start.a) * s };
    p.a = Math.atan2(q.z - p.z, q.x - p.x);
    assert.notEqual(run(w, 3, { go: 1, run: 1 }, () => Math.hypot(p.x - q.x, p.z - q.z) < 1.5), undefined, 'stuck on the way down at ' + s);
  }
  assert.equal(p.floor, 'G');
  assert.ok(Math.abs(p.y - height(p.x, p.z)) < 0.3);
  console.log('PASS up and down a ramp on foot');
}

{
  // A jump goes over the rail, and the fall is a long one. Without it, the rail holds.
  const path = deck('II'), spot = at(path, 700, 9.4);
  const { w, p } = scene({ ...spot, a: spot.a + Math.PI / 2 });
  const high = p.y - height(p.x, p.z);
  run(w, 1.5, { go: 1, run: 1 });
  assert.equal(p.floor, 'II');
  run(w, 0.4, { jump: 1 });
  assert.ok(p.y > groundBelow(p) + 0.2);
  run(w, 1, {});
  assert.ok(Math.abs(p.y - groundBelow(p)) < 0.05 && p.floor === 'II');
  run(w, 0.9, { go: 1, run: 1, jump: 1 });
  assert.equal(p.floor, 'G');
  run(w, 3.2, {});
  assert.ok(Math.abs(p.y - height(p.x, p.z)) < 0.6);
  assert.ok(high < 10 || p.fall?.fatal || p.hospitalUntil, `a fall of ${high.toFixed(1)} m`);
  console.log(`PASS over the rail only with a jump, ${high.toFixed(0)} m down`);
}

{
  // Somebody on foot in the lane stops the traffic of the ring and takes a car.
  for (const [id, from] of [['I', 400], ['II', 5700], ['II', 1650]]) {
    const path = deck(id), { w, p } = scene();
    const c = { ...vehicle('other', 'car', 0, 0), ...ringLane(path, from), s: from, loop: id, floor: id, ai: true, v: 24 };
    w.cars.push(c);
    Object.assign(p, ringLane(path, from + 90), { floor: id, v: 0 });
    const waited = run(w, 14, {}, () => Math.abs(c.v) < 0.05 && nearest(w, p));
    assert.ok(waited !== undefined && !p.fall, `${id} at ${from}: ${c.v}`);
    assert.equal(availableSeat(w, p), c);
    assert.equal(action(w, p), 'steal');
    assert.equal(command(w, p, 'steal'), 'ok');
    assert.ok(c.driver === 'p' && !c.ai && !c.loop && c.stolen === 'p');
    const s = nearby(c.x, c.z).find((r) => r.id === id).s;
    run(w, 3, { go: 1 });
    assert.ok(nearby(c.x, c.z).find((r) => r.id === id).s > s + 5);
  }
  console.log('PASS traffic stops for somebody on the ring, who then steals the car');
}

{
  // A lift from a driver on the ring ends up there too.
  const path = deck('I'), { w, p } = scene();
  const c = { ...vehicle('other', 'car', 0, 0), ...ringLane(path, 900), s: 900, loop: 'I', floor: 'I', ai: true };
  w.cars.push(c);
  Object.assign(p, ringLane(path, 904), { floor: 'I', v: 0 });
  assert.equal(command(w, p, 'ride'), 'ok');
  run(w, 4);
  assert.ok(c.v > 5);
  command(w, p, 'requestStop');
  assert.notEqual(run(w, 12, {}, () => !c.passenger || action(w, p) === 'exit'), undefined);
  if (c.passenger) assert.equal(command(w, p, 'exit'), 'ok');
  assert.ok(!c.passenger && p.floor === 'I' && Math.abs(p.y - deckUnder(p).y) < 0.1);
  console.log('PASS a passenger gets off on the expressway');
}

{
  // On a board or on skates: the speed of the street, and the rail still holds.
  for (const gear of ['skate', 'roller']) {
    const { w, p } = scene(at(deck('II'), 900, 3.4));
    w.skating = { [p.lot]: gear };
    run(w, 4, { go: 1 });
    assert.ok(p.v > 6 && p.floor === 'II', `${gear} ${p.v}`);
    p.a += 0.9;
    run(w, 5, { go: 1 });
    assert.ok(deckUnder(p) && Math.abs(p.y - groundBelow(p)) < 0.1, gear + ' stays on the road');
  }
  console.log('PASS skating on the expressway');
}

{
  // A saved game with somebody up there, and one from a deck that is gone.
  const { w, p } = scene(at(deck('II'), 3000, 4));
  const copy = JSON.parse(JSON.stringify(w));
  restoreCrowd(copy);
  assert.equal(copy.players.p.floor, 'II');
  assert.ok(Math.abs(copy.players.p.y - p.y) < 0.1);
  Object.assign(copy.players.p, { x: 40, z: 12 });
  restoreCrowd(copy);
  assert.equal(copy.players.p.floor, 'G');
  assert.ok(Math.abs(copy.players.p.y - height(40, 12)) < 0.1);
  console.log('PASS a save keeps the place on the expressway');
}

{
  // A patrol drives up the ramps and makes the arrest there.
  const { w, p } = scene(at(deck('I'), 700, 5));
  w.cars = world().cars.filter((c) => c.police);
  p.cash = 400;
  report(w, p, p);
  const taken = run(w, 150, {}, () => inCustody(p));
  assert.ok(taken !== undefined, JSON.stringify(p.pursuit));
  assert.equal(p.floor, 'I');
  assert.notEqual(run(w, 60, {}, () => !inCustody(p)), undefined);
  assert.ok(p.floor === 'G' && p.bill);
  console.log(`PASS arrested on the expressway after ${taken.toFixed(0)} s`);
}
