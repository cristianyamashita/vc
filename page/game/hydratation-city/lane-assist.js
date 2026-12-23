// Lane keeping for the person at the wheel. It only ever turns the wheel, and
// only while the driver doesn't: speed, brakes and the choice of road are
// theirs. Like the autopilot it works on the inputs of a tick, so solo, the
// prediction of a room and the room itself all see an ordinary driver.
import { nearby, paths, point, PI } from './world.js';
import { roads } from './pilot-route.js';
import { isCar, isHeavy } from './drivetrain.js';
import { drivingSpecs, heldLock, keyEffort, steeringGain, steeringSpeed } from './handling.js';
import { onTrack, outsideEdge, oval, trackOffset } from './speedway.js';
const { abs, atan, atan2, cos, hypot, max, min, sign, sin, sqrt, tan } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const wrap = (a) => atan2(sin(a), cos(a));

// ---------------------------------------------------------------- The network
// A line is a block of a street, a deck or the race track. Positions along it
// are in metres, and offsets are to the right of its own direction.
const id = (p) => Math.round(p.x * 10) + ',' + Math.round(p.z * 10);
const corners = new Map();
const blocks = roads.map((r) => {
  const line = { ...r, angle: atan2(r.dz, r.dx), lanes: lanesOf(r.width, r.divided ? 1.8 : 0) };
  for (const [node, dir] of [[r.a, 1], [r.b, -1]]) {
    if (!corners.has(id(node))) corners.set(id(node), []);
    corners.get(id(node)).push({ line, dir, a: line.angle + (dir < 0 ? PI : 0) });
  }
  return line;
});
function lanesOf(width, median) {
  if (width <= 4) return [1.85];
  const count = width > 8 ? 3 : 2;
  return Array.from({ length: count }, (_, i) => median + ((width - median) * (i + 0.5)) / count);
}
// The same offsets as the paint in expressway.js and roadside.js.
const decks = new Map(
  paths.map((p) => {
    const dash = p.id === 'R' ? 7.4 : p.radial ? 4.5 : p.loop ? 5.35 : 0;
    const edge = p.width / 2 - 0.5;
    return [p, { p, len: p.len, loop: p.loop, width: p.width / 2, lanes: dash ? [dash / 2, (dash + edge) / 2] : [edge / 2] }];
  }),
);
export const network = { blocks, decks, corners, at, project };
const straight = oval.south - oval.north, arc = PI * oval.radius;
const track = { oval: true, loop: true, len: 2 * (straight + arc), width: oval.half };

const mod = (s, n) => ((s % n) + n) % n;
function at(line, s) {
  if (line.p) return point(line.p, line.loop ? mod(s, line.len) : clamp(s, 0, line.len));
  if (!line.oval) return { x: line.a.x + line.dx * s, z: line.a.z + line.dz * s, a: line.angle };
  // Down the eastern straight, round the south, up the western one.
  s = mod(s, line.len);
  const side = s < straight + arc ? 1 : -1;
  const d = side > 0 ? s : s - straight - arc;
  if (d < straight) return { x: oval.x + side * oval.radius, z: side > 0 ? oval.north + d : oval.south - d, a: (side * PI) / 2 };
  const a = (d - straight) / oval.radius;
  return {
    x: oval.x + side * oval.radius * cos(a),
    z: (side > 0 ? oval.south : oval.north) + side * oval.radius * sin(a),
    a: a + (side * PI) / 2,
  };
}
function trackStation(c) {
  const side = c.x >= oval.x ? 1 : -1;
  if (c.z >= oval.north && c.z <= oval.south) return side > 0 ? c.z - oval.north : straight + arc + oval.south - c.z;
  const south = c.z > oval.south;
  const a = south ? atan2(c.z - oval.south, c.x - oval.x) : atan2(oval.north - c.z, oval.x - c.x);
  return (south ? straight : 2 * straight + arc) + a * oval.radius;
}
// Where a point is on a line: metres along it and to its right.
function project(line, q, hits) {
  let s;
  if (line.p) {
    const hit = (hits ?? nearby(q.x, q.z, 6)).find((h) => h.p === line.p);
    if (!hit) return;
    s = hit.s;
  } else if (line.oval) s = trackStation(q);
  else s = (q.x - line.a.x) * line.dx + (q.z - line.a.z) * line.dz;
  const o = at(line, s);
  return { s, a: o.a, d: (q.z - o.z) * cos(o.a) - (q.x - o.x) * sin(o.a) };
}
function nearestLane(line, d, q) {
  if (line.oval) return clamp(d, 3 - outsideEdge(q.z) , oval.half - 3);
  let best = 0;
  for (const lane of line.lanes) for (const o of [lane, -lane]) if (!best || abs(o - d) < abs(best - d)) best = o;
  return best;
}

