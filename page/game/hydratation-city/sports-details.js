// Lamps, air inlets, trim and spoilers use the same section profiles as the paint.
import * as T from 'three';
import { trim as pad } from './transport-detail.js';
const { PI, cos, sin, abs, sign, ceil } = Math;
const black = 0x06080c,
  rubber = 0x17191e,
  trim = 0x292c33,
  grey = 0x515666,
  steel = 0xc2ccd4,
  ice = 0xedf6ff,
  red = 0xe50c12,
  lens = 0x650412,
  amber = 0xff8716,
  lit = 1,
  paint = 2,
  metal = 3;
const sides = [-1, 1];
const mix = (a, b, t) => a + (b - a) * t;
const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const blend = (a, b, t) => a.map((x, i) => mix(x, b[i], t));

// Sample a panel along its width. Keep sharp corners at the control lines.
function strip(b, rows, at, c, m, reverse) {
  const xs = [];
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1],
      d = rows[j];
    xs.push(...line(Math.max(1, ceil((d[0] - a[0]) / 0.022)), (t) => blend(a, d, t)).slice(0, -1));
  }
  xs.push(rows.at(-1));
  b.surface(
    xs.length - 1,
    4,
    (u, v, i) => {
      const [x, lo, hi] = xs[i];
      return at(x, mix(lo, hi, v));
    },
    c,
    m,
    '',
    reverse,
  );
}

function tools(b, brake, car, s, color) {
  const { nose, tail, deck, side, wrap, band } = car;
  const front = (z, y, d = 0.015) => [wrap(nose, y, z) + d, y, z * s];
  const rear = (z, y, d = 0.015) => [wrap(tail, y, z) - d, y, z * s];
  const f = (rows, d, c = black, m = 0) => band(b, nose, s, rows, d, c, m);
  const r = (rows, d, c = black, m = 0) => band(b, tail, s, rows, d, c, m);
  const flank = (rows, d, c = black, m = 0) => strip(b, rows, (x, y) => side(x, y, s, d), c, m, s < 0);
  const hood = (rows, d, c = black, m = 0) => strip(b, rows, (z, x) => deck(x, z * s, d), c, m, s < 0);
  const bar = (rows, at, d, w, c, m = 0) =>
    b.tube(
      rows.map(([z, y]) => at(z, y, d)),
      w,
      c,
      m,
      8,
    );
  const ring = (at, z, y, r, d, c, m = paint, thick = 0.008) => {
    // Annular lenses sit flush against the rounded fascia.
    const target = at === rear ? tail : nose;
    b.surface(
      32,
      4,
      (u, v) => {
        const a = 2 * PI * u,
          q = r - thick * cos(PI * v);
        return at(z + q * cos(a), y + q * sin(a), d + 0.006 * sin(PI * v));
      },
      c,
      m,
      '',
      s !== sign(target),
    );
  };
  function disc(at, z, y, size, d, c, m = 0, target = b) {
    target.surface(
      28,
      3,
      (u, v) => {
        const a = u * 2 * PI,
          q = size * v;
        return at(z + q * cos(a), y + q * sin(a), d + 0.005 * (1 - v * v));
      },
      c,
      m,
      '',
      s !== (at === front ? 1 : -1),
    );
  }
  function bulb(z, y, size, d = 0.029) {
    disc(front, z, y, size, d, black, paint);
    ring(front, z, y, size * 0.831, d + 0.005, steel, metal, size * 0.09);
    disc(front, z, y, size * 0.674, d + 0.009, 0x546074, paint);
    disc(front, z, y, size * 0.446, d + 0.016, ice, lit);
  }
  function tailRing(z, y, size, clear = false) {
    disc(rear, z, y, size, 0.031, black, paint);
    disc(rear, z, y, size * 0.912, 0.034, lens, paint);
    ring(rear, z, y, size * 0.696, 0.044, red, lit, size * 0.122);
    disc(rear, z, y, size * 0.466, 0.048, clear ? steel : 0x9c0509, clear ? metal : paint);
    disc(rear, z, y, size * 0.773, 0.056, red, lit, brake);
  }
  function projector(x, z, size) {
    const normal = (l, h, d, c, m) => {
      b.surface(
        24,
        3,
        (u, v) => {
          const a = u * PI * 2,
            q = size * mix(l, h, v);
          return deck(x + q * cos(a) * 1.34, s * (z + q * sin(a)), d + 0.004 * sin(PI * v));
        },
        c,
        m,
        '',
        s < 0,
      );
    };
    normal(0, 1, 0.023, black, paint);
    normal(0.78, 0.944, 0.029, steel, metal);
    normal(0, 0.74, 0.03, 0x3d4a5b, paint);
    normal(0, 0.521, 0.036, ice, lit);
  }
  function pipe(z, y, size) {
    const [x, , q] = rear(z, y, 0.038);
    b.cylinder(x + 0.043, y, q, size, 0.146, steel, metal, 1, 28, 0, PI / 2);
    b.cylinder(x - 0.031, y, q, size * 0.87, 0.008, black, 0, 1, 28, 0, PI / 2);
  }
  return {
    b,
    brake,
    car,
    s,
    color,
    front,
    rear,
    f,
    r,
    flank,
    hood,
    bar,
    bulb,
    disc,
    ring,
    tailRing,
    projector,
    pipe,
  };
}

