// How the officers follow somebody indoors and up to the roofs: which building
// a person is in, where its door or its ladder is, and the way there on foot,
// through doors, up the stairs, by lift and hand over hand. No Three.js here.
import { addresses, liftPose, local, visit, visitPose, visitStep, wayAcross } from './addresses.js';
import { run, turn } from './alarm.js';
import { clearStep, halfWidth, radius, walk } from './contacts.js';
import { atHouse, doorstepOf, houseStep, nearbyDoor } from './house-plan.js';
import { inLeaf, leafNear, toggleLeaf } from './places.js';
import { buildingsBy, climbStep, crown, ladderBy, ladderKey, roofUnder, startClimb, upHigh } from './roofs.js';
import { deck, landing, skyRideTime } from './sky-tower.js';
import { deckStep, dist, elevated, floor, height, houseAt, solid } from './world.js';

const { abs, atan2, cos, hypot, max, min, sin } = Math;
const tick = 1 / 30;

// The building somebody is in or on: { room }, { house }, { roof } or nothing.
const roofOf = (o) =>
  (upHigh(o) || o.climb) &&
  (o.climb ? ladderBy(o.climb.on)?.b : buildingsBy(o.x, o.z).find((b) => (b.style !== 'house' || o.y > b.y + 5) && crown(b).shapes.some((s) => s.out(o.x, o.z) < 0.35 && s.top(o.x, o.z) > o.y - 3)));
export function placeOf(o) {
  const room = visit(o.floor);
  if (room) return { room: room.a, level: room.level };
  if (atHouse(o)) return { house: houseAt(o.x, o.z, 2, 3) };
  const roof = !o.drone && roofOf(o);
  if (roof && crown(roof).ladders.length) return { roof };
  // Among the buildings of a resort, where no car gets
  const garden = o.floor === 'G' && !o.drone && mains.find((m) => dist(m, o) < 90 && inGarden(m, o));
  return garden ? { garden } : {};
}
export const sheltered = (o) => {
  const { room, house, roof, garden } = placeOf(o);
  return !!(room || house || roof || garden);
};
const ground = (x, z) => ({ x, z, y: height(x, z), floor: 'G' });
// The main building of a resort stands between the road and the garden, and the
// others open to the garden. Its two doors are the way from one to the other.
const mains = addresses.filter((a) => a.rear);
const mainOf = (a) => a.type === 'resort' && mains.find((m) => m.b.resort === a.b.resort);
const depth = (m) => visit(`I:${m.id}:0`).depth;
const behind = (m, q) => local(m, q.x, q.z).z < -depth(m);
const inGarden = (m, q) => { const { x, z } = local(m, q.x, q.z); return abs(x) < 45 && z > 0 && z < 75; };
// The door by which to get into or out of a building, coming from or going to `q`
function doorway(a, q) {
  const main = mainOf(a);
  if (!main) return a;
  return behind(main, q) ? main.rear : a;
}
// Where to stand outside to follow them: the front door or the ladder.
export function doorstep(o) {
  const { room, house, roof, garden } = placeOf(o);
  if (garden) return visitPose(garden.rear, -1);
  if (room) return visitPose(mainOf(room)?.rear ?? room, -1);
  if (house) {
    const { x, z } = doorstepOf(house);
    return ground(x, z);
  }
  if (roof?.sky) return landing(0);
  if (roof) {
    const [l] = crown(roof).ladders;
    return ground(l.x + l.nx * 0.5, l.z + l.nz * 0.5);
  }
}

