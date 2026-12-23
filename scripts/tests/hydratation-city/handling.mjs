import assert from 'node:assert/strict';
import { world, join, vehicle, move, restoreCrowd, roomInput, dt } from '../../../page/game/hydratation-city/core.js';
import {
  inner,
  outer,
  point,
  nearby,
  hasBarrier,
  accesses,
} from '../../../page/game/hydratation-city/world.js';
import {
  contactMask,
  pavement,
  reversePath,
  specs,
  steeringSpeed,
  stickTurn,
} from '../../../page/game/hydratation-city/handling.js';
import { axleLayout, instruments, isHeavy } from '../../../page/game/hydratation-city/drivetrain.js';
import { halfLength, halfWidth } from '../../../page/game/hydratation-city/contacts.js';

const w = world(),
  p = join(w, 'driver', 'Test');
w.people = [];
function start(x, z, a, v) {
  const c = vehicle('park3', 'sport', x, z, a);
  w.cars = [c];
  return Object.assign(c, { v, fast: true, driver: p.id });
}
function run(n, input = {}) {
  for (let i = 0; i < n; i++) move(w, p, input);
}

// Q is independent of steering and road speed, including in a room.
const rev = roomInput({ rev: 1 });
const launch = roomInput({ rev: 1, go: 1 });
assert.equal(roomInput({ rev: 2 }).rev, undefined);
for (const type of ['car', 'sport', 'gtr', 'mustang']) {
  const stopped = () => Object.assign(start(-3200, 0, 0, 0), { type, sedan: type === 'car', fast: false });
  const ordinary = stopped();
  run(8, { go: 1 });
  assert(!ordinary.wheelspin);
  const car = stopped();
  const idle = instruments(car).rpm;
  run(5, rev);
  const rising = instruments(car).rpm;
  run(25, rev);
  assert(idle < rising && rising < instruments(car).rpm);
  assert.deepEqual([car.x, car.z, car.v, car.a, car.throttle], [-3200, 0, 0, 0, 0]);
  run(8, launch);
  assert(car.wheelspin > 0 && car.v > ordinary.v && !car.slip && !car.brakeSlide);
  run(25, launch);
  assert(!car.wheelspin && !car.rev && car.throttle === 1);
  run(1, { go: 1 });
  const speed = car.v;
  run(20, launch); // Q pressed while already holding W
  assert(car.v < speed && car.rev && !car.throttle && !car.wheelspin);
  assert.equal(car.a, 0);
  run(20);
  assert(!car.rev);
}
const coast = start(-3200, 0, 0, 20);
run(30);
const rolling = start(-3200, 0, 0, 20);
run(30, rev);
assert.deepEqual([rolling.v, rolling.x, rolling.z, rolling.a], [coast.v, coast.x, coast.z, coast.a]);
const slowing = start(-3200, 0, 0, 1);
run(60, launch);
assert(!slowing.v && !slowing.wheelspin);
run(1, rev);
run(1, launch);
assert(slowing.v > 0 && slowing.wheelspin);
const grid = start(-3200, 0, 0, 0);
p.activity = { kind: 'nightRace', start: w.tick + 90 };
run(20, rev);
assert(grid.rev && !grid.v);
delete p.activity;
run(1, launch);
assert(grid.wheelspin && grid.v > 0);
run(1, { brake: 1 });
assert(!grid.wheelspin);
run(20, rev);
run(20);
run(1, { go: 1 });
assert(!grid.wheelspin);
console.log('PASS clutch, free revs, coasting, launch, braking and race countdown');

// Q must have no effect on EVs, including when the room receives Q and W together.
for (const type of ['tesla', 'model3', 'modely', 'cybertruck']) {
  const electric = () => Object.assign(start(-3200, 0, 0, 0), { type });
  const ordinary = electric();
  run(30);
  run(8, { go: 1 });
  const car = electric();
  run(30, rev);
  assert(!car.rev && !car.v);
  run(8, launch);
  assert.deepEqual(car, ordinary);
  run(20, launch);
  assert(car.v > ordinary.v && !car.rev && !car.wheelspin && !car.clutchOpen);
}
console.log('PASS all four Teslas ignore Q at rest, on launch and in motion');

