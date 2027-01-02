// The city repairs itself. Some time after a crash a crew comes with a crane
// truck, puts the posts, signs, fences and young trees back and drives off. The
// same truck takes away a car that was left with a tenth of its condition or
// less, and what is left of one that burnt out. With nobody around the work is
// simply done. A pickup of the nearest gas station brings fuel to whoever ran out and
// called, see fuel.js. No Three.js here, the room server runs it too.
import { contact, propsTouching, blockedGround, halfLength, halfWidth, roadsideHits, vehiclesTouch, walkers } from './contacts.js';
import { vehicles } from './dispatch.js';
import { isCar, isHeavy, vehicleHash } from './drivetrain.js';
import { bringFuel } from './fuel.js';
import { resetHandling } from './handling.js';
import { pilotRoute } from './pilot-route.js';
import { drive, skipAhead } from './right-of-way.js';
import { visitProps } from './roadside.js';
import { pieceTop } from './thrown.js';
import { deckHeight } from './trucks.js';
import { clamp, dist, height, mix, nearby, PI, point, smooth, solid, workshop } from './world.js';

const { abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const second = 30, minute = 60 * second;
// Damage that leaves 10% of the condition. A crash never takes more from a motorcycle.
export const wornOut = 0.9;
export const sight = 230; // metres at which a player could see the work
const alone = 90; // close enough to notice a post that rises by itself
const arm = 17; // metres from where the truck stops to what the crew mends
const cruise = 14, walking = 1.5; // m/s
export const depot = { x: workshop.x, z: workshop.z, floor: 'G' };

// ----------------------------------------------------------------------- When
// 10 to 30 minutes for the street, 10 to 15 for a car and 3 to 5 for one that burnt
// out, counted while the city is running. The player can ask for a crew that takes a tenth of that.
export const pace = (w) => (w.soloRepairs === 'quick' ? 0.1 : 1);
const luck = (text) => (vehicleHash(text) % 1000) / 1000;
export const mendAt = (w, id, hit) => hit.tick + minute * pace(w) * (10 + 20 * luck(id + hit.tick));
export const towAt = (w, c) => c.failed + minute * pace(w) * (burnt(c) ? 3 + 2 * luck(c.id + c.failed) : 10 + 5 * luck(c.id + c.failed));
// Shot until it exploded.
export const burnt = (c) => !!c.wreck?.shot;
const mostBurnt = 12;

const eyes = (w) => Object.values(w.players).filter((p) => p.online).map((p) => p.drone ?? p);
const watched = (w, q, far) => eyes(w).some((e) => dist(e, q) < far);

// ----------------------------------------------------------------------- What
// The identifier of an object says where it stands.
const known = new Map();
export function propOf(id) {
  if (!known.has(id)) {
    const [, x, z] = id.split(':').map(Number);
    let found = null;
    if (Number.isFinite(x + z)) visitProps(x / 100, z / 100, (o) => o.id === id && !!(found = o));
    known.set(id, found);
  }
  return known.get(id);
}
export const isPanel = (o) => !!(o.dx || o.dz);
// Too heavy or too tall for two people.
export const needsCrane = (o) => !isPanel(o) && (o.kind === 'tree' || pieceTop(o) > 4.4);

// Nobody may be standing where the object goes.
const whole = { broken: {} };
function clearBase(w, o, people) {
  if (vehicles(w).some((c) => !c.carrier && dist(c, o) < 9 && propsTouching(whole, c, [o]).length)) return false;
  return !people.some(
    (p) => abs(p.y - o.y) < 2 && abs(p.x - o.x) < (o.dx || 0) + o.r + 0.45 && abs(p.z - o.z) < (o.dz || 0) + o.r + 0.45,
  );
}

export const busyCar = (w, c) =>
  Object.values(w.players).some(
    (p) => p.job?.car === c.id || p.job?.target === c.id || p.offer?.car === c.id || p.activity?.car === c.id,
  );
// Left in the street, by the player or by whoever it was stolen from.
export function abandoned(w, c) {
  if (c.rebuild || (c.armored && !burnt(c))) return false;
  if (burnt(c)) return !c.driver && !c.passenger && !c.sinking && !c.carrier && !c.cargo;
  if (!c.recover && (c.damage || 0) < wornOut) return false;
  if (c.type === 'bike' || (!isCar(c) && c.type !== 'moto')) return false;
  if (c.ai || c.driver || c.passenger || c.police || c.type === 'bus') return false;
  if (c.exhibit || c.stored || c.breakdown || c.carrier || c.cargo || c.ramp) return false;
  if (c.wreck || c.sinking || c.moved || c.skid || c.recoil || abs(c.v || 0) > 0.1) return false;
  if ((c.loan && !c.rental) || busyCar(w, c)) return false;
  return !(c.owner && dist(c, depot) < 45);
}

// Nothing lifts a lorry, and a restaurant or a hospital needs its vehicle where
// it is. A mechanic sees to those once the street is empty.
const mendedThere = (c) => isHeavy(c) || !!c.courier || c.service != null || (burnt(c) && c.type === 'bike');

// ---------------------------------------------------------------------- Where
const roadPose = (q) => ({ x: q.x, z: q.z, y: q.y ?? height(q.x, q.z), floor: q.floor || 'G' });
const alongside = (o) => (o.rural || (o.kind === 'exit' && (o.floor || 'G') === 'G') ? 'R' : o.floor || 'G');
// Four ways to come along the streets, or both directions of an elevated road.
function origins(to) {
  const far = 280, list = [];
  if (to.floor !== 'G') {
    const deck = nearby(to.x, to.z).find((h) => h.id === to.floor);
    if (!deck) return list;
    for (const back of [-1, 1]) {
      const s = deck.s + back * far;
      if (!deck.p.loop && (s < 0 || s > deck.p.len)) continue;
      const q = point(deck.p, deck.p.loop ? (s + deck.p.len) % deck.p.len : s);
      list.push({ ...q, floor: to.floor, a: q.a + (back > 0 ? PI : 0) });
    }
    if (list.length || to.floor === 'R') return list;
  }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = to.x + dx * far, z = to.z + dz * far;
    list.push({ x, z, y: height(x, z), floor: 'G', a: atan2(-dz, -dx) });
  }
  return list;
}
const lengthOf = (path) => path.reduce((sum, q, i) => sum + (i ? dist(path[i - 1], q) : 0), 0);
// The last metres of a route, or without them.
function cut(path, metres, end) {
  const list = end ? path.slice().reverse() : path.slice();
  while (list.length > 1) {
    const d = dist(list[0], list[1]);
    if (d > metres) {
      const f = metres / d, [a, b] = list;
      list[0] = { ...b, x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), z: mix(a.z, b.z, f), floor: end ? b.floor : a.floor };
      break;
    }
    metres -= d;
    list.shift();
  }
  return end ? list.reverse() : list;
}
// A lorry does not turn on the spot: every corner becomes a curve.
function rounded(path) {
  return path.flatMap((q, i) => {
    const p = path[i - 1], n = path[i + 1];
    if (!p || !n) return [q];
    const before = dist(p, q), after = dist(q, n);
    const bend = atan2(n.z - q.z, n.x - q.x) - atan2(q.z - p.z, q.x - p.x);
    if (abs(atan2(sin(bend), cos(bend))) < 0.2 || min(before, after) < 1) return [q];
    const from = min(6.5, before * 0.48) / before, to = min(6.5, after * 0.48) / after;
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
      const at = (k) => (1 - t) ** 2 * mix(q[k], p[k], from) + 2 * t * (1 - t) * q[k] + t * t * mix(q[k], n[k], to);
      return { ...q, x: at('x'), y: at('y'), z: at('z') };
    });
  });
}
// Room for the truck: no wall, post, vehicle or fallen piece under it.
function fits(w, q, except) {
  if (q.floor === 'G' && blockedGround(q)) return false;
  if (roadsideHits(w, q).length) return false;
  if (vehicles(w).some((c) => c.id !== except && !c.carrier && abs(c.v || 0) < 1 && dist(c, q) < 16 && vehiclesTouch({ ...q, x: q.x + 0.8 * cos(q.a), z: q.z + 0.8 * sin(q.a) }, c)))
    return false;
  for (const id in w.broken) {
    const o = propOf(id);
    if (!o || dist(o, q) > 48 || abs(o.y - q.y) > 3) continue;
    const { a, d = 0 } = w.broken[id], tall = isPanel(o) ? 1 : pieceTop(o);
    // The base first, then the piece from one end to the other.
    for (let s = -0.8; s <= tall; s += 0.8) {
      const f = s < 0 ? 0 : d ? d - tall / 2 + s : s;
      const x = o.x + f * cos(a) - q.x, z = o.z + f * sin(a) - q.z;
      if (abs(x * cos(q.a) + z * sin(q.a)) < halfLength(q) + 0.5 && abs(z * cos(q.a) - x * sin(q.a)) < halfWidth(q) + 0.3) return false;
    }
  }
  return true;
}
// A route to the kerb near a target, or nothing if no road comes close to it.
export function wayTo(w, target, from, except) {
  const to = { x: target.x, z: target.z, y: target.y, floor: alongside(target) };
  const plans = [];
  for (const start of from ?? origins(to)) {
    const way = pilotRoute(start, to, !from);
    if (!(way?.length > 1)) continue;
    let path = way.map(roadPose);
    for (let i = 0; i < 24; i++) {
      const last = path.at(-1), before = path.at(-2);
      if (!before) break;
      const q = { ...last, type: 'flatbed', a: atan2(last.z - before.z, last.x - before.x) };
      const reach = dist(q, target);
      if (abs(q.y - target.y) < 3 && reach < 24 && fits(w, q, except)) {
        if (from && lengthOf(path) > 320) break;
        if (!from) path = cut(path, max(0, lengthOf(path) - 240));
        const [first] = path;
        plans.push({ path: rounded(path), reach, away: min(150, ...eyes(w).map((e) => dist(e, first))) });
        break;
      }
      path = cut(path, 1.5, true);
    }
  }
  const best = min(...plans.map((q) => q.reach));
  // Come into view as far as possible from whoever is there.
  return plans.filter((q) => q.reach < best + 4).sort((a, b) => b.away - a.away || a.reach - b.reach)[0]?.path;
}

