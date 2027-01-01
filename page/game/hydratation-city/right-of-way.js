// Emergency vehicles and the traffic around them. Cars pull over to the kerb and
// stop, those about to cross hold, and the ambulance steers around what is left
// or waits behind it. It never drives through anything. The same sideways
// movement takes traffic past a wreck and back to its lane after a knock.
// No Three.js here, the room server runs it too.
import {
  blockedGround, bumperTouches, contact, halfLength, roadsideHits, touchesCar, vehiclesTouch,
} from './contacts.js';
import { bodies, chasing, underway, vehicles } from './dispatch.js';
import { barrierContact } from './handling.js';
import { laneOf, nearestLane, settled, steerShift, wrap } from './lanes.js';
import { travelHeading } from './motion.js';
import { roadWidth } from './districts.js';
import { clamp, height, nearby } from './world.js';

const { abs, atan2, ceil, cos, hypot, max, min, sin, sqrt } = Math;
const dt = 1 / 30;

// Everybody with a siren on, and the road they are about to use.
const heard = new WeakMap();
export function sirens(w) {
  const known = heard.get(w);
  if (known?.tick === w.tick) return known.list;
  const list = [];
  for (const u of w.ambulances ?? []) if (underway(w, u)) list.push({ ...u, way: wayOf(u) });
  for (const p of Object.values(w.players)) {
    const j = p.activity;
    if (j?.role !== 0 || (!j.patient && !j.stage)) continue;
    const c = w.cars.find((o) => o.id === j.car && o.driver === p.id);
    if (c && c.v > 3 && !c.wreck) list.push({ ...c, way: straight(c) });
  }
  for (const c of w.cars) if (c.path?.length && chasing(c) && c.v > 3 && !c.wreck) list.push({ ...c, way: wayOf(c) });
  heard.set(w, { tick: w.tick, list });
  return list;
}
const straight = (c) =>
  Array.from({ length: 16 }, (_, i) => ({ x: c.x + cos(c.a) * 4 * i, z: c.z + sin(c.a) * 4 * i, y: c.y, a: c.a }));
function wayOf(u) {
  const way = [], base = u.track ?? u;
  let from = base, left = 64, carry = 0;
  for (const next of u.path ?? []) {
    const d = hypot(next.x - from.x, next.z - from.z), a = atan2(next.z - from.z, next.x - from.x);
    for (let s = carry; s < d && s < left; s += 4) {
      const f = s / d;
      way.push({ x: from.x + (next.x - from.x) * f, z: from.z + (next.z - from.z) * f, y: from.y + (next.y - from.y) * f, a });
    }
    carry = d ? (((carry - d) % 4) + 4) % 4 : carry;
    left -= d;
    if (left <= 0) break;
    from = next;
  }
  // Clients of a room receive no path.
  return way.length ? way : straight(u);
}

// ------------------------------------------------------------------- Traffic
// How a driver answers a siren: which side to go to, how fast at most, and
// whether to stop before the road it is about to cross.
function giveWay(w, c, lane) {
  let answer;
  for (const e of sirens(w)) {
    if (e.id === c.id || abs(e.y - c.y) > 3 || hypot(e.x - c.x, e.z - c.z) > 90) continue;
    const dx = cos(lane.a), dz = sin(lane.a), x = e.x - c.x, z = e.z - c.z;
    const ahead = x * dx + z * dz, aside = abs(z * dx - x * dz), same = cos(e.a - lane.a);
    if (aside < 16 && abs(same) > 0.8) {
      const from = same > 0 ? -75 : -6, to = same > 0 ? 9 : 60;
      if (ahead > from && ahead < to) {
        // On the other side of the road it is enough to keep left.
        const near = same > 0 && ahead > -42;
        answer = { ...answer, aside: true, speed: min(answer?.speed ?? 9, near ? (aside < 7 ? 0 : 5) : 9) };
        continue;
      }
    }
    for (const q of e.way) {
      if (abs(cos(q.a - lane.a)) > 0.8) continue;
      const u = q.x - c.x, v = q.z - c.z, f = u * dx + v * dz;
      if (abs(v * dx - u * dz) > 3 || f < halfLength(c) + 3.5 || f > 26) continue;
      answer = { ...answer, stop: min(answer?.stop ?? Infinity, f - halfLength(c) - 3.2) };
    }
  }
  return answer;
}

