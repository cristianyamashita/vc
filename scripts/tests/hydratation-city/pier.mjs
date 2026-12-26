// The pier with its amusement park: the deck, the five rides, the stalls, the
// moorings for boats and the people who stroll there.
import assert from 'node:assert/strict';

const base = new URL('../../../page/game/hydratation-city/', import.meta.url);
const load = (name) => import(new URL(name, base));
const { action, command, join, move, step, restoreCrowd, world, dt } = await load('core.js');
const W = await load('world.js');
const P = await load('pier.js');
const { boatOf, docks, marinas, pierDock } = await load('harbor.js');
const { clearStep, walk, walkers } = await load('contacts.js');
const { benches } = await load('gestures.js');
const { createPilot } = await load('pilot.js');
const { sea, shore, villas } = await load('shore.js');
const { accessRoads, avenue, crossings, resorts } = await load('seafront.js');
const { gestureOf } = await load('gestures.js');
const { dist, height, point, regional, solid, terrain } = W;
const { X, rides, top } = P;

const run = (w, ticks, input = {}, until) => {
  for (let i = 0; i < ticks; i++) {
    step(w, input);
    if (until?.()) return i + 1;
  }
  return until ? 0 : ticks;
};
// Without traffic and passers-by, which these parts do not need
const quiet = () => {
  const w = world();
  w.people.length = w.cars.length = 0;
  return w;
};
const visitor = (w, x, z, more) => Object.assign(join(w, 'a', 'Ana'), { x, z, y: height(x, z), floor: 'G', v: 0, a: Math.PI / 2, cash: 500, ...more });
const stand = (w, p, x, z) => Object.assign(p, { x, z, y: height(x, z), floor: 'G', v: 0 });

// -------------------------------------------------------------------- Deck
{
  assert(X > resorts[0].ground.x + resorts[0].ground.w / 2 && X - resorts[0].ground.x < 700, 'just east of the resort at the beach');
  assert(!villas.some((v) => Math.abs(v.x - X) < 8 + 7.6), 'between two huts');
  assert(P.head.z1 > shore + 200, 'far out over the sea');
  assert.equal(height(X, 5100), top);
  assert(terrain(X, 4940) < top - 1 && terrain(X, 5100) === sea, 'the beach and the sea go on below it');
  assert.equal(W.floor({ x: X, y: top, z: 5100, floor: 'G' })?.id ?? 'G', 'G');
  // Walk from the promenade to the end, with nothing in the way
  const w = quiet(), p = visitor(w, X + 0.9, 4843);
  let highest = 0;
  run(w, 2400, { a: { go: 1, run: true } }, () => ((highest = Math.max(highest, p.y)), p.z > 5190));
  assert(p.z > 5190 && Math.abs(p.y - top) < 0.05, `reaches the head: ${p.z.toFixed(0)}`);
  // The railing holds at every side. Over it, with a jump, there is the sea:
  // nobody gets hurt, and one can swim ashore, below the pier as well.
  for (const [x, z, a] of [[X - 5, 5100, Math.PI], [X + 5, 5140, 0], [X + 20, 5225, Math.PI / 2], [X + 88, 5040, 0], [X + 50, 5086, Math.PI / 2], [X - 50, 5143, Math.PI / 2]]) {
    stand(w, p, x, z);
    p.a = a;
    run(w, 90, { a: { go: 1, run: true } });
    assert(P.onPier(p.x, p.z), `stays on the pier at ${x - X},${z}`);
    run(w, 60, { a: { go: 1, run: true, jump: true } });
    if (P.onPier(p.x, p.z)) continue;
    run(w, 60);
    assert(W.depthOf(p) > 1 && !p.fall && !p.damage, 'a dive');
    // On the beach the pier rests on a wall, so the way back is around it.
    const way = [[X + 115, 5035], [X + 115, 4985]];
    for (let i = 0; i < 200 && way.length; i++) {
      const [u, v] = way[0];
      p.a = Math.atan2(v - p.z, u - p.x);
      run(w, 15, { a: { go: 1 } });
      if (Math.hypot(u - p.x, v - p.z) < 3) way.shift();
    }
    assert(p.z < 5000 && W.depthOf(p) === 0, `back on the beach from ${x - X},${z}: ${(p.x - X).toFixed(0)},${p.z.toFixed(0)}`);
  }
  // Down the gangway to the pontoon
  stand(w, p, X - 6, 5140);
  p.a = Math.PI;
  run(w, 600, { a: { go: 1 } }, () => p.x < X - 40);
  assert(p.x < X - 40 && Math.abs(p.y - P.low) < 0.05);
  // Cars stay out: bollards at the gate, a wall towards the sand
  const c = Object.assign(world().cars.find((o) => o.type === 'tesla'), { x: X, z: 4840, y: height(X, 4840), a: Math.PI / 2, v: 0, floor: 'G' });
  w.cars.push(c);
  stand(w, p, X + 2.5, 4840);
  c.driver = p.id;
  let furthest = 0;
  run(w, 300, { a: { go: 1 } }, () => ((furthest = Math.max(furthest, c.z)), false));
  assert(furthest < 4851, `the bollards stop a car: ${furthest.toFixed(1)}`);
  Object.assign(c, { x: X - 30, z: 4925, y: height(X - 30, 4925), a: 0, v: 0, floor: 'G', damage: 0 });
  delete c.wreck;
  run(w, 240, { a: { go: 1 } });
  assert(!P.onPier(c.x, c.z), 'nor does it climb up from the beach');
}
console.log('PASS the deck, its railings and the way in');

