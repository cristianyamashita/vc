import { oval, onTrack, trackRoll } from './speedway.js';
import { roadWidth } from './districts.js';
import { onLocalStreet, onMedian, novaParking } from './world.js';
import { plazaAt } from './plazas.js';
import { travelHeading } from './motion.js';
// Adapted from Tokyo Stroll's driving.js. All motion, including slide and
// suspension, runs on the same fixed clock in solo play and in shared rooms.
import { dent, halfWidth, halfLength } from './contacts.js';
import { neighborhoodModels, axleLayout, bodyType, hasPilot, isCar, isHeavy, isTesla } from './drivetrain.js';
import { street, onAccess, bayOffset, clamp, point, nearby, hasBarrier } from './world.js';

const approach = (value, target, amount) => value + clamp(target - value, -amount, amount);
export const specs = {
  ...neighborhoodModels,
  boxTruck: { corner: 8.1, pull: 5.2, brake: 12, wheelbase: 5.1, track: 2 },
  flatbed: { corner: 8.7, pull: 5.6, brake: 12, wheelbase: 5.1, track: 2 },
  bus: { corner: 8.4, pull: 4.6, brake: 11, wheelbase: 4.9, track: 2 },
  vezel: { corner: 12.4, pull: 8.4, brake: 17, wheelbase: 2.61, track: 1.54 },
  modely: { corner: 12.1, pull: 8.7, brake: 17, wheelbase: 2.89, track: 1.636 },
  model3: { corner: 13.2, pull: 9.1, brake: 18, wheelbase: 2.83, track: 1.676 },
  tesla: { corner: 13.8, pull: 9.3, brake: 18, wheelbase: 2.83, track: 1.676 },
  cybertruck: { corner: 11.7, pull: 8.1, brake: 16, wheelbase: 3.44, track: 1.75 },
  car: { corner: 12.6, pull: 10.4, wheelbase: 2.83, track: 1.676 },
  taxi: { corner: 11.8, pull: 9.8, wheelbase: 2.7, track: 1.526 },
  suv: { corner: 10.9, pull: 9.2, wheelbase: 2.83, track: 1.676 },
  lancer: { corner: 14.8, pull: 12.6, brake: 16.8, wheelbase: 2.625, track: 1.515 },
  supra: { corner: 13.7, pull: 13.5, brake: 17, wheelbase: 2.55, track: 1.53 },
  gtr: { corner: 15.5, pull: 15.6, brake: 19, wheelbase: 2.78, track: 1.6 },
  rx7: { corner: 15, pull: 12.9, brake: 17.4, wheelbase: 2.425, track: 1.46 },
  sport: { corner: 14.2, pull: 12.2, wheelbase: 2.83, track: 1.676 },
  lamborghini: { corner: 15.6, pull: 15.2, brake: 21, wheelbase: 2.83, track: 1.676 },
  ferrari: { corner: 15.9, pull: 14.7, brake: 21, wheelbase: 2.83, track: 1.676 },
  hilux: { corner: 10.5, pull: 8.8, brake: 16, wheelbase: 3.08, track: 1.75 },
  fordGT: { corner: 15.4, pull: 14.9, brake: 20, wheelbase: 2.83, track: 1.676 },
  mustang: { corner: 13.6, pull: 13.5, brake: 19, wheelbase: 2.83, track: 1.676 },
};

// Match the raised panels, rounded corners and parking bay in streets.js.
export const pavement = (x, z) => sidewalk(x, z) || (Math.abs(z) < 64 && Math.abs(x) < 560 && !!plazaAt(x, z));
function sidewalk(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 1615) return false;
  const dx = Math.abs(x) < 100 ? Infinity : street(x),
    dz = street(z);
  const rx = roadWidth(false, Math.round(x / 200) * 200, z),
    rz = roadWidth(true, Math.round(z / 200) * 200, x);
  if (dx < rx || dz < rz || onAccess(x, z) || onLocalStreet(x, z, 4)) return false;
  const { aisle } = novaParking;
  if (Math.abs(z - aisle.z) < aisle.d / 2 && Math.abs(x - aisle.x) <= aisle.w / 2) return false;
  if (dx < rx + 2 && dz < rz + 2) return (rx + 2 - dx) ** 2 + (rz + 2 - dz) ** 2 <= 4;
  if (dx < rx + 2 || (dz >= 15 && dx < 15 && Math.abs(z) < 1590)) return true;
  if (Math.abs(x) > 1590) return false;
  if (Math.abs(z) < 22 && z > 0 && z < 10 + bayOffset(x)) return false;
  const outside =
    Math.abs(x) < 81 ? 12.55 : Math.abs(z) < 22 && Math.abs(x) < 600 ? (z < 0 && x < -200 ? 21.8 : 20) : 15;
  return dz < outside;
}

