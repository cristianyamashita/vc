import {
  at,
  rad,
  clamp,
  terrain,
  hits,
  wrap,
  runway,
  relative,
  bearing,
  distance,
  airports,
  overflights,
  region,
  approachSlope,
} from './geography.js';

export const kt = 1.943844,
  ft = 3.28084;
const g = 9.81;
export const weather = {
  clear: [5, 285, 0.18, 0.04],
  scattered: [9, 260, 0.43, 0.12],
  overcast: [12, 240, 0.82, 0.25],
  wind: [32, 310, 0.35, 0.9],
  rain: [19, 215, 0.92, 0.5],
  snow: [10, 180, 0.85, 0.3],
  storm: [43, 200, 1, 1.55],
};
// Game tuning, SI units. Masses in kg, sea-level thrust in kN and peak fuel flow in kg/h.
function spec(name, type, length, span, radius, empty, load, tank, area, thrust, flow, max, engines, color) {
  const prop = ['piston', 'turboprop'].includes(type);
  return {
    name,
    type,
    length,
    span,
    radius,
    empty,
    load,
    tank,
    area,
    thrust: thrust * 1000,
    flow,
    max,
    engines,
    color,
    prop,
    gearY: radius * (prop ? 2.05 : 2.18),
    fixed: type === 'piston',
    roll: prop ? 60 : type === 'wide' ? 25 : 38,
  };
}
export const fleet = [
  spec('Airbus A320neo', 'airliner', 37.6, 35.8, 1.98, 44300, 18500, 21000, 122, 242, 7900, 189, 2, 0x087e99),
  spec('Boeing 737-800', 'airliner', 39.5, 35.8, 1.88, 41400, 19200, 20800, 125, 236, 7800, 187, 2, 0xc95431),
  spec('Boeing 747-400', 'wide', 70.7, 64.4, 3.25, 183500, 65000, 173000, 541, 1050, 31500, 199, 4, 0x244594),
  spec(
    'Airbus A380-800',
    'wide',
    72.7,
    79.8,
    3.57,
    277000,
    84000,
    254000,
    845,
    1280,
    41800,
    198,
    4,
    0x016658,
  ),
  spec('Boeing 787-9', 'wide', 62.8, 60.1, 2.88, 129000, 45500, 101000, 377, 610, 19000, 202, 2, 0x3c6cd4),
  spec('Embraer E195-E2', 'regional', 41.5, 35.1, 1.5, 35200, 15500, 13700, 103, 204, 6200, 182, 2, 0x773988),
  spec('ATR 72-600', 'turboprop', 27.2, 27.1, 1.4, 13500, 7400, 5000, 61, 78, 1600, 139, 2, 0xc62b3e),
  spec('Gulfstream G650', 'business', 30.4, 30.4, 1.29, 24200, 2850, 20100, 119, 151, 5200, 202, 2, 0x314561),
  spec('Citation CJ4', 'business', 16.3, 15.5, 0.89, 4650, 970, 2650, 30, 32, 1220, 171, 2, 0x167c72),
  spec('King Air 350', 'turboprop', 14.2, 17.65, 0.87, 4550, 1390, 1630, 29, 28, 690, 147, 2, 0x905323),
  spec('Cessna 172', 'piston', 8.28, 11, 0.61, 762, 300, 144, 16.2, 2.9, 42, 82, 1, 0xbf3632),
  spec('Cirrus SR22', 'piston', 7.92, 11.7, 0.69, 1050, 365, 250, 13.5, 4.3, 79, 104, 1, 0x175baf),
];
export function atmosphere(kind) {
  const [wind, from, cloud, turb] = weather[kind];
  return { kind, wind, from, cloud, turb };
}
export function mass(s) {
  return s.a.empty + s.payload + s.fuel;
}
function rho(y) {
  return 1.225 * Math.exp(-y / 9300);
}
function maxLift(flaps) {
  return 1.55 + flaps * 0.34;
}
// Equivalent airspeed serves as the low-Mach IAS approximation on the panel.
// The integrator uses true airspeed and adds wind only for ground motion.
export function indicated(s, speed = s.speed) {
  return speed * Math.sqrt(rho(s.y) / 1.225);
}
function cleanStallSpeed(s) {
  return Math.sqrt((2 * mass(s) * g) / (rho(s.y) * s.a.area * maxLift(s.flaps)));
}
// A deployed spoiler reduces the lift available at a given incidence.
// This also affects the stall markings on the instruments.
function liftFraction(s) {
  return s.a.prop ? 1 : 1 - 0.13 * s.airbrake - 0.72 * s.groundSpoilers;
}
export function stallSpeed(s) {
  return cleanStallSpeed(s) / Math.sqrt(s.ground ? 1 : liftFraction(s));
}
function trimFor(s, load = 1) {
  const pressure = 0.5 * rho(s.y) * Math.max(1, s.speed ** 2) * s.a.area;
  return ((load * mass(s) * g) / pressure - 0.22 - 0.25 * s.flaps) / 0.095;
}
function windAt(s) {
  const w = s.weather,
    t = s.time,
    f = w.from * rad;
  const speed = (w.wind / kt) * (1 + 0.095 * Math.log1p(Math.max(0, s.y) / 160));
  const gust = w.turb * Math.min(1, w.wind / 10);
  return {
    x: -speed * Math.sin(f) + gust * (1.5 * Math.sin(t * 0.71) + Math.sin(t * 1.7)),
    z: speed * Math.cos(f) + gust * 2 * Math.sin(t * 0.46),
    y: gust * (Math.sin(t * 1.17) + 0.6 * Math.sin(t * 3.7)),
  };
}
function thrust(s) {
  return (s.a.thrust * (rho(s.y) / 1.225) ** 0.8) / (1 + (s.speed / s.a.max) * (s.a.prop ? 1.25 : 0.44));
}
function drag(s, cl, includeBrakes = true) {
  const extra = s.a.prop ? 0.042 * s.airbrake : 0.093 * s.airbrake + 0.044 * s.groundSpoilers;
  return (
    0.5 *
    rho(s.y) *
    s.speed ** 2 *
    s.a.area *
    (0.024 + 0.044 * cl * cl + 0.012 * s.gear + 0.012 * s.flaps ** 1.6 + (includeBrakes ? extra : 0))
  );
}
function cruise(s) {
  const cl = (mass(s) * g) / (0.5 * rho(s.y) * s.speed ** 2 * s.a.area);
  return clamp(drag(s, cl, false) / thrust(s), 0, 1);
}
export const defaultStart = (mode) => (mode === 'easy' ? 'final' : 'bay');
// The flight director and the two reference marks on the HUD share one path.
export const glideHeight = (runway, along) => Math.max(0, (145 - along) * approachSlope(runway));
// Slow the guided approach while braking. The reference is based on the
// landing configuration so extending the panels doesn't command more thrust.
export const approachSpeed = (s) => cleanStallSpeed(s) * (s.final && !s.manualPower && s.brake ? 1.18 : 1.31);
export function spawn({
  a = fleet[0],
  mode = 'easy',
  start = defaultStart(mode),
  city = region,
  r = airports[0].strips[0],
  fuel = 55,
  payload = 50,
  weather = atmosphere('clear'),
  approachDistance = mode === 'easy' ? 3200 : 4800,
} = {}) {
  const ground = start === 'runway',
    final = start === 'final';
  const pos =
    start === 'bay' ? overflights[city] : { ...at(r, ground ? 68 : final ? -approachDistance : 700), h: r.h };
  const s = {
    ...pos,
    a,
    mode,
    weather,
    time: 0,
    ground,
    ap: null,
    fail: '',
    landed: false,
    y: start === 'bay' ? pos.y : r.y + a.gearY + (ground || final ? 0 : 650),
    bank: 0,
    pitch: 0,
    gamma: final ? -Math.atan(approachSlope(r)) : 0,
    roll: 0,
    trim: 0,
    alpha: 0,
    payload: (payload * a.load) / 100,
    fuel: (fuel * a.tank) / 100,
    gear: Number(a.fixed || ground || final),
    gearDown: a.fixed || ground || final,
    flaps: ground ? 1 : final ? 3 : 0,
    brake: false,
    wheelBrake: false,
    airbrake: 0,
    groundSpoilers: 0,
    brakePulse: 0,
    gs: 0,
    vs: 0,
    gLoad: 1,
    warning: '',
    lights: ground || final,
  };
  if (final) s.y += glideHeight(r, -approachDistance);
  s.speed = ground ? 0 : final ? approachSpeed(s) : stallSpeed(s) * 1.78;
  s.wind = windAt(s);
  s.alpha = s.trim = ground ? 0 : trimFor(s);
  s.neutral = s.trim;
  s.pitch = s.gamma + s.alpha * rad;
  s.throttle = s.power = ground ? 0 : clamp(cruise(s) - (final ? 0.15 : 0), 0, 1);
  s.gs = s.speed;
  s.linked = true;
  s.engines = Array.from({ length: a.engines }, () => ({ throttle: s.throttle, power: s.power, flow: 0 }));
  updateEngines(s, 0);
  s.final = final && mode === 'easy' ? r : null;
  s.manualPitch = s.manualPower = false;
  s.departing = false;
  s.vs = s.speed * Math.sin(s.gamma);
  s.agl = s.y - Math.max(0, terrain(s.x, s.z)) - a.gearY;
  if (final)
    s.h += Math.asin(clamp(-(s.wind.x * Math.cos(s.h) + s.wind.z * Math.sin(s.h)) / s.speed, -0.5, 0.5));
  return s;
}
export function autopilot(s, dest, altitude, speed) {
  s.final = null;
  s.departing = false;
  if (!s.ground && !s.fail) {
    linkThrottles(s);
    s.ap = { dest, altitude: altitude / ft, speed: speed / kt, h: s.h };
  }
}
export function disconnect(s) {
  if (!s.ap) return;
  s.ap = null;
  s.trim = s.neutral = clamp(trimFor(s), -3, 13);
}
function crash(s, reason) {
  s.fail = reason;
  s.ap = null;
}
const damp = (value, target, rate, dt) => value + (target - value) * (1 - Math.exp(-rate * dt));

