// The villas of Sora and Laguna, all with the same plan: hall with its stairs,
// living room, kitchen, office and gym below, three bedrooms above, a veranda
// and a balcony towards the garden. Local metres from the middle of the house
// and from its floor: the street is on the -z side, the garden on the +z side.
// The drawing, the feet, the camera and the shots use the same list, through
// house-plan.js. No Three.js here, the room server runs it too.
import { hop, layStones, outdoor } from './yard-pools.js';

const { abs, ceil, cos, floor, hypot, max, min, sin } = Math;

export const half = { x: 14, z: 10 };
// The floor above, the ceilings, the top of the walls and of the roof
export const high = 3.5, ceilings = [3.2, 6.7], roof = 7.05, eaves = 6.6;
export const veranda = { to: 14.6 }, porch = { x: 3, to: 12.4, canopy: 2.95 };
export const balcony = { x: 13.92, z: 14.52, rail: 1.05 };
// Up from the hall towards the garden
export const stair = { x: -4.15, half: 0.75, foot: -8.6, top: -2.4, steps: 20 };
export const rise = (z) => (high * (z - stair.foot)) / (stair.top - stair.foot);
// The hall is open up to the roof. What is left of the floor above, as
// [x0, x1, z0, z1].
const well = { x0: stair.x - stair.half, x1: 5, z: -3.6 }, edge = stair.x + stair.half;
export const slabs = [
  [-13.8, well.x0, -9.8, 9.8],
  [well.x1, 13.8, -9.8, 9.8],
  [edge, well.x1, well.z, 9.8],
  [well.x0, edge, stair.top, 9.8],
];
const thick = 0.2, partition = 0.14;

// ------------------------------------------------------------- Outer walls
// Each one runs along x or z at `at`. Its holes are [from, to, low, high, what].
const wall = (level, axis, at, from, to, holes) => ({ level, axis, at, from, to, holes });
const X = half.x - thick / 2, Z = half.z - thick / 2;
const glazed = (x0, d0, d1, x1) => [[x0, d0, 0.04, 2.75, 'glass'], [d0, d1, 0, 2.75, 'door'], [d1, x1, 0.04, 2.75, 'glass']];
// A fixed pane beside a sash that opens
const pair = (a, sash, b, y0 = 0.85, y1 = 2.6) => (sash < 0 ? [[a, (a + b) / 2, y0, y1, 'window'], [(a + b) / 2, b, y0, y1, 'glass']] : [[a, (a + b) / 2, y0, y1, 'glass'], [(a + b) / 2, b, y0, y1, 'window']]);
export const outer = [
  // Towards the garden
  wall(0, 'x', Z, -14, 14, [...glazed(-13.2, -10.8, -8.4, -6), ...glazed(-5.2, -1.2, 1.2, 5.2), ...glazed(6, 8.4, 10.8, 13.2)]),
  wall(1, 'x', Z, -14, 14, [...glazed(-13.2, -10.8, -8.4, -6), ...glazed(-2.6, -0.7, 0.7, 2.6), ...glazed(6, 8.4, 10.8, 13.2)]),
  // Towards the street
  wall(0, 'x', -Z, -14, 14, [...pair(-12.4, 1, -10.2), [-8.6, -6.4, 0.85, 2.6, 'glass'], [-2.2, -0.8, 0.04, 2.4, 'glass'], [-0.8, 0.8, 0, 2.4, 'door'], [0.8, 2.2, 0.04, 2.4, 'glass'], [6.6, 8.8, 0.85, 2.6, 'glass'], ...pair(10.2, -1, 12.4)]),
  wall(1, 'x', -Z, -14, 14, [...pair(-12.6, 1, -10.4, 1.3), [-8.1, -5.9, 1.95, 2.6, 'glass'], [-2.2, 2.2, 0.3, 2.6, 'glass'], ...pair(6.4, -1, 8.6), ...pair(10.4, -1, 12.6)]),
  wall(0, 'z', -X, -9.8, 9.8, [...pair(-7.6, 1, -5.2), ...pair(5.4, -1, 8)]),
  wall(1, 'z', -X, -9.8, 9.8, [...pair(-6.8, 1, -4.6, 1.3), ...pair(1.4, 1, 3.8)]),
  wall(0, 'z', X, -9.8, 9.8, [...pair(-8.4, 1, -6), ...pair(0, -1, 2.4, 1.15), ...pair(4.4, -1, 7)]),
  wall(1, 'z', X, -9.8, 9.8, [...pair(-8, 1, -5.6), [-1.7, -0.5, 1.3, 2.6, 'window'], ...pair(4.4, -1, 7)]),
];

