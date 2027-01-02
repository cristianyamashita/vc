// Where a car stops that was sent home while another one stands on its place: anywhere
// in the garden in front of the house, parallel to the street, with room to open a door.
// It looks for the place and for the way there at once, over the kerb if it has to, with
// the bends the car can drive. pilot.js drives it, for the autopilot and for Noa.
// No Three.js and no DOM here.
import { halfLength, halfWidth, radius, vehiclesTouch } from './contacts.js';
import { roadWidth } from './districts.js';
import { vehicles } from './dispatch.js';
import { size as garageSize } from './garage-plan.js';
import { drivingSpecs } from './handling.js';
import { half as manorHalf } from './manor-plan.js';
import { visitProps } from './roadside.js';
import { buildings, dist, height, PI, solid } from './world.js';

const { abs, cos, sin, hypot, max, min, round } = Math;
const pavement = 5; // between a street and the gardens
const box = (x, z, w, d) => ({ x, z, w, d });
const within = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;

// ---------------------------------------------------------------------- Gardens
// `bay`: the place of the car. `drive`: from there to the street, to be kept clear.
// `lawn`: where a car may stand. `ground`: what belongs to the house and may be driven
// on. `walk`: the way to the front door. `beds`: flowers.
function lot(b) {
  const { x, z } = b, kerb = b.streetZ - 8;
  return {
    b, x, facing: 1, street: b.streetZ,
    bay: { x: x + 13, z, streetZ: b.streetZ },
    drive: box(x + 13, (z + 5.4 + kerb) / 2, 7.2, kerb - z - 5.4),
    lawn: box(x, z + 15.55, 18.6, 10.5),
    ground: box(x + 3.7, z + 10, 26.4, 32),
    walk: box(x + 4, z + 13.5, 2.4, 13),
    beds: [box(x - 3.04, z + 9.06, 9.45, 1.58)],
  };
}
function villa(b) {
  const { garage: g, facing } = b, street = b.street ?? round((b.z + facing * 50) / 200) * 200;
  if (!g) return;
  const from = manorHalf.z + 1.5, to = abs(street - b.z) - roadWidth(true, street, b.x) - pavement - 0.2;
  return {
    b, x: b.x, facing, street,
    bay: { x: g.x, z: g.spot.z, streetZ: street },
    drive: g.drive,
    lawn: box(b.x, b.z + (facing * (from + to)) / 2, 50, to - from),
    ground: box(b.x, b.z + (facing * (from + to)) / 2, 54, to - from + 4 + garageSize.d),
    walk: b.walk,
    beds: [-1, 1].map((side) => box(b.x + side * b.w * 0.27, b.z + facing * (b.d / 2 + 4), b.w * 0.38 + 1.2, 2.2)),
  };
}
// The garden of the home somebody is sent to, whatever point of it was chosen: the bay,
// the front door or the house. A flat has none.
export function homeYard(d) {
  if (!d?.garage && !['home', 'mansion'].includes(d?.place)) return;
  const b = (d.garage && buildings.find((o) => o.garage && dist(d, o.garage.spot) < 3)) ||
    buildings.find((o) => o.lot != null ? abs(d.x - o.x - 6.5) < 7.5 && abs(d.z - o.z) < 12 : o.manor && abs(d.x - o.x) < 16 && abs(d.z - o.z) < 16);
  return b && (b.manor ? villa(b) : lot({ ...b, streetZ: round(b.z / 200) * 200 }));
}

const still = (o) => abs(o.v || 0) < 0.3;
// Whether somebody stands in the bay, or on the way in from the street.
export function bayTaken(w, c, { bay, street, facing }) {
  const others = vehicles(w).filter((o) => o.id !== c.id && still(o) && abs(o.x - bay.x) < 8 && abs(o.z - bay.z) < 70);
  if (!others.length) return false;
  const end = (street - bay.z) * facing - 11, q = { ...c, x: bay.x, a: (-facing * PI) / 2, y: height(bay.x, bay.z) };
  for (let v = 0; v < end; v += 1.5) {
    const z = bay.z + facing * v;
    if (others.some((o) => vehiclesTouch({ ...q, y: o.y }, o, bay.x, z))) return true;
  }
  return false;
}

