// What happens after a crash that is too hard to drive away from. The vehicle
// becomes a rigid body: it leaves the ground, passes over or beside what it hit,
// rolls, bounces and slides until it comes to rest. Whatever is light enough is
// thrown as well. No Three.js here, the room server runs it too.
//
// `c.wreck` holds the state, so that a save or a room carries on with it:
// q is the orientation as [x, y, z, w], v and w are the velocities in m/s and
// rad/s, and `rest` is the tick when it stopped. c.x and c.z follow the centre
// of mass and c.y stays `massHeight` below it. Wrecks without q are from older
// saves or from a rocket and never move.
import { roof } from './car-tops.js';
import { halfLength, halfWidth, impactDamage, knockDown, propsTouching, touchesCar } from './contacts.js';
import { axleLayout, bodyType, isCar, isHeavy, isSport, neighborhoodModels, vehicleHash } from './drivetrain.js';
import { vehicles } from './dispatch.js';
import { barrierContact } from './handling.js';
import { lanePose } from './lanes.js';
import { travelHeading } from './motion.js';
import { visitProps } from './roadside.js';
import { onPier } from './pier.js';
import { isleAt, shore } from './shore.js';
import { fell, pieceMass, pieceTop, rooted } from './thrown.js';
import { bridge, clamp, height, nearby, PI, river, smooth, solid, waterLevel } from './world.js';

export const severeSpeed = 200 / 3.6;
const dt = 1 / 30,
  steps = 8,
  gravity = 9.81,
  // Everything has stopped after this many ticks, wherever it is.
  longest = 260,
  railTop = 0.85;

export function bodyMass(c) {
  if (isHeavy(c)) return c.type === 'bus' ? 12 : 8;
  if (c.type === 'moto') return 0.22;
  if (c.type === 'bike') return 0.03;
  if (c.type === 'cybertruck') return 2.9;
  if (neighborhoodModels[c.type]?.mass) return neighborhoodModels[c.type].mass;
  if (bodyType(c) === 'suv' || c.type === 'hilux' || c.type === 'modely') return 2.1;
  return isSport(c.type) ? 1.35 : 1.65;
}

const two = (c) => c.type === 'moto' || c.type === 'bike';
export const massHeight = (c) => (two(c) ? 0.48 : (axleLayout(c)?.height ?? 0.55));

// Vectors are arrays of three. World axes are x, y up and z. Those of a vehicle
// are forward, up and right.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const scale = (a, k) => a.map((n) => n * k);
const length = (a) => Math.hypot(a[0], a[1], a[2]);
const round = (a, k) => a.map((n) => Math.round(n * k) / k);

function matrix([x, y, z, w]) {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}
const turn = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const back = (m, v) => [
  m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
  m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
  m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
];
export const upright = (a) => [0, Math.sin(-a / 2), 0, Math.cos(a / 2)];
// Rotate q by the angular velocity w during some seconds.
export function spin([x, y, z, w], [a, b, c], seconds) {
  const h = seconds / 2;
  const q = [
    x + h * (a * w + b * z - c * y),
    y + h * (b * w + c * x - a * z),
    z + h * (c * w + a * y - b * x),
    w - h * (a * x + b * y + c * z),
  ];
  const n = Math.hypot(...q);
  return q.map((v) => v / n);
}

// The points of the body that can touch something, relative to the centre of
// mass, and its resistance to rotation. The roof follows the drawn model.
const shapes = new Map();
function shape(c) {
  const id = bodyType(c) + (c.sedan ? '' : c.type);
  if (shapes.has(id)) return shapes.get(id);
  const L = halfLength(c), W = halfWidth(c) - (two(c) ? 0 : 0.06), H = massHeight(c), top = roof(c, -0.1 * L, L);
  const points = [];
  const pair = (x, y, z, wheel = false) => {
    for (const s of [-1, 1]) points.push({ at: [x * L, y - H, s * z * W], wheel });
  };
  // Two wheels in a line do not hold it up.
  for (const x of [-0.6, 0.6]) pair(x, 0, two(c) ? 0.12 : 0.92, true);
  if (two(c)) for (const x of [-0.8, 0.3]) pair(x, 0.95, 1);
  else {
    for (const x of [-1, 1]) {
      pair(x * 0.96, 0.24, 0.84);
      pair(x, 0.55, 0.86);
      pair(x * 0.8, roof(c, 0.8 * x * L, L) - 0.03, 0.74);
      pair(x * 0.5, 0.7, 1);
    }
    for (const x of [-0.32, -0.1, 0.12]) pair(x, roof(c, x * L, L), 0.64);
  }
  const size = [1.9 * L, top, 2 * W].map((v) => v * v);
  const made = {
    L, W, H, top, points,
    inertia: [(size[1] + size[2]) / 10, (size[0] + size[2]) / 12, (size[0] + size[1]) / 12],
  };
  shapes.set(id, made);
  return made;
}

