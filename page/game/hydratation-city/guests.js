// The people in the resorts: staff at the counters, guests on the sofas, on
// their way through the lobby and the corridors, and in their suites. They only
// exist while a player is on the same floor, and those of a suite while one is
// at its door. Whoever walks into their room is told to leave, then they call
// the police, and they can be thrown out. No Three.js here, the room server
// runs it too.
import { addresses, blocked, floorY, liftPose, local, together, visit, visitPose } from './addresses.js';
import { dice, halt, turn, wrap } from './alarm.js';
import { sentence } from './billing.js';
import { sexOf } from './character.js';
import { clearStep, walk } from './contacts.js';
import { newHotel, occupied, outFor, suiteOf } from './hotel.js';
import { goTo } from './manhunt.js';
import { comfort, dry, seatsIn } from './places.js';
import { report } from './police.js';
import { tenantStep } from './tenants.js';
import { dist } from './world.js';

const { abs, atan2, ceil, cos, floor, hypot, sin } = Math;
const tick = 1 / 30, second = 30, pace = 1.2;
const forget = 8 * second, // an empty floor
  knock = 6.5, // metres from a door at which its guests are there
  patience = 6 * second, calling = 4 * second;
export const speaking = 4.2 * second;
// How many lines each kind of person has, see strings.js
const lines = { tenant: 4, guest: 10, desk: 2, bar: 2, spa: 2, dining: 2, hey: 3, flee: 2 };
// The recordings have a voice, so a line belongs to somebody with that body.
const hers = { guest: [2, 5, 8], hey: [2], flee: [2] };
const staff = { desk: 'f', spa: 'f', bar: 'm', dining: 'm' };

const at = (a, x, z) => ({ x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z });
const heading = (a, fx, fz) => atan2(a.nz * fz - a.nx * fx, a.nz * fx + a.nx * fz);
const towards = (p, q) => atan2(q.z - p.z, q.x - p.x);
const first = addresses.find((a) => a.type === 'resort')?.id;
const number = (a, n) => 3e6 + (a.id - first) * 1e5 + n;

export function say(w, n, kind) {
  const own = Array.from({ length: lines[kind] ?? 0 }, (_, i) => i + 1)
    .filter((i) => !hers[kind] || hers[kind].includes(i) === (sexOf(n.cast ?? n.id) === 'f'));
  n.says = { at: w.tick, line: own.length ? kind + own[floor(dice(n.id, w.tick % 1013) * own.length)] : kind };
}

