// What a player on foot, on a skateboard or on inline skates can jump over and
// stand on. A player has a height of their own: whatever is lower than a step
// is floor, whatever is higher is in the way. Residents and vehicles keep using
// the flat rules in contacts.js. No Three.js here, the room server runs it too.
import { benches, planters } from './places.js';
export { planters };
import { hedge } from './plazas.js';
import { outside, visit } from './addresses.js';
import { bodyTop, climbable } from './car-tops.js';
import { clearStep, dead, halfLength, halfWidth, occupied, radius, touchesCar } from './contacts.js';
import { balconyLedges, eavesOf, isIndoors, offBalcony, outFront, pastRail, upstairs } from './house-plan.js';
import { planks } from './lake.js';
import { manors } from './manor-plan.js';
import { porches } from './villa-plan.js';
import { shore, villas } from './shore.js';
import { onPier } from './pier.js';
import { visitProps } from './roadside.js';
import { porch } from './towers.js';
import { besideWall, roofBlocks, roofUnder } from './roofs.js';
import { snowGear } from './yuki.js';
import { hop, stoneBy, yardPools } from './yard-pools.js';
import {
  buildings, deckBelow, depthOf, deckStep, deckUnder, elevated, fixtures, floor, groundBelow, height, houseAt, lowWalls, onMedian, solid, solidAloft, wade, waterOver,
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

// Metres above the ground from which the roofs count, and the roof of the
// houses of the players, whose inside has rules of its own.
const overhead = 1.9;
const below = (b, p) => !!b && p.y < eavesOf(b);
// Indoors, or at the door. The ledge around the upper floor is outside.
const inside = (b, p) => below(b, p) && (p.floor !== 'G' || p.y < b.y + 2.6);

export const airborne = (w, p) => w.jumps?.[p.lot];
// Rooms on an older server have no jumps. Snow gear follows the slope.
export const canLeap = (w, p) => !!w.jumps && p.lot !== undefined && !snowGear(w.skating?.[p.lot]);

const reach = (w, p) => (!airborne(w, p) ? climb : w.skating?.[p.lot] ? wheels : hands);
const slab = (x, z, w, d, top, y = height(x, z)) => ({ x, z, w: w / 2, d: d / 2, top: y + top, base: y });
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
  for (const { x, gate } of hedge) if (!gate) list.push(slab(x, -21, 2.06, 1.15, 0.67));
  for (const b of buildings) for (const o of [...planters(b), ...porch(b)]) list.push(slab(o.x, o.z, o.w, o.d, o.h));
  // The decks of the beach houses, with a step on both sides
  for (const b of villas) for (const o of porches(b)) list.push(slab(o.x, o.z, o.w, o.d, o.top, o.y));
  // The stone around the pools of the villas, and its steps
  for (const q of yardPools) for (const o of [...q.sides, ...q.steps]) list.push({ ...slab(o.x, o.z, o.w, o.d, 0, o.top ?? q.top), hop });
  // The base of the villas, up to their verandas and doors
  for (const b of manors) for (const o of b.stones) list.push({ ...slab(o.x, o.z, o.w, o.d, 0, o.top), hop });
  // The piers at the lake. Whoever swims passes below them, but not below the platform.
  for (const o of planks) list.push({ ...slab(o.x, o.z, o.w, o.d, 0, o.top), ...(o.step ? {} : { base: o.top - 0.35 }), hop });
  // The steps to the door of a trailer
  for (const b of buildings) for (const o of b.trailer?.steps ?? []) list.push({ ...slab(o.x, o.z, o.w, o.d, 0, o.top), hop });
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
    // What stands on the pier is above the heads of those who swim below it.
    if (!(o.base > y + 1.9) && gap(o, x, z) < radius) test(o);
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
// From above, the balcony of a house is one more thing to climb over or stand on.
// Down in the garden it is a ceiling, out of reach.
const ledges = new Map();
function aloft(w, x, z, y, test) {
  if (!w.houseInteriors) return;
  // The second one is the house whose carport this is.
  for (const u of [x, x - 13]) {
    const b = houseAt(u, z, 0.7, 2.2);
    // Low enough to pass below it with the head.
    if (!b || y < b.y + 1.65) continue;
    if (!ledges.has(b)) ledges.set(b, balconyLedges(b));
    for (const o of ledges.get(b)) if (gap(o, x, z) < radius) test(o);
  }
}
// The highest thing under the feet, no higher than one step above them.
export function support(w, x, z, y, ground = height(x, z), up = climb) {
  // The planted strip between the lanes of the wide streets is one step high.
  let top = ground + (onMedian(x, z) && ground === height(x, z) ? 0.23 : 0);
  const under = (o) => {
    if (gap(o, x, z) > sole || (o.car && !climbable(o.car))) return;
    const h = topOf(o, x, z);
    // A car that drives off lifts whoever stands on it over the windscreen.
    if (h > top && (h <= y + up || (o.car && y > o.car.y + 0.4))) top = h;
  };
  around(w, x, z, y, under);
  aloft(w, x, z, y, under);
  return y > ground + overhead ? Math.max(top, roofUnder(x, z, y, up, sole)) : top;
}

// Where the feet would be after one step, or nothing if something is in the way.
export function footStep(w, p, x, z, people) {
  const jump = airborne(w, p);
  const high = elevated(p.floor), road = (high || p.floor === 'G') && deckStep(p, x, z);
  if (road && (high || elevated(road.id)) && !w.aircraft?.some((c) => !c.airborne && touchesCar(c, x, p.y, z)))
    return clearOf(w, p, x, z, people) && !(road.id === 'G' && solid(x, z, radius, false, true, w)) ? road : undefined;
  // A jump goes over the rail, and then it is a long way down.
  if (high && (!jump || p.fall || p.y - groundBelow(p) < 0.5)) return;
  const lot = w.houseInteriors && houseAt(x, z, radius, 2), deck = below(lot, p) && lot;
  const over = deck && pastRail(deck, x, z, radius);
  if (deck && !over && outFront(deck, x, z) && p.floor === 'G' && p.y > upstairs(deck) - 0.05) {
    // Back over the rail of the balcony.
    const f = clearStep(w, { ...p, floor: 'H1', y: upstairs(deck) }, x, z, people);
    return f && { ...f, room: true };
  }
  // In the air, the rail is something to climb over like any other.
  const leaving = jump && over && p.floor === 'H1';
  if (!leaving && (visit(p.floor) || (w.houseInteriors && inside(houseAt(x, z, radius, p.floor === 'H1' ? 2 : radius), p)))) {
    // Rooms have their own floors and furniture. Up in the air the walls stay the same.
    const y = p.y;
    p.y = jump ? jump.base : p.floor === 'G' ? height(p.x, p.z) : y;
    const f = clearStep(w, p, x, z, people);
    p.y = y;
    return f && { ...f, room: true };
  }
  // The sea is for feet, not for wheels. Those fall into a pool.
  const wet = w.skating?.[p.lot] && z >= shore ? undefined : wade(p, x, z);
  const ground = wet ?? height(x, z), rise = high ? 0 : ground - p.y;
  if ((wet === undefined && !floor({ floor: 'G', y: ground }, x, z, false)) || rise >= 1.4) return;
  // Do not walk off a cliff. Getting down from something tall is fine.
  if (!jump && rise <= -1.4 && p.y - height(p.x, p.z) < 0.05 && !stoneBy(p.x, p.z)) return;
  const up = reach(w, p);
  if (p.y > ground + overhead) {
    if (solidAloft(x, z, radius, p.y) || roofBlocks(p, x, z, p.y, radius, up)) return;
  } else if (!(wet !== undefined && onPier(x, z)) && solid(x, z, radius, false, true, w)) return;
  if (!w.doors && Math.abs(z + 18) <= 0.36 && Math.abs(x + 128) <= 2) return;
  if (w.aircraft?.some((c) => !c.airborne && touchesCar(c, x, p.y, z))) return;
  return clearOf(w, p, x, z, people) ? { id: 'G', y: ground } : undefined;
}
// Nothing in the way that is too high to step on, and nobody.
function clearOf(w, p, x, z, people) {
  // Out of the water over an edge that is no higher than a hand above it
  const up = Math.max(reach(w, p), depthOf(p) > 0 ? waterOver(p.x, p.z) + 0.1 - p.y : 0);
  let blocked = false;
  const meet = (o) => {
    if (blocked || topOf(o, x, z) - (w.skating?.[p.lot] ? up : Math.max(up, o.hop ?? 0)) <= p.y) return;
    // Whoever is already touching it, after landing beside it or standing up
    // from a bench, can still step away.
    const before = gap(o, p.x, p.z);
    if (before >= radius || gap(o, x, z) < before - 1e-9) blocked = true;
  };
  around(w, x, z, p.y, meet);
  aloft(w, x, z, p.y, meet);
  return !blocked && !people.some(
    (other) => other !== p && !dead(other) && Math.abs(other.y - p.y) <= 1.55 && occupied(other, (u, v) => Math.hypot(x - u, z - v) < 2 * radius),
  );
}

// Follow the surface after a step: up a kerb, down a slope or off an edge.
export function stand(w, p, f, step) {
  const jump = airborne(w, p);
  // Up onto the stone of a villa or its pool one climbs, instead of being there
  // at once.
  const stone = stoneBy(p.x, p.z), least = stone ? p.y : f.y;
  if (jump) {
    jump.base = f.y;
    p.y = Math.max(p.y, least);
    return;
  }
  if (f.room) {
    p.y = f.y;
    return;
  }
  const top = support(w, p.x, p.z, p.y, f.y);
  if (top > p.y) p.y = Math.max(least, Math.min(top, p.y + haul * (stone ? 0.5 : 1) * step));
  else if (p.y - top > ledge) w.jumps[p.lot] = { vy: 0, at: w.tick, base: f.y, edge: true };
  else p.y = top;
}

// One jump per press. Holding the key through a landing does not repeat it.
export function leap(w, p, input) {
  if (!input.jump) return delete p.sprung;
  if (p.sprung || airborne(w, p) || depthOf(p) > 0.9) return;
  p.sprung = true;
  const base = isIndoors(p) || inHouse(w, p) ? p.y : groundBelow(p);
  w.jumps[p.lot] = { vy: leaps[w.skating?.[p.lot]] ?? leaps.foot, at: w.tick, base };
}
// Over the rail of the balcony and down. `over` is the way to go, straight out:
// the player has already decided, so the keys do not matter until the landing,
// and neither does the way they look or aim.
export function vaultRail(w, p) {
  p.sprung = true;
  w.jumps[p.lot] = { vy: 5.8, at: w.tick, base: p.y, over: offBalcony(houseAt(p.x, p.z, 0, 2)) };
}
const inHouse = (w, p) => w.houseInteriors && inside(houseAt(p.x, p.z, radius), p);

// Gravity, once per tick and also for whoever stands still.
export function settle(w, p, step) {
  if (elevated(p.floor) && !deckUnder(p)) p.floor = 'G';
  const room = isIndoors(p) || inHouse(w, p);
  if (!airborne(w, p)) {
    if (room) return;
    stand(w, p, { y: groundBelow(p) }, step);
  }
  const jump = airborne(w, p);
  if (!jump) return;
  // Taken somewhere else in the middle of it, such as by a teleport: no fall there.
  if (Math.hypot(p.x - (jump.x ?? p.x), p.z - (jump.z ?? p.z)) > 3) return void delete w.jumps[p.lot];
  jump.x = p.x;
  jump.z = p.z;
  // Off a roof or over a rail, there may be another road on the way down.
  const road = !room && p.floor === 'G' && deckBelow(p.x, p.z, p.y + 0.05);
  const top = room ? jump.base : support(w, p.x, p.z, p.y, road ? road.y : groundBelow(p), reach(w, p));
  const y = p.y + (jump.vy - (gravity * step) / 2) * step;
  jump.vy = Math.max(-20, jump.vy - gravity * step);
  jump.peak = Math.max(jump.peak ?? p.y, p.y);
  if (!room && p.floor === 'G' && y > height(p.x, p.z) + 0.3) {
    // Down along a wall, not through it.
    const wall = besideWall(p.x, p.z, p.y, radius + 0.02);
    if (wall) {
      const by = Math.min(wall.by, 3 * step);
      p.x += wall.away[0] * by;
      p.z += wall.away[1] * by;
    }
  }
  if (y > top) {
    p.y = y;
    return;
  }
  // The feet caught an edge above them. Pull up instead of snapping to it.
  p.y = Math.min(top, Math.max(y, p.y + haul * step));
  if (p.y !== top || jump.vy > 0) return;
  if (road) p.floor = road.id;
  delete w.jumps[p.lot];
  // How far down it was, for core.js.
  if (jump.peak - top > 4.2 && !(depthOf(p) > 0.9)) p.dropped = jump.peak - top;
}

// A car, a boat, the hospital or leaving the game end a jump in the air.
export function updateJumps(w, able) {
  for (const lot in w.jumps) {
    const p = Object.values(w.players).find((q) => q.lot === +lot);
    if (p?.online && able(p)) continue;
    if (p && (p.floor === 'G' || elevated(p.floor)) && !p.boat && !p.rescue) {
      const ground = groundBelow(p);
      p.y = Math.max(ground, Math.min(p.y, support(w, p.x, p.z, p.y, ground)));
    }
    delete w.jumps[lot];
  }
}