function lancer(t) {
  const {
    b,
    brake,
    car: { deck, side },
    s,
    color,
    front,
    rear,
    f,
    r,
    flank,
    hood,
    bar,
    bulb,
    disc,
    ring,
  } = t;
  // Split upper grille and the visible intercooler of the Evolution IX.
  f(
    [
      [0, 0.536, 0.685],
      [0.258, 0.536, 0.683],
      [0.324, 0.658, 0.68],
    ],
    0.016,
    black,
  );
  for (let i = 0; i < 4; i++)
    f(
      [
        [0, 0.551 + i * 0.031, 0.559 + i * 0.031],
        [0.241 + i * 0.013, 0.551 + i * 0.031, 0.559 + i * 0.031],
      ],
      0.02,
      trim,
    );
  f(
    [
      [0, 0.176, 0.456],
      [0.396, 0.18, 0.451],
      [0.455, 0.221, 0.416],
    ],
    0.014,
    rubber,
  );
  f(
    [
      [0, 0.198, 0.427],
      [0.372, 0.201, 0.427],
      [0.418, 0.24, 0.399],
    ],
    0.024,
    black,
  );
  for (let j = 0; j < 9; j++) {
    const y = 0.229 + j * 0.019;
    f(
      [
        [0, y, y + 0.009],
        [0.367, y, y + 0.009],
      ],
      0.029,
      j % 2 ? grey : 0x7e8589,
      metal,
    );
  }
  for (const z of [0.078, 0.236, 0.36])
    bar(
      [
        [z, 0.223],
        [z, 0.395],
      ],
      front,
      0.032,
      0.006,
      rubber,
    );
  f(
    [
      [0.47, 0.196, 0.377],
      [0.547, 0.21, 0.399],
      [0.727, 0.241, 0.408],
      [0.782, 0.313, 0.405],
    ],
    0.022,
    black,
  );
  f(
    [
      [0.5, 0.246, 0.345],
      [0.612, 0.251, 0.363],
      [0.731, 0.287, 0.373],
    ],
    0.026,
    trim,
  );
  for (const [z, y, a] of [
    [0.522, 0.455, 0.042],
    [0.67, 0.309, 0.058],
  ]) {
    disc(front, z, y, a + 0.009, 0.029, black);
    ring(front, z, y, a, 0.036, trim, paint, 0.006);
  }
  bulb(0.67, 0.309, 0.05, 0.04);
  // Hood louvres flow into the crease above the front wheel.
  hood(
    [
      [0.009, 1.34, 1.746],
      [0.285, 1.312, 1.697],
      [0.345, 1.345, 1.649],
    ],
    0.009,
    rubber,
  );
  for (let j = 0; j < 5; j++) {
    const x = 1.352 + j * 0.072;
    b.tube(
      line(7, (u) => deck(x - 0.038 * u * u, s * (0.019 + 0.289 * u), 0.018)),
      0.015,
      trim,
      paint,
      8,
    );
  }
  hood(
    [
      [0.394, 1.401, 1.635],
      [0.489, 1.397, 1.581],
      [0.505, 1.416, 1.541],
    ],
    0.009,
    black,
  );
  b.tube(
    line(10, (u) => deck(1.419 + 0.186 * u, s * (0.501 - 0.08 * u), 0.018)),
    0.011,
    color,
    paint,
  );
  // Two circular projectors in a smoked, tapered housing.
  f(
    [
      [0.27, 0.661, 0.681],
      [0.345, 0.527, 0.69],
      [0.626, 0.529, 0.701],
      [0.737, 0.568, 0.686],
      [0.795, 0.596, 0.674],
    ],
    0.021,
    black,
    paint,
  );
  f(
    [
      [0.325, 0.632, 0.663],
      [0.374, 0.55, 0.674],
      [0.584, 0.548, 0.685],
      [0.73, 0.6, 0.671],
    ],
    0.026,
    0x303541,
    paint,
  );
  bar(
    [
      [0.296, 0.682],
      [0.568, 0.689],
      [0.704, 0.68],
      [0.76, 0.659],
    ],
    front,
    0.034,
    0.007,
    steel,
    metal,
  );
  bulb(0.416, 0.615, 0.058);
  bulb(0.568, 0.614, 0.067);
  f(
    [
      [0.654, 0.577, 0.629],
      [0.708, 0.591, 0.665],
      [0.744, 0.634, 0.659],
    ],
    0.034,
    amber,
    paint,
  );
  hood(
    [
      [0.419, 2.267, 2.276],
      [0.59, 2.253, 2.276],
      [0.734, 2.23, 2.276],
    ],
    0.006,
    black,
    paint,
  );
  flank(
    [
      [2.01, 0.692, 0.701],
      [2.122, 0.611, 0.697],
      [2.239, 0.578, 0.681],
      [2.276, 0.586, 0.673],
    ],
    0.01,
    black,
    paint,
  );
  flank(
    [
      [2.073, 0.674, 0.682],
      [2.183, 0.621, 0.675],
      [2.265, 0.609, 0.66],
    ],
    0.014,
    0x4b515c,
    paint,
  );
  flank(
    [
      [2.188, 0.622, 0.65],
      [2.27, 0.61, 0.659],
    ],
    0.019,
    amber,
    paint,
  );
  flank(
    [
      [0.782, 0.714, 0.737],
      [0.876, 0.709, 0.736],
    ],
    0.004,
    amber,
    paint,
  );
  // Three round elements in the triangular clear tail lamp.
  r(
    [
      [0.278, 0.863, 0.866],
      [0.435, 0.742, 0.906],
      [0.651, 0.635, 0.932],
      [0.797, 0.706, 0.924],
    ],
    0.017,
    black,
    paint,
  );
  r(
    [
      [0.33, 0.858, 0.869],
      [0.529, 0.717, 0.902],
      [0.772, 0.698, 0.907],
    ],
    0.023,
    0x49505c,
    paint,
  );
  for (const [z, y, size, c] of [
    [0.494, 0.839, 0.05, steel],
    [0.642, 0.816, 0.079, red],
    [0.743, 0.759, 0.048, lens],
  ]) {
    disc(rear, z, y, size, 0.031, c, c === red ? lit : paint);
    ring(rear, z, y, size, 0.039, steel, metal, 0.004);
    if (c === red) disc(rear, z, y, size, 0.048, red, lit, brake);
  }
  flank(
    [
      [-2.193, 0.682, 0.908],
      [-2.083, 0.73, 0.902],
      [-1.902, 0.858, 0.875],
    ],
    0.006,
    lens,
    paint,
  );
  r(
    [
      [0, 0.143, 0.337],
      [0.55, 0.152, 0.31],
      [0.764, 0.212, 0.252],
    ],
    0.018,
    trim,
  );
  r(
    [
      [0, 0.169, 0.279],
      [0.409, 0.169, 0.258],
      [0.501, 0.18, 0.248],
    ],
    0.025,
    black,
  );
  if (s === 1) t.pipe(0.553, 0.226, 0.069);
  b.tube(
    line(13, (u) => side(-0.815 + 1.627 * u, 0.281, s, 0.009)),
    0.011,
    color,
    paint,
  );
}

