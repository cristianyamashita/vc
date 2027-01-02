import { buildings, deltaShop, truckingSites, hospital, policeStation, dist, height, terrain } from './world.js';
import { approach } from './roadside.js';
import { pits } from './garage-pits.js';
import './building-parking.js';
import { airfields, branches } from './airfields.js';
import { plazaAt, retailSite, shopSite } from './plazas.js';
import { shops as garages } from './speedway.js';
import { blocks, doorsOf } from './seafront.js';
import { passage, plan as resortPlan, resortFloor } from './resort-rooms.js';
import { trailerRoom } from './trailers.js';
import { homeFloor } from './home-rooms.js';
import { workFloor } from './work-rooms.js';
import { allot, doorAt, furnish, groundRoom, pavement, seats, shops, upstairs } from './shops.js';

// Shared by the exterior signs and the walkable rooms behind each bay.
export const brands = shops.map((shop) => shop.name);
// Check both gradients. Keep the entire first glazing bay above
// the uphill corner and carry only the masonry down into the ground.
// The lawn counts, not the garage below the building.
export function footing({ x, z, w, d, h }) {
  const levels = [];
  for (const X of [x - w / 2, x, x + w / 2])
    for (const Z of [z - d / 2, z, z + d / 2]) levels.push(terrain(X, Z));
  const low = Math.min(...levels) - 0.5;
  const retail = retailSite({ x, z });
  const sill = Math.max(...levels) + (retail ? 4.28 : 0.89);
  const roof = terrain(x, z) + h;
  return { low, sill, roof, retail, floors: Math.max(1, Math.round((roof - sill) / 3.6)) };
}

