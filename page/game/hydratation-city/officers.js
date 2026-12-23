// Police officers on foot. They leave the patrol car when the suspect stops or
// draws a weapon, order them to put it away, return fire, take cover when hurt
// and go after whoever runs. This also plays the arrest: hands up, handcuffs,
// the walk to the patrol car and the ride. Everything lives in w.people, w.cars
// and the player, so a room sends it like anything else. No Three.js here.
import { clearStep, halfLength, halfWidth, walk } from './contacts.js';
import { makeWay, halt, hurt, leaveWalk, remember, retrace, run, turn, wrap } from './alarm.js';
import { drive } from './right-of-way.js';
import { journey } from './rescue.js';
import { dist, policeStation } from './world.js';

const { abs, atan2, cos, max, min, sin, PI } = Math;
const tick = 1 / 30, second = 30;

export const warningTicks = 75, // to put a weapon away before they shoot
  reach = 2.4; // metres at which an officer holds somebody
const outside = 17, // leave the car this close to the suspect
  sight = 42,
  most = 6; // officers on foot at the same time, per suspect

const carOf = (w, p) => w.cars.find((c) => c.driver === p.id || c.passenger === p.id);
const beside = (c, side, along, room = 0) => ({
  x: c.x + cos(c.a) * along - sin(c.a) * side * (halfWidth(c) + 0.46 + room),
  z: c.z + sin(c.a) * along + cos(c.a) * side * (halfWidth(c) + 0.46 + room),
});
// The next point on the way to a door, around the corners of the car.
function wayTo(c, o, side, along) {
  const dx = o.x - c.x, dz = o.z - c.z, u = dx * cos(c.a) + dz * sin(c.a);
  const v = (dz * cos(c.a) - dx * sin(c.a)) * side, l = halfLength(c), end = (u < along ? -1 : 1) * (l + 0.55);
  if (v > halfWidth(c) + 0.31) return beside(c, side, along);
  return beside(c, abs(u) > l + 0.3 ? side : -side, end, 0.14);
}
// The side with a door somebody can walk to: no wall or parked car beside it.
function openSide(w, c, o, along, people) {
  const dx = o.x - c.x, dz = o.z - c.z, u = dx * cos(c.a) + dz * sin(c.a);
  const nearer = dz * cos(c.a) - dx * sin(c.a) > 0 ? 1 : -1, l = halfLength(c) + 0.5;
  const from = { ...o, x: c.x, z: c.z, y: c.y, floor: c.floor };
  const open = (side, end) => {
    for (let at = along; ; at = end > 0 ? min(l, at + 0.5) : max(-l, at - 0.5)) {
      const { x, z } = beside(c, side, at);
      if (!clearStep(w, from, x, z, people)) return false;
      if (abs(at) === l) return true;
    }
  };
  const end = u < along ? -1 : 1;
  return [nearer, -nearer].find((side) => open(side, end)) ?? nearer;
}
const forces = (w, p) => w.people.filter((n) => n.duty === p.id);

// The door on the right is the driver's. With a wall there, any other will do.
function getOut(w, c, people, id) {
  for (const [side, along] of [[1, 0.2], [-1, 0.2], [1, -1.1], [-1, -1.1], [1, 2.2], [-1, 2.2]]) {
    const { x, z } = beside(c, side, along);
    const f = clearStep(w, c, x, z, people);
    if (!f) continue;
    const cop = { id: 20000 + ++w.serial, officer: true, unit: c.id, duty: id, x, z, y: f.y, floor: f.id, a: c.a, v: 0 };
    w.people.push(cop);
    people.push(cop);
    c.out = true;
    c.v = 0;
    return cop;
  }
}
function getIn(w, cop, c) {
  w.people = w.people.filter((n) => n !== cop);
  delete c.out;
}

