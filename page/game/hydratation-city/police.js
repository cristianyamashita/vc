// Shared fixed-step pursuit simulation. All incident times are world ticks,
// including when a solo save is reopened in the middle of the countdown.
import { bridge, clamp, dist, floor, PI, river, solid } from './world.js';
import { contact, roadsideHits, vehicleHitsBase, vehiclesTouch } from './contacts.js';
import { vehicles } from './dispatch.js';
import { barrierContact } from './handling.js';
import { dismiss, patrol } from './officers.js';

export const responseTicks = 300,
  arrestTicks = 60,
  maxPatrols = 10,
  fatalSpeed = 60 / 3.6;
const stopDistance = 5.5,
  arrestRadius = 7,
  arrestSpeed = 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const location = (p) => ({ x: p.x, y: p.y, z: p.z, floor: p.floor || 'G' });

export function report(w, p, site, fatal = false, severe = fatal) {
  if (p.arrest?.stage) return;
  const chase = (p.pursuit ??= { limit: 500, calls: [], active: 0, trail: [] });
  if (severe) chase.limit = 1000;
  if (fatal) chase.fatalAt = w.tick;
  const assigned = chase.active + chase.calls.reduce((n, call) => n + call.count, 0);
  const count = Math.min(severe ? 2 : 1, maxPatrols - assigned);
  if (count > 0) chase.calls.push({ ...location(site), at: w.tick + responseTicks, count });
  if (!chase.trail.length) chase.trail.push(location(site));
  delete p.escapedAt;
  delete p.arrest;
}

export function endPursuit(w, p) {
  if (!p.pursuit) return;
  w.cars = w.cars.filter((c) => c.police !== p.id);
  w.people = w.people.filter((n) => n.duty !== p.id || !n.unit);
  dismiss(w, p);
  delete p.pursuit;
}
// Over where the police stands: they stay until nobody is there to see.
export function standDown(w, p) {
  for (const c of w.cars) if (c.police === p.id) Object.assign(c, { police: 'off', v: 0, braking: true });
  dismiss(w, p);
  delete p.pursuit;
}

// Save bends and changes of deck, rather than hundreds of points along
// a straight. This also works when the driver switches cars or continues on foot.
function trace(chase, p) {
  const points = chase.trail,
    last = points.at(-1),
    prev = points.at(-2);
  if (last.floor === p.floor && dist(last, p) < 6) return;
  if (
    prev &&
    p.floor === prev.floor &&
    p.floor === last.floor &&
    dist(prev, p) < 40 &&
    dist(prev, last) + dist(last, p) - dist(prev, p) < 0.025
  )
    points.pop();
  points.push(location(p));
  if (points.length > 180) points.shift();
}

function available(w, c, people) {
  if (c.floor === 'G' && (solid(c.x, c.z, 1, true) || vehicleHitsBase(c))) return false;
  if (roadsideHits(w, c).length || contact(c, people)) return false;
  return !vehicles(w).some((o) => o !== c && o.id !== c.id && vehiclesTouch(c, o));
}

// Arrive at the incident, not at the current position of the driver. When
// occupied, search outwards for room to put all four wheels on the same level.
function dispatch(w, p, call, slot, people) {
  const c = {
    id: 'police' + (w.serial + 1),
    type: 'car',
    police: p.id,
    slot,
    ai: true,
    damage: 0,
    fast: true,
    v: 0,
  };
  const phase = slot * PI * 0.5;
  for (let ring = 0; ring <= 9; ring++) {
    const samples = ring ? 16 : 1;
    for (let i = 0; i < samples; i++) {
      const a = phase + (2 * PI * i) / samples;
      const x = call.x + Math.cos(a) * ring * 5.8,
        z = call.z + Math.sin(a) * ring * 5.8;
      const f = floor(call, x, z, call.floor !== 'G');
      if (f?.id !== call.floor) continue;
      Object.assign(c, { x, z, y: f.y, floor: f.id, a: Math.atan2(p.z - z, p.x - x) });
      if (barrierContact(c, f) || !available(w, c, people)) continue;
      w.serial++;
      w.cars.push(c);
      return c;
    }
  }
}