// ------------------------------------------------------------- The way there
const most = 5000;
// A* over the same steps that a walker can take, so stairs, doors and furniture
// need no plan of their own. Doors count as open: the police opens them. Down a
// street the cells are larger, with a look at what is halfway.
function search(step, from, to, cell) {
  const wide = cell > 0.5, greed = wide ? 1.25 : 1;
  const start = { x: from.x, z: from.z, y: from.y, floor: from.floor, g: 0 };
  const ahead = (q) => hypot(q.x - to.x, q.z - to.z) + 2.4 * abs(q.y - to.y);
  const key = (i, j, y) => (i + 200) * 1000 + j + 200 + Math.round(y / 1.4 + 300) * 1e6;
  const known = new Map(), heap = [];
  const push = (n) => {
    let i = heap.push(n) - 1;
    while (i && heap[(i - 1) >> 1].f > n.f) (heap[i] = heap[(i - 1) >> 1]), (i = (i - 1) >> 1);
    heap[i] = n;
  };
  const pull = () => {
    const first = heap[0], last = heap.pop();
    if (!heap.length) return first;
    let i = 0;
    for (;;) {
      let k = 2 * i + 1;
      if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++;
      if (k >= heap.length || heap[k].f >= last.f) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = last;
    return first;
  };
  Object.assign(start, { i: 0, j: 0, f: greed * ahead(start) });
  known.set(key(0, 0, start.y), start);
  push(start);
  let best = start, least = ahead(start);
  for (let n = 0; heap.length && n < most; n++) {
    const q = pull();
    if (q.done) continue;
    q.done = true;
    const left = ahead(q);
    if (left < least) (least = left), (best = q);
    if (left < cell * 1.2) break;
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const i = q.i + di, j = q.j + dj, x = from.x + i * cell, z = from.z + j * cell;
        const f = step(q, x, z);
        if (!f || abs(f.y - q.y) > 0.7 || (wide && !step(q, (q.x + x) / 2, (q.z + z) / 2))) continue;
        const k = key(i, j, f.y), g = q.g + cell * (di && dj ? 1.415 : 1) + 0.6 * abs(f.y - q.y), old = known.get(k);
        if (old && old.g <= g) continue;
        const next = { x, z, y: f.y, floor: f.id, g, i, j, prev: q };
        next.f = g + greed * ahead(next);
        known.set(k, next);
        push(next);
      }
  }
  const way = [];
  way.short = least > 2.5;
  for (let q = best; q.prev; q = q.prev) way.unshift(q);
  return way;
}
const indoorStep = (q, x, z) => {
  const room = visit(q.floor);
  return room && visitStep(room, q, x, z, radius);
};
function outdoorStep(w, from) {
  const cars = w.cars.filter((c) => abs(c.y - from.y) < 2 && abs(c.v || 0) < 1 && dist(c, from) < 60);
  return (q, x, z) => {
    const house = w.houseInteriors && houseAt(x, z, radius, q.floor === 'H1' ? 2 : radius);
    if (house) return houseStep(house, q, x, z, radius, ~0);
    const up = deckStep({ y: from.y, ...q }, x, z);
    if (!up && elevated(q.floor)) return;
    const f = up ?? floor(q, x, z, false);
    if (!f || (!elevated(f.id) && solid(x, z, radius, false, 'kerb'))) return;
    for (const c of cars) {
      const dx = x - c.x, dz = z - c.z, u = dx * cos(c.a) + dz * sin(c.a), v = dz * cos(c.a) - dx * sin(c.a);
      if (abs(u) < 2.7 && abs(v) < halfWidth(c) + radius) return;
    }
    return f;
  };
}

// The plan of each officer. It is made again and never saved or sent.
const plans = new WeakMap();
// How far along the way somebody can go in a straight line.
function reachable(step, o, way) {
  for (let k = min(5, way.length - 1); k > 0; k--) {
    const to = way[k], n = Math.ceil(dist(o, to) / 0.2);
    let q = o, i = 1;
    for (; i <= n; i++) {
      const x = o.x + ((to.x - o.x) * i) / n, z = o.z + ((to.z - o.z) * i) / n, f = step(q, x, z);
      if (!f || abs(f.y - q.y) > 0.4) break;
      q = { x, z, y: f.y, floor: f.id };
    }
    if (i > n && abs(q.y - to.y) < 0.6) return k;
  }
  return 0;
}
function follow(w, o, to, people, speed) {
  const gap = dist(o, to), heading = atan2(to.z - o.z, to.x - o.x), inside = !!visit(o.floor), house = atHouse(o);
  const open = !inside && !house;
  if (gap > 110 && open) return run(w, o, heading, speed, people);
  let plan = plans.get(o);
  const stale = !plan || dist(plan.to, to) > max(1.1, gap * 0.15) || plan.to.floor !== to.floor || abs(plan.to.y - to.y) > 1.2;
  if (!plan || ((stale || plan.stuck > 20) && w.tick - plan.at > (gap > 24 ? 60 : gap > 8 ? 24 : 10))) {
    const step = inside ? indoorStep : outdoorStep(w, o);
    // Close, but behind a long wall: look further around with longer steps.
    const cell = open && (gap > 20 || (plan?.way.short && !(stale && dist(plan.to, to) > 6))) ? 1 : 0.4;
    plans.set(o, (plan = { to: { x: to.x, z: to.z, y: to.y, floor: to.floor }, at: w.tick + (o.id % 5), step, cell, stuck: 0, tries: stale ? 0 : (plan.tries || 0) + 1, way: search(step, o, to, cell) }));
    plan.left = Infinity;
  }
  const { way } = plan;
  while (way.length > 1 && dist(o, way[0]) < 0.12 && abs(o.y - way[0].y) < 0.9) way.shift();
  way.splice(0, reachable(plan.step, o, way));
  // Another try on the open side of whatever is there, or without a plan.
  if (!way.length || w.tick < plan.aside) {
    if (inside || house || w.tick < plan.aside) run(w, o, way.length ? atan2(way[0].z - o.z, way[0].x - o.x) + (o.id % 2 ? 0.8 : -0.8) : heading, speed * 0.7, people, 0.9);
    else run(w, o, heading, speed, people, max(0.7, min(5, gap)));
    return;
  }
  const [aim] = way, { x, z } = o, a = atan2(aim.z - o.z, aim.x - o.x), stride = min(dist(o, aim), speed * tick);
  delete o.stride;
  walk(w, o, cos(a) * stride, sin(a) * stride, people);
  const moved = hypot(o.x - x, o.z - z);
  o.v = moved / tick;
  if (moved > 0.01) turn(o, atan2(o.z - z, o.x - x), 9);
  // Progress is what is left of the way, not every step to and fro.
  const left = way.length * plan.cell + dist(o, aim);
  if (left < plan.left - 0.15) return void ((plan.left = left), (plan.stuck = plan.tries = 0));
  plan.stuck++;
  // A closed door. The police does not knock.
  const near = w.houseInteriors && houseAt(o.x, o.z, 2.8), door = nearbyDoor(near, o);
  if (door && w.houseDoors && !(w.houseDoors[near.lot] & door.bit)) {
    w.houseDoors[near.lot] |= door.bit;
    plan.stuck = 0;
  } else if (inside && w.roomDoors) {
    // Only the one they are walking into
    const room = visit(o.floor), leaf = leafNear(room, { ...o, a }), next = { x: o.x + cos(a) * 0.4, z: o.z + sin(a) * 0.4, y: o.y };
    if (leaf && inLeaf(room, leaf.door, next, radius) && !w.roomDoors[room.floor]?.includes(leaf.index)) {
      toggleLeaf(w, room, leaf.index);
      plan.stuck = 0;
    } else if (plan.stuck > 12 && plan.tries > 1) plan.aside = w.tick + 9;
  } else if (plan.stuck > 12 && plan.tries > 1) plan.aside = w.tick + 9;
}

