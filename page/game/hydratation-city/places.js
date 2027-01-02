// Where people can sit or lie down, in the city and inside its buildings, and
// the doors between the rooms of the homes. The heights and the distances are
// those of the drawing. No Three.js here, the room server uses the same list.
import { blocked, floorY, local, outside, visit } from './addresses.js';
import { prison } from './prison.js';
import { pierSeats, tables, top as pierTop, underPier } from './pier.js';
import { plazaSeats } from './plazas.js';
import { kiosks, resorts, seats as shoreSeats } from './seafront.js';
import { islands, villas } from './shore.js';
import { floorOf, walled } from './house-plan.js';
import { mansions } from './lake.js';
import { manors, outdoors as onVeranda, place as beside } from './manor-plan.js';
import { benches as quarterBenches, seats as barSeats } from './bar-quarter.js';
import { low, outdoors } from './villa-plan.js';
import { seats } from './shops.js';
import { bank, barberChairs, barberShop, buildings, height, houseAt, random } from './world.js';
import { busStops } from './transit.js';
import { yardPools } from './yard-pools.js';

const { PI, abs, atan2, cos, hypot, max, min, sign, sin } = Math;

// ------------------------------------------------------------------ Benches
// Middle of each one, the way it faces, how high it is above the ground and
// how far from the middle people can sit.
const three = [-0.8, 0, 0.8];
export const benches = [
  ...seats.map(({ x, z }) => ({ x, z, a: -sign(z) * (PI / 2), seat: 0.52, places: three })),
  ...busStops.map(({ sign: post, a }) => {
    const along = 4.4, back = -0.8;
    return {
      x: post.x + along * cos(a) - back * sin(a),
      z: post.z + along * sin(a) + back * cos(a),
      a: a + PI / 2, seat: 0.63, places: three,
    };
  }),
  ...plazaSeats.map(({ x, z, a }) => ({ x, z, a, seat: 0.52, places: three })),
  ...quarterBenches,
  ...[...shoreSeats, ...pierSeats].map(({ x, z, a }) => ({ x, z, a, seat: 0.52, places: three })),
  ...[-1, 1].flatMap((side) => [-9, 0, 9].map((x) => ({
    x: prison.x + x, z: prison.z + side * 13, a: -side * PI / 2, seat: 0.57, places: [-1.6, ...three, 1.6],
  }))),
];
for (let z = -1500; z <= 1500; z += 200)
  for (const side of [-1, 1]) {
    if (abs(z) === 100 && side > 0) continue;
    for (const k of [-1, 1])
      benches.push({
        x: bank(z, side) + side * 15, z: z + 7.54 * k, a: -k * (PI / 2), seat: 0.51, places: [-1.6, ...three, 1.6],
      });
  }
// Tables, crates, buckets and seats that the shops put on the pavement. None
// of them stands inside a bench of the avenue.
export const planters = (b) =>
  outside(b).filter((o) => !benches.some((q) => abs(q.x - o.x) < 1.45 + o.w / 2 && abs(q.z - o.z) < 0.4 + o.d / 2));

// The parasols of the beach, each one with a sun lounger on both sides
const rng = random(4938);
export const sunshades = [];
for (let j = -128; j <= 18; j++) for (let n = 0; j && n < 2; n++) {
  const x = -560 + j * 19, z = 4938 + n * 28 + rng() * 5, turn = rng() * 0.84 - 0.42;
  if (!underPier(x, z)) sunshades.push({ x, z, turn, color: abs(j + n) % 3 });
}