// Wheel order matches the models, rear then front on each side.
export function wheelHeights(c, dimensions = specs[bodyType(c)]) {
  const { wheelbase, track } = dimensions ?? {
    wheelbase: c.type === 'moto' ? 1.42 : 1.194,
    track: 0,
  };
  const heights = track ? [0, 0, 0, 0] : [0, 0];
  if (c.floor !== 'G') return heights;
  const cos = Math.cos(c.a),
    sin = Math.sin(c.a);
  for (let i = 0; i < heights.length; i++) {
    const x = ((i & 1 ? 1 : -1) * wheelbase) / 2,
      z = ((i & 2 ? 1 : -1) * track) / 2;
    const X = c.x + cos * x - sin * z,
      Z = c.z + sin * x + cos * z;
    heights[i] = onMedian(X, Z) ? 0.25 : pavement(X, Z) ? 0.07 : 0;
  }
  return heights;
}
export function contactMask(c) {
  return wheelHeights(c).reduce((mask, h, i) => mask | (h ? 1 << i : 0), 0);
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

export function resetClutch(c) {
  delete c.rev;
  delete c.clutchOpen;
  delete c.wheelspin;
}

export function resetHandling(c, stopped = false) {
  // A stopped car can still be revving or recoiling from an impact.
  if (stopped) delete c.wheelspin;
  else {
    delete c.recoil;
    resetClutch(c);
  }
  c.loadShift = c.rollRate = 0;
  delete c.axleMotion;
  c.keyHold = c.slideTime = c.slideSide = c.yawRate = 0;
  c.slip = c.steer = c.lean = c.throttle = 0;
  if (c.type === 'moto') {
    c.wheelLift = c.hardBrakeTime = 0;
    c.wheelie = false;
    c.braking = false;
  }
  c.brakeSlide = false;
  delete c.recovery;
  delete c.bounce;
  delete c.skid;
}

export function drivingSpecs(c) {
  const base = specs[bodyType(c)];
  if (!c.mods) return base;
  return {
    ...base,
    corner: base.corner * (c.mods.wing ? 1.25 : 1) * (c.mods.tires ? 1.15 : 1),
    pull: base.pull * (c.mods.turbo ? (c.mods.turbo2 ? 1.45 : 1.2) : 1),
    brake: (base.brake ?? 16) * (c.mods.brakes ? 1.25 : 1),
  };
}

// At low speed the centre follows an arc offset from the rear axle.
// Share its heading and curvature with the parking camera.
function rollingArc(steer, wheelbase, front) {
  const tangent = Math.tan(steer);
  const offset = Math.atan(front * tangent);
  return { offset, curvature: (Math.cos(offset) * tangent) / wheelbase };
}

// Follow a point on the rear bumper at constant steering lock. The result
// is in metres to the right and behind the current centre of the vehicle.
export function reversePath(c) {
  const { wheelbase } = drivingSpecs(c);
  const steer = c.steer || 0;
  const axles = c.axleMotion ?? (!isHeavy(c) && !onTrack(c));
  const { offset, curvature } = axles
    ? rollingArc(steer, wheelbase, axleLayout(c).front)
    : { offset: Math.atan(Math.tan(steer) * 0.5) - (c.slip || 0), curvature: Math.tan(steer) / wheelbase };
  const rear = halfLength(c);
  return (distance, lateral) => {
    // Integrate driveCar's travel direction along the arc, then rotate the bumper.
    const turn = distance * curvature;
    const chord = curvature ? (2 * Math.sin(turn / 2)) / curvature : distance;
    const heading = turn / 2 - offset;
    const sin = Math.sin(turn),
      cos = Math.cos(turn);
    return [
      chord * Math.sin(heading) + rear * sin + lateral * cos,
      chord * Math.cos(heading) + rear * cos - lateral * sin,
    ];
  };
}

// Blend in the high-speed steering rack from 120 to 240 km/h. The
// service vehicles keep their original wheel travel and load limits.
export function steeringSpeed(c) {
  if (!c || !(c.v > 120 / 3.6) || isHeavy(c) || !isCar(c)) return 0;
  const u = Math.min(1, (c.v * 3.6) / 120 - 1);
  return u * u * (3 - 2 * u);
}
export const steeringGain = (speed) => 1 + 0.4 * speed;

// Ignore small horizontal movements while pushing the stick forwards.
// Keep full lock at the rim so a thumb can still hold a banked turn.
export function stickTurn(axis, speed) {
  const dead = 0.08 * speed;
  const u = Math.max(0, (Math.abs(axis) - dead) / (1 - dead));
  return Math.sign(axis) * u * (1 - 0.4 * speed * (1 - u));
}

function steerWheels(previous, desired, lock, speed, dt) {
  const crossing = desired * previous < 0;
  if (!speed) {
    const rate = !desired || crossing ? 4.5 : Math.min(3.6, 10 * lock);
    return approach(previous, desired, dt * rate);
  }
  // At speed, measure travel in fractions of available lock. Centre
  // quickly, then build opposite lock progressively even on a key reversal.
  if (!desired || crossing || Math.abs(desired) < Math.abs(previous)) {
    const centreTime = speed * 0.065;
    const target = crossing ? desired * (1 - speed) : desired;
    return approach(previous, target, (dt * Math.max(Math.abs(previous), lock)) / centreTime);
  }
  return approach(previous, desired, (dt * lock) / (0.1 + speed * 0.13));
}

// Load on the tyres increases as a car turns into the bank. Use a
// load-sensitive friction limit and bound it even on the steepest line.
function bankedLimit(c, turn, base, gripLimit) {
  const roll = trackRoll(c) * Math.sign(turn);
  const support = 9.81 * Math.sin(roll);
  const dz = c.z - clamp(c.z, oval.north, oval.south);
  if (roll <= 0 || !dz || c.v <= 0 || !onTrack(c)) return Math.max(0.5, gripLimit + support);
  const dx = c.x - oval.x;
  const r = Math.hypot(dx, dz);
  const outward = (c.v * (dx * Math.cos(c.a) + dz * Math.sin(c.a))) / r;
  // Limit the extra steering available to a held key as the car settles
  // onto the arc, so the added grip won't fling it across the inside edge.
  const demand = (c.v * c.v) / r + 2.2 * outward + Math.max(0, r - oval.radius - 6);
  const slope = Math.tan(roll);
  const loaded = (base + 9.81 * slope) / Math.max(0.18, 1 - (0.8 * base * slope) / 9.81);
  return Math.max(base + support, Math.min(Math.max(gripLimit, loaded), demand));
}

// How much of the tighter arc a key held for this long asks for, and that arc.
export function keyEffort(held) {
  const ramp = clamp((Math.abs(held) - 0.07) / 0.28, 0, 1);
  return ramp * ramp * (3 - 2 * ramp);
}
export function heldLock(steering, corner, wheelbase, grip, v, lock, rack, now = v) {
  const rate = ((steering === 2 ? 1.38 : 1) * Math.sqrt(corner / 12.6) * grip) / Math.max(1, v / 30);
  const tight = Math.atan2(wheelbase * rate, Math.max(1, now));
  // Allow for tyre slip at speed so the steering still loads both axles.
  const extra = (steering === 2 ? 0.047 : 0.018) * clamp((v - 10) / 25, 0, 1);
  return Math.max(lock, Math.min(0.7, tight + extra + rack));
}

export function driveLimit(c, gears, boost) {
  return ((c.fast ? gears.fast : gears.slow) * (boost ? 1.15 : 1)) / 3.6;
}

// Use the same countersteer on the physical tyres and the visible wheels.
export function roadSteer(steer, slip, drift) {
  return steer - (drift ? 0.72 * slip : 0.85 * (slip - clamp(slip, -0.055, 0.055)));
}

// Single-track tyre model. Forces are divided by mass (m/s²), inertia by
// mass (m²). The velocity vector and chassis heading evolve independently.
function tyreForce(angle, stiffness, limit) {
  const force = angle * stiffness;
  return force / Math.sqrt(Math.sqrt(1 + (force / Math.max(0.01, limit)) ** 4));
}

function driveAxles(c, layout, wheelbase, grip, corner, acceleration, braking, drift, dt) {
  const v = c.v;
  const { front, height, bias } = layout;
  const a = wheelbase * (1 - front), b = wheelbase * front;
  // A short wheelbase still carries the engine and spare beyond the axles.
  const inertia = 0.23 * Math.max(2.35, wheelbase) ** 2;
  const shift = clamp(((drift ? 0.45 : 1) * acceleration * height) / (9.81 * wheelbase), -0.2, 0.19);
  c.loadShift = shift + ((c.loadShift || 0) - shift) * Math.exp(-dt * 9);
  const weight = front - c.loadShift;
  const capacity = corner * grip;
  // Braking uses both axles. On power, only driven tyres spend lateral
  // grip on acceleration. Reserve some steering authority under ABS.
  const demand = braking ? Math.min(capacity * 0.78, Math.abs(acceleration)) : Math.max(0, acceleration);
  const split = braking ? Math.min(0.85, weight + 0.08) : bias;
  const budget = (load, drive) => {
    const available = capacity * load;
    const use = Math.min(0.94, (demand * drive) / available);
    return available * Math.sqrt(1 - use ** 2);
  };
  const frontGrip = budget(weight, split);
  const rearGrip = budget(1 - weight, 1 - split);
  const counter = drift && c.steer * c.slideSide < 0;
  const slideLimit = drift && !counter ? c.slideSide * (0.31 + 0.045 * (1 - bias)) : 0;
  const delta = c.steer;
  const start = c.a;
  const before = c.axleMotion ? c.slip || 0 : 0;
  let slip = before, yaw = c.yawRate || 0;
  // At walking speed use the rolling constraint. The rear axle follows
  // the front through a smaller radius and reverse keeps its correct sign.
  const { offset: low, curvature } = rollingArc(delta, wheelbase, front);
  const rolling = v * curvature;
  const blend = clamp((v - 3) / 4, 0, 1);
  let lateral = v * rolling, loss = 0;
  if (!blend) {
    yaw = rolling;
    slip = -low;
    c.a += yaw * dt;
  } else {
    // Short substeps keep the stiff tyre response stable at a 30 Hz game tick.
    const steps = Math.ceil(dt * 120);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const forward = v * Math.cos(slip);
      const side = -v * Math.sin(slip);
      // Assist the driver with countersteer when the rear starts sliding.
      const excess = slip - clamp(slip, -0.055, 0.055);
      const steer = roadSteer(delta, slip, drift);
      const alphaF = steer - Math.atan2(side + a * yaw, forward);
      const alphaR = -Math.atan2(side - b * yaw, forward);
      const f = tyreForce(alphaF, 175 * front, frontGrip);
      const r = tyreForce(alphaR, 205 * (1 - front), rearGrip * (drift ? 0.84 : 1));
      lateral = f * Math.cos(steer + slip) + r * Math.cos(slip);
      // Energy spent scrubbing the tyres. The sliding brake already
      // accounts for drag during a handbrake manoeuvre.
      if (!drift && !braking) loss += (f * Math.sin(alphaF) + r * Math.sin(alphaR)) * h;
      const moment = (a * f * Math.cos(steer) - b * r) / inertia;
      // A limited yaw damper represents stability control. Under power a
      // rear-drive car can still rotate more than a front-drive car.
      const reference = clamp(rolling, -capacity / v, capacity / v);
      const rate = yaw - lateral / v;
      const damping = drift
        ? (counter ? 81 : 24) * (slideLimit - slip) - (counter ? 15 : 10) * rate - 0.85 * moment
        : (reference - yaw) * 4 - rate * 3 - excess * (delta * slip < 0 ? 145 : 70);
      const next = yaw + (moment + damping) * h;
      const mean = (yaw + next) / 2;
      c.a += mean * h;
      slip += (mean - lateral / v) * h;
      yaw = next;
    }
    if (blend < 1) {
      c.a = start + (c.a - start) * blend + rolling * dt * (1 - blend);
      yaw = rolling + (yaw - rolling) * blend;
      slip = -low + (slip + low) * blend;
    }
  }
  if (loss > 0.001) c.v = approach(v, 0, loss * blend);
  if (Math.abs(slip) < 0.0001 && Math.abs(yaw) < 0.001 && !delta) slip = yaw = 0;
  c.axleMotion = true;
  c.yawRate = yaw;
  c.slip = slip;
  const roll = -clamp((lateral * height) / 7.5, -1, 1);
  c.lean = roll + ((c.lean || 0) - roll) * Math.exp(-dt * 8);
  // Rolling constrains the entire step, including the first tick in reverse.
  return !blend ? (start + c.a) / 2 + low : (start + c.a - before - slip) / 2;
}

