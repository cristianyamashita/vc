// The garages of the buildings. A large one has its garage below ground, with a
// ramp along one of its walls and a drive from the street to the top of it. A small
// block of flats has covered places in front of the door, where there is room.
// Solid things, cars, trees and the drawing use these measures. No Three.js here,
// the room server runs it too.
import { digPit, cover, headroom, over, pits, ramp } from './garage-pits.js';
import { onUsedLot } from './car-lots.js';
import { onStation } from './fuel-stations.js';
import { clubs } from './clubs.js';
import { cityBranches } from './airfields.js';
import { roadWidth } from './districts.js';
import { garages } from './garage-plan.js';
import { pads, spots } from './home-parking.js';
import { plazas } from './plazas.js';
import { busStops } from './transit.js';
import { approach, buildings, fixtures, height, nearby, onAccess, onLocalStreet, piers, solidify, terrain, walls, yards } from './world.js';

const { PI, abs, atan2, ceil, floor, max, min, round, sign } = Math;
export const large = (b) => b.style !== 'house' && !b.kind;
const shopping = (b) => abs(b.z) <= 85 && abs(b.x) < 565;
export const small = (b) => b.kind === 'flats';
export const bay = { w: 2.7, d: 5.3 };
export const aisle = 7.2;
const half = { room: aisle / 2 + bay.d, gate: 4.4, pit: 5 }; // along the wall
const skin = 1.1; // from the walls of the house to those of the garage
const steepest = 0.17, longest = 120, lanes = 5.2;
const outer = ramp.w + 2 * ramp.wall;
// An upright box given by its extent across the wall (`n`, outwards) and along it
// (`t`, the way down the ramp), both from the middle of the building.
const boxes = (b, nx, nz, tx, tz) => (n0, n1, t0, t1, more) => {
  const n = (n0 + n1) / 2, t = (t0 + t1) / 2, W = abs(n1 - n0), L = abs(t1 - t0);
  return { x: b.x + nx * n + tx * t, z: b.z + nz * n + tz * t, w: nx ? W : L, d: nx ? L : W, ...more };
};

// ------------------------------------------------------------- What is in the way
export const drives = [];
const square = (x, z, w, d = w) => ({ x, z, w, d });
// The ways to the doors of the large buildings away from the shops
const doors = new Map(buildings.filter((b) => large(b) && !shopping(b)).map((b) => [b, approach(b)]));
const kept = [
  ...plazas,
  ...yards.map((y) => square(y.x, y.z, 48, 50)),
  ...garages.flatMap((g) => [g, g.drive]),
  ...pads.flatMap((p) => [p, p.drive]),
  ...spots.filter((s) => s.kind === 'poor').map((s) => square(s.x, s.z, 6)),
  ...clubs.filter((c) => c.city).map((c) => square(c.x, c.z, 70)),
  ...cityBranches.flatMap((c) => [square(c.lot.x, c.lot.z, 30), square(c.kiosk.x, c.kiosk.z, 14)]),
  ...busStops.map((s) => square(s.sign.x, s.sign.z, 12)),
  ...fixtures.map(([x, z, w, d]) => square(x, z, w, d)),
  ...buildings.filter((b) => b.walk).map((b) => b.walk),
  ...doors.values(),
];
const roads = (x, z, r) => nearby(x, z, r).some((q) => q.y < terrain(x, z) + 6);
function nearOnes(b, reach) {
  const close = (o) => abs(o.x - b.x) < reach + o.w / 2 && abs(o.z - b.z) < reach + o.d / 2;
  return { solid: walls.filter((o) => o !== b && close(o)), kept: kept.filter((o) => o !== b.walk && close(o)), piers: piers.filter((p) => abs(p.x - b.x) < reach && abs(p.z - b.z) < reach) };
}
// Whether nothing else is on a piece of land
function vacant(o, q, r) {
  const hit = (p) => abs(p.x - q.x) < (p.w + q.w) / 2 + r && abs(p.z - q.z) < (p.d + q.d) / 2 + r;
  if (o.solid.some(hit) || o.kept.some(hit) || o.piers.some((p) => abs(p.x - q.x) < q.w / 2 + 1.6 + r && abs(p.z - q.z) < q.d / 2 + 1.6 + r)) return false;
  if (pits.some((p) => hit(p.site)) || drives.some(hit)) return false;
  const m = ceil(q.w / 3), n = ceil(q.d / 3);
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const x = q.x + q.w * (i / m - 0.5), z = q.z + q.d * (j / n - 0.5);
      if (abs(x) < 110 || onUsedLot(x, z, r) || onStation(x, z, r) || onAccess(x, z, 6 + r) || roads(x, z, r)) return false;
    }
  return true;
}
const paving = (x, z, dx, dz, far, wide) => square(x + (dx * far) / 2, z + (dz * far) / 2, dx ? far : wide, dx ? wide : far);
// The drive from a point along a line to the street or a small lane, if the way is free
function toStreet(o, x, z, dx, dz, wide) {
  const at = dx ? x : z, across = dx ? z : x, to = dx || dz;
  // Not at a crossing
  let far = Infinity;
  const axis = 200 * (to > 0 ? ceil(at / 200) : floor(at / 200)), left = (axis - at) * to - roadWidth(!dx, axis, across) - 0.6;
  // Nor onto the avenue with the shops
  if ((axis || dx) && abs(axis) <= 1600 && abs(across - round(across / 200) * 200) >= 19) far = left;
  for (let s = 0; s < min(far, longest); s += 0.5) if (onLocalStreet(x + dx * s, z + dz * s, 4.2)) far = s;
  if (!(far >= 0 && far <= longest)) return;
  const drive = paving(x, z, dx, dz, far, wide);
  // The cars at the kerb are beside the last metres.
  return vacant(o, drive, 0.5) ? { far, drive } : undefined;
}

