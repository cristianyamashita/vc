import * as beach from './villa-plan.js';
import * as manor from './manor-plan.js';
// The beach houses and the villas in the districts have plans of their own, see
// villa-plan.js and manor-plan.js. The functions below take the houses of the
// players and those, which have `b.villa`.
const planOf = (b) => (b.manor ? manor : beach);
// Local metres. The street is on the +Z side. Each shape is shared by
// the renderer and pedestrian collision checks, including the stair opening.
export const groundLevel = 0.16,
  upperLevel = 3.72;
// Climb east along the rear wall. Both ends open onto level turning space.
export const stair = { z: -5.68, half: 1.06, foot: -3.6, top: 3, steps: 20 };
const back = stair.z - stair.half,
  frontEdge = stair.z + stair.half;
export const tread = (stair.top - stair.foot) / stair.steps;
export const stepX = (i) => stair.foot + (i + 0.5) * tread;
export const doorX = 4;
// Inside one of the houses of the players, not in a room of another building.
export const atHouse = (p) => ['H0', 'H1', 'HS'].includes(p.floor);
export const isIndoors = (p) => p.floor?.startsWith('I:') || p.floor === 'H0' || p.floor === 'H1' || p.floor === 'HS';

const footprint = (x, z, w, d) => ({ x, z, w, d });
const rect = (left, right, back, front) =>
  footprint((left + right) / 2, (front + back) / 2, right - left, front - back);
export const groundWalls = [
  rect(-8.5, 8.5, -7, -6.76),
  rect(-8.5, -8.26, -6.76, 6.76),
  rect(8.26, 8.5, -6.76, 6.76),
  rect(-8.5, doorX - 1, 6.76, 7),
  rect(doorX + 1, 8.5, 6.76, 7),
  // Bathroom, with a clear opening onto the entrance hall.
  rect(3.2, 3.38, -6.76, -2.2),
  rect(3.38, 4.4, -2.38, -2.2),
  rect(6.1, 8.26, -2.38, -2.2),
];
export const stairSide = rect(stair.foot, stair.top, frontEdge, frontEdge + 0.12);
export const stairBack = rect(stair.top, stair.top + 0.16, back, frontEdge);
export const stairGuard = rect(stair.foot - 0.12, stair.foot, back, frontEdge + 0.12);
export const lowerFurniture = {
  hallTable: footprint(7.91, 4.92, 0.62, 2.44),
  sofa: footprint(-2.35, 2.46, 1.15, 3.75),
  coffee: footprint(-4.85, 2.46, 1.18, 2.24),
  console: footprint(-7.93, 2.46, 0.58, 3.82),
  kitchen: footprint(-7.81, -3.45, 0.86, 6.5),
  fridge: footprint(-6.74, -6.14, 1.12, 1),
  island: footprint(-4.7, -1.98, 3.32, 1.05),
  vanity: footprint(3.85, -4.94, 0.8, 2.25),
  toilet: footprint(5.45, -6.14, 0.82, 1),
  shower: footprint(7.28, -5.68, 1.85, 2.03),
};
export const upperFurniture = {
  double: footprint(-4.96, -0.76, 2.48, 3.02),
  twin: footprint(4.96, -0.76, 1.79, 3.02),
  leftDesk: footprint(-0.55, 3.38, 0.82, 2.48),
  rightDesk: footprint(0.55, 3.38, 0.82, 2.48),
  leftCloset: footprint(-0.55, 0, 0.82, 2.5),
  rightCloset: footprint(0.55, 0, 0.82, 2.5),
};

// Panes in the outer walls: position along the wall, height and size.
export const groundPanes = {
  front: { at: -3.34, y: 1.71, w: 7.78, h: 2.12 },
  left: { at: -1.87, y: 1.95, w: 2.22, h: 1.24 },
  right: { at: 1.15, y: 1.75, w: 4.16, h: 1.8 },
};
export const upperPanes = {
  side: { at: 2.36, y: 5.23, w: 3.38, h: 1.81 },
  rear: { at: 4.125, y: 5.23, w: 4, h: 1.81 },
};

