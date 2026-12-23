import assert from 'node:assert/strict';
import { command, join, step, vehicle, world, leave } from '../../../page/game/hydratation-city/core.js';
import { vehiclesTouch, blockedGround } from '../../../page/game/hydratation-city/contacts.js';
import { poseSample, renderPose } from '../../../page/game/hydratation-city/motion.js';

function ride(speed = 0) {
  const w = world(),
    p = join(w, 'local', 'Sol');
  const c = Object.assign(vehicle('park1', 'moto', -256, 3), { driver: p.id, v: speed });
  w.cars = [c];
  w.people = [];
  const run = (n, input = {}) => {
    for (let i = 0; i < n; i++) step(w, { local: input });
  };
  return { w, p, c, run };
}
{
  const { w, p, c, run } = ride();
  assert.equal(command(w, p, 'slow'), 'slow');
  run(30, { go: 1 });
  assert(c.v > 0 && c.wheelLift === 0);
  assert.equal(command(w, p, 'fast'), 'fast');
  run(30, { go: 1 });
  assert.equal(c.wheelLift, 0);
  run(60, { brake: 1 });
  assert.equal(c.v, 0);
  run(15, { go: 1 });
  assert(c.wheelLift > 0.5);
  run(1);
  const lift = c.wheelLift;
  run(1, { go: 1 });
  assert(c.wheelLift < lift);
  run(15, { go: 1 });
  assert.equal(c.wheelLift, 0);
}
{
  const { w, p, c, run } = ride();
  command(w, p, 'fast');
  for (const sign of [-1, 1]) w.cars.push(vehicle('car' + sign, 'car', -245, 3 + sign * 1.6));
  run(60, { go: 1 });
  assert(c.x > -240 && c.wheelLift > 0.5);
  const lift = c.wheelLift;
  run(120, { go: 1 });
  assert.equal(c.wheelLift, lift);
  const prev = poseSample(c);
  run(1);
  assert(c.wheelLift < lift && c.wheelLift > 0);
  assert.equal(renderPose(c, prev, 0.5).wheelLift, (lift + c.wheelLift) / 2);
  run(10);
  assert.equal(c.wheelLift, 0);
  assert(c.v > 0);
  run(15, { go: 1 });
  assert.equal(c.wheelLift, 0);
  run(30, { brake: 1 });
  assert.equal(c.wheelLift, 0);
  run(1, { brake: 1 });
  assert(c.wheelLift < 0);
}
for (const input of [{ brake: 1 }, { go: -1 }, { go: 1, brake: 1 }]) {
  const { w, p, c, run } = ride(120 / 3.6);
  command(w, p, 'fast');
  run(30, input);
  assert.equal(c.wheelLift, 0);
  run(1, input);
  assert(c.wheelLift < 0);
  run(5, input);
  assert(c.wheelLift < -0.4);
  run(40, { brake: 1 });
  assert.equal(c.v, 0);
  assert.equal(c.wheelLift, 0);
  run(10, { go: -1 });
  assert(c.v < 0 && c.wheelLift === 0);
}
{
  const { c, run } = ride(119 / 3.6);
  run(40, { brake: 1 });
  assert(c.v > 0 && c.wheelLift === 0);
}
{
  const { w, p, c, run } = ride(48);
  command(w, p, 'fast');
  run(12, { brake: 1 });
  run(1);
  assert(c.v * 3.6 > 120);
  run(30, { brake: 1 });
  assert.equal(c.wheelLift, 0);
  run(5, { brake: 1 });
  assert(c.wheelLift < -0.4);
  run(10);
  assert(c.v > 0 && c.wheelLift === 0);
}
for (const sign of [-1, 1]) {
  const { w, p, c, run } = ride(12);
  command(w, p, 'fast');
  run(13, { turn: sign, go: 1 });
  assert(c.lean * sign > 0.8 && c.wheelLift === 0);
  leave(w, p);
  assert.equal(c.lean, 0);
  assert.equal(c.wheelLift, 0);
}
{
  const { w, p, c, run } = ride(9);
  run(8, { brake: 1 });
  run(10, { brake: 1 });
  assert.equal(command(w, p, 'exit'), 'ok');
  assert(!c.driver && !c.lean && !c.wheelLift);
}
{
  // Slowly enough to stay on it. See ricochet.mjs for the falls.
  const { w, c, run } = ride(4);
  const car = vehicle('other', 'car', -252, 3);
  w.cars.push(car);
  run(22);
  assert.equal(c.v, 0);
  assert(Math.abs(car.x - c.x - 3.44) < 0.002);
  assert(!vehiclesTouch(car, c));
  run(7, { go: -1 });
  assert(c.v < 0);
}
// Roll must build before full cornering, then cross upright on reversal.
for (const sign of [-1, 1]) {
  const { c, run } = ride(20);
  run(1, { turn: sign });
  const first = c.a;
  assert(c.lean * sign > 0 && c.lean * sign < 0.2);
  run(12, { turn: sign });
  assert(c.a * sign > first * sign * 20 && c.lean * sign > 0.8);
  const heading = c.a;
  run(1, { turn: -sign });
  assert(c.lean * sign > 0 && (c.a - heading) * sign > 0);
  run(11, { turn: -sign });
  assert(c.lean * sign < -0.6 && c.steer * sign < 0);
  run(30);
  assert(Math.abs(c.lean) < 0.01 && Math.abs(c.rollRate) < 0.1);
}
{
  const normal = ride(18), wet = ride(18), lifted = ride(18);
  wet.w.rain = 1;
  Object.assign(lifted.c, { fast: true, wheelie: true, wheelLift: 0.62, throttle: 1 });
  for (const rider of [normal, wet, lifted]) rider.run(10, { go: 1, turn: 1 });
  assert(normal.c.a > wet.c.a && wet.c.a > lifted.c.a);
  assert(lifted.c.wheelLift > 0.5 && normal.c.lean > lifted.c.lean);
}
console.log('PASS roll transition, opposing steering, reduced wet and wheelie cornering');
for (const a of [0, Math.PI / 4, Math.PI / 2, 2.51]) {
  const c = vehicle('m', 'moto', 0, 0, a);
  for (const [along, across, turn, hit] of [
    [0, 1.42, 0, false],
    [0, 1.4, 0, true],
    [3.45, 0, 0, false],
    [3.43, 0, 0, true],
    [0, 2.78, Math.PI / 2, true],
    [0, 2.8, Math.PI / 2, false],
  ]) {
    const car = vehicle(
      'o',
      'car',
      along * Math.cos(a) - across * Math.sin(a),
      along * Math.sin(a) + across * Math.cos(a),
      a + turn,
    );
    assert.equal(vehiclesTouch(c, car), hit);
    assert.equal(vehiclesTouch(car, c), hit);
    car.y += 5;
    assert(!vehiclesTouch(c, car));
  }
}
const m = vehicle('m', 'moto', -128, -17.5);
assert(!blockedGround(m));
assert(blockedGround(m, -128, -17.7));
m.a = Math.PI / 2;
assert(blockedGround(m));
console.log(
  'PASS motorcycle clearance, angled contacts, wall, throttle hold, coasting, braking, turns, exit and disconnect',
);