// ----------------------------------------------------------------------- Places
// Two boxes on the ground, each with its heading, its half length and half width.
function overlap(p, l, b, o, L, B) {
  const dx = o.x - p.x, dz = o.z - p.z, C = cos(p.a), S = sin(p.a), U = cos(o.a), V = sin(o.a);
  const c = abs(C * U + S * V), s = abs(C * V - S * U);
  return abs(dx * C + dz * S) < l + L * c + B * s && abs(dz * C - dx * S) < b + B * c + L * s &&
    abs(dx * U + dz * V) < L + l * c + b * s && abs(dz * U - dx * V) < B + b * c + l * s;
}
const onto = (p, l, b, o) => overlap(p, l, b, { x: o.x, z: o.z, a: 0 }, o.w / 2, o.d / 2);

// What stands around the house now. Solid ground is asked for again and again at the
// same points, so it remembers the answers.
function survey(w, c, yard, people) {
  const l = halfLength(c), b = halfWidth(c), middle = { x: yard.x, z: yard.lawn.z };
  const cars = vehicles(w).filter((o) => o.id !== c.id && still(o) && dist(o, middle) < 65);
  const persons = people ? people.filter((o) => dist(o, middle) < 65) : [];
  const props = new Set(), known = new Map();
  for (let x = yard.x - 45; x <= yard.x + 45; x += 9)
    for (let z = middle.z - 36; z <= middle.z + 36; z += 9) visitProps(x, z, (o) => void props.add(o));
  const near = [...props].filter((o) => (o.floor || 'G') === 'G' && !w.broken?.[o.id]);
  const hits = (p, o, air) => {
    if (o.dx || o.dz) return overlap(p, l + air, b + air, { x: o.x, z: o.z, a: 0 }, (o.dx || 0) + o.r, (o.dz || 0) + o.r);
    const x = o.x - p.x, z = o.z - p.z, C = cos(p.a), S = sin(p.a);
    return hypot(max(0, abs(x * C + z * S) - l), max(0, abs(z * C - x * S) - b)) < o.r + air;
  };
  const firm = (x, z, r) => {
    const i = round(x * 5), j = round(z * 5), key = i * 1e6 + j + r * 1e13;
    if (!known.has(key)) known.set(key, solid(i / 5, j / 5, r, true));
    return known.get(key);
  };
  // Room for the body with this much air around it
  const clear = (p, air) => {
    const C = cos(p.a), S = sin(p.a), r = b + air;
    for (const d of [0, l - b, b - l]) if (firm(p.x + d * C, p.z + d * S, r)) return false;
    if (cars.some((o) => overlap(p, l + air, b + air, o, halfLength(o), halfWidth(o)))) return false;
    if (persons.some((o) => overlap(p, l + air, b + air, { ...o, a: 0 }, radius, radius))) return false;
    if (near.some((o) => hits(p, o, air)) || yard.beds.some((o) => onto(p, l, b, o))) return false;
    return abs(height(p.x + C, p.z + S) - height(p.x, p.z)) < 0.4;
  };
  // Enough for somebody to get out on this side
  const door = (p, side) => {
    const x = p.x - 2.4 * side * sin(p.a), z = p.z + 2.4 * side * cos(p.a), q = { x, z, a: 0 };
    return !solid(x, z, radius + 0.05, false) && !cars.some((o) => overlap(q, radius + 0.1, radius + 0.1, o, halfLength(o), halfWidth(o))) &&
      !near.some((o) => hypot(max(0, abs(o.x - x) - (o.dx || 0)), max(0, abs(o.z - z) - (o.dz || 0))) < o.r + radius + 0.05);
  };
  return { l, b, clear, door };
}