// Every line under the car that goes its way, and the best of them.
function find(c) {
  const v = c.v, a = c.a + clamp((c.yawRate || 0) * 0.25, -0.3, 0.3);
  const lines = [], hits = nearby(c.x, c.z);
  if (c.floor !== 'G') {
    for (const h of hits) if (abs(h.y - c.y) < 0.6) lines.push(decks.get(h.p));
  } else if (onTrack(c)) lines.push(track);
  else
    for (const line of blocks) {
      const reach = line.width + 2;
      if (
        c.x > min(line.a.x, line.b.x) - reach && c.x < max(line.a.x, line.b.x) + reach &&
        c.z > min(line.a.z, line.b.z) - reach && c.z < max(line.a.z, line.b.z) + reach
      )
        lines.push(line);
    }
  let best, least = Infinity;
  for (const line of lines) {
    const q = project(line, c, hits);
    if (!q || q.s < -6 || q.s > line.len + 6 || (!line.oval && abs(q.d) > line.width + 1.2)) continue;
    const dir = cos(a - q.a) < 0 ? -1 : 1;
    const yaw = wrap(a - q.a - (dir < 0 ? PI : 0));
    if (abs(yaw) > 0.75) continue;
    // Where the driver was taking it: a touch of the wheel stays in the lane,
    // a firmer one ends in the next.
    const d = q.d + dir * clamp(v * sin(yaw) * 0.5, -2.2, 2.2);
    const lane = nearestLane(line, d, c);
    const cost = abs(d - lane) + 9 * abs(yaw);
    if (cost < least) {
      least = cost;
      best = { line, dir, d: lane };
    }
  }
  return best;
}

// ------------------------------------------------------------- The way ahead
// What follows at the end of a block: straight on, or the only way there is.
function after({ line, dir, d }, c) {
  if (line.p) return afterDeck(line, dir, d);
  const node = dir > 0 ? line.b : line.a, a = line.angle + (dir < 0 ? PI : 0);
  let best, ways = 0;
  for (const way of corners.get(id(node))) {
    if (way.line === line) continue;
    const turn = abs(wrap(way.a - a));
    ways++;
    if (!best || turn < best.turn) best = { ...way, turn };
  }
  if (!best || best.turn > 1.75 || (best.turn > 0.62 && ways > 1)) return;
  // Offsets are to the right of each line, whichever way it is driven.
  const o = nearestLane(best.line, d * dir * best.dir, c);
  return { line: best.line, dir: best.dir, d: o };
}
const forks = [...decks.values()].filter((d) => d.p.fork);
function afterDeck({ p }, dir, d) {
  if (!p.radial) return;
  if (p.fork) {
    if (dir > 0) return;
    const main = decks.get(paths.find((q) => q.radial === p.radial && !q.fork));
    const way = p.from === main.p.from ? 1 : -1;
    return { line: main, dir: way, d: nearestLane(main, -d * way) };
  }
  // A lane on the right leads to the branch on the right.
  const hub = dir > 0 ? p.to : p.from, end = at({ p, len: p.len }, dir > 0 ? p.len : 0);
  const a = end.a + (dir < 0 ? PI : 0);
  let best, most = -Infinity;
  for (const line of forks) {
    if (line.p.from !== hub) continue;
    const q = at(line, 170), side = (q.z - hub.z) * cos(a) - (q.x - hub.x) * sin(a);
    if (side * d * dir > most) {
      most = side * d * dir;
      best = { line, dir: 1, d: nearestLane(line, d * dir) };
    }
  }
  return best;
}

