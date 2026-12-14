import { regionalRoadbed, station } from './roadbed.js';
import { alignment } from './alignments.js';
// World coordinates in metres. +X east, +Z south, heading 0 east.
export const VERSION = 'hc-1',
  PI = Math.PI,
  TAU = 2 * PI,
  clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const cafe = { x: -128, z: -26 },
  drop = { x: 488, z: -5.6 },
  buyer = { x: -487, z: 39, yard: true, place: 'yard', floor: 'G' },
  dealer = { x: -336, z: 29, place: 'dealer', floor: 'G' },
  bars = { x: 492, z: 22, place: 'bars', floor: 'G' },
  armory = { x: -235, z: 26, place: 'armory', floor: 'G' },
  takeaway = { x: -127, z: -5.5, floor: 'G' },
  office = { x: 268, z: -12 },
  start = { x: 3900, z: 0 };
// Leave a full sidewalk on both sides of the -400 m cross street.
const lots = [-320, -347, -374, -434, -464, -494];
export const home = (i) => ({ x: lots[i % lots.length], z: -32 - 200 * Math.floor(i / lots.length) });
export const street = (x) => Math.abs(x - Math.round(x / 200) * 200);
// Set the footway back behind the twelve parallel bays on the south side.
export const bayOffset = (x) => 6.2 * clamp(Math.min((x + 184) / 8, (-81 - x) / 6), 0, 1);
export const stopLine = 15.2;
// Stagger the lights on the avenues. Both the driver AI and the lenses
// use these 30 Hz phases, including an all-red clearance on each change.
export const signals = [-200, 200];
export const junctions = [
  signals.map((x) => [x, 0]),
  [
    [-400, 0],
    [800, 0],
    [-1200, 0],
    [200, 200],
    [-200, -200],
    [-800, 400],
    [400, 600],
    [-400, -600],
    [1000, -600],
    [-1200, -1000],
    [800, 1200],
    [-400, 1200],
    [1400, 800],
  ],
  [
    [400, 0],
    [-800, 0],
    [1200, 0],
    [-200, 200],
    [200, -200],
    [800, -400],
    [-400, 600],
    [400, -600],
    [-1000, 800],
    [1200, -1000],
    [-800, -1200],
    [400, -1200],
    [-1400, -800],
  ],
].flatMap((points, group) => points.map(([x, z]) => ({ x, z, group })));
export function signalColor(tick, group, east) {
  const cycle = (tick + group * 210) % 630;
  if (east) return cycle < 336 ? 'green' : cycle < 396 ? 'amber' : 'red';
  return cycle < 408 || cycle >= 618 ? 'red' : cycle < 558 ? 'green' : 'amber';
}
// Sample the banks on the terrain rows. The map, ground, water and collision
// tests interpolate the very same edges. Keep straight abutments at crossings.
export const riverEnd = 4850;
const spacing = 12.5;
export const channel = Array.from({ length: (2 * riverEnd) / spacing + 1 }, (_, i) => {
  const z = i * spacing - riverEnd;
  const rural = smooth((Math.abs(z) - 1650) / 620);
  const crossing = Math.round(z / 200) * 200;
  const u = Math.abs(z) <= 1650 ? mix(crossing, z, smooth((street(z) - 12.5) / 42)) : z;
  const bend = 19 * Math.sin(u / 164) + 9 * Math.sin(u / 55);
  const span = 60 + 10 * Math.cos(u / 103) - 9 * Math.sin(u / 76);
  const center = mix(bend, 65 * Math.sin(z / 295) + 27 * Math.sin(z / 121), rural);
  // Ease into the setback instead of clipping long sections into straight walls.
  const spare = 79 - Math.abs(bend) - span;
  const urban = span - (spare > 8 ? 0 : spare < -8 ? -spare : (8 - spare) ** 2 / 32);
  const radius = mix(urban, 72 + 22 * Math.cos(z / 146), rural);
  return { z, left: center - radius, right: center + radius };
});
// The mountain grid uses rows every 25 m.
for (let i = 1; i < channel.length - 1; i += 2) {
  const row = channel[i];
  if (Math.abs(row.z) > 1700) {
    row.left = (channel[i - 1].left + channel[i + 1].left) / 2;
    row.right = (channel[i - 1].right + channel[i + 1].right) / 2;
  }
}
export function bank(z, side) {
  const k = clamp(z, -riverEnd, riverEnd) / spacing + riverEnd / spacing;
  const i = Math.min(Math.floor(k), channel.length - 2);
  const key = side < 0 ? 'left' : 'right';
  return mix(channel[i][key], channel[i + 1][key], k - i);
}
export const river = (x, z) =>
  Math.abs(z) < riverEnd && Math.abs(x) < 190 && x > bank(z, -1) && x < bank(z, 1);
