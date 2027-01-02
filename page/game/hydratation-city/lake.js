// The lake west of the river, with the arm that boats come in through, the road
// around it with its high bridge, and the five mansions on the shore with their
// piers. Metres on the map. Only data and geometry, shared by the simulation, the
// map and the drawing. Nothing here knows the rest of the world.
import { sea } from './shore.js';
import { bend, boxDistance, connectRoad, roadDistance, smooth } from './spurs.js';

const { abs, floor, hypot, max, min, sign } = Math;
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------- Shore
// Straight in front of each house, so that its beach and pier are square to it.
export const outline = bend([
  [-548, 3190], [-596, 3118], [-690, 3080], [-750, 3080], [-810, 3080], [-900, 3030], [-990, 2980], [-1050, 2980], [-1110, 2980],
  [-1200, 2966], [-1290, 3000], [-1350, 3000], [-1410, 3000], [-1510, 3068], [-1588, 3200], [-1622, 3373], [-1584, 3550], [-1500, 3672],
  [-1410, 3720], [-1350, 3720], [-1290, 3720], [-1180, 3776], [-1080, 3838], [-990, 3846], [-910, 3820], [-850, 3820], [-790, 3820],
  [-690, 3774], [-602, 3690], [-552, 3570], [-530, 3440], [-524, 3310], [-548, 3190],
], 16);
// The arm from the lake to the river: the middle of it and half of its width
const arm = [
  [-600, 3385, 60], [-545, 3372, 42], [-490, 3361, 29], [-420, 3350, 24], [-340, 3334, 24], [-260, 3316, 25], [-190, 3303, 27], [-140, 3296, 32], [-96, 3291, 42], [-50, 3289, 52],
];
// Two shores that meet are rounded off this much.
const soft = 22;

// Distance to the shore on a grid of 5 m, negative on the water. The feet, the
// wheels, the boats and the drawing all read the same numbers.
export const cell = 5;
export const bounds = { x0: -1725, x1: -50, z0: 2860, z1: 3950 };
const columns = (bounds.x1 - bounds.x0) / cell + 1, rows = (bounds.z1 - bounds.z0) / cell + 1;
const grid = new Float32Array(columns * rows);
{
  const legs = outline.slice(1).map(([X, Z], i) => {
    const [x, z] = outline[i], dx = X - x, dz = Z - z;
    return { x, z, dx, dz, l: dx * dx + dz * dz };
  }).filter((o) => o.l);
  const reaches = arm.slice(1).map(([X, Z, R], i) => {
    const [x, z, r] = arm[i], dx = X - x, dz = Z - z;
    return { x, z, r, dx, dz, dr: R - r, l: dx * dx + dz * dz };
  });
  const along = (o, x, z) => {
    const t = ((x - o.x) * o.dx + (z - o.z) * o.dz) / o.l;
    return t < 0 ? 0 : t > 1 ? 1 : t;
  };
  // 73,000 points: no objects in here
  const square = (o, t, x, z) => { const u = x - o.x - t * o.dx, v = z - o.z - t * o.dz; return u * u + v * v; };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const x = bounds.x0 + i * cell, z = bounds.z0 + j * cell;
      let best = Infinity, inside = false, canal = Infinity;
      for (const o of legs) {
        const d = square(o, along(o, x, z), x, z);
        if (d < best) best = d;
        if (o.z > z !== o.z + o.dz > z && x < o.x + ((z - o.z) * o.dx) / o.dz) inside = !inside;
      }
      for (const o of reaches) {
        const t = along(o, x, z), d = Math.sqrt(square(o, t, x, z)) - o.r - t * o.dr;
        if (d < canal) canal = d;
      }
      const lake = (inside ? -1 : 1) * Math.sqrt(best), h = max(0, soft - abs(lake - canal)) / soft;
      grid[j * columns + i] = min(lake, canal) - (h * h * soft) / 4;
    }
}
// Metres from the shore: negative on the water. Far away it is only a large number.
export function lakeDistance(x, z) {
  const u = (x - bounds.x0) / cell, v = (z - bounds.z0) / cell;
  if (!(u >= 0 && v >= 0 && u < columns - 1 && v < rows - 1)) return 999;
  const i = floor(u), j = floor(v), k = j * columns + i, s = u - i, t = v - j;
  return lerp(lerp(grid[k], grid[k + 1], s), lerp(grid[k + columns], grid[k + columns + 1], s), t);
}
export const onWater = (x, z) => lakeDistance(x, z) < 0;
// The way out of the water, or away from it
export function offshore(x, z) {
  const u = lakeDistance(x + 4, z) - lakeDistance(x - 4, z), v = lakeDistance(x, z + 4) - lakeDistance(x, z - 4), d = hypot(u, v) || 1;
  return { x: u / d, z: v / d };
}
// A beach of this width goes down to the water, and the bed on from there.
export const beach = 18, deepest = 7.5;
export function lakeLand(x, z, land) {
  const d = lakeDistance(x, z);
  if (d >= beach) return land;
  if (d <= 0) return sea;
  const t = d / beach;
  return lerp(sea, land, (1 - (1 - t) ** 2 + smooth(t)) / 2);
}
// The bottom, for whoever swims and for the drawing
export const lakeBed = (d) => sea - min(deepest - 2.9, -d * 0.17);