const heading = (m, a) => (Math.hypot(m[0][0], m[2][0]) > 0.35 ? Math.atan2(m[2][0], m[0][0]) : a);
const wet = (x, z) => (river(x, z) && !bridge(x, z)) || (z >= shore && !isleAt(x, z) && !onPier(x, z));

// The highest thing to land on that is not above the given height.
function ground(x, z, y) {
  if (wet(x, z)) return { y: waterLevel(x, z) - 3.4, id: 'G', water: true };
  const best = { y: height(x, z), id: 'G' };
  for (const d of nearby(x, z))
    if (d.id === 'R') best.id = best.id === 'G' ? 'R' : best.id;
    else if (d.y > best.y && y > d.y - 0.9) Object.assign(best, { y: d.y, id: d.id });
  return best;
}

function body(c) {
  const k = c.wreck, s = shape(c);
  const m = matrix(k.q);
  return { c, k, s, m, q: k.q, p: [c.x, c.y + s.H, c.z], v: k.v, w: k.w };
}
// Change of velocity from an impulse, in m/s for a body of mass 1.
function push(b, r, j) {
  b.v = add(b.v, j);
  const local = back(b.m, cross(r, j));
  b.w = add(b.w, turn(b.m, [local[0] / b.s.inertia[0], local[1] / b.s.inertia[1], local[2] / b.s.inertia[2]]));
}
// How easily a point gives way in a direction.
function give(b, r, n) {
  const t = cross(r, n), local = back(b.m, t);
  const i = b.s.inertia;
  return 1 + local[0] ** 2 / i[0] + local[1] ** 2 / i[1] + local[2] ** 2 / i[2];
}
const speedAt = (b, r) => add(b.v, cross(b.w, r));

// A contact with something that does not move. Returns the speed it stopped.
function touch(b, r, n, bounce, rub, other = null, share = 1) {
  const u = other ? add(speedAt(b, r), other.speed, -1) : speedAt(b, r);
  const vn = dot(u, n);
  if (vn >= 0) return 0;
  const e = vn < -1.2 ? bounce : 0;
  const j = (-(1 + e) * vn * share) / give(b, r, n);
  let impulse = scale(n, j);
  const slide = add(u, n, -vn), v = length(slide);
  if (v > 0.01) {
    const t = scale(slide, -1 / v);
    impulse = add(impulse, t, Math.min(rub * j, (v * share) / give(b, r, t)));
  }
  push(b, r, impulse);
  other?.answer(impulse);
  return -vn;
}

function integrate(b, h) {
  // Keep the angular momentum, not the axis: a body that is not a ball wobbles.
  const i = b.s.inertia, local = back(b.m, b.w);
  const momentum = turn(b.m, [local[0] * i[0], local[1] * i[1], local[2] * i[2]]);
  b.q = spin(b.q, b.w, h);
  b.m = matrix(b.q);
  const l = back(b.m, momentum);
  b.w = turn(b.m, [l[0] / i[0], l[1] / i[1], l[2] / i[2]]);
  const rate = length(b.w);
  if (rate > 11) b.w = scale(b.w, 11 / rate);
  b.p = add(b.p, b.v, h);
}
const lowest = (b) => Math.min(...b.s.points.map(({ at }) => dot(b.m[1], at)));
const place = (b, a = heading(b.m, b.c.a)) => ({ ...b.c, x: b.p[0], y: b.p[1] - b.s.H, z: b.p[2], a });

