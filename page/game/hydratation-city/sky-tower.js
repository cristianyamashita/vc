// The tower on the eastern quay of Central: a small shopping centre around its
// foot, a glass elevator in the middle, the lookout 71 m up, a ladder through a
// hatch to the roof of the lookout and another one up the mast to a fenced
// platform at the tip. Everything is at its real place in the city, on floor `G`,
// so the view from up there is the city itself. Plain data without Three.js or
// world.js, which imports it: the room server runs it too. sky-tower-view.js
// draws all of it from these numbers.
import { doorAt, furnish, shops } from './shops.js';

const { PI, abs, cos, hypot, max, min, sign, sin } = Math;
export const tower = { x: 106, z: -82 };
const { x: X, z: Z } = tower;
export const brand = 'MIRANTE';

// ------------------------------------------------------------------ Heights
export const mallTop = 6, ceiling = 5.6,
  deck = { y: 71, r: 8.5, glass: 8.05, ceiling: 75.5, top: 76 },
  tip = { y: 103.5, r: 2.35, mast: 107 },
  guard = 2; // the fences: nobody gets over two metres
export const column = [{ r: 0.78, from: 76, to: 90 }, { r: 0.25, from: 90, to: tip.mast }];

// --------------------------------------------------------- The ground floor
// From the axis of the tower: u to the east and v to the south. Any further south
// and the garage of the building there would be planned somewhere else.
export const hall = { west: -14, east: 14, north: -17, south: 10.8, arm: 5, gate: 2.5 };
export const centre = { x: X, z: Z + (hall.north + hall.south) / 2, w: hall.east - hall.west, d: hall.south - hall.north };
// Eight legs lean inwards. None stands in the axis of an entrance.
export const legs = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * PI) / 4; return { c: cos(a), s: sin(a) }; });
export const legAt = (y) => 8.1 - (5.2 * y) / 69;
// The shaft of the elevator. Its door looks west, towards the river.
export const shaft = { half: 1.5, wall: 0.1, door: 0.7, height: 2.3 };

const solids = [];
const wall = (u0, u1, v0, v1, h = ceiling, more) =>
  solids.push({ x: X + (u0 + u1) / 2, z: Z + (v0 + v1) / 2, w: u1 - u0, d: v1 - v0, y: 0, cover: h, ...more });
const { west, east, north, south, arm, gate } = hall, t = 0.15;
export const gates = [
  { u: west, v: 0, nx: -1, nz: 0 }, { u: east, v: 0, nx: 1, nz: 0 }, { u: 0, v: north, nx: 0, nz: -1 }, { u: 0, v: south, nx: 0, nz: 1 },
];
for (const s of [-1, 1]) {
  for (const u of [west, east]) s < 0 ? wall(u - t, u + t, north, -gate, ceiling, { h: mallTop }) : wall(u - t, u + t, gate, south, ceiling, { h: mallTop });
  for (const v of [north, south]) s < 0 ? wall(west, -gate, v - t, v + t, ceiling, { h: mallTop }) : wall(gate, east, v - t, v + t, ceiling, { h: mallTop });
}
// Bollards keep the cars out.
for (const { u, v, nx } of gates)
  for (const s of [-0.85, 0.85]) wall(u + (nx ? 0 : s) - 0.12, u + (nx ? 0 : s) + 0.12, v + (nx ? s : 0) - 0.12, v + (nx ? s : 0) + 0.12, 0.9);
for (const { c, s } of legs) wall(8 * c - 0.6, 8 * c + 0.6, 8 * s - 0.6, 8 * s + 0.6);

