// Shooting out of the window of a car by whoever drives it, and the officers who
// answer from theirs. The weapon stays in the pocket while driving. As long as the
// driver aims, one arm holds it out of the window beside them, or across the cabin
// and out of the other one if nobody sits there. The other hand stays on the wheel.
//
// `p.window` exists while the arm is out: `side` of the car (1 is right), `a` in the
// world, `aim` the pitch, `from` the tick it went out and `at` the last one it was
// needed. No Three.js here, the room server runs it too.
import { seatOf } from './drivers.js';
import { bodyType, isCar, isHeavy } from './drivetrain.js';
import { dice } from './alarm.js';
import { fireAtCar, reload, sightHeight, shotFrom, wheelGun, weapons, windowPose } from './weapons.js';
import { clamp, dist } from './world.js';

const { abs, atan2, cos, min, sin, PI } = Math;
const wrap = (a) => atan2(sin(a), cos(a));
export const armTicks = 7;
const keepTicks = 20, wish = 12; // a click that comes before the arm is out still counts
export const steepest = 0.9;

export const canLean = (w, p, c) =>
  !!c && c.driver === p.id && isCar(c) && !isHeavy(c) && !c.wreck && !c.sinking && !c.ramp && !c.carrier && !c.prisoner &&
  !p.fall && !p.drone && !p.rescue && !p.hospitalUntil && !p.arrest?.stage && !!wheelGun(p);

// The side of the wheel, and how high the sill of the window is.
export const ownSide = (c) => (seatOf(c).z < 0 ? -1 : 1);
// The lower edge of the glass of every body, as in models.js.
export const belts = {
  suv: 1.046, taxi: 0.975, sport: 0.91, tesla: 0.93, model3: 0.93, cybertruck: 1.135, modely: 1.042, vezel: 1.039, lancer: 0.924,
  supra: 0.86, gtr: 0.949, rx7: 0.796, lamborghini: 0.781, ferrari: 0.773, fordGT: 0.826, mustang: 0.91, hilux: 1.183, pajero: 1.135,
  bentayga: 1.096, cayenne: 1.065, boss429: 0.86, atlantic: 0.935, beetleBlack: 0.955, beetleGreen: 0.955, singer: 0.831, dawn: 1.034,
  maverick: 0.872, eType: 0.798, deluxe: 1.04, opala: 0.881, willys: 1.14, bmw507: 0.813, zagato: 0.822,
};
export const sillOf = (c) => (belts[bodyType(c)] ?? 0.96) + 0.14;
// From straight behind over the own side to a little across the bonnet. Everything
// else is on the far side.
export function sideFor(c, yaw) {
  const own = ownSide(c), turn = wrap(yaw) * own;
  return turn > -0.6 || turn < -PI + 0.16 ? own : -own;
}
// Where the weapon is for a shot in this direction. Same shape as windowPose().
export function wheelPose(c, side, yaw, pitch, weapon) {
  const own = side === ownSide(c), seat = seatOf(c);
  const x = seat.x + (own ? 0.18 : 0.12) + 0.28 * cos(yaw), z = own ? side * 1.02 : seat.z + side * 0.5;
  return {
    x: c.x + x * cos(c.a) - z * sin(c.a), z: c.z + x * sin(c.a) + z * cos(c.a), y: c.y + sillOf(c) + 0.06 - sightHeight,
    floor: c.floor, a: c.a + yaw, aim: pitch, pitch, v: 0, weapon,
  };
}
// How far a shot can be off, in radians: hardly at all in a car that stands, and up
// to a metre and a half at 20 m on the way through the city at 100 km/h.
export const spreadAt = (c, weapon) =>
  0.004 + (weapon === 'machineGun' ? 0.008 : 0) + 0.075 * min(1.3, abs(c.v || 0) / 28) ** 1.3 + 0.02 * min(1, abs(c.yawRate || 0));