assert.equal(pavement(-135, 12), false);
assert.equal(pavement(-135, 17), true);
for (const a of accesses)
  for (const sign of [-1, 1])
    assert.equal(pavement(a.x + (a.east ? 0 : sign * 9), a.z + (a.east ? sign * 9 : 0)), false);
for (const sign of [1, -1]) {
  const c = start(-264, sign === 1 ? 5 : 15, (sign * Math.PI) / 2, 7);
  const masks = new Set();
  let bounce = 0;
  for (let i = 0; i < 45; i++) {
    run(1, { go: i % 5 === 0 ? 1 : 0 });
    masks.add(contactMask(c));
    bounce = Math.max(bounce, c.heave * sign);
  }
  assert.deepEqual([...masks], sign === 1 ? [0, 10, 15] : [15, 5, 0]);
  assert(c.v > 0 && !c.damage && bounce > 0.015 && bounce < 0.1);
  run(60, { brake: true });
  assert(Math.abs(c.heave) < 0.001);
}
console.log('PASS curb ascent, descent, independent axle contact, suspension settling, bay and ramp entries');
for (const sign of [-1, 1]) {
  const normal = start(-3200, 0, 0, 20);
  run(20, { brake: true, turn: sign });
  assert(normal.v > 0 && normal.v < 10 && !normal.brakeSlide && Math.abs(normal.slip) < 0.12);
  run(70, { brake: true, turn: sign });
  assert.equal(normal.v, 0);
  assert(Math.abs(normal.a) < 1.4);
  const shortcut = start(-3200, 0, 0, 20);
  run(30, { lift: sign, go: 1 });
  assert(shortcut.slip * sign > 0.32 && shortcut.slip * sign < 0.37);
  assert(shortcut.v > 12 && shortcut.v < 14);
  assert(Math.abs((shortcut.a - shortcut.slip) * sign - 0.81) < 0.1);
  const c = start(-3200, 0, 0, 20);
  const drift = { lift: sign, brake: true, go: 1, turn: sign, steering: 1 };
  run(6, drift);
  assert(c.v < 18 && c.v > 16 && Math.abs(c.slip) < 0.14);
  assert((c.a - c.slip) * sign < 0.2);
  run(24, drift);
  const settled = c.slip;
  const sustainedSpeed = c.v;
  assert(sustainedSpeed > 12 && sustainedSpeed < 14);
  run(30, drift);
  assert(c.brakeSlide && c.slip * sign > 0.32 && c.slip * sign < 0.37);
  assert(Math.abs(c.slip - settled) < 0.03);
  assert(Math.abs(c.v - sustainedSpeed) < 1);
  assert(Math.abs((c.a - c.slip) * sign - 1.76) < 0.15);
  run(8, { ...drift, turn: -sign });
  assert(c.slip * sign > 0 && Math.abs(c.slip) < 0.15);
  run(1);
  assert(!c.brakeSlide && !c.slideSide && !c.slideTime);
  const coast = start(-3200, 0, 0, 20);
  run(30, { lift: sign, brake: true, turn: sign });
  assert(coast.v > 9 && coast.v < sustainedSpeed - 2 && Math.abs(coast.a - coast.slip) < 1.3);
  run(18);
  assert.equal(coast.slip, 0);
}
// Enter at 72 km/h. The handbrake slows the car through the same arc,
// so hold for about 1.6 s before releasing into the perpendicular street.
for (const sign of [-1, 1]) {
  for (const keys of [{ brake: 1, turn: sign, lift: sign }, { lift: sign }]) {
    const car = start(-417, 3 * sign, 0, 20);
    run(48, { ...keys, go: 1, steering: 1 });
    run(24, { go: 1, steering: 1 });
    assert(Math.abs(car.x + 400) < 5 && car.z * sign > 22);
    assert(Math.abs(car.a * sign - Math.PI / 2) < 0.08);
    assert(!car.damage && !car.slip && car.v > 18);
  }
}
console.log('PASS 90-degree street exits with handbrake and shortcuts');
const slow = start(-3200, 0, 0, 3);
run(5, { turn: 1, lift: 1, brake: true });
// At parking speed the centre follows the front wheel, with no rear skid.
assert(!slow.brakeSlide && Math.abs(slow.slip + Math.atan(0.46 * Math.tan(slow.steer))) < 1e-6);
assert(slow.v < 1);
console.log('PASS sustained Space drift, countersteering, release and low-speed braking');

