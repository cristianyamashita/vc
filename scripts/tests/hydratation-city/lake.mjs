// The lake west of the river: the way in by boat, the road around it with its high
// bridge and three ways in, and the five mansions with their piers.
import assert from 'node:assert/strict';

const base = new URL('../../../page/game/hydratation-city/', import.meta.url);
const load = (name) => import(new URL(name, base));
const { action, command, join, move, restoreCrowd, vehicle, world, dt } = await load('core.js');
const W = await load('world.js');
const L = await load('lake.js');
const { createPilot } = await load('pilot.js');
const { boatOf, docks, lakePiers, berths } = await load('harbor.js');
const { blockedGround, roadsideHits } = await load('contacts.js');
const { laneAssist } = await load('lane-assist.js');
const { roadPosts } = await load('roadside.js');
const { clearForFlight } = await load('airfields.js');
const { strings } = await load('strings.js');
const { sea } = await load('shore.js');
const { bank, dist, height, nearby, overpass, paths, point, regional, river, route, solid } = W;
const setup = () => { const w = world(), p = join(w, 'one', 'Ana'); restoreCrowd(w); w.people = []; w.cars = w.cars.filter((c) => c.exhibit); return { w, p }; };

// ------------------------------------------------------------------- Water
{
  // From the river into the lake without a break, wide enough for two boats
  for (let x = -100; x > -560; x -= 5) {
    let wide = 0;
    for (let z = 3200; z < 3500; z++) wide += river(x, z);
    assert(wide >= 40, `the channel at ${x}: ${wide} m`);
  }
  let area = 0;
  for (let x = -1700; x < -560; x += 10) for (let z = 2900; z < 3900; z += 10) area += river(x, z) * 100;
  assert(area > 450000, 'a large lake');
  // The land comes down to it without a cliff, and the river keeps its banks.
  for (let x = -1710; x < -140; x += 7) for (let z = 2870; z < 3940; z += 7) {
    const d = L.lakeDistance(x, z);
    if (L.planks.some((o) => Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.d)) continue;
    if (d < 0) assert.equal(height(x, z), sea);
    else if (d < 300) assert(height(x, z) >= sea && Math.abs(height(x + 1, z) - height(x, z)) < 0.5, `${x},${z}`);
    if (d > L.beach && d < 60) assert(height(x, z) > -0.01);
  }
  assert(W.waterLevel(-1000, 3400) === sea && !clearForFlight === false);
  assert(clearForFlight(-1000, 3400) && clearForFlight(-1350, 2880) && clearForFlight(-420, 3240), 'no trees on any of it');
}
console.log('PASS a lake that is open to the river, with beaches around it');

