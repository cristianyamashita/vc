// The face of whoever is close enough to be read: the player and who goes along.
// The head in people.glb has no bones for it, but the lips are two surfaces with a
// hollow behind them and the eyes are balls behind a rim. So each expression moves
// the points around them, as a field in the bind pose: X ahead, Y up, Z to the side.
// The same field moves skin, lashes, eyebrows and beard. No Three.js here.
import { shapes } from './expressions.js';

const { abs, exp, hypot, max, min, round, sign } = Math;
const unit = 32767 / 2; // quantized positions cover two metres either way
const smooth = (x) => (x = max(0, min(1, x))) * x * (3 - 2 * x);
const bell = (x) => exp(-x * x);
// Values between the points of a curve, each [z, value].
const curve = (points) => (z) => {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < z) i++;
  const [a, from] = points[i - 1], [b, to] = points[i];
  return from + (to - from) * max(0, min(1, (z - a) / (b - a)));
};
const rims = (rows) => {
  const of = (k) => curve(rows.map((row) => [row[0], row[k]]));
  return { from: rows[0][0], to: rows.at(-1)[0], low: of(1), lowX: of(2), high: of(3), highX: of(4) };
};

// Measured on the two heads, in metres. Another base mesh needs new numbers.
// `lips`: where they meet, and how far ahead. `rim`: the lower and upper edge of
// the opening of an eye, each as height and how far ahead.
const heads = {
  f: {
    chin: 1.545, corner: 0.0295, brow: 1.6845,
    line: curve([[0, 1.587], [0.0142, 1.5876], [0.0195, 1.5869], [0.0242, 1.5865], [0.0276, 1.5855], [0.03, 1.5844]]),
    lips: curve([[0, 0.0938], [0.0142, 0.09], [0.0195, 0.0846], [0.0242, 0.0797], [0.03, 0.0761]]),
    eye: [0.064, 1.6635, 0.037],
    rim: rims([
      [0.019, 1.6595, 0.0686, 1.6595, 0.0713], [0.023, 1.6565, 0.0759, 1.6625, 0.0759], [0.027, 1.6555, 0.0792, 1.664, 0.0788],
      [0.031, 1.6555, 0.0803, 1.665, 0.0817], [0.035, 1.655, 0.0808, 1.6655, 0.0826], [0.039, 1.655, 0.0812, 1.666, 0.0822],
      [0.043, 1.6555, 0.0804, 1.6665, 0.0814], [0.047, 1.656, 0.0788, 1.6665, 0.0794], [0.05, 1.6575, 0.076, 1.6663, 0.0772],
      [0.053, 1.6605, 0.0701, 1.665, 0.0712], [0.056, 1.6635, 0.068, 1.6635, 0.069],
    ]),
  },
  m: {
    chin: 1.588, corner: 0.0285, brow: 1.723,
    line: curve([[0, 1.6243], [0.0066, 1.6255], [0.0093, 1.6258], [0.0188, 1.6259], [0.0266, 1.626], [0.0284, 1.6256]]),
    lips: curve([[0, 0.0945], [0.0093, 0.0921], [0.0188, 0.086], [0.0244, 0.0823], [0.028, 0.0795]]),
    eye: [0.0718, 1.7055, 0.0361],
    rim: rims([
      [0.02, 1.702, 0.0805, 1.702, 0.0825], [0.0241, 1.7, 0.0821, 1.7045, 0.0851], [0.0281, 1.6985, 0.0844, 1.7065, 0.0876],
      [0.0321, 1.698, 0.0857, 1.708, 0.089], [0.0361, 1.698, 0.0859, 1.709, 0.0897], [0.0401, 1.6983, 0.0853, 1.709, 0.0893],
      [0.0441, 1.6985, 0.0831, 1.709, 0.0876], [0.0481, 1.7005, 0.0807, 1.7085, 0.0817], [0.0501, 1.7035, 0.0792, 1.708, 0.0795],
      [0.0525, 1.706, 0.077, 1.706, 0.078],
    ]),
  },
};