export function bridgeEdge(z, side) {
  return z === 0 ? side * 86 : side * 4 * Math.ceil((side * bank(z, side) + 2) / 4);
}
export const bridge = (x, z) =>
  Math.abs(z) <= 12.6 ||
  (Math.abs(z) > 3800 && Math.abs(Math.abs(z) - 3900) < 17) ||
  (Math.abs(z) < 1700 && street(z) < 12.6);
// Heights at 200 m junctions. The flat shelves leave space for a
// crossing, and on the north side of each block for the row of garages.
const west = [0, 0, 0, 0, 5.8, 1.2, -2.4, 3, 0, 0];
const east = [0, 0, 0, 0, -4.6, -1, 3.8, -1.6, 0, 0];
const north = [0, 3.4, 1, -2.3, 1.5, 4.5, 0, -1.7, 0, 0];
const south = [0, -2.6, 1.7, 3.8, -1.7, 0, 2.7, 1, 0, 0];
function grade(profile, u, lo = 25, hi = 175) {
  const i = Math.floor(u / 200);
  return mix(profile[i], profile[i + 1], smooth((u - 200 * i - lo) / (hi - lo)));
}
const baseHeight = (x) => 18 * smooth((x - 180) / 280);
function naturalHeight(x, z) {
  const X = Math.abs(x),
    Z = Math.abs(z);
  if (X < 1800 && Z < 1800) {
    const cross = grade(x < 0 ? west : east, X) * smooth((1800 - Z) / 200);
    const hill = grade(z < 0 ? north : south, Z, Z < 200 ? 70 : z < 0 ? 55 : 25, z < 0 ? 145 : 175);
    return baseHeight(x) + cross + hill * smooth((X - 100) / 80) * smooth((1800 - X) / 200);
  }
  return (
    baseHeight(x) +
    smooth((-z - 1800) / 1750) * (180 + 75 * Math.sin(x / 315) + 56 * Math.cos(z / 280)) +
    smooth((x - 1900) / 1750) * (26 + 18 * Math.sin(z / 340) * smooth((Z - 48) / 112))
  );
}
// Level the two east-west approach roads too. The eastern desert
// undulation fades out at the junction with the regional circuit.
export function height(x, z = 0) {
  const y = naturalHeight(x, z);
  if (Math.max(Math.abs(x), Math.abs(z)) < 1800) return y;
  return roadbed(x, z, y);
}
export const tunnel = { start: 276, end: 376, inside: 10.8, outside: 12 };
export const hills = (x, z) => x > tunnel.start && x < tunnel.end && Math.abs(z) < tunnel.outside;
export const paths = [],
  segments = new Map();
