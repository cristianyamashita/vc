// Shared fixed-step pursuit simulation. All incident times are world ticks,
// including when a solo save is reopened in the middle of the countdown.
import { menacing, shootBack } from './drive-by.js';
import { roadWidth } from './districts.js';
import { bridge, clamp, dist, floor, nearby, onLocalStreet, PI, river, solid, street } from './world.js';
import { contact, roadsideHits, vehicleHitsBase, vehiclesTouch } from './contacts.js';
import { vehicles } from './dispatch.js';
import { barrierContact } from './handling.js';
import { resisting } from './blows.js';
import { dismiss, patrol, pinned } from './officers.js';
import { doorstep, sheltered } from './manhunt.js';
import { sandUnder, sink } from './sand.js';
import { isCar, isHeavy } from './drivetrain.js';
import { assign, canSend, intercept, mourn, officersLeft, onFoot, secondsAway, travel, urgent, wayThere } from './precinct.js';

export const radioTicks = 90, // from the crime until a car is on its way
  replaceTicks = 450, // from the loss of a crew until others are sent
  arrestTicks = 60,
  ticketTicks = 30, // with an officer at the window, until the fine is written
  windowTicks = 240, // and when nobody can get to the window
  maxPatrols = 5, // cars after the same person
  fatalSpeed = 60 / 3.6;
const stopDistance = 5.5,
  arrestRadius = 7,
  arrestSpeed = 2,
  contactRange = 90; // the way of a car ends when it gets this close
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Somebody indoors or on a roof is looked for in the street in front of it.
const location = (p) => doorstep(p) ?? { x: p.x, y: p.y, z: p.z, floor: p.floor || 'G' };

