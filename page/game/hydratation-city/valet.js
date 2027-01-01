// Noa brings every car of the player to where they were when they asked. She takes a taxi
// to each one, drives it back through the traffic and parks it: in the garden of the home
// if the player is there, otherwise at a free kerb near by. Solo only.
// The car is driven by pilot.js with the same physics as the player's. Only what nobody
// can see is shortened: the taxi, and the manoeuvre out of a garage or a tight place.
// No DOM and no Three.js here.
import { visit } from './addresses.js';
import { onGarageDrive } from './building-parking.js';
import { blockedGround, contact, halfLength, roadsideHits, vehiclesTouch, walkers } from './contacts.js';
import { garage, move, pose } from './core.js';
import { vehicles } from './dispatch.js';
import { roadWidth } from './districts.js';
import { isCar, isHeavy } from './drivetrain.js';
import { homeYard } from './garden-parking.js';
import { resetHandling } from './handling.js';
import { onHomeDrive } from './home-parking.js';
import { createPilot } from './pilot.js';
import { pilotRoute, roads } from './pilot-route.js';
import { busStops } from './transit.js';
import { busyCar, sight } from './upkeep.js';
import { bridge, buildings, dist, river } from './world.js';

const { abs, atan2, cos, sin, hypot, min, max } = Math;
const here = 200; // metres within which a car is already with the player
const close = 60; // and within which they would notice one that is moved
const taxi = 25, longest = 40; // metres and seconds
const rate = 30, attempts = 4;

// ---------------------------------------------------------------------- Streets
// Both sides of every street near `q`, the nearest first. Cars keep to the left.
function alongStreets(q, reach, ends, off) {
  const list = [];
  for (const r of roads) {
    const near = max(0, min(r.len, (q.x - r.a.x) * r.dx + (q.z - r.a.z) * r.dz));
    if (r.b.z < -4200 || hypot(r.a.x + r.dx * near - q.x, r.a.z + r.dz * near - q.z) > reach) continue;
    for (let s = ends; s <= r.len - ends; s += 4)
      for (const sign of [1, -1]) {
        const a = atan2(r.dz * sign, r.dx * sign), u = { x: r.a.x + r.dx * s, z: r.a.z + r.dz * s }, side = off(r, u);
        const x = u.x + side * sin(a), z = u.z - side * cos(a), d = hypot(x - q.x, z - q.z);
        if (d < reach) list.push({ x, z, a, d, room: sign > 0 ? s : r.len - s });
      }
  }
  return list.sort((a, b) => a.d - b.d);
}
const edge = (r, u) => {
  if (r.local) return 4.5 - 1.35;
  const east = abs(r.dz) < 0.01;
  return (r.offset === 6.4 ? r.width : roadWidth(east, east ? u.z : u.x, east ? u.x : u.z)) - 1.6;
};
const bays = buildings.filter((b) => b.lot != null).map((b) => ({ x: b.x + 13, z: b.z }));
// Out of the way of garages, bus stops and bridges
function allowed({ x, z, a }, l) {
  if (river(x, z) || (abs(x) < 95 && bridge(x, z)) || busStops.some((o) => dist(o, { x, z }) < 17)) return false;
  if (bays.some((g) => z > g.z && z < g.z + 34 && abs(g.x - x) < l + 3.2)) return false;
  for (const out of [0, 3.5, 6])
    for (const u of [-l, 0, l]) {
      const X = x + u * cos(a) + out * sin(a), Z = z + u * sin(a) - out * cos(a);
      if (onHomeDrive(X, Z, 1) || onGarageDrive(X, Z, 1)) return false;
    }
  return true;
}
function clear(w, c, q, people) {
  const there = { ...c, ...pose(q.x, q.z, q.a) };
  return !blockedGround(there) && !roadsideHits(w, there).length && !contact(there, people) &&
    !vehicles(w).some((o) => o.id !== c.id && vehiclesTouch(there, o));
}
// Room for the car, for a door and to drive out again, and nobody behind it, where it comes in
function free(w, c, q, people) {
  if (!clear(w, c, q, people)) return false;
  const l = halfLength(c), C = cos(q.a), S = sin(q.a);
  return !vehicles(w).some((o) => {
    if (o.id === c.id || (o.ai && abs(o.v) > 0.3)) return false;
    const along = (o.x - q.x) * C + (o.z - q.z) * S, side = (o.z - q.z) * C - (o.x - q.x) * S;
    return abs(side) < 2.4 && along < l + halfLength(o) + 2 && along > -l - halfLength(o) - 16;
  });
}
export function* kerbs(w, c, q, reach = 320) {
  const people = walkers(w), l = halfLength(c);
  for (const spot of alongStreets(q, reach, 24, edge))
    if (spot.room > 48 && allowed(spot, l) && free(w, c, spot, people)) yield { x: spot.x, z: spot.z, a: spot.a, floor: 'G', berth: true };
}
function put(c, q) {
  Object.assign(c, pose(q.x, q.z, q.a), { braking: false });
  delete c.bounce;
  delete c.moved;
  delete c.skid;
  resetHandling(c);
}
// At the nearest free kerb, for a car that nobody sees
function pullOver(w, c) {
  const spot = kerbs(w, c, c, 500).next().value;
  if (spot) put(c, spot);
  delete c.errand;
  c.v = 0;
}

