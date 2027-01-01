import { resistance } from './drivetrain.js';
// Shared by solo and the room simulation. Damage is expressed in points,
// range in metres and time between shots in 30 Hz simulation ticks.
import { roomStops, together, visit } from './addresses.js';
import { roofStops, upHigh } from './roofs.js';
import { clamp, dist, height, shotBlocked } from './world.js';
import { halfLength, halfWidth, knockDown, walkers } from './contacts.js';
import { isHeavy } from './drivetrain.js';
import { aircraftTypes } from './aviation.js';
import { sentence } from './billing.js';
import { investigate, unseen } from './inquiry.js';
import { enlist, report } from './police.js';
import { alarm, dice, loudness, startle } from './alarm.js';
import { answer } from './officers.js';
import { driverOf, seatOf, slay } from './drivers.js';
import { shove } from './ricochet.js';
import { lent, markAt, onRange, score, trainingOf } from './training.js';

// `clip` rounds fit into the weapon, `reload` ticks change them, and the shops sell
// `box` more rounds for `refill`.
export const weapons = {
  pistol: { shop: 'armory', price: 400, power: 34, range: 55, delay: 8, clip: 15, reload: 45, box: 30, refill: 45 },
  revolver: { shop: 'armory', price: 600, power: 58, range: 75, delay: 15, clip: 6, reload: 69, box: 12, refill: 40 },
  machineGun: { shop: 'blackMarket', price: 2600, power: 44, range: 125, delay: 3, long: true, clip: 30, reload: 60, box: 60, refill: 150 },
  sniper: { shop: 'blackMarket', price: 3800, power: 165, range: 400, delay: 32, long: true, clip: 5, reload: 84, box: 10, refill: 160 },
  launcher: { shop: 'blackMarket', price: 6000, power: 560, range: 210, delay: 50, blast: 7, long: true, clip: 1, reload: 60, box: 2, refill: 700 },
};
// Rounds are counted for whoever has `ammo`: the player of the solo game. In a
// room nobody runs out. A new weapon, and one of a save from before there was
// ammunition, comes with a full magazine and six more. The pistol that Noa keeps in
// the car never runs out of spare ones.
const spares = 6;
export const mostSpare = (item) => weapons[item].clip * spares * 2;
export function roundsOf(p, item, shared) {
  if (!p.ammo) return;
  if (shared) return (p.ammo.shared ??= { clip: weapons[item].clip });
  return (p.ammo[item] ??= { clip: weapons[item].clip, spare: weapons[item].clip * spares });
}
// What can be fired out of the window of a car. Whoever had something else in the
// hand, or nothing, gets the pistol of the car.
const outOfWindow = ['pistol', 'revolver', 'machineGun'];
export function windowWeapon(p) {
  const own = p.pocket ?? p.weapon;
  if (outOfWindow.includes(own) && p.owned.includes(own)) return { item: own };
  return { item: 'pistol', shared: true };
}
export const windowChoices = (p) => [...outOfWindow.filter((item) => p.owned.includes(item)), 'shared'];
// At the wheel, without Noa: the one in the pocket if it goes through a window, or
// else the first one that does. Undefined for whoever has none.
export const wheelChoices = (p) => outOfWindow.filter((item) => p.owned.includes(item));
export function wheelGun(p) {
  const choices = wheelChoices(p), own = p.pocket ?? p.weapon;
  return choices.includes(own) ? own : choices[0];
}
// The weapon whose magazine counts right now. `inCar` is 'wheel' for whoever drives
// and true for whoever leans out beside Noa. Nothing on the lanes of a club, where
// the rounds are part of the price.
function loaded(w, p, inCar) {
  if (inCar) {
    const { item, shared } = inCar === 'wheel' ? { item: wheelGun(p) } : windowWeapon(p);
    return { item, shared, mag: item && roundsOf(p, item, shared) };
  }
  if (!p.weapon || trainingOf(w, p)) return {};
  return { item: p.weapon, mag: roundsOf(p, p.weapon) };
}
export function magazine(w, p, inCar) {
  const { item, shared, mag } = loaded(w, p, inCar);
  return mag && { item, shared, clip: mag.clip, spare: mag.spare ?? Infinity, size: weapons[item].clip };
}
export function reload(w, p, inCar) {
  const { item, shared, mag } = loaded(w, p, inCar);
  if (!mag || p.reload || p.fall) return 'busy';
  if (mag.clip >= weapons[item].clip) return 'fullClip';
  if (!(mag.spare ?? Infinity)) return 'noRounds';
  p.reload = { item, from: w.tick, until: w.tick + weapons[item].reload, ...(shared && { shared }), ...(inCar && { inCar }) };
  return 'ok';
}
// Called once per tick. Whoever puts the weapon away has to start again.
export function reloading(w, p) {
  const r = p.reload;
  if (!r) return;
  const { item, shared, mag } = loaded(w, p, r.inCar);
  if (!mag || item !== r.item || !!shared !== !!r.shared || p.fall || w.tick > r.until + 30) return void delete p.reload;
  if (w.tick < r.until) return;
  const take = Math.min(weapons[item].clip - mag.clip, mag.spare ?? Infinity);
  mag.clip += take;
  if (mag.spare !== undefined) mag.spare -= take;
  delete p.reload;
}
// One round less, or a click and a new magazine.
function spend(w, p, inCar) {
  const { mag } = loaded(w, p, inCar);
  if (p.reload) return false;
  if (!mag) return true;
  if (mag.clip > 0) {
    mag.clip--;
    return true;
  }
  p.dryAt = w.tick;
  p.readyAt = w.tick + 12;
  reload(w, p, inCar);
  return false;
}
// A weapon in the hand is carried low, and nothing else changes. It goes up while
// its owner aims and stays up for a moment after a shot. Only then `raised` is
// set and `aim` holds the pitch.
export const upTicks = 45;
export function lower(p) {
  delete p.aim;
  delete p.raised;
}
// Whatever needs both hands puts the weapon in the pocket. It comes back to the
// hand as soon as they are free again: see handsFull() in core.js.
export function pocket(p) {
  if (p.owned.includes(p.weapon)) p.pocket = p.weapon;
  delete p.weapon;
  if (!p.reload?.inCar) delete p.reload;
  lower(p);
}
export function holster(p) {
  delete p.reload;
  delete p.weapon;
  delete p.pocket;
  lower(p);
}
// On wheels there is one hand for the weapon, too little for a long one.
export const steady = (w, p) => !(weapons[p.weapon]?.long && w.skating?.[p.lot]);
// In handcuffs, or on the way out of the police station.
const detained = (w, o) => !!o.arrest?.stage || o.arrest?.exitUntil > w.tick;
export const sightHeight = 1.58;
// The parts of a reload at which the hand lets go of the old magazine, pushes in the
// new one and works the slide, for the drawing and the sounds.
export const swapSounds = { out: 0.13, in: 0.69, rack: 0.86 };
export const maxPitch = 1.48;

