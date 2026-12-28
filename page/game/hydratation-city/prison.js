// Local coordinates measured from the exercise yard. The entrance faces west.
import { boxDistance, smooth } from './spurs.js';

export const prison = {
  x: 4227,
  z: 855,
  y: 54.5,
  station: 892.3,
  bends: [],
  gate: { x: 4137, z: 855, y: 54.5 },
  arrival: { x: 4178, z: 855, y: 54.5, floor: 'G', place: 'prison' },
};
const site = { x: 4205, z: 855, w: 146, d: 86 };
const access = { x: 3910, z: 855, w: 480, d: 18 };
const setback = (x, z) => Math.min(boxDistance(site, x, z), boxDistance(access, x, z));
export const prisonLand = (x, z) => x > 3660 && Math.abs(z - 855) < 50 && setback(x, z) < 3;
export function prisonGrade(x, z, y, distance = Infinity) {
  if (x < 3660 || Math.abs(z - 855) > 160) return y;
  return y + (prison.y - y) * smooth((distance - 40) / 75) * smooth((100 - setback(x, z)) / 70);
}

// One plan for the collision index and the static meshes.
export const prisonWalls = [],
  cells = [],
  rooms = [],
  tables = [];
function wall(x, z, w, d, h, kind = 'wall') {
  prisonWalls.push({ x: prison.x + x, z: prison.z + z, y: prison.y, w, d, h, kind });
}
for (const side of [-1, 1]) {
  wall(side * 14.6, 0, 0.12, 0.12, 3.8, 'hoop');
  for (let x = -18.4; x < 19; x += 9.2) wall(x, side * 20.5, 0.18, 0.18, 3.82, 'post');
  wall(0, side * 37, 88, 0.8, 6, 'outer');
  wall(-44, side * 21, 0.8, 32, 6, 'outer');
  wall(-44, side * 3.5, 0.36, 3, 4.5, 'gate');
  for (const x of [-44, 44]) wall(x, side * 37, 4, 4, 7.825, 'tower');

  wall(0, side * 30, 46, 0.35, 3.8);
  for (let i = 0; i <= 10; i++) {
    const x = (i - 5) * 4.6;
    wall(x, side * 27, 0.24, 6, 3.8);
    if (i === 10) break;
    cells.push({ x: x + 2.3, side });
    for (const dx of [0.8, 3.8]) wall(x + dx, side * 24, 1.6, 0.12, 3.8, 'bars');
    wall(x + 0.9, side * 27, 1.18, 2.5, 2.2, 'bunk');
    wall(x + 3.75, side * 29.18, 0.8, 1, 1, 'toilet');
    wall(x + 4.1, side * 27.25, 0.62, 0.78, 1, 'sink');
    wall(x + 3, side * 29, 0.12, 2, 1.55);
  }

  room(-33, side * 13, 12, 12, side < 0 ? 'administration' : 'infirmary');
}
wall(44, 0, 0.8, 74, 6, 'outer');
function room(x, z, w, d, name) {
  const front = x < 0 ? 1 : -1;
  rooms.push({ x, z, w, d, name, front });
  wall(x - (front * w) / 2, z, 0.32, d, 4);
  for (const s of [-1, 1]) {
    if (name === 'messHall' && s === -1) {
      for (const dx of [-4.25, 4.25]) wall(x + dx, -16, 5.5, 0.32, 4);
    } else wall(x, z + (s * d) / 2, w, 0.32, 4);
    wall(x + (front * w) / 2, z + (s * (d + 3)) / 4, 0.32, (d - 3) / 2, 4);
  }
}
room(32, 0, 14, 32, 'messHall');
for (const x of [25, 39]) wall(x, -22, 0.32, 12, 4);
wall(32, -28, 14, 0.32, 4);
wall(32, -27, 11, 1.4, 1, 'counter');
wall(32, -21, 6, 1.6, 0.96, 'counter');
wall(37.8, -20, 1.4, 5, 2.6, 'cold');
for (const x of [29, 34])
  for (const z of [-12, -6, 0, 6, 12]) {
    tables.push({ x, z });
    wall(x, z, 2.4, 2.2, 0.82, 'table');
  }
