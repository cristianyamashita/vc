// The lane assistant on every kind of road, with nobody at the wheel, and what
// it does when the driver takes it.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { dt, join, move, vehicle, world } = await import(root + 'core.js');
const { laneAssist, network } = await import(root + 'lane-assist.js');
const { gearLimits, isCar } = await import(root + 'drivetrain.js');
const { specs } = await import(root + 'handling.js');
const { height, paths, PI, point } = await import(root + 'world.js');
const { onTrack, oval } = await import(root + 'speedway.js');
const { abs, cos, hypot, max, min, sin } = Math;

const w = world(), me = join(w, 'driver', 'Sol');
w.people = [];
function put(type, x, z, a, floor = 'G', y = height(x, z)) {
  const c = Object.assign(vehicle('lane', type, x, z, a), { driver: me.id, fast: true, floor, y });
  if (type === 'car') c.sedan = true;
  w.cars = [c];
  w.broken = {};
  return c;
}
const deck = (type, id, s, off, dir = 1) => {
  const p = paths.find((q) => q.id === id), q = point(p, s), a = q.a + (dir < 0 ? PI : 0);
  return put(type, q.x - sin(a) * off, q.z + cos(a) * off, a, id, q.y);
};
// The pedals hold a speed. The wheel is left alone unless `input` turns it.
function cruise(c, speed, seconds, { input = () => ({}), each, stop } = {}) {
  const help = laneAssist(), r = { worst: 0, lost: 0, met: 0, damage: 0, warned: 0, limit: Infinity };
  c.v = min(speed, gearLimits(c).fast / 3.6);
  for (let i = 0; i < seconds / dt; i++) {
    const wish = { go: c.v < speed - 0.3 ? 1 : 0, turn: 0, lift: 0, brake: c.v > speed + 1.2 ? 1 : 0, steering: 1 };
    const command = help.controls(w, c, { ...wish, ...input(i, c, help) }, dt);
    const { x, z } = c;
    move(w, me, command, dt);
    w.tick++;
    r.met += hypot(c.x - x, c.z - z);
    if (!help.lane) r.lost++;
    else if (i > 45) r.worst = max(r.worst, abs(help.gap));
    if (help.limit) r.limit = min(r.limit, (r.warned++, help.limit));
    r.damage = c.damage;
    each?.(i, c, help, command);
    if (stop?.(c, help) || c.damage) break;
  }
  return r;
}
const fine = (r, worst, name) => assert(!r.damage && !r.lost && r.worst < worst, name + ' ' + JSON.stringify(r));

// A straight avenue, a ring and the race oval: nobody touches the wheel.
{
  const c = put('car', -380, -1.7, 0);
  fine(cruise(c, 13, 8), 0.05, 'avenue');
  assert(c.x > -285 && abs(c.z + 1.7) < 0.05 && abs(c.a) < 0.01);
}
for (const [id, off, runs] of [
  ['R', 3.7, [['car', 30], ['sport', 45], ['gtr', 70], ['bus', 24], ['flatbed', 22]]],
  ['I', 2.7, [['car', 22], ['sport', 34], ['bus', 20], ['boxTruck', 22]]],
  ['II', 2.7, [['suv', 24], ['cybertruck', 30], ['pajero', 28], ['flatbed', 22]]],
])
  for (const dir of [1, -1])
    for (const [type, v] of runs) {
      const r = cruise(deck(type, id, 700, off, dir), v, 40);
      fine(r, 0.5, [id, dir, type].join(' '));
      assert(r.met > v * 38 && !r.warned, id + ' ' + type + ' at a pace it can take');
    }
for (const [type, v] of [['sport', 50], ['ferrari', 88]]) {
  const c = put(type, oval.x + oval.radius, 0, PI / 2);
  fine(cruise(c, v, 40, { each: (i, c) => assert(onTrack(c), 'on the track') }), 0.75, 'oval ' + type);
}

// Every car, van, bus and truck has it, and only them.
for (const type of Object.keys(specs)) {
  const c = deck(type, 'R', 2600, 3.7);
  assert(isCar(c), type);
  fine(cruise(c, 22, 14), 0.2, type);
}
for (const type of ['motorcycle', 'z900rs', 'sr400', 'x11']) {
  const c = put(type, -380, -1.7, 0), wish = { go: 1, turn: 0, lift: 0, steering: 1 }, help = laneAssist();
  assert.equal(help.controls(w, c, wish, dt), wish, type + ' is ridden by hand');
  assert.equal(help.lane, undefined);
}

// Up a ramp or a link between rings, along the ring and down to the street.
{
  let decks = 0, runs = 0;
  for (const p of paths.filter((q) => !q.loop))
    for (const dir of [1, -1]) {
      const off = network.decks.get(p).lanes.at(-1);
      const r = cruise(deck('car', p.id, dir > 0 ? 20 : p.len - 20, off, dir), 11, min(45, (p.len + 250) / 11), {
        stop: (c, help) => !help.lane && c.floor === 'G',
      });
      runs++;
      if (!r.damage && r.worst < 1) decks++;
      assert(!r.damage && r.worst < 3.2, p.id + ' ' + dir + ' ' + JSON.stringify(r));
    }
  // Four end across the street from another ramp: 3 m to the side to enter it.
  assert(decks >= runs - 4, decks + ' of ' + runs);
}

