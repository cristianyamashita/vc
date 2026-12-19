import assert from 'node:assert/strict';
import { world, vehicle, step } from '../../../page/game/hydratation-city/core.js';
import { signals, stopLine, bayOffset, solid } from '../../../page/game/hydratation-city/world.js';

// Front bumper must stay behind the line. The queue should start moving
// again when the light changes, even after a full stopped interval.
for (const x of signals) {
  const w = world();
  w.people = [];
  w.tick = 396;
  const cab = Object.assign(vehicle('test', 'car', x - 52, -1.7), { ai: true, v: 12 });
  w.cars = [cab];
  for (let i = 0; i < 231; i++) {
    step(w);
    assert.ok(w.red && cab.x + 2.39 < x - stopLine);
  }
  assert.ok(cab.v === 0 && cab.x > x - stopLine - 3.2);
  for (let i = 0; i < 145; i++) step(w);
  assert.ok(!w.red && cab.x > x);
}

const w = world();
for (const c of w.cars.filter((c) => c.id.startsWith('park'))) {
  for (const x of [c.x - 2.4, c.x + 2.4]) assert.ok(c.z + 1.01 < 8 + bayOffset(x));
}
w.cars = w.cars.filter((c) => !c.ai);
let crossed = 0,
  walked = 0;
for (let i = 0; i < 720; i++) {
  step(w);
  for (const p of w.people) {
    if (!p.id) continue;
    if (Math.abs(p.x + 200) < 7.8) {
      assert.ok(Math.abs(Math.abs(p.z) - 15.8) < 1.7);
      crossed++;
    }
    if (p.z > 0 && p.x >= -176 && p.x <= -106) {
      assert.ok(p.z > 8 + bayOffset(p.x));
      walked++;
    }
  }
}
assert.ok(crossed > 0 && walked > 0);
for (const x of [-600, -400, -200, 200, 400, 600])
  for (let z = -16; z <= 16; z++)
    assert.ok(!solid(x, z, 1, true), 'Obstructed intersection at ' + x + ',' + z);
console.log('PASS red lights, crossing, parking clearance and central junctions');