// A ray against oriented boxes in the target's frame. Returning the entry
// distance keeps a pedestrian behind a vehicle out of the line of fire.
function entry(o, d, target, length, width, bottom, top) {
  const x = o.x - target.x,
    z = o.z - target.z;
  const c = Math.cos(target.a),
    s = Math.sin(target.a);
  let along = x * c + z * s,
    across = z * c - x * s,
    up = o.y - target.y;
  let forward = d.x * c + d.z * s,
    side = d.z * c - d.x * s,
    vertical = d.y;
  if (target.crew) {
    // Undo the air model's yaw, pitch and bank in render order.
    const cp = Math.cos(target.pitch),
      sp = Math.sin(target.pitch);
    const cl = Math.cos(target.lean),
      sl = Math.sin(target.lean);
    [along, up] = [along * cp + up * sp, up * cp - along * sp];
    [forward, vertical] = [forward * cp + vertical * sp, vertical * cp - forward * sp];
    [up, across] = [up * cl + across * sl, across * cl - up * sl];
    [vertical, side] = [vertical * cl + side * sl, side * cl - vertical * sl];
  }
  let near = 0,
    far = Infinity;
  for (const [offset, rate, min, max] of [
    [along, forward, -length, length],
    [across, side, -width, width],
    [up, vertical, bottom, top],
  ]) {
    if (Math.abs(rate) < 1e-8) {
      if (offset < min || offset > max) return Infinity;
      continue;
    }
    const a = (min - offset) / rate,
      b = (max - offset) / rate;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return Infinity;
  }
  return near;
}

