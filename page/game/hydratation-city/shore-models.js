import * as villa from './villa-plan.js';
import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './models.js';
const pi = Math.PI,
  { sin, cos } = Math,
  sides = [-1, 1];
const white = 0xfff5d7,
  red = 0xe3482a,
  teal = 0x008575,
  ink = 0x163549,
  timber = 0xa56335,
  drift = 0xd69c60,
  steel = 0xc9d7d6;
const rock = mergeVertices(new T.DodecahedronGeometry(1));
function ring(b, x, y, z, r, t, c, rx = 0, ry = 0) {
  b.shape(new T.TorusGeometry(r, t, 7, 24), x, y, z, 1, 1, 1, c, 0, '', rx, ry);
}
function lifebuoy(b, x, y, z) {
  ring(b, x, y, z, 0.413, 0.094, red);
  for (const a of [0, pi, pi / 2, -pi / 2])
    b.bar(
      [x + 0.407 * cos(a - 0.18), y + 0.407 * sin(a - 0.18), z],
      [x + 0.407 * cos(a + 0.18), y + 0.407 * sin(a + 0.18), z],
      0.101,
      white,
      0,
      12,
    );
  ring(b, x, y, z, 0.536, 0.012, white);
}

// Build once in local space. The coast renderer instances each finish in
// small geographical groups, including the moulded and curved surfaces.
export function prototypeFor(add, build, ...args) {
  const b = new Batch();
  build(b, ...args);
  const parts = b.build(new T.Group()).children;
  return (x, y, z, a = 0, w = 1, h = w, d = w) => {
    for (const p of parts) add(p.material, x, y, z, w, h, d, p.geometry, a);
  };
}
export function palm(b) {
  b.shade(0, 0.057, 0, 3.721, 3.721);
  const trunk = (t) => [0.739 * sin(t * 2.3), t * 8, 0.49 * t * t];
  b.surface(
    9,
    9,
    (u, v) => {
      const [x, y, z] = trunk(v),
        r = 0.274 - 0.117 * v;
      return [x + r * sin(2 * pi * u), y, z + r * cos(2 * pi * u)];
    },
    0x956039,
  );
  for (let j = 1; j < 10; j++)
    b.cylinder(...trunk(j * 0.098), 0.301 - 0.012 * j, 0.063, 0x714529, 0, 0.86, 9);
  const [x, y, z] = trunk(1);
  for (let j = 0; j < 12; j++) {
    const a = 2.4 * j,
      span = 2.16 + 0.97 * Math.abs(sin(j * 1.48)),
      rise = j / 6 - 0.79;
    const edge = (u, v) => {
      const w = (v - 0.5) * 1.24 * sin(pi * u) ** 0.71;
      return [
        x + u * span * cos(a) - w * sin(a),
        y + u * (rise + 2.3 - 2.79 * u) - 0.51 * Math.abs(w),
        z + u * span * sin(a) + w * cos(a),
      ];
    };
    for (const rev of [true, false])
      b.surface(8, 2, edge, [0x206948, 0x40883a, 0x63a53d, 0x197451][j % 4], 0, '', rev);
  }
  for (let i = 0; i < 4; i++)
    b.shape(
      rock,
      x + 0.234 * sin(i * 1.83),
      y - 0.178,
      z + 0.234 * cos(i * 1.83),
      0.153,
      0.219,
      0.16,
      0x876127,
    );
}
export function parasol(b, color) {
  b.shade(0, 0.054, 0, 5.76, 5.76);
  b.cylinder(0, 1.294, 0, 0.043, 2.662, timber);
  b.cylinder(0, 0.075, 0, 0.317, 0.163, steel, 0, 0.69);
  b.cylinder(0, 2.983, 0, 0.095, 0.165, drift, 0, 0.72);
  for (let j = 0; j < 12; j++) {
    const cloth = j % 2 ? white : color;
    const panel = (u, v) => {
      const a = ((j + u) * pi) / 6,
        r = 2.114 * v;
      return [r * cos(a), 2.952 - 0.736 * v ** 1.55 + 0.079 * sin(u * pi) * v, r * sin(a)];
    };
    for (const reverse of [true, false]) {
      b.surface(4, 4, panel, cloth, 0, '', reverse);
      b.surface(
        5,
        1,
        (u, v) => {
          const [x, y, z] = panel(u, 1);
          return [x, y - v * (0.116 + 0.146 * sin(u * pi)), z];
        },
        cloth,
        0,
        '',
        reverse,
      );
    }
    b.bar([0, 2.618, 0], panel(0, 1), 0.018, drift, 0, 5);
  }
  for (const s of sides) {
    const x = s * 0.986;
    for (const k of sides) {
      const rail = x + k * 0.395;
      b.bar([rail, 0.358, -0.466], [rail, 0.358, 1.152], 0.033, timber);
      b.bar([rail, 0.358, -0.454], [rail, 0.864, -1.228], 0.036, timber);
      for (const dir of sides) b.bar([rail, 0.037, 0.783 * dir], [rail, 0.364, 0.343 * dir], 0.04, timber);
    }
    b.box(x, 0.385, 0.34, 0.761, 0.099, 1.603, white);
    b.box(x, 0.642, -0.821, 0.761, 0.108, 0.939, white, 0, '', null, 0.556);
    b.box(x, 0.838, -1.035, 0.689, 0.143, 0.268, color, 0, '', null, 0.556);
    b.box(x, 0.448, 0.733, 0.774, 0.029, 0.472, color);
    for (const d of [-0.16, 0.16]) b.box(x, 0.468, 0.733 + d, 0.771, 0.019, 0.044, white);
  }
  b.cylinder(0, 0.527, 0.827, 0.305, 0.058, drift);
  b.cylinder(0, 0.264, 0.827, 0.041, 0.528, ink);
  b.cylinder(0.123, 0.667, 0.859, 0.072, 0.201, color);
}