// With lane assist the road itself takes the car around a bend, at any speed and
// in any weather: `input.arc` is that bend, in 1/m to the right. Below this
// speed, in m/s, the tyres are always enough.
export const laneHold = 8;
function carry(c, arc, layout, wheelbase, dt) {
  // Go on in the direction in which the car already moves.
  const start = c.a, from = travelHeading(c), to = from + arc * c.v * dt;
  const lateral = arc * c.v * c.v;
  const ease = (value, target, rate) => target + ((value || 0) - target) * Math.exp(-dt * rate);
  c.keyHold = 0;
  c.loadShift = ease(c.loadShift, 0, 9);
  c.steer = ease(c.steer, Math.atan(wheelbase * arc), 16);
  c.axleMotion = !!layout;
  // The nose points a little into the bend, as it does on its tyres.
  c.slip = ease(c.slip, layout ? clamp(lateral / 300, -0.05, 0.05) : 0, 7);
  c.a = to + c.slip - (layout ? 0 : Math.atan(Math.tan(c.steer) * 0.5));
  c.yawRate = (c.a - start) / dt;
  c.lean = layout ? ease(c.lean, -clamp((lateral * layout.height) / 7.5, -1, 1), 8) : ease(c.lean, clamp(lateral / 15, -1, 1), 8);
  return (from + to) / 2;
}