// What stops a shot depends on where it was fired: in a room of a building, or
// in the open and on the roofs.
function stopper(w, floor, blast) {
  const room = visit(floor);
  if (room) return (q) => roomStops(room, q.x, q.y, q.z, w.roomDoors);
  return (q, over) => shotBlocked(w, q, blast) || (q.y > height(q.x, q.z) + 2.4 && roofStops(q.x, q.y, q.z, 0, over));
}

// A door or a pane inside a building is only 10 cm thick.
const strideOf = (p) => (visit(p.floor) ? 0.08 : 0.2);

function trace(w, p, people, range, pitch, car) {
  const origin = { x: p.x, y: p.y + sightHeight, z: p.z };
  const d = { x: Math.cos(p.a) * Math.cos(pitch), z: Math.sin(p.a) * Math.cos(pitch), y: Math.sin(pitch) };
  let distance = range,
    target;
  function probe(o, length, width, bottom, top) {
    if (Math.abs(origin.x - o.x) > distance + 6 || Math.abs(origin.z - o.z) > distance + 6) return;
    const t = entry(origin, d, o, length, width, bottom, top);
    if (t < distance) {
      distance = t;
      target = o;
    }
  }
  for (const o of people) {
    if (o === p || o.fall || o.hospitalUntil || detained(w, o)) continue;
    probe(o, 0.32, 0.32, 0, 1.82);
  }
  for (const o of w.cars) {
    if (o === car || o.sinking || o.carrier) continue;
    // Whoever rides is taller than the machine.
    const top = isHeavy(o) ? 3.1 : o.type === 'bike' || o.type === 'moto' ? (driverOf(w, o) ? 1.78 : 1.45) : 1.65;
    probe(o, halfLength(o), halfWidth(o), 0.08, top);
  }
  for (const o of w.aircraft || []) {
    probe(o, halfLength(o), halfWidth(o), 0.16, 2.45);
    const span = aircraftTypes[o.type].span / 2;
    if (o.type === 'plane') probe(o, 1.16, span, 2.13, 2.38);
    else probe(o, 1.64, span, 2.36, 3);
  }
  // A target of a shooting club, if nobody stands in front of it.
  const mark = markAt(w, p, origin, d, distance);
  if (mark) {
    distance = mark.t;
    target = undefined;
  }
  const at = (t) => ({ x: origin.x + d.x * t, y: origin.y + d.y * t, z: origin.z + d.z * t });
  const stops = stopper(w, p.floor, !!weapons[p.weapon]?.blast);
  // On a roof the weapon goes over the parapet at the edge.
  const edge = upHigh(p) ? 1.3 : 0;
  const step = strideOf(p);
  for (let t = 0.1; t < distance; t += step) {
    if (stops(at(t), t < edge)) return { origin, d, end: at(t), impact: true };
  }
  return { origin, d, end: at(distance), target, mark, impact: !!(target || mark) };
}