// Called once per tick for whoever drives, after the car has moved. `beside` tells
// that somebody sits on the other seat whom the simulation does not know.
export function leanOut(w, p, c, input, people, destroy) {
  if (!canLean(w, p, c)) return void delete p.window;
  let out = p.window;
  if (input.window) {
    const a = clamp(+input.at || 0, -1, 1) * PI, yaw = wrap(a - c.a);
    let side = sideFor(c, yaw);
    // With somebody there, the arm goes as far as it gets on its own side.
    const blocked = side !== ownSide(c) && !!(c.passenger || input.beside);
    if (blocked) side = -side;
    if (out?.side !== side) out = p.window = { side, from: w.tick };
    Object.assign(out, { a, aim: clamp(+input.tilt || 0, -1, 1) * steepest, at: w.tick });
    if (blocked) out.blocked = true;
    else delete out.blocked;
    // Only a press that has not fired yet may wait, or a short one would fire twice.
    if (!input.shoot) delete out.fired;
    else out.wish = w.tick + (out.fired ? 0 : wish);
  }
  if (!out) return;
  if (w.tick - out.at > keepTicks) return void delete p.window;
  if (!(out.wish >= w.tick) || w.tick - out.from < armTicks || w.tick < p.readyAt || out.blocked) return;
  delete out.wish;
  out.fired = true;
  const item = wheelGun(p), spread = spreadAt(c, item);
  // Two dice: most shots go near the middle.
  const off = (n) => dice(p.lot * 31 + n, w.tick % 1999) + dice(p.lot * 17 + n + 7, w.tick % 1987) - 1;
  const shooter = wheelPose(c, out.side, wrap(out.a - c.a) + spread * off(1), out.aim + 0.6 * spread * off(2), item);
  if (!shotFrom(w, p, c, shooter, item, people, destroy, 'wheel')) return;
  if (p.pursuit) p.pursuit.firedAt = w.tick;
  if (weapons[item].clip === 1) reload(w, p, 'wheel');
}

// Whether the police have to take somebody at the wheel for armed: while the weapon
// is out, and for a moment after a shot. In the pocket it is nobody's business.
export const menacing = (w, p) => !p.weapon && (!!p.window || w.tick - (p.pursuit?.firedAt ?? -Infinity) < 120);

// The officer beside the driver of a patrol car shoots back at the car of the
// suspect. At most two of them at a time, the nearest, and only after a shot or when
// the weapon stays out although they are there.
const answering = 2, within = 48, warning = 60, still = 240;
export function shootBack(w, p, chase, units, people, destroy, sees) {
  const c = w.cars.find((o) => o.driver === p.id);
  if (!c || p.weapon || !menacing(w, p)) {
    delete chase.menaceAt;
  } else {
    if (chase.nearest < within) chase.menaceAt ??= w.tick;
  }
  const provoked = c && !c.wreck && !p.fall && !p.arrest?.stage &&
    (w.tick - (chase.firedAt ?? -Infinity) < still || w.tick - (chase.menaceAt ?? Infinity) > warning);
  const able = (u) => provoked && !u.path && !u.out && !u.down && !u.wreck && !u.skid && u.cops > 1 && u.slain === undefined && dist(u, c) < within && u.floor === c.floor;
  const near = units.filter(able).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, answering);
  for (const u of units) {
    if (!near.includes(u)) {
      if (u.gunner && w.tick - u.gunner.at > keepTicks) delete u.gunner;
      continue;
    }
    // Out of the window on the left, the driver sits on the right.
    const from = windowPose(u, 0, 0), a = atan2(c.z - from.z, c.x - from.x);
    // One left from an earlier chase does not count.
    if (!(w.tick - u.gunner?.at <= keepTicks)) u.gunner = { from: w.tick, next: w.tick + 24 + ((u.slot ?? 0) * 11) % 20 };
    Object.assign(u.gunner, { at: w.tick, a });
    if (w.tick < u.gunner.next) continue;
    const officer = { ...from, id: u.id, officer: true, weapon: 'pistol' };
    const fired = sees(w, officer, { ...c, y: c.y }, within) && fireAtCar(w, officer, u, c, p, people, destroy);
    u.gunner.next = w.tick + (fired ? 40 + Math.floor(28 * dice(w.tick % 997, u.slot ?? 0)) : 9);
  }
}
