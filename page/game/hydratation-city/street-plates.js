// The plates with the names of the streets: white on blue, the same on both
// sides. All the text comes from one texture with thirteen letters and digits,
// and the plates of one post are a single geometry, shared by every post that
// carries the same names in the same way.
import * as T from 'three';
import { platesOn } from './street-names.js';
import { PI } from './world.js';

// Metres. The usual plate, larger than a real one to be read from a moving car.
const W = 1.32, H = 0.54;
const tall = 256, thick = 0.05, blue = '#124a94';
// Columns of the texture, in pixels. The two ends of a plate are `rim` wide, and
// `plain` stretches between them and the text.
const columns = new Map();
let wide = 0;
for (const [name, width] of [['rim', 30], ['plain', 40], ['edge', 24], ...[...'VHC'].map((c) => [c, 178]), ...[...'0123456789'].map((c) => [c, 138])]) {
  columns.set(name, [wide, width]);
  wide += width;
}
function paint(c) {
  c.fillStyle = blue;
  c.fillRect(0, 0, wide, tall);
  c.fillStyle = 'white';
  c.fillRect(0, 10, wide, 10);
  c.fillRect(0, tall - 20, wide, 10);
  c.fillRect(10, 10, 10, tall - 20);
  c.fillStyle = blue;
  c.fillRect(0, 0, 10, tall);
  c.fillStyle = '#c3ccd1';
  c.fillRect(...[columns.get('edge')[0], 0, columns.get('edge')[1], tall]);
  c.fillStyle = 'white';
  c.font = 'bold 232px Arial, sans-serif';
  c.textAlign = 'center';
  for (const [name, [x, width]] of columns) if (name.length === 1) c.fillText(name, x + width / 2, 211, width - 10);
}

// One plate: `w` by `h` metres around (x, y, z). `turned` ones look along x.
function plate(out, text, w, h, x, y, z, turned) {
  const at = (u, v, d) => (turned ? [x + d, y + v, z - u] : [x + u, y + v, z + d]);
  const quad = (corners, [left, right]) => {
    const n = out.p.length / 3;
    for (const c of corners) out.p.push(...c);
    out.uv.push(left / wide, 0, right / wide, 0, right / wide, 1, left / wide, 1);
    out.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  const unit = h / tall, span = ([, width]) => width * unit;
  const [rim, plain, edge] = ['rim', 'plain', 'edge'].map((k) => columns.get(k));
  const letters = [...text].map((c) => columns.get(c));
  const gap = (w - 2 * span(rim) - letters.reduce((sum, c) => sum + span(c), 0)) / 2;
  const mirrored = [rim[0] + rim[1], rim[0]];
  const run = [[span(rim), [rim[0], rim[0] + rim[1]]], [gap, [plain[0] + 9, plain[0] + 31]],
    ...letters.map((c) => [span(c), [c[0], c[0] + c[1]]]), [gap, [plain[0] + 9, plain[0] + 31]], [span(rim), mirrored]];
  const [U, V, D] = [w / 2, h / 2, thick / 2], metal = [edge[0] + 9, edge[0] + 15];
  for (const s of [1, -1]) {
    let u = -U;
    for (const [length, uv] of run) {
      quad([at(s * u, -V, s * D), at(s * (u + length), -V, s * D), at(s * (u + length), V, s * D), at(s * u, V, s * D)], uv);
      u += length;
    }
    quad([at(s * U, -V, s * D), at(s * U, -V, -s * D), at(s * U, V, -s * D), at(s * U, V, s * D)], metal);
    quad([at(-U, s * V, s * D), at(U, s * V, s * D), at(U, s * V, -s * D), at(-U, s * V, -s * D)], metal);
  }
}

export function streetPlates({ add, canvas, shaft, steel }) {
  const map = canvas(wide, tall, paint);
  map.anisotropy = 8;
  const mat = new T.MeshBasicMaterial({ map }), made = new Map();
  // `list` has [text, width, height, x, y, z, turned] in the frame of the post,
  // whose z looks at the traffic.
  function put(o, yaw, list) {
    const key = JSON.stringify(list);
    if (!made.has(key)) {
      const out = { p: [], uv: [], index: [] };
      for (const item of list) plate(out, ...item);
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(out.p, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2));
      geometry.setIndex(out.index);
      made.set(key, geometry);
    }
    add(mat, o.x, o.y, o.z, 1, 1, 1, made.get(key), yaw, 'plate');
  }
  // Call it while the post itself is drawn, so that they fall together.
  return function plates(o) {
    const names = platesOn(o);
    if (!names) return;
    const { along, across } = names;
    if (o.kind === 'signal') {
      // On the arm, between the shaft and the lights, and on the shaft.
      const yaw = o.east ? (-o.s * PI) / 2 : o.s === 1 ? PI : 0;
      put(o, yaw, [[across[0], 1.8, 0.62, 1.45, 5.375, 0.075], [along, W, H, 0, 3.3, -0.09 - W / 2, true]]);
    } else if (o.kind === 'exit') put(o, o.yaw, [[across[0], 1.4, 1, 0.86, 3.4, 0]]);
    else if (o.kind === 'lamp') {
      // Over the pavement, away from the lamp itself.
      const yaw = Math.atan2(o.az - o.z, o.x - o.ax);
      put(o, yaw, [[along, W, H, 0, 3.3, 0.06 + W / 2, true], ...across.map((name, i) => [name, W, H, 0.06 + W / 2, 3.3 - i * (H + 0.03), 0])]);
    } else {
      // Two blades on top of the post.
      const size = o.circuit ? 1.35 : 1, h = H * size, w = W * size, base = 3.7;
      const rows = [along, ...across];
      rows.forEach((_, i) => i || add(steel, o.x, o.y + base + (rows.length * h) / 2, o.z, 0.044, rows.length * (h + 0.04), 0.044, shaft));
      put(o, o.yaw, rows.map((name, i) => [name, w, h, 0, base + 0.06 + h / 2 + i * (h + 0.03), 0, !i]));
    }
  };
}