// The driver a bullet meets on its way through a vehicle, or nobody.
function atWheel(w, c, origin, d) {
  const driver = c.type && !c.armored && driverOf(w, c);
  if (!driver) return;
  const { x, z, long, wide, low, high } = seatOf(c), C = Math.cos(c.a), S = Math.sin(c.a);
  // Behind a lorry or a bus there is a lot more than glass in between.
  if (isHeavy(c) && d.x * C + d.z * S > 0.8) return;
  const seat = { x: c.x + x * C - z * S, z: c.z + x * S + z * C, y: c.y, a: c.a };
  return entry(origin, d, seat, long, wide, low, high) < Infinity ? driver : undefined;
}

// Where a shot from `pose` would end, for the reticle seen over the shoulder.
// Past this range the two lines of sight meet on screen.
export function sightline(w, p, pose, car, range = 90) {
  const people = walkers(w).filter((o) => o.id !== p.id);
  return trace(w, pose, people, Math.min(range, weapons[pose.weapon ?? p.weapon].range), pose.pitch, car).end;
}

export function victim(w, p) {
  if (!p.weapon || !p.owned.includes(p.weapon)) return;
  const { target } = trace(w, p, walkers(w), 4, p.aim || 0);
  if (
    target &&
    w.people.includes(target) &&
    dist(p, target) <= 4 &&
    !target.officer &&
    !target.guard &&
    !target.contract &&
    !(target.robbedUntil > w.tick)
  )
    return target;
}

export function rob(w, p, target) {
  const amount = 40 + ((target.id * 23 + w.tick) % 81);
  target.robbedUntil = w.tick + 1800;
  target.surrenderUntil = w.tick + 90;
  target.v = 0;
  // They run as soon as they may lower their hands, and whoever saw it at once.
  startle(w, target, p, 90);
  alarm(w, p, w.people.filter((o) => o !== target), 13);
  p.upUntil = w.tick + 60;
  p.cash += amount;
  p.loot = amount;
  sentence(p, 'robbery');
  report(w, p, p);
  answer(w, p, p, w.people, 30);
  return 'robbed';
}

function strength(o) {
  // An officer wears a vest.
  if (!o.type) return o.officer || o.guard ? 130 : 100;
  if (o.crew) return o.type === 'plane' ? 520 : 260;
  // Steel and thick glass, see armored.js.
  if (o.armored) return 1500;
  if (isHeavy(o)) return 720;
  if (o.police) return 420;
  if (o.type === 'bike') return 75;
  if (o.type === 'moto') return 155;
  if (['cybertruck', 'modely', 'vezel', 'hilux', 'suv', 'bentayga', 'cayenne', 'pajero'].includes(o.type)) return 400;
  return 310;
}

// Whoever a shot takes off their feet does not get up again. Most people go down
// with the first one. An officer in a vest takes more, and less with every hit.
function falls(w, o, power) {
  if (o.damage >= 1) return true;
  if (w.players[o.id] === o) return false;
  return dice(o.id, w.tick % 1013) < Math.min(0.96, o.officer || o.guard ? 0.6 * o.damage : (2.1 * power) / strength(o));
}
// Those who are still standing are hurt, and it shows.
function wound(w, o, a) {
  o.hitAt = w.tick;
  o.hitFrom = Math.round((a + Math.PI) * 100) / 100;
  if (w.players[o.id] !== o) o.healAt = w.tick + 900;
}

// The server already transmits brake and lift. On foot or on skates with a
// weapon in the hand, negative brake is the trigger, `aim` raises the weapon and
// lift carries normalized pitch.
export function fire(w, p, input, people, destroy) {
  const spec = weapons[p.weapon];
  if (!spec || !(p.owned.includes(p.weapon) || lent(w, p))) return;
  const series = trainingOf(w, p), trigger = input.brake < 0;
  if (!steady(w, p) || !(trigger || input.aim || series || w.tick < p.upUntil)) return lower(p);
  p.raised = true;
  p.aim = clamp(+input.lift || 0, -1, 1) * maxPitch;
  if (!trigger || w.tick < p.readyAt || series?.over || !spend(w, p)) return;
  p.readyAt = w.tick + spec.delay;
  p.upUntil = w.tick + upTicks;
  const { severe, fatal, target, mark } = discharge(w, p, spec, people, destroy);
  // A single round: the next one goes in at once.
  if (spec.clip === 1) reload(w, p);
  score(w, p, mark);
  // On the range of a club nobody is frightened and nobody calls the police.
  if (!target && !spec.blast && onRange(w, p, w.shots.at(-1).end)) return;
  reportShot(w, p, people, spec, p.weapon, target, severe, fatal);
}

