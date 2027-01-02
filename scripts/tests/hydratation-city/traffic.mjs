import assert from 'node:assert/strict';
import { pose, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { touchesCar, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { busPose, lines } from '../../../page/game/hydratation-city/transit.js';
import { dist } from '../../../page/game/hydratation-city/world.js';
import { noPatrols } from './on-call.mjs';

function bus(line, s, id) {
  const route = lines[line];
  const stop = route.stops.findIndex((p) => p.s > s);
  return {
    ...vehicle(id, 'bus', 0, 0),
    ...busPose(route, s),
    line,
    stop: stop < 0 ? 0 : stop,
    ai: true,
  };
}

const eastbound = (x, id) => bus(3, x - lines[3].sections[0].x, id);
const westbound = (x, id) => ({ ...vehicle(id, 'car', x, 202.6, Math.PI), ai: true, next: 3 });

function advance(w) {
  const before = w.cars.map(({ x, z, v }) => ({ x, z, v }));
  step(w);
  for (const [i, c] of w.cars.entries()) {
    // The shuttle of the prison is faster than the others on the open road.
    const fastest = Math.max(15, Math.abs(c.v), Math.abs(before[i].v));
    assert(fastest < 25 && dist(c, before[i]) <= fastest / 30 + 0.011, 'no teleport');
    for (let j = 0; j < i; j++) assert(!vehiclesTouch(c, w.cars[j]), 'no contact');
    for (const p of w.people) assert(!p.fall && !touchesCar(c, p.x, p.y, p.z));
  }
}

// Right turn across line 104 at the unsignalled junction of X -600 and Z 200.
for (const reverseOrder of [false, true]) {
  const w = noPatrols(world());
  const pickup = { ...westbound(-573, 'pickup'), type: 'cybertruck', v: 12 };
  const buses = [0, 1, 2].map((i) => ({ ...eastbound(-627 - i * 13, 'bus' + i), v: 15 }));
  w.cars = [pickup, ...buses];
  if (reverseOrder) w.cars.reverse();
  w.people = [];
  for (let i = 0; i < 660; i++) {
    advance(w);
    assert(
      w.cars.every((c) => c.v >= 0),
      'anticipate the turn without backing up',
    );
  }
  assert(pickup.z < 180 && buses.every((c) => c.x > -580), 'both approaches clear');
}

// A saved game may already have two packed queues nose to nose. The
// pickup is committed to its curve, with a line 102 bus behind the cars.
for (const reverseOrder of [false, true]) {
  const w = noPatrols(world());
  const arc = { x: -591.5, z: 190.6, radius: 12 };
  const a = Math.PI + 0.605;
  const pickup = {
    ...westbound(arc.x + arc.radius * Math.sin(a), 'pickup'),
    z: arc.z - arc.radius * Math.cos(a),
    type: 'cybertruck',
    arc,
    a,
  };
  const cars = [pickup, westbound(-591.4, 'one'), westbound(-585.3, 'two')];
  const part = lines[1].sections[2];
  const orange = bus(1, part.start + part.x + 577.4, 'orange');
  const buses = [0, 1, 2].map((i) => eastbound(-605.8 - i * 9.69, 'purple' + i));
  w.cars = [...cars, orange, ...buses];
  if (reverseOrder) w.cars.reverse();
  w.people = [];
  restoreCrowd(w);
  const last = buses.at(-1);
  const origin = last.x;
  // Somebody who stays there. The guests of the bars do not count: no car gets to them.
  const walker = { ...pose(origin - 5, last.z), id: 41, surrenderUntil: w.tick + 900 };
  w.people.push(walker);
  for (let i = 0; i < 90; i++) advance(w);
  assert(last.x > origin - 0.6, 'stop reversing for a pedestrian');
  w.people = [];
  let backed = false;
  for (let i = 0; i < 1150; i++) {
    advance(w);
    if (last.x < origin - 2) backed = true;
    assert(pickup.v >= 0, 'finish the committed turn first');
  }
  assert(backed, 'the rear of the bus queue makes space');
  assert(cars.every((c) => c.z < 180) && orange.x < -620 && buses.every((c) => c.x > -580));
}

// Line 101 turns away from 103. The tangent crosses the waiting bus,
// but the actual bend clears it without any reverse manoeuvre.
{
  const w = noPatrols(world());
  const part = lines[0].sections[1];
  const turning = bus(0, part.start + part.run + 7.58, 'turn');
  const waiting = bus(2, 985.91 - lines[2].sections[0].x, 'wait');
  w.people = [];
  w.cars = [turning, waiting];
  for (let i = 0; i < 360; i++) {
    advance(w);
    assert(turning.v >= 0 && waiting.v >= 0);
  }
  assert(turning.x < 970 && waiting.z < -225);
}
console.log('PASS junction priority, saved queues, safe reversing and curved bus paths');