// Number engines left to right as viewed from the pilot's seat. Synchronising
// captures the mean of the lever positions to keep total commanded thrust.
export function linkThrottles(s, linked = true) {
  s.linked = linked || s.a.engines === 1;
  if (!s.linked) {
    disconnect(s);
    if (s.final) s.manualPower = true;
  } else {
    for (const engine of s.engines) engine.throttle = s.throttle;
  }
}

// The range slider and W/S always act on all engines, while the levers
// can additionally change just one. The spool follows in updateEngines.
export function setThrottle(s, value, index) {
  disconnect(s);
  if (s.final) s.manualPower = true;
  s.departing = false;
  value = clamp(value, 0, 1);
  if (!s.linked && s.engines[index]) {
    s.engines[index].throttle = value;
    s.throttle = s.engines.reduce((total, e) => total + e.throttle, 0) / s.a.engines;
  } else {
    s.throttle = value;
    linkThrottles(s);
  }
}

// Propeller aircraft in this fleet use idle thrust and propeller drag
// instead of symmetric flight spoilers. Preserve the pilot's lever setting.
export function effectiveThrottle(s, value = s.throttle) {
  return s.a.prop ? value * (1 - s.airbrake) : value;
}

function updateEngines(s, dt) {
  const { a, engines } = s;
  const flow = s.fuel > 0 ? (a.flow / a.engines) * (0.48 + (0.52 * rho(s.y)) / 1.225) : 0;
  const response = 1 - Math.exp(-(a.prop ? 2.6 : 1.1) * dt);
  let total = 0;
  s.burn = 0;
  for (const e of engines) {
    if (s.linked) e.throttle = s.throttle;
    e.power += ((s.fuel > 0 ? effectiveThrottle(s, e.throttle) : 0) - e.power) * response;
    total += e.power;
    e.flow = flow * (0.043 + 0.957 * e.power);
    s.burn += e.flow;
  }
  s.power = total / a.engines;
  // A simplified yaw moment from wing-mounted engines. The outboard pair
  // has the longer arm. The effect weakens with speed and disappears dry.
  const difference = engines[0].power - engines.at(-1).power;
  const balance =
    a.engines === 4 ? 0.65 * difference + 0.35 * (engines[1].power - engines[2].power) : difference;
  s.asymmetry = s.fuel > 0 ? balance : 0;
  const authority = a.type === 'business' ? 0.29 : 0.78;
  s.engineYaw = (s.asymmetry * authority) / (1 + 2 * (s.speed / a.max) ** 2);
}

