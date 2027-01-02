// The tutor, who goes along with the player and shows what there is to do.
// Everything here belongs to this screen only: nothing is added to the world,
// so rooms and saves do not know about it. The recorder gets it apart, see duo.js.
import { liftPose, visit } from './addresses.js';
import { aboard } from './aviation.js';
import { clearStep, radius, walkers } from './contacts.js';
import { occupiedCar, recovering } from './core.js';
import { isHeavy } from './drivetrain.js';
import { elevatorRide } from './elevators.js';
import { gestureOf, onBench } from './gestures.js';
import { boatOf } from './harbor.js';
import { bedOf, restPose, sofaAt } from './house-plan.js';
import { climbOn } from './manhunt.js';
import { ladderBy, startClimb, upHigh } from './roofs.js';
import { poseSample } from './motion.js';
import { tutors } from './partner.js';
import { placeBeside } from './places.js';
import { equipment } from './skating.js';
import { dist, height, houseAt } from './world.js';
import { funRide } from './pier.js';
import { liftRide, snowGear } from './yuki.js';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const wrap = (a) => atan2(sin(a), cos(a));

export { tutors };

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
export const nameOf = (who, lang = globalThis.document?.documentElement.lang) =>
  tutors[who][lang?.split('-')[0]] || tutors[who].name;

// Beside the player in the cabin of the lift. The drawing asks again with the
// smooth position of the cabin, so both move as one.
export const cabinMate = (q) => ({ x: q.x - sin(q.a) * 0.55, z: q.z + cos(q.a) * 0.55, y: q.y, a: q.a });

// What the player sits or lies on: a place of `places.js`, or the sofa and the beds of
// an ordinary house, which only have a kind.
const restOf = (w, p) => (p.rest ? { pose: p.rest.kind, home: true, covered: p.rest.covered } : onBench(w, p) ? gestureOf(w, p) : null);

