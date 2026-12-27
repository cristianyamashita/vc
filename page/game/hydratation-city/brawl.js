// Fights in the street. The player hits with the fists, the feet or the butt of the
// weapon in the hand. Most people run away from that, some hit back and somebody who
// saw it may call the police. Nobody dies: whoever has had enough faints for a few
// seconds. The blows themselves are in blows.js. No Three.js, the room server runs it.
import { blows, daze, facing, relax, resisting, stance, stanceOf, strike, swing } from './blows.js';
import { dice, halt, leaveWalk, remember, run, startle, turn } from './alarm.js';
import { bail, charge } from './billing.js';
import { walk } from './contacts.js';
import { letGo, struggle } from './grapple.js';
import { answer } from './officers.js';
import { enlist, maxPatrols, report } from './police.js';
import { dist } from './world.js';
import { inSight } from './weapons.js';

const { abs, atan2, cos, floor, max, sin, PI } = Math;
const second = 30;
const fighters = 0.32, // of the residents hit back
  theirs = 0.42, // how strong they are next to the player
  callers = 0.4, // of those who saw it get their phone out
  callTicks = 4.5 * second,
  hears = 15, // metres at which somebody notices a fight
  watched = 28; // and an officer sees one
const sees = (w) => (a, b) => inSight(w, a, b, 6);

// Somebody without a walk of their own, a target of a mission or a guest does not fight.
const mayFight = (o) => !o.officer && !o.guest && !o.contract && !o.board && o.id !== 0 && o.route !== 'bar' && o.route !== 'skater';
export const hitsBack = (o) => mayFight(o) && dice(o.id, 11) < fighters;

// What the player asks for this tick: `hit` 1 for the hand, 2 for the foot.
function act(w, p, input) {
  const hit = input.hit === 1 ? (p.weapon ? 'butt' : 'punch') : input.hit === 2 ? 'kick' : '';
  if (!hit && !input.guard && !stanceOf(w, p)) return;
  const f = stance(w, p);
  if (input.guard) f.guard = true;
  else delete f.guard;
  if (!hit || !strike(w, p, hit)) return;
  delete p.toastUntil;
  // Nobody shoots with the weapon turned around.
  if (hit === 'butt') p.readyAt = max(p.readyAt || 0, w.tick + blows.butt.lasts);
}

// Out of the fight and back to the walk, or away from it.
function leave(w, o, run) {
  const { home, trail } = o.brawl, foe = w.players[o.brawl.with];
  delete o.brawl;
  relax(w, o);
  startle(w, o, foe ?? o, 0);
  Object.assign(o.panic, { home, trail });
  if (run) {
    o.beaten = w.tick + 60 * second;
    if (o.panic.stage === 'duck') o.panic.stage = 'run';
  } else Object.assign(o.panic, { stage: 'watch', at: w.tick, rest: w.tick + 2 * second, until: w.tick + 2 * second });
}
function join(w, o, p) {
  const way = o.panic?.trail ? { home: o.panic.home, trail: o.panic.trail } : leaveWalk(o);
  delete o.panic;
  delete o.fear;
  delete o.phoning;
  o.brawl = { with: p.id, since: w.tick, until: w.tick + 25 * second, next: w.tick + 12 + floor(10 * dice(o.id, w.tick % 991)), ...way };
}

// Whoever is close steps back and looks on, and one of them may call the police.
function witnesses(w, p, o, people) {
  const crowd = people.filter((n) => n !== o && n !== p && w.players[n.id] !== n && !n.officer && !n.fall && !n.brawl && !n.guest && abs(n.y - p.y) < 4 && dist(n, p) < hears && inSight(w, n, p, hears));
  for (const n of crowd) if (!n.panic) startle(w, n, p, 0, { far: 8 + 5 * dice(n.id, 4) });
  if (p.pursuit || w.people.some((n) => n.phoning)) return;
  const caller = crowd.find((n) => n.panic && dice(n.id, 17 + (floor(w.tick / 600) % 50)) < callers);
  if (caller) caller.dials = w.tick + 2.5 * second;
}
// Somebody on the phone. Reaching them first ends the call.
export function calling(w, o) {
  if (o.dials !== undefined) {
    if (o.fall || o.brawl) return void delete o.dials;
    if (!o.panic && w.tick > o.dials) delete o.dials;
    if (!(w.tick >= o.dials) || o.panic?.stage !== 'watch') return;
    delete o.dials;
    o.phoning = w.tick;
  }
  if (o.phoning === undefined) return;
  if (o.fall || o.brawl || !(o.panic?.stage === 'watch')) return void delete o.phoning;
  o.panic.rest = max(o.panic.rest, w.tick + second);
  if (w.tick - o.phoning < callTicks) return;
  delete o.phoning;
  const p = Object.values(w.players).filter((q) => q.online && q.brawledAt !== undefined).sort((a, b) => dist(a, o) - dist(b, o))[0];
  if (!p || p.pursuit || w.tick - p.brawledAt > 40 * second || dist(p, o) > 120) return;
  report(w, p, p);
  if (p.pursuit) p.calledAt = w.tick;
}