// Q disconnects the engine. Latch the clutch position while both keys
// are held so a launch keeps pulling, and a coasting car can't self-launch.
export function updateClutch(c, go, rev, braking, dt) {
  // Room inputs from an older client may still request a rev in an EV.
  if (isTesla(c)) {
    if (c.rev || c.wheelspin || c.clutchOpen != null) resetClutch(c);
    return go;
  }
  if (rev && go > 0) c.clutchOpen ??= c.v !== 0;
  else delete c.clutchOpen;
  if (c.clutchOpen) go = 0;

  if (rev && !go) {
    c.rev = approach(c.rev || 0, 1, dt * 2.2);
  } else if (go > 0 && !braking && !c.v && c.rev > 0.12) {
    // Stored engine speed takes up the slack immediately. Keep longitudinal
    // wheelspin separate from the sideways slip that turns the car.
    c.wheelspin = c.rev;
    c.throttle = go * c.rev;
    delete c.rev;
    return go;
  } else if (c.rev) {
    c.rev = approach(c.rev, 0, dt * 2.6);
    if (!c.rev) delete c.rev;
  }
  if (c.wheelspin) {
    c.wheelspin = go > 0 && !braking ? approach(c.wheelspin, 0, dt * 1.8) : 0;
    if (!c.wheelspin) delete c.wheelspin;
  }
  return go;
}

