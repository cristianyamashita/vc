// The avenue along the beach with its promenade, the two roads that lead to it
// from the regional ring and the two resorts: one at the beach and one at the
// river, with a marina. Metres on the map. Only data and geometry, shared by the
// simulation, the map and the drawing.
import { connectRoad, roadDistance } from './spurs.js';

const { abs, ceil, hypot, round } = Math;
const quarter = (v) => round(v * 4) / 4;
// A smooth line through the points. Every coordinate is a multiple of 0.25, so
// that the ends of the pieces are exactly the same numbers.
function bend(points, step = 22) {
  const list = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]], before = points[i - 1] ?? a, after = points[i + 2] ?? b;
    const n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      list.push([0, 1].map((j) => quarter(
        0.5 * (2 * a[j] + (b[j] - before[j]) * t + (2 * before[j] - 5 * a[j] + 4 * b[j] - after[j]) * t * t + (3 * a[j] - before[j] - 3 * b[j] + after[j]) * t ** 3),
      )));
    }
  }
  return [...list, points.at(-1)];
}

// ------------------------------------------------------------------ Avenue
export const avenue = { id: 'seafront', name: 'seafront', z: 4826, half: 11, west: -4760, east: -128, y: 0 };
// Black and white stone between the avenue and the sand
export const promenade = { from: 4837, to: 4849, west: -4776, east: -112 };
// Both ends have a circle to turn around.
export const circles = [avenue.west, avenue.east].map((x) => ({ x, z: avenue.z, r: 19 }));
const crossing = { west: -2520, east: -175 };

// The roads from the ring. `station` is where they leave it.
export const accessRoads = [
  { id: 'west', name: 'seafront', station: 8880, y: 0, half: 7,
    bends: bend([[-2560, 3925], [-2590, 3990], [-2598, 4090], [-2584, 4230], [-2560, 4380], [-2538, 4540], [-2524, 4680], [-2520, 4770]]).concat([[-2520, 4800]]),
    gate: { x: crossing.west, z: avenue.z } },
  { id: 'east', name: 'seafront', station: 6584, y: 0, half: 7,
    bends: bend([[-319, 3960], [-316, 4050], [-307, 4170], [-292, 4290], [-276, 4400], [-262, 4520], [-240, 4620], [-212, 4704], [-188, 4766]]).concat([[-177, 4800]]),
    gate: { x: crossing.east, z: avenue.z } },
];

// ----------------------------------------------------------------- Resorts
// One building: the middle, the way its front looks and the number of storeys.
// The entrance is in the middle of the front. `rear` is a second one in the
// back wall, metres to the right as seen from the front.
export const storeys = { ground: 4.7, floor: 3.5, parapet: 1.05 };
export const house = { w: 60, d: 22 };
function block(x, z, nx, nz, levels, use, rear) {
  const h = storeys.ground + storeys.floor * (levels - 1);
  return { x, z, nx, nz, w: nx ? house.d : house.w, d: nx ? house.w : house.d, y: 0, h, levels, use, rear };
}
// From the front of a building to the map: `u` to its right, `f` outwards.
export const blockPoint = (b, u, f) => ({ x: b.x + b.nz * u + b.nx * (f + house.d / 2), z: b.z - b.nx * u + b.nz * (f + house.d / 2) });

const beachHouse = [
  block(-1555, 4701, 0, 1, 5, 'lobby', -9),
  block(-1596, 4720, 1, 0, 4, 'spa'),
  block(-1514, 4720, -1, 0, 4, 'dining'),
];
const riverHouse = [
  block(-165, 4460, 1, 0, 5, 'lobby', -9),
  block(-146, 4419, 0, 1, 4, 'dining'),
];
const rect = (x0, x1, z0, z1, more) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, ...more });
const strung = (x0, x1, step, draw) => Array.from({ length: round((x1 - x0) / step) + 1 }, (_, i) => draw(x0 + ((x1 - x0) * i) / round((x1 - x0) / step), i));