function supra(t) {
  const {
    b,
    car: { deck, side },
    f,
    r,
    front,
    rear,
    hood,
    flank,
    bar,
    tailRing,
    s,
    projector,
  } = t;
  // A80: separate corner ducts, long oval mouth and three lenses per side.
  f(
    [
      [0, 0.195, 0.419],
      [0.382, 0.198, 0.403],
      [0.43, 0.225, 0.394],
      [0.464, 0.314, 0.366],
    ],
    0.014,
    trim,
  );
  f(
    [
      [0, 0.211, 0.402],
      [0.379, 0.218, 0.388],
      [0.411, 0.244, 0.369],
      [0.442, 0.315, 0.346],
    ],
    0.021,
    black,
  );
  for (let j = 0; j < 4; j++) {
    const h = 0.244 + j * 0.036;
    f(
      [
        [0, h, h + 0.008],
        [0.392, h + 0.006, h + 0.015],
      ],
      0.028,
      trim,
    );
  }
  for (const z of [0.183, 0.341])
    bar(
      [
        [z, 0.228],
        [z, 0.378],
      ],
      front,
      0.032,
      0.005,
      trim,
    );
  f(
    [
      [0.511, 0.298, 0.337],
      [0.554, 0.223, 0.373],
      [0.697, 0.248, 0.363],
      [0.737, 0.309, 0.334],
    ],
    0.014,
    black,
  );
  f(
    [
      [0.559, 0.249, 0.268],
      [0.674, 0.263, 0.277],
    ],
    0.019,
    grey,
  );
  f(
    [
      [0.489, 0.435, 0.456],
      [0.555, 0.413, 0.463],
      [0.696, 0.414, 0.454],
      [0.739, 0.441, 0.447],
    ],
    0.019,
    steel,
    metal,
  );
  f(
    [
      [0.624, 0.419, 0.454],
      [0.715, 0.427, 0.447],
    ],
    0.026,
    amber,
    paint,
  );
  hood(
    [
      [0.308, 2.139, 2.158],
      [0.355, 2.064, 2.191],
      [0.477, 1.964, 2.196],
      [0.636, 1.873, 2.176],
      [0.716, 1.89, 2.1],
      [0.737, 1.943, 2.03],
    ],
    0.011,
    black,
    paint,
  );
  hood(
    [
      [0.34, 2.125, 2.146],
      [0.471, 1.995, 2.167],
      [0.627, 1.9, 2.142],
      [0.717, 1.947, 2.063],
    ],
    0.017,
    0x273344,
    paint,
  );
  projector(2.108, 0.406, 0.046);
  projector(2.064, 0.524, 0.061);
  projector(1.993, 0.653, 0.065);
  b.tube(
    line(14, (u) => deck(2.178 - 0.036 * u * u, s * (0.365 + 0.308 * u), 0.022)),
    0.006,
    steel,
    metal,
  );
  // Crescent intake in the rear quarter and the inset handle.
  flank(
    [
      [-0.939, 0.338, 0.428],
      [-0.842, 0.296, 0.517],
      [-0.742, 0.303, 0.508],
      [-0.605, 0.367, 0.447],
      [-0.598, 0.397, 0.41],
    ],
    0.009,
    trim,
  );
  flank(
    [
      [-0.891, 0.349, 0.449],
      [-0.829, 0.325, 0.496],
      [-0.681, 0.366, 0.455],
      [-0.63, 0.39, 0.417],
    ],
    0.014,
    black,
  );
  b.tube(
    [side(-0.91, 0.348, s, 0.015), side(-0.754, 0.343, s, 0.02), side(-0.598, 0.404, s, 0.015)],
    0.011,
    rubber,
  );
  r(
    [
      [0.251, 0.66, 0.714],
      [0.298, 0.58, 0.765],
      [0.395, 0.559, 0.779],
      [0.681, 0.574, 0.763],
      [0.76, 0.628, 0.718],
      [0.787, 0.666, 0.702],
    ],
    0.017,
    black,
    paint,
  );
  r(
    [
      [0.265, 0.665, 0.695],
      [0.313, 0.598, 0.753],
      [0.517, 0.581, 0.766],
      [0.694, 0.598, 0.748],
      [0.764, 0.667, 0.704],
    ],
    0.022,
    0x36151d,
    paint,
  );
  for (const [z, y, size, clear] of [
    [0.338, 0.676, 0.057, true],
    [0.463, 0.678, 0.074, false],
    [0.61, 0.682, 0.072, false],
    [0.719, 0.684, 0.041, true],
  ])
    tailRing(z, y, size, clear);
  bar(
    [
      [0, 0.541],
      [0.296, 0.542],
      [0.463, 0.549],
      [0.705, 0.568],
    ],
    rear,
    0.006,
    0.004,
    trim,
  );
  r(
    [
      [0, 0.154, 0.235],
      [0.563, 0.158, 0.247],
      [0.717, 0.199, 0.222],
    ],
    0.015,
    rubber,
  );
  if (s === 1) t.pipe(0.578, 0.216, 0.076);
}