// ------------------------------------------------------------------ Who comes
// Whoever waits for fuel is not left alone for long, even where no road leads.
const patience = 75 * second;
const waiting = (w, u) => w.cars.find((c) => c.id === u.car && c.help && !c.wreck && !c.sinking);
function rescues(w) {
  for (const c of w.cars) {
    if (!c.help) continue;
    if (c.wreck || c.sinking) { delete c.help; continue; }
    if (w.crews.some((u) => u.kind === 'fuel' && u.car === c.id && u.phase !== 'leave' && u.phase !== 'parked')) continue;
    // Planning a route takes a while, so it does not try every second.
    if (!c.help.sent && (w.tick - c.help.at) % (10 * second) < second && send(w, 'fuel', c, { car: c.id, type: 'hilux' })) c.help.sent = true;
    else if (w.tick - c.help.at > patience) bringFuel(w, c);
  }
}
// Walks over with the can, fills it up and walks back.
function pour(w, u) {
  const { task } = u, c = waiting(w, u);
  if (!c) return void pack(w, u);
  if (!task) {
    const l = halfWidth(c) + 0.5, side = Math.sign((u.x - c.x) * -sin(c.a) + (u.z - c.z) * cos(c.a)) || 1, back = -0.28 * 2 * halfLength(c);
    begin(w, u, [c.x + back * cos(c.a) - side * l * sin(c.a), c.z + back * sin(c.a) + side * l * cos(c.a)], {});
    return;
  }
  if (w.tick - task.at < task.lasts) return;
  if (task.step === 'walk') {
    u.spot = task.to;
    next(w, u, 'pour', 4 * second);
  } else {
    bringFuel(w, c);
    pack(w, u);
  }
}
function send(w, kind, target, rest) {
  const path = wayTo(w, target, null);
  if (!path || path.length < 2) return false;
  const first = path.shift();
  w.crews.push({
    ...first, a: atan2(path[0].z - first.z, path[0].x - first.x), id: 'crew' + ++w.serial, type: 'flatbed',
    kind, phase: 'drive', since: w.tick, v: cruise, site: roadPose(target), path, ...rest,
  });
  return true;
}
const later = (w) => w.tick + 2 * minute * pace(w);