// ------------------------------------------------------- Rooms and furniture
// Like the pieces of the resorts: the middle, the size and the way they face.
const floors = [[], []];
const put = (level) => (kind, x, z, w, d, h, face = [0, 1], more) => floors[level].push({ kind, x, z, w, d, h, fx: face[0], fz: face[1], ...more });
const down = put(0), up = put(1), air = { air: true }, tall = ceilings[0];
const north = [0, -1], south = [0, 1], east = [1, 0], west = [-1, 0];
const leaves = [[], []];
// A partition from a to b with its doors, [middle, width, hinge, swing]
function divide(level, axis, at, a, b, doorways = []) {
  const add = level ? up : down, along = axis === 'x';
  const piece = (kind, p, q, more, face) => (along ? add(kind, (p + q) / 2, at, q - p, partition, tall, face, more) : add(kind, at, (p + q) / 2, partition, q - p, tall, face, more));
  let from = a;
  for (const [mid, width, hinge, swing] of doorways) {
    piece('wall', from, mid - width / 2);
    piece('header', mid - width / 2, mid + width / 2, { ...air, low: 2.2 }, along ? south : east);
    leaves[level].push([along ? mid : at, along ? at : mid, along, width, hinge, swing]);
    from = mid + width / 2;
  }
  piece('wall', from, b);
}
divide(0, 'z', -5, -9.8, -2);
divide(0, 'x', -2, -13.8, -3.3, [[-9, 1.1, -1, -1]]);
down('header', -0.1, -2, 6.4, partition, tall, south, { ...air, low: 2.75 });
divide(0, 'x', -2, 3.1, 8.6);
divide(0, 'z', 5, -9.8, -2, [[-7.4, 1.1, -1, 1], [-3.4, 1, 1, 1]]);
divide(0, 'x', -4.9, 5, 13.8);
divide(0, 'z', 8.6, -4.9, -2);
// The low side of the flight climbs with it.
down('flank', edge + 0.06, (stair.foot + stair.top) / 2, 0.12, stair.top - stair.foot, 0.9);
down('wall', edge + 0.06, (stair.top - 2) / 2, 0.12, -2 - stair.top, tall);
// Hall
down('rug', 0.8, -6, 4.2, 3.6, 0, south, { ...air, round: true });
down('console', 4.7, -5.4, 0.4, 1.5, 0.85, west);
for (const x of [2.9, 4.4]) down('potplant', x, -9.25, 0.6, 0.6, 1.5);
down('chandelier', 0.6, -6.2, 1.8, 1.8, 0, south, air);
// Office
down('rug', -9.4, -6.2, 4.6, 3.6, 0, south, air);
down('desk', -9.4, -6.2, 2.2, 0.85, 0.78, north);
down('bookcase', -11.95, -2.29, 3.4, 0.4, 2.4, north);
down('bookcase', -6.75, -2.29, 3, 0.4, 2.4, north);
down('hallsofa', -5.6, -6.2, 0.9, 2, 0.9, west);
down('armchair', -13.05, -8.7, 0.84, 0.86, 0.9, east);
down('potplant', -13.3, -4, 0.6, 0.6, 1.5);
// Gym
down('mat', 9.5, -7.4, 8, 4.4, 0, south, air);
down('mirror', 8.4, -4.99, 5.4, 0.1, 2.6, north, air);
for (const x of [11.5, 13]) down('treadmill', x, -8.55, 0.95, 2, 1.45, north);
down('bike', 9.7, -8.9, 0.7, 1.4, 1.3, north);
down('bench', 7.4, -8.4, 1.7, 1.9, 1.2, south);
down('dumbbells', 11.6, -5.36, 3.4, 0.7, 1.2, north);
// Bathroom beside the hall
down('tiles', 6.8, -3.45, 3.46, 2.76, 0, south, air);
down('shower', 7.95, -4.28, 1.1, 1.1, 2.1, west);
down('toilet', 8.12, -2.62, 0.75, 0.45, 0.8, west);
down('vanity', 6.25, -4.53, 1.6, 0.56, 0.9);
// Kitchen, with an island and its stools
down('tiles', 11.2, -3.4, 5.06, 2.86, 0, south, air);
down('fridge', 9.12, -4.4, 0.82, 0.78, 1.95);
down('counter', 11.7, -4.49, 4.1, 0.64, 0.92, south, { sink: true });
down('counter', 13.46, -1.4, 0.64, 4.8, 0.92, west, { stove: true });
down('bar', 9.5, -0.5, 3.6, 1, 1.06, south);
for (const x of [8.4, 9.5, 10.6]) down('stool', x, 0.42, 0.42, 0.42, 0.78, north);
down('minibar', 5.7, -1.6, 3, 0.62, 1.1);
// Dining room
down('rug', 9.4, 5.7, 5.2, 4, 0, south, air);
down('dining6', 9.4, 5.7, 3.4, 2.4, 0.76, east);
down('console', 13.55, 8.4, 0.4, 1.6, 0.85, west);
down('potplant', 5.6, 9.2, 0.6, 0.6, 1.6);
// Living room: fireplace, sofas, billiards and the piano
down('rug', -10.9, 2.2, 5.4, 5, 0, south, air);
down('hearth', -13.54, 2.2, 0.5, 3.8, 3.1, east);
down('sofa3', -8.3, 2.2, 1, 3, 0.9, west);
down('sofa3', -11, -0.65, 3, 1, 0.9, south);
for (const x of [-12, -10]) down('armchair', x, 5.1, 0.86, 0.84, 0.9, north);
down('coffee', -11, 2.2, 0.9, 1.6, 0.42, east);
down('console', -7.45, 2.2, 0.4, 1.8, 0.85, east);
down('billiards', -4.3, 2, 1.6, 2.9, 0.86, east);
down('piano', -4.6, 7.2, 1.9, 2.3, 1.1, east);
down('potplant', -13.3, 9.2, 0.6, 0.6, 1.7);
down('potplant', -5.8, 5.6, 0.6, 0.6, 1.4);
down('painting', -6.3, -1.89, 1.8, 0.06, 0, south, air);