// Each lot saves one bit per opening. Solid leaves slide into the wall,
// and each pair of glass leaves slides behind its fixed outer panes.
function door(bit, x, z, width, base, height, slide) {
  return { ...footprint(x, z, width, 0.16), bit, base, height, slide };
}
const entry = door(1, doorX, 6.88, 2, groundLevel, 2.66, 1);
const bathroom = door(2, 5.25, -2.29, 1.7, groundLevel, 2.31, 1);
const bedrooms = [-1, 1].map((s) => door(s < 0 ? 4 : 8, s * 2.765, -2.41, 1.77, upperLevel, 2.48, s));
export const balconyFront = 8.48;
export const railTop = upperLevel + 1;
// Outer faces of the upper slab, which is also the floor of the balcony.
export const slabEdge = { x: 8.83, back: -7.3, front: 8.8, bottom: 3.38 };
export const facadeZ = 5.76;
function plan(offset) {
  const l = offset - 7.15,
    r = offset + 7.15;
  const glazing = [-1, 1].map((s) =>
    door(s < 0 ? 16 : 32, s * 4.095 + offset / 2, facadeZ, 2.34, upperLevel, 2.48, 0),
  );
  const [left, right] = glazing;
  const doors = [entry, bathroom, ...bedrooms, ...glazing];
  const front = [
    rect(l, left.x - left.w / 2, 5.64, 5.88),
    rect(left.x + left.w / 2, right.x - right.w / 2, 5.64, 5.88),
    rect(right.x + right.w / 2, r, 5.64, 5.88),
  ];
  const planters = [-1, 1].map((s) => footprint(offset + s * 6.03, 7.74, 2.08, 0.66));
  // The common landing runs behind both rooms. Neither bedroom is a passage.
  const upperWalls = [
    rect(l, r, -7, -6.76),
    rect(l, l + 0.24, -6.76, 5.64),
    rect(r - 0.24, r, -6.76, 5.64),
    rect(l + 0.24, -3.65, -2.5, -2.32),
    rect(3.65, r - 0.24, -2.5, -2.32),
    rect(-1.88, 1.88, -2.5, -2.32),
    rect(-0.1, 0.1, -2.32, 5.64),
  ];
  // Cut both the slab and its finish from the same stairwell bounds.
  const aroundStair = (l, r, rear, front) => [
    rect(l, r, rear, back),
    rect(l, r, frontEdge, front),
    rect(l, stair.foot, back, frontEdge),
    rect(stair.top, r, back, frontEdge),
  ];
  const slab = aroundStair(-slabEdge.x, slabEdge.x, slabEdge.back, slabEdge.front);
  const flooring = aroundStair(l + 0.2, r - 0.2, -6.8, 5.72);
  return {
    offset,
    upperWalls,
    front,
    doors,
    glazing,
    planters,
    slab,
    flooring,
    down: [...groundWalls, stairSide, stairBack, ...Object.values(lowerFurniture)],
    up: [...upperWalls, ...front, stairSide, stairGuard, ...planters, ...Object.values(upperFurniture)],
  };
}
const plans = [plan(-0.5), plan(0), plan(0.5)];
export const housePlan = (b) => plans[(Math.abs(b.x) + Math.abs(b.z)) % 3];
const hit = (a, x, z, r) => Math.abs(a.x - x) < a.w / 2 + r && Math.abs(a.z - z) < a.d / 2 + r;
const onStair = (x, z) => z >= back && z <= frontEdge && x >= stair.foot && x <= stair.top;
const rise = (x) => groundLevel + ((upperLevel - groundLevel) * (x - stair.foot)) / (stair.top - stair.foot);

// Older saves can resume midway up the former central flight. Preserve
// height and turn the heading with the stairs, even when visiting a lot.
export function restoreStair(b, p) {
  if (b?.villa) return;
  if (!b || onStair(p.x - b.x, p.z - b.z)) return;
  const progress = Math.max(0, Math.min(1, (p.y - b.y - groundLevel) / (upperLevel - groundLevel)));
  p.x = b.x + stair.foot + progress * (stair.top - stair.foot);
  p.z = b.z + stair.z;
  p.a += Math.PI / 2;
}

export function packAction(b, p) {
  if (b && b.lot === p.lot && isIndoors(p) && !p.rest) return p.packOff ? 'wearPack' : 'removePack';
}