// 1 for what hangs from the lower jaw, 0 for what stays. Near the line of the lips
// only the side that a point faces tells to which lip it belongs.
function jawed(h, x, y, z, up) {
  const side = abs(z), line = h.line(side), d = y - line, across = side / h.corner;
  const cheek = smooth((0.016 - d) / 0.05) * smooth((x + 0.005) / 0.05) * smooth((y - h.chin + 0.035) / 0.03);
  if (across >= 1) return cheek;
  const lower = abs(d) < 0.0055 ? up > 0 : d < 0;
  const k = across ** 3;
  return lower ? cheek + (smooth((x + 0.005) / 0.05) * smooth((y - h.chin + 0.035) / 0.03) - cheek) * (1 - k) : cheek * k;
}
// How much a point takes part in the lids, from their edge to where they fold.
function lids(h, y, z) {
  const side = abs(z), { rim } = h;
  if (side <= rim.from - 0.004 || side >= rim.to + 0.008) return null;
  const high = rim.high(side), low = rim.low(side), middle = (high + low) / 2;
  const edge = min(smooth((side - rim.from + 0.004) / 0.004), smooth((rim.to + 0.008 - side) / 0.008));
  return y > middle ? { upper: edge * (1 - smooth((y - high - 0.0042) / 0.0085)), lower: 0, gap: high - low, side }
    : { upper: 0, lower: edge * (1 - smooth((low - 0.001 - y) / 0.009)), gap: high - low, side };
}

// How far each shape moves a point, in metres. `ball`: the point belongs to an eye.
const fields = {
  open(h, [x, y, z], up) {
    const k = 0.155 * jawed(h, x, y, z, up);
    return [(y - h.line(0) - 0.02) * k, -(x + 0.01) * k, 0];
  },
  smile(h, [x, y, z]) {
    const side = abs(z), line = h.line(h.corner), ahead = smooth((x - 0.02) / 0.03);
    const corner = bell(hypot(side - h.corner, y - line) / 0.0155) * ahead;
    const cheek = bell(hypot((side - 0.045) / 0.017, (y - line - 0.03) / 0.016)) * ahead;
    const lip = bell((y - line - 0.004) / 0.008) * bell(side / 0.02) * ahead;
    return [-0.0042 * corner + 0.0028 * cheek - 0.0016 * lip, 0.0072 * corner + 0.0034 * cheek + 0.0004 * lip, sign(z) * (0.0068 * corner + 0.001 * cheek)];
  },
  frown(h, [x, y, z]) {
    const corner = bell(hypot(abs(z) - h.corner, y - h.line(h.corner)) / 0.013) * smooth((x - 0.02) / 0.03);
    return [0, -0.0052 * corner, sign(z) * 0.001 * corner];
  },
  pucker(h, [x, y, z]) {
    const near = bell((y - h.line(0)) / 0.015) * bell(z / 0.034) * smooth((x - 0.045) / 0.03);
    return [0.0055 * near * bell(z / 0.022), 0, -z * 0.34 * near];
  },
  wide(h, [x, y, z]) {
    const corner = bell(hypot(abs(z) - h.corner, y - h.line(h.corner)) / 0.016) * smooth((x - 0.02) / 0.03);
    return [-0.003 * corner, 0.001 * corner, sign(z) * 0.0055 * corner];
  },
  // The upper lip alone, for the teeth to show.
  lift(h, [x, y, z], up) {
    const d = y - h.line(abs(z));
    const upper = abs(d) < 0.0055 ? up <= 0 : d > 0;
    return upper ? [0, 0.0036 * bell((d - 0.003) / 0.011) * bell(z / 0.021) * smooth((x - 0.045) / 0.03), 0] : [0, 0, 0];
  },
  blink(h, [x, y, z]) {
    const k = lids(h, y, z);
    if (!k) return [0, 0, 0];
    const { rim } = h, drop = k.gap * 0.9, rise = k.gap * 0.1, travel = k.upper * (1 - k.upper) * 4;
    return k.upper ? [((rim.lowX(k.side) - rim.highX(k.side)) * k.upper + 0.0024 * k.upper + 0.0016 * travel) * smooth((x - 0.06) / 0.015), -drop * k.upper, 0]
      : [0, rise * k.lower, 0];
  },
  squint(h, [, y, z]) {
    const k = lids(h, y, z);
    return k ? [0.0006 * k.lower, k.gap * (0.27 * k.lower - 0.1 * k.upper), 0] : [0, 0, 0];
  },
  stare(h, [, y, z]) {
    const k = lids(h, y, z);
    return k ? [0, k.gap * (0.19 * k.upper - 0.08 * k.lower), 0] : [0, 0, 0];
  },
  // Eyebrows: the inner ends up, all of it up, or down and together.
  plead: (h, p) => brow(h, p, (side) => [0.0065 * smooth((0.05 - side) / 0.04) - 0.002 * smooth((side - 0.04) / 0.02), -0.0014 * smooth((0.04 - side) / 0.03)]),
  raise: (h, p) => brow(h, p, () => [0.0058, 0]),
  knit: (h, p) => brow(h, p, (side) => [-0.0052 * smooth((0.062 - side) / 0.04), -0.0036 * smooth((0.045 - side) / 0.03)]),
};
function brow(h, [x, y, z], move) {
  const d = y - h.brow, side = abs(z);
  // Nothing of it reaches the lids below. Above, the forehead goes along.
  const near = (d < 0 ? 1 - smooth(-d / 0.0105) : 1 - smooth((d - 0.003) / 0.03)) * (1 - smooth((side - 0.066) / 0.02)) * smooth((x - 0.02) / 0.03);
  const [up, out] = move(side);
  return [0, up * near, sign(z) * out * near * smooth(side / 0.008)];
}
// The eyes turn as balls, by about 20 degrees at 1.
const glances = {
  right: (h, [x, , z]) => [-0.35 * (z - sign(z) * h.eye[2]), 0, 0.35 * (x - h.eye[0])],
  up: (h, [x, y]) => [-0.3 * (y - h.eye[1]), 0.3 * (x - h.eye[0]), 0],
};