// ------------------------------------------------------------ Where they walk
// Places on a floor, and from each one those in a straight line without
// anything in between.
const graphs = new WeakMap();
function stopsOf(room) {
  if (graphs.has(room)) return graphs.get(room);
  const { a, level } = room, list = [];
  const free = (x, z, r) => { const q = at(a, x, z); return !blocked(room, q.x, q.z, r); };
  if (level) {
    // On both sides, so that others can pass whoever stops
    for (let x = -26; x <= 26; x += 4) for (const z of [-9.95, -11.45]) if (free(x, z, 0.4)) list.push({ x, z });
    for (const x of [-4.4, 0, 4.4]) for (const z of [-13.4, -15.8]) if (free(x, z, 0.45)) list.push({ x, z });
  } else for (let x = -27; x <= 27; x += 3.6) for (const z of [-1.7, -5, -8, -12.2, -15.4]) if (free(x, z, 0.5)) list.push({ x, z });
  const clear = (p, q) => {
    const n = ceil(hypot(q.x - p.x, q.z - p.z) / 0.4);
    for (let i = 1; i < n; i++) if (!free(p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n, 0.4)) return false;
    return true;
  };
  for (const p of list) p.next = [];
  list.forEach((p, i) => {
    for (let j = i + 1; j < list.length; j++) if (hypot(p.x - list[j].x, p.z - list[j].z) < 8.2 && clear(p, list[j])) p.next.push(j), list[j].next.push(i);
  });
  graphs.set(room, list);
  return list;
}
function roam(w, n, people, room, stops) {
  const g = n.guest;
  if (g.rest > w.tick) {
    n.v = 0;
    if (g.a !== undefined) turn(n, g.a, 3);
    return;
  }
  delete n.habit;
  const goal = g.to === undefined ? undefined : stops[g.to];
  if (goal && !(w.tick > g.late)) {
    const to = at(room.a, goal.x, goal.z), gap = dist(n, to);
    if (gap > 0.25) {
      const a = towards(n, to), stride = Math.min(gap, pace * tick * Math.max(0, cos(wrap(a - n.a)))), { x, z } = n;
      turn(n, a, 6);
      if (stride > 0) walk(w, n, cos(a) * stride, sin(a) * stride, people);
      n.v = hypot(n.x - x, n.z - z) / tick;
      // Somebody stands in the way
      g.held = n.v < 0.2 && cos(wrap(a - n.a)) > 0.8 ? (g.held || 0) + 1 : 0;
      if (g.held < 25) return;
    } else g.on = g.to;
  }
  // Arrived, or no way through: stay for a while and then go somewhere else.
  const luck = dice(n.id, w.tick % 1021), pause = g.held < 25 && luck < 0.6;
  g.held = 0;
  halt(n);
  if (pause) {
    g.rest = w.tick + floor((3 + 12 * dice(n.id, w.tick % 997)) * second);
    g.a = n.a + (dice(n.id, w.tick % 991) - 0.5) * 2.4;
    if (luck < 0.32) n.habit = { kind: luck < 0.12 ? 'call' : 'phone', stage: 'stay' };
  }
  const from = stops[g.on] ?? stops.reduce((best, o) => (dist(at(room.a, o.x, o.z), n) < dist(at(room.a, best.x, best.z), n) ? o : best), stops[0]);
  const next = from?.next?.filter((i) => i !== g.last) ?? [];
  g.last = g.on;
  g.to = next.length ? next[floor(dice(n.id, w.tick % 983) * next.length)] : from ? stops.indexOf(from) : undefined;
  g.late = (g.rest > w.tick ? g.rest : w.tick) + 12 * second;
}

// ------------------------------------------------------------- Who is there
const uniforms = { beach: 0x1f8f8a, river: 0x44664a };
// Posts of the staff: place, the way they look and what they talk about
const posts = {
  lobby: [[-21.2, -18.5, 0, 1, 'desk'], [-16.9, -18.5, 0, 1, 'desk'], [27.3, -9.4, -1, 0, 'bar']],
  dining: [[-4.8, -5.5, 0, 1, 'dining'], [-23, -19.1, 0, 1, 'dining'], [-17, -19.1, 0, 1, 'dining']],
  spa: [[-4.8, -8.2, 0, 1, 'spa']],
};
const crowd = { lobby: [9, 5], dining: [15, 3], spa: [5, 3] }; // seated and walking

function enter(w, people, list) {
  for (const n of list) {
    if (w.hotel.away[n.id] > w.tick) continue;
    if (people.some((q) => dist(q, n) < 0.66 && abs(q.y - n.y) < 1.5)) continue;
    w.people.push(n);
    people.push(n);
  }
}
const born = (room, id, q, a, guest, more) => ({ id, cast: 300 + floor(dice(id % 9973, 5) * 420), once: true, inn: true, x: q.x, z: q.z, y: floorY(room.level), floor: room.floor, a, v: 0, guest, ...more });
// The next look that goes with the voice of a post.
const castFor = (id, job) => {
  let cast = 300 + floor(dice(id % 9973, 5) * 420);
  while (sexOf(cast) !== staff[job]) cast++;
  return cast;
};
const settle = (seat) => ({ sits: { seat: seat.seat, ...(seat.lean && { lean: seat.lean }), ...(seat.pose && { pose: seat.pose }), ...(seat.quilt && { covered: true }), ...comfort(seat) } });