export function turnRate(s, yaw) {
  return (g * s.gLoad * Math.sin(s.bank)) / Math.max(12, s.speed) + (yaw + s.engineYaw) * 0.135;
}

function updateBrakes(s, pressed, tapped, dt) {
  // Preserve a short tap, but never convert a pre-touchdown tap into
  // unintended wheel braking. Longer inputs are momentary, not toggles.
  if (s.ground) s.brakePulse = 0;
  else if (tapped || (pressed && !s.brake)) s.brakePulse = 0.32;
  s.brake = pressed || s.brakePulse > 0;
  s.brakePulse = Math.max(0, s.brakePulse - dt);
  s.wheelBrake = s.ground && pressed;
  // Lift dump is automatic on jet touchdown at idle. Taxiing and a new
  // takeoff roll use the wheel brakes alone.
  const dump = !s.a.prop && s.ground && s.landed && s.gs > 10 && s.engines.every((e) => e.throttle < 0.1);
  const travel = (value, target, seconds) => value + clamp(target - value, -dt / 0.55, dt / seconds);
  s.groundSpoilers = travel(s.groundSpoilers, Number(dump), 0.51);
  const airborne = !s.ground && s.brake;
  // In Easy, progressively release the speed brake near the stall.
  const minSpeed = s.a.prop ? 1.13 : 1.09;
  const limit =
    airborne && s.mode === 'easy' ? clamp((s.speed / cleanStallSpeed(s) - minSpeed) / 0.15, 0, 1) : 1;
  const target = dump ? 1 : airborne ? limit : 0;
  s.airbrake = travel(s.airbrake, target, dump ? 0.51 : 0.64);
}