// What both versions of a beach house have outside: this one for far away, and
// the hollow one of villa-view.js, which takes its place up close.
export function villaShell({ box, bar, post }, color) {
  const plinth = 0xbda888, { stair, terrace, deck, ground, upper, outdoors } = villa;
  const slab = (x0, x1, z0, z1, y, h, tone) => {
    // The stairs go up through the lower one.
    const cut = y < 5 ? [[x0, x1, z0, stair.z - stair.half], [x0, x1, stair.z + stair.half, z1], [x0, stair.foot, stair.z - stair.half, stair.z + stair.half], [stair.top, x1, stair.z - stair.half, stair.z + stair.half]] : [[x0, x1, z0, z1]];
    for (const [l, r, back, front] of cut) box((l + r) / 2, y, (back + front) / 2, r - l, h, front - back, tone);
  };
  const ring = (x0, x1, z, y, h, out, tone) => {
    for (const s of sides) box((x0 + x1) / 2, y, s * (z + out / 2), x1 - x0 + 2 * out, h, out, tone);
    for (const [x, s] of [[x0, -1], [x1, 1]]) box(x + (s * out) / 2, y, 0, out, h, 2 * z, tone);
  };
  box(0, 0.2, 0, 15.1, 0.4, 9.12, plinth);
  for (const [y, x0, x1, z] of [[0, -ground.x, ground.x, ground.z], [3.969, upper.x0, upper.x1, upper.z]]) {
    ring(x0, x1, z, y + 3.604, 0.319, 0.13, timber);
    slab(x0 - 0.465, x1 + 0.465, -z - 0.72, z + 0.72, y + 3.806, 0.218, white);
    slab(x0 - 0.55, x1 + 0.55, -z - 0.78, z + 0.78, y + 3.957, 0.117, color);
  }
  for (const s of sides) for (const x of [-7.42, 7.42]) box(x, 2.03, s * 4.44, 0.24, 3.3, 0.24, timber);
  for (const x of [-7.13, 0.24, 3.29]) box(x, 5.7, upper.z + 0.03, 0.2, 3.4, 0.14, timber);
  // Slats in front of the stairs, and a canopy over the entrance
  for (let i = 0; i < 26; i++) box(-7 + i * 0.3, 2.05, -4.56, 0.13, 3.2, 0.1, i % 2 ? drift : timber);
  box(2.2, 2.86, -5, 2.4, 0.14, 1.1, timber);
  for (const s of sides) box(2.2 + s * 0.68, 1.5, -4.53, 0.1, 2.3, 0.1, timber);
  // The decks with a step along each
  for (const [from, to, edge] of [[deck.from, deck.to, 1], [deck.back, -deck.from, -1]]) {
    const n = Math.round((to - from) / 0.2), wide = (to - from) / n;
    box(0, 0.17, (from + to) / 2, 2 * deck.x - 0.1, 0.34, to - from - 0.1, 0x8a6a48);
    for (let i = 0; i < n; i++) box(0, 0.385, from + (i + 0.5) * wide, 2 * deck.x, 0.05, wide - 0.018, i % 3 ? drift : 0xc79a69);
    const z = edge > 0 ? to + deck.step / 2 : from - deck.step / 2;
    box(0, deck.rise - 0.12, z, 2 * deck.x, 0.24, deck.step, drift);
  }
  for (const o of outdoors) {
    if (o.kind !== 'flowerbed') continue;
    box(o.x, 0.41 + o.h / 2, o.z, o.w, o.h, o.d, white);
    box(o.x, 0.41 + o.h, o.z, o.w - 0.14, 0.04, o.d - 0.14, 0x594733);
  }
  // The rail around the terrace and the pergola
  const y = villa.high, { x0, x1, z, rail } = terrace;
  for (const h of [0.24, 0.62, rail]) {
    for (const s of sides) bar([x0, y + h, s * z], [x1, y + h, s * z], 0.034, ink), bar([x0, y + h, s * upper.z], [x0, y + h, s * z], 0.034, ink);
    bar([x1, y + h, -z], [x1, y + h, z], 0.034, ink);
  }
  for (const s of sides) for (let j = 0; j <= 12; j++) post(x0 + ((x1 - x0) * j) / 12, y + rail / 2, s * z, 0.034, rail, ink);
  for (let j = 1; j < 8; j++) post(x1, y + rail / 2, -z + (2 * z * j) / 8, 0.034, rail, ink);
  for (const s of sides) for (const x of [3.935, 6.819]) box(x, 5.442, s * 3.807, 0.177, 2.949, 0.177, timber);
  for (const s of sides) box(5.4, 6.86, s * 3.807, 3.7, 0.16, 0.14, timber);
  for (let j = 0; j < 9; j++) box(3.776 + j * 0.425, 6.98, 0, 0.12, 0.14, 8.583, drift);
  post(-4.487, 8.13, 0, 0.369, 0.398, steel);
}
// Bushes in the beds of the decks: shape(x, y, z, w, h, d, tone)
export function villaPlants(shape) {
  for (const o of villa.outdoors) if (o.kind === 'flowerbed')
    for (let j = 0; j < 6; j++) shape(o.x + (j - 2.5) * (o.w / 6.6), 1.16 + (j % 3) * 0.03, o.z + (j % 2 ? 0.08 : -0.08), 0.42, 0.46, 0.44, j % 2 ? 0x39632f : 0x639039);
}
export function summerHouse(b, color) {
  const glass = 0x22465a, { ground, upper } = villa;
  villaShell({
    box: (...at) => b.box(...at), bar: (...at) => b.bar(...at),
    post: (x, y, z, r, h, tone) => b.cylinder(x, y, z, r, h, tone),
  }, color);
  villaPlants((x, y, z, w, h, d, tone) => b.shape(rock, x, y, z, w, h, d, tone));
  b.box(0, 2.05, 0, 2 * ground.x, 3.3, 2 * ground.z, white);
  b.box((upper.x0 + upper.x1) / 2, 5.72, 0, upper.x1 - upper.x0, 3.45, 2 * upper.z, white);
  for (const { level, axis, at, holes } of villa.outer) {
    const base = level ? villa.high : villa.low, out = at + Math.sign(at) * 0.11;
    for (const [from, to, y0, y1, what] of holes) {
      const wood = what === 'door' && y1 < 2.5, tone = wood ? 0x7c5637 : glass, y = base + (y0 + y1) / 2, mid = (from + to) / 2, long = to - from, n = Math.max(1, Math.round(long / 1.4));
      const pane = (u, w, h, t, c, finish) => (axis === 'x' ? b.box(u, y, out, w, h, t, c, finish) : b.box(out, y, u, t, h, w, c, finish));
      pane(mid, long, y1 - y0, 0.06, wood ? tone : ink);
      if (!wood) for (let i = 0; i < n; i++) pane(from + ((i + 0.5) * long) / n, long / n - 0.07, y1 - y0 - 0.1, 0.09, glass, 2);
    }
  }
  for (const [x, y, z] of [[-3.6, 0.41, 6.15], [-2.3, 0.41, 6.15], [2.6, 0.41, 6.15], [3.9, 0.41, 6.15], [4.55, 4.017, 3], [6, 4.017, 3]]) b.box(x, y + 0.3, z, 0.64, 0.14, 1.4, white);
  b.cylinder(5.2, 4.6, -2.3, 0.56, 0.3, white);
}