export const visitKeys = ['enterBuilding', 'leaveBuilding'];
export const addresses = [];
const cells = new Map();
const cell = (x, z) => Math.floor(x / 20) * 1000 + Math.floor(z / 20);
function add(b, type, nx, nz, offset = 0, width = nx ? b.d : b.w, brand, levels = 1, shift = 0) {
  // (x, z) is the door. The room is centred on its own bay, `shift` metres to
  // the left of the door as seen from the street.
  const cx = b.x + (nx * b.w) / 2 + (nz ? offset : 0),
    cz = b.z + (nz * b.d) / 2 + (nx ? offset : 0),
    x = cx + nz * shift,
    z = cz - nx * shift;
  const a = { id: addresses.length, b, type, nx, nz, x, z, cx, cz, shift, width, brand, levels, depth: nx ? b.w : b.d };
  addresses.push(a);
  entrance(a);
  return a;
}
function entrance(a) {
  const key = cell(a.x, a.z);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(a);
}
// The bays of the ground floor along the avenue and around its corners. The
// drawing uses the same list.
export const bays = [];
for (const b of buildings) {
  if (!shopSite(b)) continue;
  const front = -Math.sign(b.z), corners = {};
  for (const side of [0, -1, 1]) {
    const span = side ? b.d : b.w, n = Math.round(span / 9), width = span / n;
    // Nobody opens a shop in a passage between two walls.
    const alley = side && buildings.some((o) => o !== b && o.style !== 'house' &&
      Math.abs(o.z - b.z) < (o.d + b.d) / 2 && (o.x - b.x) * side > 0 && Math.abs(o.x - b.x) - (o.w + b.w) / 2 < 8);
    for (let i = 0; i < n; i++) {
      const offset = width * (i + 0.5) - span / 2;
      const bay = {
        b, side, i, width, offset, alley, row: side ? (front > 0 ? n - 1 - i : i) : 0,
        nx: side, nz: side ? 0 : front,
        x: b.x + (side * b.w) / 2 + (side ? 0 : offset), z: b.z + (side ? offset : (front * b.d) / 2),
      };
      if (!side) {
        const seat = seats.find((o) => Math.abs(o.z - bay.z) < 1.5 && Math.abs(o.x - bay.x) < width / 2 + 1);
        if (seat) bay.seat = (seat.x - bay.x) * front;
        if (!i) corners[-1] = bay;
        if (i === n - 1) corners[1] = bay;
      } else bay.corner = corners[side];
      bays.push(bay);
    }
  }
}
for (const [bay, shop] of allot(bays)) bay.shop = shop;
const baysOf = new Map();
for (const bay of bays) baysOf.set(bay.b, [...(baysOf.get(bay.b) || []), bay]);
for (const b of buildings) {
  // The mansions at the lake have names instead, see estate.js.
  if (b.style === 'house' || b.mansion) continue;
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
  for (const bay of baysOf.get(b)) {
    const { shop, width, offset, nx, nz } = bay;
    const kept = typeof shop === 'string';
    add(b, kept ? shop : shop.type, nx, nz, offset, width, kept ? undefined : shop.id, levels, kept ? 0 : doorAt(shop, width));
    bay.address = addresses.at(-1);
  }
}
for (const f of airfields) add(f.terminal, 'terminal', f.dx, f.dz);
for (const b of branches) add(b.kiosk, 'rental', Math.round(Math.sin(b.yaw)), Math.round(Math.cos(b.yaw)));
for (const b of garages) add(b, b.front === 1 ? 'racing' : 'mechanic', 0, b.front);
for (const [i, b] of truckingSites.entries()) add(b, i ? 'mechanic' : 'cargo', 0, -1, 0, undefined, undefined, 1, i ? -4 : 4);
add(deltaShop, 'contraband', 0, -1);
// The black market sells at the workbench inside. venues.js draws the same room behind
// the windows of the front.
export const blackDen = addresses.at(-1);
const bench = { x: 0, z: -4.2, reach: 2.6 };
export function atBlackMarket(room, p) {
  if (room?.a !== blackDen) return false;
  const { x, z } = local(blackDen, p.x, p.z);
  return Math.hypot(x - bench.x, z - bench.z) < bench.reach;
}
// The seller, in the room or as seen from the street
export const smuggler = (floor) => ({
  x: blackDen.cx - blackDen.nx * 5.15, z: blackDen.cz - blackDen.nz * 5.15, v: 0, a: Math.atan2(blackDen.nz, blackDen.nx), floor,
  y: floor === 'G' ? deltaShop.y + 0.05 : floorY(0),
});
// New addresses only go at the end: the numbers of these are in saved games.
for (const b of blocks) {
  const a = add(b, 'resort', b.nx, b.nz, 0, undefined, undefined, b.levels), { rear } = doorsOf(b);
  if (!rear) continue;
  // The door in the back wall is the same address, seen from the other side.
  a.rear = Object.assign(Object.create(a), { ...rear, cx: rear.x, cz: rear.z, nx: -b.nx, nz: -b.nz, u: b.rear });
  entrance(a.rear);
}

// From the garage below a building, the same address through a door down there
for (const { b, door } of pits) {
  const a = addresses.find((o) => o.b === b);
  if (!a) continue;
  a.cellar = Object.assign(Object.create(a), { ...door, cx: door.x, cz: door.z, under: a });
  entrance(a.cellar);
}

// The corridors of a resort meet: at the end of the one in the main building
// (`end`, -1 or 1) and at the front of a wing. `at` is the middle of the opening.
for (const main of addresses.filter((a) => a.type === 'resort' && a.b.use === 'lobby'))
  for (const wing of addresses.filter((a) => a !== main && a.b.resort === main.b.resort))
    for (const end of [-1, 1]) {
      const u = end * (resortPlan.width / 2 + passage.deep), at = -(resortPlan.front + resortPlan.hall) / 2;
      const there = local(wing, main.cx + main.nz * u + main.nx * at, main.cz - main.nx * u + main.nz * at);
      if (Math.abs(there.z) > 0.1 || Math.abs(there.x) > resortPlan.width / 2) continue;
      (main.links ??= []).push({ to: wing, end, at });
      (wing.links ??= []).push({ to: main, at: there.x });
    }

