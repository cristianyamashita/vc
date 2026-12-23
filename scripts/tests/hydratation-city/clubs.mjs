// The three shooting clubs: where they are, the roads that lead there, the
// ground they stand on and the rules of a practice series.
import assert from 'node:assert/strict';

const base = new URL('../../../page/game/hydratation-city/', import.meta.url);
const load = (name) => import(new URL(name, base));
const { action, command, join, restoreCrowd, step, world, dt } = await load('core.js');
const W = await load('world.js');
const { clubs, clubPoint, clubLocal, clubWalls, laneAt, stance, inLodge, onClubLand, lanePitch, lodge } = await load('clubs.js');
const { armsFor, boardOf, kickOf, lent, markAt, medalOf, plateAt, ringsAt, roundsOf, swayOf, trainingOf } = await load('training.js');
const { weapons, sightHeight } = await load('weapons.js');
const { createPilot } = await load('pilot.js').catch(() => ({}));
const { height, route, solid, snowCover, buildings, regional, point, nearby, dist, shotBlocked } = W;

// One in town, one in the snow of the north and one in the desert of the south.
const [city, snow, desert] = clubs;
assert.equal(clubs.length, 3);
assert(Math.max(Math.abs(city.x), Math.abs(city.z)) < 800, 'the first club is in the centre');
assert(snow.z < -3000 && snowCover(snow.x, snow.z) > 0.6, 'the second one lies at the snow');
assert(desert.z > 3000 && desert.x > 2200 && snowCover(desert.x, desert.z) === 0, 'the third one lies in the desert');

for (const c of clubs) {
  // Level ground, clear of buildings, trees and grass.
  for (const b of [c.lot, c.range])
    for (let i = 0; i <= 10; i++)
      for (let j = 0; j <= 30; j++) {
        const x = b.x + (i / 10 - 0.5) * b.w, z = b.z + (j / 30 - 0.5) * b.d;
        assert(Math.abs(height(x, z) - c.y) < 0.02, c.id + ' is level');
        assert(onClubLand(x, z), c.id + ' keeps its ground free');
      }
  for (const b of buildings)
    assert(!(Math.abs(b.x - c.range.x) < (b.w + c.range.w) / 2 && Math.abs(b.z - c.range.z) < (b.d + c.range.d) / 2), c.id + ' stands on a free lot');
  // A road from the city to the door, for a car.
  const way = route({ x: 0, y: height(0, 9), z: 9, a: 0, floor: 'G' }, c.door, true);
  assert(way.length > 5 && dist(way.at(-1), c.door) < 0.01);
  for (let i = 1; i < way.length; i++) assert(dist(way[i], way[i - 1]) <= 400.1, c.id + ' is reached by road');
  const last = way.at(-2);
  assert(dist(last, c.door) < 30, c.id + ' has its road at the car park');
  if (c.station) {
    const p = point(regional, c.station);
    assert(dist(p, c.driveway) < 0.01 && Math.abs(height(p.x, p.z) - c.driveway.y) < 0.2, 'the road starts on the ring');
    let before;
    for (const s of c.segments)
      for (let t = 0; t <= 1; t += 1 / s.len) {
        const x = s.a.x + s.dx * t, z = s.a.z + s.dz * t, y = height(x, z);
        if (before !== undefined) assert(Math.abs(y - before) < 0.09, 'without steps or steep slopes');
        assert(!solid(x, z, 1.4, true), 'and nothing on it');
        before = y;
      }
  }
  for (const bay of c.bays) assert(!solid(bay.x, bay.z, 1.2, true) && nearby(bay.x, bay.z, 3).length === 0, 'cars can park');
  // In by the door, through the reception and to every lane.
  for (let v = c.near; v < -3; v += 0.1) {
    const q = clubPoint(c, 0, v);
    assert(!solid(q.x, q.z, 0.35, false), c.id + ' can be entered at ' + v.toFixed(1));
  }
  for (const lane of c.lanes) {
    for (let v = -3; v <= stance; v += 0.1) {
      const q = clubPoint(c, lane.u, v);
      assert(!solid(q.x, q.z, 0.35, false));
    }
    const q = clubPoint(c, lane.u, stance);
    assert.equal(laneAt({ ...q, floor: 'G' })?.lane, lane);
    assert.equal(inLodge(q), c);
    // The line of sight runs free to the target, and ends in the butt behind it.
    const y = c.y + sightHeight, at = (v) => ({ ...clubPoint(c, lane.u, v), y });
    for (let v = stance; v < lane.at; v += 0.1) assert(!shotBlocked({ doors: true }, at(v)), c.id + ' lane ' + lane.index + ' is clear at ' + v.toFixed(1));
    assert(shotBlocked({ doors: true }, at(c.length + 1)), 'the butt stops the shot');
    assert(armsFor(weapons, lane).length >= 1, 'there is a weapon for every lane');
    assert(Math.abs(lane.u) + (lane.sway ?? 0) + boardOf(lane) < c.half, 'the target stays between the walls');
  }
  assert(clubWalls(c).every((b) => b.w > 0 && b.d > 0));
  // Local coordinates there and back.
  const there = clubLocal(c, clubPoint(c, 3.5, 12));
  assert(Math.abs(there.u - 3.5) < 1e-9 && Math.abs(there.v - 12) < 1e-9);
}