function survey(w, tools) {
  const people = walkers(w), jobs = [];
  const taken = (q) => w.crews.some((u) => u.phase !== 'leave' && u.phase !== 'parked' && dist(u.site, q) < 34);
  for (const id in w.broken) {
    const hit = w.broken[id], o = propOf(id);
    if (!o) delete w.broken[id];
    if (!o || hit.up !== undefined || w.tick < mendAt(w, id, hit)) continue;
    const near = watched(w, o, sight);
    if (!near || (hit.wait && !watched(w, o, alone))) {
      if (clearBase(w, o, people)) delete w.broken[id];
    } else if (!(hit.wait > w.tick) && !taken(o)) jobs.push({ due: hit.tick, o, hit });
  }
  // The oldest go first when there are too many of them.
  const hulks = w.cars.filter((c) => burnt(c) && abandoned(w, c)).sort((a, b) => a.wreck.tick - b.wreck.tick);
  for (const c of hulks.slice(0, -mostBurnt)) if (!watched(w, c, 60)) haul(w, c, tools);
  for (const c of [...w.cars]) {
    if (!abandoned(w, c)) {
      if (c.failed !== undefined && !c.carrier) {
        delete c.failed;
        delete c.wait;
      }
      continue;
    }
    c.failed ??= burnt(c) ? c.wreck.tick : w.tick;
    if (!c.recover && w.tick < towAt(w, c)) continue;
    if (!c.recover && mendedThere(c)) {
      if (!watched(w, c, alone)) burnt(c) ? haul(w, c, tools) : restore(c);
    } else if (!watched(w, c, sight) || (c.wait && !watched(w, c, alone))) haul(w, c, tools);
    else if (!(c.wait > w.tick) && !w.crews.some((u) => u.car === c.id)) jobs.push({ due: c.failed, c });
  }
  returnTowed(w, tools);
  // One at a time: planning a route takes a while.
  jobs.sort((a, b) => a.due - b.due);
  const most = max(2, eyes(w).length);
  for (const { o, hit, c } of jobs) {
    const kind = c ? 'tow' : 'mend';
    if (w.crews.filter((u) => u.kind === kind).length >= (c ? max(1, most - 1) : most)) continue;
    if (!send(w, kind, c ?? o, c ? { car: c.id } : { cause: hit.tick })) (c ?? hit).wait = later(w);
    return;
  }
}

