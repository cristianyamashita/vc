// Three shooting clubs: one in the centre, one at the edge of the snow and one
// in the desert. Everything is measured from the middle of the firing line:
// `v` runs down the range towards the targets and `u` to the shooter's right.
// Only data and geometry, shared by the simulation, the map and the drawing.
import { boxDistance, connectRoad, joinRing, roadDistance, smooth } from './spurs.js';

export const lanePitch = 3.2;
// Where the shooter stands and where the counter in front of them is.
export const stance = -1.05;
const counterDepth = 0.5;
// The building behind the line, open towards the range.
export const lodge = { front: -6, back: -14, half: 10.6, door: 2.1, height: 3.7 };

// Rings are worth 1 to 10 from the edge to the middle. `radius` in metres.
const paper = (at, radius) => ({ kind: 'paper', at, radius, y: 1.5 });
const mover = (at, radius) => ({ kind: 'mover', at, radius, y: 1.5, sway: 1.1, period: 8 });
const plates = (at, radius) => ({ kind: 'plates', at, radius, y: 1.4, count: 5, gap: 0.56 });

export const clubPoint = (c, u, v) => ({ x: c.x + c.dx * v - c.dz * u, z: c.z + c.dz * v + c.dx * u });
export const clubLocal = (c, { x, z }) => ({
  u: (z - c.z) * c.dx - (x - c.x) * c.dz,
  v: (x - c.x) * c.dx + (z - c.z) * c.dz,
});
export function clubBox(c, u, v, w, d, more = {}) {
  return { ...clubPoint(c, u, v), y: c.y, w: c.dx ? d : w, d: c.dx ? w : d, ...more };
}

function club(id, name, x, z, dx, dz, lanes, options) {
  const half = (lanes.length * lanePitch) / 2 + 0.4;
  const c = {
    id, name, x, z, dx, dz, half, y: 0, bends: [],
    a: Math.atan2(dz, dx),
    length: Math.max(...lanes.map((l) => l.at)) + 2.5,
    ...options,
  };
  c.lanes = lanes.map((lane, i) => ({ ...lane, index: i, u: (i - (lanes.length - 1) / 2) * lanePitch }));
  // The car park lies in front of the door, on the side of the road.
  c.lot = clubBox(c, 0, (c.near + lodge.back - 1.5) / 2, 40, lodge.back - 1.5 - c.near);
  c.range = clubBox(c, 0, (c.length + 4 + lodge.back) / 2, half * 2 + 3, c.length + 4 - lodge.back);
  c.bays = [-1, 1].flatMap((side) => [5.6, 8.6, 11.6, 14.6, 17.6].map((u) => ({
    ...clubPoint(c, side * u, lodge.back - 5.2), a: c.a,
  })));
  c.door = { ...clubPoint(c, 0, lodge.back - 2.2), floor: 'G', place: name };
  c.clerk = { ...clubPoint(c, -6, lodge.back + 1.05), a: c.a };
  return c;
}

export const clubs = [
  club('centro', 'clubCity', -353, 441, 0, 1, [paper(10, 0.32), paper(10, 0.32), plates(15, 0.15), paper(15, 0.36), mover(20, 0.42), paper(25, 0.45)], {
    city: true, near: -34, wall: 4.6, host: 6, shirt: 0xc8452f,
  }),
  club('neve', 'clubSnow', 2492, -3368, 1, 0, [paper(25, 0.45), plates(25, 0.17), mover(35, 0.5), paper(50, 0.55), plates(50, 0.22), paper(100, 0.75)], {
    near: -34, wall: 2.6, station: 22835, level: 253, gate: [20, -25], host: 3, shirt: 0x2f6f8f,
  }),
  club('deserto', 'clubDesert', 2280, 3448, 0, 1, [paper(25, 0.45), plates(25, 0.17), mover(35, 0.5), paper(50, 0.55), paper(100, 0.75), paper(200, 1)], {
    near: -34, wall: 2.6, station: 3876, level: 19.8, gate: [0, -34], host: 8, shirt: 0x1f7a78,
  }),
];
export const clubById = (id) => clubs.find((c) => c.id === id);
// Where the road comes into the car park.
for (const c of clubs) if (c.gate) c.gate = clubPoint(c, ...c.gate);

// Once the ring has its height. In town the lot keeps the one of its middle.
export function connectClubs(sample, ground) {
  for (const c of clubs) {
    c.y = c.level ?? ground(c.lot.x, c.lot.z);
    if (c.station) {
      c.gate.y = c.y;
      connectRoad(c, sample(c.station));
    }
    c.door.y = c.clerk.y = c.lot.y = c.range.y = c.y;
  }
}