// ------------------------------------------------------------------------- Cars
// What belongs to the player: bought, legalized, kept in the garage, or with their GPS.
const belongs = (p, c) => c.owner === p.id || c.brought === p.id || (!!p.gps?.[c.id] && !c.owner);
const fit = (w, p, c) => isCar(c) && !isHeavy(c) && !c.ai && !c.police && c.service == null && !c.driver && !c.passenger &&
  !c.wreck && !c.sinking && !c.carrier && !c.cargo && !c.ramp && !c.breakdown && !c.rebuild && !c.loan && !c.sale && !c.exhibit &&
  !busyCar(w, c);
// Where the cars go: around the building for somebody upstairs, and nowhere from an expressway
function place(p) {
  const at = visit(p.floor)?.a ?? (p.floor === 'G' || p.floor?.startsWith('H') ? p : null);
  return at && { x: at.x, z: at.z, floor: 'G' };
}
// Those that are not here yet, the nearest first
export function away(w, p, at = place(p)) {
  if (!at) return [];
  const list = w.cars.filter((c) => belongs(p, c) && fit(w, p, c) && (c.floor !== 'G' || dist(c, at) > here));
  const g = garage(p);
  if (dist(g, at) > here) list.push(...(p.storage ?? []).filter((c) => isCar(c) && !isHeavy(c)).map((c) => ({ ...c, x: g.x, z: g.z })));
  return list.sort((a, b) => dist(a, at) - dist(b, at));
}

