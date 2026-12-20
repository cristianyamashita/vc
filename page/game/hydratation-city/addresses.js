import { buildings, deltaShop, truckingSites, hospital, policeStation, dist, height } from './world.js';
import { approach } from './roadside.js';
import { airfields, branches } from './airfields.js';
import { shops } from './speedway.js';

// Shared by the exterior signs and the walkable rooms behind each bay.
export const brands = [
  'SŌLA   /   COFFEE',
  'HANA    花',
  'NORTH  24',
  'VETRO',
  'FARO  MARKET',
  'QUAI   08',
  'PAO  •  PAN',
  'a o    /    青',
];
export const branding = [
  '#793226',
  '#215e50',
  '#115884',
  '#282935',
  '#b94722',
  '#1d494c',
  '#894823',
  '#314469',
];
const retailSite = ({ x, z }) => Math.abs(z) <= 85 && Math.abs(x) < 565;
// Check both gradients. Keep the entire first glazing bay above
// the uphill corner and carry only the masonry down into the ground.
export function footing({ x, z, w, d, h }) {
  const levels = [];
  for (const X of [x - w / 2, x, x + w / 2])
    for (const Z of [z - d / 2, z, z + d / 2]) levels.push(height(X, Z));
  const low = Math.min(...levels) - 0.5;
  const retail = retailSite({ x, z });
  const sill = Math.max(...levels) + (retail ? 4.28 : 0.89);
  const roof = height(x, z) + h;
  return { low, sill, roof, retail, floors: Math.max(1, Math.round((roof - sill) / 3.6)) };
}

export const brandAt = (b, i, side = false) =>
  ((side ? b.style : Math.abs(Math.round(b.x))) + i) % brands.length;
const types = ['coffee', 'flowers', 'grocer', 'gallery', 'market', 'design', 'bakery', 'studio'];
export const visitKeys = ['enterBuilding', 'leaveBuilding'];
export const addresses = [];
const cells = new Map();
const cell = (x, z) => Math.floor(x / 20) * 1000 + Math.floor(z / 20);
function add(b, type, nx, nz, offset = 0, width = nx ? b.d : b.w, brand, levels = 1) {
  const x = b.x + (nx * b.w) / 2 + (nz ? offset : 0),
    z = b.z + (nz * b.d) / 2 + (nx ? offset : 0);
  const a = { id: addresses.length, b, type, nx, nz, x, z, width, brand, levels, depth: nx ? b.w : b.d };
  addresses.push(a);
  const key = cell(x, z);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(a);
}
for (const b of buildings) {
  if (b.style === 'house') continue;
  if (b.kind) {
    add(b, b.kind, 0, b.facing, 0, b.w, undefined, b.floors);
    continue;
  }
  const civic =
    b.z < 0 && retailSite(b) && (b.x === hospital.x ? 'clinic' : b.x === policeStation.x ? 'precinct' : null);
  if (!retailSite(b) || civic) {
    const { alongX, sign } = approach(b);
    add(
      b,
      civic || 'office',
      alongX ? sign : 0,
      alongX ? 0 : sign,
      0,
      undefined,
      undefined,
      footing(b).floors + (civic ? 1 : 0),
    );
    continue;
  }
  const levels = footing(b).floors + 1;
  for (const side of [0, -1, 1]) {
    const span = side ? b.d : b.w,
      n = Math.round(span / 9),
      width = span / n;
    for (let i = 0; i < n; i++) {
      const brand = brandAt(b, i, !!side);
      add(
        b,
        types[brand],
        side,
        side ? 0 : -Math.sign(b.z),
        width * (i + 0.5) - span / 2,
        width,
        brand,
        levels,
      );
    }
  }
}
for (const f of airfields) add(f.terminal, 'terminal', f.dx, f.dz);
for (const b of branches) add(b.kiosk, 'rental', Math.round(Math.sin(b.yaw)), Math.round(Math.cos(b.yaw)));
for (const b of shops) add(b, b.front === 1 ? 'racing' : 'mechanic', 0, b.front);
for (const [i, b] of truckingSites.entries()) add(b, i ? 'mechanic' : 'cargo', 0, -1, i ? 4 : -4);
add(deltaShop, 'contraband', 0, -1);