// Above: the closet and the bathroom of the main bedroom towards the street
divide(1, 'z', -5, -9.8, -0.1);
divide(1, 'z', -9, -9.8, -0.1);
divide(1, 'x', -0.1, -13.8, -3, [[-11.4, 1, -1, 1], [-7, 1, 1, 1]]);
divide(1, 'z', -3, -0.1, 9.8, [[1.4, 1.1, -1, -1]]);
divide(1, 'z', 3, 1.95, 9.8, [[3.4, 1.1, -1, 1]]);
divide(1, 'x', 1.95, 3, 13.8);
divide(1, 'x', -3.6, 5, 13.8, [[6.5, 1.1, -1, -1]]);
divide(1, 'z', 5, -9.8, -3.6);
divide(1, 'z', 8.2, -3.6, 1.95, [[-0.8, 1, 1, 1]]);
up('rail', (edge + well.x1) / 2, well.z, well.x1 - edge, 0.08, 1.05);
up('rail', edge, (well.z + stair.top) / 2, 0.08, stair.top - well.z, 1.05);
// Main bedroom, which looks at the garden
up('rug', -5.6, 5.8, 4, 4.4, 0, south, air);
up('kingbed', -4.3, 5.8, 2.2, 2.1, 0.75, west);
for (const s of [-1, 1]) up('nightstand', -3.42, 5.8 + s * 1.4, 0.5, 0.5, 0.6, west);
up('hallsofa', -6.65, 5.8, 0.9, 2, 0.9, west);
up('tv', -13.5, 5.8, 0.4, 2.4, 0.6, east);
up('armchair', -12.9, 8.7, 0.84, 0.86, 0.9, east);
up('desk', -9.2, 0.42, 1.8, 0.65, 0.78, south);
up('potplant', -13.3, 0.6, 0.6, 0.6, 1.5);
up('painting', -4.9, 0.02, 1.6, 0.06, 0, south, air);
// Its closet
up('rug', -7, -5, 1.5, 6.4, 0, south, air);
for (const z of [-8.45, -5.85, -3.25]) up('wardrobe', -8.6, z, 0.6, 2.4, 2.3, east), up('wardrobe', -5.4, z, 0.6, 2.4, 2.3, west);
up('mirror', -7, -9.72, 1.8, 0.1, 1.9, south, air);
// Its bathroom
up('tiles', -11.4, -5, 4.7, 9.6, 0, south, air);
up('jacuzzi', -11.5, -8.65, 2.6, 1.8, 0.6);
up('shower', -13.2, -0.77, 1.1, 1.1, 2.1, east);
up('toilet', -13.36, -3.2, 0.75, 0.45, 0.8, east);
up('vanity', -9.4, -4.2, 0.56, 2.4, 0.9, west);
up('potplant', -9.6, -9.2, 0.6, 0.6, 1.3);
// The lounge at the top of the stairs
up('rug', 0, 6.6, 3.4, 3.6, 0, south, air);
up('sofa3', 2.36, 6.6, 1, 2.6, 0.9, west);
up('coffee', 0.3, 6.6, 0.6, 1.2, 0.42, east);
up('tv', -2.7, 6.6, 0.4, 2, 0.6, east);
up('bookcase', -2.72, 3.6, 0.4, 2.2, 2.2, east);
up('potplant', 2.5, 8.9, 0.6, 0.6, 1.5);
up('potplant', -2.5, 8.9, 0.6, 0.6, 1.5);
up('console', 6.6, 1.66, 1.5, 0.4, 0.85, north);
up('potplant', 3.6, 1.45, 0.6, 0.6, 1.4);
// Bedroom towards the garden
up('rug', 8.6, 4, 4.4, 3.6, 0, south, air);
up('kingbed', 8.6, 3.2, 2.1, 2.2, 0.75);
for (const s of [-1, 1]) up('nightstand', 8.6 + s * 1.36, 2.35, 0.5, 0.5, 0.6);
up('wardrobe', 12.5, 2.36, 2.2, 0.6, 2.3);
up('desk', 3.46, 6.9, 0.65, 1.6, 0.78, east);
up('armchair', 13.1, 8.7, 0.84, 0.86, 0.9, west);
up('potplant', 3.6, 9.2, 0.6, 0.6, 1.4);
// Bedroom towards the street
up('rug', 10.6, -5.6, 4.4, 3.6, 0, south, air);
up('kingbed', 10.6, -4.85, 2.1, 2.2, 0.75, north);
for (const s of [-1, 1]) up('nightstand', 10.6 + s * 1.36, -3.98, 0.5, 0.5, 0.6, north);
up('wardrobe', 5.4, -7.6, 0.6, 2.4, 2.3, east);
up('desk', 8.9, -9.36, 1.6, 0.65, 0.78, south);
up('armchair', 13.1, -9.1, 0.84, 0.86, 0.9, west);
// Bathroom between them
up('tiles', 11, -0.82, 5.4, 5.36, 0, south, air);
up('shower', 8.86, -2.94, 1.1, 1.1, 2.1, south);
up('tub', 12.4, -3, 2.2, 0.95, 0.6);
up('toilet', 13.36, 1.2, 0.75, 0.45, 0.8, west);
up('vanity', 10.6, 1.57, 2, 0.56, 0.9, north);
// Balcony
for (const x of [-12.9, -11.7, 3.4, 4.6]) up('deckchair', x, 12.7, 0.72, 1.5, 0.5);
up('sidetable', 4, 12.4, 0.4, 0.4, 0.5);
up('table4', 12.3, 12.4, 2.1, 2.1, 0.76);
up('hallsofa', -4.2, 10.75, 2, 0.9, 0.9);
for (const x of [-13.3, 5.4, 13.4]) up('potplant', x, 10.65, 0.6, 0.6, 1.4);
// On the veranda, for those who stay outside
const yardPiece = (kind, x, z, w, d, h, [fx, fz] = south) => ({ kind, x, z, w, d, h, fx, fz });
export const outdoors = [
  yardPiece('sofa3', -5.4, 10.95, 3, 1, 0.9),
  yardPiece('coffee', -5.4, 12.6, 1.5, 0.8, 0.42),
  yardPiece('armchair', -7.6, 12.6, 0.84, 0.86, 0.9, east),
  yardPiece('armchair', -3.2, 12.6, 0.84, 0.86, 0.9, west),
  yardPiece('dining6', 4.9, 12.3, 3.4, 2.4, 0.76, east),
  yardPiece('grill', 13.45, 12.3, 0.7, 1.7, 1, west),
  ...[-13, -11.7].map((x) => yardPiece('deckchair', x, 12.4, 0.72, 1.5, 0.5)),
  ...[-13.4, 7.2].map((x) => yardPiece('potplant', x, 10.6, 0.6, 0.6, 1.4)),
];
// What holds the balcony and the roof over the front door, [x, z, half width, height]
export const posts = [
  ...[-13.72, -7.6, 7.6, 13.72].map((x) => [x, 14.26, 0.17, ceilings[0]]),
  ...[-1, 1].map((s) => [s * (porch.x - 0.22), 0.22 - porch.to, 0.1, porch.canopy]),
];
export const items = floors;
// Where the owner looks from, and at what, while choosing colours
export const previewFrom = {
  couch: [-12.4, 1.9, 4.6, -8.6, 0.7, 1.6],
  duvet: [-7.4, high + 1.9, 3.2, -4.2, high + 0.6, 5.9],
  oak: [6, 1.9, 8.6, 9.6, 0.7, 5.6],
  artwork: [-3.2, 1.9, 4.6, -6.6, 1.3, -1.8],
  wallUnit: [1.6, 1.9, -4.2, 4.9, 1.95, -5.4],
};