const around = (w, c, reach) =>
  [...vehicles(w), ...bodies(w)].filter((o) => o !== c && o.id !== c.id && abs(o.y - c.y) < 2.4 && hypot(o.x - c.x, o.z - c.z) < reach);
// Where another vehicle will be after some seconds, if it keeps going.
const later = (o, seconds) => {
  if (abs(o.v || 0) < 0.5 || o.wreck) return o;
  const a = travelHeading(o), d = o.v * min(seconds, 1.6);
  return { ...o, x: o.x + cos(a) * d, z: o.z + sin(a) * d };
};
// Room to spare on both sides of a pose.
function touches(q, o, margin) {
  if (vehiclesTouch(q, o)) return true;
  if (!margin) return false;
  const nx = -sin(q.a) * margin, nz = cos(q.a) * margin;
  return vehiclesTouch(q, o, q.x + nx, q.z + nz) || vehiclesTouch(q, o, q.x - nx, q.z - nz);
}
function offRoad(w, c, q) {
  if (roadsideHits(w, q).length) return true;
  if (c.floor === 'G') return blockedGround(q) || bumperTouches(q, q.x, q.z, null);
  const road = nearby(q.x, q.z).find((r) => r.id === c.floor);
  return !road || !!barrierContact(q, road);
}

// How far a car gets with a given target before it touches something.
function clearance(w, c, lane, to, near, reach, margin = 0.25) {
  const s = { ...c.shift, to, o: c.shift?.o ?? 0, yaw: c.shift?.yaw ?? 0 }, v = max(5, c.v);
  let d = 0;
  for (let i = 1; i <= reach; i++) {
    d += steerShift(s, 1);
    if (d > lane.left) return { free: i - 1, bend: true };
    const p = lane.at(d, s.o), q = { ...c, ...p, a: p.a + s.yaw };
    const by = near.find((o) => touches(q, later(o, i / v), margin) && !touches({ ...c }, o, 0));
    if (by) return { free: i - 1, by };
    if ((abs(s.o) > 0.3 || abs(s.yaw) > 0.05) && i % 2 && offRoad(w, c, q)) return { free: i - 1, wall: true };
  }
  return { free: reach };
}

// The place at the kerb, as far left as it gets.
export function kerb(w, c, lane) {
  const p = lane.at(0, 0), east = abs(cos(lane.a)) > 0.7;
  const wide = c.loop
    ? c.ring === undefined
      ? 6.6
      : 15.2 - c.row
    : roadWidth(east, Math.round((east ? p.z : p.x) / 200) * 200, east ? p.x : p.z) -
      abs((east ? p.z : p.x) - Math.round((east ? p.z : p.x) / 200) * 200);
  const near = around(w, c, 34), least = c.shift?.o ?? 0;
  for (let to = -(wide - 1.55); to < -0.9; to += 0.8) {
    if (to > least + 0.4) break;
    if (clearance(w, c, lane, to, near, 16).free >= 16) return to;
  }
  return Math.min(0, least);
}

// Something that will not move by itself: a wreck, a parked or empty car, a
// player who stopped, an ambulance at work.
export const stationary = (o) =>
  abs(o.v || 0) < 0.3 && !o.recoil && !o.skid && (!o.wreck || o.wreck.rest !== undefined || !o.wreck.q) &&
  (!o.ai || !!o.wreck || (!!o.police && o.police !== 'beat'));

// Stop early enough to pull out from behind it.
export const berth = 5.5;
const patience = 40, // ticks behind an obstacle before pulling out
  longestWait = 14 * 30;
const sides = [-2.9, -3.7, 3.4, 5.2, -4.8];