const key = (x, z) => Math.floor(x / 50) * 1000 + Math.floor(z / 50);
export function point(path, s) {
  let { pts, len, loop } = path;
  s = loop ? ((s % len) + len) % len : clamp(s, 0, len);
  let lo = 0,
    hi = pts.length - 1;
  while (hi - lo > 1) {
    let mid = (lo + hi) >> 1;
    if (pts[mid].s > s) hi = mid;
    else lo = mid;
  }
  let a = pts[lo],
    b = pts[hi],
    t = (s - a.s) / (b.s - a.s);
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    z: mix(a.z, b.z, t),
    a: a.section
      ? Math.atan2(mix(a.section.start.z, a.section.end.z, t), mix(a.section.start.x, a.section.end.x, t))
      : Math.atan2(b.z - a.z, b.x - a.x),
  };
}
function path(id, pts, width, loop = false) {
  let len = 0,
    p = { id, pts, width, loop, len };
  pts.forEach((b, i) => {
    if (i) {
      let a = pts[i - 1];
      len += dist(a, b);
      for (
        let x = Math.floor((Math.min(a.x, b.x) - width) / 50);
        x <= Math.floor((Math.max(a.x, b.x) + width) / 50);
        x++
      )
        for (
          let z = Math.floor((Math.min(a.z, b.z) - width) / 50);
          z <= Math.floor((Math.max(a.z, b.z) + width) / 50);
          z++
        ) {
          let k = x * 1000 + z;
          if (!segments.has(k)) segments.set(k, []);
          segments.get(k).push({ a, b, p });
        }
    }
    b.s = len;
  });
  p.len = len;
  paths.push(p);
  return p;
}
function curve(n, f) {
  return Array.from({ length: n + 1 }, (_, i) => f(i / n));
}
function ring(id, rise) {
  const pts = alignment(id);
  for (const p of pts) p.y = rise ? baseHeight(p.x) + rise : naturalHeight(p.x, p.z);
  return path(id, pts, rise ? 22 : 30, true);
}
export const inner = ring('I', 12),
  outer = ring('II', 24),
  regional = ring('R', 0);
const roadbed = regionalRoadbed(regional);
// The headwaters follow the mountain grade. The urban reach is level.
export function waterLevel(x, z) {
  const l = bank(z, -1),
    r = bank(z, 1);
  return mix(height(l, z), height(r, z), clamp((x - l) / (r - l), 0, 1)) - 2.9;
}
// A single street junction serves both directions of each raised ring.
export const accesses = [];
for (let side of [-1, 1])
  for (let sign of [-1, 1]) {
    for (let [r, h] of [
      [600, 12],
      [1400, 24],
    ]) {
      const ramp = path(
        'A' + r + '/' + side + '/' + sign,
        curve(90, (t) => {
          let x = side * (r + 72 * (1 - smooth(t))),
            z = sign * 390 * t;
          // The road stays level through the junction. Reach deck height
          // before the two surfaces overlap, so a car can also exit.
          return { x, z, y: mix(height(x, z), baseHeight(x) + h, smooth((Math.abs(z) - 10) / 248)) };
        }),
        12,
      );
      const base = ramp.pts[0];
      let access = accesses.find((a) => a.x === base.x);
      if (!access) {
        access = {
          x: base.x,
          z: base.z,
          y: base.y,
          ring: r === 600 ? inner.id : outer.id,
          side: side < 0 ? 'west' : 'east',
          ramps: [],
        };
        accesses.push(access);
      }
      access.ramps.push(ramp);
    }
    // Follow the new tie-ins exactly. The two links cross over the
    // river at different elevations and run level at their merges.
    const from = inner.pts.find((p) => p.x === -sign * 310 && p.z * side > 0);
    const to = outer.pts.find((p) => p.x === sign * 310 && p.z * side > 0);
    path(
      'T' + side + '/' + sign,
      curve(180, (t) => {
        const x = mix(from.x, to.x, t);
        const u = 2 * Math.min(t, 1 - t);
        const z =
          mix(t < 0.5 ? from.z : to.z, side * 990, smooth(u)) +
          side * (t < 0.5 ? -1 : 1) * 520 * u * u * (1 - u);
        const lift = sign === 1 ? 22 : 14;
        const rise =
          t < 0.5 ? mix(12, lift, smooth((t - 0.1) / 0.4)) : mix(lift, 24, smooth((t - 0.5) / 0.4));
        return { x, z, y: baseHeight(x) + rise };
      }),
      14,
    );
  }
