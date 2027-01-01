// Client driver. Feed the same fixed-step inputs to solo physics, network
// prediction and the room. No direct writes to the vehicle pose or speed.
import { clamp, dist, nearby, paths, point, junctions, signalColor, stopLine, PI } from './world.js';
import {
  halfLength,
  halfWidth,
  walkers,
  roadsideHits,
  blockedGround,
  vehiclesTouch,
  contact,
} from './contacts.js';
import { gearLimits, hasPilot } from './drivetrain.js';
import { driveLimit, drivingSpecs, pavement, steeringSpeed, steeringGain } from './handling.js';
import { vehicles } from './dispatch.js';
import { haven, layby, pilotRoute } from './pilot-route.js';
import { bayTaken, gardenWay, homeYard, spacing } from './garden-parking.js';
const { sin, cos, atan2, abs, min, max, sqrt } = Math;
const expressways = new Set(paths.filter((p) => p.loop || p.id === p.radial).map((p) => p.id));
const wrap = (a) => atan2(sin(a), cos(a));
const brake = { brake: 1, go: 0, turn: 0 };
const forward = (c, p, a) => (p.x - c.x) * cos(a) + (p.z - c.z) * sin(a);
const offset = (c, a, d, s) => ({ x: c.x + d * cos(a) - s * sin(a), z: c.z + d * sin(a) + s * cos(a) });

function lights(w, c, v, grip, stop = 6) {
  if (c.floor !== 'G') return Infinity;
  const east = abs(cos(c.a)) > 0.92;
  if (!east && abs(sin(c.a)) < 0.92) return Infinity;
  let gap = Infinity;
  for (const j of junctions) {
    if (abs(east ? j.z - c.z : j.x - c.x) > 12) continue;
    const d = forward(c, j, c.a) - stopLine - halfLength(c) - 0.8;
    if (d < -0.7 || d > 60) continue;
    const phase = signalColor(w.tick, j.group, east);
    if (phase === 'red' || (phase === 'amber' && d > (v * v) / (2 * stop * grip))) gap = min(gap, max(0, d));
  }
  return gap;
}
function traffic(w, c, people, heading, reach, quick) {
  const items = [];
  const deck = expressways.has(c.floor) && nearby(c.x, c.z).find((h) => h.id === c.floor);
  const here = deck && point(deck.p, deck.s);
  const direction = deck && Math.sign(cos(heading - here.a));
  function add(o, width, length, pedestrian) {
    if (c === o) return;
    const sameRoad = c.floor === o.floor && (deck || (quick && c.floor === 'G'));
    if (!sameRoad && abs(o.y - c.y) > 2.2) return;
    let d = forward(c, o, heading),
      side = forward(c, o, heading + PI / 2),
      angle = o.a - heading;
    // On a curved deck a straight projection puts traffic in the wrong
    // lane. Measure separation along the road and wrap only at a loop seam.
    if (deck && sameRoad && abs(d) < reach + 30 && abs(side) < reach + 30) {
      const hit = nearby(o.x, o.z).find((h) => h.p === deck.p);
      if (hit) {
        const there = point(hit.p, hit.s);
        d = direction * (hit.s - deck.s);
        if (hit.p.loop) d -= Math.round(d / hit.p.len) * hit.p.len;
        side = direction * (forward(there, o, there.a + PI / 2) - forward(here, c, here.a + PI / 2));
        angle = o.a - there.a + (direction < 0 ? PI : 0);
      }
    }
    const u = abs(cos(angle)),
      v = abs(sin(angle));
    // Somebody who drives into the way counts from further to the side.
    const wide = !quick ? 12 : !pedestrian && o.v * side * sin(angle) < 0 && v > 0.5 ? 38 : 18;
    if (d < -12 || d > reach + 10 || abs(side) > wide) return;
    items.push({
      d,
      side,
      turning: quick && o.ai && !o.loop && (o.arc || (o.braking && o.v > 0)),
      speed: pedestrian ? 0 : o.v * cos(angle),
      across: pedestrian ? 0 : o.v * sin(angle),
      stopping: !!o.braking,
      width: halfWidth(c) + width * u + length * v + 0.2,
      length: halfLength(c) + length * u + width * v + (pedestrian ? 1.25 : 0.85),
      pedestrian,
    });
  }
  for (const o of vehicles(w)) add(o, halfWidth(o), halfLength(o), false);
  for (const o of people) add(o, 0.43, 0.43, true);
  return items;
}
function canShift(w, c, a, shift, items, reach) {
  for (const o of items) {
    const predicted = o.d + o.speed * min(2, max(0, o.d) / max(5, c.v));
    if (max(o.d, predicted) < -o.length - 2 || min(o.d, predicted) > reach) continue;
    if (
      abs(o.side - shift) < o.width + 0.2 ||
      (o.d < o.length + 3 && o.d > -o.length && o.side * shift > 0 && abs(o.side) < abs(shift) + o.width)
    )
      return false;
  }
  return clearRoad(w, c, a, shift, reach);
}
function clearRoad(w, c, a, shift, reach) {
  if (c.floor === 'G')
    for (let d = 2; d <= reach; d += 1.5) {
      const q = { ...c, ...offset(c, a, d, shift * min(1, d / 10)), a };
      if (blockedGround(q) || roadsideHits(w, q).length) return false;
    }
  return true;
}

