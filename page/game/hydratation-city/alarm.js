// What people on foot do when they hear a shot: most run away from the noise,
// some get down where they are, and all of them go back to their walk once it
// has been quiet for a while. Whoever was hit limps. The officers use the same
// legs to reach a suspect and to walk back. No Three.js here, the room server
// runs it too.
import { clearStep, fallLasts, walk } from './contacts.js';
import { homeward } from './habits.js';
import { dist } from './world.js';

const { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math;
const tick = 1 / 30, second = 30;
export const wrap = (a) => atan2(sin(a), cos(a));
export const dice = (id, n) => {
  const x = sin(id * 53.3 + n * 91.7 + 3.7) * 43758.5453;
  return x - floor(x);
};
const near = (n) => Math.round(n * 100) / 100;

// How far a shot is heard, in metres.
export const loudness = { pistol: 46, revolver: 54, machineGun: 62, sniper: 78, launcher: 95 };
const safe = 58, // metres from the noise
  watching = 90; // nobody sees somebody return to their street from this far

export const hurt = (p) => p.damage > 0.2 && !p.fall;
// Somebody without a walk to go back to stays where they are.
const settled = (p) => p.id === 0 || p.route === 'bar';
const resident = (w, p) => w.players[p.id] !== p && !p.officer && !p.guard && !p.fall?.fatal;

// The walk to go back to afterwards.
export function leaveWalk(p) {
  const home = homeward(p);
  if (p.habit) delete p.habit;
  return { home, trail: [[near(p.x), near(p.z)]] };
}

// `far` is for something less frightening than a shot: that many metres are enough.
export function startle(w, p, noise, late = 0, { far } = {}) {
  const quiet = w.tick + late + floor((7 + 8 * dice(p.id, 2)) * second);
  const f = p.panic;
  if (f) {
    delete f.calm;
    if (!far) delete f.far;
    Object.assign(f, { x: near(noise.x), z: near(noise.z), until: max(f.until, quiet) });
    if (f.stage === 'back' || f.stage === 'watch') f.stage = 'run';
    return;
  }
  const stays = settled(p) || (!far && !p.contract && !p.board && dice(p.id, w.tick % 997) < 0.2);
  p.panic = {
    x: near(noise.x), z: near(noise.z), stage: stays ? 'duck' : 'run',
    // Everybody takes a moment to understand, and not the same one.
    at: w.tick + late + 3 + floor(dice(p.id, w.tick % 1009) * 14), until: quiet, ...(far && { far: near(far) }), ...leaveWalk(p),
  };
}

export function alarm(w, noise, people, reach) {
  for (const p of people) {
    if (!resident(w, p) || abs(p.y - (noise.y ?? p.y)) > 9 || dist(p, noise) > reach) continue;
    // A skater after a stolen board has other worries.
    if (p.route === 'skater' && !p.board) continue;
    startle(w, p, noise, p.surrenderUntil > w.tick ? p.surrenderUntil - w.tick : p.fall ? fallLasts(p.fall) - (w.tick - p.fall.tick) : 0);
  }
}
export function turn(p, a, rate = 6) {
  const left = wrap(a - p.a);
  p.a = wrap(p.a + max(-rate * tick, min(rate * tick, left)));
  return abs(left) <= rate * tick;
}

const fan = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.75, -1.75, 2.4, -2.4, PI];
// Run towards a heading, around whatever is in the way. `far` is how many
// metres ahead matter: someone about to arrive ignores what is behind.
export function run(w, p, heading, speed, people, far = 5) {
  const s = (p.stride ??= { a: heading, side: dice(p.id, 7) < 0.5 ? 1 : -1 });
  if (s.look === undefined || (w.tick + (floor(p.id) || 0)) % 7 === 0 || s.blocked) {
    const around = people.filter((q) => q !== p && abs(q.x - p.x) < 9 && abs(q.z - p.z) < 9);
    let best = -Infinity;
    for (const turned of fan) {
      const a = heading + turned * s.side, dx = cos(a), dz = sin(a);
      let open = 0, at = p;
      for (let d = 0.6; d <= max(0.6, far); d += 0.6) {
        const x = p.x + dx * d, z = p.z + dz * d, f = clearStep(w, at, x, z, around);
        if (!f || abs(f.y - at.y) > 0.5) break;
        at = { ...p, x, z, y: f.y, floor: f.id };
        open = d;
      }
      const score = open - far * (0.2 * abs(turned) + 0.1 * abs(wrap(a - s.a)));
      if (score > best) {
        best = score;
        s.look = a;
      }
      if (!turned && open >= far - 0.6) break;
    }
    // Keep going around on the same side.
    const chosen = wrap(s.look - heading);
    if (abs(chosen) > 0.2 && abs(chosen) < 3) s.side = chosen > 0 ? 1 : -1;
  }
  s.a = wrap(s.a + max(-9 * tick, min(9 * tick, wrap(s.look - s.a))));
  const { x, z } = p, pace = speed * max(0.25, cos(wrap(s.look - s.a)));
  walk(w, p, cos(s.a) * pace * tick, sin(s.a) * pace * tick, people);
  p.v = hypot(p.x - x, p.z - z) / tick;
  s.blocked = p.v < pace * 0.3;
  turn(p, p.v > 0.3 ? atan2(p.z - z, p.x - x) : s.a, 9);
}
export function halt(p) {
  p.v = 0;
  delete p.stride;
}