// ------------------------------------------------------------------ The street
// What this crew has left to do from where it stands.
function pending(w, u, from = u) {
  const list = [];
  for (const id in w.broken) {
    const o = propOf(id), hit = w.broken[id];
    if (!o || hit.wait > w.tick || dist(o, from) > arm + 7 || dist(o, u.site) > arm || abs(o.y - from.y) > 3) continue;
    if (w.crews.some((v) => v !== u && v.task?.id === id)) continue;
    // Everything from the same crash, and whatever else has been lying there.
    if (abs(hit.tick - u.cause) < 20 * second || w.tick - hit.tick >= 5 * minute * pace(w)) list.push(o);
  }
  const [x, z] = u.spot ?? doorOf(u);
  return list.sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z));
}
// The crew gets out on the side of the work.
export const sideOf = (u) => ((u.site.z - u.z) * cos(u.a) - (u.site.x - u.x) * sin(u.a) < 0 ? -1 : 1);
export const inFrame = (u, x, z) => [u.x + x * cos(u.a) - z * sin(u.a), u.z + x * sin(u.a) + z * cos(u.a)];
export const doorOf = (u) => (u.kind === 'fuel' ? inFrame(u, 0.35, 1.45 * sideOf(u)) : inFrame(u, 2.5, 1.75 * sideOf(u)));
// Beside the foot of an object, on the side of the truck.
function besides(u, o, gap) {
  const x = u.x - o.x, z = u.z - o.z, d = hypot(x, z) || 1;
  if (o.dx) return [o.x, o.z + Math.sign(z || 1) * gap];
  if (o.dz) return [o.x + Math.sign(x || 1) * gap, o.z];
  return [o.x + (x / d) * gap, o.z + (z / d) * gap];
}
export const steps = (from, to) => Math.ceil((hypot(from[0] - to[0], from[1] - to[1]) / walking) * second) + 6;
function begin(w, u, to, rest) {
  const from = u.spot ?? doorOf(u);
  u.task = { ...rest, step: 'walk', at: w.tick, lasts: steps(from, to), from, to };
}
const next = (w, u, step, lasts) => Object.assign(u.task, { step, at: w.tick, lasts });
export const raising = (o) => (needsCrane(o) ? 150 : isPanel(o) ? 32 : 60);
const securing = (o) => (needsCrane(o) ? 100 : isPanel(o) ? 36 : 66);