export function lookout(b) {
  for (const s of sides) {
    for (const k of sides) {
      b.box(s * 1.548, 2.294, k * 1.33, 0.161, 4.652, 0.161, timber);
      b.bar([s * 1.55, 0.175, k * 1.331], [-s * 1.55, 2.127, k * 1.331], 0.065, drift);
    }
    b.box(s * 1.58, 2.831, 0, 0.113, 1.23, 2.767, white);
    for (let j = -4; j < 5; j++) b.box(s * 1.65, 2.81, j * 0.291, 0.051, 1.142, 0.052, drift);
    b.box(0, 2.837, s * 1.336, 3.214, 1.193, 0.149, white);
    b.box(0, 3.402, s * 1.336, 3.311, 0.125, 0.206, red);
    b.box(s * 1.59, 3.406, 0, 0.185, 0.124, 2.701, red);
    for (const k of [0, 1]) b.box(0, 2.842, s * 1.438, k ? 0.213 : 0.812, k ? 0.819 : 0.211, 0.061, red);
    for (const h of [2.621, 2.998]) b.box(s * 2.093, h, 0, 0.071, 0.069, 3.816, white);
    for (const k of sides) b.box(s * 2.086, 2.622, k * 1.828, 0.093, 1.072, 0.092, white);
    b.bar([s * 0.662, 0.123, -3.615], [s * 0.662, 2.251, -1.88], 0.062, timber);
    b.bar([s * 0.662, 0.843, -3.615], [s * 0.662, 2.947, -1.88], 0.048, white);
    for (const [z, y] of [
      [-3.615, 0.46],
      [-1.883, 2.586],
    ])
      b.cylinder(s * 0.662, y, z, 0.045, 0.827, white);
  }
  for (let j = 0; j < 14; j++) b.box(0, 2.135, (j - 6.5) * 0.281, 4.462, 0.162, 0.267, drift);
  for (let j = 0; j < 9; j++) b.box(0, 0.15 + j * 0.243, -3.638 + j * 0.202, 1.354, 0.094, 0.274, timber);
  b.box(0, 4.606, 0, 4.137, 0.186, 3.802, red);
  for (const s of sides) b.box(0, 4.891, s * 0.978, 4.254, 0.134, 2.076, red, 0, '', null, s * 0.275);
  b.box(0, 5.188, 0, 4.337, 0.155, 0.155, white);
  b.cylinder(-1.33, 5.537, 0, 0.044, 2.264, ink);
  b.surface(
    12,
    2,
    (u, v) => [-1.33 + u * 1.471, 5.719 + v * 0.779 + 0.056 * sin(7 * u), 0.146 * sin(8 * u)],
    teal,
  );
  b.surface(
    12,
    2,
    (u, v) => [-1.33 + u * 1.471, 5.719 + v * 0.779 + 0.056 * sin(7 * u), 0.146 * sin(8 * u)],
    teal,
    0,
    '',
    true,
  );
  lifebuoy(b, 1.015, 2.855, -1.547);
}