// ------------------------------------------------------------------- Rides
{
  for (const kind of P.rideKinds) {
    const { gate, seats, run: length, rest } = rides[kind], cycle = length + rest;
    assert(P.onPier(gate.x, gate.z) && !solid(gate.x, gate.z, 0.36, false), kind + ': the gate is free');
    for (let seat = 0; seat < seats; seat++) {
      let before = P.seatPose(kind, seat, -1);
      for (let tick = 0; tick <= cycle; tick++) {
        const q = P.seatPose(kind, seat, tick);
        const moved = Math.hypot(q.x - before.x, q.y - before.y, q.z - before.z);
        assert(moved < 0.75, `${kind} ${seat} jumps ${moved.toFixed(2)} m at ${tick}`);
        assert(q.y > top - 0.05, `${kind} ${seat} below the deck at ${tick}`);
        assert(q.x > P.park.x0 && q.x < P.park.x1 && q.z > P.park.z0 && q.z < P.park.z1, `${kind} leaves the park`);
        before = q;
      }
      assert(dist(P.seatPose(kind, seat, 0), P.seatPose(kind, seat, cycle)) < 0.01, 'it comes back');
    }
  }
  // The rides do not touch each other.
  const seen = P.rideKinds.map((kind) => {
    const list = [];
    for (let tick = 0; tick < rides[kind].run + rides[kind].rest; tick += 5) list.push(P.seatPose(kind, 0, tick));
    return list;
  });
  for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) for (const a of seen[i]) for (const b of seen[j])
    assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.4, P.rideKinds[i] + ' and ' + P.rideKinds[j]);
  // The coaster climbs, races down and keeps clear of its own track.
  let fast = 0;
  for (let t = rides.coaster.rest; t < rides.coaster.rest + P.lapTicks; t++) fast = Math.max(fast, P.coasterSpeed(t));
  assert(fast > 13 && fast < 22, 'top speed ' + fast);
  for (let s = 0; s < P.trackLength; s += 1.5) for (let k = s + 14; k < Math.min(P.trackLength, s + P.trackLength - 14); k += 1.5) {
    const a = P.track(s), b = P.track(k);
    assert(Math.hypot(a.x - b.x, a.z - b.z) > 2.4 || Math.abs(a.y - b.y) > 3, `the track meets itself at ${s} and ${k}`);
  }
}
for (const kind of P.rideKinds) {
  const { gate, price, run: length } = rides[kind], w = quiet(), p = visitor(w, gate.x, gate.z);
  assert.equal(P.rideAt(p), kind);
  assert.equal(action(w, p), 'funRide');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.cash, 500, 'nothing is charged in the queue');
  assert(kind === 'wheel' || action(w, p) === 'leaveQueue', 'one can leave the queue');
  assert(run(w, length + 400, {}, () => P.funRide(w, p)), kind + ': gets on');
  assert.equal(p.cash, 500 - price);
  assert(!walkers(w).includes(p), 'nobody bumps into them');
  assert.equal(command(w, p, 'portMenu'), 'busy');
  const from = { ...p };
  let far = 0;
  const took = run(w, length + 400, { a: { go: 1, turn: 1 } }, () => {
    far = Math.max(far, Math.hypot(p.x - from.x, p.y - from.y, p.z - from.z));
    return !P.funRide(w, p);
  });
  assert(took > length * 0.9 && took < length + 330, `${kind} takes ${took} ticks`);
  assert(far > 7, kind + ' goes somewhere: ' + far.toFixed(1));
  assert(dist(p, gate) < 3 && Math.abs(p.y - top) < 0.02 && p.floor === 'G', 'back at the gate');
}
{
  // Two friends get two seats. Someone without money stays in front.
  const w = quiet(), { gate } = rides.coaster, p = visitor(w, gate.x, gate.z), q = Object.assign(join(w, 'b', 'Bia'), { x: gate.x, z: gate.z + 1.4, y: top, floor: 'G', cash: 3 });
  assert.equal(command(w, q, 'use'), 'poor');
  q.cash = 90;
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(command(w, q, 'use'), 'ok');
  assert(run(w, 3000, {}, () => P.funRide(w, p) && P.funRide(w, q)));
  assert.notEqual(P.funRide(w, p).seat, P.funRide(w, q).seat);
  // The state survives a save, and whoever left is not on it any more.
  const copy = JSON.parse(JSON.stringify(w));
  run(w, 200);
  assert.deepEqual(P.seatPose('coaster', P.funRide(w, p).seat, w.tick).x, p.x);
  restoreCrowd(copy);
  assert(P.funRide(copy, copy.players.a), 'still riding after loading');
  assert.equal(command(w, p, 'reset'), 'ok');
  assert(!P.funRide(w, p) && !P.onPier(p.x, p.z), 'going home ends the ride');
  // Walking away from the queue
  const v = quiet(), r = visitor(v, rides.ship.gate.x, rides.ship.gate.z);
  v.tick = rides.ship.rest + 30;
  assert.equal(command(v, r, 'use'), 'ok');
  assert(P.funTurn(v, r).wait);
  r.a = Math.PI;
  run(v, 90, { a: { go: 1 } });
  assert(!P.funTurn(v, r) && r.cash === 500);
}
console.log('PASS five rides, the queue, the price and the way out');

