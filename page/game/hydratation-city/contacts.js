import { carried } from './pier.js';
import { climb, canLeap, footStep, stand } from './footing.js';
import { bodyTop } from './car-tops.js';
import { roofBlocks, roofUnder, upHigh } from './roofs.js';
import { together, visitStep, visit } from './addresses.js';
import { visitProps } from './roadside.js';
import { fell, snaps } from './thrown.js';
import { neighborhoodModels, isHeavy, resistance } from './drivetrain.js';
import { vehicles } from './dispatch.js';
import { houseStep } from './house-plan.js';
import { clamp, deckStep, elevated, floor, solid, PI, hitsBase, houseAt, onMedian, wade } from './world.js';
import { sea, shore, villas } from './shore.js';
import { low, onDeck } from './villa-plan.js';

// Metres, measured from the centre of each model. The same footprint is
// used when walking up to a parked car and when the car moves past someone.
export const radius = 0.34;
export const fallTicks = 72;
// Whoever fainted lies there for longer.
export const fallLasts = (fall) => fall.out ?? fallTicks;
// Somebody who will not get up again. The others step over them.
export const dead = (p) => !!p.fall?.fatal;
const dentSpeed = 6,
  fenceSpeed = 8,
  poleSpeed = 12,
  treeSpeed = 24; // m/s, a young tree
const sportLength = { lancer: 2.32, supra: 2.33, gtr: 2.4, rx7: 2.22 };
const sportWidth = { lancer: 0.96, supra: 0.97, gtr: 1.01, rx7: 0.94 };
export const halfLength = (c) =>
  c.type === 'plane'
    ? 3.15
    : c.type === 'trike'
      ? 1.6
      : isHeavy(c)
        ? 4.1
        : c.type === 'bike'
          ? 0.94
          : c.type === 'moto'
            ? 1.05
            : c.type === 'cybertruck'
              ? 2.82
              : c.type === 'hilux'
                ? 2.68
                : c.type === 'modely'
                  ? 2.46
                  : c.type === 'vezel'
                    ? 2.22
                    : (neighborhoodModels[c.type] ? neighborhoodModels[c.type].length / 2 : sportLength[c.type] ?? 2.39);
export const halfWidth = (c) =>
  c.type === 'plane' || c.type === 'trike'
    ? 0.83
    : isHeavy(c)
      ? 1.2
      : c.type === 'bike'
        ? 0.31
        : c.type === 'moto'
          ? 0.4
          : c.type === 'cybertruck' || c.type === 'hilux'
            ? 1.07
            : c.type === 'vezel'
              ? 0.96
              : (neighborhoodModels[c.type] ? neighborhoodModels[c.type].width / 2 + 0.045 : sportWidth[c.type] ?? 1.01);

// Project both vehicles onto the two axes of each footprint. Positive
// overlap on all four axes is required, even when driving in opposite lanes.
function overlap(c, o, x, z, y, heading) {
  const dx = o.x - x,
    dz = o.z - z;
  // A secured car is inside the truck footprint. During a transfer it
  // still blocks other vehicles, but can cross its own loading ramp.
  if ((c.carrier && (!c.onRamp || c.carrier === o.id)) || (o.carrier && (!o.onRamp || o.carrier === c.id)))
    return 0;
  const range = isHeavy(c) || isHeavy(o) ? 8.6 : 6.1;
  if (Math.abs(o.y - y) >= 2 || Math.abs(dx) > range || Math.abs(dz) > range) return 0;
  const C = Math.cos(heading),
    S = Math.sin(heading),
    U = Math.cos(o.a),
    V = Math.sin(o.a);
  const cos = Math.abs(C * U + S * V),
    sin = Math.abs(C * V - S * U);
  const l = halfLength(c),
    b = halfWidth(c),
    L = halfLength(o),
    B = halfWidth(o);
  return Math.min(
    l + L * cos + B * sin - Math.abs(dx * C + dz * S),
    b + B * cos + L * sin - Math.abs(dz * C - dx * S),
    L + l * cos + b * sin - Math.abs(dx * U + dz * V),
    B + b * cos + l * sin - Math.abs(dz * U - dx * V),
  );
}

export function vehiclesTouch(c, o, x = c.x, z = c.z, y = c.y) {
  return overlap(c, o, x, z, y, c.a) > 1e-8;
}

