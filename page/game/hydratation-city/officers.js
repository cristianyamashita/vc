// Police officers on foot. They leave the patrol car when the suspect stops or
// draws a weapon, order them to put it away, return fire, take cover when hurt
// and go after whoever runs. Somebody without a weapon is told to stop, brought
// to the ground when they walk on, and shot at when that did not help either.
// This also plays the arrest: the ground, hands up, handcuffs, the walk to the
// patrol car and the ride. Everything lives in w.people, w.cars and the player,
// so a room sends it like anything else. No Three.js here.
import { clearStep, fallTicks, halfLength, halfWidth, knockDown, walk } from './contacts.js';
import { dice, makeWay, halt, hurt, leaveWalk, remember, retrace, run, turn, wrap } from './alarm.js';
import { menacing } from './drive-by.js';
import { takeWheel } from './drivers.js';
import { drive } from './right-of-way.js';
import { journey } from './rescue.js';
import { climbOn, doorstep, goTo, placeOf, sheltered } from './manhunt.js';
import { relax, resisting } from './blows.js';
import { arms, gripping, handsOnly, letGo, wrestle } from './grapple.js';
import { ladderBy } from './roofs.js';
import { deskOfficers } from './precinct.js';
import { dist, policeStation } from './world.js';

const { abs, atan2, cos, max, min, sin, PI } = Math;
const tick = 1 / 30, second = 30;

export const warningTicks = 75, // to put a weapon away before they shoot
  orderTicks = 75, // on foot in front of an officer who says stop
  tackleTicks = 210, // while they try to bring the suspect down
  lastWarning = 45, // and then before the first shot
  strolling = 2, // m/s. Slower than this counts as standing still
  reach = 2.4; // metres at which an officer holds somebody
const outside = 17, // leave the car this close to the suspect
  sight = 42,
  within = 26, // of an officer who gives an order
  grasp = 1.4, // and of one who throws themselves at the suspect
  sprint = 7.1, // m/s, a little faster than a player who runs
  misses = 2, // attempts to bring them down
  most = 8; // officers on foot at the same time, per suspect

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
const level = (o, p) => o.floor === p.floor && abs(o.y - p.y) < 3;
const forces = (w, p) => w.people.filter((n) => n.duty === p.id);

