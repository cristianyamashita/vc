// Each region has an independent east/south grid in metres.
// Runway thresholds projected from OurAirports (see data/README.md).
export const tokyo = new URLSearchParams(globalThis.location?.search).get('region') === 'tokyo';
export const region = tokyo ? 'tokyo' : 'sf';
const center = tokyo ? [139.975, 35.55, 90500] : [-122.2, 37.65, 88000];
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const rad = Math.PI / 180;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const at = (p, d, x = 0) => ({
  x: p.x + d * Math.sin(p.h) + x * Math.cos(p.h),
  z: p.z - d * Math.cos(p.h) + x * Math.sin(p.h),
});
export const project = (lng, lat) => ({ x: (lng - center[0]) * center[2], z: (center[1] - lat) * 111000 });
export const coordinates = ({ x, z }) => ({ lon: center[0] + x / center[2], lat: center[1] - z / 111000 });
export function relative(r, p) {
  const dx = p.x - r.x,
    dz = p.z - r.z;
  return [dx * Math.sin(r.h) - dz * Math.cos(r.h), dx * Math.cos(r.h) + dz * Math.sin(r.h)];
}
function airport(code, name, y, side, ...runways) {
  const strips = runways.map(([id, x, z, end, ex, ez, width]) => ({
    code,
    id,
    x,
    z,
    end,
    y,
    width,
    h: Math.atan2(ex - x, z - ez),
    length: Math.hypot(ex - x, ez - z),
  }));
  const r = strips[0];
  return { code, name, y, side, strips, ...at(r, r.length / 2) };
}
export const airports = tokyo
  ? [
      airport(
        'HND',
        'Tokyo Haneda',
        7,
        -1,
        ['34R', -15373, 1144, '16L', -17054, -1765, 61],
        ['34L', -17134, 1487, '16R', -18637, -1108, 61],
        ['04', -19342, 109, '22', -17909, -1938, 61],
        ['05', -15524, 2886, '23', -13835, 1044, 61],
      ),
      airport(
        'NRT',
        'Narita',
        41,
        1,
        ['34L', 37624, -21459, '16R', 35593, -24907, 60],
        ['34R', 37738, -26174, '16L', 36481, -28327, 60],
      ),
      airport('RJTF', 'Chōfu', 43, 1, ['17', -40576, -13874, '35', -40345, -13108, 30]),
    ]
  : [
      airport(
        'SFO',
        'San Francisco',
        4,
        -1,
        ['28R', -13830, 4047, '10L', -17020, 2360, 61],
        ['28L', -13936, 4249, '10R', -16995, 2631, 61],
        ['19R', -15015, 2611, '01L', -16100, 4673, 61],
        ['19L', -14707, 2515, '01R', -15933, 4847, 61],
      ),
      airport(
        'OAK',
        'Oakland',
        3,
        1,
        ['30', -1255, -5716, '12', -3706, -7777, 46],
        ['28R', -414, -8304, '10L', -1936, -8935, 46],
        ['28L', -528, -8025, '10R', -2288, -8736, 46],
        ['33', -1731, -9031, '15', -2024, -10023, 23],
      ),
      airport(
        'SJC',
        'San José',
        15,
        -1,
        ['30R', 25057, 33049, '12L', 22880, 30525, 46],
        ['30L', 24904, 33189, '12R', 22704, 30669, 46],
      ),
      airport(
        'NUQ',
        'Moffett Field',
        5,
        1,
        ['32R', 13851, 27134, '14L', 12795, 24540, 61],
        ['32L', 13690, 27241, '14R', 12760, 24953, 61],
      ),
      airport('SQL', 'San Carlos', 2, 1, ['30', -4094, 15629, '12', -4625, 15037, 23]),
      airport('PAO', 'Palo Alto', 2, -1, ['31', 7705, 21257, '13', 7246, 20674, 21]),
      airport('HAF', 'Half Moon Bay', 19, -1, ['30', -25984, 15715, '12', -27016, 14596, 46]),
      airport(
        'HWD',
        'Hayward',
        12,
        -1,
        ['28L', 7679, -473, '10R', 6160, -1332, 46],
        ['28R', 7216, -910, '10L', 6401, -1385, 23],
      ),
      airport(
        'CCR',
        'Concord',
        8,
        -1,
        ['19R', 12812, -38244, '01L', 12203, -36847, 46],
        ['19L', 12800, -37835, '01R', 12462, -37061, 23],
        ['32R', 13047, -37208, '14L', 12408, -38461, 46],
        ['32L', 12672, -37629, '14R', 12284, -38395, 23],
      ),
      airport(
        'LVK',
        'Livermore',
        118,
        1,
        ['25R', 34210, -4861, '07L', 32613, -4877, 30],
        ['25L', 33813, -4713, '07R', 33000, -4718, 23],
      ),
      airport(
        'RHV',
        'Reid-Hillview',
        41,
        1,
        ['31R', 33792, 35553, '13L', 33211, 34797, 23],
        ['31L', 33704, 35609, '13R', 33139, 34852, 23],
      ),
      // Approximate thresholds reconstructed from the surveyed centre and length.
      airport('CA35', 'San Rafael', 2, 1, ['22', -27890, -40952, '04', -28572, -40492, 9]),
    ];
