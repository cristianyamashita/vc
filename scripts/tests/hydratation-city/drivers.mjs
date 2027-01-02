// One shot at whoever is at the wheel: the driver dies, the car does not. It
// rolls to a stop, the traffic goes around it, and it can be taken.
import assert from 'node:assert/strict';
import { availableSeat, command, driver, join, occupiedCar, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { castOf, driverOf, seatOf } from '../../../page/game/hydratation-city/drivers.js';
import { halfLength, halfWidth } from '../../../page/game/hydratation-city/contacts.js';
import { bail } from '../../../page/game/hydratation-city/billing.js';
import { standDown } from '../../../page/game/hydratation-city/police.js';
import { policeTotal } from './on-call.mjs';
import { lines, shuttle } from '../../../page/game/hydratation-city/transit.js';
import { weapons } from '../../../page/game/hydratation-city/weapons.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';

const { atan2, cos, hypot, sin, PI } = Math;
function scene(type, more = {}, gun = 'pistol') {
  const w = world(), p = join(w, 'local', 'Kai');
  w.hour = 11;
  w.hourPaused = true;
  p.owned.push(...Object.keys(weapons));
  const c = { ...vehicle('t', type, 300, 3.4, 0), y: height(300, 3.4), floor: 'G', ai: true, v: 8, fast: false, damage: 0, ...more };
  // Off its route, so it only waits for the shot.
  if (type === 'bus') Object.assign(c, { line: w.cars.find((o) => o.type === 'bus').line, waitUntil: 1e9 });
  // Only the car, so that a tick takes little time.
  w.cars = [c];
  delete w.market;
  w.people = [];
  Object.assign(p, { x: 300, z: 20, y: height(300, 20), floor: 'G', v: 0, cash: 9000 });
  command(w, p, 'draw-' + gun);
  return { w, p, c };
}
// From `bearing` around the car, at a point of it: x to the nose, z to the
// right, and metres above the ground.
function shoot({ w, p, c }, bearing, far, { x, z, y }) {
  const at = { x: c.x + cos(c.a) * x - sin(c.a) * z, z: c.z + sin(c.a) * x + cos(c.a) * z, y: c.y + y };
  Object.assign(p, { x: c.x + cos(bearing) * far, z: c.z + sin(bearing) * far, floor: 'G' });
  p.y = height(p.x, p.z);
  p.a = atan2(at.z - p.z, at.x - p.x);
  p.readyAt = 0;
  step(w, { local: { brake: -1, lift: atan2(at.y - p.y - 1.58, hypot(at.x - p.x, at.z - p.z)) / 1.48 } });
  return w.shots.at(-1);
}
const settle = (w, c) => {
  for (let i = 0; i < 400 && (c.skid || (c.wreck && c.wreck.rest === undefined)); i++) step(w);
};
const bearings = { right: PI / 2, left: -PI / 2, front: 0, rear: PI, corner: 0.7 };

// Every kind of vehicle, from every side, with a single pistol shot.
{
  let hits = 0;
  for (const type of ['car', 'taxi', 'sport', 'tesla', 'willys', 'eType', 'cybertruck', 'bentayga', 'pajero', 'hilux', 'boxTruck', 'bus'])
    for (const [side, bearing] of Object.entries(bearings)) {
      const s = scene(type), { w, p, c } = s, seat = seatOf(c), heavy = seat.long > 0.7;
      assert(Math.abs(seat.x) < halfLength(c) && Math.abs(seat.z) < halfWidth(c) && driverOf(w, c), type);
      const shot = shoot(s, bearing, heavy ? 13 : 9, { x: seat.x, z: seat.z, y: heavy ? 1.9 : 1.25 });
      if (heavy && side === 'rear') {
        assert(!shot.driver && c.ai && c.damage > 0.03, 'not through the whole load');
        continue;
      }
      assert(shot.driver && shot.remaining === 0 && c.slain === w.tick, type + ' ' + side);
      assert(!shot.destroyed && !c.wreck && c.damage < 0.05, 'the car is not blown up');
      const from = c.x, speed = c.v;
      settle(w, c);
      const rolled = dist(c, { x: from, z: c.z });
      assert(speed > 7 && rolled > 5 && rolled < 13 && !c.v && c.a === 0, type + ' rolls to a stop, it was ' + rolled.toFixed(1));
      assert(!c.ai && !driverOf(w, c));
      assert(p.charges.people.sum === bail.people && p.pursuit.limit === 1000 && p.pursuit.fatalAt);
      hits++;
    }
  console.log('PASS one shot kills the driver and leaves the car alone,', hits, 'times');
}
// Aimed at the bonnet, the boot or a wheel it is a shot at the car, as before.
{
  for (const at of [{ x: 1.7, z: 0, y: 0.6 }, { x: -1.7, z: 0, y: 0.7 }, { x: 1.4, z: 0.8, y: 0.4 }]) {
    const s = scene('car'), shot = shoot(s, PI / 2, 9, at);
    assert(shot.hit && !shot.driver && s.c.ai && s.c.damage > 0.08 && shot.remaining > 80);
  }
  const s = scene('car', { ai: false, v: 0 }), shot = shoot(s, PI / 2, 9, { x: 0, z: 0.39, y: 1.2 });
  assert(!shot.driver && s.c.damage > 0.08 && !s.p.charges.people, 'nobody is in a parked car');
  // A rocket still blows it up.
  const r = scene('car', {}, 'launcher'), blast = shoot(r, PI / 2, 14, { x: 0, z: 0.39, y: 1.2 });
  assert(!blast.driver && blast.destroyed && r.c.wreck?.shot && r.c.slain === undefined);
  console.log('PASS shots at the car itself, at an empty one, and a rocket');
}
// On a motorcycle the rider falls beside it.
{
  const s = scene('moto'), { w, c } = s, shot = shoot(s, PI / 2, 9, { x: -0.1, z: 0, y: 1.4 });
  assert(shot.driver);
  const [body] = w.people;
  assert(body.fall.fatal && body.once && body.shirt && dist(body, c) < 2);
  settle(w, c);
  assert(!c.wreck.shot && c.damage < 0.2, 'the motorcycle only fell over');
  assert(Object.keys(s.p.charges).join() === 'people,dents');
  console.log('PASS the rider of a motorcycle falls off');
}
// The body can be pulled out, and the car driven away.
{
  const s = scene('car'), { w, p, c } = s;
  shoot(s, PI / 2, 9, { x: 0, z: 0.39, y: 1.2 });
  settle(w, c);
  const again = JSON.parse(JSON.stringify(w));
  restoreCrowd(again);
  assert.equal(again.cars.find((o) => o.id === c.id).slain, c.slain, 'saved');
  Object.assign(p, { x: c.x, z: c.z + 2.2, v: 0 });
  assert(!availableSeat(w, p), 'nobody rides along with the dead');
  delete p.pursuit;
  w.cars = [c];
  delete w.market;
  assert.equal(command(w, p, 'use'), 'ok');
  assert(driver(w, p) === c && c.slain === undefined && c.stolen);
  const body = w.people.find((n) => n.once);
  assert(body.fall.fatal && body.cast === castOf(c.id) && !body.officer && dist(body, c) < 2.6);
  assert(p.charges.theft && p.charges.people.n === 1, 'charged once');
  for (let i = 0; i < 60; i++) step(w, { local: { go: 1 } });
  assert(c.v > 4 && c.x > 300 && occupiedCar(w, p) === c, 'and it drives');
  for (let i = 0; i < 5200 && w.people.includes(body); i++) step(w);
  assert(!w.people.includes(body) && !w.replacements?.some((o) => o.person.id === body.id), 'gone for good');
  console.log('PASS taking the car leaves the body in the street');
}
// A bus of the line waits with its driver, and somebody can drive it away.
{
  const w = world(), p = join(w, 'local', 'Kai');
  p.owned.push('pistol');
  const onDuty = w.cars.filter((o) => o.type === 'bus' && o.ai && o.floor === 'G');
  // The shuttle of the prison only takes passengers.
  const van = onDuty.find((o) => lines[o.line] === shuttle);
  if (van) {
    Object.assign(p, { x: van.x - sin(van.a) * 3, z: van.z + cos(van.a) * 3, y: van.y, floor: 'G', v: 0 });
    assert.equal(command(w, p, 'busDrive:' + van.id), 'busy');
  }
  const c = onDuty.find((o) => o !== van);
  w.cars = [c];
  delete w.market;
  w.people = [];
  const s = { w, p, c };
  c.waitUntil = w.tick + 40;
  Object.assign(p, { floor: 'G', v: 0 });
  command(w, p, 'draw-pistol');
  shoot(s, c.a + PI / 2, 8, { x: 2.7, z: 0.57, y: 1.8 });
  assert(w.shots.at(-1).driver && c.slain !== undefined);
  for (let i = 0; i < 1000; i++) (p.damage = 0), delete p.pursuit, step(w);
  assert(!c.ai && c.slain !== undefined && w.cars.includes(c), 'the bus waits');
  Object.assign(p, { x: c.x - sin(c.a) * 3, z: c.z + cos(c.a) * 3, v: 0 });
  command(w, p, 'holster');
  w.cars = [c];
  delete w.market;
  assert.equal(command(w, p, 'busDrive:' + c.id), 'busBoarded');
  assert(c.driver === p.id && c.slain === undefined && w.people.some((n) => n.once));
  console.log('PASS a bus without its driver');
}
// Otherwise it goes back to the traffic once nobody is looking.
{
  const s = scene('car'), { w, p, c } = s, from = { x: c.x, z: c.z };
  shoot(s, PI / 2, 9, { x: 0, z: 0.39, y: 1.2 });
  settle(w, c);
  for (let i = 0; i < 1500; i++) step(w);
  assert(!c.ai && c.slain !== undefined, 'it stays while somebody is there');
  standDown(w, p);
  Object.assign(p, { x: -900, z: 3 });
  for (let i = 0; i < 400 && !c.ai; i++) step(w);
  assert(c.ai && c.slain === undefined && !c.damage && dist(c, from) < 40);
  const { x } = c;
  for (let i = 0; i < 90; i++) step(w);
  assert(c.x > x + 5, 'with somebody else at the wheel');
  console.log('PASS back in the traffic with another driver');
}
// A lorry on the ring road is followed by another one and does not come back.
{
  const w = world(), p = join(w, 'local', 'Kai');
  p.owned.push('sniper');
  const c = w.cars.find((o) => o.ring !== undefined && o.way === -1), { ring } = c;
  w.cars = w.cars.filter((o) => o.ring !== undefined);
  delete w.market;
  w.people = [];
  const count = w.cars.length, side = c.a + PI / 2;
  Object.assign(p, { x: c.x - cos(side) * 4, z: c.z - sin(side) * 4, y: c.y, floor: c.floor, v: 0 });
  command(w, p, 'draw-sniper');
  // From the median, two metres above the road, to be clear of the barrier.
  c.v = 0;
  const seat = seatOf(c), to = { x: c.x + cos(c.a) * seat.x - sin(c.a) * seat.z, z: c.z + sin(c.a) * seat.x + cos(c.a) * seat.z };
  p.a = atan2(to.z - p.z, to.x - p.x);
  step(w, { local: { brake: -1, lift: atan2(0.3, hypot(to.x - p.x, to.z - p.z)) / 1.48 } });
  assert(w.shots.at(-1).driver && c.slain !== undefined, 'hit on the ring road');
  settle(w, c);
  for (let i = 0; i < 130; i++) step(w);
  assert(c.ring === undefined && w.cars.includes(c));
  Object.assign(p, { x: 0, z: 3, y: height(0, 3), floor: 'G' });
  standDown(w, p);
  for (let i = 0; i < 1200 && (w.cars.includes(c) || w.cars.filter((o) => o.ring !== undefined).length < count); i++) step(w);
  assert(!w.cars.includes(c) && w.cars.some((o) => o.ring === ring) && w.cars.filter((o) => o.ring !== undefined).length === count);
  console.log('PASS the ring road gets another lorry');
}
// In a patrol car it is an officer. The colleague gets out and goes on alone.
{
  const s = scene('car', { police: 'beat', cops: 2, round: 0, id: 'patrol0-0' }), { w, p, c } = s;
  const before = policeTotal(w);
  shoot(s, PI / 2, 9, { x: 0, z: 0.39, y: 1.2 });
  assert(c.slain === w.tick && c.cops === 1 && c.police === p.id && p.charges.officers.sum === bail.officers);
  assert.equal(policeTotal(w), before - 1);
  settle(w, c);
  let partner;
  for (let i = 0; i < 90 && !partner; i++) (p.damage = 0), step(w), (partner = w.people.find((n) => n.unit === c.id));
  assert(partner && partner.duty === p.id && !c.cops, 'the other one gets out');
  assert(c.slain !== undefined && c.police === p.id && !c.down);
  // They take the wheel when the suspect is gone.
  command(w, p, 'holster');
  Object.assign(p, { x: c.x + 260, z: 3, y: height(c.x + 260, 3) });
  for (let i = 0; i < 700 && c.slain !== undefined; i++) step(w), delete p.arrest;
  assert(c.slain === undefined && c.cops === 1, 'and drives on alone');
  // The last one in it: nobody comes back for the car.
  delete c.skid;
  Object.assign(c, { v: 0, police: p.id });
  Object.assign(p, { a: 0, damage: 0 });
  command(w, p, 'draw-pistol');
  shoot(s, PI / 2, 9, { x: 0, z: 0.39, y: 1.2 });
  settle(w, c);
  step(w);
  assert(c.cops === 0 && c.police === 'off' && c.down && p.charges.officers.n === 2);
  assert.equal(policeTotal(w), before - 2);
  console.log('PASS officers at the wheel count for the force of 30');
}
// Another player is as strong at the wheel as on foot.
{
  const s = scene('sport', { ai: false, v: 0 }), { w, p, c } = s, q = join(w, 'other', 'Ren');
  Object.assign(q, { x: c.x, z: c.z, y: c.y, a: 0, cash: 100 });
  c.driver = q.id;
  let shots = 0;
  while (!q.fall && shots < 6) shoot(s, PI / 2, 9, { x: 0, z: 0.39, y: 1.2 }), shots++;
  assert(shots === 3 && q.fall.fatal && !occupiedCar(w, q) && !c.wreck && p.charges.people.n === 1, 'three pistol shots, it was ' + shots);
  for (let i = 0; i < 120 && !q.rescue; i++) step(w);
  assert(q.rescue && q.fall === undefined);
  console.log('PASS a player at the wheel');
}