// Where a piece came down that a car tore off its base.
export const lieOf = (o, hit) => [o.x + (hit.d || 0) * cos(hit.a), o.z + (hit.d || 0) * sin(hit.a)];
// Two people carry it back, if they can walk there. Else the crane drags it.
function fetchable(o, hit) {
  if (needsCrane(o) || (o.floor && o.floor !== 'G') || !(hit.d > 2)) return false;
  const [x, z] = lieOf(o, hit), n = Math.ceil(hit.d);
  for (let i = 1; i <= n; i++) if (solid(mix(o.x, x, i / n), mix(o.z, z, i / n), 0.4)) return false;
  return true;
}
function lift(w, u, o, hit) {
  hit.up = w.tick;
  hit.span = raising(o);
  hit.bring = 0;
  if (hit.d > 2) hit.bring = u.task.far ? steps(u.spot, u.task.near) : max(45, Math.round((hit.d / 3) * second));
  if (u.task.far) Object.assign(u.task, { from: u.spot, to: u.task.near });
  next(w, u, hit.bring ? 'bring' : 'raise', hit.bring || hit.span);
}

function mend(w, u, people) {
  const { task } = u;
  if (!task) {
    const [o] = pending(w, u);
    if (!o || u.done >= 16) return void pack(w, u);
    const spot = besides(u, o, o.r + 0.62), hit = w.broken[o.id];
    if (fetchable(o, hit)) {
      const [x, z] = lieOf(o, hit);
      begin(w, u, [spot[0] + x - o.x, spot[1] + z - o.z], { id: o.id, far: true, near: spot });
    } else begin(w, u, spot, { id: o.id });
    return;
  }
  const o = propOf(task.id), hit = w.broken[task.id], age = w.tick - task.at;
  if (!hit) return void delete u.task;
  if (age < task.lasts) return;
  if (task.step === 'walk') {
    u.spot = task.to;
    if (clearBase(w, o, people)) lift(w, u, o, hit);
    else if (age > task.lasts + 20 * second) {
      hit.wait = later(w);
      delete u.task;
    }
  } else if (task.step === 'bring') {
    u.spot = task.to;
    next(w, u, 'raise', hit.span);
  } else if (task.step === 'raise') next(w, u, 'secure', securing(o));
  else if (clearBase(w, o, people)) {
    delete w.broken[task.id];
    u.done = (u.done || 0) + 1;
    delete u.task;
  }
}

