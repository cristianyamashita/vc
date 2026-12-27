// Where the cars of the residents stand: in the garage of every rich house, on a
// paved place in front of one of every three houses of the middle class, and at
// the kerb for one of every five of the small houses and trailers. The rules are
// in car-market.js. No Three.js here, the room server runs it too.
import { garages } from './garage-plan.js';
import { usedLots } from './car-lots.js';
import { busStops } from './transit.js';
import { roadWidth } from './districts.js';
import { buildings, height, home, localStreets, nearby, onAccess, onLocalStreet, PI, walls, yards } from './world.js';

const { abs, atan2, hypot, max, round, sign } = Math;

// Of a place in front of a house, and of its drive
export const pad = { w: 3, d: 6 }, lane = 2.7;
const beds = 2.2; // from the front of a house to the end of its flower beds
export const spots = [];
export const pads = [];
const near = (list, x, z, r) => list.some((o) => abs(o.x - x) < o.w / 2 + r && abs(o.z - z) < o.d / 2 + r);
// Always the same choice for the same house, whatever else changes.
const pick = (b, n) => abs(round(b.x * 7.3) * 31 + round(b.z * 3.7) * 17) % n;

function groups(kinds, size) {
  const list = buildings.filter((b) => kinds.includes(b.kind)), out = [];
  for (let i = 0; i < list.length; i += size) {
    const group = list.slice(i, i + size), first = pick(group[0], group.length);
    out.push(group.map((_, k) => group[(k + first) % group.length]));
  }
  return out;
}

// --------------------------------------------------------- In front of a house
function frontYard(b) {
  const { facing, w, d } = b, around = walls.filter((o) => o !== b && abs(o.x - b.x) < 70 && abs(o.z - b.z) < 70);
  const street = round((b.z + facing * 50) / 200) * 200;
  for (const side of pick(b, 2) ? [1, -1] : [-1, 1]) {
    const x = b.x + side * max(3.1, w * 0.3), z = b.z + facing * (d / 2 + beds + pad.d / 2);
    const door = z + (facing * pad.d) / 2;
    let end, ok = true;
    // Out to the street, or to a local one before that
    for (let Z = z - (facing * pad.d) / 2; ok && end === undefined; Z += facing * 0.5) {
      const far = (street - Z) * facing;
      if (onLocalStreet(x, Z, 4.2)) end = Z;
      else if (far <= 8.6) end = street - facing * 8.6;
      else if (abs(Z - z) > 46) ok = false;
      else for (const u of [-1, 0, 1]) ok &&= !near(around, x + u * (lane / 2), Z, 0.7) && !nearby(x, Z, 2).some((q) => q.y < height(x, Z) + 6) && !onAccess(x, Z, 5);
    }
    if (!ok || (end - door) * facing < 0) continue;
    // The slope across a car
    if (abs(height(x + 1, z) - height(x - 1, z)) > 0.3) continue;
    return { b, x, z, w: pad.w, d: pad.d, facing, side, a: (facing * PI) / 2, drive: { x, z: (door + end) / 2, w: lane, d: abs(end - door) } };
  }
}

// ------------------------------------------------------------------ At the kerb
const half = 4.5; // of a local street
const mouths = localStreets.flatMap((line) => [line[0], line.at(-1)]);
const gates = [
  ...yards.map((y) => ({ x: y.x, z: y.streetZ, r: 17 })),
  ...usedLots.map((l) => ({ x: l.x, z: l.street, r: 24 })),
  ...mouths.map((p) => ({ x: p.x, z: p.z, r: 17 })),
  ...busStops.map((s) => ({ x: s.x, z: s.z, r: 24 })),
  ...Array.from({ length: 42 }, (_, i) => home(i)).map((h) => ({ x: h.x + 13, z: round(h.z / 200) * 200, r: 9 })),
];
const taken = [];
const roomy = (x, z) => !gates.some((g) => hypot(g.x - x, g.z - z) < g.r) && !taken.some((q) => hypot(q.x - x, q.z - z) < 9) && !onAccess(x, z, 12) &&
  !nearby(x, z, 3).some((q) => q.y < height(x, z) + 6) && !near(pads.map((p) => p.drive), x, z, 3);
function local(b) {
  let best;
  for (const line of localStreets) {
    if (abs(line[0].x - b.x) > 210 || abs(line[0].z - b.z) > 210) continue;
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i], long = hypot(q.x - p.x, q.z - p.z), ux = (q.x - p.x) / long, uz = (q.z - p.z) / long;
      for (const shift of [0, 7, -7]) {
        const s = (b.x - p.x) * ux + (b.z - p.z) * uz + shift;
        if (s < 7 || s > long - 7) continue;
        const X = p.x + ux * s, Z = p.z + uz * s, out = hypot(b.x - X, b.z - Z);
        if (out > 25 || best?.out < out) continue;
        const way = sign(-(b.x - X) * uz + (b.z - Z) * ux) || 1, off = way * (half - 1.45);
        const x = X - uz * off, z = Z + ux * off;
        if (roomy(x, z)) best = { x, z, a: atan2(uz, ux) + (way > 0 ? 0 : PI), out };
      }
    }
  }
  return best;
}
function mainStreet(b) {
  const street = round((b.z + b.facing * 50) / 200) * 200;
  if (abs(street - b.z) > 48 || abs(street) > 1600) return;
  for (const shift of [6, -6, 12, -12, 18]) {
    const x = b.x + shift, z = street - b.facing * (roadWidth(true, street, x) - 1.35);
    if (abs(x - round(x / 200) * 200) > 30 && roomy(x, z)) return { x, z, a: b.facing > 0 ? 0 : PI };
  }
}
function kerb(b) {
  const at = local(b) ?? mainStreet(b);
  if (at) taken.push(at);
  return at;
}

// ------------------------------------------------------------------------ All
const first = (group, find) => {
  for (const b of group) {
    const at = find(b);
    if (at) return at;
  }
};
const add = (kind, at, more) => spots.push({ i: spots.length, kind, x: at.x, z: at.z, a: at.a, ...more });
for (const g of garages) add('villa', g.spot, { garage: g });
for (const group of groups(['town'], 3)) {
  const at = first(group, frontYard);
  if (!at) continue;
  pads.push(at);
  add('town', at);
}
for (const group of groups(['compact', 'trailer'], 5)) {
  const at = first(group, kerb);
  if (at) add('poor', at);
}

// For whoever plants trees and puts up lamps
const paved = [...garages.flatMap((g) => [g, g.drive]), ...pads.flatMap((p) => [p, p.drive])], cells = new Map();
for (const o of paved)
  for (let i = Math.floor((o.x - o.w / 2 - 4) / 100); i <= Math.floor((o.x + o.w / 2 + 4) / 100); i++)
    for (let j = Math.floor((o.z - o.d / 2 - 4) / 100); j <= Math.floor((o.z + o.d / 2 + 4) / 100); j++) {
      const k = i * 1000 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(o);
    }
const none = [];
// `r`: up to 4 m
export const onHomeDrive = (x, z, r = 0) => near(cells.get(Math.floor(x / 100) * 1000 + Math.floor(z / 100)) ?? none, x, z, r);
export const homeDrivesIn = (i, j) => cells.get(i * 1000 + j) ?? none;
