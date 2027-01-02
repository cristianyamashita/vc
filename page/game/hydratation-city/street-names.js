// What every street is called, and which posts carry the name plates. Streets
// that run north to south are V1, V2, V3 from the west, the ones that cross them
// are H1, H2, H3 from the north, and the regional circuit is C. The through
// streets of the grid take the first numbers. The short ones inside a block come
// next, column by column or row by row. No Three.js here.
import { blockProps, namePosts } from './roadside.js';
import { lakeDistance } from './lake.js';
import { avenue } from './seafront.js';
import { junctions, localStreets, regional } from './world.js';

export const circuit = 'C';
const reach = 1600, block = 200;

// The river takes the place of the street at x = 0.
export const verticals = [], horizontals = [];
for (let u = -reach; u <= reach; u += block) {
  if (u) verticals.push(u);
  horizontals.push(u);
}
const number = (list, at) => list.indexOf(Math.round(at / block) * block) + 1;
export const verticalAt = (x) => 'V' + number(verticals, x);
export const horizontalAt = (z) => 'H' + number(horizontals, z);

// A short street belongs to one block, and both of its ends meet the grid.
const upright = (line) => Math.abs(line.at(-1).z - line[0].z) > Math.abs(line.at(-1).x - line[0].x);
const column = (line, key) => Math.floor((line[0][key] + line.at(-1)[key]) / 2 / block);
const named = (lines, letter, first, a, b) =>
  lines.sort((k, l) => column(k, a) - column(l, a) || column(k, b) - column(l, b))
    .map((line, i) => ({ name: letter + (first + i + 1), line }));
export const lanes = [
  ...named(localStreets.filter(upright), 'V', verticals.length, 'x', 'z'),
  ...named(localStreets.filter((l) => !upright(l)), 'H', horizontals.length, 'z', 'x'),
];

// Where the short streets meet the grid, and the lamp that is closest to each
// one, on either side of the road.
const near = 31, mouths = new Map();
const cell = (x, z) => Math.floor(x / 100) + ',' + Math.floor(z / 100);
export const laneEnds = lanes.flatMap(({ name, line }) =>
  [line[0], line.at(-1)].map(({ x, z }) => ({ name, x, z, main: name[0] === 'V' ? horizontalAt(z) : verticalAt(x), east: name[0] === 'V' })));
for (const end of laneEnds) {
  const key = cell(end.x, end.z);
  if (!mouths.has(key)) mouths.set(key, []);
  mouths.get(key).push(end);
}
function around(x, z, visit) {
  const i = Math.floor(x / 100), j = Math.floor(z / 100);
  for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) visit(u, v);
}
export function postOf(end) {
  if (end.post !== undefined) return end.post;
  let best = null, least = near;
  const consider = (o) => {
    const d = Math.hypot(o.x - end.x, o.z - end.z);
    if (d < least) [best, least] = [o, d];
  };
  around(end.x, end.z, (i, j) => {
    if (i < -17 || i > 16 || j < -17 || j > 16) return;
    for (const o of blockProps(i, j)) if (o.kind === 'lamp' && o.east === end.east) consider(o);
  });
  if (!best) for (const o of namePosts) consider(o);
  return (end.post = best);
}

// The names on a post. `along` is the road that runs past it. `across` is what
// it meets there, and the plates with that name face the traffic.
const lit = new Set(junctions.map((j) => verticalAt(j.x) + horizontalAt(j.z)));
export function platesOn(o) {
  if (o.kind === 'pedestrian' || o.kind === 'signal') {
    const v = verticalAt(o.x), h = horizontalAt(o.z);
    // Where there are traffic lights, they carry the names.
    if (o.kind === 'pedestrian' && lit.has(v + h)) return null;
    return { along: o.east ? h : v, across: [o.east ? v : h] };
  }
  if (o.kind === 'exit') return o.floor === 'G' ? { across: [circuit] } : null;
  if (o.circuit) return { along: horizontalAt(o.z), across: [circuit] };
  if (o.kind !== 'lamp' && o.kind !== 'corner') return null;
  const ends = [];
  around(o.x, o.z, (i, j) => {
    for (const end of mouths.get(i + ',' + j) ?? []) if (postOf(end) === o) ends.push(end);
  });
  return ends.length ? { along: ends[0].main, across: ends.map((e) => e.name) } : null;
}

// Where a building stands, for its address. `door` is its entrance, `front` the way the
// door looks and `b` the footprint. Returns the street in front, the one it crosses right
// there (`corner`), or else the streets of the grid on both sides (`between`). A short
// street is not on the map by name, so `block` has the two streets it lies between.
const cornerGap = 32;
function foot(line, x, z) {
  let best = { d: Infinity };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b.x - a.x, dz = b.z - a.z;
    const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const at = { x: a.x + u * dx, z: a.z + u * dz }, d = Math.hypot(at.x - x, at.z - z);
    if (d < best.d) best = { ...at, d };
  }
  return best;
}
const sides = (list, at, name) => {
  const next = list.findIndex((u) => u > at);
  return next > 0 ? [name(list[next - 1]), name(list[next])] : undefined;
};
export function whereabouts(door, front, b) {
  const { x, z } = door;
  if (Math.max(Math.abs(x), Math.abs(z)) > reach) {
    if (z > 5000) return {};
    if (z > 4300 && x < avenue.east + 200) return { street: avenue.id };
    if (lakeDistance(x, z) < 130) return { street: 'lakeDrive' };
    if (Math.abs(z) < block) return { street: horizontalAt(0) };
    return foot(regional.pts, x, z).d < 500 ? { street: circuit } : {};
  }
  const choices = [];
  const consider = (name, at) => {
    const d = Math.hypot(at.x - x, at.z - z), facing = d ? ((at.x - x) * front.x + (at.z - z) * front.z) / d : 1;
    // The street that the door looks at comes before one behind it or at the side.
    choices.push({ name, at, score: d * (1.6 - 0.6 * facing) });
  };
  for (const u of verticals) if (Math.abs(u - x) <= block) consider(verticalAt(u), { x: u, z });
  for (const u of horizontals) if (Math.abs(u - z) <= block) consider(horizontalAt(u), { x, z: u });
  for (const { name, line } of lanes) {
    const at = foot(line, x, z);
    if (at.d < block) consider(name, at);
  }
  const { name: street } = choices.reduce((best, o) => (o.score < best.score ? o : best));
  const upward = street[0] === 'V', key = upward ? 'z' : 'x', half = (upward ? b.d : b.w) / 2;
  const grid = upward ? horizontals : verticals, name = upward ? horizontalAt : verticalAt;
  const lane = lanes.find((l) => l.name === street);
  const crossings = lane
    ? laneEnds.filter((e) => e.name === street).map((e) => ({ name: e.main, at: e[key] }))
    : [...grid.map((u) => ({ name: name(u), at: u })), ...laneEnds.filter((e) => e.main === street).map((e) => ({ name: e.name, at: e[key] }))];
  const nearest = crossings.map((c) => ({ ...c, gap: Math.abs(c.at - b[key]) - half })).reduce((best, c) => (c.gap < best.gap ? c : best));
  if (nearest.gap <= cornerGap) return { street, corner: nearest.name, ...(lane && { block: blockOf(lane) }) };
  return { street, between: sides(grid, door[key], name), ...(lane && { block: blockOf(lane) }) };
}
function blockOf({ name, line }) {
  const upward = name[0] === 'V', key = upward ? 'x' : 'z';
  return sides(upward ? verticals : horizontals, (line[0][key] + line.at(-1)[key]) / 2, upward ? verticalAt : horizontalAt);
}
