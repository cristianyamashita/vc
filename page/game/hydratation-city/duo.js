// The pair shares one playable car. Only the solo page owns this controller.
// World saves keep achievements, never a trigger, a target or a second driver.
import { driver, passengerShot } from './core.js';
import { isCar, isHeavy } from './drivetrain.js';
import { sightHeight, windowPose } from './weapons.js';
import { dist } from './world.js';

export function pairCar(w, p) {
  if (!w.soloControls || w.players.local !== p || !p.online || p.drone || p.fall || p.rescue ||
      p.hospitalUntil || p.arrest || p.activity?.kind === 'nightRace') return;
  const c = driver(w, p);
  if (c && isCar(c) && !isHeavy(c) && !c.passenger && !c.prisoner && !c.wreck &&
      !c.sinking && !c.carrier && !c.ramp && c.service !== 0) return c;
}

export function trust(p) {
  const { trips = 0, escapes = 0 } = p.noa ?? {};
  return Math.min(5, 1 + Math.floor((trips + 2 * escapes) / 3));
}

// Only respond to active pursuers. A pedestrian, another car or scenery
// between the passenger and the selected target prevents a shot.
function defend(w, p, c, level) {
  const origin = windowPose(c, 0, 0);
  let target, gap = 52;
  function consider(o) {
    const d = dist(origin, o);
    if (d < gap && d > 2) {
      target = o;
      gap = d;
    }
  }
  for (const unit of w.cars)
    if (unit.police === p.id && !unit.wreck && !unit.down && !unit.sinking && !unit.out) consider(unit);
  for (const cop of w.people)
    if (cop.duty === p.id && cop.weapon && !cop.fall) consider(cop);
  if (!target) return false;
  const yaw = Math.atan2(target.z - origin.z, target.x - origin.x) - c.a;
  const pitch = Math.atan2(target.y + 0.92 - (origin.y + sightHeight), gap);
  const sway = Math.min(0.14, Math.abs(c.v) * 0.0009 + Math.abs(c.yawRate || 0) * 0.06);
  const error = Math.sin(w.tick * 0.43) * sway / (1 + level * 0.18);
  return passengerShot(w, p, c, yaw + error, pitch, target);
}

export function createPair(pilot, cam, say) {
  let car, who, course, chased, next, damage;
  function finish(kind) {
    const record = (who.noa ??= { trips: 0, escapes: 0 });
    record[kind]++;
    say(kind === 'trips' ? 'duoArrived' : 'duoEscaped');
  }
  function stop() {
    if (pilot.companion) pilot.cancel();
    if (cam.gunner) {
      cam.yaw = cam.pitch = 0;
      cam.zoom = cam.gunner = false;
    }
    cam.cover = null;
    car = who = null;
    chased = false;
  }
  function start(w, p, destination) {
    stop();
    const c = pairCar(w, p);
    if (!c) return false;
    pilot.cancel();
    if (destination) {
      pilot.quick = false;
      if (!pilot.start(c, destination, true)) return false;
      cam.first = cam.cinema = false;
      cam.parking = null;
      cam.yaw = 0;
      cam.pitch = -0.045;
      cam.gunner = true;
      course = pilot.remaining;
    }
    next = w.tick + 9;
    damage = c.damage || 0;
    car = c;
    who = p;
    say(destination ? 'duoReady' : 'duoGuard');
    return true;
  }
  function check(w, p, present) {
    if (!car) return false;
    if (!present || who !== p || pairCar(w, p) !== car || (!!cam.gunner !== pilot.companion)) {
      stop();
      return false;
    }
    return true;
  }
  function tick(w, p, present, fire) {
    if (!check(w, p, present)) return;
    if (cam.cover && (!p.pursuit || w.tick - cam.cover.tick > 36)) cam.cover = null;
    if (p.pursuit) chased = true;
    else if (chased) {
      chased = false;
      if (p.escapedAt === w.tick) finish('escapes');
    }
    if ((car.damage || 0) > damage + 0.09) {
      damage = car.damage;
      say('duoBump');
    }
    if (cam.gunner) {
      if (fire) passengerShot(w, p, car, cam.yaw, cam.pitch);
    } else if (p.pursuit && w.tick >= next) {
      const level = trust(p);
      if (defend(w, p, car, level)) {
        const { origin, end } = w.shots.at(-1);
        const a = Math.atan2(end.z - origin.z, end.x - origin.x);
        const aim = Math.atan2(end.y - origin.y, dist(end, origin));
        cam.cover = { id: 'noa-cover', tick: w.tick, a, aim };
        next = w.tick + 26 - level * 2;
      } else next = w.tick + 6;
    }
  }
  return {
    start, stop, check, tick,
    arrived() {
      if (car && cam.gunner && course >= 100) finish('trips');
    },
    get active() { return !!car; },
  };
}