function reportShot(w, p, people, spec, weapon, target, severe, fatal) {
  // Everybody around hears it, and some also see where it lands.
  alarm(w, p, people, loudness[weapon]);
  const { end, impact } = w.shots.at(-1);
  if (dist(end, p) > loudness[weapon] / 2) alarm(w, end, people, spec.blast ? 60 : 16);
  // From a roof or a window, with nobody around: they look for whoever it was.
  if (unseen(w, p, people, target)) {
    const site = target ?? (impact ? { x: end.x, z: end.z, y: height(end.x, end.z), floor: 'G' } : undefined);
    return investigate(w, p, site, { fatal, severe });
  }
  // A burst is one report. New casualties and attacks on police escalate it.
  if (severe && p.pursuit) p.pursuit.limit = 1000;
  if (!p.pursuit || fatal || w.tick >= (p.reportAt ?? 0)) {
    report(w, p, p, fatal, severe);
    p.reportAt = w.tick + 150;
  }
  answer(w, p, p, people, loudness[weapon]);
  if (p.pursuit && (target?.officer || target?.police)) p.pursuit.attackAt = w.tick;
  // The other one in that car does not wait for the radio.
  if (target?.police && target.slain === w.tick) enlist(w, target, p);
}

// The side of the front passenger, away from the wheel: -1 is the left one, where it
// is in most cars of this city, and 1 the right one.
export const passengerSide = (c) => (seatOf(c).z < 0 ? 1 : -1);
// Use a shared pose for the passenger camera and the simulated shot. The passenger
// leans out of the window beside them, above the roofline when looking across.
export function windowPose(c, yaw, pitch, weapon = 'pistol') {
  const side = 0.86 * passengerSide(c);
  const height = ['suv', 'cybertruck', 'hilux', 'pajero', 'bentayga'].includes(c.type) ? 2.12 : 1.86;
  return {
    x: c.x - side * Math.sin(c.a), z: c.z + side * Math.cos(c.a), y: c.y + height - sightHeight,
    floor: c.floor, a: c.a + yaw, aim: pitch, pitch, v: 0, weapon,
  };
}

// Offline only. Keep the driver as the legal owner of the action without
// equipping them on foot or changing their heading, car controls or inventory.
export function windowShot(w, p, c, yaw, pitch, cover, people, destroy) {
  if ((!cover && w.tick < p.readyAt) || !Number.isFinite(yaw) || !Number.isFinite(pitch)) return;
  const item = cover ? 'pistol' : windowWeapon(p).item;
  const shooter = windowPose(c, yaw, clamp(pitch, -1.2, 1.2), item);
  return shotFrom(w, p, c, shooter, item, people, destroy, true, cover);
}
// A shot from `shooter`, a pose at a window of the car `c`, that goes through
// everything of that car. `inCar` tells whose magazine it is, see loaded().
export function shotFrom(w, p, c, shooter, item, people, destroy, inCar, cover) {
  const spec = weapons[item], others = people.filter((o) => o !== p);
  const ray = trace(w, shooter, others, spec.range, shooter.aim, c);
  if (cover ? ray.target !== cover : !spend(w, p, inCar)) return;
  const { severe, fatal, target } = discharge(w, p, spec, others, destroy, shooter, ray);
  if (cover) w.shots.at(-1).companion = true;
  else p.readyAt = w.tick + spec.delay;
  reportShot(w, p, others, spec, item, target, severe, fatal);
  return true;
}