// Both the mesh and collision boundary leave the same gaps at merges.
export function hasBarrier(path, side, p) {
  const x = Math.abs(p.x),
    z = Math.abs(p.z);
  if (path === regional) return false;
  if (path.id.startsWith('T')) return x < 250;
  if (path.id.startsWith('A')) return z > 9 && z < (Math.sign(p.x * p.z) === side ? 256 : 328);
  if (side === -1 && x > 550 && z > 250 && z < 345) return false;
  return !(side === (path === inner ? -1 : 1) && x >= 230 && x < 313 && z > (path === inner ? 460 : 1300));
}
export function nearby(x, z, margin = 0) {
  let hits = [];
  for (let { a, b, p } of segments.get(key(x, z)) || []) {
    let dx = b.x - a.x,
      dz = b.z - a.z,
      t = a.section
        ? station(a.section, x - a.x, z - a.z)
        : clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    if (t < 0) continue;
    let d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d <= p.width / 2 + margin + 1e-8 && !hits.some((h) => h.id === p.id && h.d <= d))
      hits.push({ id: p.id, d, y: mix(a.y, b.y, t), s: mix(a.s, b.s, t), p });
  }
  return hits.sort((a, b) => a.d - b.d);
}
export function floor(q, x, z, drive) {
  let g = height(x, z),
    old = q.y ?? g,
    opts = [];
  if (!river(x, z) || bridge(x, z)) opts.push({ id: 'G', y: g });
  if (drive) opts.push(...nearby(x, z));
  // Only change surface within a continuous physical seam.
  let ok = opts.filter((v) => Math.abs(v.y - old) < 1.4);
  return (
    ok.find((v) => v.id === q.floor && v.id !== 'G') ||
    ok.find((v) => v.id === 'R') ||
    ok.find((v) => v.id[0] === 'A' && v.d < 5 && v.y > g + 0.01) ||
    ok[0]
  );
}
export const buildings = [],
  walls = [];
const rng = random(702);
const houses = [];
export function houseAt(x, z, margin = 0, depthMargin = margin) {
  if (x < -503 - margin || x > -311 + margin) return;
  const row = Math.round((-z - 32) / 200);
  if (row < 0 || row >= 7 || Math.abs(z + 32 + 200 * row) > 7 + depthMargin) return;
  const col = lots.findIndex((u) => Math.abs(u - x) <= 8.5 + margin);
  if (col >= 0) return houses[row * lots.length + col];
}
function block(x, z, w, d, h, style) {
  let b = { x, z, w, d, h, style, y: height(x, z) };
  buildings.push(b);
  walls.push(b);
}
for (let i = 0; i < 42; i++) {
  let { x, z } = home(i);
  block(x, z, 17, 14, 7, 'house');
  const house = buildings.at(-1);
  house.lot = i;
  houses.push(house);
  for (const side of [-1, 1])
    for (const end of [-1, 1]) walls.push({ x: x + 13 + side * 3.2, z: z + end * 4.7, w: 0.24, d: 0.24 });
  walls.push({ x: x - 3.04, z: z + 9.06, w: 9.45, d: 1.58 });
}
for (let x = -1500; x <= 1500; x += 200)
  for (let z = -1500; z <= 1500; z += 200) {
    for (let i of [-59, 0, 59])
      for (let j of [-59, 0, 59]) {
        let X = x + i,
          Z = z + j;
        if (
          Math.abs(X) < 108 ||
          (X < 0 && X > -570 && Z < 0 && Z > -1400) ||
          (Math.abs(Z) < 140 && Math.abs(X) < 560) ||
          rng() < 0.24
        )
          continue;
        let w = 25 + rng() * 23,
          d = 24 + rng() * 24;
        // Reject lots that touch the expressway, including oblique deck edges.
        let near = false;
        for (let u = -w / 2 - 3; u < w / 2 + 11 && !near; u += 8)
          for (let v = -d / 2 - 3; v < d / 2 + 11; v += 8)
            if (nearby(X + Math.min(u, w / 2 + 3), Z + Math.min(v, d / 2 + 3)).length) {
              near = true;
              break;
            }
        const h = 8 + rng() ** 2 * (Math.abs(X) < 890 ? 132 : 39),
          style = Math.floor(rng() * 5);
        if (!near && !(Math.abs(Z) > 550 && Math.abs(Z) < 1450 && Math.abs(X) < 345))
          block(X, Z, w, d, h, style);
      }
  }
