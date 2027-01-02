// The skate park on the eastern bank in Central, between the river and the lookout
// tower. Its ground is one grid of heights: a bowl at each end of a winding ditch,
// and a street part with a pyramid, a quarter pipe, ledges and a rail. What one rides
// on, what is drawn and what the map shows are the same numbers. No Three.js.
const { PI, abs, hypot, max, min, sin, sqrt } = Math;
const clamp = (x, a, b) => max(a, min(b, x));

export const skatepark = { x: 71, z: -120, w: 20, d: 130, place: 'skatepark', floor: 'G' };
const west = skatepark.x - skatepark.w / 2, north = skatepark.z - skatepark.d / 2;
export const inPark = (x, z, r = 0) => abs(x - skatepark.x) < skatepark.w / 2 + r && abs(z - skatepark.z) < skatepark.d / 2 + r;
export const step = 0.4, columns = skatepark.w / step + 1, rows = Math.round(skatepark.d / step) + 1;

// The ditch: circles along a line that winds from one bowl to the other
const ends = [-172, -102], bowl = 7.8, ditch = 4.7, depth = 1.9, curve = 3;
export const middle = (z) => 71 + 2.2 * sin(((clamp(z, ...ends) - ends[0]) / (ends[1] - ends[0])) * 2 * PI);
export const circles = [];
for (let z = ends[0]; z <= ends[1]; z += 0.5) circles.push([middle(z), z, z === ends[0] || z === ends[1] ? bowl : ditch]);
// Metres inside the edge, negative outside
const inside = (x, z) => {
  let best = -9;
  for (const [cx, cz, r] of circles) if (abs(z - cz) < r + 9) best = max(best, r - hypot(x - cx, z - cz));
  return best;
};
// A quarter pipe: round at the bottom and steep at the top. `t` goes from 0 to `long`.
const pipe = (t, long, high) => { const r = (long * long + high * high) / (2 * high); return r - sqrt(r * r - clamp(t, 0, long) ** 2); };
const pyramid = { x: 71, z: -77, w: 5, d: 5.4, top: 0.85 };
const ramp = { from: -62.2, to: -59.2, top: 1.35, half: 8.6 };
function shape(x, z) {
  const s = inside(x, z);
  if (s > 0) return pipe(curve - s, curve, depth) - depth;
  const p = min(pyramid.w - abs(x - pyramid.x), pyramid.d - abs(z - pyramid.z));
  if (p > 0) return min(pyramid.top, p * 0.36);
  // Round on all sides, so that nobody meets a wall beside it
  const q = min(z - ramp.from, ramp.half + 3 - abs(x - skatepark.x), -55.2 - z + 0.6);
  return q > 0 ? pipe(min(q, 3), 3, ramp.top) : 0;
}
export const heights = new Float32Array(columns * rows), edges = new Float32Array(columns * rows);
for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
  const x = west + i * step, z = north + j * step;
  // The border is level with the lawn.
  const border = i === 0 || j === 0 || i === columns - 1 || j === rows - 1;
  heights[j * columns + i] = border ? 0 : shape(x, z);
  edges[j * columns + i] = inside(x, z);
}
export const pointOf = (i, j) => [west + i * step, north + j * step];
export function parkGround(x, z, land) {
  if (!inPark(x, z)) return land;
  const u = clamp((x - west) / step, 0, columns - 1.001), v = clamp((z - north) / step, 0, rows - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * columns + i;
  return land + (heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) + (heights[k + columns] * (1 - a) + heights[k + columns + 1] * a) * b;
}
// What stands on it: ledges to grind, a rail and a bench for those who watch
const piece = (kind, x, z, w, d, cover) => ({ kind, x, z, y: 0, w, d, cover });
export const pieces = [
  piece('ledge', 64, -76, 0.7, 6, 0.42), piece('ledge', 78, -71, 0.7, 5, 0.3), piece('rail', 78, -82, 0.12, 5.4, 0.45),
  piece('ledge', 67, -88, 5, 0.7, 0.36),
];
export const boardSpot = { x: 63.2, z: -90 };

// Those who ride there: once around in the ditch and back, up and down its sides
export const riders = 3;
export function riderAt(n, t) {
  const a = t + (n * 2 * PI) / riders, z = -137 + 37 * sin(a);
  return { x: middle(z) + 3.3 * sin(a * 7 + n), z };
}
// Where the edge of the ditch crosses the grid, for the metal pipe along it
export function coping() {
  const list = [];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < columns - 1; i++) {
    const corner = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cut = [];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [corner[k], corner[(k + 1) % 4]], a = edges[p[1] * columns + p[0]], b = edges[q[1] * columns + q[0]];
      if (a > 0 === b > 0) continue;
      const t = a / (a - b);
      cut.push(pointOf(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t));
    }
    if (cut.length === 2) list.push(cut);
  }
  return list;
}