// The shops: `side` of the hall, where the front is and which way one walks in.
const named = (name) => shops.find((s) => s.name === name);
const store = (id, s, front, back, more) => ({ id, u: (s * (arm + east)) / 2, s, w: east - arm, front, back, door: 0, ...more });
export const stores = [
  store('books', -1, -arm, north, { shop: named('PÁGINA') }),
  store('electronics', 1, -arm, north, { shop: named('VOLT') }),
  store('clothes', -1, arm, south, { name: 'LINHA D\'ÁGUA' }),
  store('food', 1, arm, south, { name: 'PRAÇA', open: true }),
];
for (const o of stores) {
  const { u, s, w, front, back, shop, open } = o, dir = sign(back - front), L = w / 2;
  if (open) continue;
  // The wall to the other arm of the hall
  const side = s * arm;
  wall(side - 0.08, side + 0.08, min(front, back), max(front, back));
  o.door = shop ? doorAt(shop, w) : 0;
  const a = u + o.door - 1.1, b = u + o.door + 1.1;
  if (a > u - L) wall(u - L, a, front - 0.06, front + 0.06);
  if (b < u + L) wall(b, u + L, front - 0.06, front + 0.06);
  if (!shop) continue;
  o.items = furnish(shop.type, w, abs(back - front), shop.flip);
  for (const q of o.items) if (!q.air) wall(u + q.x - q.w / 2, u + q.x + q.w / 2, front + dir * -q.z - q.d / 2, front + dir * -q.z + q.d / 2, q.h);
}
const box = (list, u, v, w, d, h, more) => (list.push({ u, v, w, d, h, ...more }), wall(u - w / 2, u + w / 2, v - d / 2, v + d / 2, h));
// The boutique: rails along the walls, tables in the middle, the counter behind.
export const boutique = { rails: [], tables: [], dolls: [], counter: [] };
for (const v of [6.9, 9.3]) for (const u of [-13.3, -5.75]) box(boutique.rails, u, v, 0.6, 2, 1.5);
box(boutique.tables, -9.5, 7.3, 1.7, 0.9, 0.85);
box(boutique.counter, -9.5, 9.5, 2.6, 0.7, 1.1);
for (const u of [-12.2, -6.8]) box(boutique.dolls, u, 5.75, 0.5, 0.5, 1.8);
// The food court: three counters along the back and tables in front.
export const counters = ['hotdog', 'candy', 'soda'].map((kind, i) => ({ kind, u: 6.7 + i * 2.85, v: 9.5, w: 2.5, d: 0.8 }));
for (const c of counters) wall(c.u - c.w / 2, c.u + c.w / 2, c.v - c.d / 2, c.v + c.d / 2, 1.12);
export const tables = [];
for (const u of [7.2, 11.2]) box(tables, u, 5.9, 0.9, 0.9, 0.76);
export const benches = [], plants = [];
for (const s of [-1, 1]) box(benches, 0 + s * 3.9, -12.4, 0.6, 2.4, 0.46), box(plants, s * 4.2, -15.4, 0.8, 0.8, 1.5), box(plants, s * 4.2, 9.8, 0.8, 0.8, 1.5);

// The shaft at the street: glass on three sides and beside the door.
const { half, door } = shaft, k = shaft.wall / 2;
const shaftWalls = [
  [half - k, half + k, -half, half], [-half, half, -half - k, -half + k], [-half, half, half - k, half + k],
  [-half - k, -half + k, -half, -door], [-half - k, -half + k, door, half],
];
// Everything that is solid at street level. world.js adds it to its walls.
const hallWalls = [...solids];
for (const [a, b, c, d] of shaftWalls) wall(a, b, c, d);
export const towerWalls = solids;
// For the camera: the shaft, the furniture and the legs do not push it around.
const opaque = hallWalls.filter((o) => o.cover === ceiling && max(o.w, o.d) > 1.3);
export const towerHides = (x, y, z, r = 0.17) =>
  y < mallTop && abs(x - centre.x) < centre.w / 2 + 1 && abs(z - centre.z) < centre.d / 2 + 1 && opaque.some((o) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r);

export const inMall = (p) => p.floor === 'G' && p.y < 4.7 && abs(p.x - centre.x) < centre.w / 2 && abs(p.z - centre.z) < centre.d / 2;
export const inBoutique = (p) => inMall(p) && p.x - X < -arm && p.z - Z > arm;
export const courtStall = (p) => (inMall(p) ? counters.find((c) => abs(p.x - X - c.u) < c.w / 2 + 0.1 && c.v - (p.z - Z) > 0 && c.v - (p.z - Z) < 1.9) : undefined);
export const inLookout = (p) => p.floor === 'G' && p.y > deck.y - 0.5 && p.y < deck.ceiling && hypot(p.x - X, p.z - Z) < deck.r;

