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

// Each lot saves one bit per opening. Solid leaves slide into the wall,
// and each pair of glass leaves slides behind its fixed outer panes.
function door(bit, x, z, width, base, height, slide) {
  return { ...footprint(x, z, width, 0.16), bit, base, height, slide };
}
const entry = door(1, doorX, 6.88, 2, groundLevel, 2.66, 1);
const bathroom = door(2, 5.25, -2.29, 1.7, groundLevel, 2.31, 1);
const bedrooms = [-1, 1].map((s) => door(s < 0 ? 4 : 8, s * 2.765, -2.41, 1.77, upperLevel, 2.48, s));
export const balconyFront = 8.48;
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
  const slab = aroundStair(-8.83, 8.83, -7.3, 8.8);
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
export function furnitureAction(b, p) {
  if (!b || b.lot !== p.lot) return;
  const x = p.x - b.x,
    z = p.z - b.z;
  const near = (a) =>
    Math.hypot(Math.max(0, Math.abs(x - a.x) - a.w / 2), Math.max(0, Math.abs(z - a.z) - a.d / 2)) <= 1.25;
  if (p.floor === 'H1' && z > -1.2 && near(bedAt(x))) return 'sleep';
  if (p.floor !== 'H0') return;
  const { sofa, kitchen, fridge, island, hallTable } = lowerFurniture;
  if (near(sofa)) return 'sit';
  if (near(hallTable)) return packAction(b, p);
  if ([kitchen, fridge, island].some(near)) return 'eat';
}

const bedAt = (x) => (x < 0 ? upperFurniture.double : upperFurniture.twin);
export function restPose(b, p, kind) {
  const seat = kind === 'sit';
  const target = seat ? lowerFurniture.sofa : bedAt(p.x - b.x);
  // Sit near the front edge, or line up with the pillow on the room side.
  const offset = seat ? -0.32 : -Math.sign(target.x) * 0.235 * target.w;
  return {
    x: b.x + target.x + offset,
    z: b.z + target.z - (seat ? 0 : 0.17),
    a: seat ? Math.PI : Math.PI / 2,
    v: 0,
  };
}

export function nearbyDoor(b, p) {
  if (!b || !['G', 'H0', 'H1'].includes(p.floor)) return;
  return housePlan(b).doors.find(
    (d) =>
      (p.floor === 'G' ? d === entry : (p.floor === 'H1') === (d.base === upperLevel)) &&
      Math.abs(p.x - b.x - d.x) < d.w / 2 + 0.62 &&
      Math.abs(p.z - b.z - d.z) < (d === entry ? 2.8 : 1.9),
  );
}

export function inDoorway(b, door, p, radius) {
  return Math.abs(p.y - b.y - door.base) < 1.6 && hit(door, p.x - b.x, p.z - b.z, radius);
}

const doorBlocked = (layout, open, up, x, z, r) =>
  layout.doors.some((d) => !(open & d.bit) && (d.base === upperLevel) === up && hit(d, x, z, r));

export function houseStep(b, p, X, Z, r, open = 0) {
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
  const x = X - b.x,
    y = Y - b.y,
    z = Z - b.z;
  const layout = housePlan(b);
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

export function roomName(p, b) {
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