// Stable profile id used by browser preferences and room input.
export const arcadeSteering = 3;

// Arcade steers the direction of travel. A short press makes a lane
// correction, while a held key asks for a tighter arc. The body can still
// rotate relative to the path without pushing the car into the opposite lane.
function arcadeTurn(c, turn, layout, corner, wheelbase, grip, braking, dt) {
  const v = c.v;
  const held = (c.keyHold || 0) * turn > 0 ? Math.abs(c.keyHold) : 0;
  c.keyHold = turn * Math.min(0.5, held + dt);
  const fast = clamp((v - 14) / 34, 0, 1);
  const ramp = clamp((Math.abs(c.keyHold) - 0.055) / (0.17 + 0.1 * fast), 0, 1);
  const effort = ramp * ramp * (3 - 2 * ramp);
  const response = 0.54 - 0.41 * fast;
  // A short tap has the same arc at speed. Only a committed turn gains lock.
  const highway = clamp((v - 23) / 17, 0, 1);
  const heldTurn = clamp((Math.abs(c.keyHold) - 0.1) / 0.14, 0, 1);
  const bite = response + (1 - response) * effort + highway * heldTurn * 0.22;
  const previous = c.yawRate || 0;
  const reversing = previous * turn < 0;
  const drift = c.brakeSlide;
  const counter = drift && turn * c.slideSide < 0;
  const balance = 1 + (0.5 - layout.bias) * 0.1 * Math.abs(c.throttle);
  const traction = Math.sqrt(grip) * clamp(Math.sqrt(corner / 13), 0.9, c.mods?.tires ? 1.18 : 1.1);
  // Limit rotation at speed, without making the turning radius grow as v².
  const rate = Math.min(v / 5.5, 1.26, 26 / v) * balance * (braking ? 0.76 : 1);
  const slideRate = Math.min(v / 11.5, 1.53, 36 / v);
  // The opposite key catches the rear before it starts a new bend.
  const target = turn * traction * (counter ? 0.3 * slideRate : drift ? slideRate : rate * bite);
  // A new direction gets its first arc immediately. Carrying the old yaw into
  // the midpoint would keep the car turning the wrong way for another tick.
  // Keep the existing weight transfer and countersteer during a slide.
  const entry = reversing && !drift ? 0 : previous;
  let gain = held ? 17 : 40;
  if (!turn) gain = 39 + 12 * highway;
  else if (drift) gain = reversing ? 32 + 8 * highway : 10;
  const yaw = target + (entry - target) * Math.exp(-gain * dt);
  c.yawRate = Math.abs(yaw) < 0.001 ? 0 : yaw;
  c.steer = clamp(Math.atan2(wheelbase * c.yawRate, v), -0.7, 0.7);

  const start = c.a - (c.slip || 0);
  const arc = dt * (entry + c.yawRate) * 0.5;
  const slip =
    drift && !counter
      ? c.slideSide * (0.34 - 0.032 * layout.bias) * Math.abs(turn)
      : c.yawRate * (0.046 - 0.021 * layout.bias) * clamp((v - 4) / 8, 0, 1);
  const settle = counter ? 17 : drift ? 5 * Math.min(1, c.slideTime * 4) : 12;
  c.slip = slip + ((c.slip || 0) - slip) * Math.exp(-settle * dt);
  if (Math.abs(c.slip) < 0.001 && !turn) c.slip = 0;
  c.a = start + arc + c.slip;
  c.loadShift = 0;
  c.axleMotion = true;
  const roll = -clamp((v * yaw * layout.height) / 12, -1, 1);
  c.lean = roll + ((c.lean || 0) - roll) * Math.exp(-11 * dt);
  return start + arc * 0.5;
}