// Prefer the doorway until the player has stepped into the bedroom.
export function furnitureAction(b, p, own) {
  if (b?.villa) return own ? manor.kitchenAction(b, p) : undefined;
  if (!b) return;
  const x = p.x - b.x,
    z = p.z - b.z;
  const near = (a) =>
    Math.hypot(Math.max(0, Math.abs(x - a.x) - a.w / 2), Math.max(0, Math.abs(z - a.z) - a.d / 2)) <= 1.25;
  if (p.floor === 'H1' && z > -1.2 && near(bedAt(x))) return 'sleep';
  if (p.floor !== 'H0') return;
  const { sofa, kitchen, fridge, island, hallTable } = lowerFurniture;
  if (near(sofa)) return 'sit';
  // What is in the kitchen belongs to whoever lives there.
  if (b.lot !== p.lot) return;
  if (near(hallTable)) return packAction(b, p);
  if (near(fridge)) return 'fridge';
  if ([kitchen, island].some(near)) return 'eat';
}

// How far the walker can go on the balcony, whose rails are on three sides.
const onDeck = (layout, x, z, r) => Math.abs(x - layout.offset) <= 7.15 - r && z <= balconyFront - r - 0.04;
// The floor of the balcony, whether somebody is in front of the facade at that
// height and where the roof begins
export const upstairs = (b) => b.y + (b.villa ? planOf(b).high : upperLevel);
export const outFront = (b, x, z) => (b.villa ? planOf(b).outsideRoom(b, x, z) : z > b.z + facadeZ + 0.12);
export const eavesOf = (b) => b.y + (b.villa ? planOf(b).eaves : 6.4);
// The way over the rail of the balcony, as an angle
export const offBalcony = (b) => (b?.turn < 0 ? -1 : 1) * (Math.PI / 2);
// For places.js and manhunt.js: the furniture of a floor of one of those houses,
// whether a wall is between two places on it, and where to wait at its door
export const floorOf = (b, level) => planOf(b).roomOf(b, level);
export const walled = (b, ...rest) => planOf(b).hidden(b, ...rest);
export const doorstepOf = (b) => (b.manor ? manor.doorstep(b) : b.villa ? { x: b.x + beach.entry.x, z: b.z + beach.entry.z } : { x: b.x + 4, z: b.z + 8.9 });
// Over the rail of the balcony, or back over it, for whoever is in the air.
export function pastRail(b, x, z, r) {
  if (b.villa) return planOf(b).pastRail(b, x, z, r);
  return z - b.z > facadeZ + 0.12 && !onDeck(housePlan(b), x - b.x, z - b.z, r);
}
// At the front rail and looking out. Facing the house, F is for its doors.
export function balconyAction(b, p) {
  if (b && (b.villa ? planOf(b).atRail(b, p) : p.floor === 'H1' && p.z - b.z > balconyFront - 1.15 && Math.sin(p.a) > 0.35)) return 'jumpOff';
}
// What the balcony, the roof beside it and the carport are to somebody outside
// and that high: { x, z, w, d, top }, with half sizes, in world coordinates.
export function balconyLedges(b) {
  if (b.villa) return planOf(b).ledges(b);
  const { offset } = housePlan(b);
  const box = (l, r, back, front, top) => ({ x: b.x + (l + r) / 2, z: b.z + (back + front) / 2, w: (r - l) / 2, d: (front - back) / 2, top: b.y + top });
  return [
    box(-slabEdge.x, slabEdge.x, 6.9, slabEdge.front, upperLevel),
    box(offset - 7.3, offset + 7.3, balconyFront - 0.04, balconyFront + 0.04, railTop),
    ...[-1, 1].map((s) => box(offset + s * 7.2 - 0.04, offset + s * 7.2 + 0.04, 5.94, balconyFront, railTop)),
    box(9.3, 16.7, -5.4, 5.4, 3.265),
  ];
}