for (const a of addresses
  .filter((a) => a.type === 'office' && Math.abs(a.x) < 600 && Math.abs(a.z) < 600 && a.levels >= 5)
  .sort((a, b) => b.levels - a.levels)
  .slice(0, 42))
  a.penthouse = true;
export function entranceAt(p) {
  if (p.floor !== 'G') return;
  let nearest,
    best = Infinity;
  for (let i = Math.floor((p.x - 3) / 20); i <= Math.floor((p.x + 3) / 20); i++)
    for (let j = Math.floor((p.z - 3) / 20); j <= Math.floor((p.z + 3) / 20); j++) {
      for (const a of cells.get(i * 1000 + j) || []) {
        const u = p.x - a.x,
          v = p.z - a.z,
          front = u * a.nx + v * a.nz;
        if (
          front < 0 ||
          front > (a.b.style === undefined ? 1.45 : 2.65) ||
          Math.abs(u * a.nz - v * a.nx) > 1.55
        )
          continue;
        // In the one-metre alley, look at the desired storefront.
        const d = dist(a, p) + 0.4 * (Math.cos(p.a ?? 0) * a.nx + Math.sin(p.a ?? 0) * a.nz);
        if (d < best) {
          nearest = a;
          best = d;
        }
      }
    }
  return nearest;
}

// Local origin at the door. Negative Z runs into the building. Separate
// the visit from the solid street mesh, keeping the map coordinates.
function local(a, x, z) {
  return { x: (x - a.x) * a.nz - (z - a.z) * a.nx, z: (x - a.x) * a.nx + (z - a.z) * a.nz };
}
// Storeys share a vertical axis below the terrain. The highest roof
// stays below the street even in the tallest downtown tower.
export const storey = 3.5;
export const floorY = (level) => -300 + storey * level;
export const stairwell = { half: 2.6, width: 2.2, steps: 18, aisle: 2.2 };
const riseAt = (x) => (0.5 + x / (2 * stairwell.half)) * storey;
export function visitPose(a, level) {
  const back = level < 0,
    sign = back ? 1 : -1,
    offset = back ? 0.49 : 1.65;
  return {
    x: a.x + sign * a.nx * offset,
    z: a.z + sign * a.nz * offset,
    a: Math.atan2(sign * a.nz, sign * a.nx),
    floor: back ? 'G' : `I:${a.id}:${level}`,
    y: back ? height(a.x + a.nx * offset, a.z + a.nz * offset) : floorY(level),
  };
}

const plans = new Map();
export function visit(floor) {
  if (!floor?.startsWith('I:')) return;
  if (plans.has(floor)) return plans.get(floor);
  const [, id, n] = floor.split(':'),
    a = addresses[id],
    level = Number(n);
  if (!a || !Number.isInteger(level) || level < 0 || level >= a.levels) return;
  const room = layout(a, level);
  if (plans.size >= 16) plans.delete(plans.keys().next().value);
  plans.set(floor, room);
  return room;
}
export function visitAction(room, p) {
  const { x, z } = local(room.a, p.x, p.z);
  return room.level === 0 && Math.abs(x) <= 1.75 && z > -2.15 ? 'leaveBuilding' : '';
}

export function stairCamera(room, p, dir) {
  if (!room.stair) return;
  const { x, z } = local(room.a, p.x, p.z);
  if (z >= room.stair.front || Math.abs(x) > stairwell.half + 1) return;
  if (x <= -stairwell.half && room.level === room.a.levels - 1) return;
  if (x >= stairwell.half && !room.level) return;
  const along = Math.cos(dir) * room.a.nz - Math.sin(dir) * room.a.nx;
  const surface = (u) => Math.max(0, Math.min(storey, riseAt(u)));
  return (distance) => surface(x - along * distance) - surface(x);
}
export function onFlight(room, p) {
  if (!room.stair) return false;
  const { x, z } = local(room.a, p.x, p.z);
  return Math.abs(x) < stairwell.half && z < room.stair.front;
}