// ------------------------------------------------------------------ Up there
// Shapes as in roofs.js, but round. `clear` ones are open bars or the glass of the
// shaft: they stop a body, never a shot or the camera.
function ring(r0, r1, from, to, more) {
  const across = (x, z) => hypot(x - X, z - Z);
  return {
    x: X, z: Z, w: r1, d: r1, from, to, top: () => to,
    out: (x, z) => { const d = across(x, z); return max(d - r1, r0 - d); },
    away: (x, z) => { const d = across(x, z) || 1, s = r0 && d < (r0 + r1) / 2 ? -1 : 1; return [(s * (x - X)) / d, (s * (z - Z)) / d]; },
    ...more,
  };
}
function block(u, v, w, d, from, to, more) {
  const x = X + u, z = Z + v;
  return {
    x, z, w, d, from, to, top: () => to,
    out: (a, b) => { const p = abs(a - x) - w, q = abs(b - z) - d; return hypot(max(0, p), max(0, q)) + min(0, max(p, q)); },
    away: (a, b) => (abs(a - x) - w > abs(b - z) - d ? [sign(a - x) || 1, 0] : [0, sign(b - z) || 1]),
    ...more,
  };
}
export const telescopes = Array.from({ length: 6 }, (_, i) => { const a = (i * PI) / 3; return { u: 7.1 * cos(a), v: 7.1 * sin(a), a }; });
export const shapes = [
  block(0, (north + south) / 2, centre.w / 2 + 0.3, centre.d / 2 + 0.3, ceiling, mallTop),
  ring(0, deck.r, 69.6, deck.y),
  ring(deck.glass - 0.05, deck.r, deck.y, deck.ceiling),
  ring(0, deck.r, deck.ceiling, deck.top),
  ring(deck.r - 0.15, deck.r, deck.top, deck.top + guard, { clear: true }),
  ring(0, tip.r, tip.y - 0.2, tip.y),
  ring(tip.r - 0.12, tip.r, tip.y, tip.y + guard, { clear: true }),
  ...column.map((c) => ring(0, c.r, c.from, c.to, { clear: true })),
  ...shaftWalls.map(([a, b, c, d]) => block((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, deck.y, deck.ceiling, { clear: true })),
  ...telescopes.map(({ u, v }) => block(u, v, 0.16, 0.16, deck.y, deck.y + 1.3, { clear: true })),
];
// For drones, aircraft and shots
export function towerAloft(x, y, z, r = 0, shot = false) {
  const d = hypot(x - X, z - Z);
  if (d > 24 || y > tip.mast + r) return false;
  if (!shot && y > mallTop && y < 70 && (d < half + r || legs.some(({ c, s }) => hypot(x - X - legAt(y) * c, z - Z - legAt(y) * s) < 0.55 + r))) return true;
  return shapes.some((s) => !(shot && s.clear) && y > s.from - r && y < s.to + r && s.out(x, z) < r + 1e-9);
}

// Both ladders go straight up. `n` points from the rungs to whoever climbs.
const rungs = (u, n, land, foot, top, held, stage) => ({
  x: X + u + n * 0.3, z: Z, nx: n, nz: 0, rung: { x: X + u, z: Z }, wall: { x: X + held, z: Z }, land: { x: X + land, z: Z }, foot, top, stage,
});
// What roofs.js lists as a building. `lift` is the way up to the first ladder.
export const sky = {
  ...centre, y: 0, sky: true, steel: true, shapes,
  ladders: [rungs(4.8, -1, 5.45, deck.y, deck.top, 4.8, 0), rungs(1.55, 1, 0.85, deck.top, tip.y, 0.6, 1)],
};

// -------------------------------------------------------------- The elevator
// The ride is w.elevators[lot], like those of the buildings, with this id. Stop 0
// is the shopping centre and 1 the lookout. The body really goes up.
export const skyLift = 'sky';
const doors = 24, travel = 270;
export const skyRideTime = 2 * doors + travel;
export const stops = [0, deck.y];
const stopAt = (y) => stops.findIndex((s) => abs(y - s) < 0.6);
export const landing = (stop, v = 0) => ({ x: X - half - 1, z: Z + v, y: stops[stop], floor: 'G', a: PI });
// In the cabin, or at its door
export function atSkyLift(p) {
  if (p.floor !== 'G') return;
  const u = p.x - X, v = p.z - Z, stop = stopAt(p.y);
  return stop >= 0 && abs(v) < (u > -half ? half : 1.3) && u < half && u > -half - 1.7 ? { stop, inside: u > -half } : undefined;
}
// The order that the player can give there: `liftUp` or `liftDown`.
export const skyAction = (w, p) => { const at = w.elevators && !w.elevators[p.lot] && atSkyLift(p); return at ? (at.stop ? 'liftDown' : 'liftUp') : ''; };
const seats = [[0, 0], [0, 0.72], [0, -0.72], [0.75, 0], [0.75, 0.72], [0.75, -0.72], [-0.75, 0.72], [-0.75, -0.72]];
export function takeSkyLift(w, p, people) {
  const { stop } = atSkyLift(p);
  const free = seats.find(([u, v]) => !people.some((q) => q !== p && abs(q.y - p.y) < 1.5 && hypot(q.x - X - u, q.z - Z - v) < 0.66));
  if (!free) return 'elevatorFull';
  // With the river ahead
  Object.assign(p, { x: X + free[0], z: Z + free[1], y: stops[stop], a: PI, v: 0 });
  if (w.jumps) delete w.jumps[p.lot];
  w.elevators[p.lot] = { from: stop, to: 1 - stop, at: w.tick, id: skyLift };
  return 'ok';
}
const smooth = (q) => ((q = max(0, min(1, q))), q * q * (3 - 2 * q));
// How high the cabin is and how far its doors are open, 0 to 1.
export function skyRideState({ from, to, at }, tick) {
  const n = tick - at, gone = smooth((n - doors) / travel);
  return { y: stops[from] + (stops[to] - stops[from]) * gone, doors: n < doors ? 1 - smooth(n / (doors - 4)) : smooth((n - doors - travel) / (doors - 4)), way: sign(to - from) };
}
// Called instead of walking.
export function rideSkyLift(w, p) {
  const ride = w.elevators[p.lot];
  p.v = 0;
  if (!(w.tick >= ride.at) || hypot(p.x - X, p.z - Z) > 2.5) return void delete w.elevators[p.lot];
  p.y = skyRideState(ride, w.tick).y;
  if (w.tick - ride.at < skyRideTime) return;
  p.y = stops[ride.to];
  delete w.elevators[p.lot];
}
// A saved game may have stopped between the two: nobody falls down the shaft.
export const inShaft = (p) => p.floor === 'G' && max(abs(p.x - X), abs(p.z - Z)) < half && p.y > 2 && p.y < deck.y - 0.01;