export function entrance(b) {
  for (const s of sides) {
    b.cylinder(2.171 * s, 1.825, 0, 0.162, 3.753, timber);
    b.cylinder(2.171 * s, 0.293, 0, 0.202, 0.621, ink);
    for (const y of [1.116, 1.248, 2.832, 2.974]) b.cylinder(2.171 * s, y, 0, 0.178, 0.093, white);
    b.bar([2.161 * s, 2.39, 0], [1.387 * s, 3.165, 0], 0.093, drift);
    b.box(0, 3.801, s * 0.648, 5.676, 0.148, 1.514, teal, 0, '', null, s * 0.414);
    b.box(0, 3.541, s * 1.335, 5.732, 0.133, 0.157, white);
    b.cylinder(2.171 * s, 3.127, 0, 0.113, 0.346, 0xffe590, 1);
    b.box(0, 3.926, s * 0.36, 5.74, 0.07, 0.099, drift);
  }
  b.box(0, 3.179, 0, 4.519, 0.882, 0.24, drift);
  b.box(0, 4.124, 0, 5.75, 0.138, 0.162, ink);
  lifebuoy(b, -2.136, 1.689, -0.207);
  lifebuoy(b, 2.141, 1.558, 0.207);
}

export function lighthouse(b) {
  const base = 4.138;
  for (let j = 0; j < 6; j++) {
    const r = base - 0.307 * j;
    b.cylinder(0, 2 + j * 4, 0, r, 4, j % 2 ? red : white, 0, (r - 0.307) / r, 36);
    b.cylinder(0, j * 4, 0, r + 0.073, 0.131, drift, 0, 1, 36);
    for (const s of sides) {
      const a = j * 1.64;
      b.box(s * r * sin(a), 1.977 + j * 4, s * r * cos(a), 0.852, 1.5, 0.217, ink, 0, '', null, 0, a);
      b.box(s * r * sin(a), 1.179 + j * 4, s * r * cos(a), 1.074, 0.17, 0.482, steel, 0, '', null, 0, a);
    }
  }
  b.cylinder(0, 24.14, 0, 2.482, 0.927, white, 0, 1.51, 36);
  b.cylinder(0, 24.73, 0, 3.988, 0.34, ink, 0, 1, 36);
  for (let i = 0; i < 24; i++) {
    const a = (pi * i) / 12;
    b.cylinder(3.769 * cos(a), 25.498, 3.769 * sin(a), 0.058, 1.29, white);
    if (i % 3 === 0) b.cylinder(1.982 * cos(a), 26.536, 1.982 * sin(a), 0.105, 3.41, ink);
  }
  for (const y of [25.439, 26.075]) ring(b, 0, y, 0, 3.769, 0.055, white, pi / 2);
  b.cylinder(0, 26.563, 0, 1.768, 2.967, 0xffdd80, 1, 1, 24);
  for (const y of [25, 25.818, 26.524, 27.224, 28.04]) b.cylinder(0, y, 0, 2.14, 0.092, ink, 0, 1, 24);
  b.cylinder(0, 29.175, 0, 3.076, 2.27, red, 0, 0.115, 24);
  b.cylinder(0, 30.729, 0, 0.159, 1.155, ink);
  b.ball(0, 31.284, 0, 0.316, 0.373, 0.316, 0xff7c19, 1);
  b.box(0, 1.452, 4.036, 1.746, 2.98, 0.237, ink);
  b.box(0, 3.081, 4.379, 2.247, 0.188, 1.23, drift);
}

