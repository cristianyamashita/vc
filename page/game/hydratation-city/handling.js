// Adapted from Tokyo Stroll's driving.js. All motion, including slide and
// suspension, runs on the same fixed clock in solo play and in shared rooms.
import { dent, halfWidth, halfLength } from './contacts.js';
import { bodyType } from './drivetrain.js';
import { street, accesses, bayOffset, clamp, point, nearby, hasBarrier } from './world.js';

const approach = (value, target, amount) => value + clamp(target - value, -amount, amount);
export const specs = {
  model3: { corner: 13.2, pull: 9.1, brake: 18, wheelbase: 2.83, track: 1.676 },
  tesla: { corner: 13.8, pull: 9.3, brake: 18, wheelbase: 2.83, track: 1.676 },
  cybertruck: { corner: 11.7, pull: 8.1, brake: 16, wheelbase: 3.44, track: 1.75 },
  car: { corner: 12.6, pull: 10.4, wheelbase: 2.83, track: 1.676 },
  taxi: { corner: 11.8, pull: 9.8, wheelbase: 2.7, track: 1.526 },
  suv: { corner: 10.9, pull: 9.2, wheelbase: 2.83, track: 1.676 },
  sport: { corner: 14.2, pull: 12.2, wheelbase: 2.83, track: 1.676 },
};

// Match the raised panels, rounded corners and parking bay in streets.js.
export function pavement(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 1615) return false;
  const dx = Math.abs(x) < 100 ? Infinity : street(x),
    dz = street(z);
  if (dx < 8 || dz < 8) return false;
  if (dx < 10 && dz < 10) return (10 - dx) ** 2 + (10 - dz) ** 2 <= 4;
  if (dx < 10 || (dz >= 15 && dx < 15 && Math.abs(z) < 1590)) return true;
  if (Math.abs(x) > 1590) return false;
  if (Math.abs(z) < 22 && (accesses.some((a) => Math.abs(a.x - x) < 6) || (z > 0 && z < 8 + bayOffset(x))))
    return false;
  const outside =
    Math.abs(x) < 81 ? 12.55 : Math.abs(z) < 22 && Math.abs(x) < 600 ? (z < 0 && x < -200 ? 21.8 : 20) : 15;
  return dz < outside;
}

// Bit order matches the wheel groups, rear then front on each side.
export function contactMask(c) {
  if (c.floor !== 'G') return 0;
  const { wheelbase, track } = specs[bodyType(c)];
  const cos = Math.cos(c.a),
    sin = Math.sin(c.a);
  let mask = 0;
  for (let i = 0; i < 4; i++) {
    const x = ((i & 1 ? 1 : -1) * wheelbase) / 2,
      z = ((i & 2 ? 1 : -1) * track) / 2;
    if (pavement(c.x + cos * x - sin * z, c.z + sin * x + cos * z)) mask |= 1 << i;
  }
  return mask;
}
const count = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1) + ((mask >> 3) & 1);
export function suspension(c, dt) {
  const mask = contactMask(c);
  const change = count(mask) - count(c.wheelsUp ?? mask);
  c.wheelsUp = mask;
  const kick = change * 0.56 * Math.min(1, Math.abs(c.v) / 6);
  const y = c.heave || 0;
  c.spring = ((c.spring || 0) + kick - 180 * y * dt) * Math.exp(-10 * dt);
  c.heave = y + c.spring * dt;
  if (Math.abs(c.spring) + Math.abs(c.heave) < 0.0001) c.spring = c.heave = 0;
}

export function resetHandling(c) {
  c.slip = c.steer = c.lean = c.throttle = 0;
  if (c.type === 'moto') {
    c.wheelLift = 0;
    c.braking = false;
  }
  c.brakeSlide = false;
  delete c.recovery;
}

