import assert from 'node:assert/strict';
import {
  world,
  join,
  driver,
  command,
  step,
  move,
  action,
  pose,
  garage,
  close,
} from '../../../page/game/hydratation-city/core.js';
import {
  point,
  regional,
  paths,
  height,
  floor,
  nearby,
  drop,
  buyer,
  route,
  dist,
} from '../../../page/game/hydratation-city/world.js';
const w = world(),
  p = join(w, 'one', 'Ana'),
  q = join(w, 'two', 'Mara');
const go = (n, i) => {
  for (let t = 0; t < n; t++) step(w, { one: i });
};
const act = (k) => command(w, p, k);
// Begin this job test on the Maré frontage, across town from Nova.
Object.assign(p,pose(-128,-16.5));
assert.equal(act('use'), 'ok');
go(1, { yaw: -0.7854 });
go(1, { yaw: -0.7854 });
go(85, { go: 1 });
assert.equal(action(w, p), 'order');
assert.equal(act('car'), 'pickup');
go(2, { yaw: 0.7854 });
go(2, { yaw: 0.7854 });
go(219, { go: 1 });
go(2, { yaw: -0.7854 });
go(171, { go: 1 });
assert.equal(act('enter'), 'ok');
let c = driver(w, p);
assert(c.loan);
assert.equal(c.fast, false);
assert.equal(act('sell'), 'busy');
for (let i = 0; i < 1500 && p.x < 472; i++) go(1, { go: 1 });
go(60, { brake: true });
console.log('arrival', p.x, p.z);
assert.ok(p.x > 470);
assert.equal(act('finish'), 'paid');
assert.equal(p.cash, 600);
assert.notEqual(act('finish'), 'paid');
for (let type of ['car', 'moto', 'bike']) {
  let test = world(),
    a = join(test, 'a', 'A'),
    b = join(test, 'b', 'B');
  test.doors = true;
  Object.assign(a, pose(-128, -25));
  assert.equal(command(test, a, type), 'pickup');
  let v = test.cars.at(-1);
  Object.assign(a, pose(v.x - 2, v.z));
  assert.equal(command(test, a, 'enter'), 'ok');
  Object.assign(b, pose(v.x - 2, v.z));
  command(test, b, 'enter');
  assert.equal(driver(test, a), v);
  assert.ok(!driver(test, b));
  Object.assign(v, pose(drop.x, drop.z));
  move(test, a, {});
  assert.equal(command(test, a, 'finish'), 'paid');
  test = JSON.parse(JSON.stringify(test));
  a = test.players.a;
  command(test, a, 'finish');
  assert.equal(a.cash, 600);
}
let sold = world(),
  s = join(sold, 's', 'S');
Object.assign(s, pose(-170, 10));
let doSale = (k) => command(sold, s, k);
doSale('enter');
let car = driver(sold, s);
assert.equal(car.stolen, 's');
assert.equal(car.fast, true);
let lot = garage(s);
Object.assign(car, pose(lot.x, lot.z));
move(sold, s, {});
assert.equal(doSale('park'), 'park');
sold = JSON.parse(JSON.stringify(sold));
s = sold.players.s;
assert.equal(doSale('enter'), 'ok');
assert(driver(sold, s).stolen && !driver(sold, s).owner, 'parking did not legalize the car');
assert.equal(doSale('sell'), 'offer');
doSale('no');
assert.equal(s.offer, null);
doSale('sell');
doSale('yes');
let price = s.offer.price;
assert.notEqual(doSale('handoff'), 'paid');
Object.assign(driver(sold, s), pose(buyer.x, buyer.z));
move(sold, s, {});
assert.equal(doSale('handoff'), 'paid');
doSale('handoff');
assert.equal(s.cash, price);
for (let path of paths) {
  for (let sign of [-1, 1]) {
    let s = sign === 1 ? 0 : path.len,
      prev = point(path, s);
    prev.floor = path.id;
    for (let i = 0; i < path.len; i += 1) {
      let next = point(path, s + sign * i),
        surface = floor(prev, next.x, next.z, true);
      assert.ok(surface && Math.abs(next.y - surface.y) < 0.15, path.id + ' ' + i);
      prev = { ...next, floor: surface.id };
    }
  }
}
assert.ok(route({ x: 600, y: 12, z: 390 }, { x: 1400, y: 42, z: 390 }).length > 2);
let high = world(),
  r = join(high, 'r', 'R');