function gtr(t) {
  const {
    b,
    f,
    r,
    rear,
    s,
    bar,
    hood,
    flank,
    tailRing,
    pipe,
    projector,
    car: { side, deck, station },
  } = t;
  // R35. The upper V sweeps past the badge to the outer hood crease.
  f(
    [
      [0, 0.161, 0.648],
      [0.343, 0.163, 0.656],
      [0.421, 0.212, 0.678],
      [0.554, 0.615, 0.686],
    ],
    0.018,
    black,
    paint,
  );
  f(
    [
      [0, 0.427, 0.615],
      [0.31, 0.424, 0.619],
      [0.413, 0.55, 0.624],
      [0.467, 0.607, 0.639],
    ],
    0.026,
    trim,
  );
  for (let j = 0; j < 6; j++) {
    const y = 0.446 + j * 0.029;
    f(
      [
        [0, y, y + 0.016],
        [0.316 + 0.017 * j, y + 0.009, y + 0.024],
      ],
      0.033,
      black,
    );
  }
  f(
    [
      [0.223, 0.42, 0.449],
      [0.306, 0.423, 0.45],
      [0.361, 0.469, 0.526],
      [0.45, 0.626, 0.667],
      [0.498, 0.656, 0.669],
    ],
    0.044,
    steel,
    metal,
  );
  f(
    [
      [0, 0.203, 0.364],
      [0.35, 0.208, 0.368],
      [0.396, 0.336, 0.366],
    ],
    0.025,
    trim,
  );
  for (let j = 0; j < 4; j++) {
    const y = 0.212 + j * 0.038;
    f(
      [
        [0, y, y + 0.021],
        [0.341 + j * 0.009, y, y + 0.021],
      ],
      0.036,
      black,
    );
  }
  f(
    [
      [0, 0.365, 0.422],
      [0.408, 0.357, 0.426],
      [0.464, 0.381, 0.404],
    ],
    0.051,
    0x14171c,
    paint,
  );
  f(
    [
      [0.469, 0.232, 0.28],
      [0.52, 0.192, 0.395],
      [0.72, 0.207, 0.402],
      [0.816, 0.301, 0.471],
    ],
    0.017,
    black,
    paint,
  );
  f(
    [
      [0.557, 0.303, 0.346],
      [0.746, 0.324, 0.381],
      [0.784, 0.383, 0.403],
    ],
    0.027,
    trim,
  );
  f(
    [
      [0.561, 0.322, 0.341],
      [0.707, 0.348, 0.37],
      [0.794, 0.392, 0.415],
    ],
    0.04,
    ice,
    lit,
  );
  f(
    [
      [0.497, 0.225, 0.257],
      [0.709, 0.229, 0.277],
      [0.769, 0.275, 0.295],
    ],
    0.031,
    grey,
    paint,
  );
  // Swept headlamps and lightning-shaped daytime light guides.
  hood(
    [
      [0.445, 2.309, 2.322],
      [0.526, 2.198, 2.331],
      [0.735, 1.807, 2.314],
      [0.787, 1.776, 2.244],
      [0.818, 1.82, 2.14],
    ],
    0.01,
    black,
    paint,
  );
  hood(
    [
      [0.488, 2.302, 2.319],
      [0.716, 1.903, 2.291],
      [0.776, 1.836, 2.176],
    ],
    0.015,
    0x273343,
    paint,
  );
  projector(2.21, 0.608, 0.048);
  projector(2.115, 0.714, 0.055);
  const guide = [
    [0.496, 2.299],
    [0.596, 2.236],
    [0.666, 2.253],
    [0.71, 2.201],
    [0.779, 1.874],
  ];
  b.tube(
    guide.map(([z, x]) => deck(x, s * z, 0.031)),
    0.012,
    ice,
    lit,
    8,
  );
  for (let j = 0; j < 3; j++) {
    const x = 2.173 - 0.063 * j;
    b.bar(deck(x, s * 0.716, 0.026), deck(x - 0.047, s * 0.778, 0.026), 0.008, steel, metal);
  }
  // Follow the rolled shoulder between the horizontal and vertical lenses.
  b.surface(
    24,
    6,
    (u, v) => {
      const x = mix(1.784, 2.236, u),
        h = station(x)[1];
      if (v <= 0.5) return blend(deck(x, (0.777 - 0.011 * u) * s, 0.012), side(x, h + 0.012, s, 0.01), 2 * v);
      return side(x, h - (v - 0.5) * 0.078 * sin(PI * u), s, 0.012);
    },
    black,
    paint,
    '',
    s > 0,
  );
  flank(
    [
      [1.784, 0.82, 0.82],
      [1.962, 0.751, 0.808],
      [2.136, 0.698, 0.742],
      [2.236, 0.674, 0.683],
    ],
    0.009,
    black,
    paint,
  );
  flank(
    [
      [1.845, 0.802, 0.81],
      [1.949, 0.773, 0.788],
      [2.076, 0.731, 0.752],
    ],
    0.016,
    steel,
    metal,
  );
  hood(
    [
      [0.236, 1.324, 1.366],
      [0.271, 1.275, 1.617],
      [0.346, 1.269, 1.478],
      [0.357, 1.29, 1.317],
    ],
    0.01,
    black,
  );
  b.bar(deck(1.289, 0.259 * s, 0.019), deck(1.274, 0.343 * s, 0.019), 0.01, grey, metal);
  flank(
    [
      [0.733, 0.706, 0.715],
      [0.82, 0.488, 0.72],
      [0.913, 0.35, 0.744],
      [0.972, 0.718, 0.769],
    ],
    0.008,
    black,
    paint,
  );
  b.tube(
    [side(0.75, 0.718, s, 0.021), side(0.976, 0.754, s, 0.018), side(0.91, 0.393, s, 0.022)],
    0.015,
    steel,
    metal,
  );
  flank(
    [
      [-0.97, 0.149, 0.231],
      [-0.873, 0.163, 0.278],
      [0.744, 0.161, 0.226],
      [0.967, 0.191, 0.336],
    ],
    0.016,
    rubber,
  );
  // Two different diameter rings on each side, and four titanium tips.
  tailRing(0.446, 0.779, 0.101);
  tailRing(0.699, 0.781, 0.132);
  r(
    [
      [0, 0.142, 0.409],
      [0.454, 0.151, 0.427],
      [0.767, 0.154, 0.461],
      [0.872, 0.269, 0.463],
    ],
    0.023,
    rubber,
  );
  r(
    [
      [0.379, 0.228, 0.359],
      [0.46, 0.179, 0.409],
      [0.728, 0.173, 0.429],
      [0.819, 0.256, 0.329],
    ],
    0.038,
    black,
  );
  for (const z of [0.506, 0.677]) pipe(z, 0.294, 0.079);
  r(
    [
      [0.393, 0.428, 0.455],
      [0.72, 0.469, 0.497],
      [0.824, 0.49, 0.509],
    ],
    0.034,
    lens,
    paint,
  );
  for (const z of [0.176, 0.308]) pad(b, -2.287, 0.195, s * z, 0.284, 0.129, 0.016, black);
  bar(
    [
      [0, 0.978],
      [0.514, 0.981],
      [0.793, 0.952],
    ],
    rear,
    0.013,
    0.006,
    trim,
  );
}

