import assert from 'node:assert/strict';
import { airfields, branches, fieldAt, onRunway, standOf } from '../../../page/game/hydratation-city/airfields.js';
import {
  action,
  command,
  join,
  leave,
  move,
  pose,
  rentalCar,
  restoreCrowd,
  vehicle,
  world,
  dt,
} from '../../../page/game/hydratation-city/core.js';
import { aboard, reserved } from '../../../page/game/hydratation-city/aviation.js';
import { dist, height, route, regional, point, snowCover } from '../../../page/game/hydratation-city/world.js';
import { blockedGround, roadsideHits } from '../../../page/game/hydratation-city/contacts.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
assert.equal(airfields.length, 5);
assert.equal(branches.length, 7);
assert.equal(branches.filter((b) => b.city && districtAt(b.desk.x, b.desk.z).name === 'Central').length, 2);
const walk = (p, at) => Object.assign(p, pose(at.x, at.z));
const city = { x: 0, z: 0, y: 0, floor: 'G' };
// Check the triangulated 25 m rural grid as well as the simulation height.
function meshHeight(x, z) {
  const a = Math.floor(x / 25) * 25,
    b = Math.floor(z / 25) * 25;
  const u = (x - a) / 25,
    v = (z - b) / 25;
  return (
    (u + v <= 1
      ? height(a, b) * (1 - u - v) + height(a + 25, b) * u + height(a, b + 25) * v
      : height(a + 25, b + 25) * (u + v - 1) + height(a + 25, b) * (1 - v) + height(a, b + 25) * (1 - u)) -
    0.35
  );
}
for (const f of airfields) {
  const snow = f.id === 'kiri' || f.id === 'yuki' ? 1 : 0;
  for (const location of [f.office, f.end]) assert.equal(snowCover(location.x, location.z), snow);
  const w = world();
  for (let v = -68; v <= f.length; v += 4)
    for (const u of v < 0 ? [-92, 28] : [-23, 0, 23]) {
      const { x, z } = fieldAt(f, u, v);
      assert.equal(height(x, z), f.y);
      if (f.station) assert(meshHeight(x, z) < f.y, f.id);
    }
  for (const d of [f.office, f.branch.desk, f.branch.bays[0]]) {
    const gps = route(city, d);
    assert(
      gps.some((p) => dist(p, f.driveway) < 1),
      f.id,
    );
    assert(
      gps.some((p) => dist(p, f.gate) < 1),
      f.id,
    );
  }
  for (const { a, dx, dz, len } of f.segments)
    for (const k of [-7, -3, 0, 3, 7])
      for (let i = 1; i <= len; i++) {
        const x = a.x + (i * dx - dz * k) / len,
          z = a.z + (i * dz + dx * k) / len;
        const c = vehicle('probe', 'car', x, z, Math.atan2(dz, dx));
        assert(Math.abs(c.y - height(x - dx / len, z - dz / len)) < 0.08, f.id);
        if (f.station) assert(meshHeight(x, z) < c.y, f.id);
        assert(!blockedGround(c) && !roadsideHits(w, c).length, f.id);
      }
  if (!f.station) continue;
  for (const sign of [-1, 1]) {
    const p = join(w, 'driver', 'Leo'),
      c = w.cars.find((c) => c.type === 'tesla');
    w.people = [];
    w.cars = [c];
    const q = point(regional, f.station - 300 * sign);
    Object.assign(c, q, { a: q.a + (sign < 0 ? Math.PI : 0), driver: p.id, floor: 'R', fast: true });
    let result;
    const pilot = createPilot((m) => (result = m));
    assert(pilot.start(c, f.office));
    for (let i = 0; pilot.active && i < 9000; i++) {
      move(w, p, pilot.controls(w, c, {}, dt));
      w.tick++;
      assert(!c.damage && !c.recovery);
    }
    assert.equal(result, 'arrived');
    assert(dist(c, f.gate) < 9);
  }
}
console.log('PASS graded runways, GPS, access lanes and driving in from both directions');
for (const f of airfields)
  for (const type of ['plane', 'trike']) {
    const w = world(),
      p = join(w, 'pilot', 'Ana');
    p.cash = 1500;
    walk(p, f.office);
    assert.equal(command(w, p, type), 'rentedAircraft');
    const c = reserved(w, p);
    walk(p, fieldAt(f, type === 'plane' ? -12 : 12, type === 'plane' ? -34 : -21));
    assert.equal(command(w, p, 'use'), 'boardedAircraft');
    for (let i = 0; i < 600 && c.y < f.y + 50; i++) move(w, p, { go: 1, lift: 1 });
    assert(c.airborne && !p.hospitalUntil, f.id);
    const target = airfields[(airfields.indexOf(f) + 1) % airfields.length];
    // Start the final approach just above the asphalt, aligned towards V1.
    Object.assign(c, fieldAt(target, -21, 190), {
      a: target.visitor.a + Math.PI,
      y: target.y + 1,
      v: type === 'plane' ? 23 : 15,
      vy: -1.8,
      pitch: -0.08,
    });
    for (let i = 0; i < 250 && !c.landed; i++) move(w, p, { lift: -1 });
    assert(c.landed && !p.hospitalUntil, target.id);
    for (let i = 0; i < 1200 && dist(c, target.visitor) > 1; i++)
      move(w, p, { go: dist(c, target.visitor) > 24 ? 1 : c.v > 3 ? -1 : 1 });
    for (let i = 0; i < 30; i++) move(w, p, { brake: true });
    assert.equal(command(w, p, 'returnAircraft'), 'busy');
    assert.equal(command(w, p, 'use'), 'visited', JSON.stringify(c));
    assert(!aboard(w, p) && reserved(w, p) === c);
    walk(p, target.branch.desk);
    assert.equal(command(w, p, 'rentCar'), 'carRented');
    const car = rentalCar(w, p);
    walk(p, { x: car.x + 2.5, z: car.z });
    assert.equal(command(w, p, 'use'), 'ok');
    assert.equal(command(w, p, 'use'), 'carReturned');
    walk(p, fieldAt(target, -24, -18));
    assert.equal(command(w, p, 'use'), 'boardedAircraft');
    for (let i = 0; i < 600 && c.y < target.y + 50; i++) move(w, p, { go: 1, lift: 1 });
    assert(c.airborne && !p.hospitalUntil);
    // Return from the stopover without steering, changing power or braking.
    assert.equal(command(w, p, 'ap-home'), 'airReturning');
    for (let i = 0; i < 18000 && c.autopilot; i++) {
      move(w, p, {});
      assert(!p.hospitalUntil, JSON.stringify(c));
      if (c.landed) assert(onRunway(f, c.x, c.z));
    }
    assert(!c.autopilot && c.landed && !c.airborne && !c.v, JSON.stringify(c));
    assert.equal(c.y, f.y);
    assert.equal(command(w, p, 'ap-home'), 'busy');
    assert.equal(aboard(w, p), c);
    Object.assign(c, standOf(c));
    assert.equal(command(w, p, 'use'), 'returned');
    assert.equal(p.cash, type === 'plane' ? 0 : 200);
  }