// Appear at a door or a lift, beside whoever is already there.
function appear(w, o, at, people) {
  for (const [u, v] of [[0, 0], [0.75, 0], [-0.75, 0], [0, 0.75], [0.75, 0.75], [-0.75, 0.75]]) {
    const x = at.x - sin(at.a) * u + cos(at.a) * v, z = at.z + cos(at.a) * u + sin(at.a) * v;
    const f = clearStep(w, { ...o, ...at, x, z }, x, z, people);
    if (!f) continue;
    Object.assign(o, { x, z, y: f.y, floor: f.id, a: at.a, v: 0 });
    plans.delete(o);
    return true;
  }
}
function takeLift(w, o, here, level, people, speed) {
  const doors = liftPose(here.room, here.level, 0, 1.3);
  if (dist(o, doors) > 1) return follow(w, o, doors, people, speed);
  o.v = 0;
  o.liftAt ??= w.tick + 45 + 30 * abs(level - here.level);
  if (w.tick >= o.liftAt && appear(w, o, liftPose(here.room, level, 0, 1.3), people)) delete o.liftAt;
}
function onto(w, o, ladder, down, people, speed) {
  const at = down ? ladder.land : ladder, y = down ? ladder.top : ladder.foot;
  if (dist(o, at) > 0.75 || abs(o.y - y) > 1.2) {
    // Up there the way is short and straight.
    if (upHigh(o)) return run(w, o, atan2(at.z - o.z, at.x - o.x), min(speed, 3), people, min(2, dist(o, at)));
    return follow(w, o, { x: ladder.x + ladder.nx * 0.2, z: ladder.z + ladder.nz * 0.2, y, floor: 'G' }, people, speed);
  }
  o.v = 0;
  const key = ladderKey(ladder);
  if (people.some((q) => q !== o && q.climb?.on === key && abs(q.y - o.y) < 2.3)) return;
  delete o.stride;
  startClimb(o, { ladder, down });
}
// Hand over hand, until the top or the bottom. Never over somebody's head.
export function climbOn(w, o, people, up = true, hurry = false) {
  const l = ladderBy(o.climb.on);
  let goal = l && (up ? l.land : l);
  // The suspect may stand right at the top. Then the way is beside them.
  if (goal && up && o.climb.over === undefined && l.top - o.y < 1.4 && people.some((q) => !q.officer && dist(q, goal) < 0.66 && abs(q.y - l.top) < 1.6))
    for (const aside of [0.8, -0.8]) {
      const x = l.land.x - l.nz * aside, z = l.land.z + l.nx * aside;
      if (abs(roofUnder(x, z, l.top, 0.4) - l.top) > 0.4 || !clearStep(w, { ...o, ...l.land, y: l.top, floor: 'G' }, x, z, people)) continue;
      o.climb.aside = aside;
      goal = { x, z };
      break;
    }
  const busy = goal && people.some((q) => q !== o && dist(q, goal) < 0.66 && abs(q.y - (up ? l.top : l.foot)) < 1.6);
  const next = people.some((q) => q !== o && q.climb?.on === o.climb.on && (up ? q.y - o.y : o.y - q.y) > 0 && abs(q.y - o.y) < 2.1);
  if (o.climb.over === undefined && !o.climb.down && ((busy && abs(o.y - (up ? l.top : l.foot)) < 1.4) || next)) {
    o.v = 0;
    return;
  }
  const end = climbStep(o, up ? 1 : -1, { hurry }, tick);
  if (!end) return;
  delete o.climb;
  o.v = 0;
  if (end === 'foot') o.y = max(height(o.x, o.z), roofUnder(o.x, o.z, o.y + 0.3, 0.3));
}