function rx7(t) {
  const {
    b,
    car: { side },
    s,
    rear,
    f,
    r,
    flank,
    bar,
    bulb,
    tailRing,
    pipe,
  } = t;
  // FD: a rounded central opening between two deep brake ducts.
  f(
    [
      [0, 0.176, 0.401],
      [0.265, 0.179, 0.398],
      [0.38, 0.2, 0.365],
      [0.399, 0.251, 0.326],
    ],
    0.019,
    rubber,
  );
  f(
    [
      [0, 0.19, 0.383],
      [0.289, 0.197, 0.374],
      [0.354, 0.217, 0.35],
      [0.38, 0.263, 0.306],
    ],
    0.026,
    black,
  );
  for (let j = 0; j < 3; j++) {
    const y = 0.221 + j * 0.052;
    f(
      [
        [0, y, y + 0.008],
        [0.338, y + 0.005, y + 0.012],
      ],
      0.031,
      trim,
    );
  }
  f(
    [
      [0.464, 0.201, 0.333],
      [0.52, 0.192, 0.36],
      [0.63, 0.223, 0.366],
      [0.725, 0.255, 0.335],
    ],
    0.015,
    rubber,
  );
  f(
    [
      [0.483, 0.222, 0.298],
      [0.521, 0.201, 0.331],
      [0.673, 0.248, 0.337],
      [0.701, 0.271, 0.322],
    ],
    0.022,
    black,
  );
  bulb(0.559, 0.274, 0.051);
  // The parking lights stay visible with the main lamps folded down.
  f(
    [
      [0.378, 0.404, 0.416],
      [0.456, 0.375, 0.444],
      [0.631, 0.369, 0.45],
      [0.751, 0.395, 0.432],
    ],
    0.023,
    black,
    paint,
  );
  f(
    [
      [0.415, 0.404, 0.417],
      [0.499, 0.39, 0.434],
      [0.644, 0.386, 0.441],
    ],
    0.03,
    steel,
    metal,
  );
  f(
    [
      [0.47, 0.399, 0.418],
      [0.58, 0.398, 0.429],
    ],
    0.033,
    ice,
    lit,
  );
  f(
    [
      [0.634, 0.386, 0.439],
      [0.734, 0.403, 0.426],
    ],
    0.032,
    amber,
    paint,
  );
  flank(
    [
      [1.844, 0.492, 0.501],
      [1.998, 0.411, 0.48],
      [2.077, 0.396, 0.433],
    ],
    0.008,
    black,
    paint,
  );
  flank(
    [
      [0.538, 0.334, 0.348],
      [0.61, 0.32, 0.486],
      [0.754, 0.346, 0.599],
      [0.821, 0.548, 0.663],
    ],
    0.009,
    black,
    paint,
  );
  b.tube(
    [side(0.581, 0.344, s, 0.014), side(0.687, 0.369, s, 0.016), side(0.802, 0.578, s, 0.019)],
    0.008,
    rubber,
  );
  // The lights wrap around the glass hatch in a single smoked panel.
  r(
    [
      [0, 0.568, 0.749],
      [0.262, 0.554, 0.758],
      [0.536, 0.537, 0.774],
      [0.719, 0.548, 0.749],
      [0.798, 0.619, 0.699],
    ],
    0.018,
    0x100f18,
    paint,
  );
  r(
    [
      [0, 0.706, 0.722],
      [0.323, 0.709, 0.729],
    ],
    0.025,
    lens,
    paint,
  );
  for (const z of [0.424, 0.62]) tailRing(z, 0.654, 0.093);
  r(
    [
      [0.711, 0.63, 0.702],
      [0.789, 0.657, 0.695],
    ],
    0.033,
    amber,
    paint,
  );
  flank(
    [
      [-2.168, 0.587, 0.72],
      [-2.071, 0.607, 0.782],
      [-1.892, 0.717, 0.737],
    ],
    0.011,
    black,
    paint,
  );
  flank(
    [
      [-2.146, 0.638, 0.686],
      [-1.989, 0.712, 0.727],
    ],
    0.016,
    lens,
    paint,
  );
  bar(
    [
      [0, 0.512],
      [0.378, 0.507],
      [0.677, 0.516],
    ],
    rear,
    0.009,
    0.004,
    rubber,
  );
  r(
    [
      [0, 0.146, 0.232],
      [0.562, 0.149, 0.262],
      [0.679, 0.204, 0.239],
    ],
    0.02,
    rubber,
  );
  if (s > 0) pipe(0.487, 0.214, 0.068);
}