// ------------------------------------------------------------------ Stalls
{
  const w = quiet(), p = visitor(w, X, 4900);
  for (const s of P.stalls) {
    stand(w, p, s.x + Math.cos(s.a) * 2.4, s.z + Math.sin(s.a) * 2.4);
    assert(!solid(p.x, p.z, 0.36, false), 'room in front of ' + s.kind);
    if (!P.snacks[s.kind]) continue;
    p.damage = 0.5;
    const { cash } = p;
    assert.equal(action(w, p), 'snack');
    assert(['cheers', 'ateSnack'].includes(command(w, p, 'use')));
    assert.equal(p.cash, cash - P.snackPrice);
    assert(!p.damage && p.barItem);
  }
  for (const s of P.pierSeats) assert(benches.some((b) => b.x === s.x && b.z === s.z));
  const s = P.pierSeats[2];
  stand(w, p, s.x + Math.cos(s.a) * 0.9, s.z + Math.sin(s.a) * 0.9);
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(gestureOf(w, p)?.kind, 'bench');
}
console.log('PASS snacks and benches');

// ------------------------------------------------------------------- Boats
{
  assert.equal(docks.at(-1), pierDock, 'older saves keep the numbers of their docks');
  assert(marinas.includes(pierDock));
  const w = quiet(), p = visitor(w, pierDock.x, pierDock.z, { cash: 2000 });
  assert.equal(action(w, p), 'portMenu');
  assert.equal(command(w, p, 'speedboat'), 'ok');
  const b = boatOf(w, p);
  // Out to sea, back again, and leave it
  run(w, 200, { a: { go: 1 } });
  assert(dist(b, pierDock.berth) > 40, 'the way out is free: ' + dist(b, pierDock.berth).toFixed(0));
  Object.assign(b, { x: pierDock.berth.x + 9, z: pierDock.berth.z + 14, v: 0 });
  Object.assign(p, { x: b.x, z: b.z });
  assert.equal(action(w, p), 'landBoat');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!p.boat && P.onPier(p.x, p.z) && Math.abs(p.y - P.low) < 0.1, 'on the pontoon');
  assert(w.boats.includes(b) && Math.abs(b.z - pierDock.berth.z) < 0.01, 'the boat stays, side by side with the others');
  run(w, 3000);
  assert(w.boats.includes(b));
  const { cash } = p;
  assert.equal(command(w, p, 'boardBoat'), 'ok');
  assert.equal(p.boat, b.id);
  assert.equal(p.cash, cash, 'and is boarded again for free');
  // A boat does not pass below the deck.
  Object.assign(b, { x: X - 30, z: 5110, a: 0, v: 0 });
  run(w, 200, { a: { go: 1 } });
  assert(b.x < X - 8, 'the piles stop it');
  // At the other marinas the boat goes back to the owner of the marina.
  const beach = docks.find((d) => d.place === 'beach');
  Object.assign(b, { ...beach.berth, v: 0 });
  Object.assign(p, { x: b.x, z: b.z });
  assert.equal(command(w, p, 'landBoat'), 'ok');
  assert(!w.boats.includes(b));
}
console.log('PASS boats are rented, moored and boarded again');