// How good a place is, in metres somebody would drive on for a better one. None at all
// for one that sticks out of the garden or cannot be left on foot.
function rate(yard, { l, b, clear, door }, p) {
  const { lawn, drive, walk, facing } = yard, along = abs(cos(p.a)) > 0.7;
  const u = along ? l : b, v = along ? b : l;
  if (abs(p.x - lawn.x) > lawn.w / 2 - u && !onto(p, l, b, drive)) return;
  if (abs(p.z - lawn.z) > lawn.d / 2 - v) return;
  if (!clear(p, 0.45)) return;
  const doors = door(p, 1) + door(p, -1);
  if (!doors) return;
  const slope = abs(height(p.x - sin(p.a), p.z + cos(p.a)) - height(p.x + sin(p.a), p.z - cos(p.a)));
  if (slope > 0.6) return;
  // Next to the house, so that others still find room towards the street.
  const out = (p.z - lawn.z) * facing + lawn.d / 2 - v;
  return 0.35 * out + (along ? 0 : 5) + (doors < 2 ? 4 : 0) + 12 * slope +
    (onto(p, l, b + 0.3, walk) ? 9 : 0) + (onto(p, l, b + 0.3, drive) ? 60 : 0);
}

// ------------------------------------------------------------------------- Ways
const notches = 6, turn = PI / 2 / notches; // of the heading, on a quarter turn
const cell = 0.7, budget = 24000, slice = 150;
export const spacing = 0.3; // metres between two points of a way