// Hinges and where each leaf opens, see leaf-view.js. The order is the bit of
// the door in the world: doors first, then the sashes of the windows.
const leaf = (level, x, z, along, width, h, hinge, swing, more) => ({
  level, kind: 'leaf', x, z, w: along ? width : 0.12, d: along ? 0.12 : width, h, frame: !more?.glass,
  hinge: along ? [hinge, 0] : [0, hinge], swing: along ? [0, swing] : [swing, 0], ...more,
});
const sliding = (level) => outer[level].holes.filter((o) => o[4] === 'door').map(([a, b, , h]) => leaf(level, (a + b) / 2, Z, true, b - a, h, -1, -1, { glass: true }));
const sashes = outer.flatMap(({ level, axis, at, holes }) =>
  holes.flatMap(([a, b, base, top, what], i) => {
    if (what !== 'window') return [];
    // Hinged on the side away from the fixed pane beside it, and opening outwards
    const along = axis === 'x', mid = (a + b) / 2, hinge = holes[i - 1]?.[1] === a ? 1 : -1;
    return leaf(level, along ? mid : at, along ? at : mid, along, b - a, top - base, hinge, at < 0 ? -1 : 1, { glass: true, sash: true, base });
  }));
export const doors = [
  leaf(0, 0, -Z, true, 1.6, 2.4, -1, 1, { frame: false }),
  ...sliding(0),
  ...leaves[0].map(([x, z, along, width, hinge, swing]) => leaf(0, x, z, along, width, 2.2, hinge, swing)),
  ...sliding(1),
  ...leaves[1].map(([x, z, along, width, hinge, swing]) => leaf(1, x, z, along, width, 2.2, hinge, swing)),
  ...sashes,
].map((o, i) => ({ ...o, bit: 1 << i }));