// ------------------------------------------------------------------- Roads
// From one end of the bridge around the whole lake to the other one
const north = [-1200, 2868], southWest = [-1130, 3925], southEast = [-530, 3740];
const gates = { north: [-420, 3206], south: [-420, 3494] };
export const lakeRoad = { id: 'lake', name: 'lake', y: 0, half: 7, lake: true };
// Nearly straight in front of every house
const around = [
  ...bend([gates.north, [-424, 3160], [-452, 3092], [-540, 3010], [-645, 2967], [-695, 2960], [-750, 2960], [-805, 2960], [-850, 2946], [-945, 2872], [-995, 2860], [-1050, 2860], [-1105, 2860], [-1150, 2862], north], 24),
  ...bend([north, [-1250, 2876], [-1295, 2880], [-1350, 2880], [-1405, 2880], [-1450, 2890], [-1560, 2964], [-1676, 3130], [-1736, 3373], [-1694, 3610], [-1576, 3776], [-1455, 3832], [-1405, 3840], [-1350, 3840], [-1295, 3840], [-1250, 3852], southWest], 24).slice(1),
  ...bend([southWest, [-1040, 3944], [-950, 3941], [-905, 3940], [-850, 3940], [-795, 3940], [-750, 3930], [-640, 3868], southEast], 24).slice(1),
  ...bend([southEast, [-462, 3640], [-424, 3540], gates.south], 24).slice(1),
];
lakeRoad.road = around.map(([x, z]) => ({ x, z }));
// Where the two branches of the exit from the expressway reach the ground
export const exitHub = { x: -1200, z: 2786, y: 0, a: -Math.PI / 2 };
export const exitRoad = { id: 'lakeExit', name: 'lake', y: 0, half: 7, lake: true, road: [{ x: north[0], z: north[1] }, { x: exitHub.x, z: exitHub.z }] };
// `center`: metres along the expressway
export const exit = { id: 'lake', on: 'SW', center: 1100 };
// The two roads from the regional ring. seafront.js counts them with its own.
export const lakeAccess = [
  { id: 'lakeWest', name: 'lake', station: 7441, y: 0, half: 7, lake: true, bends: bend([[-1143, 4095], [-1134, 4030], [-1130, 3975]], 24), gate: { x: southWest[0], z: southWest[1] } },
  { id: 'lakeEast', name: 'lake', station: 6731, y: 0, half: 7, lake: true, bends: bend([[-475, 3905], [-496, 3840], [-518, 3780]], 24), gate: { x: southEast[0], z: southEast[1] } },
];
// The bridge over the arm. Its deck stays level above the whole channel, and a
// boat has more than eight metres of air below it.
export const bridge = { id: 'LB', x: -420, z0: gates.north[1], z1: gates.south[1], mid: 3350, level: 32, top: 7.4, width: 14 };
export function bridgeLine() {
  const list = [], ramp = (bridge.z1 - bridge.z0) / 2 - bridge.level;
  for (let z = bridge.z0; z <= bridge.z1; z += 4) {
    const t = min(1, (bridge.z1 - bridge.z0 - 2 * abs(z - bridge.mid)) / 2 / ramp);
    list.push({ x: bridge.x, z, y: bridge.top * smooth(t) });
  }
  return list;
}
// Two rows of columns beside the channel, on the land
export const clearChannel = (x, z) => lakeDistance(x, z) > 3;