// Pick up the trail on the right level. Aim to either side of the line
// of travel to keep reinforcements from forming a single queue.
function target(c, p, chase) {
  const trail = chase.trail;
  let best = Infinity,
    k = 0;
  for (let i = 0; i < trail.length; i++) {
    const v = trail[i],
      score = dist(c, v) + Math.abs(c.y - v.y) * 5;
    if (score <= best) {
      best = score;
      k = i;
    }
  }
  const reach = clamp(12 + c.v * 0.6, 12, 36);
  while (k < trail.length - 1 && dist(c, trail[k]) < reach) k++;
  let aim = trail[k];
  if ((c.floor === p.floor && dist(c, p) < 45) || (k === trail.length - 1 && dist(c, aim) < reach)) aim = p;
  // Closest sample can be a long way behind on a straight.
  if (k < trail.length - 1 && dist(c, trail[k + 1]) < dist(aim, trail[k + 1])) aim = trail[k + 1];
  const side = c.slot % 2 ? 1 : -1;
  const lane = c.slot === 0 ? 0 : side * (c.slot < 3 ? 3.4 : 5.8);
  const facing = aim === p && Math.abs(p.v) > 1 ? p.a : Math.atan2(aim.z - c.z, aim.x - c.x);
  const lead = aim === p && c.slot > 0 ? clamp(p.v * 0.55, 0, 15) : 0;
  return Math.atan2(
    aim.z - c.z + Math.cos(facing) * lane + Math.sin(facing) * lead,
    aim.x - c.x - Math.sin(facing) * lane + Math.cos(facing) * lead,
  );
}

function advance(w, c, a, length, people) {
  const x = c.x + Math.cos(a) * length,
    z = c.z + Math.sin(a) * length;
  const f = floor(c, x, z, true);
  if (!f || barrierContact({ ...c, a }, f, x, z)) return;
  const next = { id: c.id, type: c.type, x, z, a, y: f.y, floor: f.id };
  if (available(w, next, people)) return next;
}

// Test a fan of short paths against the same props, pedestrians, vehicles
// and deck geometry as the player's car. Steering changes gradually.
function steer(w, c, desired, people, approach) {
  const bias = c.slot % 2 ? 1 : -1;
  let best = -Infinity,
    result = desired;
  // A stopped suspect is the destination. Looking past the stopping
  // point makes the patrol dodge the suspect and circle the block.
  const horizon = Math.min(approach, clamp(6 + c.v * 0.58, 6, 24));
  for (const turn of [0, 0.29, -0.29, 0.64, -0.64, 1.12, -1.12, 1.75, -1.75, 2.45, -2.45, PI]) {
    const a = desired + bias * turn;
    let open = 0,
      probe = c;
    for (let d = 2; d <= horizon; d += 2) {
      probe = advance(w, probe, a, 2, people);
      if (!probe) break;
      open = d;
    }
    const score = open - horizon * (0.23 * Math.abs(turn) + 0.12 * Math.abs(wrap(a - c.a)));
    if (score > best) {
      result = a;
      best = score;
    }
    if (open >= horizon - 2 && !turn) break;
  }
  return result;
}