// -------------------------------------------------- Where they are, and their base
export const manors = [];
// There is never more than one in a quarter of a block.
const cells = new Map(), key = (x, z) => floor(x / 100) * 1000 + floor(z / 100);
export function manorAt(x, z, margin = 0, depthMargin = margin) {
  const b = cells.get(key(x, z));
  if (!b || abs(x - b.x) > half.x + margin) return;
  const v = (z - b.z) * b.turn;
  // Whoever asks for more than a step wants the balcony as well.
  if (v >= -half.z - depthMargin && v <= (depthMargin > 1 ? balcony.z + 0.3 : half.z + depthMargin)) return b;
}
export function manorNear(x, z, reach) {
  let best, least = reach;
  for (const u of [-50, 50]) for (const v of [-50, 50]) {
    const b = cells.get(key(x + u, z + v)), d = b && hypot(b.x - x, b.z - z);
    if (d < least) (best = b), (least = d);
  }
  return best;
}
const box = (o, x, z, w, d, top) => ({ x: o.x + o.turn * x, z: o.z + o.turn * z, w, d, top });
// How high the floor is: the house, the veranda and the pool deck are one level
// above the land, so that nothing floats and nobody has to climb in between.
export function floorLevel(x, z, facing, ground, pool) {
  const o = { x, z, turn: -facing };
  let level = -Infinity;
  const over = (x0, x1, z0, z1) => {
    const n = ceil((x1 - x0) / 2), m = ceil((z1 - z0) / 2);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const p = box(o, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * j) / m);
      level = max(level, ground(p.x, p.z));
    }
  };
  over(-half.x, half.x, -half.z, veranda.to);
  over(-porch.x, porch.x, -porch.to, -half.z);
  if (pool) over(-10.4, 10.4, veranda.to, 26);
  return level + 0.18;
}
const riser = 0.17, tread = 0.32;
// Stone under the house, the veranda and the porch, and steps down to the land.
// Returns what world.js keeps with the building.
export function found(x, z, facing, ground, level, pool) {
  const o = { x, z, turn: -facing }, list = [box(o, 0, 0, 2 * half.x, 2 * half.z, level)];
  list.push(box(o, 0, (half.z + veranda.to) / 2, 2 * half.x, veranda.to - half.z, level));
  list.push(box(o, 0, -(half.z + porch.to) / 2, 2 * porch.x, porch.to - half.z, level));
  if (pool) list.push(box(o, 0, (veranda.to + 16) / 2, 20.8, 16 - veranda.to, level));
  const flight = (from, way, wide) => {
    const land = (v) => { const p = box(o, 0, v); return ground(p.x, p.z); };
    let v = from, y = level;
    for (let i = 0; i < 26 && y - land(v + way * 0.3) > 0.28; i++) {
      y -= riser;
      list.push(box(o, 0, v + (way * tread) / 2, wide, tread, y));
      v += way * tread;
    }
    return v;
  };
  const foot = flight(-porch.to, -1, 3.6);
  if (!pool) flight(veranda.to, 1, 5.2);
  let bottom = Infinity;
  for (const s of list) for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) bottom = min(bottom, ground(s.x + i * s.w, s.z + j * s.d));
  layStones(list, ground);
  return { manor: true, villa: true, lot: 300 + manors.length, turn: -facing, stones: list, bottom: bottom - 0.4, foot };
}
// What stands on the veranda, for the list of walls in world.js
export function settle(b) {
  manors.push(b);
  cells.set(key(b.x, b.z), b);
  return [
    ...outdoors.map((o) => ({ ...box(b, o.x, o.z, o.w, o.d), y: b.y, low: o.h })),
    ...posts.map(([x, z, w, h]) => ({ ...box(b, x, z, 2 * w, 2 * w), y: b.y, h })),
  ];
}
const local = (b, x, z) => [(x - b.x) * b.turn, (z - b.z) * b.turn];
export const place = (b, x, z) => ({ x: b.x + b.turn * x, z: b.z + b.turn * z });
// In front of the steps to the front door
export const doorstep = (b) => place(b, 0, b.foot - 0.6);