// ------------------------------------------------------------------ Houses
// `price` is what the real estate office asks, `out` the way to the water. Local metres: `u` to the east, `v` to the water.
export const plot = { half: 46, front: -47.5, back: 36 };
const street = 60; // from the middle of a house to the middle of its road, and to the shore
export const mansions = [
  { id: 'aurora', x: -1350, z: 2940, out: 1, style: 0, extra: 'padel', price: 1500000 },
  { id: 'brisa', x: -1050, z: 2920, out: 1, style: 1, extra: 'zen', price: 1200000 },
  { id: 'coral', x: -750, z: 3020, out: 1, style: 2, extra: 'helipad', price: 2000000 },
  { id: 'duna', x: -1350, z: 3780, out: -1, style: 3, extra: 'golf', price: 1350000 },
  { id: 'estrela', x: -850, z: 3880, out: -1, style: 4, extra: 'cinema', price: 1650000 },
];
// Through one gate, past the front door and out by the other one
const sweep = { u: [-20.62, 18.5], v: -24 };
for (const h of mansions) {
  const ends = sweep.u.map((u) => {
    const x = h.x + u, { road } = lakeRoad;
    const i = road.findIndex((q, i) => i && (q.x - x) * (road[i - 1].x - x) <= 0 && abs(q.z - h.z) < 90);
    const [a, b] = [road[i - 1], road[i]], q = { x, z: lerp(a.z, b.z, (x - a.x) / (b.x - a.x)) };
    if (q.x !== a.x && q.x !== b.x) road.splice(i, 0, q);
    return { ...q };
  });
  const turn = sweep.u.map((u) => ({ x: h.x + u, z: h.z + h.out * sweep.v }));
  h.sweep = { id: h.id, name: 'lake', y: 0, half: 3.5, lake: true, road: [ends[0], turn[0], { x: h.x - 1, z: turn[0].z }, turn[1], ends[1]] };
}
export const lakeRoads = [lakeRoad, exitRoad, ...mansions.map((h) => h.sweep)];
for (const f of lakeRoads) {
  const [first, ...rest] = f.road;
  f.bends = rest.slice(0, -1).map(({ x, z }) => [x, z]);
  f.gate = { ...rest.at(-1), y: 0 };
  connectRoad(f, { ...first, y: 0, a: 0 });
}
export const place = (h, u, v) => ({ x: h.x + u, z: h.z + h.out * v });
// A box in the garden: its middle and its size
export const box = (h, u, v, w, d, more) => ({ ...place(h, u, v), w, d, ...more });
// Where things stand, the same for every house. The garage is planned beside the
// west wall of the house, and its drive is the first of the two gates.
export const layout = {
  court: { u: -1, v: -30.5, w: 44, d: 23 },
  fountain: { u: -1, v: -34.2, r: 3, island: 4.6 },
  gates: [-20.62, 18.5], gate: 8.5,
  drive: { u: 18.5, w: 5, from: -53, to: -42 },
  bays: { u: 24, v: -30.5, w: 6, d: 21, count: 6 },
  spa: { u: 27, v: 2, w: 11, d: 9 },
  fire: { u: -22, v: 29, r: 4.4 },
  bar: { u: 22, v: 28, w: 8, d: 5 },
  extra: { u: -35, v: 8 },
};
// The pier: from the beach over the water, with a wide end to lie in the sun
export const pier = { top: sea + 1.3, from: 53.4, end: 88, half: 1.5, head: { half: 9, from: 80, to: 89 } };
export const yacht = { u: 15.5, v: 76, w: 5, d: 15 };
// The round sofa at the fire, from one end to the other, and the rows of the cinema
export const roundSofa = { count: 11, r: layout.fire.r - 0.9, at: (i) => -0.35 + (i * (Math.PI + 0.7)) / 10 };
export const cinemaRows = [0, 4.2, 8.4], pillows = [-2.7, -0.9, 0.9, 2.7];
// Where people sit outside, for places.js: on both sofas and in the hot tub
function seatsAt(h) {
  const { cos, sin, PI, atan2 } = Math, { fire, spa, extra } = layout, list = [];
  const add = (u, v, to, more) => {
    const q = place(h, u, v), o = place(h, ...to);
    list.push({ ...q, a: atan2(o.z - q.z, o.x - q.x), ...more });
  };
  const sofa = { seat: 0.48, lean: 0.2, rests: { back: [0.42, 0.42], arms: [0, 0], high: 0.16 } };
  for (let i = 0; i < roundSofa.count; i++) {
    const a = roundSofa.at(i), r = roundSofa.r - 0.07;
    add(fire.u + r * cos(a), fire.v + r * sin(a), [fire.u, fire.v], sofa);
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * PI) / 3, u = spa.u + 2, { v } = spa;
    add(u + 0.95 * cos(a), v + 0.95 * sin(a), [u, v], { seat: 0.2, lean: 0.25, bath: { legs: 0.65, rim: [0.36, 0.44, 0.44] } });
  }
  // Two between each pair of pillows and one at each end, all towards the screen
  if (h.extra === 'cinema') for (const t of cinemaRows) for (const u of [-3.4, -2.13, -1.47, -0.33, 0.33, 1.47, 2.13, 3.4])
    add(extra.u + u, extra.v + t - 0.07, [extra.u + u, extra.v - 10], sofa);
  return list;
}
for (const h of mansions) {
  h.facing = -h.out;
  h.street = h.z - h.out * street;
  h.name = 'lake_' + h.id;
  h.ground = box(h, 0, (plot.back + plot.front) / 2, 2 * plot.half, plot.back - plot.front);
  h.court = box(h, layout.court.u, layout.court.v, layout.court.w, layout.court.d);
  h.drive = box(h, layout.drive.u, (layout.drive.from + layout.drive.to) / 2, layout.drive.w, layout.drive.to - layout.drive.from);
  h.parking = box(h, layout.bays.u, layout.bays.v, layout.bays.w, layout.bays.d);
  h.bays = Array.from({ length: layout.bays.count }, (_, i) => ({
    ...place(h, layout.bays.u, layout.bays.v + (i - (layout.bays.count - 1) / 2) * 3.5), a: Math.PI,
  }));
  h.pier = [
    box(h, 0, (pier.from + pier.head.from) / 2, 2 * pier.half, pier.head.from - pier.from, { top: pier.top }),
    box(h, 0, (pier.head.from + pier.head.to) / 2, 2 * pier.head.half, pier.head.to - pier.head.from, { top: pier.top }),
  ];
  // The way out of the water: a platform right at the surface and two steps
  h.ladder = [[89.4, 0.8, sea + 0.84], [90.2, 0.8, sea + 0.4], [91.5, 1.8, sea - 0.03]].map(([v, d, top]) => box(h, -5, v, 3, d, { top, step: true }));
  h.yacht = box(h, yacht.u, yacht.v, yacht.w, yacht.d);
  // On the way in by car, and where somebody steps ashore
  h.arrival = { ...place(h, -1, sweep.v), floor: 'G', place: h.name };
  h.dock = { ...place(h, 0, 82), berth: place(h, -13.5, 84), a: (-h.out * Math.PI) / 2 };
  // Sun loungers on the head of the pier and on the sand
  h.loungers = [
    ...[3, 5.2, 7.4].map((u) => ({ ...box(h, u, 86.4, 0.8, 2, { y: pier.top, low: 0.4 }) })),
    ...[-13.74, -11.76, 11.76, 13.74].map((u) => ({ ...box(h, u, 45, 0.8, 2, { low: 0.4 }) })),
  ];
  h.seats = seatsAt(h);
  h.palms = [
    ...[-30, -16, 9, 27].map((u) => place(h, u, 46 + (u % 3))), ...[-28.5, -12, 10, 27].map((u) => place(h, u, -44.6)),
    ...[-43, 43].flatMap((u) => [-38, -22, 20, 33].map((v) => place(h, u, v))), place(h, -12.5, 33), place(h, 12.5, 33),
  ];
}
export const mansionAt = (x, z, r = 0) => mansions.find((h) => boxDistance(h.ground, x, z) < r);
// On its land, its beach or its pier
export const mansionNear = (q, r = 0) =>
  mansions.find((h) => abs(q.x - h.x) < plot.half + r && (q.z - h.z) * h.out > plot.front - r && (q.z - h.z) * h.out < pier.head.to + r);
