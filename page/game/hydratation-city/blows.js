// Fists, feet and the butt of a weapon: how a blow starts, whom it reaches, what a
// guard keeps out and when somebody faints. Nobody dies of any of this. Who reacts and
// how is in brawl.js, and the officers use the same arms from officers.js. Times are
// ticks of the simulation. No Three.js here, the room server runs it too.
import { knockDown, walk } from './contacts.js';
import { wrap } from './alarm.js';
import { dist } from './world.js';

const { abs, atan2, cos, max, min, sin, PI } = Math;

// `at` is the tick of the impact, `lasts` how long the arm or the leg is busy and
// `again` when the next blow can start. `force` is the share of the strength that a
// person loses, `wears` what it takes out of a guard and `push` how far it moves them.
export const blows = {
  punch: { at: 4, lasts: 13, again: 11, reach: 1.32, force: 0.27, wears: 0.2, push: 0.2 },
  kick: { at: 8, lasts: 22, again: 25, reach: 1.52, force: 0.4, wears: 0.6, push: 0.75 },
  butt: { at: 7, lasts: 19, again: 23, reach: 1.28, force: 0.62, wears: 0.7, push: 0.35 },
  grab: { at: 9, lasts: 16, again: 40, reach: 1.25 },
};
export const readyTicks = 60, // before the arms go down again
  outTicks = 240, // a resident or an officer who fainted lies there for eight seconds
  ownOutTicks = 135; // and the player for less than five
const rests = 75, // before the strength begins to come back
  comesBack = 1 / 330, // per tick
  mends = 1 / 150, // a guard
  tough = 0.72, // of a blow is what somebody feels who came to fight, or who is trained for it
  wide = 0.95; // radians to either side

// Players keep theirs in the world, next to the gestures, so everybody in a room sees
// it. Residents and officers carry it along.
const player = (w, who) => w.players[who.id] === who;
export const stanceOf = (w, who) => (player(w, who) ? w.fights?.[who.lot] : who.fight);
export function stance(w, who) {
  if (!player(w, who)) return (who.fight ??= {});
  return ((w.fights ??= {})[who.lot] ??= {});
}
export function relax(w, who) {
  if (player(w, who)) {
    if (w.fights) delete w.fights[who.lot];
  } else delete who.fight;
}
const kept = (value, at, tick, late, rate) => (value ? max(0, value - max(0, tick - at - late) * rate) : 0);
// How much somebody took, from 0 to 1, and how worn their guard is.
export const daze = (w, who) => kept(who.daze, who.dazeAt, w.tick, rests, comesBack);
export const worn = (w, f) => kept(f?.worn, f?.wornAt, w.tick, 20, mends);
export const guarding = (w, who) => {
  const f = stanceOf(w, who);
  return !!f?.guard && worn(w, f) < 1;
};
// In the middle of a blow or behind the guard. The police take it as resistance.
export const resisting = (w, who) => {
  const f = stanceOf(w, who);
  return !!f && ((f.guard && worn(w, f) < 1) || (f.kind !== undefined && w.tick - f.at < 45));
};

export function strike(w, who, kind) {
  const f = stance(w, who), last = blows[f.kind];
  if (last && w.tick - f.at < last.again) return false;
  Object.assign(f, { kind, at: w.tick, side: f.side === 1 ? -1 : 1 });
  delete f.landed;
  delete f.met;
  return true;
}

// Who stands in front, within reach. People on the ground are left alone.
export function facing(w, who, people, reach, sees) {
  let best, least = Infinity;
  for (const o of people) {
    if (o === who || o.fall || o.climb || abs(o.y - who.y) > 1.1) continue;
    const gap = dist(who, o);
    if (gap > reach + 0.6) continue;
    const off = abs(wrap(atan2(o.z - who.z, o.x - who.x) - who.a));
    const score = gap + off * 0.8;
    if (off > wide || score >= least || (sees && !sees(who, o))) continue;
    best = o;
    least = score;
  }
  return best;
}

export function faint(w, o, a, people, by) {
  knockDown(w, { v: 3, a }, o, people);
  if (!o.fall) return;
  Object.assign(o.fall, { out: player(w, o) ? ownOutTicks : outTicks, by: by?.id });
  relax(w, o);
  // They come round with some of it left.
  o.daze = 0.4;
  o.dazeAt = w.tick + o.fall.out;
}