// ---------------------------------------------------------------- Collisions
const rect = (x, z, w, d) => ({ x, z, w, d });
// An outer wall without its doors
const parts = ({ axis, at, from, to, holes }) => {
  const list = [], add = (a, b) => b > a && list.push(axis === 'x' ? rect((a + b) / 2, at, b - a, thick) : rect(at, (a + b) / 2, thick, b - a));
  let a = from;
  for (const [x0, x1, , , what] of holes) if (what === 'door') add(a, x0), (a = x1);
  add(a, to);
  return list;
};
const solid = [0, 1].map((level) => [...outer.filter((o) => o.level === level).flatMap(parts), ...floors[level].filter((o) => !o.air)]);
const hit = (o, x, z, r) => abs(o.x - x) < o.w / 2 + r && abs(o.z - z) < o.d / 2 + r;
const onStair = (x, z, r = 0) => abs(x - stair.x) <= stair.half + r && z >= stair.foot && z <= stair.top;
// Where the floor above is cut out
const gap = (x, z) => (x > well.x0 && x < well.x1 && z < well.z) || (x > well.x0 && x < edge && z < stair.top);
const shut = (level, open, x, z, r) => doors.some((o) => !o.sash && o.level === level && !(open & o.bit) && hit(o, x, z, r));
const inHouse = (x, z, r = 0) => abs(x) < half.x + r && abs(z) < half.z + r;
const onBalcony = (x, z, r) => abs(x) < balcony.x - r - 0.03 && z > 0 && z < balcony.z - r - 0.03;