export function coffer(b) {
  const brass = 0xf4b644;
  b.box(0, 0.353, 0, 1.485, 0.665, 0.945, ink);
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      b.box(0, 0.139 + 0.145 * j, s * 0.485, 1.422, 0.134, 0.043, j % 2 ? timber : 0x814626);
      b.box(s * 0.743, 0.139 + 0.145 * j, 0, 0.035, 0.134, 0.932, timber);
    }
    b.box(s * 0.737, 0.366, 0, 0.072, 0.71, 1.03, ink);
    b.cylinder(s * 0.782, 0.428, 0, 0.084, 0.082, brass, 3, 1, 14, 0, pi / 2);
    ring(b, s * 0.83, 0.321, 0, 0.107, 0.023, brass, 0, pi / 2);
    b.box(0, 0.655, s * 0.518, 1.529, 0.061, 0.028, brass);
    b.box(0, 0.587, s * 0.581, 0.237, 0.263, 0.072, brass);
    b.ball(0, 0.622, s * 0.623, 0.035, 0.048, 0.022, ink);
    b.box(0, 0.559, s * 0.614, 0.026, 0.098, 0.034, ink);
    for (const x of [-0.548, 0.548]) {
      b.box(x, 0.372, s * 0.522, 0.122, 0.728, 0.05, ink);
      for (const y of [0.111, 0.34, 0.59]) b.ball(x, y, s * 0.561, 0.023, 0.023, 0.017, brass, 3);
    }
  }
  b.cylinder(0, 0.69, 0, 0.501, 1.526, timber, 0, 1, 20, 0, pi / 2);
  for (const x of [-0.716, -0.55, 0.55, 0.716]) {
    b.cylinder(x, 0.69, 0, 0.518, 0.091, ink, 0, 1, 20, 0, pi / 2);
    ring(b, x, 0.69, 0, 0.516, 0.013, brass, 0, pi / 2);
  }
}