// The elevator of the lookout tower, for whoever goes up to it or leaves it.
function takeSky(w, o, stop, people, speed) {
  const door = landing(stop);
  if (dist(o, door) > 1.1) {
    if (!stop) return follow(w, o, door, people, speed);
    // Around the shaft, which stands in the middle
    const a = atan2(o.z - door.z, o.x - door.x - 2.5), away = abs(a) > 2.4 ? undefined : a + (a < 0 ? -0.6 : 0.6);
    const to = away === undefined ? door : { x: door.x + 2.5 + 3.4 * cos(away), z: door.z + 3.4 * sin(away) };
    return run(w, o, atan2(to.z - o.z, to.x - o.x), min(speed, 4), people, max(0.5, min(2, dist(o, to))));
  }
  o.v = 0;
  o.liftAt ??= w.tick + skyRideTime;
  if (w.tick < o.liftAt) return;
  const at = landing(1 - stop);
  for (const v of [0, 0.8, -0.8]) {
    if (people.some((q) => q !== o && abs(q.y - at.y) < 1.5 && hypot(q.x - at.x, q.z - at.z - v) < 0.7)) continue;
    Object.assign(o, at, { z: at.z + v });
    plans.delete(o);
    delete o.liftAt;
    return;
  }
}

// One tick towards somebody or something, wherever it is.
export function goTo(w, o, to, people, speed) {
  const here = placeOf(o), there = placeOf(to);
  if (o.climb) return climbOn(w, o, people, there.roof === here.roof && to.y > o.y - 0.3);
  // Two buildings of a resort, by the corridors that join them upstairs.
  const across = here.room && there.room && there.level && wayAcross(here.room, there.room, there.level);
  if (across) {
    if (here.level !== across.level) return takeLift(w, o, here, across.level, people, speed);
    return follow(w, o, across, people, speed);
  }
  if (here.room && here.room !== there.room) {
    if (here.level > 1 || (here.level && visit(o.floor).lift)) return takeLift(w, o, here, 0, people, speed);
    const way = here.room.rear ? doorway(here.room, to) : here.room, door = visitPose(way, 0);
    if (here.level || dist(o, door) > 1.1) return follow(w, o, door, people, speed);
    return void appear(w, o, visitPose(way, -1), people);
  }
  // Between the street and the lookout there is no ladder.
  if (here.roof?.sky && o.y < deck.top - 1 && o.y > 20 && (!there.roof?.sky || to.y < 20)) return takeSky(w, o, 1, people, speed);
  if (there.roof?.sky && to.y > 20 && !here.roof && !here.room && !here.house) return takeSky(w, o, 0, people, speed);
  if (here.roof && (here.roof !== there.roof || to.y < o.y - 1.6)) {
    const flight = crown(here.roof).ladders.filter((l) => l.top < o.y + 1.2).at(-1);
    if (flight) return onto(w, o, flight, true, people, speed);
  }
  // From the road to the garden of a resort or back, through its lobby
  const lobby = !here.room && !here.house && !there.room && mains.find((m) => (behind(m, o) && dist(m, o) < 90 && inGarden(m, to)) || (inGarden(m, o) && behind(m, to) && dist(m, to) < 140));
  if (lobby || (there.room && here.room !== there.room)) {
    const way = lobby ? (behind(lobby, o) ? lobby.rear : lobby) : doorway(there.room, o), door = visitPose(way, -1);
    if (dist(o, door) > 1.1) return follow(w, o, door, people, speed);
    return void appear(w, o, visitPose(way, 0), people);
  }
  if (there.roof && (here.roof !== there.roof || to.y > o.y + 1.4)) {
    const flight = crown(there.roof).ladders.find((l) => l.top > o.y + 0.9);
    if (flight) return onto(w, o, flight, false, people, speed);
  }
  if (here.roof) return run(w, o, atan2(to.z - o.z, to.x - o.x), min(speed, 4), people, max(0.7, min(3, dist(o, to))));
  if (here.room && abs(here.level - there.level) > 1 && visit(o.floor).lift) return takeLift(w, o, here, there.level, people, speed);
  return follow(w, o, to, people, speed);
}