// ------------------------------------------------------------ Kinds of seats
// Each place: `u` across and `v` out of the middle of the piece, which faces
// +v, the height of the seat, how the place is turned and the pose. `lean` is
// how far the back goes down. `long` is how far a bed or a lounger goes on in
// front of the place, so that its foot counts as much as its side.
// What the arms find is for sitting.js. `rests`: how far the back is behind the place
// and its top above the seat, how far the arms are to the left and to the right (0
// where there is none) and their top. `table`: its edge and its top above the seat.
const seat = (u, v, high, turn = 0, more) => ({ u, v, seat: high, turn, ...more });
// `quilt`: what somebody can pull over themselves in a bed, half as `wide` as it is there
// and with its `color` unless the owner of the home has chosen another, see quilt.js.
const lying = { pose: 'sleep', far: 1.25, long: 1.1 }, resting = (lean) => ({ pose: 'recline', lean, far: 1.25, long: 0.9 });
const inBed = (wide, color) => ({ ...lying, quilt: { wide, color } });
const row = (n, step, ...rest) => Array.from({ length: n }, (_, i) => seat((i - (n - 1) / 2) * step, ...rest));
const sofa = (n) => (w, d) => row(n, (w - 0.42) / n, d / 2 - 0.36, 0.48, 0, { lean: 0.2 }).map((o, i) => ({
  ...o, rests: { back: [d - 0.61, 0.41], arms: [i === n - 1 ? w / 2 - 0.1 - o.u : 0, i ? 0 : w / 2 - 0.1 + o.u], high: 0.16 },
}));
// The sofas of the shops: `step` between the places, `side` to the arm of the last one
const settee = (n, step, side) => () => row(n, step, 0.1, 0.5, 0, { lean: 0.2 }).map((o, i) => ({
  ...o, rests: { back: [0.21, 0.4], arms: [i === n - 1 ? side : 0, i ? 0 : side], high: 0.21 },
}));
const table = (at, high) => ({ table: { at, high } });
// In warm water, which hides what is below it. `bath.legs`: how far the feet are in
// front. `bath.rim`: where the edge is for the hands, behind the place (negative: in
// front of it), to each side and above the seat.
const soaking = (u, v, high, turn, bath, more) => seat(u, v, high, turn, { lean: 0.25, far: 1.1, bath, ...more });
// Two at each end of a small one, all around a large one but for its steps
function whirlpool(w, d) {
  const u = w / 2 - 0.5, v = d / 2 - 0.5, list = [], bath = { legs: 0.65 };
  const places = (long, step) => { const n = Math.floor(long / step); return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step); };
  if (w > 3) for (const s of [-1, 1]) for (const at of places(w - 1, 0.85)) if (s < 0 || abs(at) > 0.6) list.push(soaking(at, s * v, 0.14, s > 0 ? PI : 0, bath));
  for (const s of [-1, 1]) for (const at of w > 3 ? places(d - 1.9, 0.85) : [-0.32, 0.32]) list.push(soaking(s * u, at, 0.14, (-s * PI) / 2, bath));
  return list;
}
const kinds = {
  // Hotels
  kingbed: (w, d) => [-1, 1].map((s) => seat(s * w * 0.24, 1.23 - d / 2, 0.575, 0, inBed(w * 0.24, 0xf5f2ea))),
  massage: (w, d) => [seat(0, 1.12 - d / 2, 0.86, 0, lying)],
  armchair: sofa(1), hallsofa: sofa(2), sofa3: sofa(3),
  deckchair: (w, d) => [seat(0, 0.64 - d / 2, 0.395, 0, resting(0.82))],
  stool: () => [seat(0, 0, 0.8)],
  jacuzzi: whirlpool,
  // The tap is at the other end.
  tub: (w, d, h = 0.6) => [soaking(w / 2 - 0.46, 0, 0.08, -PI / 2, { legs: 0.78, rim: [-0.12, d / 2 - 0.05, h - 0.04] }, { lean: 0.45, far: 1.25, long: 0.9 })],
  table4: () => [0, 1, 2, 3].map((i) => { const t = (i * PI) / 2; return seat(sin(t) * 0.88, cos(t) * 0.88, 0.515, t + PI, table(0.32, 0.245)); }),
  dining6: (w, d) => [-1, 1].flatMap((s) => [-0.7, 0, 0.7].map((z) => seat(s * ((w - 1.05) / 2 + 0.3), z * ((d - 0.5) / 2.1), 0.515, (-s * PI) / 2, table(0.3, 0.245)))),
  piano: (w, d) => [seat(0, d / 2 + 0.44, 0.56, PI, { piano: true })],
  bench: (w, d) => [seat(0, 0.3, 0.51)],
  // One slides in from the end.
  booth: () => [seat(0, 0.06, 0.5)],
  // Homes, offices, the hospital and the airports
  bed: () => [-1, 1].map((s) => seat(s * 0.5, -0.16, 0.785, 0, inBed(0.48, 0xf5f2ea))),
  sofa: (w) => [-1, 1].map((s) => seat(s * w * 0.2, 0.15, 0.555, 0, { lean: 0.2 })),
  dining: () => [-1, 1].flatMap((s) => [-1, 1].map((f) => seat(s * 0.79, f * 1.24, 0.53, f > 0 ? PI : 0))),
  // Desks for four, long tables and rows of chairs, see work-rooms.js
  pod: () => [-1, 1].flatMap((s) => [-1, 1].map((f) => seat(s * 0.8, f * 1.02, 0.515, f > 0 ? PI : 0, table(0.27, 0.235)))),
  meeting: (w) => [-1, 1].flatMap((f) => row(max(1, Math.floor((w - 0.5) / 0.78)), 0.78, f * 0.98, 0.515, f > 0 ? PI : 0, table(0.355, 0.24))),
  waitrow: (w) => row(max(1, Math.round(w / 0.6)), 0.6, 0.06, 0.47),
  wardbed: (w, d) => [seat(0, 1.2 - d / 2, 0.72, 0, inBed(w / 2 - 0.03, 0x9cc3cc))],
  // Shops and the floors above them
  'sofa-two-seat': settee(2, 0.78, 0.49),
  'sofa-three-seat': settee(3, 0.72, 0.46),
  'armchair-lounge': () => [seat(0, 0.02, 0.47, 0, { lean: 0.3, rests: { back: [0.28, 0.6], arms: [0.3, 0.3], high: 0.12 } })],
  'double-bed': (w, d) => [-1, 1].map((s) => seat(s * 0.4, 1.2 - d / 2, 0.69, 0, inBed(0.38, 0x7a92b0))),
  'bar-stool': () => [seat(0, 0, 0.8)],
  chair: () => [seat(0, 0, 0.5)], 'dining-chair': () => [seat(0, 0.02, 0.475)], 'office-chair': () => [seat(0, 0, 0.53)],
  banquette: (w, d) => row(Math.floor(w / 0.75), w / Math.floor(w / 0.75), 0.02, 0.52),
  museumbench: (w) => row(max(1, Math.floor(w / 0.8)), 0.8, 0, 0.45),
  singlebed: (w, d) => [seat(0, 1.23 - d / 2, 0.5, 0, inBed(w / 2, 0x5f7f8c))],
  bistro: () => [-1, 1].map((s) => seat(s * 0.62, 0, 0.475, (-s * PI) / 2, table(0.31, 0.275))),
  cafeset: () => [-1, 1].map((s) => seat(s * 0.62, 0, 0.475, (-s * PI) / 2, table(0.31, 0.275))),
  hatchstool: () => [seat(0, 0, 0.755, PI)],
  sidebench: () => row(2, 0.75, 0.02, 0.475),
  loungers: () => [-1, 1].map((s) => seat(s * 0.986, -0.29, 0.435, 0, resting(1))),
};
// Without a back, a stool is turned to the nearest counter or table.
const boards = new Set(['bar', 'coffeebar', 'ramenbar', 'ledge', 'cafetable', 'pharmabar']);
const reachTo = (o, x, z) => [max(0, abs(x - o.x) - o.w / 2), max(0, abs(z - o.z) - o.d / 2)];
function facing(o, items) {
  if (!['stool', 'bar-stool'].includes(o.kind)) return;
  const near = items.filter((q) => boards.has(q.kind)).map((q) => ({ q, d: hypot(...reachTo(q, o.x, o.z)) })).sort((p, q) => p.d - q.d)[0];
  if (!near || near.d > 1.4) return;
  const [dx, dz] = reachTo(near.q, o.x, o.z);
  return { angle: atan2(dx * sign(near.q.x - o.x), dz * sign(near.q.z - o.z)), ...(near.q.h > 0.95 && { at: near.d, top: near.q.h }) };
}
// What goes along with somebody who takes a place, besides its height
export const comfort = ({ rests, table, bath, quilt }) => ({ ...(rests && { rests }), ...(table && { table }), ...(bath && { bath }), ...(quilt && { quilt }) });
// Where somebody who lives or works there sits: not in the water with their clothes on
export const dry = (o) => !o.bath;
const pieces = (kind, w, d) => kinds[kind]?.(w, d) ?? [];