let fast = high.cars[3];
fast.driver = r.id;
fast.fast = true;
// Follow the regional bend. A straight run along x=3900 now crosses a
// reflector post on the shoulder before the end of the acceleration test.
Object.assign(fast, point(regional, -850), { floor: regional.id });
for (let i = 0; i < 550; i++) {
  const here = nearby(fast.x, fast.z).find((h) => h.id === regional.id);
  assert.ok(here && here.d < 1);
  const target = point(regional, here.s + Math.max(5, fast.v * 0.53));
  const angle = Math.atan2(target.z - fast.z, target.x - fast.x) - fast.a;
  move(high, r, { go: 1, turn: Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.max(2, fast.v * 0.2) });
}
assert.equal(fast.damage, 0);
assert.equal(r.v * 3.6, 250);
console.log('PASS solo trip, jobs, seats, sale, profile, all sampled road surfaces, speed', r.v * 3.6);

// Two diners order before either car has left.
let shared = world(),
  diners = ['a', 'b'].map((id) => join(shared, id, id));
for (let a of diners) {
  Object.assign(a, pose(-128, -24));
  assert.equal(command(shared, a, 'car'), 'pickup');
  Object.assign(a, pose(a.job.goal.x - 2, a.job.goal.z));
  assert.equal(command(shared, a, 'enter'), 'ok');
}
for (let i = 0; i < 180; i++) step(shared, { a: { go: 1 } });
assert.ok(diners[0].x > -90);
assert.equal(driver(shared, diners[1]).v, 0);
console.log('PASS simultaneous loan pickups');

const { instruments, gearLimits, bodyType } =
  await import('../../../page/game/hydratation-city/drivetrain.js');
for (const [id, model, slow, fast] of [
  ['park0', 'car', 80, 210],
  ['park1', 'moto', 80, 172.8],
  ['park8', 'suv', 70, 180],
  ['vezel-red', 'vezel', 80, 180],
  ['cab0', 'taxi', 75, 190],
  ['park3', 'sport', 80, 250],
  ['street-lancer', 'lancer', 80, 255],
  ['street-supra', 'supra', 80, 285],
  ['street-gtr', 'gtr', 80, 315],
  ['street-rx7', 'rx7', 80, 270],
]) {
  const track = world(),
    pilot = join(track, 'test', 'Test'),
    car = track.cars.find((c) => c.id === id);
  assert.equal(bodyType(car), model);
  assert.deepEqual(gearLimits(car), { slow, fast });
  track.cars = [car];
  track.people = [];
  Object.assign(car, pose(-3500, 0), { driver: pilot.id, ai: false });
  assert.equal(instruments(car).gear, 1);
  const run = (frames, input = { go: 1 }) => {
    for (let i = 0; i < frames; i++) move(track, pilot, input);
    return instruments(car);
  };
  const low = run(110);
  assert.equal(low.speed, slow);
  assert.equal(low.gear, 1);
  command(track, pilot, 'fast');
  assert(instruments(car).rpm < low.rpm);
  const high = run(300);
  assert.equal(high.speed, fast);
  assert.equal(high.gear, 2);
  assert.equal(instruments(JSON.parse(JSON.stringify(car))).gear, 2);
  command(track, pilot, 'slow');
  const shifting = run(1);
  assert.equal(shifting.gear, 1);
  assert(shifting.speed < fast && shifting.speed > fast - 2);
  // Downshifting bleeds off 0.96 km/h per tick, even from the GT-R's top speed.
  assert.equal(run(Math.max(185, Math.ceil((fast - slow) / 0.96))).speed, slow);
  assert.equal(run(60, { brake: true }).speed, 0);
  assert.equal(run(20, { go: -1 }).gear, 'R');
  assert.equal(car.damage, 0);
  console.log('PASS', model, slow, fast, 'km/h, downshift, braking and reverse');
}
assert.deepEqual(instruments({ v: 0, type: 'car' }), { speed: 0, rpm: 800, gear: 1 });
{
  const track = world(),
    pilot = join(track, 'test', 'Test'),
    car = track.cars.find((c) => c.id === 'park2');
  car.driver = pilot.id;
  command(track, pilot, 'fast');
  assert.equal(car.fast, false);
  assert.equal(gearLimits(car), undefined);
}