export function step(b, p, X, Z, r, open = 0) {
  const [x, z] = local(b, X, Z), above = p.floor === 'H1' || (p.floor === 'HS' && z > stair.top);
  if (above && !inHouse(x, z) && !onBalcony(x, z, r)) return;
  if (shut(+above, open, x, z, r)) return;
  if (onStair(x, z)) {
    const y = b.y + rise(z);
    // The walls on both sides belong to one floor or the other, not to the flight.
    if (abs(x - stair.x) > stair.half - r || abs(y - p.y) > 0.45) return;
    return { id: 'HS', y };
  }
  if ((above && gap(x, z)) || solid[+above].some((o) => hit(o, x, z, r))) return;
  if (above) return { id: 'H1', y: b.y + high };
  if (inHouse(x, z)) return { id: 'H0', y: b.y };
  // Along the wall, on the stone or on the grass beside it
  const y = outdoor(X, Z);
  return abs(y - p.y) > hop ? undefined : { id: 'G', y };
}
// Over the rail of the balcony, or back over it, for whoever is in the air
export const outsideRoom = (b, X, Z) => !inHouse(...local(b, X, Z), 0.12);
export const pastRail = (b, X, Z, r) => outsideRoom(b, X, Z) && !onBalcony(...local(b, X, Z), r);
export const atRail = (b, p) => p.floor === 'H1' && local(b, p.x, p.z)[1] > balcony.z - 1.15 && sin(p.a) * b.turn > 0.35;
export function ledges(b) {
  const ledge = (x, z, w, d, top) => ({ ...box(b, x, z, w, d), top: b.y + top }), mid = (half.z + balcony.z) / 2, deep = (balcony.z - half.z) / 2;
  return [
    ledge(0, mid, half.x, deep + 0.08, high),
    ledge(0, balcony.z, balcony.x, 0.04, high + balcony.rail),
    ...[-1, 1].map((s) => ledge(s * balcony.x, mid, 0.04, deep, high + balcony.rail)),
  ];
}

// The camera looks through the glazing towards the garden, or it would be stuck
// between that and the rail.
const gardenside = (level, x, y, z) => abs(z - Z) < thick / 2 + 0.17 && y > 0.05 && y < 2.7 && outer[level].holes.some((o) => x > o[0] && x < o[1]);
export function cameraBlocked(b, X, Y, Zed, open = 0) {
  const [x, z] = local(b, X, Zed), y = Y - b.y;
  if (y < -0.1) return false;
  // The floor above with the balcony, and the roof
  if (y > ceilings[0] - 0.12 && y < high + 0.1) return abs(x) < half.x + 0.1 && z > -half.z - 0.1 && z < veranda.to + 0.1 && !gap(x, z);
  if (y > ceilings[1] - 0.12) return y < roof + 0.1 && abs(x) < half.x + 0.4 && z > -half.z - 0.4 && z < half.z + 1.5;
  if (!inHouse(x, z, 0.16)) return z < -half.z && z > -porch.to && abs(x) < porch.x && y > porch.canopy - 0.12 && y < porch.canopy + 0.35;
  const level = +(y >= high);
  if (onStair(x, z, 0.12) && y < rise(z) + 0.15) return true;
  if (gardenside(level, x, y - level * high, z)) return false;
  return shut(level, open, x, z, 0.16) || solid[level].some((o) => (o.h ?? 9) > 1.5 && hit(o, x, z, 0.16));
}

// What stops a bullet. It goes through glass and open doors, a rocket only
// through what is open.
export function stops(b, X, Y, Zed, open = 0, blast = false) {
  const [x, z] = local(b, X, Zed), y = Y - b.y;
  if (y < 0) return inHouse(x, z);
  if (y >= ceilings[0] && y <= high) return abs(x) < half.x && z > -half.z && z < veranda.to && !gap(x, z);
  if (y >= ceilings[1]) return y < roof && abs(x) < half.x + 0.35 && z > -half.z - 0.35 && z < half.z + 1.4;
  if (!inHouse(x, z)) return false;
  const level = +(y > high), up = y - level * high;
  if (onStair(x, z, 0.12) && y < rise(z)) return true;
  for (const o of outer) {
    if (o.level !== level) continue;
    const [along, across] = o.axis === 'x' ? [x, z] : [z, x];
    if (abs(across - o.at) > thick / 2 || along < o.from || along > o.to) continue;
    const hole = o.holes.find(([from, to, y0, y1]) => along > from && along < to && up > y0 && up < y1);
    if (!hole) return true;
    if (hole[4] === 'glass') return blast;
  }
  const door = doors.find((o) => o.level === level && !(open & o.bit) && hit(o, x, z, 0) && up > (o.base ?? 0) && up < (o.base ?? 0) + o.h);
  if (door) return !door.glass || blast;
  return floors[level].some((o) => (o.kind === 'header' ? up > o.low : !o.air && o.kind !== 'rail' && up < o.h) && hit(o, x, z, 0));
}