// ------------------------------------------------------------------- Roads
const roads = [...L.lakeRoads, ...L.lakeAccess];
for (const f of roads) for (const s of f.segments) for (let k = 0; k <= 1; k += 2 / s.len) for (const v of f.half > 5 ? [-5, -1.85, 1.85, 5] : [-1.85, 1.85]) {
  const x = s.a.x + s.dx * k - (s.dz / s.len) * v, z = s.a.z + s.dz * k + (s.dx / s.len) * v;
  assert(!solid(x, z, 1.1, true) && !river(x, z), `${f.id} is free at ${x.toFixed(0)},${z.toFixed(0)}`);
  assert(Math.abs(height(x, z)) < 0.02);
}
for (const f of L.lakeAccess) {
  const start = point(regional, f.station);
  assert(dist(start, f.segments[0].a) < 12);
  assert.equal(roadPosts.filter((o) => o.lake && o.floor === 'G' && dist(o, start) < 110).length, 2, 'a sign on both sides');
}
{
  const exits = paths.filter((p) => p.fork?.ring === 'SW');
  assert.equal(exits.length, 2, 'one for each direction of the expressway');
  for (const p of exits) {
    const end = p.pts.at(-1), at = nearby(end.x, end.z).find((h) => h.id === 'SW');
    assert(at && at.d < 0.5 && Math.abs(at.y - end.y) < 0.1, 'on the expressway');
    assert(p.pts[0].y === 0 && p.pts[0].z === L.exitHub.z);
    for (let i = 1; i < p.pts.length; i++) assert(Math.abs(p.pts[i].y - p.pts[i - 1].y) / (p.pts[i].s - p.pts[i - 1].s) < 0.1, 'not too steep');
  }
  assert.equal(roadPosts.filter((o) => o.lake && o.floor === 'SW').length, 2);
  // The bridge: a boat has room below it, and no column stands in the channel.
  for (const q of overpass.pts) if (river(q.x, q.z)) assert(q.y - 1.3 - sea > 8, 'high above the water');
  assert(!W.piers.some((o) => L.lakeDistance(o.x, o.z) < 2 && dist(o, { x: -420, z: 3350 }) < 200));
  assert(overpass.pts[0].y === 0 && overpass.pts.at(-1).y === 0);
}
// The autopilot comes to every house from the expressway and from the south.
const drive = (from, goal, more = {}) => {
  const { w, p } = setup(), c = world().cars.find((o) => o.type === 'tesla');
  w.cars = [c];
  Object.assign(c, from, { driver: p.id, fast: true });
  let result, k = 0;
  const floors = new Set(), pilot = createPilot((m) => (result = m));
  assert(pilot.start(c, goal), goal.place);
  for (; pilot.active && k < 15000; k++) {
    move(w, p, pilot.controls(w, c, {}, dt));
    w.tick++;
    floors.add(c.floor);
    assert(!c.damage && !c.recovery && !c.wreck && !c.sinking, `${goal.place}: ${c.x.toFixed(1)},${c.z.toFixed(1)} ${c.floor}`);
  }
  assert.equal(result, 'arrived', `${goal.place}: ${c.x.toFixed(1)},${c.z.toFixed(1)} after ${(k * dt).toFixed(0)} s`);
  return floors;
};
const main = paths.find((p) => p.id === 'SW');
{
  const from = (path, s, way) => { const q = point(path, s), v = way * 3.6; return { x: q.x - Math.sin(q.a) * v, y: q.y, z: q.z + Math.cos(q.a) * v, a: q.a + (way < 0 ? Math.PI : 0), floor: path.id }; };
  const seen = new Set();
  for (const [i, h] of L.mansions.entries()) {
    for (const q of [from(main, 300, 1), from(main, 2200, -1), from(regional, i % 2 ? 6400 : 7900, i % 2 ? 1 : -1)]) for (const f of drive(q, h.arrival)) seen.add(f);
  }
  assert(seen.has('lake' + 'SW1') && seen.has('lake' + 'SW-1') && seen.has('LB'), [...seen].join());
  // And back to the city
  const away = drive({ x: -1351.85, z: 2878.15, y: 0, a: 0, floor: 'G' }, { x: -800, z: 1000, floor: 'G' });
  assert(away.has('SW'));
}
console.log('PASS an exit on the expressway, two roads from the south and a bridge, all of them for the autopilot');

// By hand over the bridge with lane assist, in both directions
for (const way of [1, -1]) {
  const { w, p } = setup(), help = laneAssist(), x = -420 - way * 1.85, z = way > 0 ? 3160 : 3530;
  const c = vehicle('lane', 'car', x - (way > 0 ? 4 : 2.5), z);
  w.cars = [c];
  Object.assign(c, { y: 0, a: (way * Math.PI) / 2, floor: 'G', v: 12, driver: p.id });
  let top = 0;
  for (let k = 0; k < 1500 && (c.z - 3350) * way < 130; k++) {
    move(w, p, help.controls(w, c, { go: c.v < 14 ? 1 : 0, turn: 0, lift: 0, brake: 0, steering: 1 }, dt), dt);
    w.tick++;
    top = Math.max(top, c.y);
  }
  assert((c.z - 3350) * way >= 130 && !c.damage && top > 7.3 && Math.abs(c.y) < 0.6, JSON.stringify([way, c.x, c.z, c.y, top, c.damage]));
}
// On foot too, and below the deck one does not walk through its ramps.
{
  const { w, p } = setup();
  Object.assign(p, { x: -422, z: 3200, y: 0, a: Math.PI / 2, floor: 'G' });
  for (let k = 0; k < 9000 && p.z < 3506; k++) move(w, p, { go: 1 }, dt, [p]), w.tick++;
  assert(p.z >= 3506 && p.floor === 'G', `${p.x},${p.z},${p.y},${p.floor}`);
}
console.log('PASS the bridge by car, with lane assist, and on foot');