function pursue(w, c, p, chase, dt, people) {
  // Rammed: no driver steers a car that is spinning.
  if (c.skid) return;
  const gap = dist(c, p);
  const desired = target(c, p, chase);
  // Nobody parks in front of a weapon.
  const stop = p.weapon && !p.fall ? 15 : stopDistance;
  const approach = c.floor === p.floor && Math.abs(p.v) < arrestSpeed ? gap - stop : Infinity;
  if (c.aim === undefined || (w.tick + c.slot) % 5 === 0)
    c.aim = steer(w, c, desired, people, Math.max(2, approach));
  const angle = wrap(c.aim - c.a);
  const maxTurn = dt * clamp(24 / (c.v || 1), 0.66, 2.9);
  const a = c.a + clamp(angle, -maxTurn, maxTurn);
  const speed = Math.min(
    43 + (c.slot % 3),
    Math.max(0, (gap - stop) * 1.25 + Math.abs(p.v) * 0.78),
    48 / (1 + 5 * Math.abs(angle)),
  );
  c.braking = speed < c.v;
  c.steer = clamp(angle, -0.56, 0.56);
  c.v += clamp(speed - c.v, -22 * dt, 10.2 * dt);
  if (c.v < 0.05) {
    c.v = 0;
    return;
  }
  const steps = Math.ceil((c.v * dt) / 0.55);
  for (let i = 0; i < steps; i++) {
    const next = advance(w, c, a, (c.v * dt) / steps, people);
    if (!next) {
      c.v = 0;
      c.braking = true;
      // Make room to turn in a jam without jumping through an obstacle.
      const back = advance(w, c, c.a, -2.5 * dt, people);
      if (back && gap > 7) Object.assign(c, back);
      c.aim = undefined;
      return;
    }
    Object.assign(c, next);
  }
}

// Patrols stop 5.5 m away, measured from their center. Physical contact
// with the suspect or their vehicle is neither required nor desirable.
function canReach(c, p) {
  const gap = dist(c, p);
  if (gap > arrestRadius || c.floor !== p.floor || Math.abs(c.y - p.y) > 2) return false;
  if (p.floor !== 'G') return true;
  const samples = Math.ceil(gap / 0.4);
  for (let i = 1; i < samples; i++) {
    const x = c.x + (p.x - c.x) * (i / samples);
    const z = c.z + (p.z - c.z) * (i / samples);
    if (solid(x, z, 0.2, false) || (river(x, z) && !bridge(x, z))) return false;
  }
  return true;
}

export function updatePursuit(w, p, dt, people, tools) {
  const chase = p.pursuit;
  if (!chase) return;
  trace(chase, p);
  const units = w.cars.filter((c) => c.police === p.id);
  const nearest = () => Math.min(...units.map((c) => dist(c, p)));
  // Check separation before moving a pursuing unit. A new incident retains
  // its own response time even when other units are already chasing.
  if (
    nearest() >= chase.limit &&
    chase.calls.every((call) => call.at <= w.tick && dist(call, p) >= chase.limit)
  ) {
    endPursuit(w, p);
    p.escapedAt = w.tick;
    return;
  }
  const active = units.length;
  for (const call of chase.calls) {
    if (call.at > w.tick) break;
    while (call.count && units.filter((c) => !c.down).length < maxPatrols) {
      // An abandoned car makes room for the next one.
      const old = units.length >= maxPatrols + 2 && units.find((c) => c.down);
      if (old) {
        units.splice(units.indexOf(old), 1);
        w.cars.splice(w.cars.indexOf(old), 1);
      }
      const c = dispatch(w, p, call, units.length, people);
      if (!c) break;
      units.push(c);
      call.count--;
    }
  }
  chase.calls = chase.calls.filter((call) => call.count);
  for (let i = 0; i < active; i++) {
    const c = units[i];
    // Empty, with the officer on foot, or for good.
    if (c.out || c.down) Object.assign(c, { v: 0, braking: true });
    else pursue(w, c, p, chase, dt, people);
  }
  const onFoot = !!tools && patrol(w, p, chase, units, people, tools);
  // Whoever lost their officer no longer counts, so others can be sent.
  chase.active = units.filter((c) => !c.down).length;
  if (units.length) chase.nearest = Math.floor(nearest());
  // Count once per suspect, even if several patrols surround them.
  const held =
    !p.fall &&
    (!p.weapon || !tools) &&
    (p.drone || Math.abs(p.v) < arrestSpeed) &&
    !(p.floor === 'G' && river(p.x, p.z) && !bridge(p.x, p.z)) &&
    (onFoot || units.some((c) => !c.down && canReach(c, p)));
  chase.held = held ? (chase.held || 0) + 1 : 0;
  // The room only streams cars nearby. Keep the larger map useful beyond it.
  chase.distant = units.filter((c) => dist(c, p) >= 440).map((c) => ({ id: c.id, x: c.x, z: c.z }));
  return chase.held >= arrestTicks;
}