// Called for every car in traffic. Returns the limits for this tick and decides
// c.shift. `gap` is what stands in front, measured by traffic().
export function negotiate(w, c, blocker, held) {
  const lane = laneOf(c);
  if (!lane) {
    if (c.shift && c.arc) delete c.shift;
    // In a bend or a bus: clear the junction, or let it pass on the straight.
    const siren = c.type === 'bus' && giveWay(w, c, { a: c.a });
    if (siren) {
      c.yielding ??= w.tick;
      if (w.tick - c.yielding < longestWait) return { speed: siren.speed, stop: siren.stop };
    } else delete c.yielding;
    return;
  }
  if (c.shift) c.shift.a = lane.a;
  const siren = giveWay(w, c, lane);
  const s = c.shift;
  if (siren) {
    c.yielding ??= w.tick;
    // Something is wrong with the ambulance. Nobody waits for ever.
    if (w.tick - c.yielding > longestWait) return;
    if (siren.aside && lane.left > 6 && (!s || s.why !== 'yield' || (w.tick + c.yielding) % 20 === 0)) {
      const to = kerb(w, c, lane);
      if (to || s) c.shift = { o: 0, yaw: 0, ...s, a: lane.a, to, why: 'yield' };
    }
    const there = !c.shift || abs(c.shift.o - c.shift.to) < 0.4;
    // Keep rolling until out of the way.
    return { speed: siren.aside ? (there ? siren.speed : max(4.5, siren.speed)) : undefined, stop: siren.stop };
  }
  delete c.yielding;
  // An armoured truck in front of a shop, see armored.js.
  if (c.due !== undefined && s?.why === 'stop') {
    delete c.held;
    return { stop: c.due };
  }
  if (blocker && c.v < 0.4 && stationary(blocker) && !(s && s.why === 'pass')) {
    c.held = (c.held || 0) + 1;
    // Someone at the wheel may be about to go on. At a light everybody waits.
    if (!held && c.held > (blocker.driver ? 5 * 30 : patience) && w.tick % 12 === 0) {
      const need = halfLength(c) + 2 * halfLength(blocker) + 12;
      if (lane.left > need + 10) {
        const near = around(w, c, 60), reach = ceil(need);
        const to = sides
          .filter((o) => o < 0 || clearOncoming(w, c, lane, near, o))
          .find((o) => clearance(w, c, lane, o, near, reach).free >= reach);
        if (to) c.shift = { o: 0, yaw: 0, ...s, a: lane.a, to, why: 'pass' };
        // Too close to pull out. Keep more distance from this one.
        else if (c.wary !== blocker.id) {
          c.wary = blocker.id;
          c.backing = 3.2;
        }
      }
    }
  } else if (c.v > 1) {
    delete c.held;
    if (c.v > 6) delete c.wary;
  }
  if (!c.shift) return;
  // Back to the lane when it is free, or before the next bend.
  const { why, to } = c.shift;
  if (to && (why !== 'pass' || w.tick % 6 === 0)) {
    const near = around(w, c, 34), reach = 20;
    const behind = near.some((o) => {
      const x = o.x - c.x, z = o.z - c.z, f = x * cos(lane.a) + z * sin(lane.a), r = z * cos(lane.a) - x * sin(lane.a) + c.shift.o;
      return abs(r) < 1.9 && f < 6 && f > -7 - 2 * max(0, (o.v || 0) - c.v);
    });
    if (!behind && clearance(w, c, lane, 0, near, reach).free >= min(reach, lane.left)) c.shift.to = 0;
    else if (lane.left < 8 + 2.4 * abs(c.shift.o)) c.shift.to = 0;
    // Let whoever is alongside go first.
    else if (behind) return { speed: 6 };
  }
}
// Passing on the right uses the other half of the road.
function clearOncoming(w, c, lane, near, o) {
  if (c.loop) return true;
  return !w.cars.some((b) => {
    if (b === c || abs(b.y - c.y) > 2 || cos(b.a - lane.a) > -0.5) return false;
    const x = b.x - c.x, z = b.z - c.z, f = x * cos(lane.a) + z * sin(lane.a), r = z * cos(lane.a) - x * sin(lane.a);
    return f > 0 && f < 75 && abs(r - o) < 2.6;
  });
}