function land(b, h, hit) {
  const base = ground(b.p[0], b.p[2], b.p[1] - 0.2);
  const m = b.m, down = [], flipped = m[1][1] < -0.25;
  let sunk = 0, wall = 0;
  for (const point of b.s.points) {
    const r = turn(m, point.at), x = b.p[0] + r[0], y = b.p[1] + r[1], z = b.p[2] + r[2];
    // Only the points near the ground need the exact height below them.
    if (y > base.y + 1.6) continue;
    const under = base.water ? base : ground(x, z, Math.max(y, b.p[1] - 1));
    const depth = under.y - y;
    if (depth <= 0) continue;
    if (depth > 0.55) wall = Math.max(wall, depth);
    else down.push({ r, wheel: point.wheel && m[1][1] > 0.5 });
    sunk = Math.max(sunk, Math.min(depth, 0.55));
  }
  if (wall) {
    // The side of an embankment or of a quay, not a floor.
    for (const i of [0, 2]) {
      b.p[i] -= b.v[i] * h * 1.5;
      b.v[i] *= -0.25;
    }
  }
  if (!down.length) return base;
  let n = [0, 1, 0];
  if ((base.id === 'G' || base.id === 'R') && !base.water) {
    const [x, , z] = b.p;
    n = [height(x - 1, z) - height(x + 1, z), 2, height(x, z - 1) - height(x, z + 1)];
    n = scale(n, 1 / length(n));
  }
  let force = 0;
  for (let pass = 0; pass < 2; pass++)
    for (const { r, wheel } of down) {
      let rub = 0.62;
      if (wheel) {
        // Tyres still roll a little along the car, but bite across it.
        const u = speedAt(b, r), along = Math.abs(m[0][0] * u[0] + m[2][0] * u[2]);
        rub = 0.34 + 0.6 * (1 - along / (Math.hypot(u[0], u[2]) || 1));
      }
      const stopped = touch(b, r, n, 0.2, rub);
      force = Math.max(force, stopped);
      if (stopped > hit.force) Object.assign(hit, { force: stopped, at: add(b.p, r) });
    }
  b.p[1] += Math.max(0, sunk - 0.004) * 0.45;
  if (flipped && force > 2.5) hit.roof = Math.max(hit.roof || 0, force);
  // Bodywork folds and drags. Each hard landing takes a share of the energy, and
  // a slow wreck settles instead of rocking.
  const fold = force > 1.5 ? Math.min(0.15, force * 0.022) : 0;
  b.w = scale(b.w, Math.exp(-(length(b.v) < 2.5 ? 3.2 : 0.5) * h) * (1 - fold));
  b.v = scale(b.v, Math.exp(-0.3 * h) * (1 - fold));
  return base;
}

// Vertical faces: buildings, tunnels, piers and the edge of the world. Three
// discs along the car find them and the ring around each one finds the normal.
function walls(b, before, hit) {
  const { m, s } = b, low = b.p[1] + lowest(b) - ground(b.p[0], b.p[2], b.p[1]).y;
  const over = low > 0.7;
  const flat = Math.hypot(m[0][0], m[2][0]);
  for (const along of [0, 1, -1]) {
    const r = [m[0][0], 0, m[2][0]].map((v) => v * along * (s.L - s.W) * flat);
    const x = b.p[0] + r[0], z = b.p[2] + r[2], R = s.W * 0.92;
    if (!solid(x, z, R, true, over)) continue;
    let nx = 0, nz = 0;
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8, u = Math.cos(a), v = Math.sin(a);
      if (!solid(x + u * R, z + v * R, 0.05, true, over)) continue;
      nx -= u;
      nz -= v;
    }
    let size = Math.hypot(nx, nz);
    if (size < 0.4) {
      // Fully inside, or thinner than the ring: leave the way it came.
      nx = -b.v[0];
      nz = -b.v[2];
      size = Math.hypot(nx, nz) || 1;
    }
    const n = [nx / size, 0, nz / size];
    const at = add(r, n, -R);
    at[1] = clamp(-0.12, lowest(b), 0.4);
    const force = touch(b, at, n, 0.18, 0.35);
    if (force > hit.force) Object.assign(hit, { force, at: add(b.p, at) });
    b.p = add(b.p, n, 0.03);
  }
  // Never let the centre in, whatever pushed it.
  if (solid(b.p[0], b.p[2], 0.5, true, over) && !solid(before[0], before[2], 0.5, true, over)) {
    b.p[0] = before[0];
    b.p[2] = before[2];
    b.v[0] *= -0.2;
    b.v[2] *= -0.2;
  }
}