// ------------------------------------------------------------------ Below ground
function plan(b) {
  const avenue = shopping(b), door = doors.get(b);
  const o = nearOnes(b, 150);
  let best;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    // The doors of the shops
    if (avenue ? nz !== sign(b.z) : (door.alongX ? nx : nz) === door.sign) continue;
    const deep = (nx ? b.w : b.d) / 2, long = (nx ? b.d : b.w) / 2;
    for (const way of [1, -1]) {
      const tx = nx ? 0 : way, tz = nx ? way : 0, box = boxes(b, nx, nz, tx, tz);
      for (const gap of avenue ? [4.3, 6] : [0.15, 1.5, 3.2])
        for (const slide of [0.999, 0.5, 0]) {
          const middle = slide * (long - skin - half.room), out = deep + gap, to = middle - half.pit + 0.4;
          if (long - skin < half.room) continue;
          const length = min(2 * deep - 2 * skin, 30), room = box(deep - skin - length, deep - skin, middle - half.room, middle + half.room);
          let low = Infinity;
          for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) low = min(low, terrain(room.x + room.w * (i / 6 - 0.5), room.z + room.d * (j / 6 - 0.5)));
          const mid = out + outer / 2, at = (t, n = mid) => ({ x: b.x + nx * n + tx * t, z: b.z + nz * n + tz * t });
          const ground = (t, n) => { const q = at(t, n); return terrain(q.x, q.z); };
          low = min(low, ground(middle + half.pit), ground(middle - half.pit, out));
          const bottom = low - cover - headroom;
          let from = to - 12;
          while (from > to - 36 && (ground(from) - bottom) / (to - from) > steepest * 0.8) from -= 0.5;
          if (from <= to - 36) continue;
          const end = middle + half.pit;
          if (best?.cost <= gap * 2 + (ground(from) - bottom) * 3) continue;
          const open = box(out, out + outer, from - 1, end + 1);
          if ([from, to, end].some((t) => { const q = at(t); return onLocalStreet(q.x, q.z, 7.5); }) || !vacant(o, open, 0.8)) continue;
          const top = at(from), found = toStreet(o, top.x, top.z, -tx, -tz, lanes);
          // Somebody has to turn in from the street before the ramp.
          if (!found || found.far < 2) continue;
          const { far, drive } = found;
          const cost = far + (from < -long ? 4 : 0) + gap * 2 + (ground(from) - bottom) * 3;
          if (best?.cost <= cost) continue;
          best = { b, nx, nz, tx, tz, box, deep, long, gap, middle, from, to, end, out, length, floor: bottom, drive, cost, room, mid };
        }
    }
  }
  return best;
}