export function driveCar(c, go, turn, braking, drift, grip, slope, gears, road, dt, boost = false, input = {}) {
  const { corner, pull, wheelbase, brake = 16 } = drivingSpecs(c);
  const load = c.cargo ? 0.8 : 1;
  const old = c.v,
    v = Math.abs(old);
  const limit = driveLimit(c, gears, boost);
  go = updateClutch(c, go, input.rev === 1 && !input.pilot, braking, dt);
  // Keep the calibrated banked track, service vehicles and autopilot on their own controls.
  const manual = !isHeavy(c) && !(input.pilot === 1 && hasPilot(c));
  const layout = manual && (drift || !onTrack(c)) ? axleLayout(c) : null;
  const steering = input.steering;
  const keyboard = layout && (steering === 1 || steering === 2);
  // Reverse keeps the rolling axle geometry used by the parking guides.
  const arcade = layout && steering === arcadeSteering && !c.recovery;
  // Space supplies both brake and a side. S alone never initiates a slide.
  const engaged = c.brakeSlide && c.slideSide;
  const drifting = manual && go >= 0 && !!drift && old >= (engaged ? 5 : 30 / 3.6);
  c.brakeSlide = manual ? drifting : !!(braking && drift && old >= (c.brakeSlide ? 5 : 10));
  c.slideTime = drifting ? Math.min(1, (engaged ? c.slideTime || 0 : 0) + dt) : 0;
  c.slideSide = drifting ? (braking && engaged ? engaged : Math.sign(drift)) : 0;
  if (drifting && !turn && !braking) turn = c.slideSide;
  if (drifting) braking = false;
  if (manual) drift = c.slideSide;
  if (braking && !c.brakeSlide) drift = 0;
  const arc = !drifting && !c.recovery && old >= laneHold && Number.isFinite(input.arc) ? clamp(input.arc, -0.25, 0.25) : undefined;
  c.throttle = braking || !go ? 0 : approach(c.throttle || 0, go, dt * 6);
  if (braking) c.v = approach(old, 0, dt * (c.brakeSlide ? 8 : brake) * grip * load);
  else {
    const ratio = c.fast && go > 0 ? 0.7 + 0.3 * clamp((v * 3.6) / gears.slow, 0, 1) : 1;
    const power = drifting ? (arcade ? 0.24 : 0.19) : boost && go > 0 ? 1.5 : 1 + 0.32 * (c.wheelspin || 0);
    let acceleration = c.throttle * pull * power * load * ratio * (1 - 0.55 * c.damage) * grip;
    if (layout && acceleration > 0) {
      // Solve the driven axle's traction limit with longitudinal weight transfer.
      const mu = corner * grip;
      const transfer = (mu * layout.height) / (9.81 * wheelbase);
      const front = (mu * layout.front) / (layout.bias + transfer);
      const rear = (mu * (1 - layout.front)) / Math.max(0.01, 1 - layout.bias - transfer);
      // Stage II adds boost progressively once rolling, without bypassing launch grip.
      const boostGrip = c.mods?.turbo && c.mods.turbo2 && !drifting ? 0.12 * clamp((v - 8) / 22, 0, 1) : 0;
      const traction = Math.min(front, rear) * (1 + boostGrip);
      // Traction control feeds power back in as the lateral load comes off.
      const demand = keyboard && turn ? clamp(Math.abs(c.keyHold || 0) / 0.34, 0, 1) : 0;
      const reserve = arc !== undefined ? 1 : Math.sqrt(1 - 0.88 * Math.max(demand, Math.abs(clamp(c.lean || 0, -1, 1))) ** 2);
      acceleration = Math.min(acceleration, traction * reserve);
      if (arcade && arc === undefined && !drifting && turn) {
        // Restrict drive torque only once the turn is committed.
        const held = (c.keyHold || 0) * turn > 0 ? Math.abs(c.keyHold) : 0;
        acceleration *= 1 - 0.92 * clamp((held - 0.1) / 0.2, 0, 1) * clamp((v - 10) / 10, 0, 1);
      }
    }
    c.v = go ? old + acceleration * dt : approach(old, 0, dt * (1.5 + 0.0008 * v * v));
    if (v > 0.4 && c.v) c.v -= 9.81 * slope * dt;
    c.v = approach(c.v, 0, dt * count(c.wheelsUp || 0) * 0.25 * Math.min(5, 0.42 + 0.082 * v * v));
  }
  c.v = clamp(c.v, -9, Math.max(limit, old - 8 * grip * dt));
  if ((braking || !go) && Math.abs(c.v) < 0.14) c.v = 0;

  if (arc !== undefined) {
    c.pitch = (c.pitch || 0) * 0.75 + clamp(slope + (c.v - old) * 0.076, -0.27, 0.27) * 0.25;
    return carry(c, arc, layout, wheelbase, dt);
  }

  const slide = clamp((old - 3.5) / 6, 0, 1);
  const counter = (c.slip || 0) * turn < 0;
  if (!layout) {
    if (c.axleMotion) {
      // Changing to the banked track or autopilot must not turn a
      // small rolling angle into a drift request.
      c.slip = c.loadShift = 0;
    }
    c.axleMotion = false;
    const target = drift * slide * ((c.brakeSlide ? 0.93 : 0.51) + (1 - grip) * 0.39);
    c.slip = approach(c.slip || 0, target, dt * (target ? 2.25 : 1.65 * grip + 1 - slide));
    c.v = approach(c.v, 0, dt * Math.abs(c.slip) * (3 + 0.12 * v));
    if (drift && slide) turn = clamp(turn * 0.72 + drift * 0.85, -1, 1);
  } else if (drifting) {
    // The initial handbrake pull scrubs speed even under power. Ease
    // the extra braking away as the slide settles and the tires roll.
    const entry = Math.max(0, 1 - c.slideTime / 0.85);
    const stockBrake = specs[bodyType(c)].brake ?? 16;
    const handbrakeDrag = Math.min(stockBrake, v * (arcade ? 0.72 : 0.88)) * entry * grip;
    const tireDrag = 0.5 + v * (arcade ? 0.135 : 0.16);
    c.v = approach(c.v, 0, dt * (handbrakeDrag + tireDrag));
    turn = clamp(turn * 0.82 + drift * 0.18, -1, 1);
  }
  c.pitch = (c.pitch || 0) * 0.75 + clamp(slope + (c.v - old) * 0.076, -0.27, 0.27) * 0.25;
  if (arcade && c.v > 0) return arcadeTurn(c, turn, layout, corner, wheelbase, grip, braking, dt);

  // Keep taps precise. Holding a key asks for a progressively tighter arc.
  // A direction change starts a fresh ramp, even without a neutral tick.
  const sustained = keyboard && turn && !drift && old > 5;
  const duration = (c.keyHold || 0) * turn > 0 ? Math.abs(c.keyHold) : 0;
  c.keyHold = sustained ? Math.sign(turn) * Math.min(0.5, duration + dt) : 0;
  const effort = keyEffort(c.keyHold);
  const base = corner * grip * (braking ? 0.78 : 1 - 0.08 * Math.abs(c.throttle));
  const speed = drift || (!layout && c.slip) ? 0 : steeringSpeed(c);
  const gripLimit = base * steeringGain(speed);
  const lateral = c.x < -4000 && turn ? bankedLimit(c, turn, base, gripLimit) : gripLimit;
  // At extreme speeds the rolling angle alone is smaller than the
  // front tyre slip needed to load the axle.
  const rack = layout ? 0.07 * speed ** 6 : 0;
  const lock = Math.min(0.7, Math.atan2(wheelbase * lateral, v * v) + rack);
  // Use a speed-dependent turn rate for digital controls. With a pure
  // lateral-force limit the turn radius grows as speed squared.
  let available = lock;
  if (drifting) {
    // Aim for a street-corner radius at city speeds. Cap the turn rate
    // on faster approaches so a sustained input stays controllable.
    const radius = 13.5 * Math.sqrt(12.6 / corner) / Math.sqrt(grip);
    const maxRate = 1.85 * Math.sqrt(grip) / Math.max(1, c.v / 32);
    available = Math.atan2(wheelbase, Math.max(radius, c.v / maxRate));
  } else if (effort) {
    available += effort * (heldLock(steering, corner, wheelbase, grip, v, lock, rack, Math.abs(c.v)) - lock);
  }
  const desired = turn * available;
  // Quick initial bite, then ease into the limit. A reversal unwinds the
  // front wheels immediately, while body rotation settles over a few ticks.
  const steer = c.steer || 0;
  const highway = !keyboard && !drifting ? 0 : clamp((v - 12) / 25, 0, 1);
  const reversing = steer * desired < 0;
  let response = keyboard ? 17 : 13 - 3 * highway;
  if (reversing) response = keyboard ? 32 : 19;
  else if (drifting && !counter) response = 7 + 10 * c.slideTime;
  const bounded = clamp(steer, -available, available);
  // Preserve the small first step for a single high-speed key tap.
  if (!drifting && (!keyboard || (speed && !steer))) {
    const first = layout && speed && !steer;
    c.steer = steerWheels(steer, desired, first ? lock - rack : lock, speed, dt);
  } else if (desired) c.steer = desired + (bounded - desired) * Math.exp(-response * dt);
  else {
    const returnRate = keyboard ? Math.max(lock * 9, Math.abs(steer) * 18) : lock * 9;
    c.steer = approach(keyboard ? steer : bounded, 0, dt * returnRate);
  }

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
    c.steer = c.slip = c.lean = c.keyHold = c.slideSide = c.slideTime = c.yawRate = 0;
    c.brakeSlide = false;
    delete c.axleMotion;
    return c.a;
  }
  if (layout) {
    return driveAxles(c, layout, wheelbase, grip, corner, (c.v - old) / dt, braking, drifting, dt);
  }
  const omega = (c.v * Math.tan(c.steer)) / wheelbase;
  c.lean = clamp((omega * c.v) / 15, -1, 1);
  c.yawRate = omega;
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
    if (road.id.startsWith('A') && road.s <= 9) return;
    // The painted openings extend beyond the actual paved overlap. Only
    // cross where the next deck supports the wheels at this elevation.
    const edge = side * (road.p.width / 2 + 0.05);
    const other = nearby(q.x + nx * edge, q.z + nz * edge);
    if (other.some((r) => r.id !== road.id && Math.abs(r.y - q.y) < 1.4)) return;
  }
  return { q, side, nx, nz, overlap };
}