// The concrete edge of an elevated road holds back whatever is lower than it.
function edges(b, w, hit) {
  const deck = nearby(b.p[0], b.p[2]).find((d) => d.id !== 'R' && Math.abs(d.y - (b.p[1] - 0.8)) < 2.6);
  if (!deck || b.k.over > w.tick) return;
  const contact = barrierContact(place(b), deck);
  if (!contact) return;
  const { side, nx, nz, overlap } = contact;
  if (b.p[1] + lowest(b) > deck.y + railTop || b.p[1] > deck.y + railTop + 0.75) return;
  const n = [-side * nx, 0, -side * nz];
  const at = scale(n, -b.s.W);
  at[1] = deck.y + 0.6 - b.p[1];
  const force = touch(b, at, n, 0.25, 0.3);
  if (force > hit.force) Object.assign(hit, { force, at: add(b.p, at) });
  b.p = add(b.p, n, Math.min(0.12, overlap));
}

// Trees, posts and fences that the body reaches while it is still moving.
function obstacles(w, b, near, hit) {
  if (!near.length) return;
  const pose = place(b), low = b.p[1] + lowest(b);
  for (const o of propsTouching(w, pose, near)) {
    if (low > o.y + pieceTop(o) || b.p[1] > o.y + pieceTop(o) + 1.5) continue;
    const speed = Math.hypot(b.v[0], b.v[2]);
    if (!rooted(o) && speed > (o.kind === 'tree' ? 18 : 6)) {
      fell(w, o, Math.atan2(b.v[2], b.v[0]), speed);
      const lost = Math.min(0.35, (0.8 * pieceMass(o)) / bodyMass(b.c));
      b.v = [b.v[0] * (1 - lost), b.v[1], b.v[2] * (1 - lost)];
      const side = (o.z - b.p[2]) * b.v[0] - (o.x - b.p[0]) * b.v[2];
      b.w[1] -= Math.sign(side) * lost * 4;
      if (speed * lost > hit.force) Object.assign(hit, { force: speed * lost, at: [o.x, o.y + 0.6, o.z] });
      continue;
    }
    if (b.k.past === o.id && w.tick < b.k.until) continue;
    // A trunk against the nearest point of the car.
    const f = [b.m[0][0], b.m[2][0]], reach = b.s.L * Math.hypot(...f);
    const size = Math.hypot(...f) || 1, X = o.x - b.p[0], Z = o.z - b.p[2];
    const along = clamp((X * f[0] + Z * f[1]) / size, -reach, reach);
    const r = [(along * f[0]) / size, 0, (along * f[1]) / size];
    let nx = r[0] - X, nz = r[2] - Z;
    const d = Math.hypot(nx, nz);
    if (d < 1e-3) {
      nx = -b.v[0] / (speed || 1);
      nz = -b.v[2] / (speed || 1);
    } else {
      nx /= d;
      nz /= d;
    }
    const n = [nx, 0, nz], gap = d - (along < reach - 0.05 && along > 0.05 - reach ? b.s.W : 0) - o.r;
    const force = touch(b, [r[0], clamp(-0.1, lowest(b), 0), r[2]], n, 0.2, 0.3);
    if (force > hit.force) Object.assign(hit, { force, at: [o.x, b.p[1], o.z] });
    if (gap < 0) b.p = add(b.p, n, Math.min(0.05, -gap));
  }
}

// Still rolling. A wreck without an orientation never moves.
export const moving = (c) => !!c.wreck?.q && c.wreck.rest === undefined;
// Only what nobody is using is thrown. A player in another car is pushed.
export const loose = (c) =>
  !c.crew && !c.patients && !c.race && !isHeavy(c) && !c.driver && !c.passenger && !c.exhibit && !c.sinking && (!c.police || c.police === 'beat') &&
  !c.carrier && !c.cargo && !c.onRamp && (!c.wreck || (c.wreck.q && c.wreck.back));

// Turn a parked car, or one in traffic, into another moving body. It returns to
// where it was once the street has been cleared.
// Somebody lifts a motorcycle from the ground. Returns true once it stands.
export function lift(c, y, ticks = 14) {
  const k = c.wreck, share = 1 / (ticks - (k.lift || 0)), to = upright(c.a);
  const side = k.q.reduce((sum, n, i) => sum + n * to[i], 0) < 0 ? -1 : 1;
  const q = k.q.map((n, i) => n + (side * to[i] - n) * share), size = Math.hypot(...q) || 1;
  k.q = round(scale(q, 1 / size), 1e5);
  c.y += (y - c.y) * share;
  k.lift = (k.lift || 0) + 1;
  return k.lift >= ticks;
}