// All targets are relative to the route lane. Keep that lane by default,
// including on an empty expressway. Only a slower vehicle triggers a pass.
function fastLane(w, c, path, index, left, lateral, items, shift, quick, preview) {
  const node = path[index],
    a = path[index - 1].angle,
    v = max(0, c.v),
    side = node.laneOffset;
  if (!side || node.floor !== c.floor || (!node.canCross && c.floor !== 'G')) return 0;
  let room = max(0, left);
  for (let i = index; i + 1 < path.length && room < preview + 7; i++) {
    const p = path[i],
      next = path[i + 1];
    if (next.laneOffset !== side || next.floor !== c.floor || abs(p.bend) > 0.24) break;
    room += dist(p, next);
  }
  if (room < 14) return 0;
  const reach = min(room - 7, preview);
  const jam = items.filter(
    (o) =>
      !o.pedestrian &&
      abs(o.side - lateral) < o.width &&
      o.d >= (shift ? -o.length - 2 : 0) &&
      o.d < reach &&
      (o.speed < v - 0.5 || o.speed < 4 || (shift && o.d < o.length + 2)),
  );
  // Wait for the rear bumper to clear the queue, including cars in the
  // intervening lane when coming back from the pavement.
  if (!jam.length) {
    const alongside =
      shift &&
      items.some((o) => abs(o.d) < o.length + 2 && abs(o.side) < abs(lateral) && o.side * lateral > 0);
    return alongside ? shift : 0;
  }
  // Within the law a pass ends well before the next crossing, where the others slow
  // down and turn.
  if (!quick && !shift && c.floor === 'G') {
    const first = jam.reduce((a, b) => (b.d < a.d ? b : a)), closing = dash - first.speed;
    if (first.speed > 0.1 && (closing < 3 || left < 32 + (dash * (first.d + first.length + 4)) / closing)) return 0;
  }
  const step = node.width > 8 ? node.width / 3 : 3;
  const options = node.width === 4 ? [] : [-step];
  if (node.width > 8) options.push(-2 * step);
  if (quick && node.canCross) {
    options.push(-2 * side, -2 * side + step);
    if (node.width > 8) options.push(-2 * side + 2 * step);
  }
  const curb = -(node.width ?? 8) - 2.1 - side;
  if (quick && c.floor === 'G') options.push(curb);
  // Somebody in no hurry to break the rules only leans over the middle, and only
  // around what does not move.
  else if (c.floor === 'G' && jam.every((o) => abs(o.speed) < 0.1)) options.push(3.15);
  // Finish a pass before changing sides again.
  if (shift && options.includes(shift)) {
    options.splice(options.indexOf(shift), 1);
    options.unshift(shift);
  }
  for (const target of options) {
    const delta = lateral + target;
    const sidewalk = target === curb;
    const distance = sidewalk ? max(14, ...jam.map((o) => o.d + o.length + 7)) : reach;
    // Street traffic slows before turning right across the outside lane.
    if (target < 0 && jam.some((o) => o.turning && o.d > 0 && o.speed > 0)) continue;
    if (
      sidewalk &&
      !jam.every((o) => {
        const p = offset(c, a, o.d, delta);
        return pavement(p.x, p.z);
      })
    )
      continue;
    // Account for closing speed in the opposing lane and for traffic
    // between us and the target while moving across several lanes.
    if (
      items.some((o) => {
        if (o.d < -o.length - 2 || o.d > distance + max(0, -o.speed) * 2.5) return false;
        if (abs(o.side - delta) < o.width + 0.15) return true;
        if (abs(o.side) < o.width || o.side * delta <= 0 || abs(o.side) >= abs(delta)) return false;
        // A free far lane is unreachable if an oncoming car is closing
        // through the lane we would need to cross to get there.
        if (o.speed < -1 && o.d > -o.length) return true;
        return (
          o.d < o.length + max(6, (v - o.speed) * 1.15) && !(shift === target && delta * sin(c.a - a) > 0)
        );
      })
    )
      continue;
    if (clearRoad(w, c, a, delta, sidewalk ? distance : min(distance, 64))) return target;
  }
  return 0;
}