function spoiler(b, brake, car, color, tuned) {
  const evo = car.type === 'lancer',
    a80 = car.type === 'supra',
    r35 = car.type === 'gtr';
  const [x, y, span, chord] = car.wing;
  const top = y + (tuned ? 0.082 : 0);
  const foil = tuned || evo ? rubber : color;
  // Loft a closed airfoil along the span. On the A80 the blade rolls
  // all the way around to form the feet on the rear quarters.
  b.surface(
    54,
    16,
    (u, v) => {
      const q = 2 * u - 1,
        a = 2 * PI * v;
      const r = (0.5 * chord + (tuned ? 0.038 : 0)) * cos(a);
      const h = 0.029 * sin(a) * (1 + 0.34 * cos(a)) - 0.19 * r;
      if (a80) {
        const theta = (q * PI) / 2,
          c = Math.max(0, cos(theta));
        const tilt = Math.atan2(0.56 * (top - 0.837) * sin(theta), span * c ** 1.44);
        return [
          x + 0.106 * q ** 4 + r,
          0.837 + (top - 0.837) * c ** 0.56 + h * cos(tilt),
          span * sin(theta) + h * sin(tilt),
        ];
      }
      return [
        x + r + (evo ? 0.03 : 0.113) * q * q,
        top + h + (evo ? 0 : r35 ? -0.039 : 0.033) * q * q,
        q * span,
      ];
    },
    foil,
    paint,
    '',
    true,
  );
  for (const s of sides) {
    if (a80) continue;
    const w = evo ? 0.708 : r35 ? 0.444 : 0.624;
    const base = car.deck(x + 0.118, w)[1] - 0.035;
    const px = x + (evo ? 0.035 : r35 ? 0.046 : 0.09);
    const rise = top - base + (evo ? 0.076 : r35 ? -0.017 : 0.051);
    const post = (u, v) => {
      const a = 2 * PI * u;
      return [
        px + (1 - v) * (evo ? 0.116 : 0.044) + (0.175 - 0.064 * v) * cos(a),
        base + rise * v,
        s * (w + (0.028 + 0.017 * (1 - v)) * sin(a) + 0.012 * v),
      ];
    };
    b.surface(20, 6, post, color, paint, '', s > 0);
    b.surface(
      20,
      1,
      (u, v) => blend(post(u, 1), [px, base + rise + 0.009, s * (w + 0.012)], v),
      color,
      paint,
      '',
      s > 0,
    );
    if (r35) pad(b, x + 0.117, top - 0.063, s * 0.786, 0.227, 0.087, 0.069, color, paint, -0.15);
    if (!r35 && !evo) pad(b, x + 0.095, top + 0.024, s * 0.694, 0.219, 0.069, 0.061, color, paint, -0.16);
  }
  const lightX = x - chord * 0.5 - (tuned ? 0.038 : 0);
  pad(b, lightX, top + 0.016, 0, 0.016, 0.023, 0.382, lens, paint);
  pad(brake, lightX - 0.005, top + 0.016, 0, 0.017, 0.019, 0.371, red, lit);
}