export const shorefront = { name: 'lake', x: -1050, z: 3400, arrival: { x: north[0], z: north[1], floor: 'G', place: 'lake' } };

// What one walks on over the water, for yard-pools.js
export const planks = mansions.flatMap((h) => [...h.pier, ...h.ladder]);
const on = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;
export const plankAt = (x, z) => (x < bounds.x1 && z > bounds.z0 && z < bounds.z1 ? planks.find((o) => on(o, x, z, 1e-6)) : undefined);
// Whether a boat of this radius meets a pier or a yacht
export const planksBlock = (x, z, r) => mansions.some((h) => on(h.yacht, x, z, r) || [...h.pier, ...h.ladder].some((o) => on(o, x, z, r)));
// The way of a boat is free: the shore keeps its distance as well.
export const sails = (x, z, r) => lakeDistance(x, z) < -r - 1.5 && !planksBlock(x, z, r);

// ------------------------------------------------------------------- Solid
// The wall around the land, lower than the trees behind it, with the two gates
export const fence = { h: 2.1, skin: 0.35, pillar: 0.9 };
export function fenceOf(h) {
  const { half, front, back } = plot, list = [], { skin } = fence;
  const cuts = layout.gates.flatMap((u) => [u - layout.gate / 2, u + layout.gate / 2]);
  const edges = [-half, ...cuts, half];
  for (let i = 0; i < edges.length; i += 2) list.push(box(h, (edges[i] + edges[i + 1]) / 2, front, edges[i + 1] - edges[i], skin));
  for (const s of [-1, 1]) list.push(box(h, s * half, (front + back) / 2, skin, back - front));
  return list;
}
export const pillarsOf = (h) => layout.gates.flatMap((u) => [-1, 1].map((s) => box(h, u + s * (layout.gate / 2 + fence.pillar / 2), plot.front, fence.pillar, fence.pillar)));
// The pavilion with the hot tub: three walls of glass, open to the lake
export function spaOf(h) {
  const { u, v, w, d } = layout.spa;
  return [box(h, u, v - d / 2, w, 0.16), ...[-1, 1].map((s) => box(h, u + (s * w) / 2, v, 0.16, d))];
}
export const carportPosts = (h) => [-1, 0, 1].map((k) => box(h, layout.bays.u + layout.bays.w / 2 + 0.2, layout.bays.v + k * (layout.bays.d / 2 - 0.2), 0.24, 0.24));
export function lakeWalls() {
  const list = [];
  for (const h of mansions) {
    const solid = (o, high) => list.push({ x: o.x, z: o.z, w: o.w, d: o.d, y: 0, h: high });
    const low = (o, high) => list.push({ x: o.x, z: o.z, w: o.w, d: o.d, y: o.y ?? 0, low: high });
    for (const o of fenceOf(h)) solid(o, fence.h);
    for (const o of pillarsOf(h)) solid(o, 2.7);
    for (const o of spaOf(h)) solid(o, 3.1);
    for (const o of carportPosts(h)) solid(o, 2.7);
    const { fountain, fire, bar, spa } = layout;
    low(box(h, fountain.u, fountain.v, 2 * fountain.r * 0.92, 2 * fountain.r * 0.92), 0.6);
    low(box(h, spa.u + 2, spa.v, 3, 3), 0.55);
    low(box(h, fire.u, fire.v, 1.6, 1.6), 0.5);
    low(box(h, bar.u, bar.v - 1.2, bar.w - 1.4, 0.8), 1.12);
    for (const o of h.loungers) low(o, 0.4);
    for (const o of porticoOf(h)) solid(o, 4.3);
    for (const o of extraWalls(h)) (o.h ? solid(o, o.h) : low(o, o.low));
  }
  // The ramps of the bridge are solid below the deck until one can pass there.
  for (const s of [-1, 1]) for (const o of abutments()) list.push({ x: bridge.x + s * (bridge.width / 2 - 0.3), z: o.z, w: 0.5, d: o.d, y: 0, h: o.h });
  return list;
}
// The roof over the place where cars stop, on four columns
export const porticoOf = (h) => [-5.6, -3, 3, 5.6].map((u) => box(h, u, -17.4, 0.5, 0.5));
// Each house has something that the others do not.
export const padel = { w: 10, d: 20, h: 3 };
export function extraWalls(h) {
  const { u, v } = layout.extra;
  if (h.extra === 'padel') {
    const { w, d } = padel, out = [-1, 1].map((s) => box(h, u, v + (s * d) / 2, w, 0.14, { h: padel.h }));
    // Open in the middle of the sides, where the net is
    for (const s of [-1, 1]) for (const k of [-1, 1]) out.push(box(h, u + (s * w) / 2, v + k * (d / 2 - 4), 0.14, 8, { h: padel.h }));
    return [...out, box(h, u, v, w, 0.1, { low: 0.9 })];
  }
  if (h.extra === 'zen') return [[-3, -6, 2.2], [2.6, 1, 1.6], [-1.5, 7, 1.9]].map(([a, b, r]) => box(h, u + a, v + b, r, r, { low: 0.8 }));
  if (h.extra === 'cinema') return [box(h, u, v - 10, 9, 0.4, { h: 5.6 }), ...cinemaRows.map((k) => box(h, u, v + k, 7.6, 1, { low: 0.45 }))];
  return [];
}
// Closed sides of the two ramps, in steps along them
export function abutments() {
  const list = [], line = bridgeLine();
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], h = min(a.y, b.y) - 0.3;
    if (h > 0.5 && h < 4.2) list.push({ z: (a.z + b.z) / 2, d: b.z - a.z, h });
  }
  return list;
}