// The first district has a continuous retail frontage and a quieter park
// behind the restaurant. Keep the pavement, driveways and crossings clear.
for (let [x, w, h, style] of [
  [-273, 29, 15, 3],
  [-239, 29, 24, 2],
  [-167, 22, 18, 4],
  [-145, 20, 24, 0],
  [-112, 22, 30, 3],
]) {
  block(x, x < -200 ? -36 : -58, w, 21, h, style);
}
for (let x of [-159, -115])
  for (let z of [-135, -247, -300, -352]) {
    block(x, z, 32, 35, 21 + rng() * 58, Math.floor(rng() * 7));
  }
for (let side of [-1, 1])
  for (let x of [-531, -455, -361, -313, -272, -235, -165, -122, 126, 163, 243, 282, 332, 452, 528]) {
    if (side < 0 && x < 0) continue;
    let width = x === -455 ? 40 : 32;
    const height = 14.4 + Math.floor(rng() * 12) * 3.6,
      style = Math.floor(rng() * 7);
    if (side > 0 && [-361, -313, -235, 452, 528].includes(x)) continue;
    if (x === -455) block(-441, 39, 28, 38, height, style);
    else block(x, side * 39, width, 38, height, style);
  }
// Render the same footprints used by walkers, vehicles and saved games.
export const deliveryBay = { x: buyer.x, z: buyer.z, w: 8, d: 11 };
export const inDeliveryBay = (p) =>
  p.floor === 'G' &&
  Math.abs(p.x - deliveryBay.x) <= deliveryBay.w / 2 &&
  Math.abs(p.z - deliveryBay.z) <= deliveryBay.d / 2 &&
  Math.abs(p.y - height(p.x, p.z)) < 2;
export const inYard = (p) =>
  p.floor === 'G' &&
  Math.abs(p.x - buyer.x) < 22.3 &&
  p.z >= 18 &&
  p.z < 59.65 &&
  Math.abs(p.y - height(p.x, p.z)) < 2;