function sideTrim({ b, car, s, color }) {
  const { side, deck, windows, axle, arch, rails, nose, station } = car;
  const evo = car.type === 'lancer',
    r35 = car.type === 'gtr',
    fd = car.type === 'rx7';
  const seam = (points) => {
    const path = [];
    for (let i = 1; i < points.length; i++)
      path.push(
        ...line(7, (u) => {
          const [x, y] = blend(points[i - 1], points[i], u);
          return side(x, y, s, 0.004);
        }).slice(i === 1 ? 0 : 1),
      );
    b.tube(path, 0.0036, trim);
  };
  const start = evo ? -1.014 : windows[4][0],
    end = fd ? 0.6 : r35 ? 0.718 : evo ? 0.836 : 0.728;
  seam([
    [start, station(start)[1]],
    [start + 0.017, 0.674],
    [evo ? -0.803 : start + 0.024, 0.326],
    [evo ? -0.738 : start + 0.096, 0.274],
    [0.526, 0.274],
    [end - 0.055, 0.301],
    [end, 0.455],
    [end, station(end)[1]],
  ]);
  if (evo)
    seam([
      [-0.163, 0.94],
      [-0.141, 0.682],
      [-0.171, 0.274],
    ]);
  if (fd) {
    const [x, y, z] = side(-0.639, 0.77, s, 0.022);
    b.bar([x, y, z], [x - 0.049, y + 0.146, z - 0.066 * s], 0.025, black, paint);
  } else
    for (const x of evo ? [-0.817, 0.009] : [start + 0.164]) {
      const [a, h, z] = side(x, station(x)[1] - 0.123, s, 0.009);
      b.ball(a, h, z, 0.093, 0.028, 0.015, rubber);
      pad(b, a, h + 0.008, z + 0.013 * s, 0.151, 0.024, 0.026, r35 ? steel : color, r35 ? metal : paint);
    }
  const span = axle - arch - 0.005;
  const skirt = [
    [0.143, -0.018],
    [0.143, 0.076],
    [0.169, 0.077],
    [0.206, 0.051],
    [0.231, -0.005],
  ];
  b.surface(
    24,
    4,
    (u, v, i, j) => {
      const x = span * (2 * u - 1),
        [y, d] = skirt[j];
      return side(x, y + 0.025 * abs(2 * u - 1) ** 5, s, d);
    },
    r35 ? rubber : color,
    paint,
    '',
    s < 0,
  );
  b.tube(
    line(26, (u) =>
      deck(
        mix(rails[8][0] + 0.035, nose - (fd ? 0.085 : r35 ? 0.047 : evo ? 0.009 : 0.113), u),
        s * mix(fd ? 0.353 : 0.691, fd ? 0.244 : r35 ? 0.443 : 0.297, u ** 1.5),
        0.005,
      ),
    ),
    0.0036,
    trim,
  );
}