const bedAt = (x) => (x < 0 ? upperFurniture.double : upperFurniture.twin);
// The first place that `taken` does not refuse, if there is one.
// `close`: Noa also fits on the other side of the narrow bed.
export function restPose(b, p, kind, taken = () => false, close = false) {
  const seat = kind === 'sit';
  const target = seat ? lowerFurniture.sofa : bedAt(p.x - b.x), side = -Math.sign(target.x) * 0.235 * target.w;
  // Sit near the front edge, or line up with the pillow on the room side.
  const offsets = seat ? [0, 1.15, -1.15].map((z) => [-0.32, z]) : (close || target.w > 2 ? [side, -side] : [side]).map((x) => [x, -0.17]);
  return offsets
    .map(([x, z]) => ({ x: b.x + target.x + x, z: b.z + target.z + z, a: seat ? Math.PI : Math.PI / 2, v: 0 }))
    .find((at) => !taken(at));
}

// What the sofa of an ordinary house has around `p`, like the places of places.js.
export function sofaAt(b, p) {
  const z = p.z - b.z - lowerFurniture.sofa.z, arm = (s) => (s * z > 0.5 ? 1.76 - Math.abs(z) : 0);
  // They face the other way, so the right hand is towards -z.
  return { seat: 0.55, lean: 0.2, rests: { back: [0.43, 0.68], arms: [arm(1), arm(-1)], high: 0.355 } };
}

// The same for somebody on one of its beds: the green quilt or the blue one
export function bedOf(b, p) {
  const wide = bedAt(p.x - b.x) === upperFurniture.double;
  return { seat: 1.065, quilt: { wide: wide ? 0.58 : 0.44, color: wide ? 0x416861 : 0x416782 } };
}

export function nearbyDoor(b, p) {
  if (b?.villa) return ['G', 'H0', 'H1'].includes(p.floor) ? planOf(b).nearbyDoor(b, p) : undefined;
  if (!b || !['G', 'H0', 'H1'].includes(p.floor)) return;
  return housePlan(b).doors.find(
    (d) =>
      (p.floor === 'G' ? d === entry : (p.floor === 'H1') === (d.base === upperLevel)) &&
      Math.abs(p.x - b.x - d.x) < d.w / 2 + 0.62 &&
      Math.abs(p.z - b.z - d.z) < (d === entry ? 2.8 : 1.9),
  );
}

export function inDoorway(b, door, p, radius) {
  if (b.villa) return planOf(b).inDoorway(b, door, p, radius);
  return Math.abs(p.y - b.y - door.base) < 1.6 && hit(door, p.x - b.x, p.z - b.z, radius);
}

const doorBlocked = (layout, open, up, x, z, r) =>
  layout.doors.some((d) => !(open & d.bit) && (d.base === upperLevel) === up && hit(d, x, z, r));

export function houseStep(b, p, X, Z, r, open = 0) {
  if (b.villa) return planOf(b).step(b, p, X, Z, r, open);
  const x = X - b.x,
    z = Z - b.z,
    layout = housePlan(b);
  const up = p.floor === 'H1' || (p.floor === 'HS' && x > stair.top);
  if (up && (Math.abs(x - layout.offset) > 7.15 - r || z > balconyFront - r - 0.04 || z < -7)) return;
  if (doorBlocked(layout, open, up, x, z, r)) return;
  if (onStair(x, z)) {
    const y = b.y + rise(x);
    // On the flight only the rails constrain the walker. The bathroom
    // wall and the upstairs guard end below/above the opposite landing.
    if (Math.abs(z - stair.z) > stair.half - r || Math.abs(y - p.y) > 0.45) return;
    return { id: 'HS', y };
  }
  if ((up ? layout.up : layout.down).some((a) => hit(a, x, z, r))) return;
  if (up) return { id: 'H1', y: b.y + upperLevel };
  if (Math.abs(x) > 8.5 || Math.abs(z) > 7) return { id: 'G', y: b.y };
  return { id: 'H0', y: b.y + groundLevel };
}