export const yardWalls = [
  { x: buyer.x, z: 60, w: 46, d: 0.7 },
  ...[-1, 1].flatMap((s) => [
    { x: buyer.x + s * 22.65, z: 39, w: 0.7, d: 42 },
    { x: buyer.x + s * 14.5, z: 18, w: 17, d: 0.7 },
  ]),
];
export const showroom = ['car', 'taxi', 'suv', 'sport', 'tesla', 'model3', 'cybertruck'].map((type, i) => ({
  x: dealer.x + (i - 3) * 8.4,
  z: 36,
  type,
  color: [0x476490, 0x15232f, 0x1a5953, 0xd02018, 0xf4f4ed, 0xc31121, 0xb9bdc0][i],
}));
export const dealerOpen = (hour) => hour >= 8 && hour < 20;
export const venues = [
  { x: 462, name: 'SOL', color: 0xff9149 },
  { x: 492, name: 'LUNA', color: 0xff5687 },
  { x: 522, name: 'ONDA', color: 0x54ece4 },
];
// The terrace and the room belong to the same venue. The centre aisle
// stays clear all the way from the pavement to the back counter.
export const barFront = 26.3;
export function barAt(p) {
  if (p.floor !== 'G' || p.z <= 16 || p.z >= 47.5) return;
  return venues.find(({ x }) => Math.abs(p.x - x) < 15);
}
export const barWalls = venues.flatMap(({ x }) => [
  { x, z: 47.3, w: 29.8, d: 0.4 },
  ...[-1, 1].flatMap((side) => [
    { x: x + 14.7 * side, z: 36.8, w: 0.4, d: 21 },
    { x: x + 8.45 * side, z: barFront, w: 12.9, d: 0.4 },
    { x: x + 14.27 * side, z: 22.58, w: 0.24, d: 0.24, post: true },
  ]),
]);
export const interiors = [
  { x: dealer.x, z: 35, w: 62, d: 22, entrance: 8 },
  { x: armory.x, z: 31, w: 24, d: 20, entrance: 4 },
];
export const shopWalls = interiors.flatMap(({ x, z, w, d, entrance }) => [
  { x, z: z + d / 2, w, d: 0.4 },
  ...[-1, 1].flatMap((s) => [
    { x: x + (s * w) / 2, z, w: 0.4, d },
    { x: x + (s * (w + entrance)) / 4, z: z - d / 2, w: (w - entrance) / 2, d: 0.25, glass: true },
  ]),
]);
export const barTables = venues.flatMap(({ x }) =>
  [-1, 1].map((s) => ({ x: x + s * 6, z: 21, w: 1.2, d: 1.2 })),
);
export const loungeTables = venues.flatMap(({ x }) =>
  [-1, 1].flatMap((s) => [32, 38].map((z) => ({ x: x + s * 7, z, w: 1.2, d: 1.2 }))),
);
walls.push(
  ...[-1, 1].flatMap((s) => [30, 40, 50].map((z) => ({ x: buyer.x + s * 16, z, w: 10, d: 4 }))),
  ...yardWalls,
  ...shopWalls,
  ...barTables,
  ...loungeTables,
  ...barWalls,
  { x: armory.x, z: 31, w: 14, d: 1.4 },
  { x: dealer.x, z: 42, w: 10, d: 1.2 },
  ...venues.flatMap(({ x }) => [
    { x, z: 43, w: 19, d: 1.2 },
    ...[-1, 1].map((s) => ({ x: x + s * 8, z: 25.1, w: 10, d: 1 })),
  ]),
);
walls.push({ x: 106, z: -82, w: 12, d: 12 });
export const fixtures = [
  [-138, -26, 0.4, 16, 5],
  [-118, -26, 0.4, 16, 5],
  [-128, -34, 20, 0.4, 5],
  [-134, -18, 8, 0.4, 5],
  [-122, -18, 8, 0.4, 5],
  [-128, -28, 10, 1, 1.2],
];
for (let x of [-135, -121]) for (let z of [-22, -30]) fixtures.push([x, z, 1.7, 1.6, 1]);
export const inside = (q) => Math.abs(q.x + 128) < 10 && q.z < -18 && q.z > -34;
export const wall = (x, z, r = 0) =>
  walls.some((b) => Math.abs(b.x - x) < b.w / 2 + r && Math.abs(b.z - z) < b.d / 2 + r) ||
  fixtures.some(([X, Z, w, d]) => Math.abs(x - X) < w / 2 + r && Math.abs(z - Z) < d / 2 + r);
export function solid(x, z, r, drive) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 4990 - r) return true;
  // The open door is for pedestrians only.
  if (drive && Math.abs(x - bars.x) < 45 + r && z > barFront - r && z < 47.5 + r) return true;
  // Vehicles collide with the individual breakable panels.
  if (!drive && Math.abs(x) < 87 && Math.abs(z) < 13 && Math.abs(z) > 12.3 - r) return true;
  if (
    drive &&
    interiors.some(
      (b) => b.x !== dealer.x && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r,
    )
  )
    return true;
  if (drive && Math.abs(x + 128) < 10 + r && Math.abs(z + 26) < 8 + r) return true;
  if (
    x > tunnel.start - r &&
    x < tunnel.end + r &&
    Math.abs(z) > tunnel.inside - r &&
    Math.abs(z) < tunnel.outside + r
  )
    return true;
  return hitsBase(x, z, r) || wall(x, z, r);
}
// Median ends are semicircles. The spine runs from lo to hi in street
// coordinates, leaving the full crossing and both sidewalks unobstructed.
export const medians = [],
  piers = [],
  medianRadius = 1.8;