export function detailing(b, brake, car, color, tag, tuned) {
  const { type, nose, tail, wrap, deck, station } = car;
  const evo = type === 'lancer',
    r35 = type === 'gtr',
    fd = type === 'rx7';
  for (const s of sides) {
    const t = tools(b, brake, car, s, color);
    ({ lancer, supra, gtr, rx7 })[type](t);
    sideTrim(t);
    // Shut lines follow the bumper round to the wheel wells.
    const joint = evo ? 0.464 : r35 ? 0.487 : fd ? 0.505 : 0.543;
    t.bar(
      [
        [0, joint],
        [0.31, joint],
        [0.581, joint + 0.013],
        [station(tail)[0] - 0.007, joint + 0.035],
      ],
      t.rear,
      0.007,
      0.004,
      trim,
    );
    const aft = -car.axle - car.arch;
    b.tube(
      line(22, (u) => car.side(mix(tail, aft, u), joint + 0.035 + 0.025 * u, s, 0.005)),
      0.0038,
      trim,
    );
    if (evo) {
      t.r(
        [
          [0, 0.49, 0.655],
          [0.203, 0.491, 0.655],
          [0.244, 0.529, 0.644],
        ],
        0.009,
        0x9aa0ab,
        paint,
      );
      t.bar(
        [
          [0.255, 0.466],
          [0.266, 0.531],
          [0.35, 0.69],
          [0.534, 0.735],
        ],
        t.rear,
        0.009,
        0.004,
        trim,
      );
      t.r(
        [
          [0.53, 0.385, 0.41],
          [0.718, 0.398, 0.432],
        ],
        0.01,
        lens,
        paint,
      );
      t.flank(
        [
          [-2.196, 0.398, 0.432],
          [-2.076, 0.421, 0.439],
        ],
        0.01,
        lens,
        paint,
      );
    }
    if (s === 1) {
      const x = -car.axle - 0.272,
        y = car.station(x)[1] - 0.142;
      b.tube(
        line(32, (u) => car.side(x + 0.072 * cos(u * 2 * PI), y + 0.072 * sin(u * 2 * PI), s, 0.005)),
        0.0036,
        trim,
      );
    }
  }
  spoiler(b, brake, car, color, tuned);
  for (const end of [nose, tail]) {
    const dir = sign(end),
      front = dir > 0;
    const h = front ? (r35 ? 0.386 : 0.318) : r35 ? 0.549 : evo ? 0.571 : fd ? 0.409 : 0.446;
    const x = wrap(end, h, 0) + dir * (r35 ? 0.071 : 0.054);
    pad(b, x - dir * 0.016, h, 0, 0.068, 0.169, 0.358, rubber);
    b.face(x + dir * 0.021, h, 0, 0.336, 0.148, tag, ice, lit, 0, (dir * PI) / 2);
    const width = station(end)[0] - 0.068;
    const lip = [
      [0.139, -0.077],
      [0.139, 0.029],
      [0.163, 0.031],
      [0.189, 0.013],
      [0.203, -0.017],
    ];
    b.surface(
      56,
      4,
      (u, v, i, j) => {
        const z = (2 * u - 1) * width,
          [y, d] = lip[j];
        const corner = Math.max(0, (abs(z) / width - 0.79) / 0.21) ** 2;
        return [wrap(end, y, z) + dir * (d - 0.083 * corner), y + 0.035 * corner, z];
      },
      front && !r35 && !evo ? color : rubber,
      paint,
      '',
      front,
    );
  }
  if (evo || r35) {
    const y = evo ? 0.607 : 0.536;
    b.face(wrap(nose, y, 0) + 0.043, y, 0, 0.124, 0.112, car.badge, ice, lit, 0, PI / 2);
  } else b.face(...deck(nose - 0.081, 0, 0.013), 0.089, 0.056, car.badge, ice, lit, -0.94, PI / 2);
  const h = evo ? 0.877 : r35 ? 0.803 : fd ? 0.643 : 0.713,
    z = r35 ? 0.231 : 0;
  b.face(wrap(tail, h, z) - 0.043, h, z, 0.096, 0.079, car.badge, ice, lit, 0, -PI / 2);
  const y = evo ? 0.779 : r35 ? 0.816 : fd ? 0.586 : 0.61;
  b.face(
    wrap(tail, y, 0) - 0.034,
    y,
    0,
    evo ? 0.352 : 0.177,
    evo ? 0.064 : 0.043,
    'unit-road-' + type,
    evo ? trim : ice,
    lit,
    0,
    -PI / 2,
  );
}

// Paired FD headlamps pivot together. Sample the lids on the curved hood,
// then place the optics in the open position relative to that same hinge.
export function headlampPods(root, Batch, color, car) {
  const b = new Batch('lacquer'),
    hinge = 1.535,
    h = 0.67,
    angle = 0.707;
  for (const s of sides) {
    const lid = (u, v) => {
      const [x, y, z] = car.deck(hinge + 0.296 * u, s * (0.392 + 0.304 * v - 0.008 * u), 0.009);
      return [x - hinge, y - h, z];
    };
    b.surface(10, 10, lid, color, paint, '', s > 0);
    for (const k of [0, 1]) {
      b.tube(
        line(10, (u) => lid(u, k)),
        0.004,
        trim,
      );
      b.tube(
        line(10, (v) => lid(k, v)),
        0.004,
        trim,
      );
      b.surface(
        10,
        1,
        (u, v) => {
          const [x, y, z] = lid(u, k);
          return [x - 0.107 * u * v, y - 0.137 * u * v, z];
        },
        rubber,
        0,
        '',
        (k === 1) === s > 0,
      );
    }
    const light = (x, y, w, height, depth, c, m) =>
      pad(
        b,
        cos(angle) * x + sin(angle) * y,
        -sin(angle) * x + cos(angle) * y,
        0.538 * s,
        w,
        height,
        depth,
        c,
        m,
        -angle,
      );
    light(0.217, 0.006, 0.086, 0.159, 0.296, black, 0);
    light(0.256, 0.003, 0.021, 0.118, 0.254, steel, metal);
    light(0.268, 0.003, 0.012, 0.093, 0.232, 0xfffbe7, lit);
  }
  const lights = b.build(root, hinge, h, 0);
  root.userData.lampHinge = lights;
  let t;
  return (on, dt) => {
    t = t == null ? Number(!!on) : T.MathUtils.clamp(t + (on ? 1 : -1) * dt * 2.75, 0, 1);
    lights.rotation.z = angle * t * t * (3 - 2 * t);
  };
}