// ------------------------------------------------------------------ Indoors
const known = new WeakMap();
// The places of one floor, in the coordinates of the map
export function seatsIn(room) {
  if (known.has(room)) return known.get(room);
  const { a } = room, list = [];
  for (const o of room.items) {
    // The desk of an office has no chair, the one of a suite does.
    const own = o.kind === 'desk' && o.fx !== undefined ? [seat(0.1, (abs(o.fx) > 0.7 ? o.w : o.d) / 2 + 0.3, 0.515, PI, table(0.3, (o.h || 0.76) - 0.515))] : null;
    if (!own && !kinds[o.kind]) continue;
    const quarter = (o.turn ?? 0) * (PI / 2), to = facing(o, room.items), angle = to?.angle ?? (o.fx === undefined ? quarter : atan2(o.fx, o.fz));
    const across = abs(sin(angle)) > 0.7, c = cos(angle), s = sin(angle);
    for (const q of own ?? pieces(o.kind, across ? o.d : o.w, across ? o.w : o.d)) {
      const x = o.x + q.u * c + q.v * s, z = o.z - q.u * s + q.v * c, fx = sin(angle + q.turn), fz = cos(angle + q.turn);
      list.push({
        x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, y: room.y ?? floorY(room.level),
        a: atan2(a.nz * fz - a.nx * fx, a.nz * fx + a.nx * fz), seat: q.seat,
        ...(q.pose && { pose: q.pose }), ...(q.lean && { lean: q.lean }), ...(q.far && { far: q.far, long: q.long }),
        ...(q.piano && { piano: true }), ...(q.rests && { rests: q.rests }), ...(q.bath && { bath: q.bath }), ...(q.quilt && { quilt: q.quilt }),
        ...(to?.top ? table(to.at, to.top - q.seat) : q.table && { table: q.table }),
        // In an apartment of somebody else, see home-rooms.js
        ...(o.other && { other: true }),
      });
    }
  }
  known.set(room, list);
  return list;
}