// From `from`, a pose of the middle of the car, to a place in the garden. A way is a list
// of `legs` for the rear axle, each driven forwards or backwards (`dir`). It takes many
// steps, and pauses after each `slice` of them to let a frame go by. Backing up is only
// for where nothing else works.
export function* gardenWay(w, c, yard, from, people) {
  return (yield* search(w, c, yard, from, people, false)) ?? (yield* search(w, c, yard, from, people, true));
}
function* search(w, c, yard, from, people, backing) {
  const { wheelbase } = drivingSpecs(c), axle = wheelbase / 2, bend = max(5.4, wheelbase * 1.9), step = bend * turn;
  const site = survey(w, c, yard, people), { l, b, clear } = site, { lawn, ground, drive, walk, facing, street } = yard;
  const rough = roadWidth(true, street, yard.x);
  const middle = (n) => ({ x: n.x + axle * cos(n.a), z: n.z + axle * sin(n.a), a: n.a });
  // On its own land, on the drive or out on the street and the pavement in front
  const allowed = (p) => {
    const out = (street - p.z) * facing;
    if (out < -rough || abs(p.x - yard.x) > 48) return false;
    const u = l * abs(cos(p.a)) + b * abs(sin(p.a)), v = l * abs(sin(p.a)) + b * abs(cos(p.a));
    if (out > rough + pavement + v) return abs(p.x - ground.x) < ground.w / 2 - u + 0.3 && abs(p.z - ground.z) < ground.d / 2 - v + 0.3;
    return out < rough + pavement - v || abs(p.x - ground.x) < ground.w / 2 - u + 0.3;
  };
  // Over the kerb only where there is no other way, and not over the path to the door
  const effort = (p) => {
    if (within(drive, p.x, p.z)) return 1;
    const out = (street - p.z) * facing;
    return out > rough - 1 && out < rough + pavement ? 1.9 : within(walk, p.x, p.z, 0.6) ? 1.4 : 1.1;
  };
  // The places that are free, to know which way to look first
  const places = [];
  for (const a of [0, PI / 2])
    for (let x = lawn.x - lawn.w / 2 + b; x <= lawn.x + lawn.w / 2 - b; x += 1.2) {
      for (let z = lawn.z - lawn.d / 2 + b; z <= lawn.z + lawn.d / 2 - b; z += 1.2) {
        const cost = rate(yard, site, { x, z, a });
        if (cost !== undefined) places.push({ x, z, cost });
      }
      yield;
    }
  if (!places.length) return;
  const guess = (p) => {
    let best = Infinity;
    for (const o of places) best = min(best, o.cost + 1.25 * hypot(o.x - p.x, o.z - p.z));
    return best;
  };
  const open = [], done = new Map();
  const add = (n) => {
    let i = open.push(n) - 1;
    while (i) {
      const up = (i - 1) >> 1;
      if (open[up].f <= n.f) break;
      open[i] = open[up];
      i = up;
    }
    open[i] = n;
  };
  const take = () => {
    const top = open[0], n = open.pop(), size = open.length;
    if (!size) return top;
    let i = 0;
    for (;;) {
      let k = 2 * i + 1;
      if (k >= size) break;
      if (k + 1 < size && open[k + 1].f < open[k].f) k++;
      if (open[k].f >= n.f) break;
      open[i] = open[k];
      i = k;
    }
    open[i] = n;
    return top;
  };
  const root = { x: from.x - axle * cos(from.a), z: from.z - axle * sin(from.a), a: from.a, k: 0, dir: 0, g: 0 };
  add({ ...root, f: guess(from) });
  let steps = 0;
  while (open.length && steps < budget) {
    const n = take();
    if (n.goal) return trace(n.goal, step);
    const key = `${round(n.x / cell)},${round(n.z / cell)},${round(n.a / turn)},${n.dir}`;
    if (done.get(key) <= n.g) continue;
    done.set(key, n.g);
    const here = middle(n), straight = abs(sin(2 * n.a)) < 0.12;
    // Straight wheels and in line with the house
    if (straight && !n.k) {
      const cost = rate(yard, site, here);
      if (cost !== undefined) add({ goal: n, f: n.g + cost });
    }
    for (const dir of backing ? [1, -1] : [1])
      for (const k of [0, 1, -1]) {
        if (++steps % slice === 0) yield;
        const next = drove(n, dir * step, k / bend), p = middle(next);
        // Out of a tight corner it may be closer to something than on the way.
        const air = dist(n, root) > 2 ? 0.3 : 0.05;
        if (!allowed(p) || !clear(p, air) || !clear(middle(drove(n, (dir * step) / 2, k / bend)), air)) continue;
        const g = n.g + step * effort(p) * (dir < 0 ? 1.7 : 1) + 0.4 * abs(k - n.k) + 0.15 * abs(k) + (n.dir && n.dir !== dir ? 5 : 0);
        add({ ...next, k, dir, g, f: g + guess(p), prev: n });
      }
  }
}
// Along an arc from a pose of the rear axle, backwards with a negative length
function drove(n, length, curve) {
  const a = n.a + length * curve, mean = (n.a + a) / 2, chord = curve ? (2 * sin((length * curve) / 2)) / curve : length;
  return { x: n.x + chord * cos(mean), z: n.z + chord * sin(mean), a };
}
function trace(goal, step) {
  const nodes = [];
  for (let n = goal; n.prev; n = n.prev) nodes.unshift(n);
  const legs = [], count = Math.ceil(step / spacing);
  for (const n of nodes) {
    if (legs.at(-1)?.dir !== n.dir) legs.push({ dir: n.dir, points: [{ x: n.prev.x, z: n.prev.z, a: n.prev.a }] });
    const curve = (n.a - n.prev.a) / (n.dir * step);
    for (let i = 1; i <= count; i++) legs.at(-1).points.push(drove(n.prev, (n.dir * step * i) / count, curve));
  }
  // Metres left at each point
  let left = 0;
  for (const leg of legs.toReversed())
    for (let i = leg.points.length - 1; i >= 0; i--) {
      if (i < leg.points.length - 1) left += dist(leg.points[i], leg.points[i + 1]);
      leg.points[i].left = left;
    }
  const { x, z, a } = goal;
  return { legs, end: { x, z, a }, length: left };
}