// Officers on their beat answer what they hear.
export function answer(w, p, noise, people, range) {
  for (const cop of people)
    if (cop.officer && !cop.unit && !cop.duty && !cop.fall && dist(cop, noise) < range && abs(cop.y - noise.y) < 9) {
      cop.beat ??= leaveWalk(cop);
      cop.duty = p.id;
    }
}
// Back to the beat. Returns true while there is something else to do.
export function onDuty(w, cop, people) {
  if (cop.unit || cop.duty) return true;
  if (!cop.beat) return false;
  if (!retrace(w, cop, cop.beat, people)) return true;
  delete cop.beat;
  return false;
}

function holster(cop) {
  delete cop.weapon;
  delete cop.aim;
  delete cop.warnAt;
}
// Behind their own car, as seen by the suspect.
function cover(c, p) {
  const a = atan2(c.z - p.z, c.x - p.x);
  return { x: c.x + cos(a) * 2.9, z: c.z + sin(a) * 2.9 };
}

function serve(w, cop, p, chase, people, tools) {
  const c = cop.unit && w.cars.find((o) => o.id === cop.unit);
  if (cop.fall) {
    if (cop.fall.fatal && c) c.down = true;
    holster(cop);
    return halt(cop);
  }
  const gap = dist(cop, p), level = cop.floor === p.floor && abs(cop.y - p.y) < 3;
  const theirs = carOf(w, p), heading = atan2(p.z - cop.z, p.x - cop.x);
  const gone = !level || p.boat || p.rescue || (theirs ? abs(theirs.v) > 3 : gap > 40);
  if (c && gone && !c.wreck && c.police === p.id) {
    // Back to the car, and after them.
    holster(cop);
    const door = beside(c, 1, 0.2), left = dist(cop, door);
    cop.late = (cop.late || 0) + 1;
    if (left < 0.7 || cop.late > 9 * second) return getIn(w, cop, c);
    return run(w, cop, atan2(door.z - cop.z, door.x - cop.x), hurt(cop) ? 2 : 4.8, people, min(4, left));
  }
  delete cop.late;
  if (gone) {
    holster(cop);
    halt(cop);
    return turn(cop, heading);
  }
  const sees = tools.inSight(w, cop, p, sight), armed = !!p.weapon && !p.fall && !theirs;
  if (armed) {
    cop.weapon = 'pistol';
    cop.aim ??= 0;
    const recent = w.tick - (chase.attackAt ?? -Infinity) < 6 * second;
    if (sees) cop.warnAt ??= w.tick;
    // Hurt: get behind the car, and shoot from there.
    if (c && !c.wreck && cop.damage > 0.45) {
      const q = cover(c, p), left = dist(cop, q);
      if (left > 0.8 && !(cop.behind > 5 * second)) {
        cop.behind = (cop.behind || 0) + 1;
        return run(w, cop, atan2(q.z - cop.z, q.x - cop.x), 2.5, people, min(3, left));
      }
    } else if (!sees || gap > 24) return run(w, cop, heading, 4.6, people, min(5, gap - 2));
    // Something is in the way of the bullet, often their own car: a few steps to
    // the open side.
    if (w.tick < cop.sidle) return run(w, cop, heading + 1.3 * cop.flank, 2.4, people, 1.4);
    halt(cop);
    const ready = turn(cop, heading, 7) || abs(wrap(heading - cop.a)) < 0.2;
    if (!sees || !ready || w.tick < (cop.readyAt ?? 0)) return;
    if (!recent && w.tick - cop.warnAt < warningTicks) return;
    const fired = tools.returnFire(w, cop, p, people, tools.destroy);
    if (!fired) {
      const blocker = c && dist(c, cop) < 5 && !cop.flank ? c : null;
      const side = blocker ? sin(atan2(blocker.z - cop.z, blocker.x - cop.x) - heading) : cop.flank || 1;
      cop.flank = side > 0 ? -1 : 1;
      cop.sidle = w.tick + 14;
    }
    cop.readyAt = w.tick + (fired ? 30 + ((cop.id * 7 + w.tick) % 22) + (cop.damage > 0.45 ? 24 : 0) : 8);
    return;
  }
  delete cop.behind;
  if (cop.weapon) {
    // Lower it once the suspect has put theirs away.
    cop.warnAt = undefined;
    cop.calm = (cop.calm || 0) + 1;
    if (cop.calm > 20) {
      holster(cop);
      delete cop.calm;
    }
    halt(cop);
    return turn(cop, heading, 7);
  }
  const close = theirs ? 2.1 : 1.05;
  if (gap < close || (gap < reach && cop.stride?.blocked)) {
    halt(cop);
    return turn(cop, heading, 7);
  }
  run(w, cop, heading, hurt(cop) ? 1.9 : gap > 6 || abs(p.v) > 3 ? 5.1 : 2.6, people, max(0.7, min(5, gap - 0.8)));
}