export function loosen(w, c, velocity, spinning = [0, 0, 0]) {
  if (c.wreck) {
    delete c.wreck.rest;
    c.wreck.since = w.tick;
    c.wreck.v = add(c.wreck.v, velocity);
    c.wreck.w = add(c.wreck.w, spinning);
    return;
  }
  const { x, y, z, a } = lanePose(c);
  const home = { x, y, z, a, floor: c.floor, damage: c.damage || 0 };
  if (c.ai) home.ai = true;
  delete c.shift;
  // A copy: the crash is about to add to them.
  if (c.dents) home.dents = structuredClone(c.dents);
  c.wreck = {
    tick: w.tick, sign: 1, speed: length(velocity), heading: Math.atan2(velocity[2], velocity[0]),
    q: upright(c.a), v: velocity, w: spinning, back: home,
  };
  c.ai = false;
  c.v = 0;
  delete c.recoil;
  c.damage = clamp((c.damage || 0) + impactDamage(c, 1.6), 0, 1);
}

function neighbours(w, b, near, hit) {
  for (const o of near) {
    if (b.k.past === o.id && w.tick < b.k.until) continue;
    const other = o.wreck?.q ? body(o) : { c: o, s: shape(o), m: matrix(upright(o.a)), p: [o.x, o.y + shape(o).H, o.z] };
    const { L, W, H, top } = other.s;
    let deepest = null;
    for (const { at } of b.s.points) {
      const r = turn(b.m, at), local = back(other.m, add(add(b.p, r), other.p, -1));
      const over = roof(o, clamp(local[0], -L, L), L) - H - local[1];
      if (over < 0 || local[1] < -H || Math.abs(local[0]) > L || Math.abs(local[2]) > W) continue;
      const ends = L - Math.abs(local[0]), sides = W - Math.abs(local[2]);
      const least = Math.min(over, ends, sides);
      if (deepest && least <= deepest.depth) continue;
      const n =
        least === over ? [0, 1, 0] : least === sides ? [0, 0, Math.sign(local[2]) || 1] : [Math.sign(local[0]) || 1, 0, 0];
      deepest = { depth: least, r, n: turn(other.m, n) };
    }
    if (!deepest) continue;
    const { r, n, depth } = deepest;
    const from = add(add(b.p, r), other.p, -1);
    const speed = o.wreck?.q ? speedAt(other, from) : [o.v * Math.cos(o.a), 0, o.v * Math.sin(o.a)];
    const closing = -dot(add(speedAt(b, r), speed, -1), n);
    const mine = bodyMass(b.c), theirs = bodyMass(o), free = loose(o) || moving(o);
    const share = free ? theirs / (mine + theirs) : 1;
    let answer = [0, 0, 0];
    const force = touch(b, r, n, 0.15, 0.35, { speed, answer: (j) => (answer = scale(j, -mine / theirs)) }, share);
    b.p = add(b.p, n, Math.min(0.09, depth * 0.4));
    if (force * share > hit.force) Object.assign(hit, { force: force * share, at: add(b.p, r) });
    if (closing < 1.5) continue;
    if (free && (closing > 5 || o.wreck)) {
      const moving = { ...other, v: speed, w: o.wreck?.w ?? [0, 0, 0] };
      push(moving, from, answer);
      if (o.wreck) {
        o.wreck.v = moving.v;
        o.wreck.w = moving.w;
        if (closing > 2.5 && o.wreck.rest !== undefined) {
          delete o.wreck.rest;
          o.wreck.since = w.tick;
        }
      } else loosen(w, o, moving.v, moving.w);
    } else if (isCar(o) && !o.wreck && !o.exhibit && !o.recoil && closing > 3) {
      const away = clamp(length(answer), 0, 9), size = Math.hypot(answer[0], answer[2]) || 1;
      o.recoil = { x: (answer[0] / size) * away, z: (answer[2] / size) * away };
    }
  }
}

