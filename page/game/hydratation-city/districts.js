// District numbers run west to east, then north to south. Names are proper
// nouns shared by the three locales. The grid lines double as boundaries.
export const districts = [
  ['Porto', 'compact'],
  ['Sora', 'villa'],
  ['Nori', 'compact'],
  ['Lima', 'town'],
  ['Central', 'center'],
  ['Mira', 'town'],
  ['Delta', 'compact'],
  ['Laguna', 'villa'],
  ['Nova', 'compact'],
].map(([name, zone], i) => ({
  id: i + 1,
  name,
  zone,
  x: ((i % 3) - 1) * 1100,
  z: (Math.floor(i / 3) - 1) * 1100,
}));
const band = (u) => (u < -600 ? 0 : u < 600 ? 1 : 2);
export function districtAt(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) <= 1600) return districts[band(z) * 3 + band(x)];
}

// Half widths in metres. The centre bridge and tunnel use narrower lanes.
export function roadWidth(east, axis, u) {
  if (east && (!axis || (Math.abs(axis) === 1200 && Math.abs(u) <= 1200))) return 10;
  if (Math.abs(u) > 1200) return 8;
  return Math.abs(axis) === 1200 || (!east && Math.abs(axis) === 600) ? 12 : 8;
}
export function avenue([a, b]) {
  const east = a.z === b.z;
  return roadWidth(east, east ? a.z : a.x, east ? (a.x + b.x) / 2 : (a.z + b.z) / 2) > 8;
}

// Cross streets have straight, perpendicular mouths. The intermediate
// alignment varies by block. Keep the two stable garage rows and gates clear.
export function subdivision(x, z, rng, garage, gate) {
  const across = garage || gate || rng() < 0.5;
  const bend = () => (garage ? -18 - rng() * 12 : gate ? 14 + rng() * 13 : rng() * 62 - 31);
  const first = bend(),
    last = bend(),
    middle = bend();
  return [
    [-100, first],
    [-78, first],
    [-27, middle],
    [27, (middle + last) / 2],
    [78, last],
    [100, last],
  ].map(([u, v]) => (across ? { x: x + u, z: z + v } : { x: x + v, z: z + u }));
}

export function nearStreet(line, x, z, margin) {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    if ((x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2 < margin * margin) return true;
  }
  return false;
}