// Remember the corners of the way, to walk it back.
export function remember(p, way) {
  const { trail } = way, last = trail.at(-1), gap = hypot(p.x - last[0], p.z - last[1]);
  if (gap < 1.2) return;
  const a = atan2(p.z - last[1], p.x - last[0]);
  way.a ??= a;
  if (abs(wrap(a - way.a)) < 0.12 && gap < 25) return;
  if (trail.length < 30) trail.push([near(p.x), near(p.z)]);
  delete way.a;
}
// Walk the way back. Returns true on arrival.
export function retrace(w, p, way, people, pace = 1.4) {
  const goal = way.trail.at(-1), dx = goal[0] - p.x, dz = goal[1] - p.z, gap = hypot(dx, dz);
  if (gap < (way.trail.length > 1 ? 0.6 : 0.12)) {
    if (way.trail.length > 1) {
      way.trail.pop();
      return false;
    }
    p.v = 0;
    if (!turn(p, way.home, 5)) return false;
    p.a = way.home;
    delete p.stride;
    return true;
  }
  const before = { x: p.x, z: p.z };
  if (gap > 1) run(w, p, atan2(dz, dx), hurt(p) ? 1.1 : pace, people, min(3, gap));
  else {
    turn(p, atan2(dz, dx), 7);
    const step = min(gap, pace * tick);
    walk(w, p, (dx / gap) * step, (dz / gap) * step, people);
    p.v = hypot(p.x - before.x, p.z - before.z) / tick;
  }
  // Somebody parked on it, or it is a long way: not while anybody looks.
  way.lost = hypot(p.x - before.x, p.z - before.z) < 0.01 ? (way.lost || 0) + 1 : way.lost;
  const seen = Object.values(w.players).some((q) => q.online && dist(q, p) < watching);
  if (way.lost > 20 * second || (!seen && way.trail.length)) {
    const [x, z] = way.trail[0], f = clearStep(w, { ...p, x, z }, x, z, people);
    if (f) {
      Object.assign(p, { x, z, y: f.y, floor: f.id, a: way.home, v: 0 });
      delete p.stride;
      return true;
    }
  }
  return false;
}

// Called instead of the usual walk. Returns true while the fright lasts.
// Whoever stands in front of a car that has to leave takes a few steps to the
// side and looks on.
export function makeWay(w, c) {
  for (const p of w.people) {
    if (p.officer || p.panic || p.fall || settled(p) || abs(p.y - c.y) > 1.5) continue;
    const ax = p.x - c.x, az = p.z - c.z;
    const along = ax * cos(c.a) + az * sin(c.a), across = az * cos(c.a) - ax * sin(c.a);
    if (along < -4 || along > 9 || abs(across) > 1.9) continue;
    const side = across || (floor(p.id) % 2 ? 0.1 : -0.1), k = side > 0 ? -1 : 1;
    p.panic = {
      x: near(c.x + along * cos(c.a) - k * sin(c.a)), z: near(c.z + along * sin(c.a) + k * cos(c.a)),
      stage: 'run', calm: true, at: w.tick + 2, until: w.tick + 50, ...leaveWalk(p),
    };
  }
}
export function flee(w, p, people) {
  const f = p.panic;
  if (!f) return false;
  const from = atan2(p.z - f.z, p.x - f.x), gap = hypot(p.x - f.x, p.z - f.z);
  if (f.stage === 'duck') {
    halt(p);
    if (w.tick >= f.at) p.fear = 'duck';
    if (w.tick < f.until) return true;
    delete p.fear;
    // Get up before walking on.
    if (w.tick < f.until + 20) return true;
    if (!settled(p) && !turn(p, f.home, 5)) return true;
    if (!settled(p)) p.a = f.home;
    delete p.panic;
    return settled(p);
  }
  if (w.tick < f.at) {
    // Look where it came from.
    halt(p);
    turn(p, from + PI, 7);
    return true;
  }
  if (f.stage === 'run') {
    if (!f.calm && !f.far) p.fear = 'run';
    if (gap < (f.calm ? 3.4 : f.far ?? safe) && w.tick < f.until) {
      run(w, p, from + 0.5 * (dice(p.id, 5) - 0.5), f.calm ? 1.9 : f.far ? 2.9 : hurt(p) ? 1.75 : p.board ? 6 : 4.3 + 1.2 * dice(p.id, 6), people);
      remember(p, f);
      return true;
    }
    f.stage = 'watch';
    f.rest = w.tick + floor((2 + 3 * dice(p.id, 8)) * second);
    delete p.fear;
  }
  if (f.stage === 'watch') {
    halt(p);
    turn(p, from + PI, 4);
    if (w.tick < max(f.until, f.rest)) return true;
    f.stage = 'back';
  }
  if (!retrace(w, p, f, people)) return true;
  delete p.panic;
  p.nextBreak = w.tick + 25 * second;
  return false;
}