// ------------------------------------------------------------------ Actions
// The door or the window that somebody could open or close, with the score that
// places.js gives to a seat.
export function nearbyDoor(b, p) {
  const [x, z] = local(b, p.x, p.z), front = (p.a ?? 0) + (b.turn < 0 ? Math.PI : 0);
  let best;
  for (const o of doors) {
    if (abs(p.y - b.y - o.level * high) > 0.6) continue;
    const along = o.w > o.d, u = along ? x - o.x : z - o.z, v = along ? z - o.z : x - o.x, reach = max(o.w, o.d) / 2;
    if (abs(u) > reach + (o.sash ? 0.2 : 0.45) || abs(v) > 1.35) continue;
    const dx = o.x - x, dz = o.z - z, far = hypot(dx, dz) || 1, facing = (dx * cos(front) + dz * sin(front)) / far;
    // One has to look at a window.
    if (o.sash && facing < 0.5) continue;
    const score = hypot(max(0, abs(u) - reach), v) - 0.3 * facing + (o.sash ? 0.1 : 0);
    if (!best || score < best.score) best = { ...o, score };
  }
  return best;
}
export const inDoorway = (b, door, p, r) => !door.sash && abs(p.y - b.y - door.level * high) < 1 && hit(door, ...local(b, p.x, p.z), r);
// Something as high as a wall between two places on the same floor
export function hidden(b, level, p, o, open) {
  const n = ceil(hypot(o.x - p.x, o.z - p.z) / 0.12);
  for (let i = 1; i < n; i++) {
    const [x, z] = local(b, p.x + ((o.x - p.x) * i) / n, p.z + ((o.z - p.z) * i) / n);
    if (shut(level, open, x, z, 0) || solid[level].some((q) => (q.h ?? 9) > 1.5 && hit(q, x, z, 0))) return true;
  }
  return false;
}
// One floor as places.js knows the rooms of the other buildings
const rooms = new WeakMap();
export function roomOf(b, level) {
  if (!rooms.has(b)) {
    const a = { id: 'V' + b.lot, cx: b.x, cz: b.z, nx: 0, nz: b.turn };
    rooms.set(b, [0, 1].map((i) => ({ a, level: i, y: b.y + i * high, villa: b, items: floors[i] })));
  }
  return rooms.get(b)[level];
}
// What is in the kitchen, for whoever lives there
export function kitchenAction(b, p) {
  if (p.floor !== 'H0') return;
  const [x, z] = local(b, p.x, p.z);
  const near = (o, r) => hypot(max(0, abs(x - o.x) - o.w / 2), max(0, abs(z - o.z) - o.d / 2)) <= r;
  if (floors[0].some((o) => o.kind === 'fridge' && near(o, 1.1))) return 'fridge';
  if (floors[0].some((o) => o.kind === 'counter' && near(o, 0.8))) return 'eat';
}
export function roomName(p, b) {
  const [x, z] = local(b, p.x, p.z);
  if (p.floor === 'HS') return 'stairs';
  if (p.floor === 'H1') {
    if (!inHouse(x, z)) return 'balcony';
    if (x < -5 && z < -0.1) return x < -9 ? 'bathroom' : 'closet';
    if (x < -3 && z > -0.1) return 'mainBedroom';
    if (x > 3 && z > 1.95) return 'bedroomTwo';
    if (x > 5 && z < -3.6) return 'bedroomThree';
    return x > 8.2 ? 'bathroom' : z > 1.95 ? 'lounge' : 'landing';
  }
  if (!inHouse(x, z)) return z < 0 ? 'porch' : 'terrace';
  if (z < -2) return x < -5 ? 'homeOffice' : x < 5 ? 'hall' : z < -4.9 ? 'homeGym' : x < 8.6 ? 'bathroom' : 'kitchen';
  return x < 4 ? 'livingRoom' : z < 3 ? 'kitchen' : 'diningRoom';
}