// A companion at the wheel keeps to this on an expressway, unless she is fleeing.
// Asked to go faster she takes the second one, and `dash` in the city.
const cruise = 110 / 3.6, rush = 170 / 3.6, dash = 72 / 3.6;
export function createPilot(notify = () => {}, changeGear = () => {}) {
  let path,
    index,
    id,
    destination,
    quick = false,
    entryGear,
    wrongWay = false,
    shift = 0,
    planIn = 0,
    idle = 0,
    anchor,
    remaining,
    reverse = 0,
    turnAround = 0,
    slide = 0,
    lastSlide = -1,
    retries = 0,
    // The way of driving somebody chose, and the one of a chase.
    hacked = false,
    fleeing = false,
    // Away from the police with nowhere to go. Once they are lost she pulls over.
    aimless = false,
    search = null,
    // Whether to keep off the expressways, also to lose the police.
    streets = false,
    // Asked to go faster on this ride: more speed and passing, but the lights, the
    // people and the own side of the road still count.
    brisk = false,
    // In such a hurry that not even a red light counts, see valet.js
    hasty = false,
    anew = false,
    home,
    // The garden of the home it drives to, and how the car gets into it when somebody
    // stands in its place: `seek` looks for a way from `gate`, `way` is the one found.
    yard,
    seek,
    gate,
    way,
    full = false,
    waited = 0,
    tries = 0,
    planned = -Infinity,
    dodges = 0,
    jams = [];
  function cancel(message) {
    companion = fleeing = aimless = brisk = false;
    quick = hacked;
    home = search = yard = null;
    path = destination = id = null;
    leaveGarden();
    if (message) notify(message);
  }
  // A companion physically drives the car. This does not install or unlock
  // autopilot on it, and permission expires with this particular route.
  let companion = false;
  function start(c, target, withCompanion = false) {
    if (!c || (!withCompanion && !hasPilot(c)) || c.sinking || c.wreck || !target) return false;
    // Down a ramp somebody has to drive: it stops at the kerb in front of the drive.
    if (target.way) target = { ...target, ...target.way[0], way: undefined };
    const garden = homeYard(target);
    if (garden) target = { ...target, ...garden.bay, floor: 'G', garage: true };
    const line = pilotRoute(c, target, quick, undefined, streets);
    if (!line) {
      cancel('noRoute');
      return false;
    }
    entryGear = null;
    companion = withCompanion;
    fleeing = aimless = false;
    quick = hacked;
    home = target;
    yard = garden;
    full = false;
    tries = 0;
    jams = [];
    dodges = 0;
    follow(c, line, target);
    return true;
  }
  // The companion only has to lose the police, no matter where.
  function escape(w, c) {
    if (!c || c.sinking || c.wreck) return false;
    cancel();
    entryGear = null;
    companion = fleeing = aimless = quick = true;
    jams = [];
    // The best hiding place may be out of reach from here.
    for (dodges = 0; !path && dodges < 6; ) {
      planned = -Infinity;
      detour(w, c);
    }
    if (!path) {
      cancel('noRoute');
      return false;
    }
    if (!c.fast) changeGear('fast');
    return true;
  }
  function follow(c, line, target) {
    wrongWay = false;
    search = null;
    leaveGarden();
    path = line;
    index = 1;
    id = c.id;
    destination = target;
    anchor = { ...c };
    idle = reverse = slide = shift = retries = planIn = 0;
    lastSlide = -1;
    remaining = line[0].left;
    const a = path[0].angle;
    turnAround = quick && cos(c.a - a) < -0.5 ? Math.sign(forward(c, path[0], c.a + PI / 2)) || 1 : 0;
  }
  function leaveGarden() {
    seek = gate = way = null;
    waited = 0;
  }
  // From here into the garden, once the car stands still.
  function lookAround(w, c) {
    gate = null;
    way = null;
    seek = gardenWay(w, c, yard, { x: c.x, z: c.z, a: c.a }, tries ? walkers(w) : undefined);
  }
  // Close to home. The bay may still be taken or left while the car is on its way, so it
  // is looked at until the last corner. The way into the garden starts on the lane, a
  // little before that corner, and is ready by the time the car gets there.
  function comeHome(w, c, dt, v) {
    if (way) return park(w, c, dt);
    if (!seek) {
      if (full || remaining > 90 + v * 7 || w.tick % 6 || !bayTaken(w, c, yard)) return;
      const end = path.length - 1, corner = path[end - 1], before = path[end - 2];
      const room = before && index < end ? min(16, dist(before, corner) - 1) : 0;
      gate = room > 2 && { ...offset(corner, before.angle, -room, 0), a: before.angle, left: corner.left + room };
      if (gate && remaining - gate.left > (v * v) / 8 + 2) seek = gardenWay(w, c, yard, gate);
      else {
        gate = null;
        if (v < 0.1) lookAround(w, c);
        return { ...brake };
      }
    }
    const found = seek.next();
    if (found.done) {
      if (!found.value) return noRoom(c);
      seek = null;
      way = { ...found.value, leg: 0, i: 0, open: !gate };
    }
    if (!gate) return { ...brake };
    // On to the start of the way, as on any other road
  }
  // Every place in the garden is taken: at the kerb in front of the house then.
  function noRoom(c) {
    seek = gate = null;
    full = true;
    const kerb = { x: yard.x, z: yard.b.z, streetZ: yard.street, floor: 'G' };
    const line = pilotRoute({ ...c, v: 0 }, kerb, quick, undefined, streets);
    if (line) follow(c, line, kerb);
    else cancel('takeOver');
    return { ...brake };
  }
  // Drive the way with the rear axle on it, slowly. One leg after the other, with a stop
  // wherever it changes direction.
  function park(w, c, dt) {
    const { wheelbase } = drivingSpecs(c), rear = offset(c, c.a, -wheelbase / 2, 0), speed = abs(c.v);
    const leg = way.legs[way.leg];
    if (!leg) {
      if (speed < 0.05) cancel('inGarden');
      return { ...brake };
    }
    const { points, dir } = leg, last = points.length - 1;
    while (way.i < last && dist(rear, points[way.i + 1]) <= dist(rear, points[way.i])) way.i++;
    const here = points[way.i];
    // Pushed off the way by somebody
    if (abs(forward(here, rear, here.a + PI / 2)) > 0.6 || abs(wrap(c.a - here.a)) > 0.45) {
      if (speed > 0.05) return { ...brake };
      if (++tries > 4) cancel('takeOver');
      else lookAround(w, c);
      return { ...brake };
    }
    const past = dir * forward(here, rear, here.a);
    const left = max(0, here.left - points[last].left - past);
    remaining = max(0, here.left - past);
    if (left < 0.08 || (way.i === last && past > -0.08)) {
      if (speed < 0.05) [way.leg, way.i] = [way.leg + 1, 0];
      return { ...brake };
    }
    // Aim at a point a little further on, beyond the end in a straight line.
    const reach = 1.7 + 0.35 * speed, ahead = way.i + Math.round((reach + past) / spacing);
    const aim = ahead <= last ? points[ahead] : offset(points[last], points[last].a, dir * (ahead - last) * spacing, 0);
    const along = forward(rear, aim, c.a), side = forward(rear, aim, c.a + PI / 2);
    const steer = Math.atan((wheelbase * 2 * side) / max(1, along * along + side * side));
    const pace = min(dir > 0 ? 3 : 1.8, sqrt(2.2 * left));
    // Something in the way, or somebody coming along the street
    if (obstructed(w, c, rear, speed)) {
      waited += dt;
      if (waited > 5 && speed < 0.05) {
        if (++tries > 4) cancel('takeOver');
        else lookAround(w, c);
        waited = 0;
      }
      return { ...brake };
    }
    waited = speed < 0.05 ? waited + dt / 2 : 0;
    if (waited > 5) {
      waited = 0;
      if (++tries > 4) cancel('takeOver');
      else lookAround(w, c);
      return { ...brake };
    }
    if (speed > pace + 0.4 || c.v * dir < -0.05) return { ...brake };
    return { turn: clamp(steer / 0.7, -1, 1), go: dir * clamp((pace - speed) * 1.4, 0, 0.8), brake: 0 };
  }
  // The next metres of the way are looked at all the time. Before it leaves its lane the
  // car also waits for whoever drives past the house.
  function obstructed(w, c, rear, speed) {
    const { points, dir } = way.legs[way.leg], axle = drivingSpecs(c).wheelbase / 2;
    const pose = (q) => ({ ...c, ...offset(q, q.a, axle, 0), a: q.a });
    const others = vehicles(w).filter((o) => o.id !== c.id && abs(o.x - c.x) < 90 && abs(o.z - c.z) < 90), people = walkers(w);
    const range = Math.ceil((1.6 + (speed * speed) / 6 + speed * 0.3) / spacing);
    for (let i = way.i + 1; i <= min(points.length - 1, way.i + range); i += 2) {
      const q = pose(points[i]);
      if (others.some((o) => vehiclesTouch(q, o)) || contact(q, people)) return true;
    }
    if (way.open || dir < 0) return false;
    const from = points[0].a, off = (q) => abs(forward(points[0], q, from + PI / 2));
    // Still straight on
    if (off(points[min(points.length - 1, way.i + 4)]) < 0.15) return false;
    const moving = others.filter((o) => abs(o.v) > 0.5), width = halfWidth(c) + 0.4;
    for (let i = way.i; i < points.length && (yard.street - points[i].z) * yard.facing < 11; i += 3) {
      const q = pose(points[i]), t = ((i - way.i) * spacing) / 2.4;
      for (const o of moving)
        for (const late of [-0.7, 0, 0.9]) {
          const d = o.v * max(0, t + late), there = offset(o, o.a, d, 0);
          if (abs(there.x - q.x) < 7 && abs(there.z - q.z) < 7 && abs(forward(q, there, o.a + PI / 2)) < width + halfWidth(o) + halfLength(c) * abs(sin(q.a - o.a)) && abs(forward(q, there, o.a)) < halfLength(o) + halfLength(c) + 1)
            return true;
        }
    }
    way.open = true;
    return false;
  }
  // Another way from here: around whatever is in the way, and in a chase also
  // away from the patrols. She takes the trip up again when nobody follows.
  function detour(w, c, stuck) {
    if (search) return true;
    if (w.tick - planned < (stuck ? 20 : 60)) return true;
    planned = w.tick;
    anew = false;
    if (stuck) {
      jams.push({ x: c.x + 5 * cos(c.a), y: c.y, z: c.z + 5 * sin(c.a), r: 30, cost: 700, tick: w.tick });
      // The same corner over and over: this is one for the player.
      if (jams.filter((o) => dist(o, c) < 15 && w.tick - o.tick < 900).length > 6) return false;
    }
    jams = jams.filter((o) => w.tick - o.tick < 900).slice(-8);
    const patrols = fleeing ? w.cars.filter((o) => o.police === c.driver && !o.wreck && !o.down) : [];
    const avoid = [...jams, ...patrols.filter((o) => dist(o, c) > 8).map((o) => ({ x: o.x, y: o.y, z: o.z, r: 110, cost: 900 }))];
    const escape = { avoid, turn: abs(c.v) < 13, reach: (c.v * c.v) / 18 };
    let target = home;
    // Do not lead them to the door.
    if (fleeing && (!home || dist(home, c) < 1300 || close(w, c))) target = haven(c, patrols, gearLimits(c).fast < 240, dodges, streets);
    const line = pilotRoute(c, target, quick, escape, streets);
    if (!line) {
      dodges++;
      return !!path;
    }
    follow(c, line, target);
    return true;
  }
  // Changed on the way, the rest of the trip is planned again from here.
  function prefer(value, c) {
    if (streets === !!value) return;
    streets = !!value;
    if (!path || !c || c.id !== id) return;
    if (search) return void (search = layby(c, [], streets));
    // In a chase the way out changes too, see controls().
    if (fleeing) return void (anew = true);
    const line = pilotRoute(c, home, quick, { turn: abs(c.v) < 13, reach: (c.v * c.v) / 18 }, streets);
    if (line) follow(c, line, home);
  }
  // Faster or calmer, from now until the end of the ride.
  function hurry(value, c) {
    if (!path || !companion || !c || c.id !== id || brisk === !!value) return;
    brisk = !!value;
    shift = planIn = 0;
    // The gear for after the expressway. A chase picks its own.
    if (entryGear) entryGear = brisk ? 'fast' : 'slow';
    if (!quick && !!c.fast !== brisk && (brisk || c.floor === 'G')) changeGear(brisk ? 'fast' : 'slow');
  }
  const close = (w, c) => w.cars.some((o) => o.police === c.driver && !o.wreck && !o.down && dist(o, c) < 420);
  function flee(w, c, chased) {
    if (chased === fleeing || !path) return;
    fleeing = chased;
    quick = chased || hacked;
    dodges = 0;
    planned = -Infinity;
    if (chased) {
      if (!c.fast) changeGear('fast');
    } else if (c.fast && !hacked && !brisk && c.floor === 'G') changeGear('slow');
    if (aimless) {
      home = null;
      search = chased ? null : layby(c, vehicles(w), streets);
    }
    detour(w, c);
  }
  // Angles are measured from +X in this city. Match the steering lock in driveCar.
  function controls(w, c, input, dt) {
    if (!path) return input;
    if (
      !c || (!companion && !hasPilot(c)) ||
      c.sinking ||
      c.wreck ||
      c.id !== id ||
      input.go ||
      input.rev ||
      input.turn ||
      input.lift ||
      input.brake
    ) {
      cancel('manual');
      return input;
    }
    const found = search?.next();
    if (found?.done) {
      if (!found.value) {
        cancel('takeOver');
        return input;
      }
      home = found.value.spot;
      follow(c, found.value.line, home);
    }
    const v = max(0, c.v),
      grip = 1 - 0.27 * w.rain,
      people = walkers(w);
    const { wheelbase, corner } = drivingSpecs(c);
    const rear = offset(c, c.a, -wheelbase * 0.5, 0);
    const end = path.length - 1;
    const along = () => forward(rear, path[index], path[index - 1].angle);
    while (index < end && along() < 1) index++;
    const q = path[index],
      a = path[index - 1].angle;
    const left = forward(c, q, a);
    remaining = q.left + max(0, left);
    // In a chase there is always somewhere else to go.
    if (fleeing && (anew || remaining < 60 + v * 4 || abs(forward(c, q, a + PI / 2)) > 26 || (destination === home && w.tick % 15 === 0 && close(w, c)))) {
      const before = path;
      detour(w, c);
      // Everything above was measured on the old way, which may have been longer.
      if (path !== before) return controls(w, c, input, dt);
    }
    if (yard && !fleeing && destination === home) {
      // On the lane up to the start of the way, then along it.
      if (way && gate) {
        if (remaining - gate.left < 0.15) {
          gate = null;
          const off = way.legs[0].points[0];
          if (abs(forward(off, rear, off.a + PI / 2)) > 0.7 || abs(wrap(c.a - off.a)) > 0.2) way = null;
          if (!way) lookAround(w, c);
        }
      } else {
        const command = comeHome(w, c, dt, v);
        if (command || !path || !yard) return command ?? { ...brake };
      }
      if (way && !gate) return park(w, c, dt);
      if (seek && !gate) return { ...brake };
    }
    if (index === end && left < 1.2) {
      // A hiding place is not where the trip ends.
      if (fleeing && destination !== home) {
        planned = -Infinity;
        detour(w, c);
        return { ...brake };
      }
      if (abs(c.v) < 0.15) cancel(dist(c, q) < 6 ? (aimless ? 'duoParked' : 'arrived') : 'takeOver');
      return { ...brake };
    }
    const signal = quick || hasty ? Infinity : lights(w, c, v, grip, brisk ? 8.5 : 6);
    if (dist(anchor, c) > 1 || signal < 6) {
      anchor = { ...c };
      idle = 0;
    } else idle += dt;
    if (idle > (fleeing ? 5 : 12) || retries > (fleeing ? 1 : 3) || dist(q, c) - max(0, left) > 22) {
      if (companion && detour(w, c, true)) return fleeing && v < 6 ? { go: -1, turn: 0 } : { ...brake };
      if (abs(c.v) < 0.15) cancel('takeOver');
      return { ...brake };
    }
    if (turnAround) {
      if (abs(wrap(a - c.a)) < 0.36) turnAround = 0;
      else {
        const probe = { ...c, ...offset(c, c.a, 2, 0) };
        if (
          blockedGround(probe) ||
          roadsideHits(w, probe).length ||
          contact(probe, people) ||
          vehicles(w).some((o) => o !== c && vehiclesTouch(probe, o))
        ) {
          turnAround = 0;
          return { ...brake };
        }
        return { go: v < 6 ? 1 : 0, turn: turnAround, lift: v > 5 ? turnAround : 0, brake: v > 8 ? 1 : 0 };
      }
    }
    const road = c.floor !== 'G',
      expressway = expressways.has(c.floor),
      connector = road && !expressway,
      fullSpeed = quick || expressway,
      passing = fullSpeed || brisk;
    // Request high gear once, so a manual downshift sticks across forks.
    if (expressway && !entryGear) {
      entryGear = c.fast ? 'fast' : 'slow';
      if (!c.fast) changeGear('fast');
    } else if (!road && entryGear) {
      if (entryGear === 'slow' && c.fast && !quick) changeGear('slow');
      entryGear = null;
    }
    const cap = driveLimit(c, gearLimits(c), expressway && c.nitroUntil > w.tick);
    const decel = (expressway ? 8 : !quick ? (brisk ? 6.5 : 5) : connector ? 7 : 12.5) * grip;
    // At top speed, even the start of a bend can be beyond the usual preview.
    const reach = max(40, (v * v) / (2 * decel) + v + 12);
    const horizon = expressway ? max(285, reach) : 285;
    let bend = max(0, left),
      j = index;
    while (j < end && bend < horizon && abs(path[j].bend) < 0.38) {
      bend += dist(path[j], path[j + 1]);
      j++;
    }
    // Without the electronics of the autopilot a car runs wide under power, the
    // sooner the less it grips.
    const hold = hasPilot(c) ? 7.5 : (fleeing ? 0.55 : brisk ? 0.4 : 0.47) * corner;
    let speed = quick ? cap : expressway ? (companion ? min(cap, brisk ? rush : cruise) : cap) : brisk ? min(cap, dash) : c.fast ? 13.5 : companion ? 12 : 8;
    if (connector) speed = fleeing ? min(cap, 46) : quick || c.fast ? 17 : 11;
    // Cap speed *before* a sweeping bend or a narrow link. Estimate
    // curvature from the change of heading per metre of deck.
    if (road) {
      let range = max(0, left);
      for (let k = index; k < end && range < horizon; k++) {
        const node = path[k],
          length = dist(node, path[k + 1]);
        const curvature = abs(wrap(node.angle - path[k - 1].angle)) / max(4, length);
        const safe = min(
          expressways.has(node.floor) ? cap : fleeing ? 46 : 16,
          sqrt(((fullSpeed ? hold : 5.3) * grip) / max(0.0001, curvature)),
        );
        speed = min(speed, sqrt(safe * safe + 2 * decel * max(0, range - 16)));
        range += length;
      }
    }
    if (!quick) speed *= sqrt(grip);
    const sharp =
      quick &&
      !road &&
      j < end &&
      (j > 1 || path[0].laneOffset !== 0) &&
      path[j].floor === 'G' &&
      path[j + 1].floor === 'G' &&
      abs(path[j].bend) > 0.85 &&
      !((destination.garage || destination.yard) && j === end - 1);
    if (j < end && abs(path[j].bend) > 0.38) {
      // Use the available lateral acceleration for a 9 m urban corner.
      const apexSpeedSquared = sharp ? 9 * corner * grip : fleeing ? 4.6 * corner * grip : quick || brisk ? 30 : 17;
      speed = min(speed, sqrt(apexSpeedSquared + 2 * decel * max(0, bend - (sharp ? 11 : 8))));
    }
    speed = min(speed, sqrt(2 * decel * max(0, min(remaining - 1, signal))));
    // Slowly to where it turns in, and no further before the way is known
    if (gate) speed = min(speed, sqrt((way ? 9 : 0) + 2 * min(decel, 4) * max(0, remaining - gate.left)));
    const items = traffic(w, c, people, a, quick ? max(100, reach, 2.1 * v + 60) : reach, quick || brisk);
    const lateral = forward(c, q, a + PI / 2);
    const ahead = items
      .filter((o) => o.d > 0 && o.d < bend + 3 && abs(o.side - lateral) < o.width)
      .sort((u, v) => u.d - v.d)[0];
    wrongWay = quick && !!q.canCross && q.laneOffset < 0 && lateral < q.laneOffset - 0.75;
    if (passing) {
      planIn -= dt;
      if (planIn <= 0) {
        // Check the adjacent lane before braking for slower traffic.
        const preview = expressway ? reach : max(38, v * 2 + 15);
        shift = fastLane(w, c, path, index, left, lateral, items, shift, quick, preview);
        planIn = 0.1;
      }
    } else {
      const pass = idle > 2.5 || (!ahead?.speed && !ahead?.pedestrian);
      if (
        shift &&
        (!pass ||
          bend < 12 ||
          items.some((o) => o.d > 0 && o.d < max(18, v * 1.7) && abs(o.side - lateral - shift) < o.width) ||
          !items.some((o) => o.d > -o.length - 4 && abs(o.side - lateral) < o.width))
      )
        shift = 0;
      if (
        !shift &&
        (!destination.garage || remaining > 35) &&
        ahead &&
        pass &&
        !ahead.pedestrian &&
        !connector &&
        bend > 22 &&
        ahead.d < reach * 0.84 &&
        ahead.speed < v + 3
      ) {
        const options = [3.15, -3.15];
        for (const candidate of options) {
          if (canShift(w, c, a, candidate + lateral, items, min(reach, bend - 6))) {
            shift = candidate;
            break;
          }
        }
      }
    }
    if (gate) shift = 0;
    let lane = lateral + shift * clamp((bend - 7) / 12, 0, 1);
    // Giving up on a pass, she keeps to the side until the other one is ahead of her.
    const beside = brisk && !quick && !shift && abs(lane) > 1.2 && items.find(
      (o) => !o.pedestrian && o.speed > 1 && abs(o.d) < o.length + 1.5 && abs(o.side) >= o.width && o.side * lane > 0 && abs(o.side) < abs(lane) + o.width,
    );
    if (beside) {
      lane = 0;
      if (beside.d > -1) speed = min(speed, max(0, beside.speed - 3));
    }
    // From a kerb across the street, first over to her own side.
    if (brisk && !quick && abs(lane) > 4) speed = min(speed, 6);
    for (const o of items) {
      if (o.d < 0 || o.d > bend + 3) continue;
      // Through a red light, or fast over a crossing without lights: whoever crosses is
      // where they will be by then.
      if ((fleeing || (brisk && !o.stopping)) && abs(o.across) > 1.5 && o.d > o.length && v > 6) {
        const early = o.side + (o.across * (o.d - o.length)) / v, late = o.side + (o.across * (o.d + o.length)) / v;
        if (o.d < v * 3 && min(early, late) < lane + o.width && max(early, late) > lane - o.width) {
          speed = min(speed, sqrt(2 * decel * max(0, o.d - o.length - 1)));
          continue;
        }
      }
      const aligned = abs(o.side - lane) < o.width;
      if (!aligned && (abs(o.side) >= o.width || o.d > max(11, v * 0.9))) {
        // In no danger, she passes slowly as long as there is little air between the two.
        if (brisk && !quick && abs(o.side) < o.width + 0.4 && o.d < max(11, v * 0.9)) speed = min(speed, max(0, o.speed) + 6);
        continue;
      }
      if (quick && !aligned && !o.pedestrian && o.side * lane < 0 && o.side * sin(c.a - a) < 0) continue;
      if (!aligned && !o.pedestrian && v < 4 && o.d > o.length + 1.5) {
        speed = min(speed, 3.2);
        continue;
      }
      const gap = max(0, o.d - o.length);
      const pace = max(0, o.speed);
      speed = min(speed, sqrt(pace * pace + 2 * decel * gap), pace + gap * 1.15);
      if (gap < 0.25 && pace < 0.1) speed = 0;
    }
    // Look ahead from the rear axle so the front wheels lead into a bend.
    const changing = passing && abs(lane) > 0.55 && bend > 14 && remaining > 36;
    const look = changing ? max(8, 4.7 + v * 0.58) : 4.7 + v * 0.39;
    let aim = offset(q, a, min(0, look - along()), lane - lateral);
    let budget = look - along();
    for (let i = index; budget > 0 && i < end; i++) {
      const d = dist(path[i], path[i + 1]);
      aim = offset(path[i], path[i].angle, min(d, budget), beside ? -lateral : shift * clamp((bend - 7) / 12, 0, 1));
      budget -= d;
    }
    const error = wrap(atan2(aim.z - rear.z, aim.x - rear.x) - c.a);
    const curve = (2 * sin(error)) / max(1, dist(aim, rear));
    const lock = min(
      0.7,
      atan2(wheelbase * corner * grip * steeringGain(steeringSpeed(c)), max(0.01, v * v)),
    );
    let turn = clamp(Math.atan(wheelbase * curve) / lock, -1, 1);
    // Kick the rear out once on entry. Keep the sign of the original
    // turn even when the front axle has already crossed the junction.
    if (
      sharp &&
      j !== lastSlide &&
      bend < 10 &&
      bend > 5 &&
      v > 7 &&
      !shift &&
      !ahead &&
      abs(lateral) < 1.5
    ) {
      lastSlide = j;
      slide = 0.36;
    }
    const lift = slide > 0 ? Math.sign(path[lastSlide].bend) : 0;
    slide -= dt;
    if (!changing && !lift) {
      const curvature = max(expressway ? 0.0001 : 0.001, abs(curve));
      speed = min(speed, sqrt(((fullSpeed ? 10 : 6) * grip) / curvature));
    }
    if (!lift && abs(error) > 0.55) speed = min(speed, 4.2);
    // Short reverse to free a blocked nose, with the same collision probes
    // as the forward path. Never back away from a traffic light.
    if (
      idle > (fleeing ? 0.8 : 3) &&
      (speed > 1 || (!ahead?.pedestrian && abs(lane) > 1)) &&
      signal > 9 &&
      v < 0.3 &&
      remaining > 8
    ) {
      reverse = fleeing ? 0.9 : 1.1;
      retries++;
      idle = 0;
    }
    if (reverse > 0) {
      reverse -= dt;
      const probe = { ...c, ...offset(c, c.a, -1.6, 0) };
      if (
        blockedGround(probe) ||
        roadsideHits(w, probe).length ||
        contact(probe, people) ||
        vehicles(w).some((o) => o !== c && vehiclesTouch(probe, o))
      ) {
        reverse = 0;
        return { ...brake };
      }
      return { turn: -Math.sign(error), go: c.v > -2.5 ? -1 : 0 };
    }
    // Off the throttle once the wheels are at full lock and the car still drifts out.
    const wide = road && !hasPilot(c) && v > 18 && abs(turn) > 0.97 && abs(error) > 0.12;
    if (wide) speed = min(speed, v - (abs(error) > 0.2 ? 0.6 : 0.2));
    const slow = v > speed + 0.38 || speed < 0.18;
    // Nitro on a long straight, while there is speed left to gain.
    if (
      fleeing && c.mods?.nitro && !(c.nitroReady > w.tick) && !slow && !lift &&
      v > 12 && v < cap * 0.9 && bend > max(120, v * 4) && !ahead && speed > v + 6
    )
      changeGear('boost');
    if (slow && v >= 9 && !expressway) turn = 0;
    return {
      turn,
      go: !slow && (v < speed - 0.1 || (fullSpeed && speed >= cap)) ? 1 : 0,
      brake: slow ? 1 : 0,
      lift,
    };
  }
  return {
    start,
    escape,
    cancel,
    flee,
    prefer,
    hurry,
    controls(w, c, input, dt) {
      const command = controls(w, c, input, dt);
      if (command !== input) command.pilot = 1;
      return command;
    },
    set hasty(value) { hasty = value; },
    get companion() { return companion; },
    // No place left in the garden of that home
    get full() { return full; },
    get active() {
      return !!path;
    },
    get target() {
      return home ?? destination;
    },
    get fleeing() {
      return fleeing;
    },
    get aimless() {
      return aimless;
    },
    get brisk() {
      return brisk;
    },
    // Nobody follows any more, and she knows where to stop.
    get parking() {
      return aimless && !fleeing && !!home;
    },
    get route() {
      if (!path || !way) return path ? [...path.slice(index)] : null;
      const lane = gate ? path.slice(index).filter((q) => q.left > gate.left) : [];
      const turnIn = way.legs.slice(way.leg).flatMap(({ points }, n) => points.slice(n ? 0 : way.i));
      return [...lane, ...turnIn.filter((q, i) => i % 3 === 0 || i === turnIn.length - 1).map((q) => ({ ...q, floor: 'G' }))];
    },
    get remaining() {
      return remaining;
    },
    get wrongWay() {
      return !!path && quick && wrongWay;
    },
    get quick() {
      return quick;
    },
    set quick(value) {
      hacked = !!value;
      quick = hacked || fleeing;
      wrongWay = false;
      shift = slide = planIn = 0;
    },
  };
}
