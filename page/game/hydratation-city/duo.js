// The pair shares one playable car. Only the solo page owns this controller.
// `cam.ride` tells that Noa has the wheel and the player the seat of the passenger,
// and `cam.gunner` that they are out of its window with a weapon.
// World saves keep achievements, never a trigger, a target or a second driver.
import { canSlide, driver, occupiedCar, passengerShot, recovering } from './core.js';
import { isCar, isHeavy } from './drivetrain.js';
import { sightHeight, weapons, windowPose } from './weapons.js';
import { partnerOf } from './partner.js';
import { windowSeat } from './window-seat.js';
import { dist } from './world.js';

// What keeps the two from sharing a car now, as the text that says it. The passenger
// of a car with a free wheel can ask too, and moves over first.
export function pairHurdle(w, p) {
  // `p.arrest` stays until the next chase, so only being held now counts.
  if (!w.soloControls || w.players.local !== p || !p.online || p.drone || p.fall || p.rescue || recovering(w, p)) return 'duoNotNow';
  if (p.activity?.kind === 'nightRace') return 'duoNoRace';
  const c = occupiedCar(w, p);
  if (!c) return 'duoNoCar';
  if (!isCar(c) || isHeavy(c) || c.service === 0) return 'duoNoModel';
  if (c.wreck || c.sinking || c.carrier || c.ramp) return 'duoNoRoad';
  if (c.driver !== p.id) return canSlide(w, p, c) ? undefined : 'duoNoWheel';
  if (c.passenger || c.prisoner) return 'duoNoSeat';
}
export const pairCar = (w, p) => (pairHurdle(w, p) ? undefined : driver(w, p));

export function trust(p) {
  const { trips = 0, escapes = 0 } = p[partnerOf(p)] ?? {};
  return Math.min(5, 1 + Math.floor((trips + 2 * escapes) / 3));
}

// Whoever goes along exists on this screen only, so the recorder gets them apart from
// the world: once per step, after they moved. In a car that includes who has the wheel
// and how far out of the window the one beside it is, looking along `a`.
export function alongside(step) {
  const seat = windowSeat();
  return (tutor, cam, car) => {
    const { id, who, way, gear, act, sits, hair, clothes, x, y, z, a, v, floor } = tutor;
    if (way === 'away') return void seat.stop();
    const mate = { id, who, way, gear, act, sits, hair, clothes, x, y, z, a, v, floor, car: tutor.car };
    if (tutor.climb) mate.climb = { ...tutor.climb };
    if (!car || tutor.car !== car.id || !(cam.ride || cam.guard)) {
      seat.stop();
      return mate;
    }
    const { cover } = cam, leaning = !!(cam.ride ? cam.gunner : cover?.out);
    const turn = !cam.ride ? (cover ? cover.a - car.a : 0) : !leaning ? 0 : cam.steady === undefined ? cam.yaw : cam.steady - car.a;
    if (cam.ride || cover) seat.step({ id: way, q: car, car, aim: turn, wanted: leaning, delta: step });
    else seat.stop();
    return Object.assign(mate, {
      role: cam.ride ? 'drive' : 'guard', leaning, lean: seat.out, a: car.a + (seat.out && seat.course),
      aim: (cam.ride ? leaning && cam.pitch : cover?.aim) || 0, reload: cam.ride ? undefined : cover?.reload,
    });
  };
}
// The same from a replay, as the camera has it during the game. `outside` is the
// exact place of whoever leans out at that moment.
export function sharedRide(mate, car) {
  const role = car && mate?.car === car.id ? mate.role : '', { lean = 0, a, aim = 0 } = mate ?? {};
  // A recorded line is only almost straight.
  const out = lean < 0.01 ? 0 : lean > 0.99 ? 1 : lean;
  return {
    tutor: mate, ride: role === 'drive', guard: role === 'guard', gunner: role === 'drive' && !!mate.leaning,
    cover: role === 'guard' && out ? { aim, reload: mate.reload } : null,
    outside: role ? { out, a, aim } : null,
  };
}

// The pursuer that is nearest to the window. Only they are ever a target.
const reach = 52;
function pursuer(w, p, c) {
  const origin = windowPose(c, 0, 0);
  let target, gap = reach + 14;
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
  if (!target) return;
  return {
    target, gap,
    a: Math.atan2(target.z - origin.z, target.x - origin.x),
    pitch: Math.atan2(target.y + 0.92 - (origin.y + sightHeight), gap),
  };
}
// A pedestrian, another car or scenery between her and the target prevents a shot.
function defend(w, p, c, level, { target, a, pitch }) {
  const sway = Math.min(0.14, Math.abs(c.v) * 0.0009 + Math.abs(c.yawRate || 0) * 0.06);
  const error = Math.sin(w.tick * 0.43) * sway / (1 + level * 0.18);
  return passengerShot(w, p, c, a - c.a + error, pitch, target);
}

const leanTicks = 15;