export function stepFlight(s, input, dt) {
  if (s.fail) return;
  const a = s.a,
    easy = s.mode === 'easy';
  const { pitch = 0, bank = 0, yaw = 0, power = 0, trim = 0 } = input;
  const brake = Boolean(input.brake || (s.ground && input.brakeTap));
  const tap = Boolean(!s.ground && input.brakeTap);
  if (pitch || bank || yaw || power || trim || brake || tap) {
    disconnect(s);
    if (power && !s.linked) linkThrottles(s);
    // In Easy, take over one axis at a time. Steering leaves the approach
    // entirely so the player can turn away or go around.
    if (bank || yaw || trim) s.final = null;
    if (s.final && pitch) s.manualPitch = true;
    if (s.final && power) s.manualPower = true;
  }
  if (pitch || power < 0 || brake || tap) s.departing = false;
  s.time += dt;
  updateBrakes(s, brake, tap, dt);
  s.gear = clamp(s.gear + (s.gearDown ? 1 : -1) * dt * 0.38, 0, 1);
  s.trim = clamp(s.trim + trim * dt * 2, -4, 14);
  const old = s.wind;
  s.wind = windAt(s);
  const sh = Math.sin(s.h),
    ch = Math.cos(s.h);
  const along = sh * s.wind.x - ch * s.wind.z;
  if (!s.ground) s.speed = Math.max(0, s.speed + (old.x - s.wind.x) * sh - (old.z - s.wind.z) * ch);
  const stall = stallSpeed(s),
    ap = s.ap;
  s.stall = stall;
  let targetBank = bank * 48 * rad,
    targetGamma = pitch * (pitch > 0 ? 0.23 : 0.28);
  if (s.final) {
    // Practice preset. The pilot can take over at any time. Aim just
    // beyond the threshold, correcting crosswind with a crab angle.
    const r = s.final,
      [v, u] = relative(r, s);
    const alongWind = s.wind.x * Math.sin(r.h) - s.wind.z * Math.cos(r.h);
    const crossWind = s.wind.x * Math.cos(r.h) + s.wind.z * Math.sin(r.h);
    const h = r.h + Math.asin(clamp((-crossWind - u * 0.26) / Math.max(1, s.speed), -0.55, 0.55));
    targetBank = clamp((wrap(h - s.h) * s.speed) / 28, -0.24, 0.24);
    const height = s.y - r.y - a.gearY;
    const glide = glideHeight(r, v);
    const descent = -approachSlope(r) * (1 + alongWind / Math.max(1, s.speed));
    // With manual pitch, releasing the controls restores the slope but
    // preserves the player's height correction instead of undoing it.
    targetGamma = s.manualPitch
      ? descent + pitch * 0.14
      : clamp(((glide - height) * 0.32) / Math.max(10, s.speed) + descent, -0.108, 0.055);
    if (height < 12) targetGamma = Math.max(targetGamma, -(1.05 + height * 0.39) / s.speed);
    if (s.manualPower) s.throttle = clamp(s.throttle + power * dt * 0.2, 0, 1);
    else if (height < 5) s.throttle = 0;
    else {
      const correction = (approachSpeed(s) - s.speed) * 0.07;
      const baseline = cruise(s) + (targetGamma * mass(s) * g) / thrust(s);
      s.throttle = clamp(baseline + (s.brake ? Math.max(-0.1, correction) : correction), 0, 1);
    }
    if (v > r.length) s.final = null;
  } else if (ap) {
    if (ap.dest && distance(s, ap.dest) < Math.max(450, s.speed * 7)) {
      ap.dest = null;
      ap.h = s.h;
    }
    const course = ap.dest ? bearing(s, ap.dest) : ap.h;
    const correction = ap.dest
      ? Math.asin(
          clamp(
            -(Math.cos(course) * s.wind.x + Math.sin(course) * s.wind.z) / Math.max(1, s.speed),
            -0.65,
            0.65,
          ),
        )
      : 0;
    targetBank = clamp((wrap(course + correction - s.h) * s.speed) / 48, -0.55, 0.55);
    targetGamma = clamp((ap.altitude - s.y) / Math.max(100, s.speed * 6), -0.16, 0.15);
    s.throttle = clamp(
      cruise(s) + (Math.max(stall * 1.25, ap.speed / indicated(s, 1)) - s.speed) * 0.044 + targetGamma * 3.3,
      0,
      1,
    );
  } else s.throttle = clamp(s.throttle + power * dt * 0.4, 0, 1);
  updateEngines(s, dt);
  s.fuel = Math.max(0, s.fuel - (s.burn * dt) / 3600);
  const engine = s.fuel > 0 ? s.power * thrust(s) : 0;
  const gust = s.weather.turb * Math.min(1, s.weather.wind / 10);
  if (s.ground) {
    s.roll = s.bank = s.gamma = s.vs = 0;
    s.h += (clamp(yaw + bank + s.engineYaw, -1, 1) * dt * clamp(s.gs * 0.034, 0, 0.6)) / (1 + s.gs * 0.04);
    const r = runway(s, 3);
    const grip = { rain: 0.76, storm: 0.64, snow: 0.51 }[s.weather.kind] || 1;
    const cl = (0.22 + s.flaps * 0.25) * liftFraction(s);
    // Only the share of the weight borne by the tyres is available for
    // wheel braking. Raising the ground panels puts more load on the tyres.
    const load = clamp(1 - (0.5 * rho(s.y) * s.speed ** 2 * a.area * cl) / (mass(s) * g), 0, 1);
    const acc = (engine - drag(s, cl)) / mass(s) - (r ? 0.16 : 1.25) - (s.wheelBrake ? 5.3 * grip * load : 0);
    s.gs = Math.max(0, s.gs + acc * dt);
    s.speed = Math.max(0, s.gs - along);
    const rotate =
      s.gs > 5 &&
      !s.wheelBrake &&
      s.groundSpoilers < 0.01 &&
      s.speed > stall * 1.09 &&
      (pitch > 0.05 || (easy && s.throttle > 0.65 && pitch >= 0));
    s.pitch = damp(s.pitch, rotate ? 0.16 : 0, 3, dt);
    s.x += Math.sin(s.h) * s.gs * dt;
    s.z -= Math.cos(s.h) * s.gs * dt;
    s.y = Math.max(0, terrain(s.x, s.z)) + a.gearY;
    s.agl = 0;
    if (rotate && s.pitch > 0.085) {
      s.ground = false;
      s.wheelBrake = false;
      s.landed = false;
      s.departing = easy;
      s.gamma = 0.042;
      s.alpha = trimFor(s, 1.09);
      s.trim = s.neutral = trimFor(s);
      s.y += 0.12;
    } else if (terrain(s.x, s.z) <= 0 || (!r && s.gs > (easy ? 18 : 9))) crash(s, 'runoff');
  } else {
    const assist = easy || ap;
    if (easy && !ap && !s.final && !s.departing && !pitch) targetGamma = (s.trim - s.neutral) * 0.013;
    const rollRate = assist ? clamp((targetBank - s.bank) * 2.3, -1.3, 1.3) : bank * a.roll * rad;
    s.roll = damp(s.roll, rollRate + gust * 0.055 * Math.sin(2 * s.time), a.prop ? 6 : 3.7, dt);
    s.bank = clamp(s.bank + s.roll * dt, -1.51, 1.51);
    // The flight director commands load factor, while manual elevator sets incidence.
    if (easy && !ap && s.agl < 12 && s.gearDown && targetGamma < 0)
      targetGamma = Math.max(targetGamma, -(0.95 + s.agl * 0.41) / Math.max(1, s.speed));
    if (s.departing) {
      targetGamma = clamp((190 - s.agl) / 420, 0, a.prop ? 0.087 : 0.133);
      targetGamma = Math.min(targetGamma, Math.max(0.025, (s.speed / stall - 1) * 0.72));
      if (s.agl > 188) s.departing = false;
    }
    if (assist && s.speed < stall * 1.035) targetGamma = Math.min(targetGamma, -0.14);
    const load = clamp(
      (Math.cos(s.gamma) + ((targetGamma - s.gamma) * s.speed * 0.85) / g) / Math.max(0.18, Math.cos(s.bank)),
      -0.65,
      2.25,
    );
    const alpha = assist
      ? clamp(trimFor(s, load / liftFraction(s)), -8, 13.95)
      : pitch * (pitch > 0 ? 14 : 10) + s.trim;
    s.alpha = damp(s.alpha, alpha, assist ? 5 : 2.7, dt);
    const incidence = s.alpha + gust * Math.sin(s.time * 2.4) * 0.86;
    const limit = 14 + 0.85 * s.flaps;
    const stalled = incidence > limit;
    const cl =
      clamp(0.22 + 0.095 * incidence + 0.25 * s.flaps, -1, maxLift(s.flaps)) *
      liftFraction(s) *
      (stalled ? Math.max(0.3, 1 - (incidence - limit) * 0.115) : 1);
    s.gLoad = (0.5 * rho(s.y) * s.speed ** 2 * a.area * cl) / (mass(s) * g);
    const resistance = drag(s, cl) * (stalled ? 1.85 : 1);
    s.speed = Math.max(1, s.speed + dt * ((engine - resistance) / mass(s) - g * Math.sin(s.gamma)));
    s.gamma = clamp(
      s.gamma + (dt * g * (s.gLoad * Math.cos(s.bank) - Math.cos(s.gamma))) / Math.max(12, s.speed),
      -1.42,
      1.28,
    );
    s.pitch = s.gamma + s.alpha * rad;
    s.h = wrap(s.h + dt * turnRate(s, yaw));
    s.vs = s.speed * Math.sin(s.gamma) + s.wind.y;
    const horizontal = s.speed * Math.cos(s.gamma);
    const vx = horizontal * Math.sin(s.h) + s.wind.x,
      vz = -horizontal * Math.cos(s.h) + s.wind.z;
    s.gs = Math.hypot(vx, vz);
    s.x += vx * dt;
    s.z += vz * dt;
    s.y += s.vs * dt;
    const floor = terrain(s.x, s.z);
    s.agl = s.y - Math.max(0, floor) - a.gearY;
    if (s.agl <= 0) {
      const r = runway(s, easy ? 10 : 1);
      if (floor <= 0) crash(s, 'water');
      else if (!r) crash(s, 'terrain');
      else if (s.gear < 0.98) crash(s, 'belly');
      else if (
        s.vs < -(easy ? 6.5 : 3.8) ||
        Math.abs(s.bank) > (easy ? 0.26 : 0.14) ||
        Math.abs(Math.sin(s.h - r.h)) > (easy ? 0.38 : 0.21) ||
        s.speed > stall * (easy ? 1.98 : 1.62)
      )
        crash(s, 'hard');
      else {
        s.ground = true;
        s.wheelBrake = s.brake = brake;
        s.brakePulse = 0;
        if (a.prop) s.airbrake = 0;
        s.final = null;
        s.landed = true;
        s.y = r.y + a.gearY;
        if (easy) {
          s.throttle = 0;
          linkThrottles(s);
        }
        s.ap = null;
        s.touch = s.vs;
        s.agl = 0;
        if (easy) s.h = wrap(r.h + (Math.cos(s.h - r.h) > 0 ? 0 : Math.PI));
      }
    }
    if (!easy && (indicated(s) > a.max * 1.21 || s.gLoad > 4.5 || s.gLoad < -2.3)) crash(s, 'stress');
    s.stalled = stalled || s.speed < stall * 0.94;
  }
  if (!s.fail) {
    for (const f of [-0.47, -0.21, 0, 0.21, 0.47]) {
      const p = at(s, 0, f * a.span),
        y = s.y - Math.sin(s.bank) * f * a.span;
      if (hits(p.x, y, p.z) || (!s.ground && terrain(p.x, p.z) > y)) crash(s, 'impact');
    }
  }
  s.warning = s.ground
    ? s.landed
      ? 'landed'
      : s.speed > stall * 1.09
        ? 'rotate'
        : ''
    : s.stalled
      ? 'stall'
      : indicated(s) > a.max
        ? 'fast'
        : s.agl < 80 && s.vs < -3 && !s.gearDown
          ? 'pull'
          : s.fuel <= 0
            ? 'empty'
            : s.fuel < a.tank * 0.09
              ? 'lowFuel'
              : s.gearDown && s.speed > stall * 1.86 && !a.fixed
                ? 'gearSpeed'
                : '';
}