// One tick of 1/30 s. A crash at 30 m/s moves half a car length in that time.
export function tumble(w, c, people) {
  const k = c.wreck;
  if (!k.q || k.rest !== undefined) return;
  const b = body(c), h = dt / steps, hit = { force: 0 };
  const props = [];
  visitProps(b.p[0], b.p[2], (o) => {
    props.push(o);
  });
  const cars = [...vehicles(w), ...(w.aircraft ?? []).filter((o) => !o.crew.length)].filter(
    (o) => o !== c && !o.sinking && !o.carrier && Math.abs(o.x - b.p[0]) < 9 && Math.abs(o.z - b.p[2]) < 9 && Math.abs(o.y - c.y) < 5,
  );
  let base;
  for (let i = 0; i < steps; i++) {
    const before = b.p;
    b.v = [b.v[0], b.v[1] - gravity * h, b.v[2]];
    integrate(b, h);
    base = land(b, h, hit);
    if ((base.id === 'G' || base.id === 'R') && base.y > b.p[1] + 0.4) {
      // In the river and under the quay, or inside a slope: stay outside.
      if (ground(before[0], before[2], before[1]).y > before[1] + 0.4) b.p[1] = base.y + b.s.H;
      else {
        b.p[0] = before[0];
        b.p[2] = before[2];
      }
      b.v[0] *= -0.2;
      b.v[2] *= -0.2;
    }
    if (base.water && b.p[1] < base.y + 3.9) {
      // Water stops a car in a few metres. Then it goes down.
      const drag = Math.exp(-2.6 * h);
      b.v = [b.v[0] * drag, Math.max(b.v[1] * drag + 7.4 * h, -9), b.v[2] * drag];
      b.w = scale(b.w, Math.exp(-2.2 * h));
      if (!k.splash) k.splash = w.tick;
    } else {
      walls(b, before, hit);
      edges(b, w, hit);
    }
    obstacles(w, b, props, hit);
    neighbours(w, b, cars, hit);
  }
  if (![...b.p, ...b.q, ...b.v, ...b.w].every(Number.isFinite)) {
    k.rest = w.tick;
    return;
  }
  const speed = length(b.v);
  Object.assign(c, { x: b.p[0], z: b.p[2], y: b.p[1] - b.s.H, a: heading(b.m, c.a), floor: base.id });
  if (speed < 0.8 && length(b.w) < 0.9 && Math.abs(b.m[1][0]) > 0.5 && !base.water) {
    // Balanced on its nose or tail, perhaps against a wall. Tip it over.
    const nose = [b.m[0][0], b.m[1][0], b.m[2][0]], roofwards = [b.m[0][1], 0, b.m[2][1]];
    const flat = Math.hypot(nose[0], nose[2]) > 0.2 ? [nose[0], 0, nose[2]] : roofwards;
    const axis = cross(nose, flat);
    b.w = add(b.w, axis, 0.9 / (length(axis) || 1));
  }
  k.q = round(b.q, 1e5);
  k.v = round(b.v, 1e3);
  k.w = round(b.w, 1e3);
  // The last hard contact, for the sound, the sparks and the dust.
  if (hit.force > 2.2) {
    k.hit = { tick: w.tick, force: Math.round(hit.force * 10) / 10, at: round(hit.at, 100) };
    if (hit.force > 4 && !(w.tick - c.impact?.tick < 5)) c.impact = { tick: w.tick, speed: hit.force * 1.6, metal: true };
  }
  if (hit.roof && !two(c)) {
    // The roof gives way under the car. Few steps, since each one redraws it.
    const depth = Math.min(1, Math.ceil(hit.roof / 3) / 4);
    if (depth > (c.dents?.roof?.depth ?? 0)) c.dents = { ...c.dents, roof: { depth, offset: b.m[1][2] > 0 ? 0.5 : -0.5 } };
  }
  if (speed > 3)
    for (const p of people)
      if (!p.fall && touchesCar(c, p.x, p.y, p.z)) knockDown(w, { v: speed, a: Math.atan2(b.v[2], b.v[0]) }, p, people);
  const age = w.tick - (k.since ?? k.tick);
  const still = speed < 0.45 && length(b.w) < 0.4;
  k.calm = still ? (k.calm || 0) + 1 : 0;
  const sunk = base.water && b.p[1] < base.y + 1.6;
  if (k.calm < 7 && age < longest && !sunk) return;
  k.rest = w.tick;
  k.v = [0, 0, 0];
  k.w = [0, 0, 0];
  if (base.water) k.sunk = true;
  delete k.calm;
  delete k.past;
  delete k.until;
  delete k.over;
}