// Called with every pursuit. Returns whether an officer has the suspect in reach.
export function patrol(w, p, chase, units, people, tools) {
  const armed = !!p.weapon && !p.fall, mine = forces(w, p);
  let out = mine.length;
  for (const c of units) {
    if (c.out || c.down || c.wreck || c.skid || out >= most) continue;
    const gap = dist(c, p), still = abs(p.v || 0) < 4 || armed;
    const level = c.floor === p.floor && abs(c.y - p.y) < 3;
    // A patrol that cannot get any closer by car goes on foot.
    c.jam = c.v < 0.4 && gap < 34 && !carOf(w, p) ? (c.jam || 0) + 1 : 0;
    if (!level || c.v > 1.2 || (p.drone ? gap > 9 : gap > outside + (armed ? 8 : 0) && c.jam < 40)) continue;
    if (!still && c.jam < 25) continue;
    if (carOf(w, p) && gap > 9) continue;
    const cop = getOut(w, c, people, p.id);
    if (cop) out++;
    if (cop) mine.push(cop);
  }
  for (const cop of mine) {
    serve(w, cop, p, chase, people, tools);
    if (!cop.unit) remember(cop, cop.beat);
  }
  return mine.some((cop) => !cop.fall && !cop.weapon && cop.floor === p.floor && abs(cop.y - p.y) < 1.5 && dist(cop, p) < reach);
}

// The pursuit is over. Officers on a beat walk back to it.
export function dismiss(w, p, keep) {
  for (const cop of forces(w, p)) {
    if (cop === keep) continue;
    holster(cop);
    halt(cop);
    delete cop.duty;
    delete cop.warnAt;
  }
}
// What is left of a pursuit stays as it is until nobody is around to see it go.
export function clearScene(w) {
  if (w.tick % 30) return;
  const seen = (o, far) => Object.values(w.players).some((q) => q.online && dist(q, o) < far);
  const over = (o) => {
    const left = (o.off ??= w.tick), waited = w.tick - left;
    return !seen(o, 130) || (waited > 25 * second && !seen(o, 45)) || waited > 120 * second;
  };
  const gone = new Set(w.cars.filter((c) => c.police === 'off' && over(c)).map((c) => c.id));
  if (gone.size) w.cars = w.cars.filter((c) => !gone.has(c.id));
  const idle = (n) => n.unit && !n.duty && !n.escort && !n.fall;
  if (w.people.some((n) => idle(n) && (gone.has(n.unit) || !w.cars.some((c) => c.id === n.unit))))
    w.people = w.people.filter((n) => !idle(n) || !(gone.has(n.unit) || (!w.cars.some((c) => c.id === n.unit) && over(n))));
}

// ---------------------------------------------------------------- The arrest
const limits = { hands: 7 * second, cuff: 2.6 * second, walk: 9 * second, board: 4 * second, drive: 8 * second };
export const inCustody = (p) => !!p.arrest?.stage;
export const cutTicks = 13;
const next = (w, p, stage) => {
  Object.assign(p.arrest, { stage, since: w.tick });
  // Rooms do not send the arrest of somebody else. The officer tells.
  const cop = w.people.find((n) => n.id === p.arrest.cop);
  if (cop) cop.task = stage;
};
export const custodyCut = (w, p) => abs(w.tick - p.arrest?.cut) <= cutTicks;