wall(37.6, 0, 1.2, 24, 1.05, 'counter');
for (const z of [-16, -14, -12, -10, 12, 14]) wall(-38, z, 1.2, 1.95, 2.22, 'cabinet');
for (const z of [-14, -12]) wall(-34, z, 0.68, 0.67, 1.4, 'chair');
wall(-33, -13, 1.2, 5, 0.85, 'desk');
for (const z of [10, 16]) wall(-34, z, 2.4, 1, 0.8, 'cot');

// Roof slabs stop drones and projectiles but leave the walkways below clear.
export const watchtowers = prisonWalls.filter((b) => b.kind === 'tower');
const slabs = [
  { x: 32, z: -22, w: 15.6, d: 12, base: 4, top: 4.42 },
  ...watchtowers.map((t) => ({ x: t.x - prison.x, z: t.z - prison.z, w: 6.3, d: 6.3, base: 10.2, top: 10.7 })),
  ...rooms.map(({ x, z, w, d }) => ({ x, z, w: w + 1.6, d: d + 1.6, base: 4, top: 4.42 })),
  ...[-1, 1].map((side) => ({ x: 0, z: side * 25.5, w: 47.5, d: 11, base: 3.78, top: 4.1 })),
  { x: -44, z: 0, w: 1.6, d: 12, base: 4.5, top: 6.14 },
];
export function prisonRoof(x, y, z, r = 0) {
  if (Math.abs(x - prison.x) > 48 + r || Math.abs(z - prison.z) > 41 + r) return false;
  return slabs.some(
    (s) => y >= prison.y + s.base - r && y <= prison.y + s.top + r && boxDistance(s, x - prison.x, z - prison.z) <= r,
  );
}

export const entrances = [
  { x: -44, z: 0, width: 4, gate: true },
  ...rooms.map((r) => ({ x: r.x + (r.front * r.w) / 2, z: r.z, width: 3 })),
  { x: 32, z: -16, width: 3, across: true },
];
const near = (p, x, z, d) => Math.abs(p.y - prison.y) < 2.5 && Math.hypot(p.x - prison.x - x, p.z - prison.z - z) < d;
export const atGate = (p) => near(p, -44, 0, 8);
export function automatic(w, door) {
  if (Object.values(w.players ?? {}).some((p) => p.online && near(p, door.x, door.z, door.gate ? 8 : 3.6))) return true;
  return !door.gate && w.people?.some((n) => n.prisonRole && near(n, door.x, door.z, 2.6));
}
export function cellAt(p) {
  if (p.floor !== 'G' || Math.abs(p.x - prison.x) > 24) return -1;
  return cells.findIndex((c) => near(p, c.x, c.side * 24, 2.2));
}
export function cellOpen(w, i) {
  if (w.roomDoors?.prison?.includes(i)) return true;
  const c = cells[i];
  // Hold a sliding grille until the last visitor has cleared the threshold.
  if (
    Object.values(w.players ?? {}).some(
      (p) => p.online && Math.abs(p.x - prison.x - c.x) < 0.7 && Math.abs(p.z - prison.z - c.side * 24) < 0.39,
    )
  )
    return true;
  return w.people?.some((n) => n.cell === i && near(n, c.x, c.side * 24, 1.55));
}
export function toggleCell(w, i) {
  const open = (w.roomDoors ??= {}).prison ?? [];
  const c = cells[i];
  if (open.includes(i) && Object.values(w.players ?? {}).some((p) => p.online && near(p, c.x, c.side * 24, 0.7)))
    return 'busy';
  w.roomDoors.prison = open.includes(i) ? open.filter((k) => k !== i) : [...open, i];
  return 'ok';
}
export function prisonDoorBlocks(w, X, Z, r, drive) {
  const x = X - prison.x,
    z = Z - prison.z;
  if (Math.abs(z) > 31 + r || Math.abs(x) > 45 + r) return false;
  for (const door of entrances) {
    const dx = Math.abs(x - door.x),
      dz = Math.abs(z - door.z);
    if (
      (door.across ? dz : dx) < r + 0.1 &&
      (door.across ? dx : dz) < r + door.width / 2 &&
      (drive || !w || !automatic(w, door))
    )
      return true;
  }
  if (Math.abs(Math.abs(z) - 24) > r + 0.07) return false;
  return cells.some((c, i) => z * c.side > 0 && Math.abs(x - c.x) < 0.7 + r && (drive || !w || !cellOpen(w, i)));
}