// The teeth wait behind the lips and come down a little as these part.
const bite = {
  open: () => [0.0004, -0.0034, 0],
  lift: () => [0.0008, -0.002, 0],
  smile: () => [-0.001, 0.0002, 0],
};

const welded = (p, i) => p[i * 4] + ',' + p[i * 4 + 1] + ',' + p[i * 4 + 2];
function normalsOf(points, index, weld, count) {
  const sum = new Float32Array(count * 3);
  for (let f = 0; f < index.length; f += 3) {
    const [a, b, c] = [index[f] * 3, index[f + 1] * 3, index[f + 2] * 3];
    const ux = points[b] - points[a], uy = points[b + 1] - points[a + 1], uz = points[b + 2] - points[a + 2];
    const vx = points[c] - points[a], vy = points[c + 1] - points[a + 1], vz = points[c + 2] - points[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const corner of [index[f], index[f + 1], index[f + 2]])
      for (let k = 0; k < 3; k++) sum[weld[corner] * 3 + k] += n[k];
  }
  for (let i = 0; i < sum.length; i += 3) {
    const l = hypot(sum[i], sum[i + 1], sum[i + 2]) || 1;
    for (let k = 0; k < 3; k++) sum[i + k] /= l;
  }
  return sum;
}
export const movable = ['skin.head', 'face.eyes', 'face.brows', 'hair.beard', 'teeth'];
// What every shape does to one piece: the points that move and, for each shape, their
// way and the change of their normals, in the units of the mesh.
export function mould(sex, name, { position: p, normal: n, index }) {
  const h = heads[sex], count = p.length / 4, ball = name === 'face.eyes', stiff = ball || name === 'teeth', own = ball ? glances : name === 'teeth' ? bite : fields, list = [];
  const at = (i) => [p[i * 4] / unit, p[i * 4 + 1] / unit, p[i * 4 + 2] / unit];
  const moves = shapes.map((shape) => {
    const field = own[shape];
    if (!field) return null;
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) out.set(field(h, at(i), n[i * 4 + 1]), i * 3);
    return out;
  });
  for (let i = 0; i < count; i++)
    if (moves.some((m) => m && hypot(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]) > 0.00004)) list.push(i);
  const rest = new Float32Array(count * 3), names = new Map(), weld = new Uint16Array(count);
  for (let i = 0; i < count; i++) {
    rest.set(at(i), i * 3);
    const key = welded(p, i);
    if (!names.has(key)) names.set(key, names.size);
    weld[i] = names.get(key);
  }
  const before = stiff ? null : normalsOf(rest, index, weld, count);
  return {
    list,
    shapes: moves.map((m) => {
      if (!m) return null;
      const after = stiff ? null : normalsOf(rest.map((v, i) => v + m[i]), index, weld, count);
      const out = new Float32Array(list.length * 6);
      list.forEach((i, o) => {
        for (let k = 0; k < 3; k++) {
          out[o * 6 + k] = m[i * 3 + k] * unit;
          if (after) out[o * 6 + 3 + k] = (after[weld[i] * 3 + k] - before[weld[i] * 3 + k]) * 127;
        }
      });
      return out;
    }),
  };
}