// One shot along the line of sight of whoever holds the weapon, and all it does.
function discharge(w, p, spec, people, destroy, shooter = p, ray) {
  const { origin, d, end, target, mark, impact } = ray ?? trace(w, shooter, people, spec.range, shooter.aim);
  const shot = { tick: w.tick, by: p.id, weapon: shooter.weapon, origin, end, impact, hit: !!target };
  if (mark) shot.points = mark.points;
  if (target && !target.type) shot.body = true;
  if (mark?.plate !== undefined) shot.plate = true;
  (w.shots ??= []).push(shot);
  let severe = false,
    fatal = false;
  function damage(o, power) {
    if (o.wreck || o.sinking || o.carrier || o.fall || o.hospitalUntil || detained(w, o)) return;
    const fraction = power / (strength(o) * resistance(o));
    // Bullets stop an armoured truck. Only a rocket blows it up, with the money.
    o.damage = o.armored && !spec.blast ? Math.max(o.damage || 0, Math.min(0.9, (o.damage || 0) + fraction)) : Math.min(1, (o.damage || 0) + fraction);
    if (o.armored && w.players[p.id]) {
      Object.assign(o.armored, { by: p.id, hitAt: w.tick });
      severe = true;
    }
    if (o === target) shot.remaining = Math.ceil(100 * (1 - o.damage));
    if (o.officer || o.police) severe = true;
    if (!o.type) {
      o.healAt = w.tick + 450;
      if (!falls(w, o, power)) return wound(w, o, shooter.a);
      knockDown(w, { v: 2, a: shooter.a }, o, people);
      o.fall.fatal = true;
      o.fall.by = p.id;
      // The ambulance is not for free after a shot by the police or their own rocket.
      if (p.officer || p.guard || o === p) o.fall.own = true;
      if (o.contract) o.fall.missionHit = !spec.blast && p.job?.id === o.contract;
      delete o.damage;
      delete o.healAt;
      severe = fatal = true;
    } else {
      if (!o.crew) {
        const front = (end.x - o.x) * Math.cos(o.a) + (end.z - o.z) * Math.sin(o.a) > 0;
        (o.dents ??= {})[front ? 'front' : 'rear'] = { depth: o.damage, offset: 0 };
      }
      if (o.damage === 1) {
        if (o.crew?.length || o.driver || o.passenger) severe = true;
        destroy(w, o);
        shot.destroyed = true;
      }
    }
  }
  function atDriver(c, { player, officer }) {
    shot.driver = true;
    if (player) {
      // Players are as strong as on foot. With the last hit they fall out.
      damage(player, spec.power);
      shot.remaining = Math.ceil(100 * (1 - Math.min(1, player.damage ?? 1)));
      if (!player.fall) return void (severe = true);
      delete c.driver;
      shove(w, c, { x: Math.cos(c.a) * c.v, z: Math.sin(c.a) * c.v, w: 0 });
      if (!p.officer && !p.guard) sentence(p, 'people');
      return;
    }
    shot.remaining = 0;
    severe = fatal = true;
    slay(w, c, people);
    // The window. Even a car that was about to give up holds on.
    c.damage = Math.max(c.damage || 0, Math.min(0.97, (c.damage || 0) + 0.02));
    sentence(p, officer ? 'officers' : 'people');
  }
  if (spec.blast && impact) {
    const stops = stopper(w, p.floor, true);
    for (const o of [...people, ...w.cars, ...(w.aircraft || [])]) {
      if (o === target) continue;
      const gap = Math.hypot(dist(o, end), o.y + 1 - end.y);
      if (gap >= spec.blast) continue;
      let blocked = false;
      for (let t = 0.25; t < gap; t += strideOf(p)) {
        const f = t / gap;
        if (
          stops({
            x: end.x + (o.x - end.x) * f,
            y: end.y + (o.y + 1 - end.y) * f,
            z: end.z + (o.z - end.z) * f,
          })
        ) {
          blocked = true;
          break;
        }
      }
      if (!blocked) damage(o, spec.power * (1 - gap / spec.blast));
    }
  }
  // One shot at the driver is enough, and it does not blow the car up. Officers
  // shoot at the suspect only.
  const driver = target && !spec.blast && (!p.officer || target === p.against) && atWheel(w, target, origin, d);
  if (driver) atDriver(target, driver);
  else if (target) damage(target, spec.power);
  return { severe, fatal, target, mark };
}