const obstacles = new Map();
function registerBase(east, axis, lo, hi, radius) {
  const base = { east, axis, lo, hi, radius };
  // Include the full vehicle envelope in the broad phase.
  for (let u = Math.floor((lo - 5) / 50); u <= Math.floor((hi + 5) / 50); u++)
    for (let v = Math.floor((axis - 5) / 50); v <= Math.floor((axis + 5) / 50); v++) {
      const k = east ? key(u * 50, v * 50) : key(v * 50, u * 50);
      if (!obstacles.has(k)) obstacles.set(k, []);
      obstacles.get(k).push(base);
    }
  return base;
}
export function atMedian({ east, axis }, u, offset = 0) {
  const x = east ? u : axis - offset,
    z = east ? axis + offset : u;
  return { x, z, y: height(x, z) };
}
export function hitsBase(x, z, r) {
  return (
    obstacles.get(key(x, z))?.some(({ east, axis, lo, hi, radius }) => {
      const u = east ? x : z,
        v = east ? z : x;
      return (u - clamp(u, lo, hi)) ** 2 + (v - axis) ** 2 < (radius + r) ** 2;
    }) ?? false
  );
}
function pier(x, z, y, a, width, median = false) {
  piers.push({ x, z, y, a, width, median });
  if (!median) registerBase(true, z, x, x, 1.55);
}
function divide(a, b) {
  const east = a.z === b.z,
    axis = east ? a.z : a.x;
  const loop = Math.abs(axis) === 600 ? inner : Math.abs(axis) === 1400 ? outer : null;
  if (!loop) return;
  // Short islands at the last bend before the deck turns away.
  const limit = Math.abs(axis) - 132;
  const lo = Math.max((east ? a.x : a.z) + 20, -limit);
  const hi = Math.min((east ? b.x : b.z) - 20, limit);
  if (hi - lo < 24) return;
  const bed = registerBase(east, axis, lo, hi, medianRadius);

  bed.columns = [];
  medians.push(bed);
  const n = Math.max(1, Math.ceil((hi - lo - 24) / 48));
  for (let i = 0; i <= n; i++) {
    const u = mix(lo + 12, hi - 12, i / n);
    const { x, y, z } = atMedian(bed, u);
    const deck = nearby(x, z).find((v) => v.p === loop && v.d < 3);
    if (!deck) continue;
    bed.columns.push(u);
    pier(x, z, deck.y, point(loop, deck.s).a, loop.width, true);
  }
  return bed;
}
// Supports under curves and ramps stay outside the street grid. Where
// two decks converge, the existing pier on the main road carries both.
for (const path of paths) {
  if (path === regional) continue;
  const { pts, width } = path;
  for (let i = 4; i < pts.length - 1; i += 6) {
    const { x, y, z } = pts[i],
      next = pts[i + 1];
    if (y - height(x, z) <= 4 || street(z) < 17 || (!river(x, z) && street(x) < 17)) continue;
    if (piers.some((p) => Math.hypot(x - p.x, z - p.z) < 5)) continue;
    pier(x, z, y, Math.atan2(next.z - z, next.x - x), width);
  }
}

// Lane graph for city navigation. Elevated connectors terminate only at named joins.
const graph = new Map();
function edge(a, b, cost = dist(a, b), line = [a, b], motor = false) {
  if (!graph.has(a)) graph.set(a, []);
  graph.get(a).push({ b, cost, line, motor });
}
const nodes = new Map();
function node(x, z) {
  let k = x + ',' + z;
  if (!nodes.has(k)) nodes.set(k, { x, z, y: height(x, z) });
  return nodes.get(k);
}
export const streets = [];
for (let x = -1600; x <= 1600; x += 200)
  for (let z = -1600; z <= 1600; z += 200) {
    if (x === 0) continue;
    let a = node(x, z);
    for (let b of [x < 1600 && node(x === -200 ? 200 : x + 200, z), z < 1600 && node(x, z + 200)].filter(
      Boolean,
    )) {
      const bed = divide(a, b);
      if (bed) {
        // Guide each direction around its side of the island.
        const { lo, hi } = bed;
        edge(a, b, dist(a, b), [a, atMedian(bed, lo - 8, 4.8), atMedian(bed, hi + 8, 4.8), b]);
        edge(b, a, dist(a, b), [b, atMedian(bed, hi + 8, -4.8), atMedian(bed, lo - 8, -4.8), a]);
      } else {
        edge(a, b);
        edge(b, a);
      }
      streets.push([a, b]);
    }
  }
