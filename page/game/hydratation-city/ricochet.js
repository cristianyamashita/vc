// A hard knock against the side of something. The car takes an impulse at the
// point where it touched, so it bounces off, spins or carries on according to
// the speed, the angle, the point of impact and the weight of what it hit. It
// then slides on its tyres until they grip again. Crashes above 200 km/h with a
// steep angle belong to tumble.js. No Three.js here, the room server runs it too.
//
// While `c.skid = { x, z, w }` exists the car follows that velocity (m/s, and
// rad/s for the yaw) instead of its wheels. c.v and c.bounce describe the same
// velocity for everything that draws or predicts the car.
import {
  blockedGround, bumperTouches, contact, dent, halfLength, halfWidth, knock, knockDown, roadsideHits, touchesCar, vehicleBlocks,
  vehiclesTouch,
} from './contacts.js';
import { vehicles } from './dispatch.js';
import { axleLayout, isCar, isHeavy } from './drivetrain.js';
import { barrierContact } from './handling.js';
import { lanePose } from './lanes.js';
import { travelHeading } from './motion.js';
import { pieceMass, snaps } from './thrown.js';
import { bodyMass, loose, loosen } from './tumble.js';
import { clamp, floor, nearby, PI, solid } from './world.js';

const { abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const gravity = 9.81;
// Below this closing speed the bumper absorbs it and the wheels keep control.
export const hardSpeed = 4;
const wrap = (a) => atan2(sin(a), cos(a));
const inertia = (c) => ((2 * halfLength(c)) ** 2 + (2 * halfWidth(c)) ** 2) / 12;
const two = (c) => c.type === 'bike' || c.type === 'moto';

const world = (c, u, s) => ({ x: c.x + u * cos(c.a) - s * sin(c.a), z: c.z + u * sin(c.a) + s * cos(c.a) });
const local = (c, x, z) => ({
  u: (x - c.x) * cos(c.a) + (z - c.z) * sin(c.a),
  s: (z - c.z) * cos(c.a) - (x - c.x) * sin(c.a),
});
function outline(c) {
  const L = halfLength(c), W = halfWidth(c), points = [];
  for (let i = -8; i <= 8; i++) for (const s of [-W, W]) points.push([(i / 8) * L, s]);
  for (let i = -5; i <= 5; i++) for (const u of [-L, L]) points.push([u, (i / 6) * W]);
  return points;
}
const covers = (c, x, z, margin) => {
  const { u, s } = local(c, x, z);
  return abs(u) < halfLength(c) + margin && abs(s) < halfWidth(c) + margin;
};
export function velocityOf(c) {
  if (c.skid) return { ...c.skid };
  const a = travelHeading(c), v = c.v || 0;
  return { x: v * cos(a), z: v * sin(a), w: c.yawRate || 0 };
}

// Where the two touch, in the frame of the car: the middle of the contact and
// how far it reaches across the bumper. `n` points into the obstacle.
function patch(c, n, { hits, other, rail }) {
  const found = [], nx = cos(n) * 0.14, nz = sin(n) * 0.14;
  const inside = other
    ? (x, z) => covers(other, x, z, 0.03)
    : hits || rail
      ? () => false
      : (x, z) => solid(x, z, 0.03, true);
  for (const [u, s] of outline(c)) {
    const q = world(c, u, s);
    if (inside(q.x + nx, q.z + nz)) found.push({ u, s });
  }
  const add = (x, z) => {
    if (!covers(c, x - nx, z - nz, 0.12)) return;
    const q = local(c, x, z), L = halfLength(c), W = halfWidth(c);
    found.push({ u: clamp(q.u, -L, L), s: clamp(q.s, -W, W) });
  };
  if (other) for (const [u, s] of outline(other)) add(...Object.values(world(other, u, s)));
  for (const o of hits ?? []) {
    if (!o.dx && !o.dz) {
      const q = local(c, o.x, o.z), L = halfLength(c), W = halfWidth(c);
      for (const d of [-o.r, o.r]) found.push({ u: clamp(q.u, -L, L), s: clamp(q.s + d, -W, W) });
    } else for (let i = -8; i <= 8; i++) add(o.x + (o.dx * i) / 8, o.z + (o.dz * i) / 8);
  }
  if (!found.length) {
    // Against a flat wall: the corner, or the whole side, that sticks out most.
    let best = -Infinity;
    const all = outline(c).map(([u, s]) => {
      const reach = u * cos(n - c.a) + s * sin(n - c.a);
      best = max(best, reach);
      return { u, s, reach };
    });
    found.push(...all.filter((q) => q.reach > best - 0.09));
  }
  let u = 0, s = 0, lo = Infinity, hi = -Infinity;
  for (const q of found) {
    u += q.u / found.length;
    s += q.s / found.length;
    lo = min(lo, q.s);
    hi = max(hi, q.s);
  }
  return { u, s, lo, hi };
}

// Bumpers are round at the corners and crumple there. The less of the bumper is
// caught, the more the car is pushed aside instead of being stopped.
function deflect(c, n, at) {
  const W = halfWidth(c), end = Math.sign(cos(n - c.a));
  if (abs(cos(n - c.a)) < 0.9 || (at.lo < 0.3 - W && at.hi > W - 0.3)) return { n, room: Infinity };
  const side = Math.sign(at.s) || 1;
  const room = W - (side > 0 ? at.lo : -at.hi);
  return { n: n + end * side * 1.08 * clamp(1 - room / 1.15, 0, 1), room, side };
}

// What the other vehicle weighs in the crash. Infinity: it does not move.
function yields(o) {
  if (o.crew || o.phase || o.patients || o.race || o.exhibit || o.sinking || o.carrier || o.cargo || o.onRamp || o.ramp) return false;
  if (o.wreck) return !!o.wreck.q && !!o.wreck.back;
  return isCar(o) || (two(o) && loose(o)) ? !(o.ai && isHeavy(o)) : false;
}
// Bodywork springs back from a tap and folds in a hard crash.
const restitution = (speed) => clamp(0.34 - 0.0055 * speed, 0.13, 0.34);

// Remember where a vehicle nobody is driving belongs. returned() in tumble.js
// takes it back there once the street has been cleared.
function displace(c) {
  if (c.driver || c.passenger || (c.police && c.police !== 'beat') || c.moved) return;
  const { x, y, z, a } = lanePose(c), back = { x, y, z, a, floor: c.floor, damage: c.damage || 0 };
  if (c.ai) back.ai = true;
  if (c.dents) back.dents = structuredClone(c.dents);
  c.moved = { back };
  c.ai = false;
  delete c.shift;
}
// Give a vehicle a velocity it did not choose.
export function shove(w, c, velocity) {
  if (two(c) || c.wreck) {
    if (loose(c)) loosen(w, c, [velocity.x, 1 + 0.08 * hypot(velocity.x, velocity.z), velocity.z], [0, clamp(-velocity.w, -5, 5), 0]);
    return;
  }
  displace(c);
  if (c.moved) delete c.moved.rest;
  delete c.recoil;
  delete c.recovery;
  delete c.axleMotion;
  settle(c, velocity);
}
// What a light body, such as a motorcycle, does to the car it hits.
export function jolt(w, o, normal, impact, mass, { x, z }) {
  if (!yields(o)) return;
  const v = velocityOf(o), gained = (1.15 * impact * mass) / (mass + bodyMass(o)), n = { x: cos(normal), z: sin(normal) };
  if (gained < 0.5) return;
  const at = local(o, x, z), L = halfLength(o), W = halfWidth(o), spot = world(o, clamp(at.u, -L, L), clamp(at.s, -W, W));
  const turn = (((spot.x - o.x) * n.z - (spot.z - o.z) * n.x) * gained) / inertia(o);
  shove(w, o, { x: v.x + n.x * gained, z: v.z + n.z * gained, w: v.w + turn * 0.7 });
  if (o.wreck) return;
  o.impact = { tick: w.tick, speed: impact, metal: true };
  dent(o, 3 + gained, at.u, clamp(at.s, -0.88, 0.88));
}
function settle(c, { x, z, w }) {
  const speed = hypot(x, z), a = atan2(z, x), facing = cos(a - c.a) < 0 ? -1 : 1;
  c.skid = { x, z, w: clamp(w, -7, 7) };
  c.v = speed * facing;
  c.bounce = speed ? a + (facing < 0 ? PI : 0) : c.a;
  c.yawRate = c.skid.w;
  // The sound of the tyres and their marks follow the sideways motion.
  c.slip = clamp(sin(a - c.a) * min(1, speed / 6) * -0.7, -0.7, 0.7);
}

// Energy lost to tear a post, a panel or a young tree off its base.
const resists = (o) => (o.rigid ? Infinity : o.kind === 'tree' ? (snaps(o) ? 24 : Infinity) : o.dx || o.dz ? 8 : 12);
function passing(c, o, speed) {
  const mass = bodyMass(c);
  return (sqrt(max(0, speed ** 2 - 0.62 * resists(o) ** 2)) * mass) / (mass + pieceMass(o)) / speed;
}

// Solve one contact. `velocity` is changed in place. Returns the closing speed.
function bump(w, c, velocity, n, hit) {
  const at = patch(c, n, hit), shape = deflect(c, n, at);
  const N = { x: cos(shape.n), z: sin(shape.n) };
  const spot = world(c, at.u, at.s), r = { x: spot.x - c.x, z: spot.z - c.z };
  const o = hit.other, pushed = o && yields(o), theirs = o && !o.crew ? velocityOf(o) : { x: 0, z: 0, w: 0 };
  const R = o ? { x: spot.x - o.x, z: spot.z - o.z } : { x: 0, z: 0 };
  const M = 1 / bodyMass(c), I = M / inertia(c), m = pushed ? 1 / bodyMass(o) : 0, i = pushed ? m / inertia(o) : 0;
  const ux = velocity.x - velocity.w * r.z - (theirs.x - theirs.w * R.z);
  const uz = velocity.z + velocity.w * r.x - (theirs.z + theirs.w * R.x);
  const closing = ux * N.x + uz * N.z;
  if (closing <= 0.01) return { closing: 0, at, shape };
  const lever = r.x * N.z - r.z * N.x, Lever = R.x * N.z - R.z * N.x;
  const j = ((1 + restitution(closing)) * closing) / (M + m + lever ** 2 * I + Lever ** 2 * i);
  // Bodywork scrapes along the surface.
  const T = { x: -N.z, z: N.x }, sliding = ux * T.x + uz * T.z;
  const tl = r.x * T.z - r.z * T.x, Tl = R.x * T.z - R.z * T.x;
  const k = -Math.sign(sliding) * min((o ? 0.32 : 0.24) * j, abs(sliding) / (M + m + tl ** 2 * I + Tl ** 2 * i));
  const J = { x: -j * N.x + k * T.x, z: -j * N.z + k * T.z };
  velocity.x += J.x * M;
  velocity.z += J.z * M;
  velocity.w += (r.x * J.z - r.z * J.x) * I;
  if (pushed) {
    theirs.x -= J.x * m;
    theirs.z -= J.z * m;
    theirs.w -= (R.x * J.z - R.z * J.x) * i;
    const gained = hypot(J.x, J.z) * m;
    if (gained > 1.2 || o.skid) {
      const speed = min(closing, gained), end = local(o, spot.x, spot.z);
      shove(w, o, theirs);
      if (!two(o)) {
        o.impact = { tick: w.tick, speed: closing, metal: true };
        if (speed >= 3) dent(o, 3 + speed, end.u, clamp(end.s, -0.88, 0.88));
      }
    }
  }
  return { closing, at, shape };
}

// A post that breaks takes some of the speed and turns the car a little.
function tear(c, velocity, pieces) {
  for (const o of pieces) {
    const speed = hypot(velocity.x, velocity.z);
    if (speed < 1) return;
    const lost = 1 - passing(c, o, speed), q = local(c, o.x, o.z);
    const L = halfLength(c), W = halfWidth(c), spot = world(c, clamp(q.u, -L, L), clamp(q.s, -W, W));
    const J = { x: -velocity.x * lost, z: -velocity.z * lost };
    velocity.x += J.x;
    velocity.z += J.z;
    velocity.w += (0.7 * ((spot.x - c.x) * J.z - (spot.z - c.z) * J.x)) / inertia(c);
  }
}

// The first contact, found by move(). `travel` is where the car was going and
// `normal` points into what it hit. strike() has already broken what gives way.
export function ricochet(w, c, { travel, normal, hits, other, rail }, clear) {
  const speed = abs(c.v), velocity = { x: speed * cos(travel), z: speed * sin(travel), w: clamp(c.skid?.w || 0, -5, 5) };
  const broken = hits?.filter((o) => w.broken?.[o.id]), solidOnes = hits?.filter((o) => !w.broken?.[o.id]);
  if (broken?.length) tear(c, velocity, broken);
  if (!hits || solidOnes.length) {
    const { shape } = bump(w, c, velocity, normal, { hits: solidOnes?.length ? solidOnes : null, other, rail });
    slip(c, shape, clear);
  }
  settle(c, velocity);
}
// Barely caught by a corner: the bodywork folds and lets the obstacle past.
function slip(c, { room, side }, clear) {
  if (!(room < 0.5)) return;
  const q = world(c, 0, -side * (room + 0.05));
  const road = clear?.(q.x, q.z, c.a);
  if (road) Object.assign(c, { x: q.x, z: q.z, y: road.y });
}

// The first thing in the way of a pose, or nothing.
function obstruction(w, c, q) {
  const surface = c.floor !== 'G' && nearby(c.x, c.z).find((d) => d.id === c.floor);
  const road = floor(c, q.x, q.z, true);
  if (surface) {
    const rail = barrierContact(q, road?.id === surface.id ? road : surface);
    if (rail) return { rail };
  }
  if (!road) return { edge: true };
  Object.assign(q, { y: road.y, floor: road.id });
  const hits = roadsideHits(w, q);
  if (hits.length) return { hits, blocked: (x, z) => roadsideHits(w, q, x, z).some((o) => hits.includes(o)) };
  const walled = (x, z) => blockedGround(q, x, z) || bumperTouches(q, x, z, c);
  if (road.id === 'G' && walled(q.x, q.z)) return { blocked: walled };
  const turned = { ...c, a: q.a };
  const other = [...vehicles(w), ...(w.aircraft ?? []).filter((o) => !o.crew.length)].find(
    (o) => o.id !== c.id && vehicleBlocks(turned, o, q.x, q.z, q.y, c.a),
  );
  if (other) return { other, blocked: (x, z) => vehiclesTouch(q, other, x, z) };
}
// The shortest way out of an obstacle also tells which way its surface faces.
const compass = Array.from({ length: 32 }, (_, i) => [cos((i * PI) / 16), sin((i * PI) / 16)]);
function wayOut(q, blocked) {
  for (const d of [0.03, 0.07, 0.13, 0.21, 0.32, 0.46, 0.64]) {
    let x = 0, z = 0;
    for (const [u, v] of compass)
      if (!blocked(q.x + u * d, q.z + v * d)) {
        x += u;
        z += v;
      }
    const size = hypot(x, z);
    if (size > 0.3) return { x: x / size, z: z / size, d };
  }
}

// Tyres that slide sideways hold with all their grip. Those that still roll only
// resist across the car, so the wheels line up again with the motion.
function tyres(c, velocity, h, grip, braking) {
  const C = cos(c.a), S = sin(c.a), base = halfLength(c) * 1.15;
  const along = velocity.x * C + velocity.z * S, across = velocity.z * C - velocity.x * S;
  // Pushed backwards, the car has to turn its engine over.
  const held = braking ? 1 : along < 0 ? 0.7 : 0.1, limit = 0.5 * 0.8 * gravity * grip;
  let fu = 0, fs = 0, turn = 0;
  for (const d of [0.47 * base, -0.53 * base]) {
    const s = across + velocity.w * d, size = hypot(held * along, s) + 0.5;
    // A dead foot on neither pedal: the car rolls on for a while.
    const u = ((-limit * held * along) / size) * (c.slain === undefined ? 1 : 0.5), v = (-limit * s) / size;
    fu += u;
    fs += v;
    turn += d * v;
  }
  velocity.x += (fu * C - fs * S) * h;
  velocity.z += (fu * S + fs * C) * h;
  velocity.w += (turn / inertia(c)) * h;
  velocity.w *= Math.exp(-0.35 * h);
  c.lean = clamp((c.lean || 0) * 0.8 - clamp(fs / 9, -1, 1) * 0.2, -1, 1);
}

// Move a sliding vehicle for one step. Returns 'water' where it leaves the quay.
export function slide(w, c, people, step, { input = {}, turn = 0, onPerson, water } = {}) {
  const velocity = { ...c.skid }, grip = 1 - 0.27 * (w.rain || 0);
  // The pedal that opposes the motion works as a brake, forwards or backwards.
  const along = velocity.x * cos(c.a) + velocity.z * sin(c.a), pedal = +input.go || 0;
  // An empty car, or that of somebody who lost the connection, slides to a stop.
  const manned = !!w.players[c.driver]?.online;
  const braking = manned ? !!input.brake || pedal * along < 0 : true;
  const reach = hypot(velocity.x, velocity.z) + abs(velocity.w) * halfLength(c);
  const n = clamp(Math.ceil((reach * step) / 0.24), 1, 24), h = step / n;
  let knocks = 0;
  for (let i = 0; i < n; i++) {
    tyres(c, velocity, h, grip, braking);
    // The front wheels only help while the car still goes forwards.
    const lead = along > 2 && !braking ? turn * h * 1.6 * min(1, reach / 12) : 0;
    velocity.w = clamp(velocity.w + lead, -7, 7);
    const q = { ...c, x: c.x + velocity.x * h, z: c.z + velocity.z * h, a: c.a + velocity.w * h };
    const hit = obstruction(w, c, q);
    if (!hit) {
      Object.assign(c, { x: q.x, z: q.z, y: q.y, floor: q.floor, a: q.a });
    } else if (hit.edge) {
      if (water?.(q.x, q.z) && manned) {
        settle(c, velocity);
        return 'water';
      }
      velocity.x *= -0.2;
      velocity.z *= -0.2;
      velocity.w *= 0.6;
    } else {
      const out = hit.rail
        ? { x: -hit.rail.side * hit.rail.nx, z: -hit.rail.side * hit.rail.nz, d: hit.rail.overlap + 0.01 }
        : wayOut(q, hit.blocked);
      if (!out) {
        // Wedged in. Nothing can move until something else gives way.
        velocity.x *= 0.3;
        velocity.z *= 0.3;
        velocity.w *= 0.3;
        continue;
      }
      const normal = atan2(-out.z, -out.x), towards = -(velocity.x * out.x + velocity.z * out.z);
      const gone = hit.hits?.filter((o) => {
        const strength = o.dx || o.dz ? towards : hypot(velocity.x, velocity.z);
        return strength >= resists(o) && knock(w, o, atan2(velocity.z, velocity.x), strength);
      });
      if (gone?.length) {
        c.impact = { tick: w.tick, speed: max(...gone.map(resists)), metal: gone.some((o) => o.kind !== 'tree') };
        tear(c, velocity, gone);
        continue;
      }
      const { closing, at } = bump(w, c, velocity, normal, hit);
      if (closing > 1.5 && (!c.impact || w.tick - c.impact.tick > 2 || c.impact.speed < closing))
        c.impact = { tick: w.tick, speed: closing, metal: !hit.hits?.every((o) => o.kind === 'tree') };
      // One dent per blow, not one per centimetre of wall.
      if (closing >= 6 && !knocks++) dent(c, closing * 0.7, at.u, clamp(at.s, -0.88, 0.88));
      const free = { ...q, x: q.x + out.x * out.d, z: q.z + out.z * out.d };
      if (!obstruction(w, c, free)) Object.assign(c, { x: free.x, z: free.z, y: free.y, floor: free.floor, a: free.a });
      else velocity.w *= 0.6;
    }
    if (hypot(velocity.x, velocity.z) > 1.6 && contact(c, people))
      for (const p of people) {
        if (p.fall || !touchesCar(c, p.x, p.y, p.z)) continue;
        knockDown(w, { v: hypot(velocity.x, velocity.z), a: atan2(velocity.z, velocity.x) }, p, people);
        onPerson?.(p, hypot(velocity.x, velocity.z));
      }
  }
  settle(c, velocity);
  recover(c, velocity, manned);
}

// Back on its wheels: the tyres roll again and the driver can steer.
function recover(c, velocity, manned) {
  const speed = hypot(velocity.x, velocity.z);
  const along = velocity.x * cos(c.a) + velocity.z * sin(c.a), across = velocity.z * cos(c.a) - velocity.x * sin(c.a);
  const rest = speed < 0.35 && abs(velocity.w) < 0.3;
  const drift = atan2(across, along);
  const manual = isCar(c) && !isHeavy(c) && c.x > -4000;
  const rolling =
    manned && !c.wreck &&
    (along > 2 ? abs(drift) < (manual ? 0.24 : 0.07) && abs(velocity.w) < (manual ? 1 : 0.35)
      : along > -8.5 && abs(across) < 0.6 && abs(velocity.w) < 0.6);
  if (!rest && !rolling) return;
  delete c.skid;
  delete c.bounce;
  c.steer = 0;
  if (rest) {
    c.v = c.slip = c.yawRate = 0;
    c.lean = 0;
    return;
  }
  c.v = along > 2 ? speed : along;
  if (manual && along > 2 && axleLayout(c)) {
    // The axle model takes over with the same drift and rotation.
    c.slip = -drift;
    c.yawRate = velocity.w;
    c.axleMotion = true;
  } else c.slip = c.yawRate = 0;
}