// -------------------------------------------------------------------------- Noa
export function createValet(noa, say = () => {}, options = () => ({})) {
  let at, yard, queue = [], total = 0, brought = 0, left = 0, phase, since, until, car, spots, tries, tested, message, from, to, began, full, world, player, checked, mark, jams = [];
  const pilot = createPilot((key) => { message = key; }, (gear) => { if (car) car.fast = gear === 'fast'; });
  const unseen = (c) => !player || dist(c, player) > sight;

  function release() {
    pilot.cancel();
    if (car) {
      delete car.driver;
      if (!car.wreck && !car.sinking) car.v = 0;
      delete car.errand;
    }
    car = spots = null;
    noa.car = null;
    delete noa.soloDriver;
  }
  function stop() {
    if (!phase) return;
    const c = car;
    release();
    if (c && world.cars.includes(c) && !c.driver && !c.wreck && !c.sinking && unseen(c)) pullOver(world, c);
    queue = [];
    phase = null;
  }
  function start(w, p) {
    stop();
    [world, player] = [w, p];
    at = place(p);
    queue = away(w, p, at).map((c) => c.id);
    if (!queue.length) return false;
    const g = { ...garage(p), floor: 'G' };
    yard = dist(g, at) < 45 && homeYard(g) ? g : null;
    full = false;
    [total, brought, left] = [queue.length, 0, 0];
    from = { ...at };
    next(w, p);
    return true;
  }
  function next(w, p) {
    release();
    if (!queue.length) {
      phase = null;
      say(!brought ? 'valetNone' : left ? 'valetSome' : 'valetDone', undefined, brought, total);
      return;
    }
    const id = queue[0], c = w.cars.find((o) => o.id === id) ?? garage(p);
    phase = 'taxi';
    to = { x: c.x, z: c.z };
    until = w.tick + rate * min(longest, max(2, dist(from, c) / taxi));
    since = w.tick;
  }
  // Out of the garage, or wherever it stands
  function take(w, p) {
    const id = queue.shift();
    let c = w.cars.find((o) => o.id === id);
    const index = c ? -1 : (p.storage ?? []).findIndex((o) => o.id === id);
    if (index >= 0) {
      const g = garage(p);
      c = { ...p.storage[index], ...pose(g.x, g.z, g.a) };
      // The one in the bay stays there. This car comes out to the street behind it.
      if (!leave(w, c)) return lost(c);
      p.storage.splice(index, 1);
      w.cars.push(c);
    }
    if (!c || !fit(w, p, c)) return lost(c);
    car = c;
    // The garage hides a stolen car, but does not make it legal.
    if (c.stolen && c.stored) {
      delete c.owner;
      c.brought = p.id;
    }
    c.stored = false;
    c.errand = true;
    c.v = 0;
    tries = 0;
    jams = [];
    resetHandling(c);
    if (index < 0 && c.floor === 'G' && unseen(c)) leave(w, c);
    phase = 'plan';
    spots = null;
    say('valetTook', c, brought + left + 1, total);
  }
  // Onto the lane in front, in the direction with the shorter way. The traffic gets to
  // see it with some room to brake.
  function leave(w, c) {
    const people = walkers(w), found = {};
    for (const q of alongStreets(c, 160, 18, (r) => r.offset)) {
      const key = q.a.toFixed(1);
      if (found[key] || !clear(w, c, q, people)) continue;
      const C = cos(q.a), S = sin(q.a);
      if (vehicles(w).some((o) => o.id !== c.id && abs((o.z - q.z) * C - (o.x - q.x) * S) < 2.5 && (o.x - q.x) * C + (o.z - q.z) * S > -18 && (o.x - q.x) * C + (o.z - q.z) * S < 9)) continue;
      const line = pilotRoute({ ...c, ...pose(q.x, q.z, q.a) }, { ...at, jams }, false, undefined, !!options().streets);
      found[key] = { q, length: line ? line[0].left : Infinity };
      if (Object.keys(found).length > 1) break;
    }
    const best = Object.values(found).sort((a, b) => a.length - b.length)[0];
    if (!best || best.length === Infinity) return false;
    put(c, best.q);
    c.v = 0;
    return true;
  }
  function lost(c) {
    const stuck = car;
    left++;
    if (stuck) {
      const p = player, w = world;
      release();
      if (!stuck.driver && !stuck.wreck && !stuck.sinking && unseen(stuck) && w.cars.includes(stuck)) pullOver(w, stuck);
      from = { x: stuck.x, z: stuck.z };
      say('valetLost', stuck, brought + left, total);
      return next(w, p);
    }
    if (c) say('valetLost', c, brought + left, total);
    next(world, player);
  }
  // One way at a time, because looking for one takes a while.
  function plan(w) {
    car.v = 0;
    let goal;
    if (yard && !full) goal = { ...yard, jams };
    else {
      if (!spots) {
        spots = kerbs(w, car, at);
        tested = 0;
      }
      goal = spots.next().value;
      if (!goal || ++tested > 12) return lost();
      goal.jams = jams;
    }
    message = null;
    pilot.prefer(!!options().streets);
    if (!pilot.start(car, goal, true)) {
      if (!goal.berth) full = true;
      return;
    }
    pilot.hurry(true, car);
    phase = 'drive';
    began = { x: car.x, z: car.z, tick: w.tick };
    checked = goal;
    mark = { ...began };
  }
  function retry(w) {
    if (++tries > attempts) return lost();
    spots = null;
    phase = 'plan';
    // Another way this time
    if (dist(car, checked) > 60) jams.push({ x: car.x, y: car.y, z: car.z, r: 30, cost: 700 });
    // Hemmed in between others: out of there if the player does not see it.
    if (car.floor === 'G' && dist(car, mark) < 45 && dist(car, player) > close) leave(w, car);
  }
  function drive(w) {
    const c = car;
    // Left standing for a moment at a light it is no abandoned car.
    delete c.recover;
    if (!checked.berth && pilot.full) {
      full = true;
      pilot.cancel();
      phase = 'plan';
      return;
    }
    // Somebody else took the place
    const gap = dist(c, checked);
    if (checked.berth && gap < 130 && gap > 45 && w.tick % 15 === 0 && !free(w, c, checked, walkers(w))) {
      pilot.cancel();
      spots = null;
      phase = 'plan';
      return;
    }
    const input = pilot.controls(w, c, {}, 1 / rate);
    c.driver = noa.id;
    try { move(w, noa, input); }
    finally { if (c.driver === noa.id) delete c.driver; }
    if (pilot.active) {
      // Going round and round, or held up for good
      if (dist(c, mark) > 40) mark = { x: c.x, z: c.z, tick: w.tick };
      else if (w.tick - mark.tick > rate * 50) {
        pilot.cancel();
        retry(w);
      }
      return;
    }
    const q = checked, off = q.berth ? abs((c.z - q.z) * cos(q.a) - (c.x - q.x) * sin(q.a)) : 0;
    const good = message === 'inGarden' || (message === 'arrived' && off < 1 && gap < 8 && (!q.berth || abs(sin(c.a - q.a)) < 0.2));
    if (!good) return retry(w);
    brought++;
    from = { x: c.x, z: c.z };
    say('valetParked', c, brought + left, total);
    next(w, player);
  }
  function tick(w, p) {
    if (w !== world) {
      if (phase) stop();
      [world, player] = [w, p];
      // The game was closed while she was on the way.
      for (const c of w.cars) if (c.errand) pullOver(w, c);
    }
    if (!phase) return;
    if (car && (!w.cars.includes(car) || car.driver === p.id || car.passenger)) {
      // The player took it over, and it is theirs to park.
      if (car.driver === p.id) brought++;
      else left++;
      delete car.errand;
      car = null;
      next(w, p);
    } else if (car && (car.wreck || car.sinking || car.carrier)) lost();
    if (!phase) return;
    if (phase === 'taxi') {
      if (w.tick >= until) take(w, p);
    } else if (phase === 'plan') plan(w);
    else drive(w);
    if (!phase) return;
    if (car) Object.assign(noa, { way: 'car', car: car.id, soloDriver: true, gear: '', sits: null, act: null, x: car.x, y: car.y, z: car.z, floor: car.floor, a: car.a, v: car.v });
    else Object.assign(noa, { way: 'away', car: null, sits: null, act: null, v: 0 });
  }
  return {
    start, stop, tick,
    get active() { return !!phase; },
    get car() { return car; },
    get phase() { return phase; },
    // Where she is, for the map: in the car, or in the taxi on the way to the next one
    get spot() {
      if (car) return { x: car.x, z: car.z };
      const k = phase ? max(0, min(1, (world.tick - since) / (until - since))) : 0;
      return phase && { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
    },
    get progress() { return { done: brought + left, brought, left, total }; },
  };
}