// Speed towards a barrier, in m/s, that throws the car back.
const hardRail = 10;
export function rebound(c, road, x, z, tick) {
  const contact = barrierContact(c, road, x, z);
  if (!contact) return false;
  const { q, side, nx, nz } = contact;
  const dx = x - c.x,
    dz = z - c.z;
  const normal = side * (dx * nx + dz * nz);
  if (normal < 0) {
    // Pulling away. The tail swings out and scrapes along the wall.
    const tail = barrierContact(c, road);
    if (tail) {
      c.x -= nx * side * (tail.overlap + 0.03);
      c.z -= nz * side * (tail.overlap + 0.03);
    }
    return false;
  }
  const speed = Math.abs(c.v);
  const fraction = clamp(normal / (Math.hypot(dx, dz) || 1), 0, 1);
  const impact = speed * fraction;
  const facing = q.a + (side * Math.PI) / 2;
  // Too hard to steer back into the lane. See ricochet.js.
  if (impact >= hardRail && c.type !== 'moto') return { fraction, normal: facing, impact, hard: true };
  const sign = Math.sign(dx * nz - dz * nx || Math.cos(c.a - q.a)) || 1;
  if (impact > 1) c.impact = { tick, speed: impact, metal: true };
  if (impact >= 6) dent(c, impact * 0.72, Math.sign(c.v), side * Math.sign(Math.cos(c.a - q.a)) * 0.8);
  resetHandling(c);
  c.v *= 0.87 - 0.55 * fraction;
  if (c.v && c.type !== 'moto') c.recovery = { id: road.id, sign };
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
  return { fraction, normal: facing };
}