// Flat, unobstructed road. Exercise the same 30 Hz inputs as the keyboard
// and touch controls, including restored vehicles without slideSide.
const cars = Object.keys(specs).filter((type) => !isHeavy({ type }));
for (const type of cars) {
  function launch(speed) {
    const car = start(-3200, 0, 0, speed / 3.6);
    car.type = type;
    car.sedan = type === 'car';
    return car;
  }
  for (const sign of [-1, 1]) {
    // From a straight start, neither input may displace the car outside
    // the requested turn, including before the slip angle settles.
    for (const speed of [50, 80, 120, 180, 240]) {
      for (const rain of [0, 1]) {
        w.rain = rain;
        for (const keys of [{ brake: 1, turn: sign, lift: sign }, { lift: sign }]) {
          const entry = launch(speed);
          for (let frame = 0; frame < 30; frame++) {
            const z = entry.z;
            run(1, { ...keys, go: 1, steering: 1 });
            assert((entry.z - z) * sign >= 0, type + ' drift pushed outwards at ' + speed);
            // Front tyres load before the rear steps out. The path must
            // stay on the requested side even during this brief transient.
            assert(entry.slip * sign > -0.08 && Math.abs(entry.slip) < 0.39);
          }
          assert(entry.z * sign > 1 && entry.brakeSlide);
          assert(entry.v < speed / 3.6 * 0.94, type + ' handbrake failed to slow car');
          assert(entry.slip * sign > 0.22);
          run(20);
          assert(Math.abs(entry.slip) < 0.04 && !entry.brakeSlide);
        }
      }
    }
    w.rain = 0;
    const tap = launch(100);
    run(3, { steering: 1, turn: sign });
    run(6, { steering: 1 });
    const degrees = (tap.a * sign * 180) / Math.PI;
    assert(degrees > 1.3 && degrees < 2.2, type + ' highway correction');
    assert.equal(tap.steer, 0);

    const micro = launch(250);
    run(1, { steering: 1, turn: sign });
    run(6, { steering: 1 });
    const correction = (micro.a * sign * 180) / Math.PI;
    assert(correction > 0 && correction < 0.1 && !micro.steer, type + ' high-speed tap');

    const lane = launch(180);
    run(14, { steering: 1, turn: sign });
    run(4, { steering: 1 });
    run(14, { steering: 1, turn: -sign });
    run(25, { steering: 1 });
    assert(lane.z * sign > 3 && lane.z * sign < 5, type + ' lane change');
    assert(Math.abs(lane.a) < 0.025 && Math.abs(lane.yawRate) < 0.003);
    assert(!lane.damage && Math.abs(lane.slip) < 0.006);

    // Compare the actual digital control profiles at identical speed and throttle.
    function keyboardArc(steering) {
      const car = launch(180);
      run(15, { steering, turn: sign, go: 1 });
      return sign * car.a;
    }
    const soft = keyboardArc(0);
    const quick = keyboardArc(1);
    const sharp = keyboardArc(2);
    assert(quick > soft && sharp > 1.04 * quick, type + ' keyboard response');
    const digital = launch(180);
    run(3, { steering: 1, turn: sign });
    run(8, { steering: 1 });
    assert(Math.abs(digital.z) < 0.8 && digital.steer === 0 && !digital.keyHold);
    run(12, { steering: 1, turn: sign, go: -1 });
    assert(!digital.brakeSlide && Math.abs(digital.slip) < 0.12, type + ' foot brake');
    const initialYaw = digital.yawRate * sign;
    run(3, { steering: 1, turn: -sign });
    assert(digital.yawRate * sign < initialYaw && Math.abs(digital.keyHold) <= 0.11);
    run(3, { steering: 1, turn: -sign });
    assert(digital.yawRate * sign < 0);
    run(8, { steering: 1, turn: -sign, lift: -sign, brake: 1 });
    assert(digital.brakeSlide, type + ' handbrake');

    const corner = launch(80);
    run(12, { turn: 0.45 * sign, go: -1 });
    assert(Math.abs(corner.slip) < 0.02);
    assert(corner.a * sign > 0.04 && corner.a * sign < 0.13, type + ' trail braking');

    const swap = launch(80);
    run(12, { lift: sign, turn: sign, brake: true, go: 1 });
    assert(swap.slip * sign > 0.12 && swap.slip * sign < 0.23);
    run(8, { lift: -sign, turn: -sign, brake: true, go: 1 });
    assert(Math.abs(swap.slip) < 0.1);
    run(1);
    assert.equal(swap.slideSide, 0);

    function recover(turn) {
      const car = launch(72);
      run(13, { lift: sign, go: 1, turn: sign, brake: true });
      run(5, { turn });
      return Math.abs(car.slip);
    }
    assert(recover(-sign) < recover(0), type + ' countersteer');
  }
  function stopDistance(rain) {
    w.rain = rain;
    const car = launch(100);
    run(100, { brake: true });
    assert.equal(car.v, 0);
    return car.x + 3200;
  }
  const dry = stopDistance(0);
  assert(stopDistance(1) > dry * 1.25, type + ' wet braking');
  w.rain = 0;
}
console.log('PASS steering taps, braking, slide intent, countersteer and rain on', cars.length, 'cars');
for (const [drive, models] of Object.entries({
  FWD: ['car', 'taxi', 'vezel'],
  RWD: ['sport', 'model3', 'mustang', 'ferrari', 'fordGT', 'supra', 'rx7'],
  AWD: ['suv', 'hilux', 'cybertruck', 'tesla', 'modely', 'lamborghini', 'lancer', 'gtr'],
})) {
  for (const type of models) assert.equal(axleLayout({ type }).drive, drive, type);
}

