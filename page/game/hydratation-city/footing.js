// What a player on foot, on a skateboard or on inline skates can jump over and
// stand on. A player has a height of their own: whatever is lower than a step
// is floor, whatever is higher is in the way. Residents and vehicles keep using
// the flat rules in contacts.js. No Three.js here, the room server runs it too.
import { benches } from './gestures.js';
import { footing, visit } from './addresses.js';
import { bodyTop, climbable } from './car-tops.js';
import { clearStep, halfLength, halfWidth, occupied, radius, touchesCar } from './contacts.js';
import { isIndoors } from './house-plan.js';
import { visitProps } from './roadside.js';
import { snowGear } from './yuki.js';
import {
  buildings, fixtures, floor, height, houseAt, lowWalls, onMedian, policeStation, solid,
} from './world.js';

// Metres and m/s. A jump on foot rises 1.04 m. A step on the ground climbs
// `climb`; in the air the hands help, so that the roof of a car is in reach.
export const climb = 0.32,
  gravity = 13;
const leaps = { foot: 5.2, roller: 4.95, skate: 4.75 },
  // Half the width of the feet, for standing on an edge.
  sole = 0.2,
  ledge = 0.3,
  haul = 6,
  hands = 0.66,
  // Nobody lets go of the board to climb.
  wheels = 0.38;

export const airborne = (w, p) => w.jumps?.[p.lot];
// Rooms on an older server have no jumps. Snow gear follows the slope.
export const canLeap = (w, p) => !!w.jumps && p.lot !== undefined && !snowGear(w.skating?.[p.lot]);

const reach = (w, p) => (!airborne(w, p) ? climb : w.skating?.[p.lot] ? wheels : hands);
const slab = (x, z, w, d, top, y = height(x, z)) => ({ x, z, w: w / 2, d: d / 2, top: y + top });
const size = 20;
let cells;
// Furniture that never moves, by cells of 20 m. The heights are those of the drawing.
function furniture() {
  cells = new Map();
  const list = [];
  for (const b of lowWalls())
    if (b.type) list.push({ x: b.x, z: b.z, car: b });
    else list.push(slab(b.x, b.z, b.w, b.d, b.low ?? b.h ?? b.cover, b.y));
  for (const [x, z, w, d, h] of fixtures) if (h < 1.5) list.push(slab(x, z, w, d, h));
  // Avenue, bus stops and riverside. Only the direction of the seat differs.
  for (const { x, z, a, seat, places } of benches) {
    const long = places.length > 3 ? 4 : seat > 0.6 ? 2.88 : 2.57, deep = 0.66, along = Math.abs(Math.sin(a)) > 0.5;
    list.push(slab(x, z, along ? long : deep, along ? deep : long, seat));
  }
  for (const x of [-171, -142, -112, -88]) list.push(slab(x, -20, 3.1, 0.65, 0.49));
  list.push(slab(-257.5, -21, 83, 1.15, 0.67));
  for (const b of buildings) for (const o of planters(b)) list.push(slab(o.x, o.z, o.w, o.d, o.h));
  for (const o of list) {
    const w = (o.car ? 2.6 : o.w) + 1, d = (o.car ? 2.6 : o.d) + 1;
    for (let i = Math.floor((o.x - w) / size); i <= Math.floor((o.x + w) / size); i++)
      for (let j = Math.floor((o.z - d) / size); j <= Math.floor((o.z + d) / size); j++) {
        const key = i * 1000 + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(o);
      }
  }
}
// The planters in front of every other shop window of the avenue.
export function planters(b) {
  const { x, z, w, d } = b;
  if (b.style === 'house' || b.kind || !footing(b).retail || (x === policeStation.x && z < 0)) return [];
  const direction = z > 0 ? -1 : 1, front = z + (direction * d) / 2, n = Math.max(1, Math.round(w / 9));
  const list = [];
  for (let i = 1; i < n; i += 2)
    list.push({ x: x - w / 2 + (w / n) * (i + 0.5) - 2, z: front + direction * 0.99, w: 1.64, d: 0.82, h: 0.77 });
  // One of them would stand inside a bench of the avenue.
  return list.filter((o) => !benches.some((b) => Math.abs(b.x - o.x) < 2.2 && Math.abs(b.z - o.z) < 0.8));
}

// Distance from a point to the outline of a box, negative inside it.
function outline(u, v, w, d) {
  const a = Math.abs(u) - w, b = Math.abs(v) - d;
  return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(0, Math.max(a, b));
}
function gap(o, x, z) {
  if (!o.car) return outline(x - o.x, z - o.z, o.w, o.d);
  const c = o.car, cos = Math.cos(c.a), sin = Math.sin(c.a), dx = x - c.x, dz = z - c.z;
  return outline(dx * cos + dz * sin, dz * cos - dx * sin, halfLength(c), halfWidth(c));
}
const topOf = (o, x, z) =>
  o.car ? bodyTop(o.car, (x - o.car.x) * Math.cos(o.car.a) + (z - o.car.z) * Math.sin(o.car.a), halfLength(o.car)) : o.top;