export const stalls = []; // { x, z, a, b, pit | front }
function dig(p) {
  const { box, deep, out, from, to, end, middle, length, floor: y, b, nx, nz, tx, tz } = p, h = headroom;
  // What is open to the sky, and the whole of it
  p.open = box(out, out + outer, from, end);
  p.gate = box(deep - skin - 0.01, out + 0.01, middle - half.gate, middle + half.gate);
  p.hall = p.room;
  p.back = deep - skin - length;
  const inner = [p.back, deep - skin];
  // One box for the height of the floor: the room with its way in
  p.room = box(p.back, out + 0.1, middle - half.room, middle + half.room);
  p.site = box(p.back, out + outer, min(from, middle - half.room), max(end, middle + half.room));
  const below = (n0, n1, t0, t1, more) => box(n0, n1, t0, t1, { y, h, buried: true, ...more });
  const hold = 0.5;
  const list = [
    below(inner[0] - hold, inner[0] + 0.15, middle - half.room - hold, middle + half.room + hold),
    ...[-1, 1].flatMap((s) => [
      below(inner[0], inner[1], middle + s * (half.room - 0.15), middle + s * (half.room + hold)),
      // Beside the way in
      below(inner[1] - 0.15, out + ramp.wall - 0.04, middle + s * half.gate, middle + s * (half.room + hold)),
    ]),
  ];
  // The pit: a wall with a low rail on both sides of the ramp and at its end
  const rail = (n0, n1, t0, t1, more) => box(n0, n1, t0, t1, { rail: true, ...more });
  const edges = [
    rail(out + outer - ramp.wall, out + outer, from, end),
    rail(out, out + ramp.wall, from, middle - half.gate),
    rail(out, out + outer, end - ramp.wall, end),
    rail(out, out + ramp.wall, middle + half.gate, end),
    // Above the way in. What is left of the lawn there is a planted bed, closed by the
    // walls of the room, so nobody comes from that side and this one is only drawn.
    rail(out, out + ramp.wall, middle - half.gate, middle + half.gate, { high: true }),
  ];
  for (const o of edges) {
    const top = max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => terrain(o.x + (i * o.w) / 2, o.z + (j * o.d) / 2))));
    o.y = o.high ? y + h + 0.2 : y;
    o.h = top + ramp.rail - o.y;
  }
  // Two rows of places with pillars between them
  const count = floor((length - 1.6) / bay.w), first = inner[0] + 0.5;
  p.bays = [];
  p.pillars = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const o = box(first + i * bay.w, first + (i + 1) * bay.w, middle + s * (aisle / 2), middle + s * (half.room - 0.2));
      p.bays.push({ x: o.x, z: o.z, a: atan2(tz * s, tx * s), b, pit: p, side: s, i });
    }
    for (let i = 3; i < count; i += 3) p.pillars.push(below(first + i * bay.w - 0.2, first + i * bay.w + 0.2, middle + s * (aisle / 2 + 0.5), middle + s * (aisle / 2 + 1.1), { pillar: true }));
  }
  p.walls = [...list, ...p.pillars];
  p.rails = edges;
  // On foot into the house, in the middle of the back wall
  const d = box(inner[0] + 0.15, inner[0] + 0.15, middle, middle);
  p.door = { x: d.x, z: d.z, nx, nz };
  digPit(p);
  drives.push(p.drive);
  if (p.gap > 1) p.bed = { ...box(deep, out, middle - half.room - 0.5, middle + half.room + 0.5), y };
  solidify([...p.walls, ...p.rails.filter((o) => !o.high)]);
  stalls.push(...p.bays);
}
for (const b of buildings) {
  if (!large(b)) continue;
  const p = plan(b);
  if (p) dig(p);
}