export function driveCar(c, go, turn, braking, drift, grip, slope, gears, road, dt) {
  const { corner, pull, wheelbase, brake = 16 } = specs[bodyType(c)];
  const old = c.v,
    v = Math.abs(old);
  const limit = (c.fast ? gears.fast : gears.slow) / 3.6;
  c.brakeSlide = !!(braking && turn && old >= (c.brakeSlide ? 5 : 10));
  if (c.brakeSlide) drift = Math.sign(turn);
  c.throttle = braking || !go ? 0 : approach(c.throttle || 0, go, dt * 6);
  if (braking) c.v = approach(old, 0, dt * (c.brakeSlide ? 8 : brake) * grip);
  else {
    const ratio = c.fast && go > 0 ? 0.7 + 0.3 * clamp((v * 3.6) / gears.slow, 0, 1) : 1;
    c.v = go
      ? old + c.throttle * pull * ratio * (1 - 0.55 * c.damage) * grip * dt
      : approach(old, 0, dt * (1.5 + 0.0008 * v * v));
    if (v > 0.4 && c.v) c.v -= 9.81 * slope * dt;
    c.v = approach(c.v, 0, dt * count(c.wheelsUp || 0) * 0.25 * Math.min(5, 0.42 + 0.082 * v * v));
  }
  c.v = clamp(c.v, -9, Math.max(limit, old - 8 * grip * dt));
  if ((braking || !go) && Math.abs(c.v) < 0.14) c.v = 0;

  const slide = clamp((old - 3.5) / 6, 0, 1);
  const target = drift * slide * ((c.brakeSlide ? 0.93 : 0.51) + (1 - grip) * 0.39);
  c.slip = approach(c.slip || 0, target, dt * (target ? 2.25 : 1.65 * grip + 1 - slide));
  c.v = approach(c.v, 0, dt * Math.abs(c.slip) * (3 + 0.12 * v));
  if (drift && slide) turn = clamp(turn * 0.72 + drift * 0.85, -1, 1);
  const lateral = corner * grip * (braking ? 0.78 : 1 - 0.08 * Math.abs(c.throttle));
  const lock = Math.min(0.7, Math.atan2(wheelbase * lateral, v * v));
  const desired = turn * lock;
  c.steer = approach(
    c.steer || 0,
    desired,
    dt * (!desired || desired * c.steer < 0 ? 4.5 : Math.min(3.6, 10 * lock)),
  );
  const omega = (c.v * Math.tan(c.steer)) / wheelbase;
  c.lean = clamp((omega * c.v) / 15, -1, 1);
  c.pitch = (c.pitch || 0) * 0.75 + clamp(slope + (c.v - old) * 0.076, -0.27, 0.27) * 0.25;

  // Recover along this deck, including on bends and in reverse. A fresh
  // steering input can take over once the car is clear of the barrier.
  if (c.recovery && (road?.id !== c.recovery.id || !c.v || ((turn || drift) && road.d < road.p.width * 0.32)))
    delete c.recovery;
  if (c.recovery) {
    const { sign } = c.recovery;
    const here = point(road.p, road.s);
    // Follow the local tangent, correcting the signed cross-track error.
    // A distant centre point cuts the corner and never centres on tight bends.
    const tangent = point(road.p, road.s + v * sign * dt * 0.5).a + (sign < 0 ? Math.PI : 0);
    const cross = (c.z - here.z) * Math.cos(tangent) - (c.x - here.x) * Math.sin(tangent);
    const correction = clamp(-Math.atan2(cross, Math.max(6, v * 0.32)), -0.46, 0.46);
    c.a = tangent + (c.v < 0 ? Math.PI : 0);
    if (road.d < 0.45) delete c.recovery;
    else c.a += correction;
    c.steer = c.slip = c.lean = 0;
    return c.a;
  }
  const yaw = dt * (omega + c.slip * slide * (c.brakeSlide ? 2.55 : 1.27));
  c.a += yaw;
  // Rotate around the rear axle. During a slide, travel lags the nose.
  return c.a - yaw * 0.5 - c.slip + Math.atan(Math.tan(c.steer) * 0.5);
}

// Check the full projected body on the current deck. Keep a small clearance
// for the reflectors and the thickness of the rail on the outside of curves.
export function barrierContact(c, road, x = c.x, z = c.z) {
  if (!road?.p || road.d < road.p.width / 2 - 3.4) return;
  const q = point(road.p, road.s);
  const nx = -Math.sin(q.a),
    nz = Math.cos(q.a);
  const offset = (z - q.z) * nz + (x - q.x) * nx;
  const side = Math.sign(offset);
  const angle = c.a - q.a;
  const radius = halfWidth(c) * Math.abs(Math.cos(angle)) + halfLength(c) * Math.abs(Math.sin(angle));
  const overlap = Math.abs(offset) + radius + 0.32 - road.p.width / 2;
  if (overlap <= 0 || road.id === 'R') return;
  if (!hasBarrier(road.p, side, q)) {
    if (road.id.startsWith('A') && Math.abs(q.z) <= 9) return;
    // The painted openings extend beyond the actual paved overlap. Only
    // cross where the next deck supports the wheels at this elevation.
    const edge = side * (road.p.width / 2 + 0.05);
    const other = nearby(q.x + nx * edge, q.z + nz * edge);
    if (other.some((r) => r.id !== road.id && Math.abs(r.y - q.y) < 1.4)) return;
  }
  return { q, side, nx, nz, overlap };
}

export function rebound(c, road, x, z, tick) {
  const contact = barrierContact(c, road, x, z);
  if (!contact) return false;
  const { q, side, nx, nz } = contact;
  const dx = x - c.x,
    dz = z - c.z;
  const normal = side * (dx * nx + dz * nz);
  if (normal < 0 && !barrierContact(c, road)) return false;
  const speed = Math.abs(c.v);
  const fraction = clamp(normal / (Math.hypot(dx, dz) || 1), 0, 1);
  const impact = speed * fraction;
  const sign = Math.sign(dx * nz - dz * nx || Math.cos(c.a - q.a)) || 1;
  if (impact > 1) c.impact = { tick, speed: impact, metal: true };
  if (impact >= 6) dent(c, impact * 0.72, Math.sign(c.v), side * Math.sign(Math.cos(c.a - q.a)) * 0.8);
  resetHandling(c);
  c.v *= 0.87 - 0.55 * fraction;
  if (c.v) c.recovery = { id: road.id, sign };
  c.a =
    q.a +
    (sign < 0 ? Math.PI : 0) +
    (c.v < 0 ? Math.PI : 0) -
    (c.v ? sign * side * (0.16 + 0.28 * fraction) : 0);
  // Turning away swings the rear corner out. Also clear it when a legacy
  // save has left the car straddling the wall, even at zero speed.
  const rear = barrierContact(c, road);
  if (rear) {
    c.x -= nx * side * (rear.overlap + 0.03);
    c.z -= nz * side * (rear.overlap + 0.03);
  }
  return true;
}

// Pitch follows the road. Keep the signed wheel lift independent so a hill
// never triggers a stunt. Holding the throttle sustains it even at top speed.
export function balanceMotorcycle(c, throttle, braking, dt) {
  const speed = Math.max(0, c.v);
  const target = braking
    ? -0.5 * clamp((speed - 0.5) / 6, 0, 1)
    : 0.62 * clamp(throttle, 0, 1) * clamp(speed / 3, 0, 1);
  const lift = c.wheelLift || 0;
  const rate = braking ? 3.5 : target ? 1.65 : 2.25;
  c.wheelLift = approach(lift, target, rate * dt);
  if (!speed) c.lean = 0;
}