// Give all three layouts the same road, speed and keyboard input.
function poweredTurn(type) {
  const c = start(-3200, 0, 0, 25);
  c.type = type;
  c.sedan = type === 'car';
  run(30, { turn: 1, go: 1, steering: 1 });
  assert(c.loadShift > 0 && c.lean < 0 && c.yawRate > 0);
  const result = { drive: axleLayout(c).drive, angle: c.a, slip: c.slip, speed: c.v };
  // Returning the steering to centre must not instantly kill angular momentum.
  run(1, { steering: 1 });
  assert(c.a > result.angle && c.yawRate > 0);
  run(8, { go: -1, steering: 1 });
  assert(c.loadShift < 0 && !c.brakeSlide);
  return result;
}
const front = poweredTurn('car'), rear = poweredTurn('sport'), all = poweredTurn('tesla');
assert.deepEqual([front.drive, rear.drive, all.drive], ['FWD', 'RWD', 'AWD']);
assert(front.angle < all.angle && all.angle < rear.angle);
assert(front.slip < all.slip && all.slip < rear.slip);
assert(all.speed > front.speed);
console.log('PASS axle load transfer, front, rear and all-wheel traction, yaw inertia');

assert.equal(steeringSpeed(start(-3200, 0, 0, 120 / 3.6)), 0);
assert.equal(steeringSpeed(start(-3200, 0, 0, 180 / 3.6)), 0.5);
assert.equal(stickTurn(0.05, 0), 0.05);
for (const turn of [-1, 1]) {
  const c = start(-3200, 0, 0, 250 / 3.6);
  const speed = steeringSpeed(c);
  assert.equal(speed, 1);
  assert(stickTurn(turn * 0.06, speed) === 0);
  assert(Math.abs(stickTurn(turn * 0.5, speed)) < 0.4);
  assert.equal(stickTurn(turn, speed), turn);
  run(1, { go: 1, turn });
  run(2, { go: 1 });
  const tap = (c.a * turn * 180) / Math.PI;
  assert(tap > 0 && tap < 0.1 && !c.steer);
  run(30, { go: 1, turn });
  assert((c.a * turn * 180) / Math.PI > 12);
  const lock = c.steer * turn;
  run(1, { go: 1, turn: -turn });
  assert(c.steer * turn > 0 && c.steer * turn < lock);
  run(2, { go: 1, turn: -turn });
  assert(c.steer * turn < 0 && Math.abs(c.steer) < lock / 3);
  run(8, { go: 1, turn: -turn });
  run(2, { go: 1 });
  assert.equal(c.steer, 0);
}
console.log('PASS high-speed taps, sustained turns, reversals, centering and touch steering');

