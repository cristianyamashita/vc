// Axial, point-up hexes. The river, roads, picking and terrain all share world coordinates.
export const R = 5.4,
  W = R * Math.sqrt(3),
  D = R * 1.5,
  RINGS = 8,
  TAU = 2 * Math.PI;
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const mix = (a, b, f) => a + (b - a) * f;
export function smooth(lo, hi, t) {
  const v = clamp((t - lo) / (hi - lo));
  return v * v * (3 - 2 * v);
}

export function random(seed) {
  let state = seed | 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function hash(x, y, s = 0) {
  let n = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(y, 0x57837931) ^ Math.imul(s, 0x6c7574b9);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y, seed = 413) {
  const i = Math.floor(x),
    j = Math.floor(y);
  const u = smooth(0, 1, x - i),
    v = smooth(0, 1, y - j);
  return mix(
    mix(hash(i, j, seed), hash(i + 1, j, seed), u),
    mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u),
    v,
  );
}
export const id = (q, r) => q + ',' + r;
export const distance = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
export const dirs = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];
export const neighbors = (cell, world) => cell.neighbors.map((key) => world.get(key)).filter(Boolean);
export function hexAt(x, z) {
  const r = z / D,
    q = x / W - r / 2;
  let i = Math.round(q),
    j = Math.round(r),
    k = Math.round(-q - r);
  const dx = Math.abs(q - i),
    dz = Math.abs(r - j),
    dy = Math.abs(-q - r - k);
  if (dx > dz && dx > dy) i = -k - j;
  else if (dz > dy) j = -k - i;
  return id(i, j);
}

const bends = [-5, -4.5, -4.5, -4, -2.5, -1, -1, -1.5, -2, -1.5, -0.5, 1, 2, 2.5, 2, 1, 1.5, 2, 2.5];
// A smooth centreline passing through the centres of the river tiles. A
// derivative correction keeps the banks a similar width on diagonal runs.
export function river(z) {
  const t = clamp(z / D + 8, 0.001, bends.length - 1.001),
    i = Math.floor(t),
    u = t - i;
  const a = bends[Math.max(i - 1, 0)],
    b = bends[i],
    c = bends[i + 1],
    d = bends[Math.min(i + 2, bends.length - 1)];
  return W * (b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))));
}
export function slope(z) {
  return (river(z + 0.2) - river(z - 0.2)) / 0.4;
}
export function width(z) {
  return 3.24 + 0.46 * Math.sin(0.172 * z - 0.4) + 0.27 * Math.sin(0.48 * z);
}
export function bank(x, z) {
  return Math.abs(x - river(z)) / Math.hypot(1, slope(z)) - width(z) + (noise(x * 0.5, z * 0.5) - 0.5) * 0.67;
}
function naturalHeight(x, z, shore) {
  const dist = Math.hypot(x, z);
  const rolling =
    noise(x * 0.06, z * 0.06) * 0.65 + noise(x * 0.15, z * 0.15) * 0.18 + noise(x * 0.36, z * 0.36) * 0.07;
  const hills =
    smooth(12, 61, dist) * (noise(x * 0.031 + 12, z * 0.041) * 5.7 + noise(x * 0.105, z * 0.105) * 1.4);
  const land = 0.72 + rolling + hills + smooth(13, 22, -z) * smooth(24, 13, -z) * 0.68;
  return (
    mix(-1.8, 0.04, smooth(-3, 0, shore)) +
    smooth(0, 2.4, shore) * (0.66 + rolling * 0.5) +
    smooth(1.8, 7, shore) * (land - 0.66 - rolling * 0.5)
  );
}

// Small level terraces on the outer slopes support the rival capitals.
// The continuous margin leaves river banks and paths between plots intact.
export function relief(x, z, shore = bank(x, z)) {
  const y = naturalHeight(x, z, shore);
  // Level a short approach on each bank so the bridge meets the road.
  if (Math.abs(z) < 4.9) {
    const u = Math.abs(x - river(0));
    if (u > 4.38 && u < 8.6) {
      const f = smooth(4.38, 5.77, u) * smooth(8.6, 6.45, u) * smooth(4.9, 2.8, Math.abs(z));
      return mix(y, 0.994, f);
    }
  }
  if (shore < 1.7 || x * x + z * z < 27 * 27 || x * x + z * z > 89 * 89) return y;
  const row = Math.round(z / D),
    u = W * (Math.round(x / W - row / 2) + row / 2),
    v = D * row;
  const d = Math.hypot(x - u, z - v);
  if (d >= 4.56) return y;
  const dist = bank(u, v);
  if (dist <= 3.1) return y;
  return mix(
    y,
    naturalHeight(u, v, dist),
    0.98 * smooth(4.56, 2.57, d) * smooth(1.7, 4.1, shore) * smooth(27, 32, Math.hypot(x, z)),
  );
}

const start = {
  '0,0': 'meadow',
  '-1,0': 'meadow',
  '1,0': 'meadow',
  '0,1': 'meadow',
  '1,1': 'meadow',
  '0,-1': 'forest',
  '1,-1': 'meadow',
  '2,-1': 'goldVein',
  '-1,1': 'meadow',
  '-1,2': 'forest',
  '0,2': 'meadow',
  '2,0': 'forest',
  '2,-2': 'forest',
  '1,-2': 'oreVein',
  '0,-2': 'forest',
  '-2,0': 'river',
  '-3,0': 'meadow',
  '-3,1': 'forest',
  '2,1': 'oreVein',
  '-1,3': 'ruin',
  '2,-3': 'ruin',
  '3,0': 'meadow',
};

export function makeWorld(seed = 316, extended = false) {
  const world = new Map(),
    rings = RINGS + Number(extended);
  for (let r = -rings; r <= rings; r++)
    for (let q = -rings; q <= rings; q++) {
      const ring = distance(q, r);
      if (ring > rings) continue;
      const key = id(q, r),
        x = (q + r * 0.5) * W,
        z = r * D;
      const n = hash(q, r, seed),
        shore = bank(x, z);
      const cluster = noise(q * 0.72, r * 0.61, seed);
      const type =
        shore < 1.37
          ? 'river'
          : start[key] ||
            (n < 0.059 && ring > 2
              ? 'ruin'
              : n < 0.145
                ? 'goldVein'
                : n < 0.3
                  ? 'oreVein'
                  : cluster + 0.46 * n > 0.91
                    ? 'forest'
                    : 'meadow');
      world.set(key, {
        key,
        q,
        r,
        ring,
        x,
        z,
        shore,
        type,
        seed: Math.floor(hash(q, r, seed + 8) * 1e9),
        neighbors: dirs.map(([a, b]) => id(q + a, r + b)),
        y: relief(x, z, shore),
      });
    }
  for (const cell of world.values()) {
    cell.wet = cell.type !== 'river' && neighbors(cell, world).some((c) => c.type === 'river');
  }
  return world;
}
