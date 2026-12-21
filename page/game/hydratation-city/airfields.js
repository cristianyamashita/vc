import { strip as islandField } from './shore.js';

// Local coordinates: v points down the runway from the threshold, u across it.
// Mirror the terminal side where the regional highway approaches from the right.
export function fieldAt(f, u, v) {
  return { x: f.x + f.dx * v + f.dz * u * f.side, z: f.z + f.dz * v - f.dx * u * f.side };
}
function box(f, u, v, w, d, h) {
  return { ...fieldAt(f, u, v), y: f.y, w: f.dx ? d : w, d: f.dx ? w : d, h };
}
export const carRent = 500;
function branch(f, u, v, city = false) {
  const location = (du, dv) => ({
    ...fieldAt(f, u + du, v + dv),
    floor: 'G',
    place: 'carRental',
    branch: f.id,
  });
  const a = city ? Math.PI / 2 : Math.atan2(f.dx * f.side, -f.dz * f.side);
  return {
    id: f.id,
    city,
    yaw: Math.atan2(f.dx, f.dz),
    kiosk: box(f, u, v, 10, 8, 4),
    desk: location(0, 7),
    bays: [0, -5, 5].map((offset) => ({ ...(city ? location(offset, 16) : location(0, 22 + offset)), a })),
    lot: city ? box(f, u, v + 11, 26, 36) : null,
  };
}
export const layout = {
  terminal: { x: -44, z: -42, w: 16, d: 10 },
  apron: { x: -32, z: -34, w: 120, d: 68 },
  mast: { x: -35, z: 12 },
  stands: [
    { x: -9, z: -34, bay: 'A1' },
    { x: 9, z: -21, bay: 'A2' },
    { x: -21, z: -18, bay: 'V1' },
  ],
};
function strip(id, x, z, dx, dz, length, y, side, station, bends = []) {
  const f = { id, x, z, dx, dz, length, y, side, station, bends, width: 46 };
  const rect = ({ x, z, w, d }, h) => box(f, x, z, w, d, h);
  const stand = ({ x, z, bay }) => ({
    ...fieldAt(f, x, z),
    place: 'stand',
    bay,
    y,
    a: Math.atan2(dz, dx),
    floor: 'G',
  });
  const [plane, trike, visitor] = layout.stands.map(stand);
  return Object.assign(f, {
    end: fieldAt(f, 0, length),
    runway: box(f, 0, length / 2, f.width, length),
    apron: rect(layout.apron),
    office: { ...fieldAt(f, -44, -34), floor: 'G', place: 'airfield', field: id },
    gate: { ...fieldAt(f, -76, -34), y },
    terminal: rect(layout.terminal, 4.6),
    mast: box(f, layout.mast.x, layout.mast.z, 0.3, 0.3, 7),
    stands: { plane, trike },
    visitor,
    branch: branch(f, -60, -42),
  });
}
export const airfields = [
  strip('mira', 1710, 130, 0, 1, 1400, 18, 1),
  strip('kiri', -490, -3710, -1, 0, 1020, 169, 1, 19799.46),
  strip('yuki', 2310, -4440, 1, 0, 1190, 250, 1, 22743.38, [
    [2376, -3990],
    [2350, -4180],
  ]),
  strip('vale', -4440, 2370, 0, 1, 1660, 0, -1, 10927.169, [
    [-3800, 2175],
    [-3940, 2180],
  ]),
  strip('duna', 2910, 4390, 1, 0, 1480, 40, -1, 3576.035, [
    [2660, 3660],
    [2770, 4020],
  ]),
];
export const cityBranches = [
  ['central-nw', -448, -436],
  ['central-se', 490, 164],
].map(([id, x, z]) => branch({ id, x, z, dx: 0, dz: 1, side: 1 }, 0, 0, true));
export const branches = [...airfields.map((f) => f.branch), ...cityBranches];
// Only mainland airports have road connections, rentals and car branches.
// Physics needs all runways, but charts and ticket sales are per player.
export const flightFields = [...airfields, islandField];
export const fieldsFor = (p) => p.found?.includes(islandField.id) ? flightFields : airfields;
export const fieldById = (id) => flightFields.find((f) => f.id === id);
export const standOf = (craft) => fieldById(craft.field).stands[craft.type];
const distance = (b, x, z) => Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2);
export const onRunway = (f, x, z) => distance(f.runway, x, z) <= 0;
export const onApron = (f, x, z) => distance(f.apron, x, z) <= 0;