// `free` puts the suspect on their feet, without vehicle, weapon or drone.
// Returns false when no officer can get to them.
export function detain(w, p, people, free) {
  const units = w.cars.filter((c) => c.police === p.id && !c.wreck && !c.down);
  const nearest = (list) => list.sort((a, b) => dist(a, p) - dist(b, p))[0];
  // An officer who came by car, and one who is already out if possible.
  let cop = nearest(forces(w, p).filter((n) => !n.fall && units.some((c) => c.id === n.unit)));
  const closed = nearest(units.filter((c) => !c.out));
  if (!cop && !closed) return false;
  free(cop ?? closed);
  if (closed && (!cop || dist(cop, p) > 14 || dist(units.find((c) => c.id === cop.unit), p) > 16))
    cop = getOut(w, closed, people, p.id) ?? cop;
  if (!cop) return false;
  const c = units.find((o) => o.id === cop.unit);
  dismiss(w, p, cop);
  holster(cop);
  for (const o of units) if (o !== c) Object.assign(o, { police: 'off', v: 0, braking: true });
  for (const o of w.cars) if (o.police === p.id && o !== c) o.police = 'off';
  Object.assign(c, { v: 0, braking: true, out: true });
  delete p.pursuit;
  delete cop.duty;
  Object.assign(cop, { escort: p.id, task: 'hands' });
  p.v = 0;
  p.arrest = { at: w.tick, stage: 'hands', since: w.tick, cop: cop.id, unit: c.id };
  return true;
}

// Stand somebody at a place if it is free, without walking there.
function put(w, o, x, z, people) {
  const f = clearStep(w, o, x, z, people.filter((q) => q !== o));
  if (f) Object.assign(o, { x, z, y: f.y, floor: f.id });
  return !!f;
}
// How close an officer stands to put the handcuffs on.
const near = 0.6;
function towards(w, o, q, speed, people, close = 0.12) {
  const left = dist(o, q);
  if (left < close) {
    halt(o);
    return true;
  }
  const a = atan2(q.z - o.z, q.x - o.x);
  if (left > 1.2) run(w, o, a, speed, people, min(3, left));
  else {
    const { x, z } = o, step = min(left, speed * tick);
    turn(o, a, 7);
    walk(w, o, cos(a) * step, sin(a) * step, people);
    o.v = Math.hypot(o.x - x, o.z - z) / tick;
  }
  return false;
}