// --------------------------------------------------------------- Mansions
assert.equal(L.mansions.length, 5);
for (const h of L.mansions) {
  const b = h.building;
  assert(b.manor && b.garage && b.pool, h.id);
  assert.equal(strings[h.name].filter(Boolean).length, 3);
  assert.equal(strings['pier_' + h.id].filter(Boolean).length, 3);
  // Places for cars: the bays and the garage, each of them free and with a way in
  assert(h.bays.length >= 6);
  const { w } = setup();
  for (const q of [...h.bays, b.garage.spot]) {
    const c = vehicle('x', 'suv', q.x, q.z, q.a);
    assert(!blockedGround(c) && !roadsideHits(w, c).length, `${h.id} ${q.x},${q.z}`);
  }
  const free = (u, v, r = 1.2) => { const q = L.place(h, u, v); assert(!solid(q.x, q.z, r, true), `${h.id} at ${u},${v}`); };
  for (let v = -60; v <= -38; v++) free(L.layout.drive.u, v), free(b.garage.spot.x - h.x, v);
  for (let u = -18; u <= 18; u++) free(u, -40), free(u, -22);
  // From the front door around the house, to the beach, down the pier and into the water
  const { w: o, p } = setup(), spot = L.place(h, 17.5, -10);
  Object.assign(p, { ...spot, y: height(spot.x, spot.z), floor: 'G' });
  const go = (u, v, limit = 1500) => {
    const goal = L.place(h, u, v);
    for (let k = 0; k < limit && dist(p, goal) > 0.4; k++) {
      p.a = Math.atan2(goal.z - p.z, goal.x - p.x);
      move(o, p, { go: 1 }, dt, [p]);
      o.tick++;
    }
    assert(dist(p, goal) < 0.6, `${h.id}: ${(p.x - h.x).toFixed(1)},${((p.z - h.z) * h.out).toFixed(1)} on the way to ${u},${v}`);
  };
  go(17.5, 36), go(0, 46), go(0, 70), go(0, 82);
  assert(Math.abs(p.y - L.pier.top) < 0.05, 'on the wood');
  const pier = lakePiers.find((d) => d.place === 'pier_' + h.id);
  assert.equal(action(o, p), 'portMenu');
  go(-5, 91.5), go(-5, 97);
  assert(p.y < sea - 1 && river(p.x, p.z), 'swimming');
  // Below the pier and back up the steps
  go(4.5, 95), go(4.5, 78), go(-5, 96), go(-5, 87);
  assert(Math.abs(p.y - L.pier.top) < 0.05, 'and out again ' + p.y);
  // Or back over the beach
  go(-5, 97), go(-24, 88), go(-24, 42);
  assert(Math.abs(p.y) < 0.4, `${h.id} ${p.x - h.x},${(p.z - h.z) * h.out},${p.y}`);
  // A boat from the river ties up there.
  const at = pier.berth;
  assert(berths(pier).every((q) => river(q.x, q.z)));
  Object.assign(p, { x: pier.x, z: pier.z, y: L.pier.top, cash: 1000 });
  assert.equal(command(o, p, 'speedboat'), 'ok');
  const boat = boatOf(o, p);
  const off = L.place(h, -16, 125);
  for (const [x, z] of [[off.x, off.z], [-1000, 3400], [-700, 3390], [-545, 3372], [-420, 3350], [-260, 3316], [-140, 3296], [-45, 3290]])
    for (let k = 0; k < 4000 && dist(boat, { x, z }) > 9; k++) {
      const turn = Math.atan2(z - boat.z, x - boat.x) - boat.a;
      move(o, p, { go: 0.45, turn: Math.max(-1, Math.min(1, 2 * Math.atan2(Math.sin(turn), Math.cos(turn)))) }, dt, []);
      o.tick++;
    }
  assert(dist(boat, { x: -45, z: 3290 }) < 10 && boat.x > bank(3290, -1), `${h.id} to the river: ${boat.x},${boat.z}`);
  Object.assign(boat, { x: at.x, z: at.z, v: 0 });
  move(o, p, {}, dt, []);
  assert.equal(command(o, p, 'use'), 'ok');
  assert(!p.boat && dist(p, pier) < 14 && o.boats.includes(boat), 'it stays at the pier');
}
// Others keep their numbers in saved games.
assert.deepEqual(docks.slice(-5), lakePiers);
console.log('PASS five mansions with parking, a beach, a pier to swim from and a way out to the river');