// --------------------------------------------------------------------- The car
// The crane stands behind the cab. Everything below is in the frame of the truck.
export const crane = { x: 1.9, y: 3.12 };
const bed = -1.07;
export const hoistTicks = 230;
export function hoistPose(u, tick) {
  const h = u.hoist, t = h.at === undefined ? 1 : clamp((tick - h.at) / hoistTicks, 0, 1);
  const up = smooth(t / 0.3), turn = smooth((t - 0.24) / 0.48), down = smooth((t - 0.7) / 0.3);
  const from = atan2(h.side, h.along - crane.x), r = mix(hypot(h.along - crane.x, h.side), crane.x - bed, turn);
  const a = mix(from, from < 0 ? -PI : PI, turn);
  // Over the cab, or just clear of the platform.
  const top = abs(from) < 1.5 ? 3.75 : 2.7;
  return {
    x: crane.x + r * cos(a), z: r * sin(a), y: mix(mix(h.rise, max(top, h.rise), up), deckHeight, down),
    angle: mix(h.angle, Math.round(h.angle / PI) * PI, turn), t, hung: min(up * 3, 1) * (1 - smooth((t - 0.94) / 0.06)),
  };
}
function carry(w, u, c) {
  const q = hoistPose(u, w.tick), [x, z] = inFrame(u, q.x, q.z);
  Object.assign(c, { x, z, y: u.y + q.y, a: u.a + q.angle, v: 0, floor: u.floor });
  return q.t >= 1;
}
function collect(w, u, people) {
  const { task } = u, c = w.cars.find((o) => o.id === u.car);
  if (!c || (!c.carrier && !abandoned(w, c))) return void pack(w, u);
  if (!task) {
    if (u.cargo) return void pack(w, u);
    const l = halfWidth(c) + 0.55, away = Math.sign((u.x - c.x) * -sin(c.a) + (u.z - c.z) * cos(c.a)) || 1;
    begin(w, u, [c.x - away * l * sin(c.a), c.z + away * l * cos(c.a)], {});
    return;
  }
  const age = w.tick - task.at;
  if (task.step === 'raise' && age < task.lasts) carry(w, u, c);
  if (age < task.lasts) return;
  if (task.step === 'walk') {
    u.spot = task.to;
    next(w, u, 'strap', 75);
  } else if (task.step === 'strap') {
    if (contact({ ...c, damage: 0 }, people)) return;
    const dx = c.x - u.x, dz = c.z - u.z, C = cos(u.a), S = sin(u.a);
    resetHandling(c);
    c.carrier = u.id;
    u.cargo = c.id;
    u.hoist = {
      at: w.tick, along: dx * C + dz * S, side: dz * C - dx * S, rise: c.y - u.y, angle: atan2(sin(c.a - u.a), cos(c.a - u.a)),
    };
    carry(w, u, c);
    // Nobody stays under a car that hangs from a crane.
    Object.assign(u.task, { from: u.spot, to: inFrame(u, 4.9, 1.9 * sideOf(u)) });
    u.spot = u.task.to;
    next(w, u, 'raise', hoistTicks);
  } else if (task.step === 'raise') {
    delete u.hoist.at;
    carry(w, u, c);
    next(w, u, 'secure', 60);
  } else {
    delete u.task;
    pack(w, u);
  }
}

const parts = ['sedan', 'paint', 'bodyColor', 'mods', 'fm', 'bestLap'];
function restore(c) {
  c.damage = 0;
  for (const key of ['dents', 'impact', 'failed', 'wait']) delete c[key];
}
// Off the street. A rented car goes back to its company and a car of nobody in
// particular to the row by the dealership, like those of a rescue. One that was
// bought waits at the workshop, as damaged as it was. What burnt out goes to a
// scrapyard, see car-market.js.
function haul(w, c, tools) {
  for (const key of ['carrier', 'onRamp', 'failed', 'wait']) delete c[key];
  tools.remove(w, c);
  if (burnt(c) && !c.armored) tools.scrap?.(w, c);
  if (c.loan || burnt(c)) return;
  if (c.recover && c.stolen && tools.returnCar?.(w, c)) return;
  if (c.owner) {
    (w.towed ??= []).push(c);
    return void returnTowed(w, tools);
  }
  const car = { id: c.id, type: c.type };
  for (const key of parts) if (c[key] != null) car[key] = c[key];
  (w.dealerReturns ??= []).push({ car });
}
// Nose out in front of the workshop, and further along the kerb when it is full.
export const yard = [-2.6, 2.6, 6, -9.4, 9.4]
  .map((x) => ({ x: workshop.x + x, z: workshop.z + 5.6, a: -PI / 2 }))
  .concat([-20, 20, -27, 27, -34, 34, -41, 41].map((x) => ({ x: workshop.x + x, z: workshop.z + 0.3, a: PI })));
