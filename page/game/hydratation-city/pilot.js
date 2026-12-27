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
import { pilotRoute } from './pilot-route.js';
const { sin, cos, atan2, abs, min, max, sqrt } = Math;
const expressways = new Set(paths.filter((p) => p.loop || p.id === p.radial).map((p) => p.id));
const wrap = (a) => atan2(sin(a), cos(a));
const brake = { brake: 1, go: 0, turn: 0 };
const forward = (c, p, a) => (p.x - c.x) * cos(a) + (p.z - c.z) * sin(a);
const offset = (c, a, d, s) => ({ x: c.x + d * cos(a) - s * sin(a), z: c.z + d * sin(a) + s * cos(a) });

function lights(w, c, v, grip) {
  if (c.floor !== 'G') return Infinity;
  const east = abs(cos(c.a)) > 0.92;
  if (!east && abs(sin(c.a)) < 0.92) return Infinity;
  let gap = Infinity;
  for (const j of junctions) {
    if (abs(east ? j.z - c.z : j.x - c.x) > 12) continue;
    const d = forward(c, j, c.a) - stopLine - halfLength(c) - 0.8;
    if (d < -0.7 || d > 60) continue;
    const phase = signalColor(w.tick, j.group, east);
    if (phase === 'red' || (phase === 'amber' && d > (v * v) / (12 * grip))) gap = min(gap, max(0, d));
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
    if (d < -12 || d > reach + 10 || abs(side) > (quick ? 18 : 12)) return;
    const u = abs(cos(angle)),
      v = abs(sin(angle));
    items.push({
      d,
      side,
      turning: quick && o.ai && !o.loop && (o.arc || (o.braking && o.v > 0)),
      speed: pedestrian ? 0 : o.v * cos(angle),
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
  const step = node.width > 8 ? node.width / 3 : 3;
  const options = node.width === 4 ? [] : [-step];
  if (node.width > 8) options.push(-2 * step);
  if (quick && node.canCross) {
    options.push(-2 * side, -2 * side + step);
    if (node.width > 8) options.push(-2 * side + 2 * step);
  }
  const curb = -(node.width ?? 8) - 2.1 - side;
  if (c.floor === 'G') options.push(curb);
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
    retries = 0;
  function cancel(message) {
    companion = false;
    path = destination = id = null;
    if (message) notify(message);
  }
  // A companion physically drives the car. This does not install or unlock
  // autopilot on it, and permission expires with this particular route.
  let companion = false;
  function start(c, target, withCompanion = false) {
    if (!c || (!withCompanion && !hasPilot(c)) || c.sinking || c.wreck || !target) return false;
    const line = pilotRoute(c, target, quick);
    if (!line) {
      cancel('noRoute');
      return false;
    }
    wrongWay = false;
    entryGear = null;
    companion = withCompanion;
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
    return true;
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
    if (index === end && left < 1.2) {
      if (abs(c.v) < 0.15) cancel(dist(c, q) < 6 ? 'arrived' : 'takeOver');
      return { ...brake };
    }
    const signal = quick ? Infinity : lights(w, c, v, grip);
    if (dist(anchor, c) > 1 || signal < 6) {
      anchor = { ...c };
      idle = 0;
    } else idle += dt;
    if (idle > 12 || retries > 3 || dist(q, c) - max(0, left) > 22) {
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
      fullSpeed = quick || expressway;
    // Request high gear once, so a manual downshift sticks across forks.
    if (expressway && !entryGear) {
      entryGear = c.fast ? 'fast' : 'slow';
      if (!c.fast) changeGear('fast');
    } else if (!road && entryGear) {
      if (entryGear === 'slow' && c.fast && !quick) changeGear('slow');
      entryGear = null;
    }
    const cap = driveLimit(c, gearLimits(c), expressway && c.nitroUntil > w.tick);
    const decel = (expressway ? 8 : !quick ? 5 : connector ? 7 : 12.5) * grip;
    // At top speed, even the start of a bend can be beyond the usual preview.
    const reach = max(40, (v * v) / (2 * decel) + v + 12);
    const horizon = expressway ? max(285, reach) : 285;
    let bend = max(0, left),
      j = index;
    while (j < end && bend < horizon && abs(path[j].bend) < 0.38) {
      bend += dist(path[j], path[j + 1]);
      j++;
    }
    let speed = fullSpeed ? cap : c.fast ? 13.5 : 8;
    if (connector) speed = quick || c.fast ? 17 : 11;
    // Cap speed *before* a sweeping bend or a narrow link. Estimate
    // curvature from the change of heading per metre of deck.
    if (road) {
      let range = max(0, left);
      for (let k = index; k < end && range < horizon; k++) {
        const node = path[k],
          length = dist(node, path[k + 1]);
        const curvature = abs(wrap(node.angle - path[k - 1].angle)) / max(4, length);
        const safe = min(
          expressways.has(node.floor) ? cap : 16,
          sqrt(((fullSpeed ? 7.5 : 5.3) * grip) / max(0.0001, curvature)),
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
      const apexSpeedSquared = sharp ? 9 * corner * grip : quick ? 30 : 17;
      speed = min(speed, sqrt(apexSpeedSquared + 2 * decel * max(0, bend - (sharp ? 11 : 8))));
    }
    speed = min(speed, sqrt(2 * decel * max(0, min(remaining - 1, signal))));
    const items = traffic(w, c, people, a, quick ? max(100, reach, 2.1 * v + 60) : reach, quick);
    const lateral = forward(c, q, a + PI / 2);
    const ahead = items
      .filter((o) => o.d > 0 && o.d < bend + 3 && abs(o.side - lateral) < o.width)
      .sort((u, v) => u.d - v.d)[0];
    wrongWay = quick && !!q.canCross && q.laneOffset < 0 && lateral < q.laneOffset - 0.75;
    if (fullSpeed) {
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
    const lane = lateral + shift * clamp((bend - 7) / 12, 0, 1);
    for (const o of items) {
      if (o.d < 0 || o.d > bend + 3) continue;
      const aligned = abs(o.side - lane) < o.width;
      if (!aligned && (abs(o.side) >= o.width || o.d > max(11, v * 0.9))) continue;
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
    const changing = fullSpeed && abs(lane) > 0.55 && bend > 14 && remaining > 36;
    const look = changing ? max(8, 4.7 + v * 0.58) : 4.7 + v * 0.39;
    let aim = offset(q, a, min(0, look - along()), lane - lateral);
    let budget = look - along();
    for (let i = index; budget > 0 && i < end; i++) {
      const d = dist(path[i], path[i + 1]);
      aim = offset(path[i], path[i].angle, min(d, budget), shift * clamp((bend - 7) / 12, 0, 1));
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
      idle > 3 &&
      (speed > 1 || (!ahead?.pedestrian && abs(lane) > 1)) &&
      signal > 9 &&
      v < 0.3 &&
      remaining > 8
    ) {
      reverse = 1.1;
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
    const slow = v > speed + 0.38 || speed < 0.18;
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
    cancel,
    controls(w, c, input, dt) {
      const command = controls(w, c, input, dt);
      if (command !== input) command.pilot = 1;
      return command;
    },
    get companion() { return companion; },
    get active() {
      return !!path;
    },
    get target() {
      return destination;
    },
    get route() {
      return path ? [...path.slice(index)] : null;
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
      quick = !!value;
      wrongWay = false;
      shift = slide = planIn = 0;
    },
  };
}