export function fireStation(b) {
  b.box(0, 3.048, 0, 12, 6.332, 8.36, 0xa33423);
  for (const x of [-2.829, 2.829]) {
    b.box(x, 2.366, 4.22, 5.23, 4.794, 0.225, ink);
    b.box(x, 2.282, 4.352, 4.844, 4.548, 0.097, red);
    for (let j = 0; j < 11; j++) b.box(x, 0.303 + 0.393 * j, 4.417, 4.853, 0.027, 0.042, 0x9b2619);
    for (let j = -2; j <= 2; j++) {
      b.box(x + j * 0.916, 2.495, 4.419, 0.838, 0.656, 0.094, white);
      b.box(x + j * 0.916, 2.495, 4.479, 0.731, 0.561, 0.041, ink);
    }
    b.box(x, 0.557, 4.461, 4.853, 0.082, 0.032, white);
  }
  for (const x of [-5.725, 0, 5.725]) {
    b.box(x, 2.568, 4.425, 0.357, 5.036, 0.574, white);
    b.box(x, 1.064, 4.749, 0.371, 2.178, 0.099, ink);
    for (let i = 0; i < 6; i++)
      b.box(x, 0.197 + 0.332 * i, 4.816, 0.373, 0.13, 0.046, 0xffcc39, 0, '', null, 0, 0, 0.338);
    b.box(x, 4.273, 4.783, 0.233, 0.436, 0.129, 0xffeca8, 1);
  }
  for (const s of sides) {
    b.box(s * 5.511, 5.509, 4.316, 0.793, 0.699, 0.312, red);
    b.cylinder(s * 5.522, 5.565, 4.539, 0.217, 0.16, 0xffd59d, 1, 1, 16, pi / 2);
    for (const z of [-2.773, -0.216, 2.334]) {
      b.box(s * 6.026, 3.043, z, 0.09, 2.494, 1.964, ink);
      b.box(s * 6.109, 3.943, z, 0.072, 0.089, 1.974, white);
    }
  }
  b.box(0, 6.287, 0, 12.433, 0.228, 9.537, ink);
  b.box(0, 4.976, 4.399, 12.328, 0.163, 0.723, steel);
  for (const x of [-3.828, 3.828]) b.box(x, 6.709, -1.57, 1.662, 0.782, 1.744, steel);
  b.cylinder(4.931, 7.856, -3.24, 0.062, 3.329, ink);
}

export function buoy(b, color) {
  b.cylinder(0, 0.27, 0, 0.738, 0.409, color, 0, 0.811, 18);
  ring(b, 0, 0.183, 0, 0.686, 0.119, ink, pi / 2);
  b.cylinder(0, 0.929, 0, 0.433, 1.033, color, 0, 0.529, 16);
  b.cylinder(0, 0.968, 0, 0.379, 0.22, white, 0, 0.856, 16);
  b.cylinder(0, 1.503, 0, 0.284, 0.157, ink);
  b.cylinder(0, 1.715, 0, 0.142, 0.281, 0xffea87, 1);
  b.cylinder(0, 1.877, 0, 0.175, 0.079, color);
}