function returnTowed(w, tools) {
  if (!w.towed?.length) return;
  w.towed = w.towed.filter((c) => {
    for (const spot of yard) {
      const parked = { ...c, ...spot, y: height(spot.x, spot.z), floor: 'G', v: 0 };
      if (!tools.clear(w, parked)) continue;
      w.cars.push(parked);
      const owner = w.players[c.owner];
      if (owner) owner.towed = { at: w.tick, type: c.type };
      return false;
    }
    return true;
  });
}

// ------------------------------------------------------------------- The visit
const trip = ['track', 'o', 'to', 'v', 'least', 'waited', 'backed', 'reversing', 'late'];
function pack(w, u) {
  delete u.task;
  const from = u.spot ?? doorOf(u);
  Object.assign(u, { phase: 'pack', since: w.tick, lasts: steps(from, doorOf(u)) + 24, from });
}
function setOff(w, u, path) {
  for (const key of trip) delete u[key];
  delete u.spot;
  delete u.from;
  u.path = path;
  u.since = w.tick;
  // From the kerb it moves over to the lane while it drives.
  const [p, q] = path;
  if (!q) return;
  const a = atan2(q.z - p.z, q.x - p.x), dx = u.x - p.x, dz = u.z - p.z;
  const along = dx * cos(a) + dz * sin(a), side = dz * cos(a) - dx * sin(a);
  if (cos(a - u.a) < 0.8 || abs(side) > 9 || abs(along) > 14) return;
  Object.assign(u, { track: { x: u.x + side * sin(a), y: u.y, z: u.z - side * cos(a), a }, o: side, to: 0 });
  if (along > -1) path.shift();
}
// Only the next stretch is kept, so that a room does not send the whole route.
function goHome(w, u) {
  const way = (pilotRoute(u, depot) ?? pilotRoute(u, depot, true) ?? []).map(roadPose);
  let metres = 0;
  const near = way.findIndex((q, i) => i && (metres += dist(way[i - 1], q)) > 420);
  setOff(w, u, rounded(near > 0 ? way.slice(0, near + 1) : way));
  u.phase = way.length ? 'leave' : 'parked';
}
// Everything at once, when the last person who could see it has gone.
function finish(w, u, people, tools) {
  if (u.kind === 'fuel') {
    const car = waiting(w, u);
    if (car && u.phase !== 'leave' && u.phase !== 'parked') bringFuel(w, car);
    return;
  }
  if (u.kind === 'mend') {
    if (u.phase !== 'leave' && u.phase !== 'parked')
      for (const o of pending(w, u, u.site))
        if (clearBase(w, o, people)) delete w.broken[o.id];
    if (u.task && w.broken[u.task.id]) delete w.broken[u.task.id].up;
    return;
  }
  const c = w.cars.find((o) => o.id === u.car);
  if (c && (c.carrier === u.id || abandoned(w, c))) haul(w, c, tools);
}
function giveUp(w, u) {
  if (u.kind === 'mend') for (const o of pending(w, u, u.site)) w.broken[o.id].wait = later(w);
  const c = w.cars.find((o) => o.id === u.car);
  if (u.kind === 'fuel') c?.help && bringFuel(w, c);
  else if (c) c.wait = later(w);
  goHome(w, u);
}
const ahead = (u) => {
  let from = u.track ?? u, sum = 0;
  for (const q of u.path) {
    sum += hypot(q.x - from.x, q.z - from.z);
    if (sum > 60) break;
    from = q;
  }
  return sum;
};
// Slower while the road bends.
function pacing(u) {
  let from = u.track ?? u, sum = 0;
  for (const q of u.path) {
    const d = hypot(q.x - from.x, q.z - from.z);
    if (d > 0.3 && cos(atan2(q.z - from.z, q.x - from.x) - (u.track ?? u).a) < 0.95) return 6;
    if ((sum += d) > 13) break;
    from = q;
  }
  return cruise;
}
// Returns whether the crew is gone.
function visit(w, u, people, tools) {
  delete u.recoil;
  const leaving = u.phase === 'leave' || u.phase === 'parked';
  if (!watched(w, u, sight) && (leaving || !watched(w, u.site, sight))) {
    finish(w, u, people, tools);
    return true;
  }
  if (u.phase === 'drive' || u.phase === 'leave') {
    // Somebody else drove off with the car meanwhile.
    if (u.phase === 'drive' && u.kind === 'tow' && !w.cars.some((c) => c.id === u.car && abandoned(w, c))) goHome(w, u);
    if (u.phase === 'drive' && u.kind === 'fuel' && !waiting(w, u)) goHome(w, u);
    if (!u.track) skipAhead(w, u, 0);
    const heading = u.a, arrived = drive(w, u, min(pacing(u), 1.2 + sqrt(5 * ahead(u))), people);
    if (u.floor === 'G') u.y = height(u.x, u.z);
    const turn = atan2(sin(u.a - heading), cos(u.a - heading));
    u.a = heading + clamp(turn, -0.055, 0.055);
    if (arrived && u.phase === 'drive') {
      u.v = 0;
      if (dist(u, u.site) > 27) giveUp(w, u);
      else Object.assign(u, { phase: 'open', since: w.tick });
    } else if (arrived) {
      if (dist(u, depot) < 40) Object.assign(u, { phase: 'parked', since: w.tick, v: 0 });
      else goHome(w, u);
    } else if (u.phase === 'drive' && w.tick - u.since > 150 * second) giveUp(w, u);
  } else if (u.phase === 'open') {
    if (w.tick - u.since >= 45) u.phase = 'work';
  } else if (u.phase === 'work') {
    if (u.kind === 'mend') mend(w, u, people);
    else if (u.kind === 'fuel') pour(w, u);
    else collect(w, u, people);
  } else if (u.phase === 'pack') {
    if (w.tick - u.since >= u.lasts) {
      // Something else is due a little further on.
      const more = u.kind === 'mend' && (u.stops || 0) < 6 && Object.entries(w.broken)
        .filter(([id, hit]) => !(hit.wait > w.tick) && (w.tick >= mendAt(w, id, hit) || abs(hit.tick - u.cause) < 20 * second))
        .map(([id]) => propOf(id)).filter((o) => o && dist(o, u) < 150 && abs(o.y - u.y) < 3).sort((a, b) => dist(a, u) - dist(b, u))[0];
      const path = more && wayTo(w, more, [{ ...u }], u.id);
      if (path?.length > 1) {
        setOff(w, u, path);
        Object.assign(u, { phase: 'drive', site: roadPose(more), cause: w.broken[more.id].tick, stops: (u.stops || 0) + 1, done: 0 });
      } else goHome(w, u);
    }
  } else if (!watched(w, u, 70) || w.tick - u.since > 60 * second) {
    finish(w, u, people, tools);
    return true;
  }
  if (u.cargo && u.phase !== 'work') {
    const c = w.cars.find((o) => o.id === u.cargo);
    if (c) carry(w, u, c);
  }
  return false;
}

export function updateUpkeep(w, tools) {
  w.crews ??= [];
  if (w.tick % second === 0) survey(w, tools), rescues(w);
  if (!w.crews.length) return;
  const people = walkers(w);
  w.crews = w.crews.filter((u) => !visit(w, u, people, tools));
}
// A car on a truck that no longer exists, as in a damaged save, is set free.
export function restoreUpkeep(w) {
  w.crews ??= [];
  for (const id in w.broken) if (w.broken[id].up !== undefined && !w.crews.some((u) => u.task?.id === id)) delete w.broken[id].up;
  for (const c of w.cars) if (c.carrier?.startsWith('crew') && !w.crews.some((u) => u.id === c.carrier)) delete c.carrier;
}
export const working = (u) => u.phase === 'open' || u.phase === 'work' || u.phase === 'pack';