// Streets all over the city, both ways, and the four corners without a crossing.
{
  let n = 0, kept = 0;
  for (const [i, line] of network.blocks.entries()) {
    if (i % 9 || line.len < 90) continue;
    for (const dir of [1, -1]) {
      const { a, x, z } = network.at(line, line.len / 2, dir), off = line.lanes.at(-1);
      const c = put(i % 2 ? 'car' : 'suv', x - sin(a) * off, z + cos(a) * off, a);
      const r = cruise(c, 12, 14);
      assert(!r.damage, 'street ' + i + ' ' + JSON.stringify(r));
      n++;
      if (r.worst < 1.1) kept++;
    }
  }
  assert(n > 40 && kept >= n * 0.97, kept + ' of ' + n);
  for (const side of [1, -1])
    for (const d of [-6, -2, 2, 6]) {
      const c = put('car', side * 1540, side * 1600 + d, side > 0 ? 0 : PI), a = c.a;
      const r = cruise(c, 9, 13);
      assert(!r.damage && r.worst < 1.2, 'corner ' + side + ' ' + d + ' ' + JSON.stringify(r));
      assert(abs(abs(sin(c.a - a)) - 1) < 0.02, 'it turned');
    }
}

// The driver decides: a touch corrects, a firm turn changes lane, and both ways.
const avenue = () => put('car', -380, -1.7, 0);
const press = (turn, from, to) => ({ input: (i) => (i >= from && i < to ? { turn } : {}) });
for (const [turn, ticks, z] of [[1, 5, -1.7], [1, 13, 1.7], [-1, 13, -5]]) {
  const c = avenue(), r = cruise(c, 13, 9, press(turn, 30, 30 + ticks));
  assert(!r.damage && abs(c.z - z) < 0.05 && abs(c.a) < 0.01, JSON.stringify([turn, ticks, c.z]));
}
{
  // Not a word from it while the wheel is turned, by key or by stick.
  const c = avenue(), help = laneAssist();
  c.v = 13;
  const wish = { go: 1, turn: 0, lift: 0, steering: 1 };
  assert.notEqual(help.controls(w, c, wish, dt), wish);
  assert(help.lane);
  for (const input of [{ ...wish, turn: 1 }, { ...wish, turn: -0.4, steering: undefined }]) {
    assert.equal(help.controls(w, c, input, dt), input);
    assert.equal(help.lane, undefined);
  }
  // A thumb that rests on the stick is not a turn.
  for (let i = 0; i < 9; i++) help.controls(w, c, { ...wish, turn: 0.05, steering: undefined }, dt);
  assert(help.lane);
  help.release();
  assert.equal(help.lane, undefined);
  // Neither below 8 km/h, in reverse, in a skid, nor in a wreck.
  for (const state of [{ v: 1 }, { v: -4 }, { skid: 1 }, { wreck: { tick: 0 } }]) {
    const other = Object.assign(avenue(), { v: 13 }, state), alone = laneAssist();
    for (let i = 0; i < 9; i++) assert.equal(alone.controls(w, other, wish, dt), wish, JSON.stringify(state));
  }
}
for (const side of [1, -1])
  for (const at of [0.7, 1.35]) {
    // Let go of a turn at a crossing before it is complete: straight in the next street.
    let done;
    const c = put('car', -230, -1.7, 0);
    const r = cruise(c, 8, 12, {
      input: (i, c) => ((done ||= c.a * side > at), c.x > -207 && !done ? { turn: side } : {}),
    });
    assert(!r.damage && abs(abs(c.z) - 58) < 14, JSON.stringify([side, at, c.x, c.z]));
    if (at > 1) assert(abs(c.a - (side * PI) / 2) < 0.02 && abs(c.x + 202) < 0.2, JSON.stringify([side, c.x, c.a]));
  }
{
  // Space and the brake only slow down while it steers: no spin.
  const c = avenue();
  cruise(c, 13, 9, { input: (i, c) => (i > 60 ? { go: 0, brake: 1, lift: 1 } : {}) });
  assert(abs(c.v) < 0.1 && abs(c.z + 1.7) < 0.05 && abs(c.a) < 0.01);
}

// Too fast for the bend ahead: it says so, with a speed, and braking is enough.
{
  const c = deck('sport', 'I', 700, 2.7);
  const r = cruise(c, 45, 40, { input: (i, c, help) => (help.limit ? { go: 0, brake: 1 } : {}) });
  assert(r.warned > 20 && r.limit * 3.6 > 90 && r.limit * 3.6 < 140, JSON.stringify(r));
  assert(!r.damage && r.worst < 1.5, JSON.stringify(r));
}
console.log('lane-assist ok');
