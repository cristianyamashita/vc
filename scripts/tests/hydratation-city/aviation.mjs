import assert from 'node:assert/strict';
import {
  action,
  command,
  flightSeat,
  join,
  leave,
  move,
  pose,
  respawnTicks,
  restoreCrowd,
  step,
  vehicle,
  world,
} from '../../../page/game/hydratation-city/core.js';
import { hospitalFee } from '../../../page/game/hydratation-city/billing.js';
import { airfields, standOf } from '../../../page/game/hydratation-city/airfields.js';
import { aircraftTypes, aboard, reserved } from '../../../page/game/hydratation-city/aviation.js';
import { clamp, dist, height, hospital, PI, route } from '../../../page/game/hydratation-city/world.js';
const field = airfields[0];
function rent(type, origin = field) {
  const w = world(),
    p = join(w, 'pilot', 'Sol');
  const c = w.aircraft.find((o) => o.type === type && o.field === origin.id);
  const price = type === 'plane' ? 1000 : 800;
  p.cash = price;
  assert.equal(command(w, p, type), 'busy');
  Object.assign(p, pose(origin.office.x, origin.office.z));
  assert.equal(command(w, p, 'use'), 'airfield');
  p.cash--;
  assert.equal(command(w, p, type), 'poor');
  assert.equal(c.renter, undefined);
  p.cash++;
  assert.equal(command(w, p, type), 'rentedAircraft');
  assert.equal(command(w, p, type), 'busy');
  assert.equal(p.cash, 0);
  assert.equal(command(w, p, 'boardAircraft'), 'busy');
  Object.assign(p, pose(c.x - 3, c.z));
  assert.equal(command(w, p, 'use'), 'boardedAircraft');
  assert.equal(aboard(w, p), c);
  assert.equal(command(w, p, 'drone'), 'busy');
  assert.equal(command(w, p, 'reset'), 'busy');
  return { w, p, c };
}
for (const type of ['plane', 'trike']) {
  const { w, p, c } = rent(type);
  const stand = standOf(c);
  const speed = aircraftTypes[type].rotate;
  // Fly a complete circuit with the same inputs as the joystick. No pose edits after boarding.
  const advance = (input) => {
    move(w, p, input);
    assert(!p.hospitalUntil, JSON.stringify(c));
    assert.equal(c.y, p.y);
  };
  for (let i = 0; i < 30; i++) advance({ lift: 1 });
  assert.equal(p.y, field.y);
  for (let i = 0; i < 820 && p.y < field.y + 72; i++) advance({ go: 1, lift: 1 });
  assert(c.airborne && p.y > field.y + 65);
  assert.equal(command(w, p, 'returnAircraft'), 'busy');
  const save = structuredClone(w);
  restoreCrowd(save);
  restoreCrowd(save);
  const restored = join(save, p.id, p.name);
  assert.deepEqual(aboard(save, restored), c);
  assert.equal(restored.y, p.y);
  const flyTo = (x, z, approach = false) => {
    for (let i = 0; i < 3000; i++) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < 32 || c.landed) return;
      const a = Math.atan2(z - p.z, x - p.x) - p.a;
      const turn = clamp(4 * Math.atan2(Math.sin(a), Math.cos(a)), -1, 1);
      const target = approach ? clamp((p.z - 930) * 0.115, 0, 75) : 75;
      const lift = clamp((target + field.y - p.y) * 0.25 - c.vy * 0.12 + Math.abs(c.lean) * 0.24, -1, 1);
      const go = p.v > speed * 1.15 ? -1 : p.v < speed * 1.12 ? 1 : 0;
      advance({ go, turn, lift });
    }
    assert.fail(JSON.stringify(c));
  };
  flyTo(stand.x, 950);
  flyTo(stand.x + 610, 950);
  flyTo(stand.x + 610, 2130);
  flyTo(stand.x, 2130);
  flyTo(stand.x, 1690);
  flyTo(stand.x, 220, true);
  assert(c.landed, JSON.stringify(c));
  assert.equal(action(w, p), '');
  for (let i = 0; i < 4000 && p.z > stand.z + 2; i++) {
    const angle = Math.atan2(stand.z - p.z, stand.x - p.x) - p.a;
    const turn = clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -1, 1);
    advance({ turn, go: p.z > stand.z + 24 ? 1 : p.v > 3 ? -1 : 1, lift: 1 });
    assert(!c.airborne);
  }
  for (let i = 0; i < 30; i++) advance({ brake: true });
  assert.equal(command(w, p, 'use'), 'returned', JSON.stringify(c));
  assert(!aboard(w, p) && !reserved(w, p));
  assert.equal(
    dist(
      w.aircraft.find((v) => v.type === type),
      stand,
    ),
    0,
  );
  assert.equal(p.cash, 0);
  console.log('PASS', type, 'purchase, takeoff, midair save, circuit, landing, taxi and return');
}
{
  const w = world(),
    p = join(w, 'solo', 'Jo');
  delete w.aircraft;
  restoreCrowd(w);
  restoreCrowd(w);
  assert.equal(w.aircraft.length, airfields.length * 2 + 1);
  assert.deepEqual(w.aircraft.filter((c) => c.field === 'bruma').map((c) => c.type), ['plane']);
  assert.deepEqual(route(p, field.office).at(-2), { x: field.driveway.x, z: field.office.z });
  for (let z = field.z; z <= field.end.z; z += 5) assert.equal(height(field.x, z), field.y);
  for (const c of w.aircraft) {
    Object.assign(p, pose(c.x - 3, c.z));
    assert.equal(command(w, p, 'boardAircraft'), 'busy');
    assert(!aboard(w, p));
  }
}
for (const type of ['plane', 'trike']) {
  const { w, p, c } = rent(type);
  const guests = [];
  for (let i = 1; i <= aircraftTypes[type].seats; i++) {
    const q = join(w, 'guest' + i, 'Kai');
    Object.assign(q, pose(field.office.x, field.office.z), { cash: 1500 });
    assert.equal(command(w, q, type), 'busy');
    assert.equal(q.cash, 1500);
    Object.assign(q, pose(c.x - 3, c.z + i * 0.6));
    if (i === aircraftTypes[type].seats) {
      assert(!flightSeat(w, q));
      assert.equal(command(w, q, 'flightSeat'), 'busy');
      leave(w, q);
    } else {
      step(w);
      assert.equal(flightSeat(w, q), c);
      assert.equal(command(w, q, 'flightSeat'), 'boardedAircraft');
      assert.equal(command(w, q, 'returnAircraft'), 'busy');
      guests.push(q);
    }
  }
  for (let i = 0; i < 240; i++) move(w, p, { go: 1, lift: 1 });
  assert(c.airborne);
  for (const q of guests) {
    assert.equal(q.y, c.y);
    assert.equal(command(w, q, 'exit'), 'busy');
  }
  Object.assign(c, { y: field.y + 0.05, vy: -9, pitch: -0.23 });
  step(w);
  assert(!reserved(w, p));
  for (const person of [p, ...guests]) {
    assert(person.rescue && person.hospitalUntil > w.tick + respawnTicks);
    assert.equal(person.cash, person === p ? 0 : 1500);
    assert.equal(person.hospitalDue, hospitalFee);
    assert(!aboard(w, person));
  }
  for (let i = 0; i < 6500 && p.rescue; i++) step(w);
  for (const person of [p, ...guests]) {
    assert(!person.hospitalUntil);
    assert(dist(person, hospital) < 5);
    // Whoever rented the plane also pays for it.
    assert.deepEqual(person.bill.items.map(({ kind, sum }) => [kind, sum]), person === p ? [['hospital', hospitalFee], ['cars', type === 'plane' ? 6000 : 4000]] : [['hospital', hospitalFee]]);
  }
}
{
  const { w, p, c } = rent('plane');
  const q = join(w, 'second', 'Rin');
  const trike = w.aircraft.find((v) => v.type === 'trike');
  Object.assign(q, pose(field.office.x, field.office.z), { cash: 800 });
  assert.equal(command(w, q, 'trike'), 'rentedAircraft');
  Object.assign(q, pose(trike.x - 3, trike.z));
  assert.equal(command(w, q, 'boardAircraft'), 'boardedAircraft');
  for (const craft of [c, trike]) Object.assign(craft, { x: 1710, z: 700, y: 120, v: 25, airborne: true });
  step(w);
  assert(p.hospitalUntil && q.hospitalUntil);
  assert(w.aircraft.every((v) => !v.renter));
}
for (const obstacle of ['roof', 'terminal', 'car', 'wing', 'wrongStand', 'overrun', 'stall', 'person']) {
  const { w, p, c } = rent('plane');
  if (obstacle === 'roof') Object.assign(c, pose(-128, -26), { airborne: true, y: 4.1, v: 24 });
  if (obstacle === 'terminal') Object.assign(c, pose(field.terminal.x, field.terminal.z + 7, -PI / 2));
  if (obstacle === 'car') w.cars.push(vehicle('impact', 'suv', c.x, c.z + 2));
  if (obstacle === 'wing') w.cars.push(vehicle('tip', 'boxTruck', c.x + 5, c.z));
  if (obstacle === 'person') w.people.push({ ...pose(c.x, c.z + 2), id: 'npc' });
  if (obstacle === 'wrongStand') {
    Object.assign(c, field.stands.trike);
    assert.equal(command(w, p, 'returnAircraft'), 'busy');
  }
  if (obstacle === 'overrun') Object.assign(c, { z: field.end.z - 0.2, v: 23 });
  if (obstacle === 'stall') {
    Object.assign(c, { airborne: true, v: 8, y: field.y + 2 });
    for (let i = 0; i < 30 && !p.hospitalUntil; i++) move(w, p, { lift: 1, go: -1 });
  }
  move(w, p, { go: 1 });
  assert(p.hospitalUntil, obstacle);
  assert(p.cash === 0 && p.hospitalDue === hospitalFee && p.charges.cars.n === 1);
  assert(!reserved(w, p));
}
{
  const { w, p, c } = rent('trike');
  const q = join(w, 'other', 'Rin');
  Object.assign(q, pose(c.x - 3, c.z));
  assert.equal(command(w, q, 'flightSeat'), 'boardedAircraft');
  leave(w, p);
  assert(!aboard(w, q) && !reserved(w, p));
  assert(dist(q, standOf(c)) < 5);
}
console.log(
  'PASS old saves, access, capacity, conflicts, hard landings, stall, collisions, hospital and departure',
);
for (const type of ['plane', 'trike']) {
  const { w, p, c } = rent(type);
  const guest = join(w, 'guest', 'Kai');
  Object.assign(guest, pose(c.x + 3, c.z));
  assert.equal(command(w, guest, 'flightSeat'), 'boardedAircraft');
  const speed = type === 'plane' ? 160 : 90;
  const low = type === 'plane' ? 80 : 55;
  const high = type === 'plane' ? 220 : 120;
  for (const key of [
    'ap-9-100',
    'ap-501-100',
    'ap-100-0',
    'ap-1e2-100',
    'ap-100-' + (high + 1),
    'ap-100-' + (low - 1),
  ]) {
    assert.equal(command(w, p, key), 'busy');
    assert(!c.autopilot);
  }
  const preset = 'ap-110-' + speed;
  assert.equal(command(w, p, 'ap-home'), 'busy');
  assert.equal(command(w, guest, preset), 'busy');
  assert.equal(command(w, p, preset), 'airArmed');
  assert.equal(command(w, guest, 'ap-off'), 'busy');
  function run(ticks, input) {
    for (let i = 0; i < ticks; i++) {
      move(w, p, input);
      assert(!p.hospitalUntil && c.autopilot);
    }
  }
  function reached(altitude, airspeed) {
    assert(Math.abs(c.y - height(c.x, c.z) - altitude) < 0.5);
    assert(Math.abs(c.v * 3.6 - airspeed) < 0.5);
  }
  run(60, {});
  assert.equal(c.v, 0);
  run(240, { go: 1, lift: 1 });
  assert(c.airborne);
  run(1200, {});
  reached(110, speed);
  const save = structuredClone(w);
  restoreCrowd(save);
  assert.deepEqual(aboard(save, save.players[p.id]).autopilot, { altitude: 110, airspeed: speed });
  const heading = c.a;
  assert.equal(command(w, guest, 'ap-home'), 'busy');
  run(240, { turn: 1 });
  assert(c.a - heading > 1);
  reached(110, speed);
  assert.equal(command(w, p, 'ap-65-' + low), 'airHold');
  run(750, { turn: 0.75 });
  reached(65, low);
  assert.equal(command(w, p, 'ap-125-' + high), 'airHold');
  run(1500, { turn: -1 });
  reached(125, high);
  assert.equal(command(w, p, 'ap-off'), 'airManual');
  assert(!c.autopilot);
  for (const input of [{ turn: 1 }, { go: 1 }, { lift: -1 }, { brake: 1 }]) {
    assert.equal(command(w, p, 'ap-home'), 'airReturning');
    move(w, p, input);
    assert(!c.autopilot);
  }
  for (const input of [{ go: 1 }, { go: -1 }, { lift: 1 }, { lift: -1 }, { brake: 1 }]) {
    assert.equal(command(w, p, preset), 'airHold');
    move(w, p, input);
    assert(!c.autopilot);
  }
  Object.assign(c, {
    x: field.x,
    z: field.z + 40,
    y: field.y + 0.008,
    vy: -1,
    v: aircraftTypes[type].rotate,
    lean: 0,
    pitch: 0,
  });
  assert.equal(command(w, p, preset), 'airHold');
  move(w, p, {});
  assert(c.landed && !c.autopilot);
  assert.equal(command(w, p, preset), 'busy');
  console.log(
    'PASS',
    type,
    'autopilot, pilot authority, takeoff, turns, descent, speed range, reload, override and landing',
  );
}
// The rising approach west of Kiri needs a climb before the ground rises.
for (const type of ['plane', 'trike']) {
  const kiri = airfields.find((f) => f.id === 'kiri');
  const { w, p, c } = rent(type, kiri);
  assert.equal(command(w, p, 'ap-10-' + (type === 'plane' ? 185 : 110)), 'airArmed');
  for (let i = 0; i < 4400 && c.x > -4850; i++) {
    move(w, p, c.airborne ? {} : { go: 1, lift: 1 });
    assert(!p.hospitalUntil);
    if (c.x < kiri.end.x) assert(c.y - height(c.x, c.z) > 2);
  }
  assert(c.x < kiri.end.x - 1000);
  Object.assign(c, { x: kiri.x, z: kiri.z, y: 545, vy: 0 });
  assert.equal(command(w, p, 'ap-500-100'), 'airHold');
  for (let i = 0; i < 600; i++) {
    move(w, p, {});
    assert(c.y <= 550);
  }
  assert(c.y > 549);
}
console.log('PASS terrain following and flight ceiling');