// ------------------------------------------------------------------ Ground
// Neither trees nor grass of the countryside on any of it
export function onLake(x, z, margin = 6) {
  if (x < -1790 || x > -60 || z < 2760 || z > 4170) return false;
  return lakeDistance(x, z) < beach + margin || !!mansionAt(x, z, margin) ||
    [...lakeRoads, ...lakeAccess].some((f) => f.segments && roadDistance(f, x, z).d < f.half + margin) ||
    (abs(x - bridge.x) < bridge.width / 2 + margin && z > bridge.z0 && z < bridge.z1);
}
export const lakeNear = (q, r = 60) => lakeDistance(q.x, q.z) < r;
// The nearest land, this far from the water, for a car or a crew on the way out
export function ashore(x, z, away = beach + 5) {
  for (let i = 0; i < 90; i++) {
    const d = away - lakeDistance(x, z);
    if (d < 0.5) break;
    const o = offshore(x, z);
    x += o.x * min(d, 12);
    z += o.z * min(d, 12);
  }
  return { x, z, out: offshore(x, z) };
}

// ------------------------------------------------------------- Lamps and trees
// Every so many metres along a road, to its right: negative is the left.
function beside(f, step, side, visit) {
  for (let s = step / 2, i = 0; s < f.roadLength; s += step, i++) {
    const q = f.segments.findLast((o) => o.s <= s), t = (s - q.s) / q.len;
    visit(q.a.x + q.dx * t - (q.dz / q.len) * side, q.a.z + q.dz * t + (q.dx / q.len) * side, i);
  }
}
// world.js connects the two from the south later on. Their ends are close to these.
const ahead = lakeAccess.map((f, i) => {
  const copy = { ...f, station: undefined };
  connectRoad(copy, { x: [-1148, -465][i], z: [4135, 3944][i], y: 0, a: 0 });
  return copy;
});
const offRoad = (x, z, r) => [...lakeRoads, ...ahead].every((f) => roadDistance(f, x, z).d > f.half + r) &&
  !(abs(x - bridge.x) < bridge.width / 2 + r && z > bridge.z0 - 4 && z < bridge.z1 + 4);
