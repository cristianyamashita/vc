import { ashore } from './lake.js';
import { hospital, height, dist, route, clamp, river, lake, bridge, bank, solid } from './world.js';
import { pilotRoute } from './pilot-route.js';
import { doorstep } from './manhunt.js';
import { vehiclesTouch, walkers } from './contacts.js';
import { departed, dispatchTicks, vehicles } from './dispatch.js';
import { drive, skipAhead } from './right-of-way.js';
import { moving } from './tumble.js';

const approachMetres = 195,
  approachSpeed = 0.66;
const loadingTicks = 155,
  admissionTicks = 45;
const transferTicks = 10 * 30,
  expressTicks = 3 * 30;
const metresPerTick = 1.1;

function roadPose(q) {
  return { x: q.x, z: q.z, y: q.y ?? height(q.x, q.z), floor: q.floor || 'G' };
}
export function journey(from, to, quick = false) {
  const way = pilotRoute({ ...from, a: from.a ?? 0 }, to, quick) || route(from, to);
  return [...way, to].map(roadPose);
}
export function advance(unit, metres) {
  while (unit.path.length) {
    const next = unit.path[0],
      d = dist(next, unit);
    if (d > 0.02) unit.a = Math.atan2(next.z - unit.z, next.x - unit.x);
    if (d > metres) {
      for (const key of ['x', 'y', 'z']) unit[key] += ((next[key] - unit[key]) * metres) / d;
      return false;
    }
    metres -= d;
    Object.assign(unit, unit.path.shift());
  }
  return true;
}
// Where the crew works. A car in the river, or an aircraft far from the ground,
// is attended from the nearest bank or straight below.
function siteOf(source) {
  // Somebody in a building or on a roof is taken from the street in front.
  const site = roadPose((!source.type && doorstep(source)) || source);
  const water = river(site.x, site.z) && !bridge(site.x, site.z);
  if (!water && site.z < 4990 && site.y <= height(site.x, site.z) + 40 && !source.crew) return site;
  site.z = clamp(site.z, -4600, 4970);
  if (lake(site.x, site.z)) Object.assign(site, ashore(site.x, site.z));
  else if (river(site.x, site.z) && !bridge(site.x, site.z)) {
    const side = source.crew || site.x < (bank(site.z, -1) + bank(site.z, 1)) / 2 ? -1 : 1;
    site.x = bank(site.z, side) + side * 9;
  }
  site.y = height(site.x, site.z);
  site.floor = 'G';
  return site;
}
// How close a route comes to the scene before its last few metres.
function passesBy(path, site) {
  let least = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], length = dist(a, b);
    if (Math.abs((a.y ?? 0) - site.y) > 3) continue;
    for (let s = 0; s < length - (i === path.length - 1 ? 3 : 0); s += 1) {
      const f = s / length;
      least = Math.min(least, Math.hypot(a.x + (b.x - a.x) * f - site.x, a.z + (b.z - a.z) * f - site.z));
    }
  }
  return least;
}
// The last stretch of the actual approach, modelling a nearby patrol. The
// ambulance stops 6 m from the car, on whichever side is free, and if possible
// on the one it comes from.
function approachTo(w, site, a) {
  const at = (turn, far) => ({ ...site, x: site.x - far * Math.cos(a + turn), z: site.z - far * Math.sin(a + turn) });
  const still = vehicles(w).filter((c) => Math.abs(c.v || 0) < 1 && dist(c, site) < 18 && Math.abs(c.y - site.y) < 3);
  const clear = (q) => site.floor !== 'G' || (!solid(q.x, q.z, 1.4, true) && (!river(q.x, q.z) || bridge(q.x, q.z)));
  const empty = (q) => [0, Math.PI / 2].every((turn) => !still.some((c) => vehiclesTouch({ ...q, type: 'suv', a: a + turn }, c)));
  const turns = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
  const places = [6, 8, 10.5].flatMap((far) => turns.map((turn) => at(turn, far))).filter((q) => clear(q) && empty(q));
  if (!places.length) places.push(turns.map((turn) => at(turn, 6)).find(clear) ?? at(0, 6));
  let path;
  for (const stop of places.slice(0, 3)) {
    const way = journey({ ...hospital, a: Math.PI / 2 }, stop);
    if (way.length < 2) way.unshift(roadPose(hospital));
    path ??= way;
    if (passesBy(way, site) < 3.4) continue;
    path = way;
    break;
  }
  let start = path.pop(),
    d = 0;
  const tail = [start];
  while (path.length && d < approachMetres) {
    const prev = path.pop(),
      length = dist(prev, start);
    if (length > approachMetres - d) {
      const f = (approachMetres - d) / length;
      for (const k of ['x', 'y', 'z']) prev[k] = start[k] + (prev[k] - start[k]) * f;
      tail.unshift(prev);
      break;
    }
    d += length;
    tail.unshift(prev);
    start = prev;
  }
  return tail;
}
export function rescue(w, p, source) {
  const units = (w.ambulances ??= []);
  let u = units.find((a) => a.source === source.id && a.at === w.tick);
  if (!u) {
    const site = siteOf(source), a = source.a || 0;
    // While the car is still rolling nobody knows where it will stop.
    const tail = moving(source) ? [roadPose(hospital), site] : approachTo(w, site, a);
    u = {
      ...tail.shift(),
      type: 'suv',
      id: 'ems' + ++w.serial,
      at: w.tick,
      a,
      path: tail,
      phase: 'respond',
      site,
      source: source.id,
      patients: [],
      ...(moving(source) && { waiting: true }),
    };
    units.push(u);
  }
  u.patients.push(p.id);
  p.rescue = u.id;
  // Estimate until pickup, then use the actual transfer deadline.
  p.hospitalUntil =
    w.tick + dispatchTicks + Math.ceil(approachMetres / approachSpeed) + loadingTicks + transferTicks;
}