assert.equal(ringsAt({ radius: 1 }, 0, 0), 10);
assert.equal(ringsAt({ radius: 1 }, 0.95, 0), 1);
assert.equal(ringsAt({ radius: 1 }, 1.01, 0), 0);
assert.deepEqual([95, 80, 60, 10].map(medalOf), ['gold', 'silver', 'bronze', undefined]);

// A player on a lane of a quiet club.
function visitor(c, index = 0) {
  const w = world(), p = join(w, 'ana', 'Ana');
  w.cars.length = w.people.length = 0;
  Object.assign(p, clubPoint(c, c.lanes[index].u + 0.7, -1.6), { y: c.y, a: 0, floor: 'G', cash: 0 });
  return { w, p, lane: c.lanes[index] };
}
const still = { yaw: 0, go: 0, side: 0, turn: 0, lift: 0, brake: 0 };
// Aims at a point of the target plane, relative to the middle of the target.
function shoot(w, p, c, lane, x = 0, y = 0) {
  const wait = { ...still, lift: 0 };
  while (w.tick + 1 < p.readyAt) step(w, { ana: wait });
  const sway = swayOf(lane, w.tick + 1), from = clubLocal(c, p);
  const across = lane.u + sway + x - from.u, along = lane.at - from.v;
  p.a = c.a + Math.atan2(across, along);
  const pitch = Math.atan2(c.y + lane.y + y - p.y - sightHeight, Math.hypot(across, along));
  step(w, { ana: { ...still, brake: -1, lift: pitch / 1.48 } });
}

// Someone without money and without a weapon can practise at once.
for (const c of clubs)
  for (const lane of c.lanes) {
    const { w, p } = visitor(c, lane.index), gun = armsFor(weapons, lane).at(-1);
    assert.equal(action(w, p), 'rangeMenu');
    assert.equal(command(w, p, 'use'), 'rangeMenu');
    assert.equal(command(w, p, 'range-launcher'), 'busy', 'no rockets at the club');
    assert.equal(command(w, p, 'range-' + gun), 'rangeStarted');
    assert(lent(w, p) && p.weapon === gun && !p.owned.includes(gun));
    assert(Math.abs(clubLocal(c, p).u - lane.u) < 0.01 && p.a === c.a, 'facing the target');
    assert.equal(action(w, p), 'rangeStop');
    const rounds = roundsOf(gun);
    for (let i = 0; i < rounds; i++) {
      const s = trainingOf(w, p);
      if (lane.kind === 'plates') {
        while (s.rise) step(w, { ana: still });
        const free = Array.from({ length: lane.count }, (_, k) => k).find((k) => !((s.down >> k) & 1));
        shoot(w, p, c, lane, plateAt(lane, free));
      } else shoot(w, p, c, lane);
      assert.equal(s.shots, i + 1);
      assert.equal(s.last, 10, `${c.id} ${lane.index} ${gun}: the middle is worth ten`);
    }
    const s = trainingOf(w, p);
    assert.equal(s.total, 100);
    assert(s.over && s.record && p.scores[c.id] === 100);
    assert.equal(p.pursuit, undefined, 'nobody calls the police');
    assert.equal(p.wanted, 0);
    // The series is over: no more shots until the next one.
    const shots = s.shots;
    for (let i = 0; i < 60; i++) step(w, { ana: { ...still, brake: -1 } });
    assert.equal(s.shots, shots);
    assert.equal(action(w, p), 'rangeMenu', 'and another one can start');
    // The club gets its weapon back.
    Object.assign(p, clubPoint(c, 0, -4));
    step(w, { ana: still });
    assert(!p.weapon && !trainingOf(w, p) && !p.owned.length);
  }