// One tick of the scene. Returns 'over' when the player reaches the station
// and 'free' when nobody is left to take them there.
export function updateCustody(w, p, people) {
  const s = p.arrest, age = w.tick - s.since;
  if (s.skip) {
    s.cut = s.last ??= w.tick + cutTicks;
    if (w.tick >= s.last) return 'over';
  }
  const c = w.cars.find((o) => o.id === s.unit), cop = w.people.find((n) => n.id === s.cop);
  if (!c || c.wreck) return s.stage === 'drive' ? 'over' : 'free';
  if (s.stage === 'drive') {
    Object.assign(p, { x: c.x, y: c.y, z: c.z, a: c.a, v: c.v, floor: c.floor });
    // Fade out once they are on their way, or when the street is jammed.
    s.far = (s.far || 0) + max(0, c.v) * tick;
    if (age > limits.drive * 1.5 || (age > limits.drive && s.far > 30) || (age > 5 * second && s.far < 3)) s.last ??= w.tick + cutTicks;
    if (s.last) s.cut = s.last;
    if (w.tick >= s.last) return 'over';
    if (c.v < 0.5 && age % 20 === 0) makeWay(w, c);
    if (c.path?.length) {
      c.braking = false;
      if (drive(w, c, min(15, 5 + age * 0.09), people)) c.path = [];
    } else c.v = 0;
    return;
  }
  if (!cop || cop.fall) return 'free';
  const others = people.filter((q) => q !== p && q !== cop);
  if (s.stage === 'hands') {
    // Hands up, with the back to the officer.
    p.v = 0;
    turn(p, atan2(p.z - cop.z, p.x - cop.x), 5);
    const spot = { x: p.x - cos(p.a) * near, z: p.z - sin(p.a) * near };
    const there = age > 24 && towards(w, cop, spot, dist(cop, p) > 5 ? 4.4 : 1.9, dist(cop, p) > 1.6 ? others.concat(p) : others, 0.08);
    if (there || dist(cop, p) < near + 0.06) {
      if (turn(cop, atan2(p.z - cop.z, p.x - cop.x), 8) && age > 36) next(w, p, 'cuff');
    } else if (age > limits.hands) {
      for (const b of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9])
        if (put(w, cop, p.x - cos(p.a + b) * near, p.z - sin(p.a + b) * near, others)) break;
      next(w, p, 'cuff');
    }
    return;
  }
  if (s.stage === 'cuff') {
    halt(p);
    halt(cop);
    turn(cop, atan2(p.z - cop.z, p.x - cop.x), 8);
    if (age >= limits.cuff) next(w, p, 'walk');
    return;
  }
  if (s.stage === 'walk') {
    s.side ??= openSide(w, c, p, -0.62, others);
    const door = beside(c, s.side, -0.62);
    const there = towards(w, p, wayTo(c, p, s.side, -0.62), 1.45, others, 0.16) && dist(p, door) < 0.3;
    // One step behind, with a hand on the arm.
    const back = p.a + 0.62 * s.side;
    const q = { x: p.x - cos(back) * 0.74, z: p.z - sin(back) * 0.74 };
    const { x, z } = cop, left = dist(cop, q), step = min(left, 2.6 * tick);
    if (left > 0.01) walk(w, cop, ((q.x - x) / left) * step, ((q.z - z) / left) * step, others.concat(p));
    cop.v = Math.hypot(cop.x - x, cop.z - z) / tick;
    turn(cop, cop.v > 0.4 ? p.a : atan2(p.z - cop.z, p.x - cop.x), 5);
    // Too far to be shown to the end.
    if (!there && age > limits.walk && dist(p, door) > 1.5) s.cut ??= w.tick + cutTicks;
    if (there || (age > limits.walk && !(w.tick < s.cut))) next(w, p, 'board');
    return;
  }
  if (s.stage === 'board') {
    // Into the back seat, and then the officer takes the wheel.
    halt(p);
    if (age % 20 === 1) makeWay(w, c);
    if (c.passenger !== p.id) {
      turn(p, c.a, 6);
      halt(cop);
      turn(cop, atan2(p.z - cop.z, p.x - cop.x), 6);
      if (age < 26) return;
      c.passenger = p.id;
      c.prisoner = true;
      cop.task = 'wheel';
      return;
    }
    Object.assign(p, { x: c.x, y: c.y, z: c.z, a: c.a, floor: c.floor });
    s.wheel ??= openSide(w, c, cop, 0.2, others);
    const there = towards(w, cop, wayTo(c, cop, s.wheel, 0.2), 2.8, others, 0.3) && dist(cop, beside(c, s.wheel, 0.2)) < 0.4;
    if (!there && age < limits.board) return;
    getIn(w, cop, c);
    for (const key of ['track', 'o', 'to', 'least', 'waited', 'backed', 'reversing', 'steer', 'aim']) delete c[key];
    // Only what can be seen before the picture fades.
    let far = 0, from = c;
    c.path = journey(c, policeStation, true).filter((q) => {
      far += dist(from, q);
      from = q;
      return far < 420;
    });
    c.v = 0;
    next(w, p, 'drive');
  }
}
// The patrol car that brought them has done its work.
export function handOver(w, p) {
  const { unit, cop } = p.arrest ?? {};
  w.cars = w.cars.filter((c) => c.id !== unit);
  w.people = w.people.filter((n) => n.id !== cop || !n.unit);
  release(w, p);
}
export function release(w, p) {
  for (const n of w.people)
    if (n.escort === p.id) {
      delete n.escort;
      delete n.task;
    }
}
// Everything left over from a save or somebody who left.
export function restoreOfficers(w) {
  const known = new Set(w.cars.map((c) => c.id));
  w.people = w.people.filter((n) => !n.unit || known.has(n.unit));
  for (const n of w.people) {
    if (n.duty && !w.players[n.duty]?.online) delete n.duty;
    if (n.officer && n.unit === undefined && !n.duty) holster(n);
  }
}