// Older saves can have overlapping bumpers. Allow movement out of an
// existing overlap, but never let a driver push farther through the other car.
export function vehicleBlocks(c, o, x, z, y, previousHeading) {
  const depth = overlap(c, o, x, z, y, c.a);
  return depth > 1e-8 && depth >= overlap(c, o, c.x, c.z, c.y, previousHeading);
}

export function blockedGround(c, x = c.x, z = c.z) {
  if (c.type !== 'moto' && !isHeavy(c))
    return solid(x, z, c.type === 'bike' ? 0.48 : 1, true) || vehicleHitsBase(c, x, z);
  const r = halfWidth(c),
    reach = halfLength(c) - r;
  const dx = reach * Math.cos(c.a),
    dz = reach * Math.sin(c.a);
  return solid(x, z, r, true) || solid(x + dx, z + dz, r, true) || solid(x - dx, z - dz, r, true);
}

// Resolve the nose and tail as well as the centre. Leave the upper
// road free even where it shares X/Z coordinates with a support.
export function vehicleHitsBase(c, x = c.x, z = c.z) {
  const r = halfWidth(c),
    reach = halfLength(c) - r;
  const dx = reach * Math.cos(c.a),
    dz = reach * Math.sin(c.a);
  return hitsBase(x, z, r, true) || hitsBase(x + dx, z + dz, r, true) || hitsBase(x - dx, z - dz, r, true);
}

export function walkers(w) {
  const seated = new Set();
  for (const craft of w.aircraft || []) for (const id of craft.crew) seated.add(id);
  for (const c of w.cars) {
    if (c.driver) seated.add(c.driver);
    if (c.passenger) seated.add(c.passenger);
  }
  return [
    ...w.people,
    ...Object.values(w.players).filter(
      (p) => p.online && !p.boat && !p.rescue && !carried(w, p) && !seated.has(p.id),
    ),
  ];
}

// Each occupied disc is tested separately, so someone lying down still
// blocks the lane and can be walked around while getting up.
export function occupied(person, test) {
  if (test(person.x, person.z)) return true;
  if (!person.fall) return false;
  const dx = 0.49 * Math.cos(person.fall.a),
    dz = 0.49 * Math.sin(person.fall.a);
  return (
    test(person.x + dx, person.z + dz) ||
    test(person.x + 2 * dx, person.z + 2 * dz) ||
    test(person.x + 3 * dx, person.z + 3 * dz)
  );
}

export function touchesCar(c, x, y, z) {
  const dx = x - c.x,
    dz = z - c.z;
  const range = isHeavy(c) ? 4.7 : 3.4;
  if (Math.abs(y - c.y) > 1.55 || Math.abs(dx) > range || Math.abs(dz) > range) return false;
  const cos = Math.cos(c.a),
    sin = Math.sin(c.a);
  const along = Math.max(0, Math.abs(dx * cos + dz * sin) - halfLength(c));
  const across = Math.max(0, Math.abs(dz * cos - dx * sin) - halfWidth(c));
  if (along * along + across * across >= radius * radius) return false;
  // Standing on the bodywork or jumping over it is not a contact.
  return y - c.y < 0.4 || y < bodyTop(c, dx * cos + dz * sin, halfLength(c)) - climb;
}

export function contact(c, people) {
  // Include all four discs of a fallen pedestrian (up to 1.47 m).
  const range = (isHeavy(c) ? 4.7 : 3.4) + 1.48;
  for (const p of people) {
    if (Math.abs(p.x - c.x) > range || Math.abs(p.z - c.z) > range) continue;
    if (occupied(p, (x, z) => touchesCar(c, x, p.y, z))) return p;
  }
}