export function houseCameraBlocked(b, X, Y, Z, open = 0) {
  if (b.villa) return planOf(b).cameraBlocked(b, X, Y, Z, open);
  const x = X - b.x,
    y = Y - b.y,
    z = Z - b.z;
  const layout = housePlan(b);
  // Outside, only the balcony itself is in the way.
  if (Math.abs(z) > 7.15) return z > 0 && z < slabEdge.front + 0.15 && y >= slabEdge.bottom - 0.12 && y <= upperLevel + 0.1;
  if (y >= 6.64) return true;
  if (y >= upperLevel - 0.45 && y <= upperLevel + 0.1 && !onStair(x, z)) return true;
  if (onStair(x, z) && y < rise(x) + 0.15) return true;
  if (doorBlocked(layout, open, y > upperLevel, x, z, 0.16)) return true;
  if (y > upperLevel)
    return (
      layout.front.some((a) => hit(a, x, z, 0.16)) ||
      layout.upperWalls.some((a) => hit(a, x, z, 0.16)) ||
      hit(upperFurniture.leftCloset, x, z, 0.16) ||
      hit(upperFurniture.rightCloset, x, z, 0.16)
    );
  return (
    [lowerFurniture.fridge, lowerFurniture.shower].some((a) => hit(a, x, z, 0.16)) ||
    groundWalls.some((a) => hit(a, x, z, 0.16)) ||
    (hit(stairSide, x, z, 0.15) && y < rise(x) + 0.2) ||
    hit(stairBack, x, z, 0.15)
  );
}

// What stops a bullet. It goes through open doors and glass, a rocket only
// through open doors. The balcony has rails with gaps, so nothing stops there.
export function houseStops(b, X, Y, Z, open = 0, blast = false) {
  if (b.villa) return planOf(b).stops(b, X, Y, Z, open, blast);
  const x = X - b.x, y = Y - b.y, z = Z - b.z, r = 0.05;
  if (y < groundLevel) return Math.abs(x) < 8.57 && Math.abs(z) < 7.07;
  const layout = housePlan(b), side = x - layout.offset;
  if (y >= slabEdge.bottom && y <= upperLevel)
    return Math.abs(x) < slabEdge.x && z > slabEdge.back && z < slabEdge.front && !onStair(x, z);
  if (y >= 6.64) return y < 7.05 && Math.abs(side) < 7.56 && Math.abs(z + 0.56) < 6.9;
  if (Math.abs(x) > 8.6 || Math.abs(z) > 7.1) return false;
  if (onStair(x, z) && y < rise(x)) return true;
  const up = y > upperLevel;
  const pane = (g, along, at = g.at) => Math.abs(along - at) < g.w / 2 && Math.abs(y - g.y) < g.h / 2;
  const window = up
    ? (z < -6.7 && [-1, 1].some((s) => pane(upperPanes.rear, side, s * upperPanes.rear.at))) ||
      (Math.abs(side) > 6.85 && z < 5.6 && pane(upperPanes.side, z))
    : (z > 6.7 && pane(groundPanes.front, x)) ||
      (x < -8.2 && pane(groundPanes.left, z)) || (x > 8.2 && pane(groundPanes.right, z));
  if (window) return blast;
  for (const d of layout.doors) {
    const glass = layout.glazing.includes(d), free = Math.abs(x - d.x) < d.w / 2 && !!(open & d.bit);
    if ((d.base === upperLevel) !== up || Math.abs(x - d.x) >= (glass ? d.w : d.w / 2) || Math.abs(z - d.z) >= 0.12 + r) continue;
    return y > d.base + d.height || (!free && (!glass || blast));
  }
  const { fridge } = lowerFurniture, { leftCloset, rightCloset } = upperFurniture;
  if (up) return [...layout.upperWalls, ...layout.front, leftCloset, rightCloset].some((a) => hit(a, x, z, r));
  return [...groundWalls, stairBack].some((a) => hit(a, x, z, r)) || (y < 2.46 && hit(fridge, x, z, 0));
}

export function roomName(p, b) {
  if (b.villa) return planOf(b).roomName(p, b);
  if (p.floor === 'HS') return 'stairs';
  const x = p.x - b.x,
    z = p.z - b.z;
  if (p.floor === 'H1' && z > facadeZ) return 'balcony';
  if (p.floor === 'H1') return z < -2.41 ? 'landing' : x < 0 ? 'bedroomOne' : 'bedroomTwo';
  if (x > 3.2 && z < -2.2) return 'bathroom';
  if (x < -0.6 && z >= -0.5) return 'livingRoom';
  if (x < -1.2 && (z >= -4.3 || x < -5.8)) return 'kitchen';
  return 'hall';
}