// An officer returns fire. The further away and the faster the suspect, the
// harder it gets, and with anybody else in the way they hold it.
export const sidearm = { ...weapons.pistol, power: 15 };
export function returnFire(w, cop, p, people, destroy) {
  const car = w.cars.find((c) => c.driver === p.id);
  if (car) return fireAtCar(w, cop, undefined, car, p, people, destroy);
  const gap = dist(cop, p), pitch = Math.atan2(p.y + 1.2 - cop.y - sightHeight, gap);
  const aimed = { ...cop, a: Math.atan2(p.z - cop.z, p.x - cop.x) };
  const others = people.filter((o) => o !== cop);
  if (trace(w, aimed, others, sidearm.range, pitch).target !== p) return false;
  const spread = 0.05 + 0.007 * Math.min(6, Math.abs(p.v || 0));
  const { a } = cop;
  cop.a = aimed.a + spread * (2 * dice(cop.id, w.tick % 2003) - 1);
  cop.aim = pitch + 0.03 * (2 * dice(cop.id, w.tick % 2011) - 1);
  discharge(w, cop, sidearm, others, destroy);
  alarm(w, cop, others, loudness.pistol);
  cop.a = a;
  cop.aim = pitch;
  return true;
}
// The same at a suspect who shoots out of the window of the car `c`. Most of what
// hits stays in the car, and one in three can get as far as the driver. `from` is the patrol car of an officer who leans out of it, if any.
export function fireAtCar(w, cop, from, c, p, people, destroy) {
  const seat = seatOf(c), x = c.x + seat.x * Math.cos(c.a), z = c.z + seat.x * Math.sin(c.a);
  const gap = Math.hypot(x - cop.x, z - cop.z), a = Math.atan2(z - cop.z, x - cop.x);
  const pitch = Math.atan2(c.y + 0.75 - cop.y - sightHeight, gap), others = people.filter((o) => o !== cop && o !== p);
  if (trace(w, { ...cop, a }, others, sidearm.range, pitch, from).target !== c) return false;
  const spread = 0.055 + 0.0018 * Math.min(40, Math.abs(c.v || 0)), roll = (n) => 2 * dice(cop.slot ?? 5, (w.tick * 3 + n) % 2003) - 1;
  const shooter = { ...cop, a: a + spread * roll(1), aim: pitch + 0.03 * roll(2), against: roll(3) < -0.34 ? c : undefined };
  const ray = trace(w, shooter, others, sidearm.range, shooter.aim, from);
  discharge(w, shooter, sidearm, others, destroy, shooter, ray);
  alarm(w, cop, others, loudness.pistol);
  return true;
}
// Whether one person sees another, over the cars and past the walls. Somebody who
// fires holds the weapon over the parapet, `over` metres around them.
export function inSight(w, from, to, range, over = 0) {
  const gap = dist(from, to);
  if (gap > range) return false;
  if (!together(visit(from.floor), visit(to.floor))) return false;
  const y = from.y + sightHeight, rise = to.y + 1.3 - y, stops = stopper(w, from.floor);
  for (let t = 0.4; t < gap - 0.3; t += 0.4) {
    const f = t / gap;
    if (stops({ x: from.x + (to.x - from.x) * f, y: y + rise * f, z: from.z + (to.z - from.z) * f }, gap - t < over)) return false;
  }
  return true;
}