// What a blow does to somebody. `share` is how strong whoever strikes is.
function land(w, who, o, kind, share, people) {
  const spec = blows[kind], a = atan2(o.z - who.z, o.x - who.x), f = stanceOf(w, o);
  const front = abs(wrap(a + PI - o.a)) < 1.35, blocked = front && guarding(w, o);
  let force = spec.force * share * (o.brawl || o.officer ? tough : 1);
  if (blocked) {
    force *= 0.12;
    f.worn = min(1.2, worn(w, f) + spec.wears * max(0.6, share));
    f.wornAt = f.blockAt = w.tick;
  } else {
    o.hitAt = w.tick;
    o.hitFrom = Math.round((a + PI) * 100) / 100;
  }
  o.daze = Math.round(min(1, daze(w, o) + force) * 1000) / 1000;
  o.dazeAt = w.tick;
  const out = o.daze >= 0.995;
  if (out) faint(w, o, a, people, who);
  else if (spec.push) stance(w, o).push = { a: Math.round(a * 100) / 100, left: spec.push * (blocked ? 0.5 : 1) };
  return { target: o, kind, blocked, out };
}

// One tick of whatever somebody is doing with their arms and legs. Returns what the
// blow did at the moment it lands, with `kind` alone when it hits the air.
// `aim` is somebody it is meant for, wherever they stand.
export function swing(w, who, people, { share = 1, sees, aim } = {}) {
  const f = stanceOf(w, who);
  if (!f) return;
  if (who.fall) return void relax(w, who);
  if (f.push) {
    const step = min(f.push.left, 0.075);
    walk(w, who, cos(f.push.a) * step, sin(f.push.a) * step, people);
    f.push.left = Math.round((f.push.left - step) * 1000) / 1000;
    if (f.push.left <= 0) delete f.push;
  }
  const spec = blows[f.kind];
  if (!spec) {
    if (!f.guard && !f.push && !f.holds && !worn(w, f) && !(w.tick - f.blockAt < 20)) relax(w, who);
    return;
  }
  const age = w.tick - f.at;
  // The fists stay up for a moment.
  if (age >= readyTicks) {
    delete f.kind;
    return;
  }
  if (age > spec.at) return;
  const o = aim ? (!aim.fall && dist(who, aim) < spec.reach + 0.5 && abs(aim.y - who.y) < 1.1 ? aim : null) : facing(w, who, people, spec.reach + 0.35, sees);
  if (o) {
    // A little help: turn towards them, and half a step closer.
    const gap = dist(who, o), a = atan2(o.z - who.z, o.x - who.x);
    const most = aim ? 0.3 : 0.09;
    who.a += max(-most, min(most, wrap(a - who.a)));
    if (gap > spec.reach - 0.35) walk(w, who, cos(a) * 0.06, sin(a) * 0.06, people);
  }
  if (age < spec.at) return;
  if (!o || dist(who, o) > spec.reach) return { kind: f.kind };
  f.landed = w.tick;
  f.met = guarding(w, o) ? 'guard' : 'body';
  return f.kind === 'grab' ? { target: o, kind: 'grab', blocked: guarding(w, o) } : land(w, who, o, f.kind, share, people);
}

// How far each part of a blow has got, for the drawing. `bout` is what the simulation
// says: whether the arms are up, the guard, and the blow with its age in ticks.
export function sparring() {
  const smooth = (x) => (x = max(0, min(1, x))) * x * (3 - 2 * x);
  const spar = {
    kind: '', side: 1, ready: 0, guard: 0, punch: 0, kick: 0, butt: 0, grab: 0, back: 0,
    // Returns whether there is anything to draw.
    step(bout, dt) {
      for (const k of ['ready', 'guard']) {
        const aim = +(bout?.[k] ?? 0);
        spar[k] = abs(spar[k] - aim) < 0.004 ? aim : spar[k] + (aim - spar[k]) * (1 - Math.exp(-dt * (aim ? 16 : 6)));
      }
      spar.punch = spar.kick = spar.butt = spar.grab = spar.back = 0;
      spar.kind = bout?.kind ?? '';
      if (spar.kind) {
        const { age, at, lasts } = bout, drawn = at * 0.55;
        // A weapon is always in the right hand.
        spar.side = spar.kind === 'butt' ? 1 : bout.side;
        spar[spar.kind] = age < at ? smooth((age - drawn) / (at - drawn)) : 1 - smooth((age - at - 1.5) / (lasts - at - 1.5));
        spar.back = age < at ? smooth(age / drawn) * (1 - spar[spar.kind]) : 0;
      }
      return !!(spar.ready || spar.guard || spar.kind);
    },
  };
  return spar;
}