export function createPair(pilot, cam, say) {
  let car, who, course, chased, next, damage;
  // Asked to go faster. For this ride only, a new one starts calmly.
  let brisk = false;
  // Her own pistol. The spare magazines last, the one in it does not.
  let clip = weapons.pistol.clip, change;
  function finish(kind) {
    // The clothes bought for her are in the same record.
    const key = partnerOf(who);
    who[key] = { trips: 0, escapes: 0, ...who[key] };
    who[key][kind]++;
    say(kind === 'trips' ? 'duoArrived' : 'duoEscaped');
  }
  function stop() {
    if (pilot.companion) pilot.cancel();
    if (cam.ride) {
      cam.yaw = cam.pitch = 0;
      cam.zoom = cam.gunner = cam.ride = false;
      delete cam.steady;
    }
    cam.cover = null;
    cam.guard = cam.shoulder = false;
    car = who = null;
    chased = brisk = false;
  }
  // Faster, or calmly again. In a chase she gives all the car has anyway.
  function hurry(value) {
    if (!car || !cam.ride) return false;
    if (pilot.fleeing) {
      say('duoFlatOut');
      return false;
    }
    brisk = !!value;
    pilot.hurry(brisk, car);
    say(brisk ? 'duoHurry' : 'duoEasy');
    return true;
  }
  // Out of the window or back on the seat, while she drives. Whoever looked through
  // their own eyes still does.
  function lean(out = !cam.gunner) {
    if (!car || !cam.ride || out === !!cam.gunner) return false;
    if (out) {
      cam.shoulder = !cam.first;
      cam.first = cam.cinema = false;
      cam.parking = null;
    } else {
      cam.first = !cam.shoulder;
      cam.shoulder = cam.zoom = false;
    }
    cam.gunner = out;
    cam.yaw = 0;
    cam.pitch = out ? -0.045 : 0;
    delete cam.steady;
    return true;
  }
  // `outside` starts at the window instead of on the seat. The destination 'away' is
  // anywhere without police.
  function start(w, p, destination, outside = false) {
    // Another destination on the way changes nothing about how fast she goes.
    const faster = !!cam.ride && brisk;
    stop();
    const c = pairCar(w, p), away = destination === 'away';
    if (!c || (away && !p.pursuit)) return false;
    pilot.cancel();
    if (destination) {
      pilot.quick = false;
      if (!(away ? pilot.escape(w, c) : pilot.start(c, destination, true))) return false;
      cam.cinema = false;
      cam.parking = null;
      cam.yaw = cam.pitch = 0;
      cam.ride = true;
      course = pilot.remaining;
    } else cam.guard = true;
    next = w.tick + 9;
    damage = c.damage || 0;
    car = c;
    who = p;
    if (outside) lean(true);
    if (faster) pilot.hurry((brisk = true), c);
    say(!destination ? 'duoGuard' : away ? 'duoFlee' : outside ? 'duoReady' : 'duoRide');
    return true;
  }
  function check(w, p, present) {
    if (!car) return false;
    if (!present || who !== p || pairCar(w, p) !== car || (!!cam.ride !== pilot.companion)) {
      stop();
      return false;
    }
    return true;
  }
  function tick(w, p, present, fire) {
    if (!check(w, p, present)) return;
    if (cam.ride && !!p.pursuit !== pilot.fleeing) {
      pilot.flee(w, car, !!p.pursuit);
      if (pilot.fleeing) say('duoFlee');
    }
    if (p.pursuit) chased = true;
    else if (chased) {
      chased = false;
      if (p.escapedAt === w.tick) finish('escapes');
    }
    if ((car.damage || 0) > damage + 0.09) {
      damage = car.damage;
      say('duoBump');
    }
    if (cam.ride) {
      if (cam.gunner && fire) passengerShot(w, p, car, cam.yaw, cam.pitch);
      return;
    }
    // She leans out as soon as somebody is near, follows them with the pistol and
    // sits down again a while after the last one is gone.
    // Nobody shoots at the police over a fine.
    const found = p.pursuit && !p.pursuit.traffic && pursuer(w, p, car);
    // An empty magazine is changed at once, a half empty one when nobody is near.
    if (change && w.tick >= change.until) {
      clip = weapons.pistol.clip;
      change = null;
    } else if (!change && clip < (found ? 1 : p.pursuit ? 9 : weapons.pistol.clip)) {
      change = { item: 'pistol', from: w.tick, until: w.tick + weapons.pistol.reload };
      if (p.pursuit) say('duoReload');
    }
    let { cover } = cam;
    if (found) {
      if (!cover?.out) next = Math.max(next, w.tick + leanTicks);
      cover = cam.cover ??= { id: 'noa-cover', a: found.a, aim: found.pitch };
      Object.assign(cover, { out: true, seen: w.tick });
      cover.a += 0.4 * Math.atan2(Math.sin(found.a - cover.a), Math.cos(found.a - cover.a));
      cover.aim += 0.4 * (found.pitch - cover.aim);
    } else if (cover) {
      if (cover.out && w.tick - cover.seen > (p.pursuit ? 45 : 10)) Object.assign(cover, { out: false, seen: w.tick });
      else if (!cover.out && w.tick - cover.seen > leanTicks + 9) cam.cover = null;
    }
    if (cover) cover.reload = change;
    if (found && found.gap < reach && !change && w.tick >= next) {
      const level = trust(p);
      if (defend(w, p, car, level, found)) {
        cover.tick = w.tick;
        clip--;
        next = w.tick + 26 - level * 2;
      } else next = w.tick + 6;
    }
  }
  return {
    start, stop, check, tick, lean, hurry,
    arrived() {
      if (car && cam.ride && course >= 100) finish('trips');
    },
    get active() { return !!car; },
    get brisk() { return brisk; },
    get clip() { return clip; },
    get reload() { return change; },
  };
}