// The passenger counter faces the apron on the south side of the building.
export function ticketKiosk(b) {
  b.box(0, 1.82, 0, 10, 3.6, 5, white);
  b.box(0, 0.43, 0, 10.09, 0.74, 5.07, teal);
  b.box(0, 3.67, 0.86, 11.15, 0.25, 7.56, ink);
  b.box(0, 3.86, 0.86, 11.31, 0.16, 7.74, teal);
  b.box(0, 3.17, 2.56, 5.98, 0.79, 0.29, ink);
  b.box(0, 1.93, 2.53, 5.89, 1.68, 0.16, ink);
  b.box(0, 1.11, 2.79, 6.06, 0.135, 0.85, timber);
  for (let j = -1; j <= 1; j++) {
    b.box(j * 1.9, 1.936, 2.614, 1.81, 1.462, 0.036, 0x45768a);
    b.box(j * 1.9, 1.343, 2.67, 0.83, 0.32, 0.08, ink);
    b.box(j * 1.9, 3.51, 3.71, 1.28, 0.081, 0.18, white, 1);
    b.box(j * 1.9, 1.86, -2.522, 1.77, 1.43, 0.052, ink);
  }
  for (const side of sides) {
    b.cylinder(side * 4.81, 1.84, 4.13, 0.113, 3.57, timber);
    b.box(side * 5.02, 1.88, 0, 0.058, 1.57, 3.4, ink);
    for (let j = 0; j < 8; j++) {
      b.box(side * (3.21 + j * 0.211), 1.788, 2.586, 0.106, 3.48, 0.164, timber);
      b.box(side * 5.13, 1.22 + 0.185 * j, 0, 0.21, 0.079, 3.5, drift);
    }
    // Small aircraft silhouette on the timber fins.
    const x = side * 3.96;
    b.bar([x, 1.89, 2.77], [x, 3.06, 2.77], 0.064, white);
    for (const s of sides) {
      b.bar([x, 2.72, 2.77], [x + s * 0.61, 2.41, 2.77], 0.063, white);
      b.bar([x, 2.11, 2.77], [x + s * 0.218, 1.98, 2.77], 0.044, white);
    }
  }
}

export function windsock(b) {
  b.cylinder(0, 3.04, 0, 0.075, 6.27, steel);
  for (let j = 0; j < 5; j++) {
    b.cylinder(0, 0.714 + j, 0, 0.086, 0.529, red);
    b.surface(
      12,
      1,
      (u, v) => {
        const t = (j + v) / 5,
          r = 0.39 - 0.265 * t;
        return [t * 3.245, 5.608 - 0.737 * t * t + r * cos(2 * pi * u), r * sin(2 * pi * u)];
      },
      j % 2 ? white : red,
    );
  }
  ring(b, 0, 5.608, 0, 0.388, 0.033, steel, 0, pi / 2);
}

export function board(b, color) {
  const accent = color === white ? red : white;
  const hull = (u, v, offset = 0) => {
    const r = sin(pi * v) ** 0.635 + 0.351 * (1 - v) ** 4;
    const a = 2 * pi * u;
    return [(0.362 * r + offset) * sin(a), 3.18 * v, (0.088 * r + offset) * cos(a) + 0.18 * v ** 6];
  };
  b.surface(18, 22, (u, v) => hull(u, v), color);
  for (const from of [0.105, 0.168, 0.727])
    b.surface(18, 2, (u, v) => hull(u, from + v * 0.031, 0.004), accent);
  for (const side of [0, 0.5])
    b.surface(1, 20, (u, v) => hull(side + (u - 0.5) * 0.019, v * 0.987, 0.006), ink);
  b.box(0, 0.017, 0, 0.23, 0.02, 0.045, ink);
  b.shape(rock, 0, 0.307, 0.12, 0.021, 0.189, 0.159, ink, 0, '', -0.64);
}