function populate(w, room, people) {
  const { a, level } = room, { use, resort } = a.b, list = [], shirt = uniforms[resort.id];
  if (!level) {
    posts[use].forEach(([x, z, fx, fz, job], i) => list.push(born(room, number(a, 90000 + i), at(a, x, z), heading(a, fx, fz), { role: 'staff', job, a: heading(a, fx, fz) }, { shirt, cast: castFor(number(a, 90000 + i), job) })));
    const [seated, walking] = crowd[use], seats = [...seatsIn(room)].filter((o) => o.pose !== 'sleep' && dry(o));
    for (let i = 0; i < seated; i++) {
      const k = floor(dice(a.id + i * 1.7, w.hotel.day + 3) * seats.length), seat = seats[k];
      if (!seat || list.some((n) => dist(n, seat) < 0.6)) continue;
      list.push(born(room, number(a, 90010 + i), seat, seat.a, { role: 'seated' }, settle(seat)));
    }
    stroll(walking, 90040);
  } else stroll(a.b.index ? 1 : 2, 90000 + level * 100);
  function stroll(count, from) {
    const stops = stopsOf(room);
    for (let i = 0; i < count; i++) {
      const k = floor(dice(a.id + i * 2.3, floor(w.tick / 900) % 97) * stops.length), stop = stops[k];
      if (!stop?.next.length) continue;
      list.push(born(room, number(a, from + i), at(a, stop.x, stop.z), 6.28 * dice(i, k), { role: 'roam', on: k }));
    }
  }
  enter(w, people, list);
}
// The guests of one suite, as they are when somebody comes to the door
function settleIn(w, room, suite, id, people) {
  const { a } = room, inside = (q) => { const { x, z } = local(a, q.x, q.z); return abs(x - suite.x) < suite.w / 2 && abs(z - suite.z) < suite.d / 2; };
  const seats = seatsIn(room).filter((o) => dry(o) && inside(o)), night = w.hour < 7 || w.hour >= 22, list = [], base = suite.number * 10;
  const beds = seats.filter((o) => o.pose === 'sleep'), chairs = seats.filter((o) => o.pose !== 'sleep');
  const pair = dice(a.id + suite.number, w.hotel.day + 11) < 0.68;
  const place = (k, seat) => seat && list.push(born(room, number(a, base + k), seat, seat.a, { role: 'suite', suite: id }, settle(seat)));
  if (night) {
    place(0, beds[0]);
    if (pair) place(1, beds[1]);
  } else {
    place(0, chairs[floor(dice(suite.number, w.hotel.day + 5) * chairs.length)]);
    if (pair) list.push(born(room, number(a, base + 1), at(a, suite.spots[1].x, suite.spots[1].z), 0, { role: 'suite', suite: id }));
  }
  enter(w, people, list);
}

// ------------------------------------------------------------ Uninvited
const players = (w) => Object.values(w.players).filter((p) => p.online && !p.drone && !p.hospitalUntil && p.floor?.startsWith('I:'));
const hosts = (w, id) => w.people.filter((n) => n.guest?.suite === id && !n.fall);
function getUp(w, n, people) {
  if (!n.sits) return;
  delete n.sits;
  // Beside the bed or the chair, not on it
  const room = visit(n.floor), suite = room.suites?.find((o) => `${room.a.id}:${o.number}` === n.guest.suite);
  const spots = [...(suite?.spots ?? stopsOf(room))].map((o) => at(room.a, o.x, o.z)).sort((p, q) => dist(p, n) - dist(q, n));
  for (const q of spots) if (clearStep(w, n, q.x, q.z, people)) return void Object.assign(n, q);
}
function callPolice(w, id) {
  const alarm = w.hotel.alarms[id], p = alarm && w.players[alarm.by];
  if (!alarm || alarm.called) return;
  alarm.called = true;
  if (!p) return;
  sentence(p, 'trespass');
  p.trespassAt = w.tick;
  report(w, p, p);
}
export function throwOut(w, id, people) {
  const list = hosts(w, id);
  w.hotel.away[id] = w.tick + outFor;
  (w.hotel.alarms[id] ??= { by: null, at: w.tick }).out = w.tick;
  list.forEach((n, i) => {
    getUp(w, n, people);
    delete n.habit;
    n.guest.leaving = w.tick + 25 * second;
    if (!i) say(w, n, 'flee');
  });
}
function watch(w, people) {
  const inside = players(w).map((p) => ({ p, at: suiteOf(p) })).filter((o) => o.at);
  for (const { p, at: { id } } of inside) {
    if (w.hotel.alarms[id] || p.stay?.id === id || !hosts(w, id).some((n) => !n.guest.leaving)) continue;
    w.hotel.alarms[id] = { by: p.id, at: w.tick };
    hosts(w, id).forEach((n, i) => {
      getUp(w, n, people);
      if (!i) say(w, n, 'hey');
    });
  }
  for (const id in w.hotel.alarms) {
    const alarm = w.hotel.alarms[id], here = inside.find((o) => o.at.id === id)?.p, list = hosts(w, id).filter((n) => !n.guest.leaving), age = w.tick - alarm.at;
    if (alarm.out) {
      // From the corridor, unless they already did
      if (w.tick - alarm.out === 4 * second) callPolice(w, id);
      if (w.tick - alarm.out > 40 * second) delete w.hotel.alarms[id];
      continue;
    }
    if (!list.length) {
      delete w.hotel.alarms[id];
      continue;
    }
    if (here?.weapon) {
      alarm.by = here.id;
      throwOut(w, id, people);
    } else if (here) {
      delete alarm.gone;
      if (age === patience && !alarm.called) {
        list[0].habit = { kind: 'call', stage: 'stay' };
        say(w, list[0], 'guestCalls');
      }
      if (age === patience + calling) callPolice(w, id), delete list[0].habit;
      // Nobody goes: they wait for the police outside.
      if (age > patience + calling + 14 * second) throwOut(w, id, people);
    } else if (w.tick - (alarm.gone ??= w.tick) > 1.5 * second) {
      // Gone in time
      if (!alarm.called) say(w, list[0], 'guestPhew');
      for (const n of list) delete n.habit;
      delete w.hotel.alarms[id];
    }
  }
}