// Officers go into the sea up to the knees, everybody else stays dry.
function shallow(p, x, z) {
  const y = p.officer ? wade(p, x, z) : undefined;
  return y > sea - 0.5 ? { id: 'G', y } : undefined;
}
export function clearStep(w, p, x, z, people) {
  const room = visit(p.floor);
  if (room) {
    const step = visitStep(room, p, x, z, radius, w.roomDoors);
    if (!step) return;
    for (const q of people) {
      if (q === p || dead(q) || Math.abs(q.y - step.y) > 1.55 || !together(room, visit(q.floor))) continue;
      if (occupied(q, (u, v) => Math.hypot(x - u, z - v) < 2 * radius)) return;
    }
    return step;
  }
  // Officers on a roof stay on it.
  if (upHigh(p)) {
    const y = roofUnder(x, z, p.y, climb);
    if (y < p.y - 0.6 || roofBlocks(p, x, z, p.y, radius)) return;
    for (const q of people)
      if (q !== p && !dead(q) && Math.abs(q.y - y) < 1.55 && Math.hypot(q.x - x, q.z - z) < 2 * radius) return;
    return { id: 'G', y };
  }
  // Up on an expressway, or on foot up one of its ramps.
  const up = elevated(p.floor) || ((p.officer || p.lot !== undefined) && p.floor === 'G') ? deckStep(p, x, z) : undefined;
  if (!up && elevated(p.floor)) return;
  const house = !up && w.houseInteriors && houseAt(x, z, radius, p.floor === 'H1' ? 2 : radius);
  let f = up ?? (house ? houseStep(house, p, x, z, radius, w.houseDoors?.[house.lot]) : floor(p, x, z, false) ?? shallow(p, x, z));
  if (
    !f ||
    (!house && !elevated(f.id) && solid(x, z, radius, false, p.officer && 'kerb', w)) ||
    (!w.doors && Math.abs(z + 18) <= 0.36 && Math.abs(x + 128) <= 2)
  )
    return;
  if (p.officer && !house && f.id === 'G' && onMedian(x, z)) f = { ...f, y: f.y + 0.23 };
  // Into the pool of a villa
  if (!house && f.id === 'G' && z < shore) f = { ...f, y: wade(p, x, z) ?? f.y };
  if (!house && f.id === 'G' && z > 4850) {
    const porch = villas.find((v) => onDeck(x - v.x, z - v.z));
    if (porch) f = { ...f, y: porch.y + low };
  }
  if (
    visitProps(
      x,
      z,
      (o) =>
        o.kind === 'timber' &&
        !w.broken?.[o.id] &&
        Math.abs(x - o.x) < o.dx + radius &&
        Math.abs(z - o.z) < o.r + radius,
    )
  )
    return;
  if (w.aircraft?.some((c) => !c.airborne && touchesCar(c, x, f.y, z))) return;
  for (const c of vehicles(w)) {
    if (Math.abs(c.x - x) <= 4.7 && Math.abs(c.z - z) <= 4.7 && touchesCar(c, x, f.y, z)) return;
  }
  for (const other of people) {
    // Nobody reaches farther than 2.15 m, not even lying down.
    if (Math.abs(other.x - x) > 2.2 || Math.abs(other.z - z) > 2.2) continue;
    if (p === other || dead(other) || Math.abs(other.y - f.y) > 1.55) continue;
    if (occupied(other, (u, v) => (x - u) ** 2 + (z - v) ** 2 < (2 * radius) ** 2)) return;
  }
  return f;
}

export function walk(w, p, dx, dz, people, step = 1 / 30) {
  const climbs = canLeap(w, p);
  const attempt = (x, z) => {
    const f = climbs ? footStep(w, p, x, z, people) : clearStep(w, p, x, z, people);
    if (!f) return false;
    p.x = x;
    p.z = z;
    p.floor = f.id;
    if (climbs) stand(w, p, f, step);
    else p.y = f.y;
    return true;
  };
  // Slide along the unblocked axis when approaching a wall or another person diagonally.
  return (
    attempt(p.x + dx, p.z + dz) ||
    (Math.abs(dx) > 1e-6 && Math.abs(dz) > 1e-6 && (attempt(p.x + dx, p.z) || attempt(p.x, p.z + dz)))
  );
}

export function knockDown(w, c, p, people) {
  if (p.fall || Math.abs(c.v) < 1.6) return;
  const forward = c.a + (c.v < 0 ? PI : 0);
  let a = forward;
  for (const turn of [0, PI / 4, -PI / 4, PI / 2, -PI / 2]) {
    const angle = forward + turn;
    if (
      [0.49, 0.98, 1.47].every((d) =>
        clearStep(w, p, p.x + d * Math.cos(angle), p.z + d * Math.sin(angle), people),
      )
    ) {
      a = angle;
      break;
    }
  }
  p.fall = { tick: w.tick, a };
  p.v = 0;
  if (p.drone) p.drone = null;
}

