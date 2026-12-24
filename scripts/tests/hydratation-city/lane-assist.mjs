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
    assert(Number.isFinite(command.turn) && abs(command.turn) <= 1, 'a wheel that can be turned');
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
  ['I', 2.7, [['car', 22], ['sport', 29], ['bus', 20], ['boxTruck', 22]]],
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
    // In the left-hand lane, the right side of the road here.
    assert(abs(c.a - (side * PI) / 2) < 0.02 && abs(c.x + 200 - 2 * side) < 0.2, JSON.stringify([side, c.x, c.a]));
  }
{
  // Space and the brake only slow down while it steers: no spin.
  const c = avenue();
  cruise(c, 13, 9, { input: (i, c) => (i > 60 ? { go: 0, brake: 1, lift: 1 } : {}) });
  assert(abs(c.v) < 0.1 && abs(c.z + 1.7) < 0.05 && abs(c.a) < 0.01);
}

// Too fast for the bend ahead, with the pedal down: it slows down by itself and says so.
for (const [id, off, types] of [['I', -2.7, ['suv', 'ferrari']], ['II', -7.9, ['gtr', 'bus']]])
  for (const type of types) {
    const r = cruise(deck(type, id, 60, off), 95, 45);
    assert(!r.damage && !r.lost && r.worst < 3, type + ' flat out ' + JSON.stringify(r));
    if (type !== 'bus') assert(r.warned > 20 && r.limit * 3.6 > 70 && r.limit * 3.6 < 180, JSON.stringify(r));
  }
for (const side of [1, -1])
  for (const type of ['car', 'gtr', 'bus']) {
    const c = put(type, side * 1430, side * 1600 - 2 * side, side > 0 ? 0 : PI), a = c.a;
    const r = cruise(c, 30, 16);
    assert(!r.damage && r.worst < 1.5 && abs(abs(sin(c.a - a)) - 1) < 0.02, type + ' ' + JSON.stringify(r));
  }
{
  // A rested foot stays rested, and there is no brake in a bend it can take.
  const c = deck('car', 'I', 700, -2.7);
  const r = cruise(c, 20, 20, { each: (i, c, help, command) => assert(!command.brake || c.v > 20) });
  assert(!r.warned);
}

// A driver who turns with the bend, for as long as it lasts, stays in the lane.
const { nearby } = await import(root + 'world.js');
const wrap = (a) => Math.atan2(sin(a), cos(a));
for (const [id, off, dir, start] of [['I', -2.7, 1, 820], ['II', -2.7, -1, 3500], ['NER1', -2.2, 1, 60], ['SEII1', -2.2, 1, 60]])
  for (const [type, v] of [['car', 16], ['suv', 26], ['ferrari', 38], ['gtr', 80]]) {
    const c = deck(type, id, start, off, dir), line = paths.find((p) => p.id === id);
    let key = 0, pressed = 0, out = 0, all = 0;
    const r = cruise(c, v, line.loop ? 32 : 26, {
      stop: (c) => !nearby(c.x, c.z).some((h) => h.p === line),
      input: (i, c) => {
        const h = nearby(c.x, c.z).find((h) => h.p === line);
        if (i % 9 === 0 && h) {
          const on = (s) => point(line, line.loop ? (s + line.len) % line.len : max(0, min(line.len, s))).a;
          const look = max(15, c.v * 0.9), bend = wrap(on(h.s + dir * look) - on(h.s));
          key = abs(bend) > look * 0.0033 ? Math.sign(bend) : 0;
        }
        pressed += abs(key);
        return { turn: key };
      },
      each: (i, c, help) => {
        all++;
        const h = nearby(c.x, c.z).find((h) => h.p === line);
        if (h && help.lane?.line.p === line && abs(help.lane.d * help.lane.dir - off) > 0.1) out++;
      },
    });
    assert(!r.damage, [id, type, v, JSON.stringify(r)].join(' '));
    assert(pressed > all * 0.15, id + ' has bends to press for: ' + pressed + ' of ' + all);
    assert(out < all * 0.35, [id, type, v, 'changed lane', out, 'of', all].join(' '));
  }

// Somebody nervous who pushes the keys to and fro, flat out and in the rain:
// it neither weaves nor meets a wall, and calms down once they stop.
for (const rain of [0, 1])
  for (const [type, id, start, dir] of [['suv', 'II', 5000, -1], ['ferrari', 'I', 60, 1], ['flatbed', 'I', 60, 1], ['gtr', 'II', 60, 1]]) {
    const c = deck(type, id, start, -2.7, dir);
    let calm = 0;
    w.rain = rain;
    const r = cruise(c, 38, 40, {
      input: (i) => (i < 900 && i % 26 < 9 ? { turn: i % 52 < 26 ? 1 : -1 } : {}),
      each: (i, c, help) => i > 1080 && (calm = max(calm, abs(help.gap))),
    });
    w.rain = 0;
    assert(!r.damage && !r.lost && calm < 0.6, [type, id, rain, calm, JSON.stringify(r)].join(' '));
  }