for (const a of addresses
  .filter((a) => a.type === 'office' && Math.abs(a.x) < 600 && Math.abs(a.z) < 600 && a.levels >= 5)
  .sort((a, b) => b.levels - a.levels)
  .slice(0, 42))
  a.penthouse = true;
// The bank of the big heist, see events.js
export const agency = addresses.find((a) => a.type === 'office' && Math.abs(a.x) < 400 && Math.abs(a.z) < 290 && !a.penthouse);
export function entranceAt(p) {
  if (p.floor !== 'G') return;
  let nearest,
    best = Infinity;
  for (let i = Math.floor((p.x - 3) / 20); i <= Math.floor((p.x + 3) / 20); i++)
    for (let j = Math.floor((p.z - 3) / 20); j <= Math.floor((p.z + 3) / 20); j++) {
      for (const a of cells.get(i * 1000 + j) || []) {
        // One walks into a villa through its real door: see manor-plan.js.
        if (a.type === 'villa' || (a.under && p.y > height(a.x + a.nx, a.z + a.nz) + 1)) continue;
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

// Local origin in the middle of the front wall. Negative Z runs into the
// building. Separate the visit from the solid street mesh, keeping the map
// coordinates.
export function local(a, x, z) {
  return { x: (x - a.cx) * a.nz - (z - a.cz) * a.nx, z: (x - a.cx) * a.nx + (z - a.cz) * a.nz };
}
// Storeys share a vertical axis below the terrain. The highest roof
// stays below the street even in the tallest downtown tower.
export const storey = 3.5;
export const floorY = (level) => -300 + storey * level;
export const stairwell = { half: 2.6, width: 2.2, steps: 18, aisle: 2.2 };
const riseAt = (x) => (0.5 + x / (2 * stairwell.half)) * storey;
// Buildings of three floors or more have an elevator beside the stairs. Its
// cabin is behind the back wall, at the same place on every floor.
export const cabin = { floors: 3, deep: 1.8, wall: 0.24, tall: 2.3, slim: 0.22 };
function shaft(width, depth) {
  const half = Math.min(0.95, width / 4 - stairwell.half / 2);
  return { x: Math.min(stairwell.half + 2.55, width / 2 - half), half, door: 2 * half - 0.1, z: -depth };
}
export function liftPose(a, level, u = 0, v = 0) {
  const { lift } = visit(`I:${a.id}:${level}`), x = lift.x + u, z = lift.z - cabin.deep / 2 - 0.1 + v;
  return {
    x: a.cx + a.nz * x + a.nx * z,
    z: a.cz - a.nx * x + a.nz * z,
    a: Math.atan2(a.nz, a.nx),
    floor: `I:${a.id}:${level}`,
    y: floorY(level),
  };
}
// Where somebody stands: 'cabin', 'doors' (right in front of them) or nothing.
export function atLift(room, p) {
  if (!room?.lift) return;
  const { x, z } = local(room.a, p.x, p.z), { lift } = room;
  if (Math.abs(p.y - floorY(room.level)) > 0.5 || Math.abs(x - lift.x) > lift.door / 2 + 0.3) return;
  return z < lift.z - 0.3 ? 'cabin' : z < lift.z + 1.55 ? 'doors' : undefined;
}
// The door somebody inside is leaving through
export function doorOf(room, p) {
  const { a } = room;
  return a.rear && room.level === 0 && dist(p, a.rear) < dist(p, a) ? a.rear : a;
}
export function visitPose(a, level) {
  // Up from the garage one arrives like everybody else.
  if (a.under && level >= 0) a = a.under;
  // Upstairs in a resort, in the hall in front of the elevator
  if (a.type === 'resort' && level > 0) return liftPose(a, level, -2.4, 4.4);
  // Upstairs in a residential or an office building, on the landing
  if (level > 0 && (homeKind(a, level) || workKind(a, level))) {
    const { stair } = visit(`I:${a.id}:${level}`), z = stair.front + 0.9;
    // Along the landing, so that the camera is not in the stairs
    return { x: a.cx + a.nx * z, z: a.cz + a.nz * z, a: Math.atan2(-a.nx, a.nz), floor: `I:${a.id}:${level}`, y: floorY(level) };
  }
  const back = level < 0,
    sign = back ? 1 : -1,
    offset = back ? 0.49 : 1.65;
  // Only the ground floor has a door beside the window.
  return {
    x: (level > 0 ? a.cx : a.x) + sign * a.nx * offset,
    z: (level > 0 ? a.cz : a.z) + sign * a.nz * offset,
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
  // `doors` are the leaves between the rooms of a home or a suite. Which ones
  // are open is kept in the world as { floor: [index, ...] }.
  const plan = layout(a, level), room = { ...plan, floor, doors: plan.items.filter((o) => o.kind === 'leaf') };
  if (plans.size >= 16) plans.delete(plans.keys().next().value);
  plans.set(floor, room);
  return room;
}
// The openings of a floor to the building next door. The highest floor of the
// main building has no neighbour and the ground floors have their own doors.
const gatesOf = (a, level) => (level ? (a.links ?? []).filter((g) => level < Math.min(a.levels, g.to.levels)) : []);
// The room at a point beside this one, on the same floor. A passage belongs
// to each side up to its middle.
export function roomAt(room, X, Z) {
  if (!room.gates?.length) return room;
  const { x, z } = local(room.a, X, Z), half = passage.deep / 2;
  const gate = room.gates.find((g) => (g.end ? g.end * x > room.width / 2 + half : z > half));
  return gate ? visit(`I:${gate.to.id}:${room.level}`) : room;
}
const inGate = (room, x, z, r) =>
  !!room.gates?.some((g) => (g.end ? g.end * x > 0 && Math.abs(z - g.at) <= passage.half - r : z > -1 && Math.abs(x - g.at) <= passage.half - r));
// Whether two rooms are one place: the same building, or corridors that meet.
export const together = (room, other) =>
  room?.a === other?.a || (!!other && !!room?.gates?.some((g) => g.to === other.a && other.level === room.level));
// Where to go from one building of a resort to another without going outside:
// the next opening on a floor they share, or nothing.
export function wayAcross(from, to, level) {
  if (!from.links || !to.links || from === to) return;
  const link = from.links.find((g) => g.to === to) ?? from.links[0], top = Math.min(from.levels, link.to.levels) - 1;
  // One step past the opening, inside the other building
  const half = resortPlan.width / 2, x = link.end ? link.end * (half + passage.deep + 1.6) : link.at, z = link.end ? link.at : passage.deep + 1.6;
  const on = Math.max(1, Math.min(level, top));
  return { level: on, x: from.cx + from.nz * x + from.nx * z, z: from.cz - from.nx * x + from.nz * z, y: floorY(on), floor: `I:${link.to.id}:${on}` };
}
export function visitAction(room, p, elevators) {
  const { x, z } = local(room.a, p.x, p.z);
  // In a trailer the way to the bedroom is right beside it.
  if (room.level === 0 && Math.abs(x - room.a.shift) <= (room.a.type === 'trailer' ? 0.85 : 1.75) && z > -2.15) return 'leaveBuilding';
  if (room.level === 0 && room.a.rear && Math.abs(x - room.a.rear.u) <= 1.75 && z < 2.15 - room.depth) return 'leaveBuilding';
  return elevators && atLift(room, p) ? 'elevator' : '';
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
export function visitStep(room, p, X, Z, r, doors) {
  room = roomAt(room, X, Z);
  if (blocked(room, X, Z, r, false, p.y, doors)) return;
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

export function visitCameraBlocked(room, X, Y, Z, doors) {
  room = roomAt(room, X, Z);
  if (blocked(room, X, Z, 0.16, true, undefined, doors)) return true;
  if (!room.stair) return false;
  const { x, z } = local(room.a, X, Z);
  // Keep the camera under the next flight when climbing and out of
  // the slab when looking down through the opening.
  const rise = z < room.stair.front && Math.abs(x) < stairwell.half ? riseAt(x) : 0;
  const gap = Y - floorY(0) - rise;
  const clearance = gap - Math.floor(gap / storey) * storey;
  return clearance < 0.2 || clearance > storey - 0.55;
}
// Whether something of a building stops a shot inside it.
export function roomStops(room, X, Y, Z, doors) {
  room = roomAt(room, X, Z);
  const { a, width, depth, stair } = room, { x, z } = local(a, X, Z);
  const up = Y - floorY(0), level = Math.floor(up / storey);
  if ((Math.abs(x) > width / 2 || z > -0.05 || z < -depth) && !(level === room.level && up - level * storey < passage.high && inGate(room, x, z, 0))) return true;
  if (level < 0 || level >= a.levels) return true;
  // The flights, and the slab everywhere else.
  if (stair && z < stair.front && Math.abs(x) < stairwell.half) return Math.abs(((up - riseAt(x) + storey / 2) % storey) - storey / 2) < 0.12;
  const above = up - level * storey;
  if (above < 0.05 || above > storey - 0.35) return true;
  const here = level === room.level ? room : visit(`I:${a.id}:${level}`);
  if (shutBy(here, x, z, 0, doors)?.h > above) return true;
  return here.items.some((o) => !o.air && !['rail', 'guard', 'bars'].includes(o.kind) && above < o.h && Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2);
}
// The closed door in the way, if any. Without a list, as in a room on an older
// server or in the plans of an officer, they all count as open.
function shutBy(room, x, z, r, doors) {
  if (!doors || !room.doors.length) return;
  const open = doors[room.floor];
  return room.doors.find((o, i) => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r && !open?.includes(i));
}
export function blocked(room, X, Z, r, camera = false, y = floorY(room.level), doors) {
  room = roomAt(room, X, Z);
  const { x, z } = local(room.a, X, Z);
  const { lift } = room;
  if (lift && z < lift.z + r && Math.abs(x - lift.x) < lift.half) {
    // Through the doors. There is less elbow room than in the street.
    const slim = Math.min(r, cabin.slim);
    return z < lift.z - cabin.deep + slim || Math.abs(x - lift.x) > (z > lift.z - cabin.wall - slim ? lift.door / 2 : lift.half) - slim;
  }
  return (
    ((Math.abs(x) > room.width / 2 - r || z > -r) && !inGate(room, x, z, r)) ||
    z < r - room.depth ||
    !!shutBy(room, x, z, r, doors) ||
    room.items.some(
      (o) =>
        !o.air &&
        (o.kind !== 'guard' || y < floorY(room.level) + 1) &&
        (!camera || o.h > 1.5) &&
        Math.abs(x - o.x) < o.w / 2 + r &&
        Math.abs(z - o.z) < o.d / 2 + r,
    )
  );
}
// The colours chosen for a room are kept by address, and by floor where each floor is
// a home of its own.
export const decorKey = (a, level) => 'a' + a.id + (a.penthouse || (a.type === 'flats' && level) ? '-' + level : '');
// What home-rooms.js makes of a floor: the lobby and the apartments of a residential
// tower (see towers.js), a penthouse, a small block, a townhouse or a little house.
export function homeKind(a, level) {
  if (a.type === 'office') return a.penthouse && level === a.levels - 1 ? 'penthouse' : a.b.homes ? (level ? 'tower' : 'lobby') : undefined;
  return ['flats', 'town', 'compact'].includes(a.type) ? a.type : undefined;
}
// The floors that work-rooms.js plans: offices, the hospital, the police station, the
// airport counters and the garages
const jobs = ['office', 'clinic', 'precinct', 'terminal', 'rental', 'mechanic', 'racing', 'cargo', 'contraband'];
export const workKind = (a, level) => (jobs.includes(a.type) && !homeKind(a, level) ? a.type : undefined);
function layout(a, level) {
  const { type, brand, b } = a;
  if (type === 'resort') {
    const gates = gatesOf(a, level), { items, suites } = resortFloor(b.use, level, a.levels, gates, b.index);
    return { ...withStairs(a, level, resortPlan.width, resortPlan.depth - stairwell.aisle - stairwell.width, items), gates, suites };
  }
  const kind = homeKind(a, level);
  if (kind) {
    const { width, depth, items, ...plan } = homeFloor(kind, { width: a.width, depth: a.depth, level, levels: a.levels, seed: a.id, office: kind === 'penthouse' && !b.homes });
    if (a.levels === 1) return { a, level, width, depth, items, ...plan };
    return { ...withStairs(a, level, width, depth - stairwell.aisle - stairwell.width, items), ...plan };
  }
  if (workKind(a, level)) {
    const { width, depth, items, ...plan } = workFloor(type, { width: a.width, depth: a.depth, level, levels: a.levels, seed: a.id, shift: a.shift, bank: a === agency, plate: b.plates?.[level] });
    if (a.levels === 1) return { a, level, width, depth, items, ...plan };
    return { ...withStairs(a, level, width, depth - stairwell.aisle - stairwell.width, items), ...plan };
  }
  // The shops, lobbies and stockrooms of the avenue, and the trailers
  const width = Math.min(a.width, 22), depth = Math.min(a.depth, 11);
  if (type === 'trailer') {
    const { items, windows } = trailerRoom(width);
    return { a, level, width, depth: Math.min(a.depth, 18), items, windows };
  }
  // The villas are real houses on the map: nothing leads into this room.
  const items = b.kind ? [] : level ? upstairs(a.id, level, width) : brand != null ? furnish(type, width, depth, shops[brand].flip) : groundRoom(type, width);
  return a.levels === 1 ? { a, level, width, depth, items } : withStairs(a, level, width, depth, items);
}
function withStairs(a, level, width, D, items) {
  const put = (kind, x, z, w, d, h) => items.push({ kind, x, z, w, d, h });
  const { half, aisle, width: span } = stairwell;
  const front = -D - aisle;
  const stair = { front, z: front - span / 2 };
  put('rail', 0, front, half * 2, 0.12, 1);
  // At the first and last storey one end has no connecting flight.
  if (!level) put('guard', half, stair.z, 0.12, span, 1);
  if (level === a.levels - 1) put('guard', -half, stair.z, 0.12, span, 1);
  const deep = D + aisle + span;
  return { a, level, width, depth: deep, items, stair, ...(a.levels >= cabin.floors && { lift: shaft(width, deep) }) };
}

// What the shops of a building put on the pavement, on the map. footing.js
// makes it solid and shopfronts.js draws it.
let things;
export function outside(b) {
  if (!things) {
    things = new Map();
    const placed = [];
    for (const { b, side, row, alley, shop, width, nx, nz, x, z } of bays) {
      if (typeof shop === 'string' || (side && (alley || (row && !(plazaAt(x + side, z)?.w >= 9))))) continue;
      for (const o of pavement(shop, width)) {
        const thing = {
          ...o, shop, nx, nz, x: x + nx * o.f + nz * o.u, z: z + nz * o.f - nx * o.u,
          w: nx ? o.d : o.w, d: nx ? o.w : o.d, long: o.w, deep: o.d,
        };
        // Two buildings may meet at a corner.
        if (placed.some((q) => Math.abs(q.x - thing.x) < (q.w + thing.w) / 2 + 0.1 && Math.abs(q.z - thing.z) < (q.d + thing.d) / 2 + 0.1)) continue;
        placed.push(thing);
        things.set(b, [...(things.get(b) || []), thing]);
      }
    }
  }
  return things.get(b) || [];
}