// An officer who was hit stops asking, and one who faints makes the others hurry.
function assaulted(w, p, done) {
  const { target: o, out } = done, chase = p.pursuit;
  struggle(w, p, done);
  if (!chase) return;
  chase.struckAt = w.tick;
  if (!o.duty && !o.escort) {
    o.duty = p.id;
    const c = o.unit && w.cars.find((q) => q.id === o.unit);
    if (c) enlist(w, c, p);
  }
  if (!out) return;
  chase.want = Math.min(maxPatrols, chase.want + 1);
  chase.radioAt = Math.min(chase.radioAt ?? Infinity, w.tick + 1.5 * second);
}
// The player hit somebody.
function hurtBy(w, p, done, people) {
  const { target: o, out } = done;
  p.brawledAt = w.tick;
  if (w.players[o.id] === o) return;
  // Each person is one case, however many blows it took.
  if (!(w.tick - o.struckAt < 60 * second)) charge(p, 'assault', o.officer ? 280 : bail.assault);
  o.struckAt = w.tick;
  delete o.surrenderUntil;
  const seen = people.some((n) => n.officer && !n.fall && dist(n, p) < watched && inSight(w, n, p, watched));
  if (o.officer || seen) {
    report(w, p, p);
    answer(w, p, p, people, watched);
  }
  if (o.officer) return void assaulted(w, p, done);
  witnesses(w, p, o, people);
  if (out) {
    // They come round and want to be somewhere else.
    const way = o.brawl;
    delete o.brawl;
    startle(w, o, p, o.fall.out);
    if (way) Object.assign(o.panic, { home: way.home, trail: way.trail });
    o.beaten = w.tick + 90 * second;
    if (mayFight(o)) o.panic.stage = 'run';
    if (o.panic.stage !== 'duck' && dice(o.id, 23) < callers) o.dials = w.tick + o.fall.out + 7 * second;
  } else if (o.brawl) {
    if (daze(w, o) > 0.6 && !o.brawl.stays) {
      o.brawl.stays = dice(o.id, w.tick % 983) < 0.6;
      if (!o.brawl.stays) return leave(w, o, true);
    }
    // Hands up for a moment after a blow.
    if (dice(o.id, w.tick % 977) < 0.45) o.brawl.guard = w.tick + 14 + floor(26 * dice(o.id, w.tick % 971));
  } else if (hitsBack(o) && !p.weapon && !(w.tick < o.beaten)) join(w, o, p);
  else {
    startle(w, o, p, 0);
    if (o.panic.stage !== 'duck' && dice(o.id, 23) < callers) o.dials = w.tick + 8 * second;
  }
}

// Called once per tick, after the players moved. `able` tells who has both feet on the
// ground and the hands free.
export function updateBrawls(w, inputs, people, able) {
  const look = sees(w);
  for (const p of Object.values(w.players)) {
    if (!p.online) continue;
    if (p.grip && (!p.pursuit || !able(p))) letGo(w, p);
    if (!able(p)) {
      if (stanceOf(w, p)) relax(w, p);
      continue;
    }
    act(w, p, inputs[p.id] || {});
    // Whoever has hold of them is easy to hit.
    const aim = p.grip && w.people.find((n) => n.id === p.grip.by);
    const done = stanceOf(w, p) && swing(w, p, people, { sees: look, aim });
    if (done?.target) hurtBy(w, p, done, people);
  }
  for (const o of w.people) {
    if (o.dials !== undefined || o.phoning !== undefined) calling(w, o);
    // Officers move their own arms in officers.js.
    if (!o.fight || o.officer) continue;
    const done = swing(w, o, people, { share: theirs, sees: look });
    if (done?.out && o.brawl) o.brawl.until = w.tick + 2 * second;
  }
}

// Called instead of the usual walk while somebody fights back.
export function brawling(w, o, people) {
  const b = o.brawl;
  if (!b) return false;
  if (o.fall) {
    delete o.brawl;
    return false;
  }
  const p = w.players[b.with], gap = p ? dist(o, p) : Infinity;
  if (!p?.online || p.boat || p.rescue || p.hospitalUntil || w.tick > b.until || gap > 16 || abs(p.y - o.y) > 1.6 || !people.includes(p)) {
    leave(w, o);
    return true;
  }
  // Nobody boxes against a weapon that points at them.
  if (p.raised) {
    leave(w, o, true);
    return true;
  }
  remember(o, b);
  const heading = atan2(p.z - o.z, p.x - o.x);
  if (p.fall) {
    halt(o);
    turn(o, heading, 5);
    const f = o.fight;
    if (f) delete f.guard;
    return true;
  }
  const f = stance(w, o);
  if (w.tick < b.guard) f.guard = true;
  else delete f.guard;
  // They see a blow coming now and then.
  const other = stanceOf(w, p);
  if (other?.kind && other.at === w.tick && gap < 1.7 && dice(o.id, w.tick % 967) < 0.25) b.guard = w.tick + 16;
  if (gap > 1.18) {
    run(w, o, heading, gap > 5 ? 4.9 : gap > 2.2 ? 3.3 : 1.7, people, max(0.6, Math.min(4, gap - 0.8)));
    if (gap < 2.4) turn(o, heading, 12);
  } else {
    halt(o);
    turn(o, heading, 9);
    // Half a step back from somebody who is too close.
    if (gap < 0.86) {
      walk(w, o, -cos(heading) * 0.03, -sin(heading) * 0.03, people);
      o.v = 0.9;
    }
  }
  if (gap < 1.4 && w.tick >= b.next && !f.guard) {
    strike(w, o, dice(o.id, w.tick % 953) < 0.72 ? 'punch' : 'kick');
    // Two quick ones now and then.
    b.next = w.tick + (dice(o.id, w.tick % 947) < 0.3 ? 12 : 26 + floor(34 * dice(o.id, w.tick % 941)));
  }
  return true;
}
export { daze, facing, resisting, stanceOf };