// At low speed the fork sets the turning circle. Above walking speed
// the rider first rolls the bike, then the lean determines curvature.
export function steerMotorcycle(c, turn, grip, braking, dt, arcade = false) {
  const speed = Math.abs(c.v);
  const blend = clamp((speed - 2) / 6, 0, 1);
  const contact = 1 - 0.88 * Math.min(1, Math.abs(c.wheelLift || 0) / 0.5);
  const limit = 12.8 * grip * contact * (braking ? 0.62 : 1);
  const wanted = Math.atan2(turn * Math.min(limit, speed * speed * 0.23), 9.81);
  const roll = (c.lean || 0) * 0.88;
  let angle;
  if (arcade) {
    // Roll into a bend, but stand the bike up promptly on release or reversal.
    const gain = !turn || turn * roll < 0 ? 21 : 10;
    angle = wanted + (roll - wanted) * Math.exp(-gain * dt);
    c.rollRate = (angle - roll) / dt;
  } else {
    const response = 13 - 4 * blend;
    c.rollRate = (c.rollRate || 0) + ((wanted - roll) * response ** 2 - 2 * response * (c.rollRate || 0)) * dt;
    angle = clamp(roll + c.rollRate * dt, -0.94, 0.94);
  }
  c.lean = angle / 0.88;
  const lateral = clamp(9.81 * Math.tan(angle), -limit, limit);
  const assist = arcade ? 1 + 1.05 * clamp((speed - 8) / 16, 0, 1) : 1;
  const lock = Math.atan2(1.42 * lateral * assist, Math.max(1, speed * speed));
  const slow = approach(c.steer || 0, turn * 0.48 * contact, dt * 2.4);
  c.steer = slow + blend * (lock - slow);
  const yaw = (c.v * Math.tan(c.steer)) / 1.42;
  c.a += yaw * dt;
  return c.a - yaw * dt * 0.5 + Math.atan(0.5 * Math.tan(c.steer));
}

// Check launch and braking speed before this tick's acceleration or deceleration.
export function balanceMotorcycle(c, oldV, throttle, braking, dt) {
  const speed = Math.max(0, c.v);
  if (braking || throttle <= 0 || !speed) c.wheelie = false;
  else if ((c.throttle || 0) <= 0) c.wheelie = c.fast && oldV === 0;
  c.throttle = throttle;

  // A qualifying stop keeps its timer as speed drops, until release or rest.
  const hardBrake = braking && speed > 0 && (c.hardBrakeTime > 0 || oldV >= 120 / 3.6);
  c.hardBrakeTime = hardBrake ? (c.hardBrakeTime || 0) + dt : 0;
  let target = 0;
  if (c.wheelie) target = 0.62 * clamp(speed / 3, 0, 1);
  if (c.hardBrakeTime > 1) target = -0.5 * clamp((speed - 0.5) / 6, 0, 1);
  const lift = c.wheelLift || 0;
  const rate = braking ? 3.5 : target ? 1.65 : 2.25;
  c.wheelLift = approach(lift, target, rate * dt);
  if (!c.v) c.lean = c.rollRate = 0;
}