// The same opening is stacked through all floors. Choose the flight or
// landing continuous with the walker's feet, in either direction.
export function visitStep(room, p, X, Z, r) {
  if (blocked(room, X, Z, r, false, p.y)) return;
  const { a, stair } = room;
  const { x, z } = local(a, X, Z);
  const climbing = stair && z < stair.front && Math.abs(x) < stairwell.half;
  const rise = climbing ? riseAt(x) : 0;
  const level = Math.round((p.y - floorY(0) - rise) / storey);
  const y = floorY(level) + rise;
  if (level < 0 || level >= a.levels || (climbing && level + 1 >= a.levels) || Math.abs(y - p.y) > 0.45)
    return;
  return { id: 'I:' + a.id + ':' + level, y };
}

export function visitCameraBlocked(room, X, Y, Z) {
  if (blocked(room, X, Z, 0.16, true)) return true;
  if (!room.stair) return false;
  const { x, z } = local(room.a, X, Z);
  // Keep the camera under the next flight when climbing and out of
  // the slab when looking down through the opening.
  const rise = z < room.stair.front && Math.abs(x) < stairwell.half ? riseAt(x) : 0;
  const gap = Y - floorY(0) - rise;
  const clearance = gap - Math.floor(gap / storey) * storey;
  return clearance < 0.2 || clearance > storey - 0.55;
}
export function blocked(room, X, Z, r, camera = false, y = floorY(room.level)) {
  const { x, z } = local(room.a, X, Z);
  return (
    Math.abs(x) > room.width / 2 - r ||
    z > -r ||
    z < r - room.depth ||
    room.items.some(
      (o) =>
        (o.kind !== 'guard' || y < floorY(room.level) + 1) &&
        (!camera || o.h > 1.5) &&
        Math.abs(x - o.x) < o.w / 2 + r &&
        Math.abs(z - o.z) < o.d / 2 + r,
    )
  );
}
function layout(a, level) {
  const { type, brand, b } = a;
  const width = Math.min(a.width, 22),
    depth = Math.min(a.depth, brand != null ? 11 : 18);
  const L = width / 2,
    D = depth,
    items = [];
  const put = (kind, x, z, w, d, h) => items.push({ kind, x, z, w, d, h });
  const bed = (x, z) => put('bed', x, z, 2.1, 2.65, 1);
  const sofa = (x, z) => put('sofa', x, z, 2.7, 1, 1);
  const desk = (x, z) => put('desk', x, z, 2, 0.95, 1.4);
  const shelf = (x, z, w = 2.4) => put('shelf', x, z, w, 0.58, 2.2);
  const wall = (x, z, w, d) => put('partition', x, z, w, d, 3.1);
  if (a.penthouse && level === a.levels - 1) {
    sofa(1.6 - L, -5);
    bed(L - 2, -D + 2);
    put('kitchen', L - 1, -4, 1.3, 3, 1.4);
    put('table', 1.8 - L, -D + 1.6, 2.8, 1.6, 1);
  } else if (brand != null && level) {
    for (const side of [-1, 1]) {
      desk(side * (L - 1.3), -3);
      shelf(side * (L - 1.45), -D + 0.5);
      sofa(side * (L - 1.6), -6);
    }
  } else if (b.kind) {
    if (type === 'trailer') {
      bed(1.45 - L, -D / 2);
      put('kitchen', L - 1.65, -D + 0.5, 3, 0.85, 2);
      sofa(L - 1.6, -0.65);
    } else if (type === 'flats' || level) {
      for (const s of [-1, 1]) {
        wall(s * 1.45, -D * 0.33, 0.14, D * 0.66);
        wall(s * 1.45, -D + 1, 0.14, 2);
        bed(s * (L - 2.1), -2.3);
        desk(s * (L - 2.1), -D + 1.1);
        if (type === 'flats') {
          sofa(s * (L - 2), -D * 0.5);
          put('kitchen', s * 3.5, -1, 3, 0.9, 2);
        } else shelf(s * 3, -D + 0.4);
      }
    } else {
      const wing = L - 1.85;
      sofa(-wing, -D * 0.4);
      put('table', -wing, -D * 0.22, 1.9, 0.84, 0.55);
      put('kitchen', wing, -D + 0.6, 3.3, 1, 2);
      put('island', wing, -D + 3, 2.7, 1, 1);
      if (type === 'compact') {
        wall(-L + 1.45, -D * 0.55, 2.9, 0.15);
        bed(-wing, -D + 1.75);
      } else {
        wall(-L * 0.62, -D * 0.6, L * 0.76, 0.16);
        put('dining', -L * 0.56, -D * 0.8, 3.5, 2.4, 1);
        if (type === 'villa') put('console', -L * 0.62, -D * 0.6 + 0.42, 4, 0.65, 1.95);
        shelf(wing, -0.45, 3);
        if (type === 'villa') {
          sofa(4, -D * 0.4);
          put('table', 4, -D * 0.26, 2.2, 1, 0.55);
          put('island', 4, -D + 3, 3, 1, 1);
        }
      }
    }
  } else if (brand != null) {
    const edge = L - 0.55;
    if (['coffee', 'bakery', 'flowers'].includes(type)) {
      put('counter', -edge + 0.2, -D * 0.6, 1, 5, 1.2);
      for (const z of [-2, -5, -8])
        put(type === 'flowers' ? 'plant' : 'bistro', edge - 0.6, z, 1.65, 1.65, 1.3);
      shelf(-edge + 1, -D + 0.45, 2.8);
    } else if (type === 'market' || type === 'grocer') {
      for (const s of [-1, 1]) for (const z of [-2, -5, -8]) shelf(s * (L / 2 + 0.5), z, L - 1.6);
      put('island', edge - 1, -D + 1, 2.6, 1, 1);
    } else {
      for (const s of [-1, 1]) for (const z of [-3, -7.5]) put('exhibit', s * (L - 0.98), z, 1.3, 1.3, 1.65);
      sofa(1.6 - L, -D + 1);
    }
  } else if (['mechanic', 'racing', 'cargo', 'contraband'].includes(type)) {
    for (const s of [-1, 1]) {
      put(
        type === 'cargo' || type === 'contraband' ? 'crates' : 'lift',
        s * L * 0.55,
        -D * 0.42,
        3,
        4.2,
        2.6,
      );
      shelf(s * L * 0.55, -D + 0.5, 4);
    }
    desk(0, -D + 1.3);
  } else {
    const seats = type === 'terminal' || type === 'clinic';
    for (const s of [-1, 1]) {
      const x = s * L * 0.55;
      if (D >= 10) put(seats ? 'sofa' : 'desk', x, -D * 0.28, 2.55, 1, 1.4);
      if (D > 12) {
        wall(s * L * 0.65, -D * 0.55, L * 0.7, 0.16);
        if (type === 'clinic') {
          bed(x, -D * 0.8);
          bed(s * (L - 1.65), -D * 0.8);
        } else {
          desk(x, -D * 0.8);
          shelf(x, -D + 0.5, 4);
        }
        if (type === 'precinct') put('bars', s * (L - 1.5), -D * 0.69, 3, 0.14, 2.8);
        if (type === 'office') {
          if (level % 2) {
            desk(s * 4, -D * 0.43);
            desk(s * 8, -D * 0.43);
          } else put('dining', s * (L - 2.2), -D * 0.44, 3.5, 2.4, 1);
        }
      } else shelf(x, -D + 0.4, 3);
    }
    if (level === 0) put('reception', 0, -D * 0.48, Math.min(5, L), 1, 1.4);
    else for (const s of [-1, 1]) sofa(s * 4, -2);
  }
  if (a.levels === 1) return { a, level, width, depth, items };
  const { half, aisle, width: span } = stairwell;
  const front = -D - aisle;
  const stair = { front, z: front - span / 2 };
  put('rail', 0, front, half * 2, 0.12, 1);
  // At the first and last storey one end has no connecting flight.
  if (!level) put('guard', half, stair.z, 0.12, span, 1);
  if (level === a.levels - 1) put('guard', -half, stair.z, 0.12, span, 1);
  return { a, level, width, depth: D + aisle + span, items, stair };
}
