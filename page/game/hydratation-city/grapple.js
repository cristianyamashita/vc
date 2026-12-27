// One or two officers against somebody with empty hands. They do not draw: they get
// hold of the suspect, who can keep them out with the guard, step aside or hit until
// they let go. Held for long enough, it is an arrest. With a third officer there, the
// orders and the weapons of officers.js are back. No Three.js, the room server runs it.
import { dice, halt, hurt, run, turn } from './alarm.js';
import { blows, stance, stanceOf, strike, swing, worn } from './blows.js';
import { walk } from './contacts.js';
import { equipment } from './skating.js';
import { dist } from './world.js';

const { abs, atan2, cos, max, min, sin, PI } = Math;
const second = 30;
export const few = 2, // officers who try it with their hands
  holdTicks = 75, // in the grip of one of them until the handcuffs
  staggerTicks = 50; // that an officer needs after losing the hold
const helped = 0.25, // more, with a colleague at the other arm
  keeps = 0.35, // what one attempt takes out of a guard
  grudge = 20 * second, // after a shot at them
  loosens = { punch: 0.36, kick: 0.56, butt: 1 }, // of the grip
  armsLength = 0.84,
  arrives = 18; // metres at which a car with officers in it counts as being there

// Whether this is still a matter of fists. Everybody on the scene counts, also those
// who are out cold or still in the car.
export function handsOnly(w, p, chase, mine, units) {
  if (p.weapon || p.boat || p.rescue || p.drone || p.climb || equipment(w, p)) return false;
  if (w.cars.some((c) => c.driver === p.id || c.passenger === p.id) || w.tick - chase.attackAt < grudge) return false;
  const seated = units.reduce((n, c) => n + (!c.down && dist(c, p) < arrives ? c.cops || 0 : 0), 0);
  return mine.filter((cop) => !cop.fall?.fatal && dist(cop, p) < 45).length + seated <= few;
}

export function letGo(w, p) {
  const cop = p.grip && w.people.find((n) => n.id === p.grip.by);
  delete p.grip;
  if (cop?.fight) delete cop.fight.holds;
}
// What an officer who reached for the suspect got.
function seize(w, p, cop, blocked) {
  if (blocked) {
    const f = stance(w, p);
    f.worn = min(1.2, worn(w, f) + keeps);
    f.wornAt = f.blockAt = w.tick;
    cop.again = w.tick + 34;
  } else if (!p.grip) {
    p.grip = { by: cop.id, at: w.tick, hold: 0, loose: 0 };
    p.v = 0;
  }
}
// The suspect hit an officer.
export function struggle(w, p, { target: cop, kind, blocked, out }) {
  const g = p.grip;
  if (!g || blocked) return;
  // The colleague at the other arm feels it too.
  g.loose = min(1, g.loose + loosens[kind] * (cop.id === g.by ? 1 : 0.6));
  if (!out && g.loose < 1) return;
  const by = w.people.find((n) => n.id === g.by);
  letGo(w, p);
  if (!by || by.fall) return;
  by.again = w.tick + staggerTicks;
  stance(w, by).push = { a: Math.round(atan2(by.z - p.z, by.x - p.x) * 100) / 100, left: 0.8 };
}
// The arms of an officer, every tick, whatever they are doing.
export function arms(w, cop, p, people, sees) {
  if (!cop.fight) return;
  if (cop.fight.holds && p.grip?.by !== cop.id) delete cop.fight.holds;
  const done = swing(w, cop, people, { aim: p, sees });
  if (done?.target === p && done.kind === 'grab') seize(w, p, cop, done.blocked);
}

// One officer, one tick, close to a suspect who does not do as told.
export function wrestle(w, cop, p, people, rank, rushAt) {
  const gap = dist(cop, p), heading = atan2(p.z - cop.z, p.x - cop.x), f = stanceOf(w, cop), g = p.grip;
  const away = (step) => walk(w, cop, -cos(heading) * step, -sin(heading) * step, people);
  if (g?.by === cop.id) {
    halt(cop);
    turn(cop, heading, 10);
    stance(w, cop).holds = true;
    const off = gap - armsLength;
    if (abs(off) > 0.05) away(max(-0.05, min(0.05, -off)));
    return;
  }
  if (w.tick < cop.again) {
    // Out of breath, with the hands up in case there is more.
    halt(cop);
    turn(cop, heading, 6);
    const s = stance(w, cop);
    if (dice(cop.id, Math.floor(cop.again)) < 0.55) s.guard = true;
    if (gap < 1.7) {
      away(0.035);
      cop.v = 1;
    }
    return;
  }
  if (f?.guard) delete f.guard;
  const reaching = f?.kind === 'grab' && w.tick - f.at <= blows.grab.at, fast = abs(p.v || 0) > 2.6;
  if (g && !reaching) {
    // To the other arm.
    const mate = w.people.find((n) => n.id === g.by), a = mate ? atan2(mate.z - p.z, mate.x - p.x) + (dice(cop.id, 3) < 0.5 ? 2 : -2) : heading + PI;
    const x = p.x + cos(a) * 0.9 - cop.x, z = p.z + sin(a) * 0.9 - cop.z, left = Math.hypot(x, z);
    if (left < 0.25 || gap < 0.8) halt(cop);
    else run(w, cop, atan2(z, x), hurt(cop) ? 1.9 : left > 3 ? 5.1 : 2.6, people, max(0.6, min(4, left)));
    if (gap < 1.6) turn(cop, heading, 9);
    return;
  }
  if (gap < 1.2 + (fast ? 0.15 : 0) && !reaching) strike(w, cop, 'grab');
  if (gap < armsLength + (fast ? 0 : 0.1)) {
    halt(cop);
    return void turn(cop, heading, 10);
  }
  // The second one comes from the side.
  if (rank > 0 && gap < 5 && !fast) return run(w, cop, heading + (cop.id % 2 ? 0.7 : -0.7) * min(1, gap - 0.9), 2.6, people, max(0.6, min(4, gap - 0.8)));
  if (fast || gap > 4) return rushAt(w, cop, p, gap, heading, people);
  run(w, cop, heading, hurt(cop) ? 1.9 : 3.1, people, max(0.6, min(4, gap - 0.7)));
  if (gap < 2.4) turn(cop, heading, 10);
}

// How the grip goes on. Returns true when the suspect is as good as arrested.
export function gripping(w, p, mine) {
  const g = p.grip;
  if (!g) return false;
  const cop = mine.find((n) => n.id === g.by);
  if (!cop || cop.fall || p.fall || p.weapon || dist(cop, p) > 1.8 || abs(cop.y - p.y) > 1.2) {
    letGo(w, p);
    return false;
  }
  const mate = mine.some((n) => n !== cop && !n.fall && !(w.tick < n.again) && dist(n, p) < 1.5);
  g.hold = Math.round(min(1, g.hold + (1 + (mate ? helped : 0)) / holdTicks) * 10000) / 10000;
  // It closes again when nobody pulls.
  g.loose = Math.round(max(0, g.loose - 0.003) * 1000) / 1000;
  p.v = 0;
  return g.hold >= 1;
}
