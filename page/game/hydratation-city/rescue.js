import { hospital, height, dist, route, clamp, river, bridge, bank } from './world.js';
import { pilotRoute } from './pilot-route.js';

const dispatchTicks = 55,
  approachMetres = 195,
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
export function rescue(w, p, source) {
  const units = (w.ambulances ??= []);
  let u = units.find((a) => a.source === source.id && a.at === w.tick);
  if (!u) {
    const site = roadPose(source);
    if (site.z >= 4990 || site.y > height(site.x, site.z) + 40 || source.crew) {
      site.z = clamp(site.z, -4600, 4970);
      if (river(site.x, site.z) && !bridge(site.x, site.z)) site.x = bank(site.z, -1) - 9;
      site.y = height(site.x, site.z);
      site.floor = 'G';
    }
    const a = source.a || 0;
    const stop = { ...site, x: site.x - 6 * Math.cos(a), z: site.z - 6 * Math.sin(a) };
    // Use the last stretch of the actual approach, modelling a nearby patrol.
    const path = journey({ ...hospital, a: Math.PI / 2 }, stop);
    if (path.length < 2) path.unshift(roadPose(hospital));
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

    u = {
      ...tail.shift(),
      id: 'ems' + ++w.serial,
      at: w.tick,
      a,
      path: tail,
      phase: 'respond',
      site,
      source: source.id,
      patients: [],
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
// the middle of a long route is skipped. The clock includes admission.
function scheduleTransfer(u, tick, budget) {
  const distance = u.path.reduce((sum, point, i) => sum + dist(u.path[i - 1] ?? u, point), 0);
  const driving = Math.min(Math.ceil(distance / metresPerTick), budget - admissionTicks);
  u.end = tick + driving + admissionTicks;
  u.skip = Math.max(0, distance - driving * metresPerTick);
  u.cut = u.skip > 0 ? tick + Math.floor(driving / 2) : null;
}

export function updateRescues(w, discharge) {
  if (!w.ambulances?.length) return;
  w.ambulances = w.ambulances.filter((u) => {
    const patients = u.patients.map((id) => w.players[id]).filter((p) => p?.rescue === u.id);
    if (!patients.length) return false;
    const age = w.tick - u.at;
    // A rolling wreck can slide several metres after dispatch. Set the final
    // stop from its resting place, keeping room for the van and the stretcher.
    if (u.phase === 'respond' && age === dispatchTicks && u.path.length) {
      const car = w.cars.find((c) => c.id === u.source);
      if (car?.wreck && car.floor === u.site.floor && dist(car, u.site) < 20) {
        u.site = roadPose(car);
        Object.assign(u.path.at(-1), u.site, {
          x: car.x - 6 * Math.cos(car.a),
          z: car.z - 6 * Math.sin(car.a),
        });
      }
    }
    if (u.phase === 'respond' && age > dispatchTicks && advance(u, approachSpeed)) {
      u.phase = 'stretcher';
      u.load = w.tick;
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
            v: 0,
          });
        }
      }
      if (n >= 1) {
        u.phase = 'transport';
        // The unit is parked. Allow the planner to leave in either direction
        // where the road is undivided, regardless of the last parking turn.
        u.path = journey(u, hospital, true);
      }
    }
    if (u.phase === 'transport') {
      const fast = patients.every((p) => p.hurry) && w.soloControls;
      // Also cover saves made mid-journey before transfers had a deadline.
      const budget = fast ? expressTicks : transferTicks;
      if (u.end == null || u.end > w.tick + budget) scheduleTransfer(u, w.tick, budget);
      const arrived = advance(u, metresPerTick + (w.tick === u.cut ? u.skip : 0));
      if (u.floor === 'G' && u.z <= 4970) u.y = height(u.x, u.z);
      for (const p of patients) Object.assign(p, roadPose(u), { v: 0, a: u.a, hospitalUntil: u.end });
      if (arrived) u.phase = 'admit';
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