{
  // Rings, misses and the average of a machine gun.
  const { w, p, lane } = visitor(city, 5);
  command(w, p, 'range-pistol');
  shoot(w, p, city, lane, lane.radius * 0.55);
  assert.equal(trainingOf(w, p).last, 5);
  shoot(w, p, city, lane, 0, lane.radius * 0.93);
  assert.equal(trainingOf(w, p).last, 1);
  shoot(w, p, city, lane, lane.radius * 1.1, lane.radius * 0.9);
  assert.equal(trainingOf(w, p).last, 0);
  assert.equal(trainingOf(w, p).marks.length, 3, 'a hole beside the rings still shows');
  // The target of the neighbour counts for nobody.
  shoot(w, p, city, city.lanes[3]);
  assert.equal(trainingOf(w, p).last, 0);
  assert.equal(trainingOf(w, p).marks.length, 3);
  assert.equal(trainingOf(w, p).shots, 4);
  assert(!p.pursuit);
  // Turning round and shooting at the street is a crime as anywhere else.
  while (w.tick + 1 < p.readyAt) step(w, { ana: still });
  p.a = city.a + Math.PI;
  step(w, { ana: { ...still, brake: -1 } });
  assert(p.pursuit || p.wanted > 0, 'a shot at the street is reported');
}
{
  // An own weapon works too, and stays with its owner.
  const { w, p, lane } = visitor(snow, 5);
  p.owned.push('sniper');
  assert.equal(command(w, p, 'range-sniper'), 'rangeStarted');
  assert(!lent(w, p));
  shoot(w, p, snow, lane);
  assert.equal(trainingOf(w, p).last, 10);
  assert.equal(command(w, p, 'rangeStop'), 'ok');
  assert.equal(p.weapon, 'sniper');
  // Practice shots without a series do not alarm anybody either.
  shoot(w, p, snow, lane);
  assert(!p.pursuit && w.shots.at(-1).points === 10);
  assert(!trainingOf(w, p));
  // Somebody on the range is hit like anywhere else.
  assert.equal(command(w, p, 'holster'), 'ok');
}
{
  // Two players in a room: one lane each, and a disconnected one leaves.
  const { w, p, lane } = visitor(desert, 1);
  const q = join(w, 'rui', 'Rui');
  Object.assign(q, clubPoint(desert, lane.u - 0.8, -1.7), { y: desert.y, floor: 'G' });
  assert.equal(command(w, p, 'range-pistol'), 'rangeStarted');
  assert.equal(command(w, q, 'range-pistol'), 'laneTaken');
  shoot(w, p, desert, lane, plateAt(lane, 2));
  assert.equal(trainingOf(w, p).down, 4);
  shoot(w, p, desert, lane, plateAt(lane, 2));
  assert.equal(trainingOf(w, p).last, 0, 'a plate that lies down is no target');
  p.online = false;
  step(w, {});
  assert(!trainingOf(w, p));
  assert.equal(command(w, q, 'range-revolver'), 'rangeStarted');
  // Everything of it travels in a snapshot.
  assert.deepEqual(JSON.parse(JSON.stringify(w.training)), w.training);
}
{
  // The desk, an old save and a room on an older server.
  const { w, p } = visitor(city);
  Object.assign(p, clubPoint(city, -6, lodge.back + 3));
  assert.equal(action(w, p), 'rangeDesk');
  assert.equal(command(w, p, 'use'), 'rangeDesk');
  // The page still offers the lane there, to say why it does not work.
  delete w.training;
  Object.assign(p, clubPoint(city, city.lanes[0].u, stance));
  assert.equal(action(w, p), 'rangeMenu');
  assert.equal(command(w, p, 'range-pistol'), 'busy');
  step(w, { ana: still });
  restoreCrowd(w);
  assert.deepEqual(w.training, {});
}
// A shot throws the aim off by about one to three rings, at any distance.
for (const c of clubs)
  for (const lane of c.lanes)
    for (const gun of armsFor(weapons, lane))
      for (let n = 1; n <= roundsOf(gun); n++) {
        const { pitch, yaw } = kickOf(lane, gun, n), off = (Math.hypot(pitch, yaw) * lane.at) / lane.radius;
        assert(pitch > 0 && off > 0.03 && off < (lane.kind === 'plates' ? 1.8 : 0.36), `${c.id} ${lane.index} ${gun} ${off}`);
      }
void markAt, createPilot, lanePitch, dt;
console.log('clubs ok');
