// What is dug below the large buildings for their garages: a ramp down along one
// side and the room under the house. `building-parking.js` plans them and puts them
// here, where the height of the land finds them. Nothing else is at street level
// inside a building, so one height per point is enough. No imports: world.js needs it.
const { abs, floor, max, min } = Math;

// Metres
export const headroom = 2.75, cover = 0.5; // below the ceiling, and from there to the lawn
export const ramp = { w: 5.2, wall: 0.35, rail: 0.95 };

export const pits = [];
const size = 50, cells = new Map(), owners = new Map();
const key = (x, z) => floor(x / size) * 1000 + floor(z / size);
export const over = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;

export function digPit(pit) {
  pits.push(pit);
  owners.set(pit.b, pit);
  const { x, z, w, d } = pit.site;
  for (let i = floor((x - w / 2 - 1) / size); i <= floor((x + w / 2 + 1) / size); i++)
    for (let j = floor((z - d / 2 - 1) / size); j <= floor((z + d / 2 + 1) / size); j++) {
      const k = i * 1000 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(pit);
    }
}
export const pitOf = (b) => owners.get(b);
// The garage whose ramp (`open`) or room is at a point
export const pitAt = (x, z) => cells.get(key(x, z))?.find((p) => over(p.open, x, z) || over(p.room, x, z));
const ease = (u) => (u < 0.2 ? (u * u) / 0.32 : u > 0.8 ? 1 - (1 - u) ** 2 / 0.32 : (u - 0.1) / 0.8);
// Instead of the height `land` of the lawn there
export function dug(x, z, land) {
  const p = cells.size ? pitAt(x, z) : undefined;
  if (!p) return land;
  // `t` runs down the ramp, `from` at the lawn and `to` at the bottom.
  const t = (x - p.b.x) * p.tx + (z - p.b.z) * p.tz;
  return t >= p.to || !over(p.open, x, z) ? p.floor : p.floor + (land - p.floor) * ease(max(0, min(1, (p.to - t) / (p.to - p.from))));
}
// Under the roof of it
export const below = (x, y, z) => {
  const p = cells.size ? pitAt(x, z) : undefined;
  return p && y < p.floor + headroom + 0.15 && !over(p.open, x, z) ? p : undefined;
};