export const lamps = [], trees = [];
// Clockwise around the lake, the water is on the left.
beside(lakeRoad, 42, 8.3, (x, z) => offRoad(x, z, 1) && lamps.push({ x, z }));
{
  let seed = 4127;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const grow = (x, z, k) => {
    if (!offRoad(x, z, 4.5) || lakeDistance(x, z) < 20 || mansionAt(x, z, 4) || z > 4020 || z < 2800) return;
    if ([...trees, ...lamps].some((o) => hypot(o.x - x, o.z - z) < 6)) return;
    // The ramps of the exit are above.
    if (abs(x - exitHub.x) < 40 && z < 2868) return;
    trees.push({ x, z, k, flower: rnd() < 0.16 });
  };
  for (const side of [15, 28, -17, -32]) beside(lakeRoad, 27, side, (x, z) => grow(x + 9 * rnd() - 4.5, z + 9 * rnd() - 4.5, 0.95 + 0.75 * rnd()));
  for (const h of mansions) for (const u of [-38.5, 36, 41]) for (const v of [-28, -12, 14, 27]) if (u > 0 || h.extra === 'zen' || v < -20) trees.push({ ...place(h, u + rnd() * 2, v + rnd() * 3), k: 0.85 + 0.35 * rnd(), flower: rnd() < 0.3, garden: h.id });
}