// The crew of a car that was attacked joins the chase from where it stands.
export function enlist(w, c, p) {
  if (!p.pursuit || !(c.cops > 0) || (c.police !== 'beat' && c.police !== 'home')) return;
  const used = new Set(w.cars.filter((o) => o.police === p.id).map((o) => o.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  Object.assign(c, { police: p.id, slot, braking: true });
  p.pursuit.came = true;
}

// Only a driver can call immediately. The plate stays on file across escapes.
export function stolenCar(w, c, occupied, people) {
  const { x, y, z, floor, a, home } = c;
  c.theft = { knownAt: w.tick + (occupied ? 0 : 60 * 30), home };
  if (home === undefined && !c.sale && !c.exhibit && !c.loan) {
    const spot = c.theft.spot = { x, y, z, floor, a };
    if (occupied) {
      spot.ai = true;
      for (const key of ['district', 'north', 'next', 'loop', 's', 'shift', 'ring', 'way', 'row'])
        if (c[key] !== undefined) spot[key] = c[key];
    }
  }
  if (occupied && w.force) assign(w, null, location(c), people, 0);
}

// Leave cars parked in a yard or garage alone.
function inStreet({ x, z, floor }) {
  return floor !== 'G' || street(z) <= roadWidth(true, Math.round(z / 200) * 200, x) ||
    (Math.abs(x) > 100 && street(x) <= roadWidth(false, Math.round(x / 200) * 200, z)) ||
    onLocalStreet(x, z) || nearby(x, z).some((r) => r.id === floor);
}

export function spotStolenCars(w, inSight) {
  if (!w.force) return;
  let units;
  for (const c of w.cars) {
    if (!c.stolen || c.ai || c.stored || c.carrier || c.wreck || c.sinking ||
        !isCar(c) || isHeavy(c) || w.tick < (c.theft?.knownAt ?? 0)) continue;
    const p = w.players[c.driver];
    if (c.driver ? !p?.online || (p.pursuit && !p.pursuit.traffic) || p.arrest?.stage : c.passenger || c.recover || Math.abs(c.v) > 0.1) continue;
    units ??= w.cars.filter((u) => u.police && u.police !== 'off' && u.cops > 0 && !u.down && !u.wreck && !u.out && u.slain === undefined);
    for (const u of units) {
      if (p && u.police !== p.id && !['beat', 'home', 'incident'].includes(u.police)) continue;
      if (u.floor !== c.floor || Math.abs(u.y - c.y) > 4 || !inSight(w, u, c, 30)) continue;
      if (!p) {
        if (inStreet(c)) c.recover = true;
        break;
      }
      // The spotting unit is already here, even if it was answering the call.
      if (u.police !== p.id) intercept(u, p);
      startPursuit(w, p, c);
      p.pursuit.came = true;
      break;
    }
  }
}

export function report(w, p, site, fatal = false, severe = fatal) {
  if (p.arrest?.stage || !w.force) return;
  // Nobody is left to come.
  if (!p.pursuit && !canSend(w)) return;
  startPursuit(w, p, site, fatal, severe);
}

// A patrol saw somebody drive badly and is right behind them. See traffic-stop.js.
export function flagDown(w, p, c, unit) {
  intercept(unit, p);
  startPursuit(w, p, c);
  Object.assign(p.pursuit, { traffic: true, came: true });
}

function startPursuit(w, p, site, fatal, severe) {
  const chase = (p.pursuit ??= { limit: 500, want: 0, active: 0, trail: [], radioAt: w.tick + radioTicks });
  // No longer about a fine.
  delete chase.traffic;
  if (severe) chase.limit = 1000;
  if (fatal) chase.fatalAt = w.tick;
  chase.want = Math.min(maxPatrols, Math.max(severe ? 2 : 1, chase.want + (fatal || !chase.site ? 1 : 0)));
  if (!chase.trail.length) chase.trail.push(location(site));
  if (!chase.site) chase.site = location(site);
  delete p.escapedAt;
  delete p.arrest;
}

// Over. The crews walk back to their cars and return to their rounds.
export function endPursuit(w, p) {
  for (const c of w.cars) if (c.police === p.id) Object.assign(c, { police: c.down ? 'off' : 'home', v: 0, braking: true, path: undefined, wait: 0 });
  dismiss(w, p);
  delete p.pursuit;
}
export const standDown = endPursuit;

// Save bends and changes of deck, rather than hundreds of points along
// a straight. This also works when the driver switches cars or continues on foot.
function trace(chase, suspect) {
  const p = location(suspect);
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
  points.push(p);
  if (points.length > 180) points.shift();
}

function available(w, c, people) {
  if (c.floor === 'G' && (solid(c.x, c.z, 1, true) || vehicleHitsBase(c))) return false;
  if (roadsideHits(w, c).length || contact(c, people)) return false;
  return !vehicles(w).some((o) => o !== c && o.id !== c.id && vehiclesTouch(c, o));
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
  if (c.skid || c.slain !== undefined) return;
  const gap = dist(c, p);
  const desired = target(c, p, chase);
  // Nobody parks in front of a weapon.
  const stop = (p.weapon || menacing(w, p)) && !p.fall ? 15 : stopDistance;
  const approach = c.floor === p.floor && Math.abs(p.v) < arrestSpeed ? gap - stop : Infinity;
  if (c.aim === undefined || (w.tick + c.slot) % 5 === 0)
    c.aim = steer(w, c, desired, people, Math.max(2, approach));
  const angle = wrap(c.aim - c.a);
  const maxTurn = dt * clamp(24 / (c.v || 1), 0.66, 2.9);
  const a = c.a + clamp(angle, -maxTurn, maxTurn);
  const speed = c.drop ? 0 : Math.min(
    43 + (c.slot % 3),
    Math.max(0, (gap - stop) * 1.25 + Math.abs(p.v) * 0.78),
    48 / (1 + 5 * Math.abs(angle)),
  );
  c.braking = speed < c.v;
  c.steer = clamp(angle, -0.56, 0.56);
  const old = c.v, sand = sandUnder(c);
  c.v += clamp(speed - c.v, -22 * dt, 10.2 * dt);
  if (sand) c.v = sink(sand, old, c.v, dt);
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

// Cars on their way go to where the suspect was last seen.
function approach(w, c, p, chase, people) {
  if (c.path && w.tick % 30 === c.slot * 5 && dist(c.call, chase.site) > 60) {
    c.path = wayThere(c, chase.site);
    c.call = { x: chase.site.x, z: chase.site.z };
    delete c.track;
  }
  const near = dist(c, p) < contactRange && Math.abs(c.y - p.y) < 8;
  if (!travel(w, c, urgent, people) && !(near && !sheltered(p) && clearRoad(c, p))) return;
  // On the scene. From here on it follows the suspect. When they are hiding,
  // this is as close as the streets get, and the crew walks the rest.
  const door = doorstep(p);
  if (door) c.near = { x: door.x, z: door.z };
  for (const key of ['path', 'track', 'o', 'to', 'least', 'waited', 'backed', 'reversing', 'late', 'aim', 'hidden']) delete c[key];
  chase.came = true;
}
// Nothing solid between a car and the suspect, so it can steer by itself.
function clearRoad(c, p) {
  const gap = dist(c, p);
  for (let d = 4; d < gap - 3; d += 3)
    if (solid(c.x + ((p.x - c.x) * d) / gap, c.z + ((p.z - c.z) * d) / gap, 1, true)) return false;
  return true;
}

export function updatePursuit(w, p, dt, people, tools) {
  const chase = p.pursuit;
  if (!chase) return;
  // Nobody threatens an officer over a fine and still gets away with paying it.
  if (chase.traffic && (p.weapon || menacing(w, p))) delete chase.traffic;
  chase.site ??= location(p);
  trace(chase, p);
  const mine = w.cars.filter((c) => c.police === p.id);
  // Whoever lost the whole crew stays behind, and others are sent.
  for (const c of mine)
    if (!(c.cops > 0) && !onFoot(w, c).length) {
      // It stays there until nobody is around to see it go.
      Object.assign(c, { down: true, police: 'off', v: 0, braking: true, path: undefined });
      mourn(w, c);
      chase.radioAt = Math.max(chase.radioAt ?? 0, w.tick + replaceTicks);
    }
  const units = mine.filter((c) => c.police === p.id), there = units.filter((c) => !c.path);
  const walking = w.people.filter((n) => n.duty === p.id && !n.fall?.fatal);
  const more = canSend(w);
  if (!units.length && !walking.length && !more) {
    endPursuit(w, p);
    p.escapedAt = p.sweptAt = w.tick;
    return;
  }
  // Use the same pursuers as the distance meter. Backup still en route
  // doesn't block escape, and an empty scene has no distance to measure.
  const nearest = () => Math.min(...there.map((c) => dist(c, p)), ...walking.map((n) => dist(n, p)));
  if (chase.came && (there.length || walking.length) && nearest() >= chase.limit) {
    endPursuit(w, p);
    p.escapedAt = w.tick;
    return;
  }
  if (units.length < chase.want && more && w.tick >= (chase.radioAt ?? 0)) {
    const used = new Set(units.map((c) => c.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    const c = assign(w, p, chase.site, people, slot);
    chase.radioAt = w.tick + (c ? 45 : 60);
    if (c) units.push(c);
  }
  // Somebody has the suspect in sight and tells the others where.
  if (nearest() < 130) chase.site = location(p);
  const door = sheltered(p) && doorstep(p);
  const running = !door && !p.drone && !p.boat && Math.abs(p.v || 0) >= 4 && !w.cars.some((c) => c.driver === p.id || c.passenger === p.id);
  for (const c of units) {
    // Driving behind somebody who runs leads nowhere: stop and go after them.
    c.tail = running && !c.path && dist(c, p) < 15 ? (c.tail || 0) + 1 : 0;
    if (c.tail > 40) c.drop = true;
    else if (c.drop && !c.out && (!running || dist(c, p) > 32)) delete c.drop;
    if (!door || (c.near && dist(c.near, door) > 15)) delete c.near;
    if (c.path) approach(w, c, p, chase, people);
    else if (c.out || c.near || (door && dist(c, door) < 42)) Object.assign(c, { v: 0, braking: true });
    else if (door && dist(c, door) > 60) Object.assign(c, { path: wayThere(c, door), call: { x: door.x, z: door.z } });
    else pursue(w, c, door || p, chase, dt, people);
  }
  if (tools) shootBack(w, p, chase, there, people, tools.destroy, tools.inSight);
  const close = !!tools && patrol(w, p, chase, units.filter((c) => !c.path), people, tools);
  chase.active = units.length;
  chase.left = officersLeft(w);
  if (there.length) chase.nearest = Math.floor(nearest());
  else delete chase.nearest;
  if (w.tick % 15 === 0 || chase.eta === undefined) {
    const coming = units.filter((c) => c.path);
    chase.coming = coming.length;
    chase.eta = coming.length ? Math.ceil(Math.min(...coming.map(secondsAway))) : 0;
  }
  // Count once per suspect, even if several patrols surround them.
  const held =
    !p.fall && !p.grip &&
    // Whoever still hits or keeps the guard up has not given up.
    !resisting(w, p) &&
    !menacing(w, p) &&
    (!p.weapon || !tools) &&
    (p.drone || Math.abs(p.v) < arrestSpeed) &&
    !(p.floor === 'G' && river(p.x, p.z) && !bridge(p.x, p.z)) &&
    (close || units.some((c) => c.cops > 0 && !c.path && canReach(c, p)));
  chase.held = held ? (chase.held || 0) + 1 : 0;
  if (chase.traffic) {
    chase.window = held && close ? (chase.window || 0) + 1 : 0;
    return (chase.window >= ticketTicks || chase.held >= windowTicks) && 'fine';
  }
  // On the ground there is nothing to wait for. An officer without a car nearby
  // holds them for a moment.
  const caught = !!tools && pinned(w, p, tools) && (units.some((c) => !c.path && !c.down && !c.wreck) || w.tick - p.fall.tick > 45);
  // The room only streams cars nearby. Keep the larger map useful beyond it.
  chase.distant = units.filter((c) => dist(c, p) >= 440).map((c) => ({ id: c.id, x: c.x, z: c.z }));
  const taken = chase.taken && units.some((c) => !c.path && !c.down && !c.wreck);
  return caught || taken || chase.held >= arrestTicks;
}