// Speed allowed by what the shifted path would touch.
export function shiftSpeed(w, c) {
  const lane = laneOf(c), s = c.shift;
  if (!lane) return Infinity;
  const { free: found, by, bend } = clearance(w, c, lane, s.to, around(w, c, 40), 22, 0.1);
  // At the kerb it needs room in front to pull out again.
  const free = found - (s.why === 'yield' && s.to && by && !by.v ? 7 : 0);
  // It must be back in the lane to take the bend.
  if (bend && (abs(s.to) > 0.03 || lane.left < 1)) return sqrt(2 * 3 * max(0, lane.left - 0.4));
  if (found >= 22 || bend) return Infinity;
  const along = by ? max(0, (by.v || 0) * cos(travelHeading(by) - lane.a)) : 0;
  return along + sqrt(2 * 3 * max(0, free - 0.8));
}
// Boxed in between the kerb and a parked car: go back a little and try again.
export function backsUp(c) {
  if (c.v > 0.3) return false;
  if (c.backing > 0) return true;
  if (!c.shift) return false;
  if (!c.backing && (c.held = (c.held || 0) + 1) > 75 && !c.yielding) c.backing = 4.5;
  return c.backing > 0;
}
// The pose after `metres`, or undefined for a car that follows its lane.
export function shifted(c, metres) {
  const lane = laneOf(c), s = c.shift && { ...c.shift };
  if (!lane || !s) return;
  // No room left to straighten: the last centimetres go with the bend.
  if (lane.left < 1.2 && abs(s.o) > 0.02) {
    s.o -= clamp(s.o, -0.03, 0.03);
    s.yaw *= 0.8;
  }
  let d = 0;
  if (metres < 0) {
    s.o += sin(s.yaw) * metres;
    d = cos(s.yaw) * metres;
    s.yaw *= 0.97;
  } else {
    const n = max(1, ceil(metres / 0.5));
    for (let i = 0; i < n; i++) d += steerShift(s, metres / n);
  }
  if (settled(s)) return { ...lane.at(d, 0), shift: undefined };
  const p = lane.at(d, s.o);
  return { ...p, a: p.a + s.yaw, shift: s };
}

// After a knock: a driver in one piece takes a moment and drives back.
export function rejoin(w, c, people) {
  const { back } = c.moved;
  if (!back.ai || c.slain !== undefined || c.skid || c.wreck || c.driver || c.damage >= 1) return;
  if (w.tick - c.moved.rest < 100 || (w.tick - c.moved.rest) % 15) return;
  const found = nearestLane(c);
  if (!found) return;
  const { shift, next, s } = found;
  if (contact(c, people)) return;
  Object.assign(c, { ai: true, v: 0, shift: { ...shift, why: 'back' } }, next !== undefined && { next }, s !== undefined && { s });
  delete c.arc;
  delete c.moved;
  delete c.held;
  delete c.backing;
}

// ------------------------------------------------------- Driving an ambulance
const lookAhead = 40,
  braking = 7;
const offsets = [0, 1.6, -1.6, 2.9, -2.9, 4.2, -4.2, 5.8, 7.4, -5.8];

// The way ahead in steps of 1.5 m. The normal turns gradually at the corners.
function* course(u, metres, step) {
  const q = { x: u.track.x, z: u.track.z, y: u.track.y, floor: u.floor };
  let n = u.track.a, d = 0, i = 0, a = n;
  while (d < metres) {
    let left = step;
    while (left > 0 && i < u.path.length) {
      const next = u.path[i], gap = hypot(next.x - q.x, next.z - q.z);
      if (gap > 0.02) a = atan2(next.z - q.z, next.x - q.x);
      const go = min(left, gap);
      const f = gap ? go / gap : 1;
      q.x += (next.x - q.x) * f;
      q.z += (next.z - q.z) * f;
      q.y += (next.y - q.y) * f;
      if (go === gap) {
        q.floor = next.floor;
        i++;
      }
      left -= go;
    }
    d += step - left;
    n += clamp(wrap(a - n), -0.3 * step, 0.3 * step);
    yield { x: q.x, z: q.z, y: level(q), floor: q.floor, n, d, last: i >= u.path.length };
    if (i >= u.path.length) return;
  }
}
// The nodes of a route are far apart. Between them the ground tells the height.
const level = (q) => ((q.floor ?? 'G') === 'G' && q.z <= 4970 ? height(q.x, q.z) : q.y);
const nudge = (from, to, most) => from + clamp(to - from, -most, most);
const place = (q, o, lean) => ({ x: q.x - sin(q.n) * o, z: q.z + cos(q.n) * o, y: q.y, floor: q.floor, a: q.n + lean });