// Calls visit(o) for the low things whose outline is within reach.
function around(w, x, z, y, test) {
  if (!cells) furniture();
  for (const o of cells.get(Math.floor(x / size) * 1000 + Math.floor(z / size)) || [])
    if (gap(o, x, z) < radius) test(o);
  visitProps(x, z, (o) => {
    const high = o.kind === 'timber' ? 1.19 : o.kind === 'rail' ? 0.98 : o.kind === 'bollard' ? 0.88 : 0;
    if (!high || w.broken?.[o.id] || Math.abs(x - o.x) > o.r + (o.dx || 0) + radius || Math.abs(z - o.z) > o.r + (o.dz || 0) + radius) return;
    const box = { x: o.x, z: o.z, w: o.r + (o.dx || 0), d: o.r + (o.dz || 0), top: o.y + high };
    if (gap(box, x, z) < radius) test(box);
  });
  for (const c of w.cars) {
    if (Math.abs(c.x - x) > 5 || Math.abs(c.z - z) > 5 || c.y > y + 1.7) continue;
    const o = { car: c };
    if (gap(o, x, z) < radius) test(o);
  }
}
// The highest thing under the feet, no higher than one step above them.
export function support(w, x, z, y, ground = height(x, z), up = climb) {
  // The planted strip between the lanes of the wide streets is one step high.
  let top = ground + (onMedian(x, z) ? 0.23 : 0);
  around(w, x, z, y, (o) => {
    if (gap(o, x, z) > sole || (o.car && !climbable(o.car))) return;
    const h = topOf(o, x, z);
    // A car that drives off lifts whoever stands on it over the windscreen.
    if (h > top && (h <= y + up || (o.car && y > o.car.y + 0.4))) top = h;
  });
  return top;
}

// Where the feet would be after one step, or nothing if something is in the way.
export function footStep(w, p, x, z, people) {
  const jump = airborne(w, p);
  if (visit(p.floor) || (w.houseInteriors && houseAt(x, z, radius, p.floor === 'H1' ? 2 : radius))) {
    // Rooms have their own floors and furniture. Up in the air the walls stay the same.
    const y = p.y;
    p.y = jump ? jump.base : p.floor === 'G' ? height(p.x, p.z) : y;
    const f = clearStep(w, p, x, z, people);
    p.y = y;
    return f && { ...f, room: true };
  }
  const ground = height(x, z), rise = ground - p.y;
  if (!floor({ floor: 'G', y: ground }, x, z, false) || rise >= 1.4) return;
  // Do not walk off a cliff. Getting down from something tall is fine.
  if (!jump && rise <= -1.4 && p.y - height(p.x, p.z) < 0.05) return;
  if (solid(x, z, radius, false, true)) return;
  if (!w.doors && Math.abs(z + 18) <= 0.36 && Math.abs(x + 128) <= 2) return;
  if (w.aircraft?.some((c) => !c.airborne && touchesCar(c, x, p.y, z))) return;
  const up = reach(w, p);
  let blocked = false;
  around(w, x, z, p.y, (o) => {
    if (blocked || topOf(o, x, z) - up <= p.y) return;
    // Whoever is already touching it, after landing beside it or standing up
    // from a bench, can still step away.
    const before = gap(o, p.x, p.z);
    if (before >= radius || gap(o, x, z) < before - 1e-9) blocked = true;
  });
  if (blocked) return;
  for (const other of people)
    if (other !== p && Math.abs(other.y - p.y) <= 1.55 && occupied(other, (u, v) => Math.hypot(x - u, z - v) < 2 * radius)) return;
  return { id: 'G', y: ground };
}

// Follow the surface after a step: up a kerb, down a slope or off an edge.
export function stand(w, p, f, step) {
  const jump = airborne(w, p);
  if (jump) {
    jump.base = f.y;
    p.y = Math.max(p.y, f.y);
    return;
  }
  if (f.room) {
    p.y = f.y;
    return;
  }
  const top = support(w, p.x, p.z, p.y, f.y);
  if (top > p.y) p.y = Math.max(f.y, Math.min(top, p.y + haul * step));
  else if (p.y - top > ledge) w.jumps[p.lot] = { vy: 0, at: w.tick, base: f.y, edge: true };
  else p.y = top;
}

// One jump per press. Holding the key through a landing does not repeat it.
export function leap(w, p, input) {
  if (!input.jump) return delete p.sprung;
  if (p.sprung || airborne(w, p)) return;
  p.sprung = true;
  const base = isIndoors(p) || inHouse(w, p) ? p.y : height(p.x, p.z);
  w.jumps[p.lot] = { vy: leaps[w.skating?.[p.lot]] ?? leaps.foot, at: w.tick, base };
}
const inHouse = (w, p) => w.houseInteriors && !!houseAt(p.x, p.z, radius);

// Gravity, once per tick and also for whoever stands still.
export function settle(w, p, step) {
  const room = isIndoors(p) || inHouse(w, p);
  if (!airborne(w, p)) {
    if (room) return;
    stand(w, p, { y: height(p.x, p.z) }, step);
  }
  const jump = airborne(w, p);
  if (!jump) return;
  const top = room ? jump.base : support(w, p.x, p.z, p.y, undefined, reach(w, p));
  const y = p.y + (jump.vy - (gravity * step) / 2) * step;
  jump.vy = Math.max(-20, jump.vy - gravity * step);
  if (y > top) {
    p.y = y;
    return;
  }
  // The feet caught an edge above them. Pull up instead of snapping to it.
  p.y = Math.min(top, Math.max(y, p.y + haul * step));
  if (p.y === top && jump.vy <= 0) delete w.jumps[p.lot];
}

// A car, a boat, the hospital or leaving the game end a jump in the air.
export function updateJumps(w, able) {
  for (const lot in w.jumps) {
    const p = Object.values(w.players).find((q) => q.lot === +lot);
    if (p?.online && able(p)) continue;
    if (p && p.floor === 'G' && !p.boat && !p.rescue) p.y = Math.max(height(p.x, p.z), Math.min(p.y, support(w, p.x, p.z, p.y)));
    delete w.jumps[lot];
  }
}