// Compare both projected bumper corners with the actual motion on a clear road.
for (const type of Object.keys(specs)) {
  for (const turn of [-1, -0.4, 0, 0.4, 1]) {
    const c = start(-3200, 0, 0, -3.5);
    c.type = type;
    c.steer = turn * 0.7;
    const predict = reversePath(c);
    let rolling;
    let distance = 0;
    for (let i = 0; i < 30; i++) {
      move(w, p, { turn });
      distance -= c.v * dt;
      if (!i) rolling = reversePath(c);
      for (const side of [-halfWidth(c), halfWidth(c)]) {
        const [right, back] = predict(distance, side);
        // The rolling angle in slip must not be counted again on later frames.
        assert.deepEqual(rolling(distance, side), [right, back]);
        const x = c.x - halfLength(c) * Math.cos(c.a) - side * Math.sin(c.a);
        const z = c.z - halfLength(c) * Math.sin(c.a) + side * Math.cos(c.a);
        assert(Math.hypot(x + 3200 + back, z - right) < 0.001, type + ' reverse turn ' + turn);
      }
    }
    assert(distance >= 2.25);
  }
}
console.log('PASS reverse guides match both bumper corners across the fleet');

let cases = 0;
for (const path of [inner, outer]) {
  for (let s = 0; s < path.len; s += 53) {
    const q = point(path, s);
    for (const side of [-1, 1])
      for (const [sign, incline] of [[-1, 0.12], [1, 0.12], [-1, 0.67], [1, 0.67]]) {
        // Leave a full approach clear of the legal exits.
        if ([-24, 0, 24].some((k) => !hasBarrier(path, side, point(path, s + k)))) continue;
        // Close to the wall for a scrape, or it would reach the next exit first.
        const hard = incline > 0.5, u = hard ? 0 : side * 8;
        const c = start(
          q.x - u * Math.sin(q.a), q.z + u * Math.cos(q.a), q.a + (sign === 1 ? 0 : Math.PI) + sign * side * incline, 36,
        );
        Object.assign(c, { floor: path.id, y: q.y });
        let best = Infinity, thrown = false;
        for (let i = 0; i < (hard ? 75 : 130); i++) {
          run(1, hard && c.impact ? { brake: true } : { go: c.impact || hard ? 1 : 0 });
          thrown ||= !!c.skid;
          const r = nearby(c.x, c.z).find((h) => h.p === path);
          const label = path.id + ' s=' + s + ' side=' + side + ' sign=' + sign + ' incline=' + incline + ' tick=' + i;
          assert(r && c.floor === path.id && (c.v > 0 || hard), label);
          const angle = point(path, r.s).a - c.a;
          const radius = halfWidth(c) * Math.abs(Math.cos(angle)) + halfLength(c) * Math.abs(Math.sin(angle));
          assert(r.d + radius <= path.width * 0.5, label + ' corner outside guardrail');
          if (c.impact) best = Math.min(best, r.d);
          if (!hard && (best < 0.55 || (i > 24 && !c.impact))) break;
        }
        // A scrape is steered back into the lane. A hard hit throws the car
        // off the wall, which it can only leave by its own wheels.
        const label = [path.id, s, side, sign, incline, best, c.v].join(' ');
        if (!hard && !c.impact) continue; // the curve opened away from the wall
        if (hard) assert(thrown && c.dents && c.damage > 0 && Math.abs(c.v) < 30, 'ricochet ' + label);
        else assert(!thrown && best < 0.55, 'failed recovery ' + label);
        cases++;
      }
  }
}
assert(cases > 150, 'cases ' + cases);
console.log(
  'PASS',
  cases,
  'impacts on both sides and directions, projected body, damage and return to centre',
);
const q = point(inner, 296);
const saved = start(q.x + 10.97 * Math.sin(q.a), q.z - 10.97 * Math.cos(q.a), q.a, 0);
Object.assign(saved, { floor: inner.id, y: q.y });
restoreCrowd(w);
assert.equal(saved.floor, inner.id);
assert(nearby(saved.x, saved.z).find((h) => h.p === inner).d < 0.1);
assert.equal(p.x, saved.x);
assert.equal(p.z, saved.z);
assert(!saved.damage && !saved.v);
console.log('PASS save recovery from the top of a guardrail by the curve sign');
