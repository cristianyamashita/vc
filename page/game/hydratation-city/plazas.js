// The paving beside the buildings of the avenue, where shops open onto what
// would otherwise be a lawn. Shared by the drawing and the simulation.
import { agencyShop, bank, buildings, height, hospital, interiors, policeStation, venues } from './world.js';

// Everything between two walls this close is paved. A wider lawn keeps its
// grass, with a promenade along the shops.
const passage = 19, margin = 13, promenade = 9;
// Shops on the ground floor, see addresses.js.
export const retailSite = ({ x, z }) => Math.abs(z) <= 85 && Math.abs(x) < 565;
export const shopSite = (b) => b.style !== 'house' && !b.kind && retailSite(b) &&
  !(b.z < 0 && (b.x === hospital.x || b.x === policeStation.x));
// Where the pavement of the avenue ends, see streets.js. The square of the
// clinic and the police station already has its own paving.
const kerb = (x, south) => (south ? 20 : x < -200 ? 21.8 : x > -182 && x < -78 ? 47 : 20);

// Paved rectangles. `open` is the side of the lawn, 0 between two walls.
export const plazas = [];
// Half of the side walls of a shop is outside of its size, which counts beside a passage.
const blocks = [...buildings, ...interiors.map((b) => (b === agencyShop ? { ...b, w: b.w + 0.4 } : b)), ...venues.map(({ x }) => ({ x, z: 37, w: 30, d: 21 }))];
for (const b of buildings.filter(shopSite))
  for (const side of [-1, 1]) {
    const south = b.z > 0, wall = b.x + (side * b.w) / 2, back = Math.abs(b.z) + b.d / 2 + 4;
    let room = Infinity, walls = false, far = back;
    for (const o of blocks) {
      const d = side * (o.x - wall) - o.w / 2;
      if (o === b || d < -0.5 || d >= room || Math.abs(o.z - b.z) >= (o.d + b.d) / 2) continue;
      [room, walls, far] = [d, true, Math.abs(o.z) + o.d / 2 + 4];
    }
    // The pavement of the next cross street, or the promenade of the river.
    const axis = 200 * (side > 0 ? Math.ceil(wall / 200) : Math.floor(wall / 200));
    const next = axis ? side * (axis - wall) - 15 : side * (bank(b.z, wall) - wall) - 6.6;
    if (next < room) [room, walls] = [next, false];
    if (room < 0.4) continue;
    const full = room <= (walls ? passage : margin);
    const w = full ? room : promenade, x = wall + (side * w) / 2;
    const z0 = kerb(x, south), z1 = full && walls ? Math.max(back, far) : back;
    // Two shops may face each other across the same passage.
    if (plazas.some((o) => Math.abs(o.x - x) < 0.1 && Math.sign(o.z) === Math.sign(b.z))) continue;
    plazas.push({ x, z: ((south ? 1 : -1) * (z0 + z1)) / 2, w, d: z1 - z0, side, open: full ? 0 : side, shut: full && walls });
  }
export const plazaAt = (x, z, margin = 0) =>
  plazas.find((o) => Math.abs(x - o.x) < o.w / 2 + margin && Math.abs(z - o.z) < o.d / 2 + margin);

// The hedge in front of the set-back shops, one plant after the other. It leaves
// the way into each passage open.
export const hedge = [];
for (let x = -298; x < -217; x += 2.05) hedge.push({ x, gate: !!plazaAt(x, -23, 0.7) });

// Trees, lamps and benches along the grass, or in the middle of a passage.
// roadside.js makes the first two solid, gestures.js lets people sit.
export const plazaTrees = [], plazaLamps = [], plazaSeats = [];
for (const o of plazas) {
  const wide = o.open || (o.shut && o.w >= 12);
  if (!wide && o.w < 9) continue;
  const x = o.open ? o.x + o.side * (o.w / 2 - 1.55) : o.x;
  const from = Math.abs(o.z) - o.d / 2, south = Math.sign(o.z);
  for (let s = 5.5, i = 0; s < o.d - 2; s += 5.2, i++) {
    const z = south * (from + s);
    if (i % 4 === 2) plazaLamps.push({ x, z });
    else if (!wide) continue;
    else if (i % 4 === 0) plazaTrees.push({ x, z, k: 0.82 + 0.05 * ((i + plazas.indexOf(o)) % 4), flower: plazas.indexOf(o) % 3 === 1 });
    // The benches turn their back to the grass.
    else plazaSeats.push({ x, z, a: (o.open ? -o.side : i % 4 === 1 ? 1 : -1) > 0 ? 0 : Math.PI, y: height(x, z) });
  }
}