// The door on the right is the driver's. With a wall there, any other will do.
export function getOut(w, c, people, id) {
  for (const [side, along] of [[1, 0.2], [-1, 0.2], [1, -1.1], [-1, -1.1], [1, 2.2], [-1, 2.2]]) {
    const { x, z } = beside(c, side, along);
    const f = clearStep(w, c, x, z, people);
    if (!f) continue;
    const cop = { id: 20000 + ++w.serial, officer: true, unit: c.id, duty: id, x, z, y: f.y, floor: f.id, a: c.a, v: 0 };
    w.people.push(cop);
    people.push(cop);
    c.cops = max(0, (c.cops ?? 1) - 1);
    c.out = true;
    c.v = 0;
    return cop;
  }
}
// The car waits for whoever is still outside.
function getIn(w, cop, c) {
  w.people = w.people.filter((n) => n !== cop);
  c.cops = (c.cops || 0) + 1;
  if (!w.people.some((n) => n.unit === c.id && !n.fall?.fatal)) delete c.out;
  takeWheel(c);
  delete c.drop;
}
// One tick on the way back to the car. Returns true at the door.
export function returnToCar(w, cop, c, people) {
  holster(cop);
  const door = { ...beside(c, 1, 0.2), y: c.y, floor: c.floor }, left = dist(cop, door);
  if (left < 0.75 && level(cop, c)) return true;
  if (left < 6 && level(cop, c) && !cop.climb) run(w, cop, atan2(door.z - cop.z, door.x - cop.x), hurt(cop) ? 2 : 4.8, people, min(4, left));
  else goTo(w, cop, door, people, hurt(cop) ? 2 : 4.8);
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

// Shot on a ladder.
function drop(cop) {
  const foot = ladderBy(cop.climb.on)?.foot ?? cop.y;
  cop.y = max(foot, cop.y - 9 * tick);
  if (cop.y === foot) delete cop.climb;
}

// ---------------------------------- An unarmed suspect on foot who walks on
// 'stop', 'tackle' and 'fire', one after the other. Only the time they keep
// moving in front of an officer counts, and standing still does not start it
// again. Whoever has not been seen for a while hears the order once more.
function insist(w, p, chase, mine, tools) {
  if (p.weapon || p.boat || p.rescue || carOf(w, p)) return void delete chase.order;
  if (p.fall) return;
  const seen = mine.some((cop) => !cop.fall && dist(cop, p) < within && abs(cop.y - p.y) < 3.5 && tools.inSight(w, cop, p, within));
  if (seen) {
    chase.seenAt = w.tick;
    // Fists up count like walking away.
    if (abs(p.v || 0) >= strolling || resisting(w, p)) {
      chase.defied = (chase.defied || 0) + 1;
      chase.movedAt = w.tick;
    }
  } else if (!(w.tick - chase.seenAt < 20 * second)) {
    for (const key of ['order', 'defied', 'missed', 'fireAt', 'seenAt', 'movedAt']) delete chase[key];
    return;
  }
  // Whoever hits an officer has heard enough.
  const hit = w.tick - chase.struckAt < 30 * second;
  if (hit) chase.defied = max(chase.defied || 0, orderTicks);
  if (chase.hands) {
    // Nobody draws while this can be settled by hand.
    chase.defied = min(chase.defied || 0, orderTicks);
    chase.order = chase.defied < orderTicks ? 'stop' : 'grab';
    return;
  }
  const { defied = 0, missed = 0 } = chase;
  chase.order = defied < orderTicks ? 'stop' : defied < orderTicks + tackleTicks && missed < misses ? 'tackle' : 'fire';
}
// How far somebody is from a person on the ground, from the feet to the head.
export function besideBody(o, p) {
  let least = Infinity;
  for (const d of [0, 0.5, 1, 1.5]) least = min(least, Math.hypot(p.x + cos(p.fall.a) * d - o.x, p.z + sin(p.fall.a) * d - o.z));
  return least;
}
const kneeAt = 1.15;
// An officer beside a suspect who lies on the ground, before they are up again.
export const pinned = (w, p, tools) =>
  !!p.fall && !p.fall.fatal &&
  forces(w, p).some((cop) => !cop.fall && !cop.climb && placeOf(cop).room === placeOf(p).room && abs(cop.y - p.y) < 1.2 && besideBody(cop, p) < kneeAt && tools.inSight(w, cop, p, 4));

// At full speed, straight at them. When that brings an officer no closer, there
// is a fence or a car in between, and then around it.
function rushAt(w, cop, p, gap, heading, people) {
  const speed = hurt(cop) ? 2.4 : sprint;
  const s = cop.rush?.tick >= w.tick - 2 ? cop.rush : (cop.rush = { least: gap, at: w.tick });
  s.tick = w.tick;
  if (gap < s.least - 0.3) Object.assign(s, { least: gap, at: w.tick });
  if (w.tick - s.at > 20) s.around = w.tick + 45;
  if (w.tick < s.around && gap > 1.8) return goTo(w, cop, p, people, speed);
  run(w, cop, heading, speed, people, max(0.6, min(5, gap - 0.8)));
}
// Weapon in hand, a few steps behind them.
function point(w, cop, p, gap, heading, people, empty) {
  if (empty) holster(cop);
  else {
    cop.weapon = 'pistol';
    cop.aim ??= 0;
  }
  delete cop.calm;
  const pace = abs(p.v || 0);
  if (gap > 3.4) return run(w, cop, heading, gap > 9 ? 5.1 : max(1.6, min(5.1, pace * (gap > 5 ? 1.15 : 0.9))), people, max(0.7, min(5, gap - 2.6)));
  halt(cop);
  turn(cop, heading, 7);
}
// Run into them. Whoever walks goes down, and a runner may slip away.
function charge(w, cop, p, chase, gap, heading, people) {
  holster(cop);
  if (gap > grasp) return rushAt(w, cop, p, gap, heading, people);
  cop.lunge = w.tick;
  halt(cop);
  if (abs(p.v || 0) > 4 && dice(cop.id, w.tick % 1013) < 0.4) {
    chase.missed = (chase.missed || 0) + 1;
    cop.fall = { tick: w.tick, a: heading };
    return;
  }
  knockDown(w, { v: 3, a: heading }, p, people);
}
// One shot at the suspect. With something in the way of the bullet, often their
// own car, they take a few steps to the open side.
function shootAt(w, cop, p, c, heading, people, tools) {
  const fired = tools.returnFire(w, cop, p, people, tools.destroy);
  if (!fired) {
    const blocker = c && dist(c, cop) < 5 && !cop.flank ? c : null;
    const side = blocker ? sin(atan2(blocker.z - cop.z, blocker.x - cop.x) - heading) : cop.flank || 1;
    cop.flank = side > 0 ? -1 : 1;
    cop.sidle = w.tick + 14;
  }
  cop.readyAt = w.tick + (fired ? 30 + ((cop.id * 7 + w.tick) % 22) + (cop.damage > 0.45 ? 24 : 0) : 8);
  return fired;
}
// At the legs: whoever is hit falls, and the others hold them there.
function bringDown(w, cop, p, chase, c, gap, heading, people, tools) {
  cop.weapon = 'pistol';
  cop.aim ??= 0;
  delete cop.calm;
  chase.fireAt ??= w.tick;
  // Between two shots they stay on the heels of whoever runs.
  const loading = gap > 7 && abs(p.v || 0) > 4 && w.tick < (cop.readyAt ?? 0) - 9;
  if (gap > 22 || loading) return rushAt(w, cop, p, gap, heading, people);
  if (w.tick < cop.sidle) return run(w, cop, heading + 1.3 * cop.flank, 2.4, people, 1.4);
  halt(cop);
  const ready = turn(cop, heading, 7) || abs(wrap(heading - cop.a)) < 0.2;
  if (!ready || w.tick - chase.fireAt < lastWarning || w.tick < (cop.readyAt ?? 0)) return;
  if (shootAt(w, cop, p, c, heading, people, tools) && p.hitAt === w.tick && !p.fall) knockDown(w, { v: 2, a: heading }, p, people);
}

// `rank` counts the officers from the nearest one, who is `lead` metres away.
function serve(w, cop, p, chase, people, tools, rank, lead) {
  const c = cop.unit && w.cars.find((o) => o.id === cop.unit);
  if (cop.fall) {
    if (cop.climb) drop(cop);
    holster(cop);
    return halt(cop);
  }
  const gap = dist(cop, p), hidden = sheltered(p), theirs = carOf(w, p), heading = atan2(p.z - cop.z, p.x - cop.x);
  const gone = p.boat || p.rescue || p.hospitalUntil || (theirs ? abs(theirs.v) > 3 || !level(cop, p) : gap > (hidden || c?.jam > 24 || cop.climb || sheltered(cop) ? 95 : 40));
  if (c && gone && !c.wreck && c.police === p.id) {
    // Back to the car, and after them.
    cop.late = (cop.late || 0) + 1;
    if (returnToCar(w, cop, c, people) || (cop.late > 9 * second && !sheltered(cop)) || cop.late > 40 * second) getIn(w, cop, c);
    return;
  }
  delete cop.late;
  if (cop.climb) {
    const { roof } = placeOf(cop), up = placeOf(p).roof === roof && p.y > cop.y - 0.3;
    return climbOn(w, cop, people, up);
  }
  if (gone) {
    holster(cop);
    halt(cop);
    return turn(cop, heading);
  }
  // In a building they come in. A roof can also be watched from the street, and
  // whoever is up there first makes room for the next one.
  const where = placeOf(p), range = where.house || where.room ? 8 : where.roof ? 34 : 24;
  const crowded = where.roof && gap > 3 && people.some((q) => q !== cop && q.climb && dist(q, cop) < 2.2);
  const sees = tools.inSight(w, cop, p, sight), armed = !p.fall && (theirs ? theirs.driver === p.id && menacing(w, p) : !!p.weapon);
  if (armed) {
    cop.weapon = 'pistol';
    cop.aim ??= 0;
    const recent = w.tick - max(chase.attackAt ?? -Infinity, chase.firedAt ?? -Infinity) < 6 * second;
    if (sees) cop.warnAt ??= w.tick;
    // Hurt: get behind the car, and shoot from there.
    if (c && !c.wreck && cop.damage > 0.45) {
      const q = cover(c, p), left = dist(cop, q);
      if (left > 0.8 && !(cop.behind > 5 * second)) {
        cop.behind = (cop.behind || 0) + 1;
        return run(w, cop, atan2(q.z - cop.z, q.x - cop.x), 2.5, people, min(3, left));
      }
    } else if (!sees || gap > range || crowded) {
      // Out of sight for a moment, behind a wall or the edge of a roof: wait for
      // them there, and then go and get them.
      cop.hunt = (cop.hunt || 0) + 1;
      if (cop.hunt > (hidden && !sees && cop.warnAt ? 40 : 0)) return goTo(w, cop, p, people, 4.6);
      halt(cop);
      return turn(cop, heading, 7);
    }
    delete cop.hunt;
    // Something is in the way of the bullet, often their own car: a few steps to
    // the open side.
    if (w.tick < cop.sidle) return run(w, cop, heading + 1.3 * cop.flank, 2.4, people, 1.4);
    halt(cop);
    const ready = turn(cop, heading, 7) || abs(wrap(heading - cop.a)) < 0.2;
    if (!sees || !ready || w.tick < (cop.readyAt ?? 0)) return;
    if (!recent && w.tick - cop.warnAt < warningTicks) return;
    return void shootAt(w, cop, p, c, heading, people, tools);
  }
  delete cop.behind;
  delete cop.hunt;
  if (cop.fight) arms(w, cop, p, people, (a, b) => tools.inSight(w, a, b, 4));
  const alongside = !theirs && sees && abs(cop.y - p.y) < 1.5;
  if (alongside && p.fall && !p.fall.fatal) {
    // On them before they get up.
    holster(cop);
    if (besideBody(cop, p) > kneeAt - 0.15) return rushAt(w, cop, p, gap, heading, people);
    halt(cop);
    return turn(cop, heading, 7);
  }
  if (alongside && !p.climb && gap < within && (p.grip?.by === cop.id || (chase.hands && chase.order === 'grab'))) {
    holster(cop);
    return wrestle(w, cop, p, people, rank, rushAt);
  }
  if (alongside && chase.order && !p.fall && !p.climb && gap < within) {
    if (w.tick - chase.movedAt < 15) {
      if (chase.order === 'fire') return bringDown(w, cop, p, chase, c, gap, heading, people, tools);
      if (chase.order === 'tackle' && rank < 2 && !hurt(cop)) return charge(w, cop, p, chase, gap, heading, people);
      return point(w, cop, p, gap, heading, people, chase.hands);
    }
    // They stopped. One officer goes there, and the others cover them.
    if (rank > 0 && lead < 6 && gap < 15 && !(chase.hands && gap > 4)) {
      if (chase.hands) holster(cop);
      else {
        cop.weapon = 'pistol';
        cop.aim ??= 0;
      }
      halt(cop);
      return turn(cop, heading, 7);
    }
  }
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
  // Another floor, another room, or a roof.
  if (!theirs && (!level(cop, p) || (hidden && (!sees || gap > 4)))) return goTo(w, cop, p, people, hurt(cop) ? 1.9 : 4.4);
  if (gap < close || (gap < reach && cop.stride?.blocked)) {
    halt(cop);
    return turn(cop, heading, 7);
  }
  // No closer for a while: a long wall is in between, and there is a way around it.
  if (gap < (cop.least ?? Infinity) - 0.4 || abs(p.v || 0) > 2) Object.assign(cop, { least: gap, leastAt: w.tick });
  if (w.tick - cop.leastAt > 1.5 * second && gap > 2) return goTo(w, cop, p, people, hurt(cop) ? 1.9 : 4.8);
  run(w, cop, heading, hurt(cop) ? 1.9 : gap > 6 || abs(p.v) > 3 ? 5.1 : 2.6, people, max(0.7, min(5, gap - 0.8)));
}

// Called with every pursuit. Returns whether an officer has the suspect in reach.
export function patrol(w, p, chase, units, people, tools) {
  const mine = forces(w, p), door = doorstep(p), nobody = !carOf(w, p), armed = !p.fall && (nobody ? !!p.weapon : menacing(w, p));
  let out = mine.length;
  for (const c of units) {
    if (!(c.cops > 0) || c.down || c.wreck || c.skid || c.v > 1.2 || out >= most) continue;
    // Whoever sat beside a driver who was shot gets out wherever it stopped.
    if (!c.out && c.slain === undefined) {
      const gap = dist(c, p), still = abs(p.v || 0) < 4 || (armed && nobody) || c.drop;
      // A patrol that cannot get any closer by car goes on foot.
      c.jam = c.v < 0.4 && gap < 85 && !carOf(w, p) ? (c.jam || 0) + 1 : 0;
      if (door ? !c.near && dist(c, door) > 45 : !level(c, p) || (p.drone ? gap > 9 : gap > outside + (armed ? 8 : c.drop ? 14 : 0) && c.jam < 40)) continue;
      if (!door && !still && c.jam < 25) continue;
      if (!nobody && gap > (armed ? 22 : 9)) continue;
    } else if (w.tick % 8 || chase.traffic) continue; // the second one, right behind
    const cop = getOut(w, c, people, p.id);
    if (cop) out++;
    if (cop) mine.push(cop);
  }
  // Nobody is brought down over a traffic fine.
  if (chase.traffic) for (const key of ['hands', 'order']) delete chase[key];
  else {
    chase.hands = handsOnly(w, p, chase, mine, units);
    insist(w, p, chase, mine, tools);
  }
  const ranks = mine.filter((cop) => !cop.fall && !cop.climb && !hurt(cop)).sort((a, b) => dist(a, p) - dist(b, p));
  const lead = ranks.length ? dist(ranks[0], p) : Infinity;
  for (const cop of mine) {
    serve(w, cop, p, chase, people, tools, ranks.indexOf(cop) < 0 ? ranks.length : ranks.indexOf(cop), lead);
    if (!cop.unit) remember(cop, cop.beat);
  }
  if (gripping(w, p, mine)) chase.taken = true;
  else delete chase.taken;
  // On a ladder, an officer right below or above holds on to them.
  const held = (cop) => !cop.fall && !!p.climb && dist(cop, p) < 1.1 && abs(cop.y - p.y) < 2.8;
  return mine.some(
    (cop) => held(cop) || !cop.fall && !cop.weapon && !cop.climb && placeOf(cop).room === placeOf(p).room && abs(cop.y - p.y) < 1.5 && dist(cop, p) < reach && tools.inSight(w, cop, p, reach + 1),
  );
}

// The pursuit is over. Officers on a beat walk back to it.
export function dismiss(w, p, keep) {
  letGo(w, p);
  for (const cop of forces(w, p)) {
    relax(w, cop);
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
  const gone = new Set(w.cars.filter((c) => c.police === 'off' && !c.wreck && over(c)).map((c) => c.id));
  if (gone.size) w.cars = w.cars.filter((c) => !gone.has(c.id));
  // Officers whose car is lost find their own way back to the station.
  const stranded = (n) =>
    n.unit && !n.duty && !n.escort && !n.fall && (gone.has(n.unit) || (!w.cars.some((c) => c.id === n.unit && c.police && !c.wreck?.shot) && over(n)));
  const left = w.people.filter(stranded);
  if (!left.length) return;
  w.people = w.people.filter((n) => !left.includes(n));
  if (w.force) w.force.desk = min(deskOfficers, w.force.desk + left.length);
}

// ---------------------------------------------------------------- The arrest
const limits = { floor: fallTicks + 6, hands: 7 * second, cuff: 2.6 * second, walk: 9 * second, board: 4 * second, drive: 8 * second };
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
// Whoever was brought down is held on the ground first. Returns false when no
// officer can get to them.
export function detain(w, p, people, free) {
  const units = w.cars.filter((c) => c.police === p.id && !c.wreck && !c.down && !c.path);
  const nearest = (list) => list.sort((a, b) => dist(a, p) - dist(b, p))[0];
  // An officer who came by car, and one who is already out if possible.
  let cop = nearest(forces(w, p).filter((n) => !n.fall && units.some((c) => c.id === n.unit)));
  const closed = nearest(units.filter((c) => c.cops > 0 && dist(c, p) < 40)), indoors = sheltered(p);
  if (!cop && !closed) return false;
  const fall = p.fall && !p.fall.fatal ? { ...p.fall, tick: max(p.fall.tick, w.tick - 14), out: undefined } : null;
  free(cop ?? closed);
  if (closed && (!cop || (!indoors && (dist(cop, p) > 14 || dist(units.find((c) => c.id === cop.unit), p) > 16))))
    cop = getOut(w, closed, people, p.id) ?? cop;
  if (!cop) return false;
  const c = units.find((o) => o.id === cop.unit);
  dismiss(w, p, cop);
  holster(cop);
  for (const o of w.cars) if (o.police === p.id && o !== c) Object.assign(o, { police: o.down ? 'off' : 'home', v: 0, braking: true, path: undefined, wait: 0 });
  Object.assign(c, { v: 0, braking: true, out: true });
  delete p.pursuit;
  relax(w, p);
  delete cop.duty;
  const stage = fall ? 'floor' : 'hands';
  Object.assign(cop, { escort: p.id, task: stage });
  p.v = 0;
  if (fall) p.fall = fall;
  p.arrest = { at: w.tick, stage, since: w.tick, cop: cop.id, unit: c.id };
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
    if (c.slain !== undefined) {
      // Somebody shot the officer at the wheel. The door is open.
      delete c.prisoner;
      return 'free';
    }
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
  for (const n of w.people) if (n !== cop && n.unit === c.id && !n.fall && !n.duty && s.stage !== 'hands') if (returnToCar(w, n, c, people)) getIn(w, n, c);
  const others = people.filter((q) => q !== p && q !== cop);
  if (s.stage === 'floor') {
    // On one knee beside them, until they may get up.
    halt(p);
    if (!p.fall || age > limits.floor) {
      delete p.fall;
      return void next(w, p, 'hands');
    }
    const { a } = p.fall, side = (cop.z - p.z) * cos(a) - (cop.x - p.x) * sin(a) > 0 ? 1 : -1;
    const at = (across) => ({ x: p.x + cos(a) * 0.8 - sin(a) * across * side, z: p.z + sin(a) * 0.8 + cos(a) * across * side });
    if (towards(w, cop, at(0.62), 3.4, others, 0.15)) turn(cop, atan2(at(0).z - cop.z, at(0).x - cop.x), 8);
    return;
  }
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
  if (s.stage === 'walk' && (s.away ??= sheltered(p) || !level(p, c) || dist(p, c) > 30)) {
    // Down the stairs or across half the street: only the end of it is shown.
    halt(p);
    halt(cop);
    s.cut ??= w.tick + cutTicks;
    if (w.tick < s.cut) return;
    s.side ??= 1;
    for (const [o, along] of [[p, -0.62], [cop, -1.4]]) {
      delete o.climb;
      Object.assign(o, { y: c.y, floor: c.floor });
      const at = [along, along - 0.6, along + 0.6, -2.6, 2.6].flatMap((u) => [beside(c, s.side, u), beside(c, -s.side, u)]);
      if (!at.some((q) => put(w, o, q.x, q.z, people))) Object.assign(o, at[0]);
      o.a = c.a;
    }
    s.away = false;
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
    // The colleague gets in too.
    for (const n of w.people.filter((n) => n.unit === c.id && !n.fall && dist(n, c) < 12)) getIn(w, n, c);
    next(w, p, 'drive');
  }
}
// The patrol car that brought them goes back to its round.
export function handOver(w, p) {
  const c = p.arrest?.unit && w.cars.find((o) => o.id === p.arrest.unit);
  release(w, p);
  if (!c?.police) return;
  if (c.passenger === p.id) delete c.passenger;
  delete c.prisoner;
  Object.assign(c, { police: 'home', v: 0, braking: true, path: undefined, wait: 0 });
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