export const resorts = [
  {
    id: 'beach', name: 'costaDourada', view: 'sea', blocks: beachHouse,
    ground: rect(-1670, -1440, 4654, 4812),
    // A loop around the buildings, from the avenue and back to it
    drive: { half: 4, y: 0, road: [[-1660, avenue.z], [-1660, 4674], [-1450, 4674], [-1450, avenue.z]] },
    terrace: rect(-1585, -1525, 4712, 4806),
    // Circles and boxes that overlap make one pool. A bridge crosses it.
    pool: {
      deep: 1.15,
      parts: [rect(-1572, -1538, 4757, 4777), { x: -1570, z: 4767, r: 11 }, { x: -1540, z: 4767, r: 11 }, { x: -1555, z: 4756, r: 10 }],
      bridge: rect(-1556.6, -1553.4, 4744, 4780),
    },
    parking: rect(-1650, -1614, 4700, 4796),
    court: { x: -1478, z: 4738 },
    canopy: rect(-1575, -1553, 4667, 4690),
    bar: { x: -1535, z: 4794, a: 0 },
    sign: { x: -1668, z: 4809, a: 0 },
  },
  {
    id: 'river', name: 'rioSereno', view: 'river', blocks: riverHouse,
    ground: rect(-236, -80, 4391, 4529),
    drive: { half: 4, y: 0, road: [[-276, 4400], [-190, 4400], [-190, 4520], [-262, 4520]] },
    terrace: rect(-154, -100, 4430, 4504),
    pool: {
      deep: 1.15,
      parts: [rect(-137, -117, 4448, 4482), { x: -127, z: 4448, r: 10 }, { x: -127, z: 4482, r: 10 }],
      bridge: rect(-140, -114, 4463.4, 4466.6),
    },
    parking: rect(-236, -200, 4412, 4508),
    canopy: rect(-197, -176, 4458, 4480),
    bar: { x: -108, z: 4494, a: 1 },
    sign: { x: -246, z: 4389, a: 1 },
    marina: 4465,
  },
];
for (const r of resorts) {
  r.drive.road = r.drive.road.map(([x, z]) => ({ x, z }));
  const [main] = r.blocks, at = blockPoint(main, 0, 2);
  r.door = { ...at, floor: 'G', place: r.name };
  // Where a car stops, below the canopy
  r.arrival = { ...blockPoint(main, main.rear, -house.d - (r.id === 'beach' ? 16 : 14)), floor: 'G', place: r.name };
}
export const resortById = (id) => resorts.find((r) => r.id === id);
export const blocks = resorts.flatMap((r) => r.blocks.map((b, index) => Object.assign(b, { resort: r, index })));

// ------------------------------------------------------------------- Roads
const beach = resorts[0].drive.road, river = resorts[1].drive.road;
avenue.road = [avenue.west, crossing.west, beach[0].x, beach.at(-1).x, crossing.east, avenue.east].map((x) => ({ x, z: avenue.z }));
export const seaRoads = [...accessRoads, avenue, ...resorts.map((r) => r.drive)];
export function connectSeafront(sample) {
  for (const f of accessRoads) {
    f.gate.y = 0;
    connectRoad(f, sample(f.station));
  }
  for (const f of [avenue, ...resorts.map((r) => r.drive)]) {
    const [first, ...rest] = f.road;
    f.bends = rest.slice(0, -1).map(({ x, z }) => [x, z]);
    f.gate = { ...rest.at(-1), y: 0 };
    connectRoad(f, { ...first, y: 0, a: 0 });
  }
}
// The planted strip in the middle of the avenue. It opens at every road and
// at a few places in between, to turn around or to cross on foot.
const openings = [crossing.west, crossing.east, beach[0].x, beach.at(-1).x, ...strung(-4400, -2900, 375, (x) => x), -2090, -1555, -1080, -720, -400];
export const beds = [];
{
  const stops = [avenue.west + 24, ...openings.sort((a, b) => a - b), avenue.east - 24];
  for (let i = 1; i < stops.length; i++) {
    const lo = stops[i - 1] + (i > 1 ? 15 : 0), hi = stops[i] - (i < stops.length - 1 ? 15 : 0);
    if (hi - lo > 12) beds.push({ east: true, axis: avenue.z, lo, hi });
  }
}
export const crossings = [crossing.west - 13, crossing.east - 13, beach[0].x + 13, beach.at(-1).x - 13, -4400, -3650, -1555, -1272, -1080, -720];