// ------------------------------------------------------------- In front of the door
export const carports = [];
export const port = { w: 5.6, d: 5.4, gap: 1.5, h: 2.5 };
function carport(b) {
  const o = nearOnes(b, 130), f = b.facing, list = [];
  const wall = b.z + (f * b.d) / 2, z = wall + f * (port.gap + port.d / 2), edge = z + (f * port.d) / 2;
  for (const s of [-1, 1]) {
    const x = b.x + s * (port.w / 2 + 1.75), c = { b, x, z, w: port.w, d: port.d, facing: f, side: s };
    if (!vacant(o, c, 0.3) || [-1, 0, 1].some((u) => onLocalStreet(x + u * 2.8, edge, 4.5)) || abs(terrain(x + 2.6, z) - terrain(x - 2.6, z)) > 0.6) continue;
    list.push(c);
  }
  // Straight out to the street in front, otherwise along the house to the next one
  const straight = list.filter((c) => { const way = toStreet(o, c.x, edge, 0, f, port.w - 0.4); return way && (c.drives = [way.drive]); });
  let made = straight;
  if (!made.length && list.length) {
    const lo = min(...list.map((c) => c.x)) - port.w / 2, hi = max(...list.map((c) => c.x)) + port.w / 2, yard = square((lo + hi) / 2, edge + f * 3, hi - lo, 6);
    const ways = vacant(o, yard, 0.3) ? [-1, 1].map((s) => toStreet(o, s < 0 ? lo : hi, yard.z + f * 0.6, s, 0, 4.4)).filter(Boolean).sort((p, q) => p.far - q.far) : [];
    if (ways.length) {
      made = list;
      for (const c of list) c.drives = [yard, ways[0].drive];
    }
  }
  for (const c of made) {
    const high = max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => terrain(c.x + (i * port.w) / 2, z + (j * port.d) / 2))));
    c.top = high + port.h;
    c.posts = [-1, 1].flatMap((i) => [-1, 1].map((j) => ({ x: c.x + i * (port.w / 2 - 0.08), z: z + j * (port.d / 2 - 0.25), w: 0.16, d: 0.16, low: port.h })));
    c.bays = [-1, 1].map((i) => ({ x: c.x + i * 1.36, z: z + f * 0.1, a: (f * PI) / 2, b, front: c }));
    carports.push(c);
    for (const o of c.drives) if (!drives.includes(o)) drives.push(o);
    solidify(c.posts);
    stalls.push(...c.bays);
  }
}
for (const b of buildings) if (small(b)) carport(b);

// ---------------------------------------------------------- For trees and lamps
const cells = new Map();
for (const o of [...drives, ...carports, ...pits.map((p) => p.open)])
  for (let i = floor((o.x - o.w / 2 - 4) / 100); i <= floor((o.x + o.w / 2 + 4) / 100); i++)
    for (let j = floor((o.z - o.d / 2 - 4) / 100); j <= floor((o.z + o.d / 2 + 4) / 100); j++) {
      const k = i * 1000 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(o);
    }
// Paved or dug out, within `r` of a point, up to 4 m
export const onGarageDrive = (x, z, r = 0) => !!cells.get(floor(x / 100) * 1000 + floor(z / 100))?.some((o) => over(o, x, z, r));

// ------------------------------------------------------------------ Who parks there
const byHouse = new Map();
for (const s of stalls) {
  if (!byHouse.has(s.b)) byHouse.set(s.b, []);
  byHouse.get(s.b).push(s);
}
export const stallsOf = (b) => byHouse.get(b) ?? [];
// The place that belongs to a home, for each floor another one
export function stallOf(b, level = 0) {
  const list = stallsOf(b), s = list[level % (list[0]?.pit ? list.length : Infinity)];
  return s && { ...s, stall: s };
}
// From the street to a place: the mouth of the drive, the ramp, the way in and the aisle
export function wayTo({ x, z, a, pit, front }) {
  const on = (q) => ({ x: q.x, z: q.z, y: height(q.x, q.z), floor: 'G' });
  if (pit) {
    const { box, mid, from, to, middle, drive, nx, nz, b } = pit, p = (n, t) => on(box(n, n, t, t));
    const far = from - (nx ? drive.d : drive.w), across = (x - b.x) * nx + (z - b.z) * nz;
    return [p(mid, far), p(mid, from), p(mid, to), p(mid, middle), p(across, middle)];
  }
  const [yard, out] = front.drives;
  if (!out) return [on({ x: front.x, z: yard.z + (front.facing * yard.d) / 2 })];
  const s = sign(out.x - yard.x);
  return [on({ x: out.x + (s * out.w) / 2, z: out.z }), on({ x, z: out.z })];
}

// Cars of the neighbours, see car-market.js. Below ground nobody sees them from afar,
// so they are only there for whoever is at the door. Their place in the list is saved.
const number = (b) => abs(round(b.x * 7.3) * 31 + round(b.z * 3.7) * 17);
for (const [b, list] of byHouse) {
  const cellar = !!list[0].pit, n = cellar ? 4 + (number(b) % 4) : 1 + (number(b) % 2);
  const step = [5, 7, 11, 13].find((k) => list.length % k) ?? 1;
  for (let i = 0; i < min(n, list.length); i++) {
    const s = list[(number(b) + i * step) % list.length];
    spots.push({ i: spots.length, kind: 'block', x: s.x, z: s.z, a: s.a, b, stall: s, near: cellar ? 48 : 170 });
  }
}