// A car that goes into the lake comes back to the land.
for (const [x, z, a] of [[-1480, 3080, 1], [-700, 3740, -2], [-360, 3290, 1.6]]) {
  const { w, p } = setup(), c = vehicle('wet', 'car', x, z);
  w.cars = [c];
  Object.assign(c, { y: height(x, z), a, floor: 'G', v: 20, driver: p.id });
  let sank = false;
  for (let k = 0; k < 900; k++) move(w, p, { go: sank ? 0 : 1, brake: +sank }, dt), (sank ||= !!c.sinking), w.tick++;
  assert(sank && !c.sinking && !river(c.x, c.z) && Math.abs(c.y - height(c.x, c.z)) < 0.3, JSON.stringify([x, z, c.x, c.z, c.y, sank]));
}
assert(route({ x: -1350, z: 2880, y: 0, floor: 'G' }, L.mansions[4].arrival).length > 10);
console.log('PASS out of the water with a car');

// Every place outside the houses: the sofa at the fire, the hot tub and the cinema.
{
  const { w, p } = setup(), { seatsIn, dry, placeBeside } = await load('places.js'), { floorOf } = await load('house-plan.js');
  for (const h of L.mansions) {
    assert.equal(h.seats.length, h.extra === 'cinema' ? 41 : 17);
    assert.equal(h.seats.filter((o) => o.bath).length, 6);
    for (const seat of h.seats) {
      let sat = false;
      for (let r = 0.5; r < 1.5 && !sat; r += 0.2) for (let i = 0; i < 24 && !sat; i++) {
        const t = (i * Math.PI) / 12, x = seat.x + r * Math.cos(t), z = seat.z + r * Math.sin(t);
        if (solid(x, z, 0.3, false)) continue;
        Object.assign(p, { x, z, y: height(x, z), floor: 'G', a: t + Math.PI, v: 0 });
        if (action(w, p) !== 'sit' || command(w, p, 'use') !== 'ok') continue;
        sat = dist(p, seat) < 0.01;
        if (sat) assert.deepEqual([!!w.gestures[p.lot].bath, w.gestures[p.lot].seat, action(w, p)], [!!seat.bath, seat.seat, 'standUp']);
        assert.equal(command(w, p, 'use'), 'ok');
        assert(!w.gestures[p.lot] && !solid(p.x, p.z, 0.25, false));
      }
      assert(sat, `${h.id}: nobody gets to ${JSON.stringify(seat)}`);
    }
    for (const a of h.seats) for (const b of h.seats) assert(a === b || dist(a, b) > 0.6);
    // Whoever goes along takes the place beside, in the water only if the player is there.
    for (const own of h.seats) {
      const q = { ...own, y: height(own.x, own.z), floor: 'G' }, next = placeBeside(q, own, { x: q.x + 1, z: q.z }, (o) => dist(o, q) < 0.6);
      assert(next && !next.bath === !own.bath, h.id);
    }
    // The jacuzzi of the main bedroom and the bathtub, which the tenants leave alone
    const wet = seatsIn(floorOf(h.building, 1)).filter((o) => !dry(o));
    assert.equal(wet.length, 5);
  }
  console.log('PASS the sofas at the fire and in front of the screen, the hot tub and the bathtubs');
}