const trailStep = 0.5, sight = 26;
export function companion(who = 'noa') {
  const tutor = {
    id: 'tutor', x: 0, y: 0, z: 0, a: 0, v: 0, floor: 'G', way: 'away', gear: '', act: null, who, ...tutors[who], side: 1,
    // Seated or lying down next to the player: the pose, the height and the back.
    sits: null,
  };
  let trail = [], stuck = 0, sideAt = 0, idle = 0, came = 0, plan = null, from = null;

  // Unlike the short walking trail, these turns must survive a wait and
  // cannot be skipped just because two landings share the same x and z.
  const route = [];
  let flight;
  function forgetRoute() {
    route.length = 0;
    flight = undefined;
    delete tutor.climb;
  }
  function remember(p, waiting) {
    if (flight && flight.on !== p.climb?.on) {
      const { ladder } = flight;
      flight.up = p.y >= ladder.top - 0.4;
      if (flight.up === flight.down && !(route[0] === flight && tutor.climb)) route.pop();
      flight = undefined;
    }
    if (p.climb) {
      if (!flight) {
        const { on, down = false } = p.climb, ladder = ladderBy(on);
        if (!ladder) return;
        flight = { on, ladder, down, up: !down };
        route.push(flight);
      }
    } else if (waiting || route.length) {
      const last = route.at(-1);
      if (!last || last.ladder || dist(last, p) > trailStep) route.push({ x: p.x, z: p.z });
    }
  }

  function retrace(w, p, people, step) {
    while (route.length) {
      const leg = route[0], { ladder, down } = leg;
      const goal = ladder ? (down ? ladder.land : ladder) : leg;
      const gap = dist(tutor, goal);
      if (tutor.climb || (ladder && gap < 1 && abs(tutor.y - (down ? ladder.top : ladder.foot)) < 1.2)) {
        tutor.act = null;
        tutor.v = 0;
        const up = leg.up;
        const lead = leg === flight ? (p.y - tutor.y) * (up ? 1 : -1) : Infinity;
        if (lead < 2.1) return true;
        if (!tutor.climb) startClimb(tutor, leg);
        // The player can stand still at the foot after sliding back down.
        const others = !up && !p.climb && dist(p, ladder) < 0.66 ? people.filter(q => q !== p) : people;
        climbOn(w, tutor, others, up, lead > 3);
        if (!tutor.climb) {
          route.shift();
          trail = [];
        }
        return true;
      }
      if (!ladder && (gap < 0.35 || (route.length === 1 && gap < 2))) {
        route.shift();
        continue;
      }
      const a = atan2(goal.z - tutor.z, goal.x - tutor.x), stride = min(gap, 5.4 * step);
      const before = { x: tutor.x, z: tutor.z };
      go(w, cos(a) * stride, sin(a) * stride, people);
      tutor.v = dist(tutor, before) / step;
      tutor.a += wrap(a - tutor.a) * 0.4;
      stuck = gap - dist(tutor, goal) < stride * 0.2 ? stuck + 1 : 0;
      if (stuck > 15 && !ladder) route.shift();
      // A changed obstacle can cut off the trail. Resume normal recovery.
      if (stuck > 45 && ladder) forgetRoute();
      return true;
    }
    return false;
  }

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
    const from = { ...p, y: p.floor === 'G' && !upHigh(p) ? height(p.x, p.z) : p.y };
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

  // Down on the place beside the player, doing the same. It says whether there is one.
  function settle(w, p, rest, people, step) {
    const taken = (o) => people.some((q) => dist(q, o) < 0.6 && abs(q.y - (o.y ?? p.y)) < 1.5);
    const key = [p.floor, p.x.toFixed(1), p.z.toFixed(1), rest.pose].join();
    if (plan?.key !== key || (tutor.sits && taken(tutor))) {
      if (tutor.sits) rise(w, p, people);
      plan = { key, at: w.tick, next: 0, blocked: 0, held: 0 };
    }
    if (tutor.sits) {
      // Under the quilt together, and out of it
      if (tutor.sits.quilt) tutor.sits.covered = !!rest.covered;
      return true;
    }
    if ((!plan.spot || taken(plan.spot)) && w.tick >= plan.next) {
      plan.spot = rest.home ? restPose(houseAt(p.x, p.z), p, rest.pose, taken, true) : placeBeside(p, rest, tutor, taken, w.roomDoors, w.houseDoors);
      plan.next = w.tick + 45;
    }
    const { spot } = plan;
    if (!spot) return false;
    // A bed has room along its whole side.
    const along = max(0, min(spot.long ?? 0, (tutor.x - spot.x) * cos(spot.a) + (tutor.z - spot.z) * sin(spot.a)));
    const dx = spot.x + cos(spot.a) * along - tutor.x, dz = spot.z + sin(spot.a) * along - tutor.z, d = hypot(dx, dz);
    const lost = tutor.floor !== p.floor || d > 9 || plan.held > 30 || w.tick - plan.at > 110;
    if (!lost && d > 0.7 && !(plan.blocked > 5 && d < 2.2)) {
      const before = { x: tutor.x, z: tutor.z }, pace = min(3.4, max(1.5, d * 2)) * step;
      go(w, (dx / d) * pace, (dz / d) * pace, people);
      const moved = dist(before, tutor);
      const held = moved < pace * 0.5;
      plan.blocked = held ? plan.blocked + 1 : 0;
      plan.held += +held;
      tutor.v += (moved / step - tutor.v) * 0.35;
      tutor.a += wrap(atan2(dz, dx) - tutor.a) * 0.4;
      return true;
    }
    from = lost ? null : { x: tutor.x, y: tutor.y, z: tutor.z, floor: tutor.floor };
    const { pose, lean, seat, rests, table, bath, quilt } = rest.home ? { ...rest, ...(rest.pose === 'sit' ? sofaAt : bedOf)(houseAt(p.x, p.z), spot) } : spot;
    Object.assign(tutor, { x: spot.x, z: spot.z, y: spot.y ?? p.y, a: spot.a, v: 0, floor: p.floor, act: null, fresh: lost, sits: { pose, lean, seat, rests, table, bath, ...(quilt && { quilt, covered: !!rest.covered }) } });
    return true;
  }
  // Up again, where they came from if that is still free.
  function rise(w, p, people) {
    tutor.sits = plan = null;
    trail = [];
    const f = from && dist(from, p) < 5 && clearStep(w, { ...tutor, ...from }, from.x, from.z, people);
    if (f) put(from.x, from.z, f);
    else if (!appear(w, p, people)) tutor.way = 'away';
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
    step(w, p, step, view = p.a, waiting = false) {
      const way = wayOf(w, p);
      const changed = way !== tutor.way;
      if (changed || way !== 'foot' || p.floor !== 'G' || tutor.floor !== 'G' || w.drill === 'fight') forgetRoute();
      else remember(p, waiting);
      if (waiting) return;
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
      const people = walkers(w), rest = way === 'foot' && restOf(w, p);
      if (route.length && retrace(w, p, people, step)) return;
      if (!rest && way !== 'foot') tutor.sits = plan = null;
      else if (rest ? settle(w, p, rest, people, step) : tutor.sits && rise(w, p, people)) return;
      if (!rest) plan = null;
      if (way === 'lift') {
        Object.assign(tutor, cabinMate(p), { v: 0, floor: p.floor });
        return;
      }
      if (way !== 'foot') {
        Object.assign(tutor, { x: p.x, y: p.y, z: p.z, a: p.a, v: 0, floor: p.floor });
        return;
      }
      if (w.drill === 'fight') {
        const x = p.x + 1.22 * cos(p.a), z = p.z + 1.22 * sin(p.a);
        Object.assign(tutor, { x, z, y: height(x, z), floor: p.floor, a: p.a + PI, v: 0, act: null });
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
      const apart = dist(p, tutor), speed = p.drone || p.rest ? 0 : abs(p.v || 0);
      if (changed || apart > sight || (apart > 7 && tutor.floor !== p.floor) || abs(tutor.y - p.y) > 9 || stuck > 45) {
        if (stuck > 45 && apart < 4 && tutor.floor === p.floor) stuck = 0;
        else if (w.tick - came > 20 || changed) {
          // Called for the first time while the player is already on the rungs.
          const l = p.climb && ladderBy(p.climb.on);
          const origin = l ? { ...p, x: l.x, z: l.z, y: l.foot } : p;
          if (!appear(w, origin, people)) tutor.way = 'away';
          else if (l) remember(p, false);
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
        const free = (q) => clearStep(w, { ...tutor, x: p.x, z: p.z, y: p.floor === 'G' && !upHigh(p) ? height(p.x, p.z) : p.y, floor: p.floor }, q.x, q.z, people);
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
      // Waves back and celebrates along, a moment later.
      const own = gestureOf(w, p), age = own ? w.tick - own.at : 0;
      if (['wave', 'cheer'].includes(own?.kind) && age > 8 && age < 20) tutor.act ??= { kind: own.kind, at: w.tick };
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
