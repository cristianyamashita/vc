import { bearing, clamp, distance, relative, wrap } from './geography.js';
import {
  approachSpeed,
  autopilot,
  effectiveThrottle,
  ft,
  glideHeight,
  indicated,
  kt,
  mass,
  stallSpeed,
  turnRate,
} from './flight.js';

// Game units on the selectors match the instrument markings. Flight physics uses SI.
export function speedLimits(s) {
  return [Math.ceil(indicated(s, stallSpeed(s)) * kt * 1.25), Math.floor(s.a.max * kt * 0.97)];
}

export function targets(s, dest) {
  if (s.ap)
    return {
      speed: s.ap.speed * kt,
      altitude: s.ap.altitude * ft,
      nav: !!s.ap.dest,
      h: s.ap.dest ? bearing(s, s.ap.dest) : s.ap.h,
    };
  const preset = s.selected;
  return {
    speed: preset?.speed ?? indicated(s, s.final ? approachSpeed(s) : s.speed) * kt,
    altitude: preset?.altitude ?? s.y * ft,
    nav: preset?.nav ?? true,
    h: preset?.nav ? bearing(s, dest) : (preset?.h ?? s.h),
  };
}

export function selectTarget(s, dest, key, value) {
  const selected = { ...targets(s, dest), [key]: value };
  if (key === 'h') selected.nav = false;
  if (key === 'nav' && !value) selected.h = s.h;
  if (key === 'speed') selected.speed = clamp(Math.round(value), ...speedLimits(s));
  if (key === 'altitude') selected.altitude = clamp(Math.round(value), 100, 40000);
  if (s.ap) {
    s.ap.speed = selected.speed / kt;
    s.ap.altitude = selected.altitude / ft;
    s.ap.h = wrap(selected.h);
    s.ap.dest = selected.nav ? dest : null;
  } else {
    // Unselected axes still capture the current flight when the pilot engages AP.
    s.selected ??= {};
    s.selected[key] = selected[key];
    if (key === 'nav' || key === 'h') {
      s.selected.nav = selected.nav;
      if (selected.nav) delete s.selected.h;
      else s.selected.h = wrap(selected.h);
    }
  }
}

export function engageSelected(s, dest, selected = targets(s, dest)) {
  if (s.ground || s.fail) return;
  autopilot(
    s,
    selected.nav ? dest : null,
    clamp(selected.altitude, 100, 40000),
    clamp(selected.speed, ...speedLimits(s)),
  );
  s.ap.h = wrap(selected.h);
  s.selected = null;
}

export function guidance(s, dest) {
  const [along, cross] = relative(dest, s);
  const targetY = dest.y + s.a.gearY + glideHeight(dest, along);
  return {
    targetY,
    cross,
    along,
    inbound: along < 0 && along > -7200 && Math.abs(cross) < 850 && Math.cos(s.h - dest.h) > 0.6,
    loc: clamp(-cross / 132, -1, 1),
    gs: clamp((s.y - targetY) / 66, -1, 1),
  };
}

// N1, propeller rpm and torque approximate each engine's response to the
// command. The fuel flow is the rate that engine draws from the common tank.
function engineReading(s, e) {
  const a = s.a,
    running = s.fuel > 0;
  const power = running ? e.power : 0;
  const rpm =
    !running || !a.prop
      ? 0
      : a.type === 'piston'
        ? 650 + power * 2050
        : (a.name.startsWith('King Air') ? 1700 : 1200) * (0.62 + 0.38 * power);
  const n1 = a.prop || !running ? 0 : 20 + 80 * Math.sqrt(power);
  return { throttle: effectiveThrottle(s, e.throttle), flow: running ? e.flow : 0, power, rpm, n1 };
}

// One instantaneous sample drives the needles, electronic displays and annunciators.
export function sampleFlight(s, dest, input = {}) {
  const { a, wind, h, bank, pitch } = s;
  const ias = indicated(s) * kt,
    alt = s.y * ft;
  const hSpeed = s.speed * Math.cos(s.gamma);
  const track =
    s.ground || s.gs < 1 ? h : Math.atan2(hSpeed * Math.sin(h) + wind.x, hSpeed * Math.cos(h) - wind.z);
  const engines = s.engines.map((e) => engineReading(s, e));
  const gear = s.gear >= 0.999 ? 'DN' : s.gear <= 0.001 ? 'UP' : '↕';
  const turn = s.ground ? 0 : turnRate(s, input.yaw || 0);
  const approach = guidance(s, dest);
  const range = distance(s, dest) / 1852;
  return {
    s,
    a,
    dest,
    h,
    bank,
    pitch,
    track,
    ias,
    alt,
    gear,
    turn,
    approach,
    range,
    engines,
    throttle: effectiveThrottle(s),
    braking: s.wheelBrake || s.airbrake > 0.005,
    power: s.fuel > 0 ? s.power : 0,
    yaw: clamp((input.yaw || 0) + s.engineYaw, -1, 1),
    selected: targets(s, dest),
    trackTo: bearing(s, dest),
    windSpeed: Math.hypot(wind.x, wind.z) * kt,
    windFrom: Math.atan2(-wind.x, wind.z),
    gs: s.gs * kt,
    tas: s.speed * kt,
    vs: s.vs * ft * 60,
    agl: Math.max(0, s.agl * ft),
    stall: indicated(s, stallSpeed(s)) * kt,
    vRef: indicated(s, approachSpeed(s)) * kt,
    fuel: s.fuel / a.tank,
    weight: mass(s),
    eta: s.gs > 1 ? Math.ceil((range * 1852) / s.gs / 60) : null,
  };
}
