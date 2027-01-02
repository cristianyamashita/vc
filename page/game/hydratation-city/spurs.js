// Side roads that leave the regional ring towards an airfield or a shooting club,
// and the level ground around whatever stands at their end. Plain geometry.
export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// Distance to a box, negative inside of it.
export const boxDistance = (b, x, z) => Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2);

// `f` has a `station` on the ring, `bends`, a `gate` and a height `y`.
export function connectRoad(f, driveway) {
  f.driveway = driveway;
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
export function roadDistance(f, x, z) {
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
// Blend directly from the highway profile. Reintroducing the original
// mountainside between the two roadbeds creates a crest at the junction.
export function joinRing(land, y, profile, ringDistance, away) {
  if (ringDistance >= 106) return land;
  const bench = profile + (y - profile) * away;
  return bench + (land - bench) * smooth((ringDistance - 52) / 54);
}

const quarter = (v) => Math.round(v * 4) / 4;
// A smooth line through the points. Every coordinate is a multiple of 0.25, so
// that the ends of the pieces are exactly the same numbers.
export function bend(points, step = 22) {
  const list = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]], before = points[i - 1] ?? a, after = points[i + 2] ?? b;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      list.push([0, 1].map((j) => quarter(
        0.5 * (2 * a[j] + (b[j] - before[j]) * t + (2 * before[j] - 5 * a[j] + 4 * b[j] - after[j]) * t * t + (3 * a[j] - before[j] - 3 * b[j] + after[j]) * t ** 3),
      )));
    }
  }
  return [...list, points.at(-1)];
}
