import assert from 'node:assert/strict';
import { dt, join, move, roomInput, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { laneAssist } from '../../../page/game/hydratation-city/lane-assist.js';
import { isHeavy } from '../../../page/game/hydratation-city/drivetrain.js';
import { specs } from '../../../page/game/hydratation-city/handling.js';

const w = world();
const p = join(w, 'driver', 'Test');
w.people = [];
function launch(type, speed, x = -3200, z = 0) {
  const c = vehicle('arcade', type, x, z, 0);
  w.cars = [c];
  return Object.assign(c, { driver: p.id, fast: true, sedan: type === 'car', v: speed / 3.6 });
}
function run(frames, turn = 0, keys = {}) {
  const input = { steering: 3, go: 1, turn, ...keys };
  for (let i = 0; i < frames; i++) move(w, p, input);
}
// Measure the direction of travel, not just the rotation of the body.
const course = (c) => c.a - (c.slip || 0);
const degrees = (angle) => (angle * 180) / Math.PI;
const cars = Object.keys(specs).filter((type) => !isHeavy({ type }));
for (const type of cars) {
  for (const sign of [-1, 1]) {
    for (const speed of [72, 120, 180, 250]) {
      const label = type + ' at ' + speed;
      const tap = launch(type, speed);
      run(3, sign);
      run(9);
      assert(degrees(course(tap)) * sign > 0 && degrees(course(tap)) * sign < 4, label + ' tap');
      assert(!tap.steer && !tap.yawRate && !tap.brakeSlide, label + ' centering');

      const held = launch(type, speed);
      run(15, sign);
      const angle = course(held) * sign;
      assert(degrees(angle) > 400 / speed && angle > 4 * course(tap) * sign, label + ' held key');
      run(12);
      assert(degrees(course(held) * sign - angle) < 2.6, label + ' overshoot');
      assert(!held.yawRate && !held.damage && !held.brakeSlide);

      const swap = launch(type, speed);
      run(15, sign);
      const before = course(swap);
      run(1, -sign);
      assert((course(swap) - before) * sign < 0, label + ' first-tick reversal');
      assert(swap.steer * sign < 0 && swap.yawRate * sign < 0, label + ' opposite lock');
    }
    for (const rain of [0, 1]) {
      w.rain = rain;
      const c = launch(type, 72);
      const handbrake = { brake: 1, lift: sign };
      for (let frame = 0; frame < 30; frame++) {
        const z = c.z;
        run(1, sign, handbrake);
        assert((c.z - z) * sign >= 0 && Math.abs(c.slip) <= 0.35, type + ' entry');
      }
      assert(c.brakeSlide && c.v < 17 && c.v > 11 && c.slip * sign > 0.29, type + ' drift');
      run(6, -sign, handbrake);
      assert(Math.abs(c.slip) < 0.04, type + ' catch slide');
      run(12);
      assert(!c.brakeSlide && !c.slip && !c.steer && !c.yawRate);
      const normal = launch(type, 72);
      run(12, sign, { go: -1 });
      assert(normal.v < 17 && !normal.brakeSlide && Math.abs(normal.slip) < 0.1);
    }
    w.rain = 0;
  }
}
console.log('PASS Arcade taps, sustained turns, reversal, braking and drift on', cars.length, 'cars');

for (const sign of [-1, 1]) {
  for (const brake of [0, 1]) {
    const c = launch('sport', 72, brake ? -413 : -419, 3 * sign);
    run(brake ? 35 : 38, sign, { brake, lift: brake * sign });
    run(20);
    assert(Math.abs(degrees(course(c)) * sign - 90) < 4);
    assert(Math.abs(c.x + 400) < 3 && c.z * sign > 22 && !c.damage);
  }
  const moto = launch('moto', 90);
  run(12, sign);
  assert(moto.lean * sign > 0.9 && degrees(moto.a) * sign > 12);
  run(3, -sign);
  assert(moto.lean * sign < 0 && moto.steer * sign < 0);
  run(8);
  assert(Math.abs(moto.lean) < 0.01);
}
console.log('PASS Arcade street corners with and without drift, motorcycle lean and reversal');

// Lane assist supplies the bend until the driver takes over. The room must
// honour a guided arc even when a keyboard profile travels with the input.
{
  const car = launch('car', 46.8, -380, -1.7);
  const assist = laneAssist();
  const straight = { go: 1, turn: 0, steering: 3 };
  const guided = assist.controls(w, car, straight, dt);
  assert(assist.lane && Number.isFinite(guided.arc));
  move(w, p, roomInput(guided));
  const manual = { ...straight, turn: 1 };
  assert.equal(assist.controls(w, car, manual, dt), manual);
  const before = course(car);
  move(w, p, roomInput(manual));
  assert(course(car) > before && !assist.lane);
  const bend = launch('sport', 180);
  move(w, p, roomInput({ steering: 3, arc: -0.01, turn: 1, go: 1 }));
  assert(Math.abs(course(bend) + 0.01 * bend.v * dt) < 1e-6 && !bend.keyHold);
}
console.log('PASS lane assist, room curvature and manual Arcade takeover');