const approachMargin = 0.13;
const brakingGrip = (rain) => 1 - 0.27 * rain;
const yieldLimit = (gap, grip) => Math.sqrt(2 * 4.7 * grip * Math.max(0, gap - 0.95));

// Walkers cross along X. Wait just outside the driver's approach margin
// when a vehicle occupies the crossing or is too close to stop.
export function crossingTarget(w, p, direction, stride, target) {
  for (const c of vehicles(w)) {
    const across = (c.x - p.x) * direction;
    if (across <= 0 || Math.abs(c.y - p.y) > 1.55) continue;
    const reach = halfWidth(c) + radius;
    if (across - stride >= reach + approachMargin) continue;
    const dz = Math.sin(c.a);
    if (Math.abs(dz) < 0.999) continue;
    const length = halfLength(c) + radius;
    const along = (p.z - c.z) * dz;
    if (along < -length) continue;
    if (across >= reach + approachMargin) {
      if (along < length || c.v > yieldLimit(along - length, brakingGrip(w.rain))) return;
    }
    // A walker already on the rounded corner must clear the bumper
    // before returning to their usual path, even in a saved queue.
    if (across <= reach && along > halfLength(c) && (target - c.z) * dz < length)
      return c.z + dz * (length + 0.05);
  }
  return target;
}

// Aim to stop short of the pedestrian with comfortable braking. Brake
// harder if the remaining stopping distance is short, but never erase
// the car's momentum simply because a walker stepped into the lane.
export function yieldingSpeed(c, people, desired, dt, rain) {
  const dx = Math.cos(c.a),
    dz = Math.sin(c.a);
  let gap = Infinity;
  for (const p of people) {
    if (Math.abs(c.y - p.y) > 1.55) continue;
    occupied(p, (x, z) => {
      const forward = (x - c.x) * dx + (z - c.z) * dz;
      if (forward <= 0) return false;
      const ahead = forward - halfLength(c) - radius;
      // Keep the approach buffer ahead of the bumper. Alongside the body
      // a walker cannot step into the lane until the vehicle has passed.
      const across = Math.abs((x - c.x) * dz - (z - c.z) * dx);
      if (across < halfWidth(c) + radius + (ahead > 0 ? approachMargin : 0)) gap = Math.min(gap, ahead);
      return false;
    });
  }
  if (!Number.isFinite(gap)) return desired;
  const grip = brakingGrip(rain);
  const target = yieldLimit(gap, grip);
  return clamp(Math.max(c.v - 8.4 * grip * dt, target), 0, desired);
}

// Test the oriented body against round trunks and shafts, or against
// each panel on all four separating axes. The substeps in move() are
// shorter than the narrowest vehicle even at expressway speeds.
export function roadsideHits(w, c, x = c.x, z = c.z, floor = c.floor) {
  const hits = [];
  visitProps(x, z, (o) => {
    if (reaches(w, c, o, x, z, floor)) hits.push(o);
  });
  return hits;
}
// The same test for a vehicle that has already gathered what is around it.
export const propsTouching = (w, c, near) => near.filter((o) => reaches(w, c, o, c.x, c.z, c.floor));
function reaches(w, c, o, x, z, floor) {
  if ((o.floor || 'G') !== (floor === 'R' ? 'G' : floor) || w.broken?.[o.id]) return false;
  const C = Math.cos(c.a),
    S = Math.sin(c.a),
    u = Math.abs(C),
    v = Math.abs(S);
  const l = halfLength(c),
    b = halfWidth(c);
  const X = o.x - x,
    Z = o.z - z;
  const along = X * C + Z * S,
    side = Z * C - X * S;
  if (!o.dx && !o.dz)
    return Math.max(0, Math.abs(along) - l) ** 2 + Math.max(0, Math.abs(side) - b) ** 2 <= o.r ** 2;
  const width = o.dx + o.r,
    depth = o.dz + o.r;
  return (
    Math.abs(X) <= l * u + b * v + width &&
    Math.abs(Z) <= l * v + b * u + depth &&
    Math.abs(along) <= l + width * u + depth * v &&
    Math.abs(side) <= b + width * v + depth * u
  );
}