// --------------------------------------------------------------- Furniture
export const palms = beds.flatMap(({ lo, hi }) => strung(lo + 8, hi - 8, 24, (x) => ({ x, z: avenue.z })));
const clear = (x, gap) => ![...crossings, ...accessRoads.map((f) => f.gate.x)].some((c) => abs(c - x) < gap);
export const lamps = strung(-4720, -160, 40, (x) => ({ x, z: 4838.1 })).filter((o) => clear(o.x, 4));
export const seats = strung(-4700, -180, 80, (x) => ({ x, z: 4846.6, a: Math.PI / 2 })).filter((o) => clear(o.x, 5));
// Coconut water and umbrellas, on the sand side of the promenade
export const kiosks = [-4300, -3620, -2990, -2470, -1840, -1330, -900, -330].map((x) => ({ x, z: 4844.4, w: 4.4, d: 3.4, h: 2.9 }));

const inBox = (b, x, z, r = 0) => abs(x - b.x) < b.w / 2 + r && abs(z - b.z) < b.d / 2 + r;
const inPart = (o, x, z, r) => (o.r ? hypot(x - o.x, z - o.z) < o.r + r : inBox(o, x, z, r));
// Sun loungers in pairs around a pool, each pair with its parasol, all of them
// turned to the water.
function loungers(r) {
  const { pool, terrace } = r, list = [];
  const water = (x, z, gap) => pool.parts.some((o) => inPart(o, x, z, gap)) || inBox(pool.bridge, x, z, gap + 1);
  const steps = r.id === 'beach'
    ? [...strung(-1581, -1529, 6.5, (x) => [x, 4782.6, 0, -1]), ...strung(4744, 4750, 6, (z) => [-1577, z, 1, 0]), ...strung(4744, 4750, 6, (z) => [-1533, z, -1, 0])]
    : [...strung(4441, 4489, 6.5, (z) => [-111.6, z, -1, 0]), ...strung(4441, 4489, 6.5, (z) => [-143.4, z, 1, 0])];
  for (const [x, z, fx, fz] of steps)
    if (!water(x, z, 1.7) && inBox(terrace, x, z, -1.6)) list.push({ x, z, fx, fz, w: fx ? 2 : 2.4, d: fx ? 2.4 : 2 });
  return list;
}
for (const r of resorts) {
  r.loungers = loungers(r);
  r.bays = [-1, 1].flatMap((s) => strung(r.parking.z - r.parking.d / 2 + 2.4, r.parking.z + r.parking.d / 2 - 2.4, 3, (z) => ({
    x: r.parking.x + s * (r.parking.w / 2 - 3.2), z, a: s > 0 ? Math.PI : 0,
  })));
}
// Clipped hedges, low enough to jump over
const [sands, quiet] = resorts;
sands.hedges = [
  rect(-1652, -1587, 4807.4, 4808.6), rect(-1582, -1558, 4807.4, 4808.6), rect(-1552, -1528, 4807.4, 4808.6), rect(-1523, -1458, 4807.4, 4808.6),
  rect(-1611.6, -1610.4, 4700, 4796), rect(-1499.6, -1498.4, 4700, 4796),
];
quiet.hedges = [rect(-184, -112, 4400.6, 4401.8), rect(-184, -156, 4506.4, 4507.6), rect(-150, -104, 4506.4, 4507.6), rect(-197.6, -196.4, 4484, 4506)];
sands.trees = [
  ...strung(-1648, -1462, 15.5, (x) => [x, 4662]), ...strung(-1606, -1504, 17, (x) => [x, 4802.6]).filter(([x]) => abs(x + 1555) > 8),
  ...strung(4690, 4798, 18, (z) => [-1503.6, z]).slice(4), ...[-1488, -1472].flatMap((x) => [[x, 4776], [x + 6, 4790]]),
  [-1583, 4738], [-1527, 4738], [-1566, 4738], [-1544, 4738],
];
quiet.trees = [
  ...strung(-228, -100, 16, (x) => [x, 4395.6]), ...strung(-228, -100, 16, (x) => [x, 4524.6]).slice(3),
  [-150, 4500], [-134, 4500], [-118, 4500], [-103, 4440], [-103, 4457], [-103, 4474], [-184, 4414], [-184, 4432], [-184, 4446], [-184, 4492],
];
export const gardens = resorts.flatMap((r) => r.trees.map(([x, z]) => ({ x, z })));

// Up on a roof: the top of the elevator and the machines
export function plant(b) {
  const box = (u, f, w, d, h) => ({ ...blockPoint(b, u, f), w: b.nx ? d : w, d: b.nx ? w : d, h });
  return [box(5.2, -18.6, 4.6, 4.2, 2.6), box(-14, -15, 3, 2, 1.4), box(-19, -15, 3, 2, 1.4), box(18, -15, 3, 2, 1.4)];
}