// All three sites keep the shared 6 m passage between the two collision walls.
export function passage(b, place) {
  if (place === 'grotto') {
    for (let j = -5; j <= 5; j++) {
      for (let i = 0; i <= 8; i++) {
        const a = (i * pi) / 8,
          n = sin(i * 51 + j * 91),
          m = cos(i * 74 - j * 19);
        const x = 4.09 * cos(a),
          y = 2.079 + 3.35 * sin(a),
          z = j * 1.94;
        const rockColor = [0x524e4e, 0x686368, 0x817065, 0x635d53][(i + j + 5) % 4];
        b.shape(
          rock,
          x,
          y,
          z,
          1.68 + 0.37 * n,
          1.63 + 0.218 * m,
          1.94,
          rockColor,
          0,
          '',
          0.3 * n,
          m,
          0.32 * n,
        );
        if (i === 0 || i === 8) b.shape(rock, x, 0.11, z, 1.586, 2.452, 1.91, rockColor, 0, '', 0, m);
        if (i > 1 && i < 7 && n > 0.074) b.cylinder(x, 4.1, z, 0.026, 1.12 + n, rockColor, 0, 19, 6);
      }
      for (const s of sides) {
        const x = 3.093 * s,
          z = j * 2;
        b.shape(rock, x, 0.14, z, 0.827, 0.793, 0.938, 0x4f4945, 0, '', 0.2, j);
        if (j % 3 === 1 || j % 3 === -1)
          for (let k = -1; k <= 1; k++)
            b.shape(
              rock,
              x * 0.847,
              0.52 + 0.17 * (k === 0),
              z + k * 0.24,
              0.117,
              k === 0 ? 0.727 : 0.55,
              0.185,
              k ? 0x26b5a7 : 0x85fff4,
              k === 0 ? 1 : 0,
              '',
              k * 0.45,
              0,
              s * 0.4,
            );
      }
    }
    return;
  }
  const vault = place === 'underpass';
  for (const s of sides) {
    b.box(s * 4, 1.574, 0, 2, 4.65, 22, vault ? 0x76564b : 0x69706d);
    for (let j = -2; j <= 2; j++) {
      const z = j * 5.36;
      b.box(s * 3.095, 1.592, z, 0.404, 4.687, 0.638, vault ? 0xb4936d : ink);
      b.box(s * 2.946, 2.813, z, 0.274, 0.716, 0.231, ink);
      b.box(s * 2.788, 2.841, z, 0.108, 0.54, 0.159, 0xffdc93, 1);
      if (!vault)
        for (let k = 0; k < 6; k++)
          b.box(
            s * 3.111,
            0.195 + k * 0.327,
            z + Math.sign(j) * 0.336,
            0.34,
            0.163,
            0.051,
            0xf8b825,
            0,
            '',
            0,
            0,
            s * 0.42,
          );
    }
    for (const y of [0.72, 1.12])
      b.cylinder(s * 2.848, y, 0, 0.086, 21.835, vault ? 0x814930 : steel, 0, 1, 10, pi / 2);
  }
  if (vault) {
    // A brick-lined arched roof and contrasting stone voussoirs at each portal.
    const arch = (u, r, z) => [r * cos(pi * u), 3.72 + sin(pi * u) * r * 0.51, z];
    for (const r of [3, 5]) b.surface(24, 1, (u, v) => arch(u, r, v * 22 - 11), 0x715147, 0, '', r === 3);
    for (const s of sides) {
      b.surface(24, 1, (u, v) => arch(u, 3 + 2 * v, s * 11), 0x805544, 0, '', s > 0);
      for (let j = 0; j < 17; j++)
        b.surface(
          2,
          1,
          (u, v) => arch((j + u * 0.967) / 17, 2.91 + 0.783 * v, s * 11.036),
          j === 8 ? 0xe6c596 : 0xb4936d,
          0,
          '',
          s > 0,
        );
      for (const k of sides)
        for (let j = 0; j < 7; j++) b.box(k * 3.294, 0.21 + j * 0.556, s * 11, 0.758, 0.518, 0.275, 0xb4936d);
      b.box(s * 0.791, 0.092, 0, 0.089, 0.103, 21.954, 0x533736);
    }
    for (let j = -12; j <= 12; j++) b.box(0, 0.043, j * 0.885, 2.539, 0.095, 0.236, 0x634031);
  } else {
    b.box(0, 4.812, 0, 10, 2.007, 22, 0x737971);
    for (const s of sides) {
      b.box(0, 5.527, s * 10.667, 10.34, 1.122, 1.32, 0x505959);
      b.box(0, 4.48, s * 11, 6.236, 0.977, 0.353, ink);
      for (let j = 0; j < 4; j++) b.box(0, 4.161 + j * 0.212, s * 11.194, 5.954, 0.155, 0.088, 0x8d9994);
      for (const k of sides) {
        b.box(k * 4.146, 2.069, s * 11.076, 1.596, 5.468, 0.394, 0x838983);
        for (let j = 0; j < 9; j++) b.box(k * 4.155, 3.123 + j * 0.118, s * 11.302, 1.115, 0.067, 0.119, ink);
        b.cylinder(k * 2.975, 5.185, s * 11.407, 0.191, 0.16, red, 1, 1, 16, pi / 2);
      }
    }
  }
}