// ---------------------------------------------------------------- One tick
export function updateGuests(w, people) {
  if (!w.hotel) return;
  const { floors } = w.hotel, inside = players(w);
  if (w.tick % 5 === 0) {
    for (const p of inside) {
      const room = visit(p.floor);
      if (room?.a.type !== 'resort') continue;
      for (const here of [room, ...(room.gates ?? []).map((g) => visit(`I:${g.to.id}:${room.level}`))]) {
        if (!floors[here.floor]) populate(w, here, people);
        floors[here.floor] = w.tick;
        const { x, z } = local(here.a, p.x, p.z);
        for (const suite of here.suites) {
          const id = `${here.a.id}:${suite.number}`, near = hypot(x - suite.door.x, z - suite.door.z);
          if (near > knock || !occupied(w, id) || w.hotel.alarms[id] || w.people.some((n) => n.guest?.suite === id)) continue;
          // Not while somebody is already in there.
          if (!inside.some((q) => suiteOf(q)?.id === id)) settleIn(w, here, suite, id, people);
        }
      }
    }
    const gone = new Set();
    for (const f in floors) if (w.tick - floors[f] > forget) gone.add(f), delete floors[f];
    w.people = w.people.filter((n) => {
      if (!n.guest || n.guest.role === 'tenant') return true;
      if (n.fall?.fatal) w.hotel.away[n.guest.suite ?? n.id] = w.tick + outFor;
      if (n.guest.gone || gone.has(n.floor) || !floors[n.floor]) return false;
      // Behind a closed door and far away
      return n.guest.role !== 'suite' || n.fall || n.guest.leaving || w.hotel.alarms[n.guest.suite] || inside.some((p) => dist(p, n) < 18);
    });
  }
  watch(w, people);
}
// The way out: the elevator, or the door on the ground floor
function depart(w, n, people, speed) {
  const room = visit(n.floor), exit = room.level ? liftPose(room.a, room.level, 0, 1.3) : visitPose(room.a, 0);
  const seen = players(w).some((p) => dist(p, n) < 26 && together(visit(p.floor), room));
  if (dist(n, exit) < 1.3 || w.tick > n.guest.leaving || !seen) return void (n.guest.gone = true);
  goTo(w, n, exit, people, speed);
}
function afraid(w, n, people) {
  const f = n.panic, g = n.guest;
  if (f.runs === undefined) {
    if (n.sits) getUp(w, n, people);
    delete n.habit;
    f.runs = g.role !== 'staff' && g.role !== 'suite' && dice(n.id, 7) < 0.6;
    if (f.runs) {
      g.leaving = w.tick + 25 * second;
      w.hotel.away[n.id] = w.tick + outFor / 2;
    }
  }
  if (f.runs) {
    n.fear = 'run';
    return depart(w, n, people, 4 + dice(n.id, 6));
  }
  halt(n);
  if (w.tick >= f.at) n.fear = 'duck';
  if (w.tick < f.until) return;
  delete n.fear;
  delete n.panic;
}
export function guestStep(w, n, people) {
  if (n.fall) {
    delete n.sits;
    delete n.habit;
    return;
  }
  const g = n.guest;
  if (g.role === 'tenant') return tenantStep(w, n);
  if (g.gone) return;
  if (n.panic) return afraid(w, n, people);
  if (g.leaving) return depart(w, n, people, 4.4);
  const alarm = g.suite && w.hotel.alarms[g.suite];
  if (n.sits) return void (n.v = 0);
  const intruder = alarm && w.players[alarm.by];
  if (intruder) {
    halt(n);
    turn(n, towards(n, intruder), 6);
    return;
  }
  if (n.says && w.tick - n.says.at < speaking && g.with) {
    const q = w.players[g.with];
    halt(n);
    if (q) turn(n, towards(n, q), 5);
    return;
  }
  const room = visit(n.floor);
  if (g.role === 'staff') {
    n.v = 0;
    const q = Object.values(w.players).filter((p) => p.online && p.floor === n.floor && dist(p, n) < 5).sort((p, o) => dist(p, n) - dist(o, n))[0];
    turn(n, q ? towards(n, q) : g.a, 3);
    return;
  }
  if (g.role === 'suite') {
    const suite = room.suites.find((o) => `${room.a.id}:${o.number}` === g.suite);
    return roam(w, n, people, room, spotsOf(room, suite));
  }
  roam(w, n, people, room, stopsOf(room));
}
const spots = new WeakMap();
function spotsOf(room, suite) {
  if (!spots.has(suite)) {
    const list = suite.spots.map((o) => ({ ...o, next: [] }));
    list.forEach((p, i) => list.forEach((q, j) => {
      const n = ceil(hypot(q.x - p.x, q.z - p.z) / 0.3);
      if (i !== j && Array.from({ length: n }, (_, k) => at(room.a, p.x + ((q.x - p.x) * k) / n, p.z + ((q.z - p.z) * k) / n)).every((o) => !blocked(room, o.x, o.z, 0.34))) p.next.push(j);
    }));
    spots.set(suite, list);
  }
  return spots.get(suite);
}