// Everything that stands there, for walking, driving and shooting.
export function clubWalls(c) {
  const box = (u, v, w, d, more) => clubBox(c, u, v, w, d, more);
  const { half, length } = c, { front, back, half: side, door, height: h } = lodge;
  const deep = 0.4 - back;
  return [
    // The back wall with its door, both sides, and the reception.
    ...[-1, 1].map((s) => box((s * (door + side)) / 2, back, side - door, 0.24, { h })),
    ...[-1, 1].map((s) => box(s * side, 0.4 - deep / 2, 0.24, deep, { h })),
    box(-6, back + 1.9, 6, 0.7, { cover: 1.08 }),
    box(6.1, back + 0.75, 4.6, 0.5, { cover: 0.46 }),
    // The counter of each lane and the screens between them.
    ...c.lanes.map((l) => box(l.u, counterDepth / -2, lanePitch - 0.1, counterDepth, { cover: 1.02 })),
    ...Array.from({ length: c.lanes.length + 1 }, (_, i) =>
      box((i - c.lanes.length / 2) * lanePitch, -0.75, 0.1, 1.9, { h: 2.15 })),
    ...[-1, 1].map((s) => box(s * (side + half) / 2, 0.3, Math.abs(side - half) + 0.24, 0.24, { h: 2.6 })),
    // Down the range: the sides and the butt that stops every shot.
    ...[-1, 1].map((s) => box(s * (half + 0.3), 0.3 + length / 2, 0.6, length, { h: c.wall })),
    box(0, length + 1.6, half * 2 + 1.2, 2.6, { h: 5 }),
  ];
}

const regional = clubs.filter((c) => !c.city);
// Levels the lot in town and, out of it, the road and the ground of a club.
export function clubGround(x, z, y) {
  for (const c of clubs) {
    if (!c.city || Math.abs(x - c.x) > 90 || Math.abs(z - c.z) > 90) continue;
    const d = Math.min(boxDistance(c.lot, x, z), boxDistance(c.range, x, z));
    if (d < 7) return c.y + (y - c.y) * smooth(d / 7);
  }
  return y;
}
export function clubGrade(x, z, y, ringDistance = Infinity, profile = y) {
  if (ringDistance < 52) return y;
  for (const c of regional) {
    if (Math.abs(x - c.x) > 420 || Math.abs(z - c.z) > 420 || !c.segments) continue;
    const road = roadDistance(c, x, z);
    const away = smooth((road.d - 44) / 80);
    let land = y;
    if (road.d < 124) {
      const t = Math.min(1, road.s / Math.max(1, c.roadLength - 12));
      const ramp = c.driveway.y + (c.y - c.driveway.y) * t;
      land = ramp + (land - ramp) * away;
    }
    const pad = Math.min(boxDistance(c.lot, x, z), boxDistance(c.range, x, z));
    if (pad < 160) land = c.y + (land - c.y) * smooth((pad - 40) / 120);
    if (land === y) continue;
    return joinRing(land, y, profile, ringDistance, away);
  }
  return y;
}
// Neither trees nor grass on the ground of a club or on its road.
export function onClubLand(x, z) {
  for (const c of clubs) {
    if (Math.abs(x - c.x) > 420 || Math.abs(z - c.z) > 420) continue;
    if (boxDistance(c.lot, x, z) < 2 || boxDistance(c.range, x, z) < 2) return true;
    if (c.segments && roadDistance(c, x, z).d < 11) return true;
  }
  return false;
}
// The club somebody is in, indoors or on its range.
export const clubAt = (q) => clubs.find((c) => boxDistance(c.range, q.x, q.z) <= 0);
export const clubNear = (q, reach) =>
  clubs.find((c) => Math.min(boxDistance(c.lot, q.x, q.z), boxDistance(c.range, q.x, q.z)) < reach);
// Under its roof, where the camera has to come closer.
export function inLodge(q) {
  const c = clubAt(q);
  if (!c) return;
  const { u, v } = clubLocal(c, q);
  return v > lodge.back && v < 1 && Math.abs(u) < lodge.half ? c : undefined;
}
// In front of the reception.
export function deskAt(q) {
  const c = clubAt(q);
  if (!c) return;
  const { u, v } = clubLocal(c, q);
  return u > -9.2 && u < -2.4 && v > lodge.back + 2 && v < lodge.back + 4.4 ? c : undefined;
}
// The lane whose booth somebody stands in.
export function laneAt(q) {
  const c = clubAt(q);
  if (!c || (q.floor && q.floor !== 'G')) return;
  const { u, v } = clubLocal(c, q);
  if (v > -0.4 || v < -2.4) return;
  const lane = c.lanes.find((l) => Math.abs(l.u - u) < lanePitch / 2);
  return lane && { club: c, lane };
}
