// The tutor, who goes along with the player and shows what there is to do.
// Everything here belongs to this screen only: nothing is added to the world,
// so rooms, saves and replays do not know about it.
import { liftPose, visit } from './addresses.js';
import { aboard } from './aviation.js';
import { clearStep, radius, walkers } from './contacts.js';
import { occupiedCar, recovering } from './core.js';
import { isHeavy } from './drivetrain.js';
import { elevatorRide } from './elevators.js';
import { gestureOf } from './gestures.js';
import { boatOf } from './harbor.js';
import { poseSample } from './motion.js';
import { equipment } from './skating.js';
import { dist, height } from './world.js';
import { funRide } from './pier.js';
import { liftRide, snowGear } from './yuki.js';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const wrap = (a) => atan2(sin(a), cos(a));

// Two people to choose from. The names appear only here, with their reading in
// Japanese. The look follows the same format as a player's.
const outfit = (top, bottom, shoes) => ({
  top: { style: top, color: '#009c95' },
  bottom: { style: bottom, color: '#334761' },
  backpack: { style: 'sling', color: '#ffc043' },
  shoes: { style: shoes, color: '#ffffff' },
});
export const tutors = {
  noa: { name: 'Noa', ja: 'ノア', hair: { me: 'f3000', style: 'pony', color: '#73402e' }, clothes: outfit('hoodie', 'jeans', 'runner') },
  leo: { name: 'Leo', ja: 'レオ', hair: { me: 'm5010', style: 'curls', color: '#251c1a' }, clothes: outfit('hoodie', 'cargo', 'runner') },
};

// How the tutor goes along: on foot (also on wheels and on snow), in the seat
// beside the player, or out of sight where there is no room for a second one.
export function wayOf(w, p) {
  if (!p.online || p.rescue || p.hospitalUntil || recovering(w, p)) return 'away';
  if (p.boat) {
    const b = boatOf(w, p);
    return b && b.crew.length < (b.jet ? 2 : 4) ? 'boat' : 'away';
  }
  const craft = aboard(w, p);
  if (craft) return craft.crew.length + (craft.ticket ? 1 : 0) < (craft.type === 'plane' ? 3 : 2) ? 'air' : 'away';
  const c = occupiedCar(w, p);
  if (!c) return liftRide(w, p) ? 'lift' : funRide(w, p) ? 'away' : 'foot';
  if (c.type === 'bike') return 'foot';
  if (c.driver !== p.id || c.passenger || c.sinking || c.service === 0 || isHeavy(c)) return 'away';
  return c.type === 'moto' ? 'pillion' : 'car';
}

// The name as it is written in the language of the page.
export const nameOf = (who) => (globalThis.document?.documentElement.lang === 'ja' && tutors[who].ja) || tutors[who].name;

// Beside the player in the cabin of the lift. The drawing asks again with the
// smooth position of the cabin, so both move as one.
export const cabinMate = (q) => ({ x: q.x - sin(q.a) * 0.55, z: q.z + cos(q.a) * 0.55, y: q.y, a: q.a });