// ----------------------------------------------------------------- Outdoors
const size = 8;
let cells;
const key = (i, j) => i * 100000 + j;
function survey() {
  cells = new Map();
  const add = (o) => {
    const k = key(Math.floor(o.x / size), Math.floor(o.z / size));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(o);
  };
  // A piece at (x, z) with its front turned by `angle`, as in the drawing
  const piece = (kind, x, z, angle, y, w = 1, d = 1) => {
    const c = cos(angle), s = sin(angle);
    for (const { u, v, turn, ...rest } of pieces(kind, w, d))
      add({ x: x + u * c + v * s, z: z - u * s + v * c, y, a: atan2(cos(angle + turn), sin(angle + turn)), ...rest });
  };
  const towards = (x, z, to, high, y) => add({ x, z, y, a: atan2(to.z - z, to.x - x), seat: high });
  for (const b of benches) for (const at of b.places) add({ x: b.x - at * sin(b.a), z: b.z + at * cos(b.a), a: b.a, seat: b.seat });
  for (const o of sunshades) piece('loungers', o.x, o.z, o.turn);
  for (const r of resorts) {
    for (const o of r.loungers) piece('loungers', o.x, o.z, atan2(o.fx, o.fz));
    const { bar } = r;
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
      const v = (i - 1.5) * 1.5, out = k * 2.3, x = bar.x + (bar.a ? out : v), z = bar.z + (bar.a ? v : out);
      towards(x, z, bar.a ? { x: bar.x, z } : { x, z: bar.z }, 0.8);
    }
  }
  for (const o of islands.filter((i) => i.place === 'palma' || i.place === 'sol'))
    for (const s of [-1, 1]) piece('loungers', o.x - 22 + s * 4.147, o.z + 38.4, 0);
  for (const { x, z } of kiosks) for (const s of [-1, 1]) for (const k of [-1, 1]) towards(x + s * 4.4, z + k * 0.85, { x: x + s * 4.4, z }, 0.48);
  for (const [i, o] of tables.entries()) for (let k = 0; k < 3; k++) {
    const a = i + (k * 2 * PI) / 3;
    towards(o.x + 0.95 * cos(a), o.z + 0.95 * sin(a), o, 0.46, pierTop);
  }
  for (const h of mansions) h.seats.forEach(add);
  for (const q of yardPools) for (const o of q.loungers) piece('deckchair', o.x, o.z, atan2(0, q.facing), q.top, o.w, o.d);
  for (const b of villas) for (const o of outdoors) piece(o.kind, b.x + o.x, b.z + o.z, 0, b.y + low, o.w, o.d);
  for (const b of manors) for (const o of onVeranda) {
    const at = beside(b, o.x, o.z), across = o.fx !== 0;
    piece(o.kind, at.x, at.z, atan2(b.turn * o.fx, b.turn * o.fz), b.y, across ? o.d : o.w, across ? o.w : o.d);
  }
  // In the bars and in front of them, around the tables of the quay and at the barber's
  for (const { x, z, y, a, seat, table } of barSeats) add({ x, z, y, a, seat, ...(table && { table }) });
  for (const s of [-1, 1]) for (const x of [-135, -121]) for (const z of [-22, -30]) add({ x: x + s * 1.26, z, y: 0, a: s > 0 ? PI : 0, seat: 0.742 });
  for (const { x, z } of barberChairs) add({ x: x + sign(x - barberShop.x) * 0.04, z, a: x > barberShop.x ? 0 : PI, seat: 0.755 });
  for (const b of buildings) for (const o of planters(b)) piece(o.kind === 'bench' ? 'sidebench' : o.kind, o.x, o.z, atan2(o.nx, o.nz), undefined, o.long, o.deep);
}