// What the car ran into. `side` goes from -1, at its left, to 1.
function obstacle(c, normal, { hits, other, rail }) {
  if (rail) return { kind: 'rail', mass: Infinity, side: Math.sin(normal - c.a) };
  const cos = Math.cos(c.a), sin = Math.sin(c.a), W = halfWidth(c);
  const lateral = (x, z) => (z - c.z) * cos - (x - c.x) * sin;
  if (other) {
    const t = other.a - c.a;
    const reach = Math.abs(Math.sin(t)) * halfLength(other) + Math.abs(Math.cos(t)) * halfWidth(other);
    const d = lateral(other.x, other.z);
    const side = (Math.max(-W, d - reach) + Math.min(W, d + reach)) / 2 / W;
    const tall = isHeavy(other) || other.crew;
    return { kind: tall ? 'heavy' : 'vehicle', mass: other.crew ? 9 : bodyMass(other), side: clamp(side, -1, 1), id: other.id };
  }
  if (!hits) return { kind: 'wall', mass: Infinity, side: Math.sin(normal - c.a) };
  const fixed = hits.find(rooted);
  const o = fixed ?? hits.reduce((a, b) => (pieceMass(a) >= pieceMass(b) ? a : b));
  const dx = clamp(c.x + 2 * cos - o.x, -(o.dx || 0), o.dx || 0), dz = clamp(c.z + 2 * sin - o.z, -(o.dz || 0), o.dz || 0);
  return {
    kind: fixed ? 'trunk' : o.dx || o.dz ? 'panel' : 'post',
    mass: pieceMass(o), side: clamp(lateral(o.x + dx, o.z + dz) / W, -1, 1), id: o.id,
  };
}