export const strips = airports.flatMap((a) => a.strips);
export const destinations = strips.flatMap((r) => [
  r,
  { ...r, ...at(r, r.length), h: wrap(r.h + Math.PI), id: r.end, end: r.id },
]);
// Clear the ridge southwest of the San Rafael strip on the practice approach.
export const approachSlope = (r) => (r.code === 'CA35' && r.id === '04' ? 0.076 : 0.0525);
export const cities = (
  tokyo
    ? [
        ['Tokyo', 139.762, 35.682, 0, 0, 0],
        ['Yokohama', 139.636, 35.454, 0, 0, 0],
        ['Kawasaki', 139.698, 35.531, 14, 115, 28],
        ['Chiba', 140.114, 35.613, 17, 115, 32],
        ['Narita', 140.317, 35.778, 10, 42, 22],
        ['Makuhari', 140.043, 35.648, 11, 148, 37],
        ['Funabashi', 139.985, 35.702, 15, 89, 13],
        ['Urayasu', 139.901, 35.655, 12, 59, 28],
        ['Kashiwa', 139.971, 35.862, 11, 74, 19],
        ['Saitama', 139.631, 35.892, 12, 98, 13],
        ['Chōfu', 139.545, 35.652, 9, 60, 8],
        ['Ikebukuro', 139.714, 35.731, 10, 138, 28],
        ['Kichijōji', 139.58, 35.703, 10, 73, 8],
        ['Shin-Yokohama', 139.618, 35.506, 10, 109, 28],
        ['Kisarazu', 139.929, 35.381, 10, 67, 15],
        ['Yokosuka', 139.666, 35.279, 11, 88, 12],
        ['Sakura', 140.228, 35.722, 8, 34, 6],
        ['Ichihara', 140.092, 35.498, 10, 64, 22],
      ]
    : [
        ['San Francisco', -122.399, 37.79, 0, 0, 0],
        ['Oakland', -122.271, 37.805, 16, 130, 28],
        ['San José', -121.887, 37.334, 22, 88, 30],
        ['Berkeley', -122.268, 37.87, 13, 68, 10],
        ['Palo Alto', -122.163, 37.443, 9, 54, 37],
        ['San Mateo', -122.323, 37.565, 10, 53, 33],
        ['Redwood City', -122.23, 37.486, 9, 54, 42],
        ['Fremont', -121.987, 37.55, 13, 44, 30],
        ['Hayward', -122.081, 37.671, 9, 49, 26],
        ['Concord', -122.031, 37.977, 9, 53, 16],
        ['Walnut Creek', -122.062, 37.902, 9, 51, 5],
        ['San Rafael', -122.527, 37.974, 9, 37, 8],
        ['Richmond', -122.347, 37.936, 10, 33, 8],
        ['Daly City', -122.47, 37.69, 10, 49, 8],
        ['Sunnyvale', -122.031, 37.377, 12, 44, 13],
        ['Santa Clara', -121.956, 37.353, 10, 52, 40],
        ['Pleasanton', -121.877, 37.663, 9, 40, 7],
        ['Alameda', -122.244, 37.765, 9, 29, 27],
        ['San Leandro', -122.157, 37.725, 8, 37, 32],
      ]
).map(([name, lon, lat, size, high, angle]) => ({ name, ...project(lon, lat), size, high, h: angle * rad }));
// Scenic entries put the skyline ahead of the aircraft, clear of towers.
export const overflights = tokyo
  ? {
      tokyo: { ...project(139.7575, 35.647), h: 333 * rad, y: 378 },
      skytree: { ...project(139.805, 35.6945), h: 31 * rad, y: 478 },
      yokohama: { ...project(139.665, 35.45), h: 280 * rad, y: 397 },
      chiba: { ...project(140.084, 35.587), h: 38 * rad, y: 426 },
    }
  : {
      sf: { x: -15440, z: -14070, h: 285 * rad, y: 445 },
      oakland: { ...project(-122.302, 37.785), h: 49 * rad, y: 407 },
      sanJose: { ...project(-121.852, 37.312), h: 307 * rad, y: 419 },
    };