// Something as high as a wall between somebody and a place in the same room
function hidden(room, p, o, doors) {
  // Smaller steps than the glass of a balcony is thick
  const n = Math.ceil(hypot(o.x - p.x, o.z - p.z) / 0.08);
  for (let i = 1; i < n; i++) if (blocked(room, p.x + ((o.x - p.x) * i) / n, p.z + ((o.z - p.z) * i) / n, 0, true, undefined, doors)) return true;
  return false;
}
function whereabouts(p) {
  const home = (p.floor === 'H0' || p.floor === 'H1') && houseAt(p.x, p.z, 0, 2), house = home?.villa && home;
  return { house, room: house ? floorOf(house, +(p.floor === 'H1')) : visit(p.floor) };
}
// Out in the city, those of the cells around somebody, `n` of them to each side
function outdoorPlaces(p, n = 1) {
  if (!cells) survey();
  const i = Math.floor(p.x / size), j = Math.floor(p.z / size), list = [];
  for (let u = i - n; u <= i + n; u++) for (let v = j - n; v <= j + n; v++) if (cells.has(key(u, v))) list.push(...cells.get(key(u, v)));
  return list;
}
// Where somebody else can do the same as `p`, who is on the place `own`: the nearest
// free one of its kind. Without another bed or lounger around, a seat will do. `from`
// decides between the two sides. The pools of the yards have one lounger at each end.
const nextTo = { same: 4.6, seat: 3.2, pool: 19 };
export function placeBeside(p, own, from, taken, doors, homes) {
  const { house, room } = whereabouts(p), sunny = !room && own.pose === 'recline';
  const far = sunny ? nextTo.pool : own.pose ? nextTo.same : nextTo.seat;
  let best, least = Infinity;
  for (const o of room ? seatsIn(room) : outdoorPlaces(p, sunny ? 3 : 1)) {
    const same = o.pose === own.pose && !o.bath === !own.bath, y = o.y ?? height(o.x, o.z), d = hypot(o.x - p.x, o.z - p.z);
    if ((!same && (o.pose || o.bath)) || d > (same ? far : nextTo.seat) || abs(y - p.y) > 0.8) continue;
    const score = d + 0.1 * hypot(o.x - from.x, o.z - from.z) + (same ? 0 : 10);
    if (score >= least || taken(o) || (room && (house ? walled(house, room.level, p, o, homes?.[house.lot]) : hidden(room, p, o, doors)))) continue;
    least = score;
    best = { ...o, y };
  }
  return best;
}
// The nearest place within reach that `taken` does not refuse. What somebody
// looks at comes before what lies behind them.
export function placeNear(p, reach, taken, doors, homes) {
  const { house, room } = whereabouts(p);
  let list, best, least = Infinity;
  if (room) list = [room, ...(room.gates ?? []).map((g) => visit(`I:${g.to.id}:${room.level}`))].flatMap(seatsIn);
  else list = outdoorPlaces(p);
  for (const o of list) {
    const y = o.y ?? height(o.x, o.z), c = cos(o.a), s = sin(o.a);
    const along = o.long ? max(0, min(o.long, (p.x - o.x) * c + (p.z - o.z) * s)) : 0;
    const at = { x: o.x + c * along, z: o.z + s * along }, d = hypot(at.x - p.x, at.z - p.z);
    if (d >= reach * (o.far ?? 1) || abs(y - p.y) > 1.2) continue;
    const score = d - 0.3 * cos(atan2(at.z - p.z, at.x - p.x) - (p.a ?? 0));
    if (score >= least || taken(o) || (room && (house ? walled(house, room.level, p, at, homes?.[house.lot]) : hidden(room, p, at, doors)))) continue;
    least = score;
    best = { ...o, y };
  }
  return best && { ...best, score: least };
}

