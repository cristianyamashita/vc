import assert from 'node:assert/strict';
import {
  world,
  join,
  pose,
  action,
  command,
  driver,
  step,
  vehicle,
  nearest,
  availableSeat,
  restoreCrowd,
  leave,
} from '../../../page/game/hydratation-city/core.js';
import { truckCompany, workshop, truckingStops, route } from '../../../page/game/hydratation-city/world.js';
import { blockedGround, roadsideHits } from '../../../page/game/hydratation-city/contacts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
for (const key of [
  'truckCompany',
  'workshop',
  'truckOffer',
  'freight',
  'recovery',
  'deliverLoad',
  'towPickup',
  'winch',
  'deliverCar',
  'truckingHelp',
])
  assert.equal(strings[key].filter(Boolean).length, 3, key);
const at = (obj, point) => Object.assign(obj, pose(point.x, point.z, Math.PI));
function hire(w, p, kind) {
  at(p, truckCompany);
  assert.equal(command(w, p, 'use'), 'truckCompany');
  assert.equal(command(w, p, kind), 'ok');
  const truck = driver(w, p);
  assert.equal(truck.loan, p.id);
  assert.equal(truck.id, p.job.car);
  assert.equal(truck.type, kind === 'freight' ? 'boxTruck' : 'flatbed');
  assert(!truck.stolen && !p.pursuit);
  return truck;
}
{
  const w = world(),
    p = join(w, 'local', 'Driver');
  for (const key of ['truckCompany', 'freight', 'recovery']) assert.equal(command(w, p, key), 'busy');
  at(p, truckCompany);
  p.offer = {};
  assert.equal(command(w, p, 'freight'), 'busy');
  p.offer = null;
  const truck = hire(w, p, 'freight');
  assert.equal(command(w, p, 'recovery'), 'busy');
  assert.equal(command(w, p, 'deliverLoad'), 'busy');
  const districts = new Set();
  for (let i = 0; i < truckingStops.length; i++) {
    const { id, goal } = p.job;
    districts.add(goal.name);
    assert(route(truck, goal).at(-2).x === goal.x);
    at(truck, goal);
    assert(!blockedGround(truck) && !roadsideHits(w, truck).length);
    truck.v = 0.5;
    assert.equal(command(w, p, 'deliverLoad'), 'busy');
    truck.v = 0;
    truck.floor = 'R';
    assert.equal(command(w, p, 'deliverLoad'), 'busy');
    truck.floor = 'G';
    assert.equal(action(w, p), 'deliverLoad');
    command(w, p, 'finish');
    assert.equal(p.cash, i * 800);
    assert.equal(command(w, p, 'use'), 'freightPaid');
    assert.equal(command(w, p, 'deliverLoad'), 'busy');
    assert.equal(p.receipts[id], 800);
    assert.equal(p.cash, (i + 1) * 800);
    assert.notEqual(p.job.id, id);
    assert.notEqual(p.job.goal.name, goal.name);
  }
  assert.equal(districts.size, 9);
  assert.equal(command(w, p, 'cancel'), 'ok');
  assert(!p.job && !w.cars.some((c) => c.loan === p.id));
  console.log('PASS depot access, GPS, nine districts, receipts and cancellation');
}
{
  let w = world(),
    p = join(w, 'local', 'Driver');
  let truck = hire(w, p, 'recovery');
  const target = w.cars.find((c) => c.id === p.job.target);
  assert(target.breakdown);
  at(truck, workshop);
  assert.equal(command(w, p, 'deliverCar'), 'busy');
  assert.equal(command(w, p, 'exit'), 'ok');
  at(p, target);
  assert.notEqual(nearest(w, p), target);
  assert.notEqual(availableSeat(w, p), target);
  const other = vehicle('other', 'flatbed', p.job.goal.x, p.job.goal.z);
  w.cars.push(other);
  other.driver = p.id;
  assert.equal(command(w, p, 'winch'), 'busy');
  delete other.driver;
  at(p, truck);
  assert.equal(command(w, p, 'enter'), 'ok');
  at(truck, p.job.goal);
  truck.z -= 4;
  assert.equal(command(w, p, 'winch'), 'rampBlocked');
  assert(!truck.cargo && !target.carrier);
  w.cars.pop();
  assert.equal(command(w, p, 'use'), 'ok');
  for (let i = 0; i < 30; i++) step(w);
  assert(truck.ramp && !p.job.loaded);
  w = JSON.parse(JSON.stringify(w));
  restoreCrowd(w);
  p = join(w, 'local', 'Driver');
  truck = driver(w, p);
  for (let i = 0; i < 60; i++) step(w);
  assert(!truck.ramp && p.job.loaded);
  assert.equal(truck.cargo, target.id);
  assert.deepEqual(p.job.goal, workshop);
  assert.equal(command(w, p, 'unloadCar'), 'rampBlocked');
  assert.equal(command(w, p, 'deliverCar'), 'busy');
  assert.equal(p.cash, 0);
  at(truck, workshop);
  assert.equal(command(w, p, 'use'), 'recoveryPaid');
  assert.equal(command(w, p, 'deliverCar'), 'busy');
  assert(!truck.cargo && !w.cars.some((c) => c.id === target.id));
  assert.equal(p.cash, 1200);
  assert(p.job.target !== target.id && !p.job.loaded);
  at(truck, p.job.goal);
  assert.equal(command(w, p, 'use'), 'ok');
  for (let i = 0; i < 86; i++) step(w);
  assert(p.job.loaded);
  assert.equal(command(w, p, 'cancel'), 'ok');
  assert(!w.cars.some((c) => c.loan === p.id));
  assert.equal(p.cash, 1200);
  console.log('PASS assigned truck, disabled car, obstructed ramp, saved transfer, handoff and cancellation');
}
{
  const w = world(),
    a = join(w, 'a', 'One'),
    b = join(w, 'b', 'Two');
  const first = hire(w, a, 'recovery');
  const second = hire(w, b, 'recovery');
  assert.notEqual(first.x, second.x);
  assert.notEqual(a.job.target, b.job.target);
  assert.notEqual(a.job.index, b.job.index);
  leave(w, a);
  assert(!w.cars.some((c) => c.loan === a.id));
  assert(w.cars.some((c) => c.id === b.job.target));
  console.log('PASS concurrent contracts and disconnect cleanup');
}
