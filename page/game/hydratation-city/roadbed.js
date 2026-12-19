// The regional alignment is a closed loop with a duplicate end point.
// Work in metres along the road, since the Bezier samples are not equally spaced.
const maxGrade = 0.08;
const blendEnd = 340;
const cell = 80;
const key = (x, z) => x * 1000 + z;

function fitProfile({ pts, len }) {
  // Find the highest profile below the hills and the lowest above the
  // valleys satisfying the gradient limit. Split the cut and fill between them.
  const low = pts.map((p) => p.y),
    high = low.slice();
  function constrain(i, j) {
    const rise = maxGrade * Math.abs(pts[i].s - pts[j].s);
    low[i] = Math.min(low[i], low[j] + rise);
    high[i] = Math.max(high[i], high[j] - rise);
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < pts.length; i++) constrain(i, i - 1);
    low[0] = low[pts.length - 1] = Math.min(low[0], low.at(-1));
    high[0] = high[pts.length - 1] = Math.max(high[0], high.at(-1));
    for (let i = pts.length - 2; i >= 0; i--) constrain(i, i + 1);
  }
  // Keep flat landings where the two roads from town join the loop.
  // Clamp the profile to a grade cone around each fixed intersection.
  const junctions = pts.filter((p) => p.z === 0);
  const middle = low.map((h, i) => {
    let y = (h + high[i]) / 2;
    for (const junction of junctions) {
      const distance = Math.abs(junction.s - pts[i].s);
      const rise = maxGrade * Math.max(0, Math.min(distance, len - distance) - 170);
      y = Math.max(junction.y - rise, Math.min(junction.y + rise, y));
    }
    return y;
  });
  // Round the crests and dips with the same moving average at every
  // station. Averaging translated profiles preserves the gradient limit.
  const heights = pts.map(() => 0);
  for (let offset = -100; offset <= 100; offset += 5) {
    let j = 0;
    for (let i = 0; i < pts.length; i++) {
      const s = (pts[i].s + offset + len) % len;
      if (pts[j].s > s) j = 0;
      while (j < pts.length - 2 && pts[j + 1].s < s) j++;
      const t = (s - pts[j].s) / (pts[j + 1].s - pts[j].s);
      heights[i] += (middle[j] + t * (middle[j + 1] - middle[j])) / 41;
    }
  }
  for (let i = 0; i < pts.length; i++) pts[i].y = heights[i];
  pts.at(-1).y = pts[0].y;
}

// Use the same transverse sections as the mesh even on bends. Normalise
// both end tangents to measure one whole segment along its centre line.
function tangent(from, to, dx, dz) {
  const x = to.x - from.x,
    z = to.z - from.z,
    scale = 1 / (x * dx + z * dz);
  return { x: x * scale, z: z * scale };
}
export function station({ start, end }, x, z) {
  const u = x * start.x + z * start.z,
    v = 1 - x * end.x - z * end.z;
  if (u < -1e-8 || v < -1e-8) return -1;
  return Math.max(0, Math.min(1, u / (u + v)));
}

export function regionalRoadbed(path, grade = (x, z, y) => y) {
  fitProfile(path);
  const { pts, width } = path;
  // Extend the bench beyond the pavement by one terrain triangle diagonal.
  // No vertex of the coarse 25 m mountain grid can poke through the deck.
  const bench = width / 2 + Math.SQRT2 * 25 + 2;
  const bins = new Map();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    const dx = b.x - a.x,
      dz = b.z - a.z;
    a.section = {
      start: tangent(pts[i - 2] ?? pts.at(-2), b, dx, dz),
      end: tangent(a, pts[i + 1] ?? pts[1], dx, dz),
    };
    const segment = { a, dx, dz, dy: b.y - a.y, inv: 1 / (dx * dx + dz * dz) };
    const left = Math.floor((Math.min(a.x, b.x) - blendEnd) / cell);
    const right = Math.floor((Math.max(a.x, b.x) + blendEnd) / cell);
    const top = Math.floor((Math.min(a.z, b.z) - blendEnd) / cell);
    const bottom = Math.floor((Math.max(a.z, b.z) + blendEnd) / cell);
    for (let x = left; x <= right; x++)
      for (let z = top; z <= bottom; z++) {
        const id = key(x, z);
        if (!bins.has(id)) bins.set(id, []);
        bins.get(id).push(segment);
      }
  }
  return (x, z, terrain) => {
    const bin = bins.get(key(Math.floor(x / cell), Math.floor(z / cell)));
    if (!bin) return grade(x, z, terrain);
    let best = blendEnd ** 2,
      y = terrain;
    for (const { a, dx, dz, dy, inv } of bin) {
      const X = x - a.x,
        Z = z - a.z;
      const t = Math.min(1, Math.max(0, (X * dx + Z * dz) * inv));
      const d = (X - t * dx) ** 2 + (Z - t * dz) ** 2;
      if (d <= bench * bench) {
        const u = station(a.section, X, Z);
        if (u >= 0) return a.y + dy * u;
      }
      if (d < best) {
        best = d;
        y = a.y + dy * t;
      }
    }
    if (best <= bench * bench) return y;
    const u = (Math.sqrt(best) - bench) / (blendEnd - bench);
    return grade(x, z, y + (terrain - y) * u * u * (3 - 2 * u), Math.sqrt(best), y);
  };
}

// Keep the terrain mesh clear of the mountain viaducts. Restrict lookup
// to local samples, leaving the original ground below valley spans intact.
export function mountainCuts(roads) {
  const bins = new Map();
  for (const road of roads) {
    for (const q of road.pts) {
      if (q.z > -1800) continue;
      const k = key(Math.floor(q.x / cell), Math.floor(q.z / cell));
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k).push(q);
    }
  }
  return (x, z, y) => {
    const X = Math.floor(x / cell),
      Z = Math.floor(z / cell);
    let ceiling = y;
    for (let i = X - 2; i <= X + 2; i++)
      for (let j = Z - 2; j <= Z + 2; j++) {
        const points = bins.get(key(i, j));
        if (!points) continue;
        for (const p of points) {
          if (p.y - 6 >= ceiling) continue;
          const d = Math.hypot(p.x - x, p.z - z);
          if (d > 150) continue;
          const t = Math.max(0, (d - 46) / 104);
          ceiling = Math.min(ceiling, p.y - 6 + (y - p.y + 6) * t * t * (3 - 2 * t));
        }
      }
    return ceiling;
  };
}