// The path of the lane as points a metre or so apart, from a little behind.
const step = 1.5;
function trail(now, s, reach) {
  return now.line.p || now.line.oval ? along(now, s, reach) : street(now, s, reach);
}
function along(now, s, reach) {
  const pts = [];
  let { line, dir, d } = now;
  for (let u = -9; u <= reach; u += step) {
    let k = s + dir * u;
    if (!line.loop && (dir > 0 ? k > line.len : k < 0)) {
      const next = after({ line, dir, d });
      if (!next) break;
      const over = dir > 0 ? k - line.len : -k;
      ({ line, dir, d } = next);
      s = (dir > 0 ? over : line.len - over) - dir * u;
      k = s + dir * u;
    }
    const q = at(line, k);
    pts.push({ x: q.x - sin(q.a) * d, z: q.z + cos(q.a) * d });
  }
  return pts;
}
const heading = ({ line, dir }) => line.angle + (dir < 0 ? PI : 0);
function street(now, s, reach) {
  // The corners of the lane, then an arc in each of them.
  const knots = [], first = now.from ?? now;
  const onto = (way, u) => {
    const { line, dir, d } = way, k = dir > 0 ? u : line.len - u;
    return { x: line.a.x + line.dx * k - line.dz * d, z: line.a.z + line.dz * k + line.dx * d };
  };
  // Start far enough back for the arcs to stay put as the car gets there.
  const begin = min(first.line.len - 45, now.from ? Infinity : (now.dir > 0 ? s : now.line.len - s) - 9);
  knots.push({ ...onto(first, begin), radius: 0 });
  let way = first, gone = begin;
  let left = reach + (now.from ? first.line.len + (now.dir > 0 ? s : now.line.len - s) : now.dir > 0 ? s : now.line.len - s) - begin;
  while (left > 0) {
    const next = way === first && now.from ? now : after(way);
    if (!next || way.line.len - gone > left) {
      knots.push({ ...onto(way, min(way.line.len + 2, max(45, gone + left))), radius: 0 });
      break;
    }
    left -= way.line.len - gone;
    const a = heading(way), b = heading(next), turn = wrap(b - a);
    const o = way.d * way.dir, n = next.d * next.dir;
    if (abs(turn) < 0.03) {
      if (abs(o - n) > 0.05) knots.push({ ...onto(way, way.line.len), radius: 200 }, { ...onto(next, 18), radius: 200 });
      gone = abs(o - n) > 0.05 ? 18 : 0;
    } else {
      // Offset lines cross on the bisector of the corner.
      const shift = clamp((o * cos(turn) - n) / sin(turn), -9, 9);
      const p = onto(way, way.line.len);
      const inside = max(...way.line.lanes, ...next.line.lanes);
      const half = abs(turn) / 2, spare = abs(turn) > 1.2 ? 2.7 : 0.95;
      const radius = min(90, spare / (1 / cos(half) - 1)) + inside - o * sign(turn);
      knots.push({ x: p.x + cos(a) * shift, z: p.z + sin(a) * shift, radius });
      gone = 0;
    }
    way = next;
  }
  return round(knots);
}
function round(knots) {
  const pts = [];
  const line = (a, b) => {
    const l = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / step);
    for (let i = pts.length ? 1 : 0; i <= n; i++) pts.push({ x: a.x + ((b.x - a.x) * i) / (n || 1), z: a.z + ((b.z - a.z) * i) / (n || 1) });
  };
  let last = knots[0];
  for (let i = 1; i < knots.length; i++) {
    const k = knots[i], next = knots[i + 1];
    if (!next) {
      line(last, k);
      break;
    }
    const inA = atan2(k.z - knots[i - 1].z, k.x - knots[i - 1].x), outA = atan2(next.z - k.z, next.x - k.x);
    const turn = wrap(outA - inA), t = tan(abs(turn) / 2);
    const room = 0.49 * min(hypot(k.x - knots[i - 1].x, k.z - knots[i - 1].z), hypot(next.x - k.x, next.z - k.z));
    const cut = min(k.radius * t, room), r = t > 0.001 ? cut / t : 0;
    const from = { x: k.x - cos(inA) * cut, z: k.z - sin(inA) * cut };
    line(last, from);
    const n = Math.ceil((r * abs(turn)) / step);
    const cx = from.x - sin(inA) * r * sign(turn), cz = from.z + cos(inA) * r * sign(turn);
    for (let j = 1; j <= n; j++) {
      const a = inA + (turn * j) / n;
      pts.push({ x: cx + sin(a) * r * sign(turn), z: cz - cos(a) * r * sign(turn) });
    }
    last = pts.at(-1);
  }
  return pts;
}