const trailStep = 0.5, sight = 26;
export function companion(who = 'noa') {
  const tutor = {
    id: 'tutor', x: 0, y: 0, z: 0, a: 0, v: 0, floor: 'G', way: 'away', gear: '', act: null, who, ...tutors[who], side: 1,
  };
  let trail = [], stuck = 0, sideAt = 0, idle = 0, came = 0;

  const put = (x, z, f) => Object.assign(tutor, { x, z, y: f.y, floor: f.id });
  // One step around walls, vehicles and people. The player counts as one of them.
  function go(w, dx, dz, people) {
    const attempt = (x, z) => {
      const f = clearStep(w, tutor, x, z, people);
      if (f) put(x, z, f);
      return !!f;
    };
    return attempt(tutor.x + dx, tutor.z + dz) ||
      (abs(dx) > 1e-5 && abs(dz) > 1e-5 && (attempt(tutor.x + dx, tutor.z) || attempt(tutor.x, tutor.z + dz)));
  }
  // The nearest free spot to where the tutor should be. `from` is the player.
  function appear(w, p, people) {
    trail = [];
    stuck = 0;
    came = w.tick;
    const from = { ...p, y: p.floor === 'G' ? height(p.x, p.z) : p.y };
    const base = p.a + tutor.side * (tutor.narrow ? 0.72 : PI / 2);
    for (const r of [1.25, 1.7, 0.9, 2.3, 3.1, 4.2, 5.6, 7.5])
      for (const turn of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.5, -2.5, PI]) {
        const x = p.x + r * cos(base + turn), z = p.z + r * sin(base + turn);
        // Without a wall between the two of them.
        let probe = from, f;
        for (let k = 1, n = Math.ceil(r / 0.4); k <= n; k++) {
          const u = p.x + ((x - p.x) * k) / n, v = p.z + ((z - p.z) * k) / n;
          f = clearStep(w, probe, u, v, people.filter((q) => q !== p || r * k > 0.7 * n));
          if (!f) break;
          probe = { ...probe, x: u, z: v, y: f.y, floor: f.id };
        }
        if (!f) continue;
        put(x, z, f);
        tutor.a = atan2(p.z - z, p.x - x);
        tutor.v = 0;
        tutor.fresh = true;
        return true;
      }
    return false;
  }

  Object.assign(tutor, {
    choose(key) {
      Object.assign(tutor, { who: key, ...tutors[key] });
    },
    // A gesture of the tutor's own, such as cheering for something well done.
    play(kind, w) {
      tutor.act = { kind, at: w.tick };
    },
    near: (p) => tutor.way !== 'away' && (tutor.way !== 'foot' || dist(p, tutor) < 9),
    // After each tick of the world. `view` is where the camera looks.
    step(w, p, step, view = p.a) {
      const way = wayOf(w, p);
      const changed = way !== tutor.way;
      // Where the last step ended, to draw the way in between.
      tutor.before = poseSample(tutor);
      tutor.way = way;
      tutor.fresh = false;
      const c = occupiedCar(w, p);
      tutor.car = way === 'car' || way === 'pillion' ? c.id : null;
      const gear = c ? (c.type === 'bike' ? 'roller' : '') : equipment(w, p) || '';
      tutor.gear = way === 'foot' ? gear : '';
      if (tutor.act && w.tick - tutor.act.at > (tutor.act.kind === 'wave' ? 66 : 74)) tutor.act = null;
      if (w.tick < (tutor.act?.at ?? 0)) tutor.act = null;
      if (way === 'lift') {
        Object.assign(tutor, cabinMate(p), { v: 0, floor: p.floor });
        return;
      }
      if (way !== 'foot') {
        Object.assign(tutor, { x: p.x, y: p.y, z: p.z, a: p.a, v: 0, floor: p.floor });
        return;
      }
      const room = visit(p.floor);
      if (elevatorRide(w, p) && room?.lift) {
        const middle = liftPose(room.a, room.level);
        const across = (p.x - middle.x) * -sin(middle.a) + (p.z - middle.z) * cos(middle.a);
        const u = across > 0.05 ? -0.5 : 0.5;
        const spot = { x: middle.x - sin(middle.a) * u, z: middle.z + cos(middle.a) * u };
        Object.assign(tutor, spot, { y: middle.y, a: middle.a, v: 0, floor: p.floor });
        trail = [];
        return;
      }
      const people = walkers(w);
      const apart = dist(p, tutor), speed = p.drone || p.rest ? 0 : abs(p.v || 0);
      if (changed || apart > sight || (apart > 7 && tutor.floor !== p.floor) || abs(tutor.y - p.y) > 9 || stuck > 45) {
        if (stuck > 45 && apart < 4 && tutor.floor === p.floor) stuck = 0;
        else if (w.tick - came > 20 || changed) {
          if (!appear(w, p, people)) tutor.way = 'away';
          return;
        }
      }
      // The way the player came. It leads through doors and up the stairs.
      const last = trail.at(-1);
      if (!last || dist(last, p) > trailStep || last.floor !== p.floor) trail.push({ x: p.x, z: p.z, floor: p.floor });
      if (trail.length > 90) trail.shift();

      const wheels = !!gear, wide = wheels ? 1.75 : tutor.narrow ? 0.95 : 1.25;
      const ahead = { x: cos(p.a), z: sin(p.a) };
      // An upright phone sees little to the sides: walk a step ahead there.
      const lead = tutor.narrow && !wheels ? 1.1 : 0;
      const beside = (side, behind, back = behind - lead) => ({ x: p.x - ahead.z * wide * side - ahead.x * back, z: p.z + ahead.x * wide * side - ahead.z * back });
      if (p.weapon) tutor.side = -1;
      let want = null, chase = 0;
      if (speed > 0.25) {
        idle = 0;
        const back = wheels ? 0.9 : 0.15;
        let spot = beside(tutor.side, back);
        const free = (q) => clearStep(w, { ...tutor, x: p.x, z: p.z, y: p.floor === 'G' ? height(p.x, p.z) : p.y, floor: p.floor }, q.x, q.z, people);
        if (!free(spot)) {
          const other = beside(-tutor.side, back);
          if (!p.weapon && w.tick - sideAt > 30 && free(other)) {
            tutor.side *= -1;
            sideAt = w.tick;
            spot = other;
          } else spot = null;
        }
        if (spot && apart < 6 && tutor.floor === p.floor) {
          want = spot;
          chase = speed;
        }
      } else if (++idle < 20 && apart > 2.2) want = beside(tutor.side, 0.1);
      else if (apart > 2.6) want = beside(tutor.side, 0.1);
      else if (apart < 0.75) want = beside(tutor.side, 0);
      else {
        // Do not stand between the camera and the player.
        const behind = wrap(atan2(tutor.z - p.z, tutor.x - p.x) - view - PI);
        if (abs(behind) < 0.62 && idle > 12) want = beside(tutor.side, -0.35);
      }
      const top = max(4.4, speed * 1.35 + 1.6);
      let vx = 0, vz = 0;
      if (want) {
        const dx = want.x - tutor.x, dz = want.z - tutor.z, d = hypot(dx, dz);
        if (d > 0.16 || chase) {
          // Keep pace with the player and close the gap at the same time.
          const pull = min(d * 2.4, top);
          const k = d > 1e-6 ? pull / d : 0;
          vx = dx * k + (chase ? cos(p.a) * speed * Math.sign(p.v || 1) : 0);
          vz = dz * k + (chase ? sin(p.a) * speed * Math.sign(p.v || 1) : 0);
        }
      } else if (apart > (speed > 0.25 ? 1.35 : 2.6) || tutor.floor !== p.floor) {
        [vx, vz] = follow(p, top);
      }
      const pace = hypot(vx, vz);
      if (pace > top) [vx, vz] = [(vx * top) / pace, (vz * top) / pace];
      const before = { x: tutor.x, z: tutor.z }, meant = min(pace, top) * step;
      let moved = 0;
      if (meant > 0.004) {
        // Fast on wheels and on snow: never skip over a wall.
        const n = Math.ceil(meant / 0.3);
        for (let i = 0; i < n; i++) if (!go(w, (vx * step) / n, (vz * step) / n, people)) break;
        moved = dist(before, tutor);
        if (moved < meant * 0.35 && want) {
          const [tx, tz] = follow(p, top);
          go(w, tx * step, tz * step, people);
          moved = dist(before, tutor);
        }
      }
      stuck = moved < meant * 0.3 && meant > 0.02 ? stuck + 1 : max(0, stuck - 3);
      tutor.v += (moved / step - tutor.v) * 0.35;
      if (tutor.v < 0.05) tutor.v = 0;
      if (moved > 0.012) tutor.a += wrap(atan2(tutor.z - before.z, tutor.x - before.x) - tutor.a) * 0.4;
      else if (dist(p, tutor) < 6) {
        const turn = wrap(atan2(p.z - tutor.z, p.x - tutor.x) - tutor.a);
        // Side by side they look the same way. Standing still they talk.
        if (speed < 0.25 && abs(turn) > 0.25) tutor.a += turn * 0.12;
      }
      if (gestureOf(w, p)?.kind === 'dance' && moved < 0.01) tutor.act ??= { kind: 'dance', at: w.tick };
      else if (tutor.act?.kind === 'dance') tutor.act = null;
    },
  });
  // Along the player's own path, from the point nearest to the tutor.
  function follow(p, top) {
    let best = -1, reach = Infinity;
    trail.forEach((q, i) => {
      const d = q.floor === tutor.floor ? dist(q, tutor) : Infinity;
      if (d <= reach) [best, reach] = [i, d];
    });
    const aim = trail[min(trail.length - 1, best + 2)] ?? p;
    const dx = aim.x - tutor.x, dz = aim.z - tutor.z, d = hypot(dx, dz);
    if (d < 0.05 || dist(aim, p) < 2 * radius) return [0, 0];
    const pace = min(top, max(1.4, dist(p, tutor) * 1.9));
    return [(dx / d) * pace, (dz / d) * pace];
  }
  return tutor;
}
