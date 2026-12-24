// Lane keeping for the person at the wheel, who chooses the road, the lane and
// the pace. In a bend, on a deck and at a crossing, the keys say where to go and
// the assistant drives the line, slowing down for what the tyres can't hold.
// On a straight street the wheel is the driver's as soon as they turn it. Like
// the autopilot it works on the inputs of a tick, so solo, the prediction of a
// room and the room itself all see an ordinary driver.
import { height, nearby, paths, point, PI } from './world.js';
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
// A lane of a district meets the grid between two of its corners.
const mouths = new Map();
for (const [key, [way, other]] of corners) {
  if (other || !way.line.local) continue;
  const q = way.dir > 0 ? way.line.a : way.line.b;
  for (const host of blocks) {
    const s = (q.x - host.a.x) * host.dx + (q.z - host.a.z) * host.dz;
    if (host.local || s < 5 || s > host.len - 5 || abs((q.z - host.a.z) * host.dx - (q.x - host.a.x) * host.dz) > 1) continue;
    if (!mouths.has(host)) mouths.set(host, []);
    mouths.get(host).push({ s, ways: [way] });
    mouths.set(key, [1, -1].map((dir) => ({ line: host, dir, a: host.angle + (dir < 0 ? PI : 0), enter: dir > 0 ? s : host.len - s })));
    break;
  }
}
// Streets that leave a ring at its own level.
const gates = blocks.flatMap((b) => [b.a, b.b]).filter((q) => nearby(q.x, q.z).some((h) => h.p.loop && abs(h.y - height(q.x, q.z)) < 0.5));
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
function after({ line, dir, d, plan }, c) {
  if (plan) return plan.next;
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
    // Straight on behind the end where it began.
    const q = at(line, k), more = line.loop ? 0 : k - clamp(k, 0, line.len);
    pts.push({ x: q.x + cos(q.a) * more - sin(q.a) * d, z: q.z + sin(q.a) * more + cos(q.a) * d });
  }
  return pts;
}
const heading = ({ line, dir }) => line.angle + (dir < 0 ? PI : 0);
const travelled = ({ line, dir }, s) => (dir > 0 ? s : line.len - s);
const leaves = ({ line, plan }) => plan?.leave ?? line.len;
// The arc of a corner, clear of the kerb on the inside.
function sweep(way, next, turn, o) {
  const inside = max(...way.line.lanes, ...next.line.lanes);
  const half = abs(turn) / 2, spare = abs(turn) > 1.2 ? 2.7 : 0.95;
  return min(90, spare / (1 / cos(half) - 1)) + inside - o * sign(turn);
}
function street(now, s, reach) {
  // The corners of the lane, then an arc in each of them.
  const knots = [], first = now.from ?? now, u = travelled(now, s);
  const onto = (way, u) => {
    const { line, dir, d } = way, k = dir > 0 ? u : line.len - u;
    return { x: line.a.x + line.dx * k - line.dz * d, z: line.a.z + line.dz * k + line.dx * d };
  };
  // Start far enough back for the arcs to stay put as the car gets there.
  const begin = min(leaves(first) - 45, now.from ? Infinity : u - 9);
  knots.push({ ...onto(first, begin), radius: 0 });
  let way = first, gone = begin;
  let left = reach - begin + (now.from ? leaves(first) + u - (now.enter ?? 0) : u);
  while (left > 0) {
    const next = way === first && now.from ? now : after(way);
    if (!next || leaves(way) - gone > left) {
      knots.push({ ...onto(way, min(leaves(way) + 2, max((way.enter ?? 0) + 45, gone + left))), radius: 0 });
      break;
    }
    left -= leaves(way) - gone;
    gone = next.enter ?? 0;
    const a = heading(way), turn = wrap(heading(next) - a);
    const o = way.d * way.dir, n = next.d * next.dir;
    if (abs(turn) < 0.03) {
      if (abs(o - n) > 0.05) {
        gone += 18;
        knots.push({ ...onto(way, leaves(way)), radius: 200 }, { ...onto(next, gone), radius: 200 });
      }
    } else {
      // Offset lines cross on the bisector of the corner.
      const shift = clamp((o * cos(turn) - n) / sin(turn), -12, 12);
      const p = onto(way, leaves(way));
      knots.push({ x: p.x + cos(a) * shift, z: p.z + sin(a) * shift, radius: way.plan?.radius ?? sweep(way, next, turn, o) });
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
// Where the car is to the side of the lane, in metres and their pace, dt later:
// it eases back into it, or moves over while the driver asks for it.
function drift(aside, pace, v, dt, push) {
  if (push) {
    const goal = clamp(push.pace, 2 * (push.lo - aside), 2 * (push.hi - aside));
    // No faster than the car can follow: it turns in later at speed.
    const hard = clamp(140 / v, 4, 9);
    pace += clamp(goal - pace, -hard * dt, hard * dt);
  } else {
    const most = max(min(3, 0.24 * v), abs(pace)), hard = 3 + 2.4 * max(0, abs(pace) - 1.2);
    pace = clamp(pace + clamp(-1.2 * aside - 2.2 * pace, -hard, hard) * dt, -most, most);
  }
  return [aside + pace * dt, pace];
}
const slowest = 2.2;
// The square of a speed that only asks for a part of the grip, less and less
// of it the faster it is.
const share = (all, part, swift) => (swift / 2) * (sqrt(1 + (4 * part * all) / swift) - 1);
export function laneAssist() {
  // `now` is the lane in use, `wheel` the angle asked of the front wheels.
  let now, car, wheel, wait = 0, gap = 0, tight = false, limit, slowing = false;
  // What is left of a change of lane: metres to the right, and their pace.
  let aside, pace = 0, trim = 0;
  // The side the driver turns to, for how long, and what that does. A key that
  // followed a bend, or took a crossing, does nothing else until they let go,
  // and a moment after it they may still hold it.
  let hand = 0, held = 0, guiding = false, push, follows = false, turned = false, calm = 0;
  // The turn at a crossing under way, the pace that the road allows here and
  // the one for a ramp they want, and whether the lane has just changed. Last,
  // the metres that it runs wide with the wheel as far as it helps.
  let turning = 0, room = Infinity, ramp, moved = false, wide = 0;
  function release() {
    now = aside = wheel = limit = push = ramp = undefined;
    turning = calm = trim = wide = 0;
    room = Infinity;
    slowing = guiding = false;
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
    const next = after(now), a = heading(now), u = leaves(now);
    const k = dir > 0 ? u : line.len - u, end = { x: line.a.x + line.dx * k, z: line.a.z + line.dz * k };
    const b = next ? a + wrap(heading(next) - a) / 2 : a;
    if ((c.x - end.x) * cos(b) + (c.z - end.z) * sin(b) < 0) {
      // The arc of the last corner is well behind.
      if (now.from && !turning && travelled(now, q.s) - (now.enter ?? 0) > 45) delete now.from;
      return;
    }
    if (!next) return void release();
    const { plan } = now;
    now = { ...next, from: { line, dir, d, plan } };
    return true;
  }
  // The lane from a little behind to beyond braking distance, and the car on it.
  function place(c) {
    for (let i = 0; i < 4; i++) {
      const hits = now.line.p ? nearby(c.x, c.z, 6) : [], q = project(now.line, c, hits);
      if (!q) return;
      if (advance(c, q, hits)) continue;
      return now && locate(c, q);
    }
  }
  function locate(c, q) {
    const { wheelbase } = drivingSpecs(c), v = max(1, c.v);
    // Slowly, the rear axle follows the nose. With speed the tyres slip, and
    // the middle of the car goes somewhat outside of where the nose points.
    const slips = c.axleMotion ? clamp((v - 9) / 8, 0, 1) : 0, back = wheelbase * 0.5 * (1 - slips);
    const me = { x: c.x - cos(c.a) * back, z: c.z - sin(c.a) * back, a: c.a - (c.slip || 0) * slips };
    const pts = trail(now, q.s, max(v * 0.39 + wheelbase + 11, (v * v) / 17 + v + 24)), far = [0];
    for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    // The nearest point of the lane, and how far to the right of it we are.
    const u = travelled(now, q.s), deck = now.line.p || now.line.oval;
    const about = deck ? 9 : now.from ? 45 + u - (now.enter ?? 0) : max(9, u + 45 - leaves(now));
    let near = 0, least = Infinity, t = 0;
    for (let i = 1; i < pts.length && far[i - 1] < about + 25; i++) {
      if (far[i] < about - 25) continue;
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1;
      const part = clamp(((me.x - a.x) * dx + (me.z - a.z) * dz) / l, 0, 1);
      const off = hypot(me.x - a.x - dx * part, me.z - a.z - dz * part);
      if (off < least) {
        least = off;
        near = i;
        t = part;
      }
    }
    if (!near) return;
    const a = pts[near - 1], n = normal(pts, near), error = (me.x - a.x) * n.x + (me.z - a.z) * n.z;
    // Too far away: the driver went somewhere else, or was pushed.
    if (abs(error) > 7) return;
    const here = far[near - 1] + n.l * t;
    let ahead = near;
    while (ahead < pts.length - 1 && far[ahead] < here + v * 0.7 + 5) ahead++;
    // The angle by which it bends just ahead, and on the way there each side.
    const bend = veer(n, normal(pts, ahead));
    let left = min(0, bend), right = max(0, bend), from = n;
    for (let i = ahead; i < pts.length && far[i] < here + v * 1.2 + 8; i += 6) {
      const m = normal(pts, i), k = veer(from, m);
      left = min(left, k);
      right = max(right, k);
      if (far[i] > here + v * 0.7) from = m;
    }
    return { q, pts, far, near, here, n, me, error, slips, bend, left, right };
  }
  const veer = (n, m) => atan2(n.x * m.z - n.z * m.x, n.x * m.x + n.z * m.z);
  function normal(pts, i) {
    const a = pts[i - 1], b = pts[i], l = hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: -(b.z - a.z) / l, z: (b.x - a.x) / l, l };
  }

  // ------------------------------------------------------------- The driver
  // Whether the assistant can do what the turned wheel asks for. If not, the
  // wheel is the driver's.
  function guided(c, pose, amount, wet) {
    push = ramp = undefined;
    // Around the corner, or the other way after all.
    if (turning) return turning === hand && !finish(c);
    if (crossing(c, pose)) return true;
    const { line, dir, d } = now, free = line.p || line.oval;
    const into = (hand > 0 ? pose.right : -pose.left) > 0.045, bends = into || abs(pose.bend) > 0.045;
    if (free ? c.v < 8 || leaving(c, pose) : !bends && !(calm > 0)) return false;
    if (exit(c, pose, wet, into ? 0.4 : 0.22)) return true;
    if (!free && !into && calm <= 0 && held > 0.35) return false;
    if (into) calm = 0.45;
    // Pressed for a bend, it isn't a change of lane once that is over. Neither
    // is there grip for one in a bend that already needs most of it.
    follows ||= into || (bends && c.v > 0.8 * room);
    const o = d * dir;
    let [lo, hi] = [-99, 99].map((side) => nearestLane(line, side * dir, c) * dir - o);
    let most = clamp(0.2 * c.v, 0, 5 - 0.03 * c.v);
    if (follows && !line.oval) {
      // The key of a bend means to follow it: the lane stays the same, and the
      // car keeps a little to the inside.
      lo = min(0, max(lo, -0.5));
      hi = max(0, min(hi, 0.5));
      most = 0.8;
    } else if (bends) most *= 0.5;
    push = { pace: hand * most * min(1, abs(amount)), lo, hi };
    return true;
  }
  // Let go: the lane it is heading for, and the turn at the crossing goes on.
  function letGo(c, held, followed) {
    push = ramp = undefined;
    if (turning && held < 0.2 && !now.from?.plan) {
      delete now.plan;
      turning = 0;
    }
    if (turning) return;
    settle(c, aside + (followed ? 0 : pace * 1.1));
  }
  function settle(c, by) {
    const { line, dir, d } = now, lane = nearestLane(line, d + dir * by, c);
    aside += (d - lane) * dir;
    now.d = lane;
    moved = true;
  }
  // A side street on that side, close enough to turn the wheel for it.
  function crossing(c, pose) {
    const { line, dir } = now, v = c.v;
    if (line.p || line.oval || turned || held > 1.2 || v < 3 || v > 34) return;
    const u = travelled(now, pose.q.s), o = pose.q.d * dir, a = heading(now), { wheelbase } = drivingSpecs(c);
    const [last, next] = (dir > 0 ? [line.a, line.b] : [line.b, line.a]).map(id);
    const places = [{ leave: line.len, ways: corners.get(next) }, { leave: line.len, ways: mouths.get(next) ?? [] }];
    if (u < 12) places.push({ leave: 0, ways: corners.get(last) });
    for (const m of mouths.get(line) ?? []) places.push({ leave: travelled(now, m.s), ways: m.ways });
    let best;
    for (const { leave, ways } of places) {
      if (leave < u - 12 || leave > u + 60) continue;
      for (const way of ways) {
        const turn = wrap(way.a - a);
        if (way.line === line || turn * hand < 0.5 || turn * hand > 2.3) continue;
        for (const lane of way.line.lanes) {
          // Keep left. The room up to where the two lanes cross decides the arc.
          const next = { line: way.line, dir: way.dir, d: -lane * way.dir, enter: way.enter };
          const t = tan(abs(turn) / 2), least = 1.75 * wheelbase;
          const room = leave + (o * cos(turn) + lane) / sin(turn) - u, ideal = sweep(now, next, turn, o);
          const early = room - ideal * t, radius = min(ideal, room / t);
          if (early > max(2, v * 0.6) || radius < 0.6 * least) continue;
          const cost = abs(lane - abs(o)) + 3 * max(0, least * 1.15 - radius) + abs(room) * 0.1;
          if (!best || cost < best.cost) best = { cost, plan: { leave, next, radius: max(radius, least) } };
        }
      }
    }
    if (!best) return;
    // From where it is across the street, whichever lane that is.
    aside += (now.d - pose.q.d) * dir;
    now = { line, dir, d: pose.q.d, enter: now.enter, plan: best.plan };
    moved = true;
    turning = hand;
    return true;
  }
  // The turn is complete once it goes along the next street.
  function finish(c) {
    if (!now.from?.plan || abs(wrap(c.a - heading(now))) > 0.13) return;
    turning = 0;
    turned = follows = true;
    calm = 0.9;
  }
  // A ramp that leaves this deck on that side takes the car, if it can still
  // turn into it.
  function exit(c, pose, wet, firmly) {
    if (!(now.line.loop || now.line.p?.radial) || now.line.oval || held < firmly) return;
    const v = c.v, i = pose.pts.findIndex((_, k) => pose.far[k] > pose.here + 32);
    if (i < 0) return;
    for (const h of nearby(c.x, c.z, 6)) {
      if (h.p.loop || h.p === now.line.p || abs(h.y - c.y) > 0.8) continue;
      const line = decks.get(h.p), o = at(line, h.s), dir = cos(c.a - o.a) < 0 ? -1 : 1;
      const yaw = wrap(c.a - o.a - (dir < 0 ? PI : 0)), s = h.s + dir * 34;
      if (abs(yaw) > 0.55 || s < 0 || s > line.len) continue;
      const q = project(line, c, [h]), d = nearestLane(line, q.d + dir * clamp(v * sin(yaw) * 0.5, -2.2, 2.2), c);
      const there = at(line, s), x = there.x - sin(there.a) * d, z = there.z + cos(there.a) * d;
      const p = pose.pts[i], n = normal(pose.pts, i);
      if (abs(q.d - d) > 2.6 || ((x - p.x) * n.x + (z - p.z) * n.z) * hand < 3) continue;
      const stay = now, still = aside;
      now = { line, dir, d };
      const next = place(c);
      const fits = next ? allowed(c, next, wet, 60)[1] : 0;
      if (fits > v - 2) {
        aside = undefined;
        moved = true;
        calm = 0.6;
        return true;
      }
      [now, aside] = [stay, still];
      // Not at this speed, but there is still room to slow down for it.
      if (fits > v * 0.78) {
        ramp = fits;
        return true;
      }
    }
  }
  // Off a deck at the level of the ground, or off the race track.
  function leaving(c, pose) {
    const { line, dir, d } = now;
    if (line.oval) return abs(pose.bend) < 0.05 && held > 1.2;
    if (line.loop) return c.v < 20 && gates.some((q) => hypot(q.x - c.x, q.z - c.z) < 34);
    return !line.p.radial && (dir > 0 ? line.len - pose.q.s : pose.q.s) < 14 && c.y - height(c.x, c.z) < 1;
  }

  // -------------------------------------------------------------- The pedals
  // The pace that the bends allow here, to be slow enough when they come.
  function allowed(c, pose, wet, only) {
    if (now.line.oval) return [Infinity, Infinity];
    const { corner, brake = 16 } = drivingSpecs(c), { pts, far, here } = pose, every = 5;
    let most = Infinity, safe = Infinity;
    for (let i = every * 2; i < pts.length; i++) {
      if (far[i] < here) continue;
      if (only && far[i] > here + only) break;
      const [a, b, d] = [pts[i - every * 2], pts[i - every], pts[i]];
      const bend = abs(wrap(atan2(d.z - b.z, d.x - b.x) - atan2(b.z - a.z, b.x - a.x)));
      if (bend < 0.003) continue;
      // City bends follow one another. The long ones of the regional ring only
      // need a steady hand. Rain asks for more care than it takes of the grip.
      const all = (corner * wet ** 1.4 * (far[i] - far[i - every * 2])) / 2 / bend;
      const hold = max(share(all, 0.75, 66 ** 2), share(all, 0.53, 110 ** 2));
      const left = only ? 0 : max(0, far[i - every * 2 + 1] - here - c.v * 0.2);
      const v = sqrt(hold + 1.5 * brake * wet * left);
      if (v < most) {
        most = v;
        safe = sqrt(hold);
      }
    }
    return [most, safe, most < safe + 0.2];
  }
  function pedals(c, pose, wet, input) {
    let [most, safe, inside] = allowed(c, pose, wet);
    const v = c.v;
    room = most;
    if (ramp < most) [most, safe, inside] = [ramp, ramp, false];
    if (slowing ? v < safe + 0.2 || v < most - 5 : v < most + (inside ? 1.2 : 0.3)) slowing = false;
    else slowing = true;
    limit = slowing ? safe : undefined;
    if (slowing || (wide > 1.4 && v > 8)) return { go: 0, brake: 1 };
    if (wide > 0.6 && v > 8 && input.go > 0) return { go: 0 };
    const go = input.go > 0 ? min(input.go, clamp((most - v) * 0.7, 0, 1)) : input.go;
    return go === input.go ? undefined : { go };
  }

  function follow(c, pose, wet, braking, dt) {
    const { wheelbase, corner } = drivingSpecs(c), v = max(1, c.v);
    const { me, n, pts, far, near, error, here, slips } = pose, look = 4.7 + v * 0.39;
    // Move over like a person would, from wherever and however the car goes.
    [aside, pace] = drift(clamp(aside, error - 3, error + 3), pace, v, dt, push);
    gap = error - aside;
    let i = near;
    while (i < pts.length - 1 && far[i] < here + look) i++;
    const m = normal(pts, i), b = pts[i - 1], u = (here + look - far[i - 1]) / m.l;
    let soon = aside, still = pace;
    for (let k = 0; k < 8; k++) [soon, still] = drift(soon, still, v, look / v / 8, push);
    // It steers back gently: at speed, pulling harder than half of the grip
    // makes the car weave.
    const back = look * min(0.22, 2.4 / v, (0.5 * corner * wet * look) / (2 * v * v));
    const rest = soon + sign(gap) * max(0, abs(gap) - back);
    const aim = {
      x: b.x + (pts[i].x - b.x) * u + m.x * rest,
      z: b.z + (pts[i].z - b.z) * u + m.z * rest,
    };
    const angle = wrap(atan2(aim.z - me.z, aim.x - me.x) - me.a);
    const curve = (2 * sin(angle)) / max(1, hypot(aim.x - me.x, aim.z - me.z));
    // The wheels turn further than the pure arc as the tyres slip, and what is
    // still missing after a while is added little by little.
    trim = clamp(trim * (1 - 0.4 * dt) - 0.05 * clamp(gap, -1.5, 1.5) * min(1, 12 / v) * dt, -0.06, 0.06);
    const yaw = 0.12 * clamp(curve * v - (c.yawRate || 0), -0.5, 0.5) * min(1, v / 12);
    const ideal = atan(wheelbase * curve) + yaw + trim * slips;
    // Hands turn a wheel, they don't snap it.
    wheel ??= c.steer || 0;
    const most = min(2.6, wheelbase * (36 / (v * v) + 0.024)) * dt;
    wheel += clamp(ideal - wheel, -most, most);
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
    wide = abs(wheel) > reach * 0.97 ? max(0, -gap * sign(wheel)) : 0;
    return clamp(wheel / reach, -1, 1);
  }
  return {
    // Off, looking for a lane, or keeping one.
    get lane() {
      return now;
    },
    // Metres per second it slows down to for the bend ahead.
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
        wait = hand = 0;
      }
      const side = abs(input.turn || 0) > (input.steering === undefined ? 0.16 : 0.02) ? sign(input.turn) : 0;
      const away = c.v < slowest || input.go < 0 || c.wreck || c.skid || c.sinking || c.ramp || c.recovery || c.bounce !== undefined;
      // The handbrake alone only brakes. With a slide, it is the driver's.
      if (c.slideSide || (input.lift && (side || !input.brake)) || away) {
        release();
        wait = away ? 0 : 0.12;
        hand = 0;
        return input;
      }
      if (wait > 0 && !side) {
        wait -= dt;
        return input;
      }
      const wet = 1 - 0.27 * w.rain;
      calm = max(0, calm - dt);
      now ??= find(c);
      let pose = now && place(c);
      const own = () => {
        release();
        if (side) wait = 0.12;
        return input;
      };
      const pressed = held, followed = follows;
      held = side && side === hand ? held + dt : 0;
      if (!held) follows = turned = false;
      hand = side;
      if (!pose) return own();
      if (aside === undefined) {
        aside = pose.error;
        pace = c.v * sin(wrap(pose.me.a - atan2(-pose.n.x, pose.n.z)));
      }
      moved = false;
      if (side) {
        if (!guided(c, pose, input.turn, wet)) return own();
      } else {
        if (guiding) letGo(c, pressed, followed);
        if (turning) finish(c);
      }
      guiding = !!side;
      if (moved) {
        // Another line from here on.
        pose = place(c);
        if (!pose) return own();
        if (aside === undefined) {
          aside = pose.error;
          pace = c.v * sin(wrap(pose.me.a - atan2(-pose.n.x, pose.n.z)));
        }
      }
      const foot = pedals(c, pose, wet, input), braking = !!(foot?.brake ?? input.brake);
      const turn = follow(c, pose, wet, braking, dt);
      const { steering: _, ...command } = input;
      if (tight) command.steering = 1;
      return { ...command, ...foot, turn, lift: 0 };
    },
  };
}