// --------------------------------------------------------- People and the GPS
{
  const w = world(), there = () => w.people.filter((p) => p.route?.startsWith('pier'));
  assert.equal(there().length, P.visitors.length);
  assert.equal(new Set(w.people.map((p) => p.id)).size, w.people.length);
  const p = visitor(w, X, 5060), from = there().map((o) => ({ ...o }));
  run(w, 1800);
  assert(there().every((o) => P.onPier(o.x, o.z) && Math.abs(o.y - height(o.x, o.z)) < 0.05), 'they stay on the pier');
  assert(there().filter((o, i) => dist(o, from[i]) > 4).length >= P.visitors.length * 0.7, 'and walk about');
  // They also come to a world that was saved before the pier was built.
  const old = JSON.parse(JSON.stringify(w));
  old.people = old.people.filter((o) => !o.route?.startsWith('pier'));
  delete old.funRides;
  restoreCrowd(old);
  assert.equal(old.people.filter((o) => o.route?.startsWith('pier')).length, P.visitors.length);

  // The autopilot stops at the arch.
  const v = quiet(), d = visitor(v, X, 4843), c = world().cars.find((o) => o.type === 'tesla'), q = point(regional, accessRoads[0].station - 300);
  v.cars.push(Object.assign(c, q, { driver: d.id, floor: 'R', fast: true }));
  let result, k = 0;
  const pilot = createPilot((m) => (result = m));
  assert(pilot.start(c, P.pier.arrival));
  for (; pilot.active && k < 9000; k++) {
    move(v, d, pilot.controls(v, c, {}, dt));
    v.tick++;
  }
  assert.equal(result, 'arrived');
  assert(Math.abs(c.x - X) < 25 && Math.abs(c.z - avenue.z) < avenue.half, 'on the avenue in front of the arch');
  assert(crossings.some((x) => Math.abs(x - X) < 1), 'where one can cross');
}
console.log('PASS people on the pier, and the way there by car');