console.log(
  'PASS aircraft takeoffs, landings, visitor parking, rentals, resuming flight and returning at origin',
);
{
  const w = world(),
    p = join(w, 'driver', 'Tom'),
    q = join(w, 'guest', 'Rita');
  assert.equal(command(w, p, 'rentCar'), 'busy');
  for (const a of branches)
    for (const b of branches) {
      walk(p, a.desk);
      p.cash = 499;
      assert.equal(command(w, p, 'use'), 'carRental');
      assert.equal(command(w, p, 'rentCar'), 'poor');
      p.cash = 500;
      assert.equal(command(w, p, 'rentCar'), 'carRented');
      assert.notEqual(command(w, p, 'rentCar'), 'carRented');
      const car = rentalCar(w, p);
      walk(q, { x: car.x + 3, z: car.z });
      assert.notEqual(action(w, q), 'enter');
      walk(p, { x: car.x - 3, z: car.z });
      assert.equal(command(w, p, 'enter'), 'ok');
      assert.equal(command(w, q, 'returnCar'), 'busy');
      Object.assign(car, pose(100, 100));
      assert.equal(command(w, p, 'returnCar'), 'busy');
      Object.assign(car, pose(b.bays[0].x, b.bays[0].z, b.bays[0].a), { v: 1 });
      assert.equal(command(w, p, 'returnCar'), 'busy');
      car.v = 0;
      assert.equal(command(w, p, 'use'), 'carReturned');
      assert.equal(p.cash, 0);
      assert(!rentalCar(w, p));
    }
  for (const player of [p, q]) {
    player.cash = 500;
    walk(player, branches[0].desk);
    assert.equal(command(w, player, 'rentCar'), 'carRented');
  }
  assert(dist(rentalCar(w, p), rentalCar(w, q)) >= 5);
  const saved = structuredClone(w);
  restoreCrowd(saved);
  assert.equal(rentalCar(saved, p).id, rentalCar(w, p).id);
  leave(w, p);
  assert(!rentalCar(w, p) && rentalCar(w, q));
}
console.log('PASS all 49 rental pairs, payment, concurrent bookings, permissions, save and leave');