// -------------------------------------------------------------------- Doors
// The leaf that somebody could open or close, with the same score as a place.
export function leafNear(room, p) {
  const { x, z } = local(room.a, p.x, p.z), front = p.a ?? 0;
  if (abs(p.y - floorY(room.level)) > 0.5) return;
  let best;
  for (const [i, o] of room.doors.entries()) {
    const along = o.w > o.d, u = along ? x - o.x : z - o.z, v = along ? z - o.z : x - o.x;
    if (abs(u) > max(o.w, o.d) / 2 + 0.45 || abs(v) > 1.35) continue;
    const dx = room.a.nz * (o.x - x) + room.a.nx * (o.z - z), dz = room.a.nz * (o.z - z) - room.a.nx * (o.x - x);
    const score = hypot(max(0, abs(u) - max(o.w, o.d) / 2), v) - 0.3 * cos(atan2(dz, dx) - front);
    if (!best || score < best.score) best = { index: i, door: o, score };
  }
  return best;
}
export const inLeaf = (room, o, p, r) => {
  const { x, z } = local(room.a, p.x, p.z);
  return abs(p.y - floorY(room.level)) < 1 && abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;
};
// Open leaves are kept by floor. The oldest of the many that somebody could
// leave open close by themselves once nobody is on that floor.
export const mostOpen = 40;
export function toggleLeaf(w, room, index) {
  const list = w.roomDoors[room.floor] ?? [], open = list.includes(index);
  const next = open ? list.filter((i) => i !== index) : [...list, index];
  delete w.roomDoors[room.floor];
  if (next.length) w.roomDoors[room.floor] = next;
  const floors = Object.keys(w.roomDoors);
  if (floors.length <= mostOpen) return;
  const there = new Set(Object.values(w.players).map((p) => p.floor)), old = floors.find((f) => f !== room.floor && !there.has(f));
  if (old) delete w.roomDoors[old];
}