// At a crossing, a press of a third of a second takes the street on that side.
{
  const crossings = [...network.corners.values()].filter((l) => l.length === 4 && l.every((x) => x.line.len > 150));
  let n = 0, taken = 0;
  for (const [i, ways] of crossings.entries()) {
    if (i % 11) continue;
    for (const side of [1, -1])
      for (const [type, v] of [['car', 9], ['sport', 13], ['bus', 9], ['suv', 17]]) {
        const { line, dir } = ways[(i + n) % 4], back = 60, s = dir > 0 ? back : line.len - back;
        const node = dir > 0 ? line.a : line.b, a = line.angle + (dir > 0 ? PI : 0), off = -line.lanes[n % line.lanes.length];
        const q = network.at(line, s), c = put(type, q.x - sin(a) * off, q.z + cos(a) * off, a), to = a + (side * PI) / 2;
        let from;
        const r = cruise(c, v, back / v + 6, {
          input: (i, c) => {
            const left = (node.x - c.x) * cos(a) + (node.z - c.z) * sin(a);
            if (left < (side < 0 ? 12 : 9)) from ??= i;
            return from !== undefined && i - from < 11 ? { turn: side } : {};
          },
        });
        const across = (c.z - node.z) * cos(to) - (c.x - node.x) * sin(to);
        const lanes = ways.find((x) => abs(wrap(x.a - to)) < 0.1).line.lanes;
        n++;
        if (!r.damage && abs(wrap(c.a - to)) < 0.05 && lanes.some((l) => abs(across + l) < 0.4)) taken++;
      }
  }
  assert(n > 100 && taken >= n * 0.95, 'crossings ' + taken + ' of ' + n);
}
{
  // A touch there only corrects, and the other side calls it off.
  for (const [ticks, other] of [[4, false], [5, true]]) {
    const c = put('car', -240, -1.7, 0);
    let from;
    cruise(c, 11, 9, {
      input: (i, c) => {
        if (c.x > -213) from ??= i;
        const t = i - from;
        return t >= 0 && t < ticks ? { turn: 1 } : other && t >= ticks && t < ticks + 4 ? { turn: -1 } : {};
      },
    });
    assert(!c.damage && c.x > -170 && abs(c.a) < 0.05, JSON.stringify([ticks, other, c.x, c.z, c.a]));
  }
}
{
  // In and out of the lanes of the districts, which meet the grid between two crossings.
  let n = 0, fine = 0;
  const grid = network.blocks.filter((b) => !b.local && !b.p);
  for (const [i, [way, more]] of [...network.corners.values()].entries()) {
    if (more || !way.line.local || i % 5) continue;
    const q = way.dir > 0 ? way.line.a : way.line.b;
    const host = grid.find((b) => {
      const s = (q.x - b.a.x) * b.dx + (q.z - b.a.z) * b.dz;
      return s > 40 && s < b.len - 40 && abs((q.z - b.a.z) * b.dx - (q.x - b.a.x) * b.dz) < 1;
    });
    if (!host) continue;
    for (const side of [1, -1]) {
      const into = host.angle + (sin(way.a - host.angle) * side > 0 ? 0 : PI);
      for (const [a, off, local] of [[into, -host.lanes.at(-1), true], [way.a + PI, -1.85, false]]) {
        const c = put('car', q.x - cos(a) * 32 - sin(a) * off, q.z - sin(a) * 32 + cos(a) * off, a);
        let from, end;
        const r = cruise(c, 9, 7, {
          input: (i, c) => {
            if ((q.x - c.x) * cos(a) + (q.z - c.z) * sin(a) < 9) from ??= i;
            return from !== undefined && i - from < 12 ? { turn: side } : {};
          },
          each: (i, c, help) => (end = help.lane),
        });
        n++;
        if (!r.damage && end && !!end.line.local === local) fine++;
      }
    }
  }
  assert(n > 100 && fine >= n * 0.98, 'side streets ' + fine + ' of ' + n);
}
{
  // Held towards a ramp, the key leaves the ring by it. A touch doesn't.
  let n = 0, left = 0, touched = 0;
  for (const p of paths.filter((q) => !q.loop))
    for (const end of [0, p.len]) {
      const o = point(p, end), hit = nearby(o.x, o.z).find((h) => h.p.loop && abs(h.y - o.y) < 0.4);
      if (!hit) continue;
      const q = point(hit.p, hit.s), inner = point(p, end ? end - 60 : 60);
      const dir = (inner.x - q.x) * cos(q.a) + (inner.z - q.z) * sin(q.a) > 0 ? 1 : -1;
      const side = ((inner.z - q.z) * cos(q.a) - (inner.x - q.x) * sin(q.a)) * dir > 0 ? 1 : -1;
      if (side > 0) continue;
      for (const firm of [true, false]) {
        const c = deck('car', hit.p.id, hit.s - dir * 45, -network.decks.get(hit.p).lanes.at(-1), dir);
        let ramp = false, from;
        const r = cruise(c, 17, 8, {
          input: (i, c) => {
            const on = ((c.x - q.x) * cos(q.a) + (c.z - q.z) * sin(q.a)) * dir;
            if (on > -6) from ??= i;
            return from !== undefined && !ramp && (firm ? on < 45 : i - from < 5) ? { turn: side } : {};
          },
          each: (i, c, help) => (ramp ||= help.lane?.line.p === p),
        });
        assert(!r.damage, p.id + ' ' + JSON.stringify(r));
        if (firm) (n++, (left += ramp));
        else touched += ramp;
      }
    }
  assert(n > 15 && left >= n * 0.9 && !touched, 'ramps ' + left + ' of ' + n + ', touched ' + touched);
}
{
  // On a deck a firm press moves over by one lane, and holding it never meets the wall.
  for (const [ticks, to] of [[6, -3.7], [24, -10.9], [150, -10.9]]) {
    const c = deck('sport', 'R', 100, -3.7);
    const r = cruise(c, 26, 9, { ...press(-1, 20, 20 + ticks) });
    const d = across(c);
    assert(!r.damage && abs(d - to) < 0.6, JSON.stringify([ticks, d, to]));
  }
}
function across(c) {
  const h = nearby(c.x, c.z).find((h) => h.p.id === 'R'), o = point(h.p, h.s);
  return (c.z - o.z) * cos(o.a) - (c.x - o.x) * sin(o.a);
}
console.log('lane-assist ok');
