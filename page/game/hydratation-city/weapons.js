import { resistance } from './drivetrain.js';
// Shared by solo and the room simulation. Damage is expressed in points,
// range in metres and time between shots in 30 Hz simulation ticks.
import { clamp, dist, shotBlocked } from './world.js';
import { halfLength, halfWidth, knockDown, walkers } from './contacts.js';
import { isHeavy } from './drivetrain.js';
import { aircraftTypes } from './aviation.js';
import { report } from './police.js';

export const weapons = {
  pistol: { shop: 'armory', price: 400, power: 34, range: 55, delay: 8 },
  revolver: { shop: 'armory', price: 600, power: 58, range: 75, delay: 15 },
  machineGun: { shop: 'blackMarket', price: 2600, power: 44, range: 125, delay: 3 },
  sniper: { shop: 'blackMarket', price: 3800, power: 165, range: 400, delay: 32 },
  launcher: { shop: 'blackMarket', price: 6000, power: 560, range: 210, delay: 50, blast: 7 },
};
export const sightHeight = 1.58;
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

function trace(w, p, people, range, pitch) {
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
    if (o === p || o.fall || o.hospitalUntil || o.arrest?.exitUntil > w.tick) continue;
    probe(o, 0.32, 0.32, 0, 1.82);
  }
  for (const o of w.cars) {
    if (o.sinking || o.carrier) continue;
    const top = isHeavy(o) ? 3.1 : o.type === 'bike' || o.type === 'moto' ? 1.45 : 1.65;
    probe(o, halfLength(o), halfWidth(o), 0.08, top);
  }
  for (const o of w.aircraft || []) {
    probe(o, halfLength(o), halfWidth(o), 0.16, 2.45);
    const span = aircraftTypes[o.type].span / 2;
    if (o.type === 'plane') probe(o, 1.16, span, 2.13, 2.38);
    else probe(o, 1.64, span, 2.36, 3);
  }
  const at = (t) => ({ x: origin.x + d.x * t, y: origin.y + d.y * t, z: origin.z + d.z * t });
  for (let t = 0.1; t < distance; t += 0.2) {
    if (shotBlocked(w, at(t))) return { origin, end: at(t), impact: true };
  }
  return { origin, end: at(distance), target, impact: !!target };
}

// Where a shot from `pose` would end, for the reticle seen over the shoulder.
// Past this range the two lines of sight meet on screen.
export function sightline(w, p, pose, range = 90) {
  const people = walkers(w).filter((o) => o.id !== p.id);
  return trace(w, pose, people, Math.min(range, weapons[p.weapon].range), pose.pitch).end;
}

export function victim(w, p) {
  if (!p.weapon || !p.owned.includes(p.weapon)) return;
  const { target } = trace(w, p, walkers(w), 4, p.aim || 0);
  if (
    target &&
    w.people.includes(target) &&
    dist(p, target) <= 4 &&
    !target.officer &&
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
  p.cash += amount;
  p.loot = amount;
  report(w, p, p);
  return 'robbed';
}

function strength(o) {
  if (!o.type) return o.officer ? 145 : 100;
  if (o.crew) return o.type === 'plane' ? 520 : 260;
  if (isHeavy(o)) return 720;
  if (o.police) return 420;
  if (o.type === 'bike') return 75;
  if (o.type === 'moto') return 155;
  if (['cybertruck', 'modely', 'vezel', 'hilux', 'suv', 'bentayga', 'cayenne'].includes(o.type)) return 400;
  return 310;
}

// The server already transmits brake and lift. On foot with a weapon
// drawn, negative brake is the trigger and lift carries normalized pitch.
export function fire(w, p, input, people, destroy) {
  const spec = weapons[p.weapon];
  if (!spec || !p.owned.includes(p.weapon)) return;
  p.aim = clamp(+input.lift || 0, -1, 1) * maxPitch;
  if (!(input.brake < 0) || w.tick < p.readyAt) return;
  p.readyAt = w.tick + spec.delay;
  const { origin, end, target, impact } = trace(w, p, people, spec.range, p.aim);
  const shot = { tick: w.tick, by: p.id, weapon: p.weapon, origin, end, impact, hit: !!target };
  (w.shots ??= []).push(shot);
  let severe = false,
    fatal = false;
  function damage(o, power) {
    if (o.wreck || o.sinking || o.carrier || o.fall || o.hospitalUntil || o.arrest?.exitUntil > w.tick)
      return;
    const fraction = power / (strength(o) * resistance(o));
    o.damage = Math.min(1, (o.damage || 0) + fraction);
    if (o === target) shot.remaining = Math.ceil(100 * (1 - o.damage));
    if (o.officer || o.police) severe = true;
    if (!o.type) {
      o.healAt = w.tick + 450;
      if (o.damage < 1) return;
      knockDown(w, { v: 2, a: p.a }, o, people);
      o.fall.fatal = true;
      o.fall.by = p.id;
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
  if (spec.blast && impact) {
    for (const o of [...people, ...w.cars, ...(w.aircraft || [])]) {
      if (o === target) continue;
      const gap = Math.hypot(dist(o, end), o.y + 1 - end.y);
      if (gap >= spec.blast) continue;
      let blocked = false;
      for (let t = 0.25; t < gap; t += 0.2) {
        const f = t / gap;
        if (
          shotBlocked(w, {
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
  if (target) damage(target, spec.power);
  // A burst is one report. New casualties and attacks on police escalate it.
  if (!p.pursuit || severe || w.tick >= (p.reportAt ?? 0)) {
    report(w, p, p, fatal, severe);
    p.reportAt = w.tick + 150;
  }
}