// The pier of the marina, its two arms and the boats that belong to the guests.
// Nobody can take those, and they are in the way of a boat.
export const pontoon = { reach: 30, wide: 3.8, arms: [-11, 11], long: 44 };
export function marinaPlan(bank) {
  const x = bank + pontoon.reach, z = quiet.marina;
  const arm = { x: bank + pontoon.reach - 1.2, z, w: 2.4, d: pontoon.long };
  const moored = [-17.5, -10.5, 10.5, 17.5].map((v, i) => ({ x: x + 5.4, z: z + v, w: 9.6, d: 3.4, a: 0, big: i === 0 || i === 3 }));
  return { x, z, arm, moored };
}

// ------------------------------------------------------------------- Solid
// Columns of a canopy and of the bars, boxes on the map
function canopyPosts({ canopy: c }) {
  const list = [];
  for (const s of [-1, 1]) for (const k of [-1, 1]) list.push({ x: c.x + s * (c.w / 2 - 0.6), z: c.z + k * (c.d / 2 - 0.6), w: 0.7, d: 0.7, y: 0, h: 4.7 });
  return list;
}
export function seafrontWalls() {
  const list = [];
  for (const b of blocks) list.push({ x: b.x, z: b.z, w: b.w, d: b.d, y: 0, h: b.h, resort: b.resort.id });
  for (const r of resorts) {
    // Only the posts beside the drive stand on the ground of the buildings.
    list.push(...canopyPosts(r));
    for (const o of r.loungers) list.push({ x: o.x, z: o.z, w: o.w, d: o.d, y: 0, low: 0.42 });
    for (const o of r.hedges) list.push({ ...o, y: 0, low: 0.95 });
    const { x, z, a } = r.bar, long = 6, deep = 3.2;
    list.push({ x, z, w: a ? deep : long, d: a ? long : deep, y: 0, h: 3.4 });
    list.push({ x: r.sign.x, z: r.sign.z, w: r.sign.a ? 0.7 : 7, d: r.sign.a ? 7 : 0.7, y: 0, h: 2.1 });
  }
  for (const k of kiosks) list.push({ x: k.x, z: k.z, w: k.w, d: k.d, y: -0.15, h: k.h });
  return list;
}

// ------------------------------------------------------------------- Water
// How far below the terrace the floor of a pool is, 0 outside of it.
export function poolDepth(x, z) {
  if (z < 4300 || z > 4800 || x > 0 || x < -1700) return 0;
  for (const r of resorts) {
    if (!inBox(r.ground, x, z)) continue;
    const { pool } = r;
    if (inBox(pool.bridge, x, z) || !pool.parts.some((o) => inPart(o, x, z, 0))) return 0;
    return pool.deep;
  }
  return 0;
}
// Keeps cars out of the water, together with its bridge.
export function poolside(x, z, r = 0) {
  if (z < 4300 || z > 4800 || x > 0 || x < -1700) return false;
  return resorts.some(({ pool }) => pool.parts.some((o) => inPart(o, x, z, r)) || inBox(pool.bridge, x, z, r));
}
export const swimming = (p) => p.floor === 'G' && p.y < -0.6 && poolDepth(p.x, p.z) > 0;

// ------------------------------------------------------------------ Ground
// Neither trees nor grass on any of it.
export function onSeafront(x, z) {
  if (z < 3850 || x > 0) return false;
  if (z > 4796) return x > promenade.west - 24 && x < promenade.east + 24 && z < 4853;
  if (resorts.some((r) => inBox(r.ground, x, z, 3))) return true;
  // The bank in front of the marina
  if (x > -110 && abs(z - quiet.marina) < 42) return true;
  return [...accessRoads, quiet.drive].some((f) => f.segments && roadDistance(f, x, z).d < 13);
}
export const resortNear = (q, far) => resorts.find((r) => inBox(r.ground, q.x, q.z, far));
export const onAvenue = (q) => abs(q.z - avenue.z) < 40 && q.x < avenue.east + 40;

// The front door of a block and the one in its back wall, for addresses.js
export const doorsOf = (b) => ({ front: blockPoint(b, 0, 0), rear: b.rear === undefined ? undefined : blockPoint(b, b.rear, -house.d) });