for (let side of [-1, 1]) {
  let a = node(1600 * side, 0),
    b = node(3900 * side, 0);
  edge(a, b);
  edge(b, a);
  streets.push([a, b]);
}
for (let loop of [inner, outer, regional]) {
  let joins = [];
  for (let p of paths.filter((p) => !p.loop)) {
    for (let end of [0, -1]) {
      let a = p.pts.at(end),
        hit = nearby(a.x, a.z).find((v) => v.p === loop && Math.abs(v.y - a.y) < 0.1);
      if (hit) joins.push({ a, s: hit.s });
    }
  }
  if (loop === regional) for (let x of [-3900, 3900]) joins.push({ a: node(x, 0), s: nearby(x, 0)[0].s });
  // Intermediate nodes keep navigation on the deck when the street
  // directly below is closer than the next ramp.
  if (loop !== regional) {
    for (let s = 0; s < loop.len; s += 80) {
      if (!joins.some((j) => Math.abs(j.s - s) < 1)) joins.push({ s, a: point(loop, s) });
    }
  }
  joins.sort((a, b) => a.s - b.s);
  joins.forEach(({ a, s }, i) => {
    let { a: b, s: end } = joins[(i + 1) % joins.length],
      l = (end - s + loop.len) % loop.len;
    let line = curve(Math.ceil(l / 20), (t) => point(loop, s + l * t));
    edge(a, b, l * 0.55, line, true);
    edge(b, a, l * 0.55, [...line].reverse(), true);
  });
}
for (let p of paths.filter((p) => !p.loop)) {
  const a = accesses.find((access) => access.ramps.includes(p)) ?? p.pts[0],
    b = p.pts.at(-1);
  edge(a, b, p.len * 0.7, p.pts, true);
  edge(b, a, p.len * 0.7, [...p.pts].reverse(), true);
}
// Both ramps share one street-level entrance, reachable from either block.
for (const a of accesses) {
  for (const x of [Math.floor(a.x / 200) * 200, Math.ceil(a.x / 200) * 200]) {
    const n = node(x, 0);
    edge(a, n);
    edge(n, a);
  }
}
export function route(q, d, motor = true) {
  if (d.yard) {
    if (Math.abs(q.x - buyer.x) < 22 && q.z > 17 && q.z < 60) return [q, d];
    return [...route(q, { x: buyer.x, z: 0 }, motor), { x: buyer.x, z: 18 }, d];
  }
  if (d.place && d.z > 18 && Math.abs(q.z) < 18) {
    return [...route(q, { x: d.x, z: 0 }, motor), d];
  }
  let nearest = (p) => {
    let pick,
      best = Infinity;
    for (let a of graph.keys()) {
      let n = dist(a, p) + Math.abs(a.y - (p.y ?? height(p.x, p.z))) * 15;
      if (n < best && (motor || (!a.s && a.y === height(a.x, a.z)))) {
        best = n;
        pick = a;
      }
    }
    return pick;
  };
  let a = nearest(q),
    b = nearest(d);
  if (Math.abs(q.z) < 18 && Math.abs(d.z) < 18 && Math.abs(q.y - height(q.x, q.z)) < 1)
    return [q, { x: q.x, z: 0 }, { x: d.x, z: 0 }, d];
  let costs = new Map([[a, 0]]),
    prev = new Map(),
    queue = [a];
  while (queue.length) {
    queue.sort((x, y) => costs.get(y) - costs.get(x));
    let u = queue.pop();
    if (u === b) break;
    for (let e of graph.get(u) || []) {
      if (!motor && e.motor) continue;
      let c = costs.get(u) + e.cost;
      if (c < (costs.get(e.b) ?? Infinity)) {
        costs.set(e.b, c);
        prev.set(e.b, [u, e.line]);
        queue.push(e.b);
      }
    }
  }
  let points = [d];
  while (prev.has(b)) {
    let [u, line] = prev.get(b);
    points.unshift(...line);
    b = u;
  }
  return [q, ...points];
}