// Take a post or a panel down. A hard hit tears it off its base instead of
// pushing it over.
export function knock(w, o, angle, strength) {
  const a = o.dx ? (Math.sign(Math.sin(angle)) * PI) / 2 : o.dz ? (Math.cos(angle) > 0 ? 0 : PI) : angle;
  if (strength > 20) fell(w, o, angle, strength);
  else (w.broken ??= {})[o.id] = { tick: w.tick, a };
  return true;
}
export function strike(w, c, hits, speed = Math.abs(c.v)) {
  const end = c.v < 0 ? -1 : 1;
  // Holding the accelerator against a post must not accumulate damage.
  if (speed < 1) return;
  const angle = c.a + (end < 0 ? PI : 0);
  const two = c.type === 'bike' || c.type === 'moto';
  c.impact = { tick: w.tick, speed, metal: hits.some((o) => o.kind !== 'tree' && o.kind !== 'timber') };
  if (speed < dentSpeed) return;
  let offset = 0,
    force = 0;
  for (const o of hits) {
    const fence = o.dx || o.dz;
    // Only the component normal to a panel pushes it over.
    const normal = fence ? Math.abs(o.dx ? Math.sin(angle) : Math.cos(angle)) : 1;
    const strength = Math.min(speed, Math.abs(c.v) * normal);
    const limit = o.kind === 'tree' ? (snaps(o) ? treeSpeed : Infinity) : fence ? fenceSpeed : poleSpeed;
    if (!two && !o.rigid && strength >= limit) knock(w, o, angle, strength);
    const load = speed * (fence ? 0.84 : o.kind === 'tree' ? 1.3 : 1);
    if (load > force) {
      force = load;
      const X = c.x + end * halfLength(c) * Math.cos(c.a),
        Z = c.z + end * halfLength(c) * Math.sin(c.a);
      const dx = o.x - X,
        dz = o.z - Z;
      offset = clamp(
        (dz - clamp(dz, -(o.dz || 0), o.dz || 0)) * Math.cos(c.a) -
          (dx - clamp(dx, -(o.dx || 0), o.dx || 0)) * Math.sin(c.a),
        -0.88,
        0.88,
      );
    }
  }
  dent(c, force, end, offset);
}

export const impactDamage = (c, amount) =>
  c.type === 'bike' || c.type === 'moto' ? amount : amount / (3 * resistance(c));

export function dent(c, force, end, offset) {
  const damage = impactDamage(c, clamp((force - 4) / 67, 0, 0.95));
  c.damage = clamp(c.damage + damage, 0, 1);
  if (c.type !== 'bike' && c.type !== 'moto' && damage > 0) {
    const key = end > 0 ? 'front' : 'rear';
    const dents = (c.dents ??= {});
    const old = dents[key];
    const depth = clamp((old?.depth || 0) + damage * 1.65, 0, 1);
    dents[key] = { depth, offset: old && old.depth > damage * 1.65 ? old.offset : offset };
  }
}

// At first contact the blocked directions form a half-circle. Bisect
// its two edges to get the inward normal, including on curved posts and
// rotated bumpers. Only probe the obstacle we actually touched.
// The bumpers of a car touch walls as well. One that already overlaps, as in
// an older save, can still drive out.
export function bumperTouches(c, x, z, from = c) {
  if (c.type === 'bike' || isHeavy(c)) return false;
  const r = halfWidth(c), reach = halfLength(c) - r;
  return [-reach, reach].some(
    (d) =>
      solid(x + d * Math.cos(c.a), z + d * Math.sin(c.a), r, true) &&
      !(from && solid(from.x + d * Math.cos(from.a), from.z + d * Math.sin(from.a), r, true)),
  );
}
export function contactAngle(c, incoming, blocked) {
  function edge(sign) {
    let lo = 0,
      hi = PI;
    for (let i = 0; i < 11; i++) {
      const mid = (lo + hi) / 2;
      const a = incoming + sign * mid;
      if (blocked(c.x + 0.004 * Math.cos(a), c.z + 0.004 * Math.sin(a))) lo = mid;
      else hi = mid;
    }
    return (sign * (lo + hi)) / 2;
  }
  return incoming + (edge(1) + edge(-1)) / 2;
}