// Resolve road endpoints only after the loop's vertical profile has been fitted.
export function connectFields(sample) {
  for (const f of airfields) {
    f.driveway = f.station ? sample(f.station) : { x: 1634, z: 0, y: f.y };
    f.road = [f.driveway, ...f.bends.map(([x, z]) => ({ x, z })), f.gate];
    const next = f.road[1];
    if (f.station)
      f.exitSide = Math.sign(
        (next.z - f.driveway.z) * Math.cos(f.driveway.a) - (next.x - f.driveway.x) * Math.sin(f.driveway.a),
      );
    let length = 0;
    f.segments = f.road.slice(1).map((b, i) => {
      const a = f.road[i],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz);
      const segment = { a, dx, dz, len, s: length };
      length += len;
      return segment;
    });
    f.roadLength = length;
    for (const { a, s } of f.segments) a.y = f.driveway.y + ((f.y - f.driveway.y) * s) / length;
  }
}
function roadDistance(f, x, z) {
  let best = Infinity,
    s = 0;
  for (const seg of f.segments) {
    const X = x - seg.a.x,
      Z = z - seg.a.z;
    const t = Math.max(0, Math.min(1, (X * seg.dx + Z * seg.dz) / (seg.len * seg.len)));
    const d = (X - t * seg.dx) ** 2 + (Z - t * seg.dz) ** 2;
    if (d < best) {
      best = d;
      s = seg.s + t * seg.len;
    }
  }
  return { d: Math.sqrt(best), s };
}
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function urbanGrade(x, z, y) {
  if (x > 1590 && x < 1790 && z >= -20 && z < 1590) {
    const f = airfields[0];
    const d = Math.min(distance(f.runway, x, z) - 17, distance(f.apron, x, z), roadDistance(f, x, z).d - 6);
    if (d < 22) return f.y + (y - f.y) * smooth((d - 8) / 14);
  }
  for (const b of cityBranches) {
    const d = distance(b.lot, x, z);
    if (d < 7 && b.kiosk.y != null) return b.kiosk.y + (y - b.kiosk.y) * smooth(d / 7);
  }
  return y;
}
export function airfieldGrade(x, z, y, ringDistance = Infinity, profile = y) {
  if (ringDistance < 52) return y;
  for (const f of airfields) {
    if (!f.station || Math.abs(x - f.x) > 2100 || Math.abs(z - f.z) > 2100) continue;
    const road = roadDistance(f, x, z);
    let land = y;
    if (road.d < 225) {
      const t = Math.min(1, road.s / Math.max(1, f.roadLength - 60));
      const ramp = f.driveway.y + (f.y - f.driveway.y) * t;
      land = ramp + (land - ramp) * smooth((road.d - 44) / 181);
    }
    const pad = Math.min(distance(f.runway, x, z), distance(f.apron, x, z));
    // Cut the mountain approach below the climb path past the far threshold.
    const along = (x - f.end.x) * f.dx + (z - f.end.z) * f.dz;
    const across = Math.abs((x - f.x) * f.dz - (z - f.z) * f.dx);
    if (along > 0 && along < 950 && across < 260) {
      const ceiling = f.y + Math.max(0, along - 45) * 0.07;
      land -= Math.max(0, land - ceiling) * smooth((260 - across) / 180) * smooth((950 - along) / 200);
    }
    if (pad < 310) land = f.y + (land - f.y) * smooth((pad - 40) / 270);
    if (land === y && road.d >= 225) continue;
    if (ringDistance >= 106) return land;
    // Blend directly from the highway profile. Reintroducing the original
    // mountainside between the two roadbeds creates a crest at the junction.
    const bench = profile + (y - profile) * smooth((road.d - 44) / 181);
    return bench + (land - bench) * smooth((ringDistance - 52) / 54);
  }
  return y;
}
export function clearForFlight(x, z) {
  if (cityBranches.some((b) => distance(b.lot, x, z) < 2)) return true;
  for (const f of airfields) {
    if (Math.abs(x - f.x) > 2100 || Math.abs(z - f.z) > 2100) continue;
    if (
      f.station &&
      Math.abs((x - f.x) * f.dz - (z - f.z) * f.dx) < 50 &&
      Math.hypot(x - f.end.x, z - f.end.z) < 280
    )
      return true;
    if (distance(f.runway, x, z) < 25 || distance(f.apron, x, z) < 8 || roadDistance(f, x, z).d < 12)
      return true;
  }
  return false;
}