// The hollow behind the lips is dark. It returns how much of the color is left.
// The nape is at the same height, so only the front half of the head counts.
export function shaded(sex, x, y, z) {
  const h = heads[sex], side = abs(z) / unit;
  if (x < 0 || side > h.corner + 0.002 || abs(y / unit - h.line(side)) > 0.0075) return 1;
  return 1 - 0.86 * smooth((h.lips(side) - x / unit - 0.0006) / 0.004);
}
// The upper teeth: a narrow bow right behind the lips, hidden while they are closed.
export function teeth(sex, color, finish) {
  const h = heads[sex], steps = 12, count = (steps + 1) * 3;
  const out = {
    position: new Int16Array(count * 4), normal: new Int8Array(count * 4), uv: new Uint16Array(count * 2),
    color: new Uint8Array(count * 4), skinIndex: new Uint8Array(count * 4), skinWeight: new Uint8Array(count * 4), index: [],
  };
  for (let i = 0; i <= steps; i++) {
    const z = (i / steps - 0.5) * 0.044, aside = abs(z) / 0.022, x = h.lips(abs(z)) - 0.0046 - 0.002 * aside ** 2, y = h.line(abs(z)) + 0.0032 * aside ** 2;
    // Front from the gum to the edge, and the edge itself seen from below.
    [[x, y + 0.0055], [x, y - 0.0016], [x - 0.003, y - 0.0016]].forEach(([px, py], row) => {
      const v = (i * 3 + row) * 4, turn = z / 0.026;
      out.position.set([round(px * unit), round(py * unit), round(z * unit), 0], v);
      out.normal.set(row === 2 ? [0, -127, 0, 0] : [round(127 * (1 - turn * turn * 0.4)), 0, round(100 * turn), 0], v);
      out.color.set([...color.map((c) => c * (row === 1 ? 1 : 0.72) * (1 - 0.5 * aside ** 2)), finish], v);
      out.skinIndex.set([5, 0, 0, 0], v);
      out.skinWeight.set([255, 0, 0, 0], v);
    });
    if (i) for (let row = 0; row < 2; row++) {
      const a = (i - 1) * 3 + row, b = i * 3 + row;
      out.index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return out;
}

// Moves the points of one drawn mesh. `pieces` holds { mould, base } with `base` the
// first vertex of the piece. For a mesh baked into a seat, `order` leads to its
// vertices and `bones` has the 3 x 3 part of the transform of each of them.
export function visage(geometry, pieces, order, bones) {
  const { position, normal } = geometry.attributes, held = [];
  for (const { mould: m, base } of pieces) {
    const to = m.list.map((i) => (order ? order[base + i] : base + i));
    const rest = new Float32Array(to.length * 6);
    to.forEach((v, o) => {
      for (let k = 0; v >= 0 && k < 3; k++) {
        rest[o * 6 + k] = position.array[v * 4 + k];
        rest[o * 6 + 3 + k] = normal.array[v * 4 + k];
      }
    });
    const ways = !bones ? m.shapes : m.shapes.map((way) => way && way.map((_, j) => {
      const e = bones[to[(j / 6) | 0]], first = j - (j % 3), k = j % 3;
      return e ? e[k] * way[first] + e[k + 3] * way[first + 1] + e[k + 6] * way[first + 2] : 0;
    }));
    const used = to.filter((v) => v >= 0), from = used.reduce((a, b) => min(a, b), Infinity), last = used.reduce((a, b) => max(a, b), 0);
    held.push({ to, rest, ways, from, size: last - from + 1, sum: new Float32Array(rest.length) });
  }
  const shown = new Float32Array(shapes.length);
  return {
    shown,
    // `weights` follows the order of `shapes`.
    show(weights) {
      if (!shapes.some((_, s) => abs(weights[s] - shown[s]) > 0.004 || (!weights[s] && shown[s]))) return false;
      shown.set(weights);
      position.clearUpdateRanges();
      normal.clearUpdateRanges();
      for (const { to, rest, ways, from, size, sum } of held) {
        sum.set(rest);
        ways.forEach((way, s) => {
          const w = shown[s];
          if (way && w) for (let j = 0; j < sum.length; j++) sum[j] += way[j] * w;
        });
        for (let o = 0; o < to.length; o++) {
          const v = to[o] * 4, j = o * 6;
          if (v < 0) continue;
          for (let k = 0; k < 3; k++) position.array[v + k] = round(sum[j + k]);
          const l = 127 / max(127, hypot(sum[j + 3], sum[j + 4], sum[j + 5]));
          for (let k = 0; k < 3; k++) normal.array[v + k] = round(sum[j + 3 + k] * l);
        }
        position.addUpdateRange(from * 4, size * 4);
        normal.addUpdateRange(from * 4, size * 4);
      }
      position.needsUpdate = normal.needsUpdate = true;
      return true;
    },
  };
}