// ------------------------------------------------------------------ The wheel
// Ease out of an offset: so many metres to the side and their pace, dt later.
function drift(aside, pace, v, dt) {
  const most = max(min(2.4, 0.24 * v), abs(pace)), push = 2.4 + 2.4 * max(0, abs(pace) - 1.2);
  pace = clamp(pace + clamp(-0.9 * aside - 1.9 * pace, -push, push) * dt, -most, most);
  return [aside + pace * dt, pace];
}
const slowest = 2.2;
export function laneAssist() {
  // `now` is the lane in use, `wheel` the angle asked of the front wheels.
  let now, car, wheel, wait = 0, gap = 0, tight = false, limit, count = 0;
  // What is left of a change of lane: metres to the right, and their pace.
  let aside, pace = 0;
  function release() {
    now = aside = wheel = limit = undefined;
  }
  // Passing the end of a block, or joining a ring from a ramp.
  function advance(c, q, hits) {
    const { line, dir, d } = now;
    if (line.p) {
      const left = dir > 0 ? line.len - q.s : q.s;
      if (line.loop) return;
      if (left < 125 && !(line.p.fork && dir < 0))
        for (const h of hits) {
          if (!h.p.loop || abs(h.y - c.y) > 0.5) continue;
          const ring = decks.get(h.p), o = project(ring, c, hits), way = cos(c.a - o.a) < 0 ? -1 : 1;
          const yaw = wrap(c.a - o.a - (way < 0 ? PI : 0));
          if (abs(yaw) > 0.22 || abs(o.d) > ring.lanes.at(-1) + 1.4) continue;
          // Stay on the same side of the road, in the lane it is heading for.
          const goal = o.d + way * clamp(c.v * sin(yaw), -4, 4);
          const lanes = ring.lanes.map((l) => l * sign(d * dir) * way);
          const own = lanes.reduce((m, l) => (abs(l - goal) < abs(m - goal) ? l : m));
          now = { line: ring, dir: way, d: abs(own - goal) < 5 ? own : nearestLane(ring, goal) };
          aside = undefined;
          return true;
        }
      if (left > 0.3) return;
      const next = after(now);
      if (!next) return void release();
      now = next;
      return true;
    }
    if (line.oval) return;
    const next = after(now), end = dir > 0 ? line.b : line.a, a = heading(now);
    const b = next ? a + wrap(heading(next) - a) / 2 : a;
    if ((c.x - end.x) * cos(b) + (c.z - end.z) * sin(b) < 0) {
      // The arc of the last corner is well behind.
      if (now.from && (dir > 0 ? q.s : line.len - q.s) > 45) delete now.from;
      return;
    }
    if (!next) return void release();
    now = { ...next, from: { line, dir, d } };
    return true;
  }
  function steer(c, wet, braking, dt) {
    for (let i = 0; i < 4; i++) {
      const hits = now.line.p ? nearby(c.x, c.z, 6) : [];
      const q = project(now.line, c, hits);
      if (!q) return void release();
      if (!advance(c, q, hits)) {
        if (!now) return;
        if (count++ % 6 === 0) limit = measure(c, q.s, wet);
        return follow(c, q, wet, braking, dt);
      }
    }
  }
  // The speed for the tightest bend within braking distance, if this is too fast.
  function measure(c, s, wet) {
    if (now.line.oval) return;
    const { corner } = drivingSpecs(c), v = c.v, every = 6;
    const pts = trail(now, s, (v * v) / 11 + v * 1.9 + 14);
    // Once it warns, it does until the car is slow enough or past the bend.
    const warned = limit !== undefined;
    let least;
    for (let i = every * 2; i < pts.length; i += 2) {
      const [a, b, d] = [pts[i - every * 2], pts[i - every], pts[i]];
      const bend = abs(wrap(atan2(d.z - b.z, d.x - b.x) - atan2(b.z - a.z, b.x - a.x)));
      const safe = sqrt((0.74 * corner * wet * every * step) / max(bend, 0.001));
      const left = max(0, (i - every) * step - 9 - v * 0.7);
      if (v > safe + 1 && (warned || v * v > safe * safe + 11 * left)) least = min(least ?? Infinity, safe);
    }
    return least;
  }
  function follow(c, q, wet, braking, dt) {
    const { wheelbase, corner } = drivingSpecs(c), v = max(1, c.v);
    const look = 4.7 + v * 0.39;
    // Slowly, the rear axle follows the nose. With speed the tyres slip, and
    // the middle of the car goes somewhat outside of where the nose points.
    const slips = c.axleMotion ? clamp((v - 9) / 8, 0, 1) : 0, back = wheelbase * 0.5 * (1 - slips);
    const me = { x: c.x - cos(c.a) * back, z: c.z - sin(c.a) * back, a: c.a - (c.slip || 0) * slips };
    const pts = trail(now, q.s, look + wheelbase + 6);
    // The nearest point of the lane, and how far to the right of it we are.
    let near = 0, least = Infinity, t = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1;
      const u = clamp(((me.x - a.x) * dx + (me.z - a.z) * dz) / l, 0, 1);
      const gap = hypot(me.x - a.x - dx * u, me.z - a.z - dz * u);
      if (gap < least) {
        least = gap;
        near = i;
        t = u;
      }
    }
    if (!near) return void release();
    const side = (i) => {
      const a = pts[i - 1], b = pts[i], l = hypot(b.x - a.x, b.z - a.z) || 1;
      return { nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l, l };
    };
    const n = side(near), a = pts[near - 1];
    const error = (me.x - a.x) * n.nx + (me.z - a.z) * n.nz;
    // Too far away: the driver went somewhere else, or was pushed.
    if (abs(error) > 7) return void release();
    // Move over like a person would, from wherever and however the car goes.
    if (aside === undefined) {
      aside = error;
      pace = v * sin(wrap(me.a - atan2(-n.nx, n.nz)));
    }
    [aside, pace] = drift(aside, pace, v, dt);
    gap = error - aside;
    let left = look + n.l * t, i = near;
    while (i < pts.length - 1 && left > side(i).l) left -= side(i++).l;
    const m = side(i), b = pts[i - 1], u = left / m.l;
    let soon = aside, still = pace;
    for (let k = 0; k < 8; k++) [soon, still] = drift(soon, still, v, look / v / 8);
    const rest = soon + sign(gap) * max(0, abs(gap) - look * min(0.22, 2.4 / v));
    const aim = {
      x: b.x + (pts[i].x - b.x) * u + m.nx * rest,
      z: b.z + (pts[i].z - b.z) * u + m.nz * rest,
    };
    const angle = wrap(atan2(aim.z - me.z, aim.x - me.x) - me.a);
    const curve = (2 * sin(angle)) / max(1, hypot(aim.x - me.x, aim.z - me.z));
    // The wheels turn further than the pure arc as the tyres slip.
    const ideal = atan(wheelbase * curve) + 0.12 * clamp(curve * v - (c.yawRate || 0), -0.5, 0.5) * min(1, v / 12);
    // Hands turn a wheel, they don't snap it.
    wheel ??= c.steer || 0;
    const turned = min(2.6, wheelbase * (36 / (v * v) + 0.024)) * dt;
    wheel += clamp(ideal - wheel, -turned, turned);
    const fast = steeringSpeed(c);
    const base = corner * wet * (braking ? 0.78 : 1 - 0.08 * abs(c.throttle || 0));
    const rack = 0.07 * fast ** 6;
    const free = !isHeavy(c) && !now.line.oval;
    const lock = min(0.7, atan2(wheelbase * base * steeringGain(fast), v * v) + (free ? rack : 0));
    // A bend that needs more than the grip of a steady hand is taken like
    // somebody who holds the key down.
    tight = free && v > 5 && abs(wheel) > lock * (tight ? 0.6 : 0.85);
    let reach = lock;
    if (tight) {
      const held = (c.keyHold || 0) * wheel > 0 ? abs(c.keyHold) : 0;
      reach += keyEffort(min(0.5, held + dt)) * (heldLock(1, corner, wheelbase, wet, v, lock, rack) - lock);
    }
    return clamp(wheel / reach, -1, 1);
  }
  return {
    // Off, looking for a lane, or keeping one.
    get lane() {
      return now;
    },
    // Metres per second for a bend that the car can't take at this pace.
    get limit() {
      return limit;
    },
    // Metres to the right of where it means to be.
    get gap() {
      return gap;
    },
    release,
    controls(w, c, input, dt) {
      if (!c || !isCar(c)) {
        release();
        return input;
      }
      if (car !== c.id) {
        release();
        car = c.id;
        wait = 0;
      }
      const steering = abs(input.turn || 0) > (input.steering === undefined ? 0.16 : 0.02);
      const away = c.v < slowest || input.go < 0 || c.wreck || c.skid || c.sinking || c.ramp || c.recovery || c.bounce !== undefined;
      // The handbrake alone only brakes. With a slide, it is the driver's.
      const sliding = c.slideSide || (input.lift && !input.brake);
      if (steering || sliding || away) {
        release();
        wait = away ? 0 : 0.12;
        return input;
      }
      if (wait > 0) {
        wait -= dt;
        return input;
      }
      const wet = 1 - 0.27 * w.rain;
      now ??= find(c);
      const turn = now && steer(c, wet, !!input.brake, dt);
      if (turn === undefined) return input;
      const { steering: _, ...command } = input;
      if (tight) command.steering = 1;
      return { ...command, turn, lift: 0 };
    },
  };
}