function reachOf(w, u, to, way, near, people, v) {
  const remaining = way.at(-1).last ? way.at(-1).d : Infinity;
  let o = u.o, prev = 0;
  for (const q of way) {
    const ds = q.d - prev, before = o;
    prev = q.d;
    // The place to stop is on the path itself.
    const most = 0.45 * max(0, remaining - q.d);
    o = nudge(o, clamp(to, -most, most), 0.34 * ds);
    const at = { ...u, ...place(q, o, ds ? atan2(o - before, ds) : 0) };
    const by = near.find((c) => touches(at, later(c, q.d / max(9, v)), 0.2) && !(q.d < 3 && vehiclesTouch(u, c)));
    if (by) return { free: q.d - ds, by };
    const walker = people.find((p) => touchesCar(at, p.x, p.y, p.z));
    if (walker) return { free: q.d - ds - 0.6, by: walker };
    if (abs(o) > 0.4 && offRoad(w, at, at)) return { free: q.d - ds, wall: true };
  }
  return { free: lookAhead };
}

// Drive the unit for one tick at up to `top` m/s. Returns whether it arrived;
// u.late counts the ticks lost to the traffic.
export function drive(w, u, top, people) {
  u.type ??= 'suv';
  u.track ??= { x: u.x, y: u.y, z: u.z, a: u.a };
  u.o ??= 0;
  u.v ??= top;
  const way = [...course(u, lookAhead, 1.5)];
  if (!way.length) return true;
  // How long it has made no progress, going back and trying again included.
  const left = metresLeft(u);
  if (left < (u.least ?? Infinity) - 2) Object.assign(u, { least: left, waited: 0, backed: 0 });
  else u.waited = (u.waited || 0) + 1;
  const near = vehicles(w).filter((c) => c.id !== u.id && abs(c.y - u.y) < 3 && hypot(c.x - u.x, c.z - u.z) < 62);
  const crowd = people.filter((p) => !p.hospitalUntil && p.rescue !== u.id && abs(p.y - u.y) < 2 && hypot(p.x - u.x, p.z - u.z) < 46);
  if (u.reversing > 0) {
    reverse(w, u, near, crowd);
    u.late = (u.late || 0) + 1;
    return false;
  }
  let to = u.to || 0, now = reachOf(w, u, to, way, near, crowd, u.v);
  if (now.free < lookAhead || (to && w.tick % 6 === 0)) {
    // Prefer its own lane, and do not change sides for a few metres.
    let best = min(now.free, lookAhead) - 1.2 * abs(to) + 1.5;
    for (const o of offsets) {
      if (o === to) continue;
      const other = reachOf(w, u, o, way, near, crowd, u.v);
      const score = other.free - 1.2 * abs(o);
      if (score > best) {
        best = score;
        to = o;
        now = other;
      }
    }
  }
  u.to = to;
  const along = now.by && !now.by.wreck ? max(0, (now.by.v || 0) * cos(travelHeading(now.by) - u.a)) : 0;
  let limit = now.free >= lookAhead ? top : along + sqrt(2 * braking * max(0, now.free - 1.2));
  // Between the cars that made way there is no room for full speed.
  if (!u.race && (abs(u.o) > 0.5 || abs(to) > 0.5)) limit = min(limit, 17);
  u.v = min(top, clamp(limit, max(0, u.v - (braking + 3) * dt), u.v + 5.5 * dt));
  if (u.v < 0.4 && limit < 0.4) u.v = 0;
  const metres = u.v * dt;
  const step = follow(u, metres);
  if (metres && !step.arrived) {
    const hit = near.find((c) => vehiclesTouch(step.pose, c) && !vehiclesTouch(u, c));
    if (hit) {
      u.v = 0;
      return stuck(w, u, near);
    }
  }
  if (metres) step.apply();
  u.late = (u.late || 0) + (top - u.v) / top;
  if (step.arrived) return true;
  if (u.v < 0.5) return stuck(w, u, near);
  return false;
}
// Move along the path without changing the unit yet.
function follow(u, metres) {
  const path = u.path.slice(), track = { ...u.track };
  let left = metres, a = track.a, floorNow = u.floor;
  while (path.length) {
    const next = path[0], d = hypot(next.x - track.x, next.z - track.z);
    if (d > 0.02) a = atan2(next.z - track.z, next.x - track.x);
    if (d > left) {
      for (const k of ['x', 'y', 'z']) track[k] += ((next[k] - track[k]) * left) / d;
      left = 0;
      break;
    }
    left -= d;
    Object.assign(track, { x: next.x, y: next.y, z: next.z });
    floorNow = next.floor ?? floorNow;
    path.shift();
  }
  let remaining = 0, from = track;
  for (const q of path) {
    remaining += hypot(q.x - from.x, q.z - from.z);
    if (remaining > 24) break;
    from = q;
  }
  track.a += u.o || u.to ? clamp(wrap(a - track.a), -0.3 * metres, 0.3 * metres) : wrap(a - track.a);
  const most = 0.45 * remaining, o = nudge(u.o, clamp(u.to || 0, -most, most), 0.34 * metres);
  const lean = metres ? atan2(o - u.o, metres) : 0;
  const x = track.x - sin(track.a) * o, z = track.z + cos(track.a) * o;
  const y = level({ x, z, y: track.y, floor: floorNow });
  const pose = { ...u, x, z, y, a: track.a + clamp(lean, -0.4, 0.4) };
  return {
    pose,
    arrived: !path.length,
    apply() {
      Object.assign(u, { x, z, y, a: metres ? pose.a : u.a, floor: floorNow, o, track });
      u.path.splice(0, u.path.length - path.length);
    },
  };
}
// Boxed in. Close to the scene the crew walks. Otherwise back up to get around,
// and as a last resort somebody moves the cars.
function stuck(w, u, near) {
  if (u.least < 24 && u.waited > 45) return true;
  if (u.waited > 12 && u.backed < 10) u.reversing = 5;
  if (u.waited > 18 * 30) {
    skipAhead(w, u, 24, near);
    delete u.least;
  }
  return false;
}
export function metresLeft(u) {
  let from = u.track, sum = 0;
  for (const q of u.path) {
    sum += hypot(q.x - from.x, q.z - from.z);
    from = q;
  }
  return sum;
}
// Reverse in a straight line, until there is room to steer around.
function reverse(w, u, near, crowd) {
  const d = 2.6 * dt, x = u.x - cos(u.a) * d, z = u.z - sin(u.a) * d;
  const room = { ...u, x: x - cos(u.a) * 0.8, z: z - sin(u.a) * 0.8 };
  u.reversing -= d;
  u.v = 0;
  if (near.some((c) => vehiclesTouch(room, c) && !vehiclesTouch(u, c)) || contact(room, crowd) || offRoad(w, u, room)) {
    u.reversing = 0;
    return;
  }
  u.track = { ...u.track, x: u.track.x + x - u.x, z: u.track.z + z - u.z };
  Object.assign(u, { x, z, y: level({ ...u, x, z }), backed: (u.backed || 0) + d });
}
// Continue further along the route, at the first place where the unit fits.
export function skipAhead(w, u, metres, others = vehicles(w)) {
  u.track ??= { x: u.x, y: u.y, z: u.z, a: u.a };
  Object.assign(u, { o: 0, to: 0 });
  for (let i = 0; i < 40 && u.path.length > 0; i++) {
    const step = follow(u, i ? 3 : metres);
    step.apply();
    if (!others.some((c) => c.id !== u.id && vehiclesTouch(u, c))) return;
  }
}
