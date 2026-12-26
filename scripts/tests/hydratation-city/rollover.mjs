import assert from 'node:assert/strict';
import { join, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { blockProps, landmarks } from '../../../page/game/hydratation-city/roadside.js';
import { bridge, dist, height, inner, nearby, PI, point, river, solid } from '../../../page/game/hydratation-city/world.js';
import { loose, massHeight, moving, severeSpeed } from '../../../page/game/hydratation-city/tumble.js';
import { rooted, snaps, throwTime } from '../../../page/game/hydratation-city/thrown.js';
import { blend } from '../../../page/game/hydratation-city/motion.js';
import { createRoomMotion } from '../../../page/game/hydratation-city/room-motion.js';

const { hypot, abs, cos, sin } = Math;
const base = JSON.stringify(Object.assign(world(), { people: [], cars: [] }));
const up = (c) => 1 - 2 * (c.wreck.q[0] ** 2 + c.wreck.q[2] ** 2);

// Drive into something and follow the wreck until everything has stopped.
function crash({ x = -3200, z = 0, a = 0, v = 62, floor, y, others = [], type = 'sport', id = 'test', watch }) {
  const w = JSON.parse(base), p = join(w, 'driver', 'Sol');
  const c = Object.assign(vehicle(id, type, x, z, a), { driver: p.id, v, fast: true });
  if (floor) Object.assign(c, { floor, y });
  w.cars = [c, ...others];
  for (let i = 0; i < 60 && !c.wreck; i++) step(w, { driver: { go: 1 } });
  assert(c.wreck, 'No severe crash');
  const from = { x: c.x, z: c.z, y: c.y, a: c.wreck.heading, tick: w.tick };
  let top = 0, turned = 0, ticks = 0;
  while (w.cars.some(moving)) {
    assert(ticks++ < 300, 'The wreck never comes to rest');
    step(w);
    top = Math.max(top, c.y - from.y);
    turned += hypot(...c.wreck.w) / 30;
    assert(abs(hypot(...c.wreck.q) - 1) < 1e-3 && [c.x, c.y, c.z, c.a].every(Number.isFinite));
    watch?.(w, c, p);
  }
  const X = c.x - from.x, Z = c.z - from.z;
  return {
    w, p, c, from, top, turned, ticks,
    along: X * cos(from.a) + Z * sin(from.a),
    side: Z * cos(from.a) - X * sin(from.a),
  };
}
function resting(c) {
  assert(c.wreck.rest !== undefined && !hypot(...c.wreck.v) && !c.v);
  if (c.wreck.sunk) return;
  const grounds = [height(c.x, c.z), ...nearby(c.x, c.z).map((d) => d.y)];
  assert(Math.min(...grounds.map((g) => abs(c.y - g))) < 1, `${c.id} floats or sank: ${c.y}`);
  assert(!solid(c.x, c.z, 0.3, true), `${c.id} stopped inside a building`);
}
const parked = (x = -3180, z = 0, type = 'car', a = 0) => vehicle('parked', type, x, z, a);

// Over a parked car, for each point of impact and several speeds.
for (const offset of [-1.5, -0.8, 0, 0.8, 1.5]) {
  const target = parked();
  const r = crash({ z: offset, v: 64, others: [target] });
  assert(r.c.x > -3180 + 20, `Offset ${offset}: the car stayed at the obstacle (${r.along.toFixed(1)} m)`);
  assert(r.along < 130 && r.top > 1.2 && r.turned > PI, `Offset ${offset}: ${r.along} ${r.top} ${r.turned}`);
  assert(target.wreck?.back && dist(target, { x: -3180, z: 0 }) > 8, 'A parked car should be thrown away');
  assert(target.x < r.c.x, 'The car passes what it hit');
  assert(target.dents && r.c.dents.front.depth === 1);
  resting(r.c);
  resting(target);
}
console.log('PASS a car rolls over a parked one at every point of impact and throws it away');

{
  const reach = [58, 85, 120].map((v) => {
    let sum = 0;
    for (const id of ['a', 'b', 'c', 'd']) sum += crash({ id, type: 'gtr', z: 0.6, v, others: [parked()] }).along;
    return sum / 4;
  });
  assert(reach[0] > 25 && reach[1] > reach[0] && reach[2] > reach[1] * 1.05, `Faster should go farther: ${reach}`);
  const spin = [-1, 1].map((z) => {
    const w = JSON.parse(base), p = join(w, 'driver', 'Sol');
    const c = Object.assign(vehicle('m', 'sport', -3190, z, 0), { driver: p.id, v: 64, fast: true });
    w.cars = [c, parked()];
    while (!c.wreck) step(w, { driver: { go: 1 } });
    return c.wreck;
  });
  assert(spin[0].sign === -spin[1].sign && spin[0].w[0] * spin[1].w[0] < 0, 'The side of the impact decides the roll');
  assert(spin[0].v[2] * spin[1].v[2] < 0, 'and where the car is deflected');
  console.log('PASS speed decides the distance and the side of the impact decides the direction');
}
{
  // Lighter goes farther, a bus or a lorry stops the car.
  const thrown = (type) => {
    const target = parked(-3180, 0, type, PI / 2);
    crash({ v: 64, others: [target] });
    return dist(target, { x: -3180, z: 0 });
  };
  const car = thrown('car'), moto = thrown('moto');
  assert(moto > car && moto < 140, `${moto} ${car}`);
  for (const type of ['bus', 'boxTruck']) {
    const target = parked(-3180, 0, type, type === 'bus' ? PI / 2 : 0);
    const r = crash({ z: 0.4, v: 64, others: [target] });
    assert(!target.wreck && r.c.x < -3180 && abs(r.along) < 25, `${type}: ${r.along}`);
    resting(r.c);
  }
  // Somebody inside: the other car is only pushed, and its driver is unhurt.
  const target = Object.assign(parked(), { driver: 'other' });
  assert(!loose(target));
  const w = JSON.parse(base), p = join(w, 'driver', 'Sol'), q = join(w, 'other', 'Ana');
  const c = Object.assign(vehicle('test', 'sport', -3190, 0, 0), { driver: p.id, v: 64, fast: true });
  w.cars = [c, target];
  for (let i = 0; i < 200; i++) step(w);
  assert(c.wreck && c.x > target.x && !target.wreck && !q.hospitalUntil && target.x > -3180);
  console.log('PASS light vehicles fly farther, heavy ones stop the car, occupied ones are pushed');
}
{
  // Street furniture.
  const pole = landmarks.find((o) => o.kind === 'avenue' && o.x === -256 && o.z > 0);
  const r = crash({ x: pole.x, z: pole.z - 20, a: PI / 2, v: 64 });
  const hit = r.w.broken[pole.id];
  assert(hit.v > 20 && hit.d > 3 && throwTime(hit.v) > 0.5, 'The lamp post should be torn off');
  assert(r.c.z > pole.z + 5);
  resting(r.c);
  const young = [...blockProps(4, 4), ...blockProps(3, 3), ...blockProps(-6, 4)].find((o) => snaps(o) && o.k < 1);
  const broken = crash({ x: young.x - 14, z: young.z + 0.3, v: 64 });
  assert(broken.w.broken[young.id]?.v && broken.c.x > young.x + 10, 'A young tree snaps');
  // An old trunk stays. Off centre, the car ends beside it.
  const trunk = [...blockProps(-3, 0), ...blockProps(-3, -1), ...landmarks]
    .filter((o) => o.kind === 'tree' && rooted(o) && o.z > -7)
    .sort((a, b) => hypot(a.x + 270, a.z + 7) - hypot(b.x + 270, b.z + 7))[0];
  assert(hypot(trunk.x + 270, trunk.z + 7) < 40);
  for (const x of [-270, -269.6, -270.8]) {
    const t = crash({ x, z: -7, a: PI / 2, v: 64 });
    assert(hypot(t.along, t.side) > 3.5, `The car should fall away from the trunk: ${t.along} ${t.side}`);
    assert(!t.w.broken?.[trunk.id], 'An old tree must not fall');
    resting(t.c);
  }
  // A building.
  const wall = crash({ x: -128, z: 0, a: -PI / 2, v: 64 });
  assert(wall.along < 0 && wall.along > -25);
  resting(wall.c);
  console.log('PASS posts and young trees are torn off, trunks and buildings stay');
}
{
  // Over the edge of an elevated road, and into the river.
  const q = point(inner, 296);
  let highest = 0;
  const r = crash({ x: q.x, z: q.z, a: q.a + PI / 2, y: q.y, floor: inner.id, v: 64, watch: (w, c) => (highest = Math.max(highest, c.y)) });
  assert(r.c.floor === 'G' && highest > q.y + 0.5 && r.c.y < q.y - 5, 'The car should clear the barrier and fall');
  resting(r.c);
  const wet = crash({ x: 4, z: -1, a: PI / 2, v: 64 });
  assert(wet.c.wreck.sunk && wet.c.wreck.splash && river(wet.c.x, wet.c.z) && !bridge(wet.c.x, wet.c.z));
  // The crew works from the bank and the patient still gets to the hospital.
  let site;
  for (let i = 0; i < 1500 && wet.p.rescue; i++) {
    const unit = wet.w.ambulances[0];
    if (unit?.phase === 'stretcher') site ??= { ...unit.site, unit: { x: unit.x, z: unit.z } };
    step(wet.w);
  }
  assert(site && !river(site.x, site.z) && !river(site.unit.x, site.unit.z) && !wet.p.rescue && !wet.p.hospitalUntil);
  console.log('PASS over the viaduct barrier, into the river and rescued from the bank');
}
{
  // The ambulance has no address while the car is rolling, then finds it.
  let waited = 0;
  const r = crash({ v: 80, others: [parked()], watch(w, c) {
    const unit = w.ambulances[0];
    if (moving(c)) {
      assert.equal(unit.phase, 'respond');
      if (w.tick - unit.at > 60) assert(unit.waiting);
      waited++;
    }
  } });
  assert(waited > 40);
  for (let i = 0; i < 700 && r.w.ambulances[0]?.phase === 'respond'; i++) step(r.w);
  const [unit] = r.w.ambulances;
  assert.equal(unit.phase, 'stretcher');
  assert(dist(unit.site, r.c) < 0.01 && dist(unit, r.c) >= 5.99 && !unit.waiting);
  for (let i = 0; i < 900 && r.p.rescue; i++) step(r.w);
  assert(!r.p.rescue && !r.p.hospitalUntil && r.p.cash === 0 && r.p.bill.items[0].sum === 1000);
  console.log('PASS the ambulance waits for the wreck to stop');
}
{
  // A save in the middle of the flight continues exactly like the original.
  const w = JSON.parse(base), p = join(w, 'driver', 'Sol');
  const c = Object.assign(vehicle('test', 'sport', -3190, 0.7, 0), { driver: p.id, v: 70, fast: true });
  w.cars = [c, parked()];
  while (!c.wreck) step(w);
  for (let i = 0; i < 25; i++) step(w);
  assert(moving(c) && c.y > 0);
  const copy = JSON.parse(JSON.stringify(w));
  restoreCrowd(copy);
  for (let i = 0; i < 260; i++) step(w), step(copy);
  const [a, b] = [w, copy].map((s) => s.cars.find((o) => o.id === 'test'));
  assert(dist(a, b) < 1e-6 && JSON.stringify(a.wreck) === JSON.stringify(b.wreck), 'A reload changed the crash');
  // Drawing between two steps stays between them and keeps a valid rotation.
  const mid = blend({ x: 0, y: 0, z: 0, q: [0, 0, 0, 1] }, { x: 2, y: 1, z: 0, q: [0, 0, 0, -1] }, 0.5);
  assert(mid.x === 1 && abs(hypot(...mid.q) - 1) < 1e-9);
  console.log('PASS a save in mid-air and interpolation');
}
{
  // What was thrown comes back as it was, once nobody is looking.
  const target = Object.assign(parked(), { dents: { rear: { depth: 0.2, offset: 0 } }, damage: 0.1 });
  const before = structuredClone(target);
  const r = crash({ v: 64, others: [target] });
  assert.notDeepEqual(target.dents, before.dents);
  Object.assign(r.p, { x: target.x, z: target.z + 2, y: 0 });
  for (let i = 0; i < 700 && r.p.rescue; i++) step(r.w);
  Object.assign(r.p, { x: 400, z: 400 });
  for (let i = 0; i < 600 && target.wreck; i++) step(r.w);
  assert(!target.wreck, 'The thrown car should be back');
  assert.deepEqual({ x: target.x, z: target.z, a: target.a, floor: target.floor }, { x: -3180, z: 0, a: 0, floor: 'G' });
  assert.deepEqual([target.dents, target.damage], [before.dents, before.damage]);
  assert.equal(r.w.cars.filter((c) => c.id === 'parked').length, 1);
  console.log('PASS thrown cars return undamaged to their place');
}
{
  // Below 200 km/h nothing rolls and nothing is thrown.
  const w = JSON.parse(base), p = join(w, 'driver', 'Sol');
  const c = Object.assign(vehicle('test', 'sport', -3186, 0, 0), { driver: p.id, v: severeSpeed - 2, fast: true });
  const target = parked();
  w.cars = [c, target];
  for (let i = 0; i < 90; i++) step(w);
  assert(!c.wreck && !target.wreck && target.x > -3180 && !p.hospitalUntil);
  assert(massHeight(c) > 0.2 && massHeight(c) < 1);
}
console.log('PASS ordinary crashes are unchanged');
{
  // Two clients of a room, at 60 frames per second with late and missing packets.
  const w = JSON.parse(base), p = join(w, 'driver', 'Sol');
  const c = Object.assign(vehicle('test', 'sport', -3196, 0.7, 0), { driver: p.id, v: 66, fast: true });
  w.cars = [c, parked()];
  const truth = new Map(), packets = [];
  let arrival = 0;
  for (let i = 1; i <= 210; i++) {
    step(w);
    truth.set(w.tick, structuredClone(c));
    if (i % 3 === 0 || i % 41 === 0) continue;
    arrival = Math.max(arrival, i / 30 + [0.055, 0.015, 0.024, 0.08, 0.042][i % 5]);
    packets.push({ tick: w.tick, i, arrival, state: structuredClone({ tick: w.tick, cars: w.cars, players: {} }) });
  }
  const first = packets[0].tick - packets[0].i;
  const motion = createRoomMotion(1 / 30);
  let packet, last, worst = 0, tilt = 0, jump = 0, frames = 0;
  for (let i = 0; i < 6.8 * 60; i++) {
    const now = i / 60;
    while (packets[0]?.arrival <= now) motion.receive((packet = packets.shift()).state);
    if (!packet) continue;
    const local = Math.floor(now * 30 + 1e-8);
    motion.frame(packet.tick, Math.max(0, local - packet.i), now * 30 - local, 1 / 60);
    const drawn = motion.pose(packet.state.cars[0], true);
    const real = truth.get(first + local);
    if (!drawn.wreck?.q || !real?.wreck) continue;
    assert([drawn.x, drawn.y, drawn.z, ...drawn.wreck.q].every(Number.isFinite));
    worst = Math.max(worst, hypot(drawn.x - real.x, drawn.y - real.y, drawn.z - real.z));
    const same = abs(drawn.wreck.q.reduce((sum, n, j) => sum + n * real.wreck.q[j], 0));
    tilt = Math.max(tilt, 2 * Math.acos(Math.min(1, same)));
    if (last && frames > 6) jump = Math.max(jump, hypot(drawn.x - last.x, drawn.y - last.y, drawn.z - last.z));
    last = drawn;
    frames++;
  }
  assert(frames > 150 && worst < 6 && jump < 2, `${frames} frames, ${worst} m, ${jump} m`);
  assert(tilt < 1.6, `${tilt} rad`);
  console.log(`PASS rooms draw the crash smoothly (${worst.toFixed(1)} m, ${jump.toFixed(2)} m per frame, ${tilt.toFixed(2)} rad)`);
}