// ------------------------------------------------------------ What F does
// Somebody within reach: { person, key, score } with the score of places.js
export function personNear(w, p) {
  if (!w.hotel) return;
  const where = suiteOf(p)?.id;
  let best;
  for (const n of w.people) {
    const g = n.guest;
    if (!g || n.fall || n.panic || g.leaving || n.floor !== p.floor) continue;
    const mine = where && g.suite === where, d = dist(n, p), front = cos(atan2(n.z - p.z, n.x - p.x) - p.a);
    if (d > (mine ? 2.7 : g.role === 'staff' ? 2.6 : 1.75) || (!mine && front < 0.3)) continue;
    // Nobody talks through a wall, in their sleep or to somebody on the run.
    if (!mine && (p.pursuit || g.suite || n.sits?.pose === 'sleep')) continue;
    // Looking straight at a tenant is a wish to talk, not to sit down beside them.
    const score = d - 0.3 * front - (g.role === 'staff' ? 0.8 : g.role === 'tenant' && front > 0.85 ? 0.6 : 0) - (mine ? 1 : 0);
    if (!best || score < best.score) best = { person: n, key: mine ? 'throwOut' : 'greet', score };
  }
  return best;
}
export function guestCommand(w, p, key, people) {
  const near = personNear(w, p);
  if (near?.key !== key) return 'busy';
  const n = near.person;
  if (key === 'throwOut') {
    const { id } = suiteOf(p);
    (w.hotel.alarms[id] ??= { at: w.tick }).by = p.id;
    throwOut(w, id, people);
    return 'thrownOut';
  }
  n.guest.with = p.id;
  say(w, n, n.guest.job ?? 'guest');
  return 'ok';
}
export function restoreGuests(w) {
  w.hotel ??= newHotel();
  Object.assign(w.hotel, { floors: {}, alarms: {} });
  w.people = w.people.filter((n) => !n.guest);
}