// How the crash changes both velocities and sets the bodies spinning. The first
// contact is not solved like the later ones: at this speed the front collapses
// and climbs what it hit, which a rigid box does not do.
// `speed` is that of c along `travel`, `normal` points into the obstacle.
// Crushed metal absorbs more the faster it was, so the throw grows slowly.
function absorbed(v) {
  const speed = Math.hypot(v[0], v[2]);
  const k = speed > 24 ? Math.min(46, 24 + (speed - 24) * 0.4) / speed : 1;
  return [v[0] * k, v[1], v[2] * k];
}
export function overturn(w, c, { travel, normal, speed, hits, other, rail }) {
  const hit = obstacle(c, normal, { hits, other, rail });
  for (const o of hits ?? []) if (!rooted(o) && !w.broken?.[o.id]?.v) fell(w, o, travel, speed);
  const seed = vehicleHash(c.id + ':' + w.tick);
  const chance = (seed % 97) / 96, luck = ((seed >> 7) % 89) / 88;
  const s = Math.abs(hit.side) > 0.08 ? Math.sign(hit.side) : seed & 1 ? 1 : -1;
  const o = Math.max(0.22, Math.abs(hit.side)) * s;
  const mass = bodyMass(c), pace = clamp(speed / 62, 0.8, 1.45);
  const forward = [Math.cos(travel), 0, Math.sin(travel)], n = [Math.cos(normal), 0, Math.sin(normal)];
  const right = [-forward[2], 0, forward[0]];
  const past = { past: hit.id, until: w.tick + 12 };
  let v = scale(forward, speed), rise, roll, yaw, pitch;
  const vn = dot(v, n);
  if (hit.kind === 'vehicle') {
    const lane = travelHeading(other), theirs = [other.v * Math.cos(lane), 0, other.v * Math.sin(lane)];
    const closing = Math.max(8, vn - dot(theirs, n)), against = clamp(-dot(theirs, n) / (vn || 1), 0, 1);
    const part = hit.mass / (mass + hit.mass);
    // Riding up over the other car keeps part of the momentum.
    const grip = 0.3 + 0.24 * against + 0.3 * clamp(0.5 - part, 0, 0.5);
    v = add(v, n, -2 * grip * part * closing);
    v = add(v, right, -o * closing * 0.055);
    rise = clamp(closing * 0.112 * Math.sqrt(Math.min(1, hit.mass / 1.2)), 2.4, 8.2);
    roll = -s * (3 + 3.4 * Math.sqrt(Math.abs(o)) + 1.2 * chance);
    pitch = 1.9 * (1 - 0.6 * Math.abs(o)) * part * 2;
    yaw = -o * (1.3 + luck);
    if (loose(other)) {
      const taken = 2 * grip * (1 - part) * closing;
      const b = { c: other, s: shape(other), m: matrix(other.wreck?.q ?? upright(other.a)), v: theirs, w: [0, 0, 0] };
      // At the bumper, below the centre of mass, so the near side is lifted.
      const at = [c.x + forward[0] * 2.3 + right[0] * o - other.x, -0.16, c.z + forward[2] * 2.3 + right[2] * o - other.z];
      const lift = clamp(closing * 0.062 * (1 + 0.5 * luck), 1.8, 6.5);
      push(b, scale(at, 0.8), add(scale(n, taken), [0, lift, 0]));
      const rate = length(b.w);
      loosen(w, other, scale(absorbed(b.v), two(other) ? 0.75 : 1), rate > 6.5 ? scale(b.w, 6.5 / rate) : b.w);
      Object.assign(other.wreck, { past: c.id, until: w.tick + 12 });
    }
  } else if (hit.kind === 'post' || hit.kind === 'panel') {
    const lost = clamp((1.15 * hit.mass) / mass, 0.05, 0.32);
    v = add(scale(v, 1 - lost), right, -o * speed * 0.05);
    rise = 2.7 + 0.022 * speed + (hit.kind === 'panel' ? 0.8 : 0) + 1.6 * lost + 0.6 * chance;
    roll = -s * (2.4 + 1.8 * luck);
    pitch = hit.kind === 'panel' ? 0.7 : -0.5;
    yaw = -s * (1.5 + 1.5 * Math.abs(o) + 0.8 * chance);
  } else if (hit.kind === 'trunk') {
    // Off centre the corner tears past the trunk. Dead centre the car climbs it
    // and falls to one side.
    const pass = smooth((Math.abs(hit.side) - 0.2) / 0.6);
    v = add(scale(v, 0.1 + 0.52 * pass), right, -s * (6.2 - 2.6 * pass));
    rise = 4.6 - 1.2 * pass + 0.5 * chance;
    roll = -s * (3.2 + luck);
    pitch = -2.1 * (1 - pass);
    yaw = -s * (2.2 + 2.6 * pass);
    if (pass < 0.25) delete past.past;
  } else if (hit.kind === 'rail') {
    // Over the edge of an elevated road, or back across its lanes.
    const over = vn > 34;
    v = add(v, n, -vn * (over ? 0.56 : 1.1));
    rise = over ? clamp(vn * 0.125, 4.6, 7.4) : 3.2;
    const lean = cross([0, 1, 0], scale(n, over ? 2.4 + chance : -2.6 - chance));
    [roll, pitch, yaw] = [dot(lean, forward), dot(lean, right), s * 0.7];
    if (over) past.over = w.tick + 16;
  } else {
    // A building, a bus or a lorry gives nothing. The car rebounds and the rest
    // of its speed carries it along the wall.
    const along = add(v, n, -vn);
    v = add(add(scale(along, 0.7), n, -vn * 0.09), right, -s * 2.2);
    rise = clamp(vn * 0.068, 3.4, 5.2);
    const lean = cross([0, 1, 0], scale(n, -(1.2 + chance)));
    [roll, pitch, yaw] = [dot(lean, forward) - s * (2.6 + luck), dot(lean, right), s * (1.1 + luck)];
    if (hit.kind === 'heavy' && other && !other.crew && !other.driver && !other.ai && !other.exhibit) {
      const shove = Math.min(6, (vn * mass) / (mass + hit.mass));
      other.recoil = { x: n[0] * shove, z: n[2] * shove };
    }
  }
  const upwards = [0, 1, 0];
  let turning = add(add(scale(forward, roll * pace), right, pitch * pace), upwards, yaw * pace);
  const rate = length(turning);
  if (rate > 9) turning = scale(turning, 9 / rate);
  v = absorbed([v[0], rise, v[2]]);
  return {
    tick: w.tick, sign: -s, speed, heading: travel, q: upright(c.a), v: round(v, 1e3), w: round(turning, 1e3), ...past,
  };
}

// Put a thrown vehicle back where it was. Nobody should see it happen, but after
// a while the street has to be cleared anyway.
const patience = 45 * 30, seen = 75;
export function returned(w, c, clear, state = 'wreck') {
  const { back: home, rest } = c[state];
  if (rest === undefined || w.tick - rest < 12 * 30) return false;
  const watched = (q) =>
    Object.values(w.players).some((p) => p.online && Math.hypot((p.drone ?? p).x - q.x, (p.drone ?? p).z - q.z) < seen);
  // Somebody died at the wheel: that stays there longer.
  if (w.tick - rest < (c.slain === undefined ? patience : 120 * 30) && (watched(c) || watched(home))) return false;
  const { damage, dents, ai, ...pose } = home;
  const next = { ...c, ...pose, v: 0, damage: c.owner ? c.damage : damage };
  delete next[state];
  delete next.slain;
  delete next.dents;
  if (c.owner ? c.dents : dents) next.dents = c.owner ? c.dents : dents;
  delete next.impact;
  if (ai) next.ai = true;
  if (!clear(next)) return false;
  for (const key of [state, 'slain', 'dents', 'impact', 'ai']) delete c[key];
  Object.assign(c, next);
  return true;
}