export function runway(p, extra = 0) {
  // At an intersection choose the strip aligned with the aircraft.
  let best = null;
  for (const r of strips) {
    if (Math.abs(r.x - p.x) > r.length + extra + 100) continue;
    const [v, u] = relative(r, p);
    if (v >= -extra && v <= r.length + extra && Math.abs(u) < r.width / 2 + extra) {
      if (p.h == null) return r;
      if (!best || Math.abs(Math.cos(p.h - r.h)) > Math.abs(Math.cos(p.h - best.h))) best = r;
    }
  }
  return best;
}
export const extent = 49152,
  step = 48,
  size = 2049;
const heights = new Float32Array(size * size);
export async function loadTerrain() {
  const response = await fetch(tokyo ? 'data/tokyo-elevation.bin' : 'data/elevation.bin');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const grid = new Int16Array(await new Response(stream).arrayBuffer());
  if (grid.length !== heights.length) throw Error('Elevation grid');
  for (let j = 0; j < size; j++) {
    let y = 0;
    for (let i = 0; i < size; i++) {
      const k = j * size + i;
      y += grid[k];
      heights[k] = y * 0.5;
    }
  }
  // Flatten only a narrow strip, blending it back to the survey at the edges.
  for (const r of strips) {
    const p = at(r, r.length / 2);
    const n = Math.ceil((r.length / 2 + 290) / step);
    for (let j = Math.round(p.z / step) - n; j <= Math.round(p.z / step) + n; j++)
      for (let i = Math.round(p.x / step) - n; i <= Math.round(p.x / step) + n; i++) {
        const [v, u] = relative(r, { x: i * step, z: j * step });
        const k = (j + 1024) * size + i + 1024;
        heights[k] +=
          (r.y - heights[k]) *
          clamp((240 - Math.max(-v, v - r.length, Math.abs(u) - r.width / 2)) / 140, 0, 1);
      }
  }
}
export function terrain(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z)) - extent;
  const u = clamp(x / step + 1024, 0, 2047.99999),
    v = clamp(z / step + 1024, 0, 2047.99999);
  const i = Math.floor(u),
    j = Math.floor(v),
    k = i + j * size,
    fx = u - i,
    fz = v - j;
  const y =
    (heights[k] * (1 - fx) + heights[k + 1] * fx) * (1 - fz) +
    (heights[k + size] * (1 - fx) + heights[k + size + 1] * fx) * fz;
  if (edge <= 0) return y;
  // Continue the coast past the surveyed rectangle, with offshore islands.
  const coast =
    Math.sin(x / 3700 + Math.sin(z / 5700)) + Math.cos(z / 2800) + 0.33 * Math.cos(x / 820 + z / 780);
  const inland = tokyo ? x < 42000 && z < 44000 : x > -25000;
  return y + (Math.max(-40, (coast + (inland ? 0.65 : -1.35)) * 235) - y) * Math.min(1, edge / 4800);
}
export const obstacles = new Map();
const cell = (x, z) => Math.floor(x / 128) * 65536 + Math.floor(z / 128);
export function solid(x, z, top, w, d, a = 0, bottom = -100) {
  const b = { x, z, top, w: w / 2, d: d / 2, s: Math.sin(a), c: Math.cos(a), bottom };
  const r = Math.hypot(w, d) / 2;
  for (let i = Math.floor((x - r) / 128); i <= Math.floor((x + r) / 128); i++)
    for (let j = Math.floor((z - r) / 128); j <= Math.floor((z + r) / 128); j++) {
      const k = i * 65536 + j;
      if (!obstacles.has(k)) obstacles.set(k, []);
      obstacles.get(k).push(b);
    }
}
export function hits(x, y, z) {
  const list = obstacles.get(cell(x, z));
  return list?.some(
    (b) =>
      y <= b.top &&
      y >= b.bottom &&
      Math.abs((x - b.x) * b.c - (z - b.z) * b.s) < b.w &&
      Math.abs((x - b.x) * b.s + (z - b.z) * b.c) < b.d,
  );
}