// Keep the departure and the approach to the hospital at road speed. Only
// the middle of a long route is skipped. The clock includes admission, and
// stops while the ambulance is held up by the traffic.
function scheduleTransfer(u, tick, budget) {
  const distance = u.path.reduce((sum, point, i) => sum + dist(u.path[i - 1] ?? u, point), 0);
  const driving = Math.min(Math.ceil(distance / metresPerTick), budget - admissionTicks);
  u.end = tick + driving + admissionTicks;
  u.due = u.end;
  u.late = 0;
  u.skip = Math.max(0, distance - driving * metresPerTick);
  u.cut = u.skip > 0 ? tick + Math.floor(driving / 2) : null;
}

export function updateRescues(w, discharge) {
  if (!w.ambulances?.length) return;
  const people = walkers(w);
  w.ambulances = w.ambulances.filter((u) => {
    const patients = u.patients.map((id) => w.players[id]).filter((p) => p?.rescue === u.id);
    if (!patients.length) return false;
    // Leave once the wreck has stopped. Until then the crew has no address.
    if (u.waiting) {
      const car = w.cars.find((c) => c.id === u.source);
      if (car && moving(car)) return true;
      const site = car ? siteOf(car) : u.site;
      const path = approachTo(w, site, car?.a ?? u.a);
      Object.assign(u, path.shift(), { path, site, leave: Math.max(u.at + dispatchTicks, w.tick) });
      delete u.waiting;
      const late = u.leave - u.at - dispatchTicks;
      for (const p of patients) p.hospitalUntil += late;
    }
    if (u.phase === 'respond' && departed(w, u)) {
      // Another car may be standing where the unit comes into view.
      if (!u.track) skipAhead(w, u, 0);
      const held = Math.floor(u.late || 0);
      const arrived = drive(w, u, approachSpeed * 30, people);
      const delay = Math.floor(u.late) - held;
      if (delay) for (const p of patients) p.hospitalUntil += delay;
      if (arrived) {
        u.phase = 'stretcher';
        u.load = w.tick;
        u.v = 0;
      }
    }
    if (u.phase === 'respond' && u.floor === 'G') u.y = height(u.x, u.z);
    if (u.phase === 'stretcher') {
      const n = Math.min(1, (w.tick - u.load) / loadingTicks);
      if (n >= 0.48) {
        for (const p of patients) {
          const wreck = w.cars.find((c) => c.id === u.source);
          if (wreck?.driver === p.id) delete wreck.driver;
          if (wreck?.passenger === p.id) delete wreck.passenger;
          const f = Math.max(0, (n - 0.5) * 2);
          Object.assign(p, {
            x: u.site.x + (u.x - u.site.x) * f,
            z: u.site.z + (u.z - u.site.z) * f,
            y: u.y,
            floor: u.floor || 'G',
            v: 0,
          });
        }
      }
      if (n >= 1) {
        u.phase = 'transport';
        // The unit is parked. Allow the planner to leave in either direction
        // where the road is undivided, regardless of the last parking turn.
        u.path = journey(u, hospital, true);
        for (const key of ['track', 'o', 'to', 'v', 'least', 'waited', 'backed', 'reversing']) delete u[key];
      }
    }
    if (u.phase === 'transport') {
      const fast = patients.every((p) => p.hurry) && w.soloControls;
      // Also cover saves made mid-journey before transfers had a deadline.
      const budget = fast ? expressTicks : transferTicks;
      if (u.end == null || u.end > w.tick + budget) scheduleTransfer(u, w.tick, budget);
      if (w.tick === u.cut) {
        skipAhead(w, u, u.skip);
        u.v = metresPerTick * 30;
      }
      const arrived = drive(w, u, metresPerTick * 30, people);
      if (u.due) u.end = u.due + Math.ceil(u.late - 0.01);
      if (u.floor === 'G' && u.z <= 4970) u.y = height(u.x, u.z);
      for (const p of patients) Object.assign(p, roadPose(u), { v: 0, a: u.a, hospitalUntil: u.end });
      if (arrived) {
        u.phase = 'admit';
        u.end = Math.max(u.end, w.tick + admissionTicks - 1);
      }
    }
    if (u.phase === 'admit' && w.tick >= u.end) {
      for (const p of patients) {
        discharge(w, p);
        if (!p.hospitalUntil) {
          delete p.rescue;
          delete p.hurry;
        }
      }
      return patients.some((p) => p.rescue);
    }
    return true;
  });
}
