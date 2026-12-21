// Refreshed Model 3. Local +X is forward and +Z is the driver's side.
// Both variants share their hard points, passenger cell and door panels.
import * as T from 'three';
import { bodyPanels } from './body-panels.js';
const { PI, abs, sin, cos, min, max } = Math;
const sides = [-1, 1],
  nose = 2.356,
  tail = -2.365,
  axle = 1.415,
  wheelRadius = 0.34,
  arch = 0.376;
const paint = 2,
  metal = 3,
  lit = 1;
const black = 0x080b11,
  trim = 0x171b21,
  grey = 0x3c434c,
  steel = 0xa4acb5,
  ice = 0xe8f7ff;
const mix = (a, b, t) => a + (b - a) * t;
const sat = (t) => max(0, min(1, t));
const points = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const smooth = (t) => sat(t) ** 2 * (3 - 2 * sat(t));

// Stations along the body: x, half-width, shoulder and bonnet/boot height.
// The nose rolls under the lights and the rear has a small upturned lip.
const stations = [
  [tail, 0.918, 0.951, 1.011],
  [-2.29, 0.937, 0.984, 1.027],
  [-2.14, 0.949, 1.001, 1.032],
  [-1.93, 0.954, 1.019, 1.044],
  [-1.66, 0.966, 1.037, 1.05],
  [-axle, 0.97, 1.043, 1.038],
  [-1.12, 0.961, 1.029, 1.016],
  [-0.782, 0.945, 1.005, 0.993],
  [-0.357, 0.93, 0.98, 0.965],
  [0.12, 0.927, 0.948, 0.931],
  [0.547, 0.932, 0.921, 0.901],
  [0.828, 0.941, 0.915, 0.88],
  [1.087, 0.948, 0.91, 0.862],
  [1.297, 0.955, 0.895, 0.843],
  [axle, 0.957, 0.887, 0.832],
  [1.639, 0.956, 0.864, 0.809],
  [1.841, 0.949, 0.828, 0.779],
  [2.02, 0.94, 0.789, 0.746],
  [2.178, 0.933, 0.737, 0.711],
  [2.306, 0.923, 0.683, 0.674],
  [nose, 0.917, 0.65, 0.637],
];
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 1.799) {
    const roll = 0.063 * sat((0.395 - y) / 0.227) ** 2 + 0.041 * sat((y - 0.483) / 0.167) ** 2;
    return x - sat((x - 1.799) / 0.557) * (0.16 * q * q + 0.423 * q ** 8 + roll);
  }
  return (
    x +
    sat((-x - 1.801) / 0.564) *
      (0.107 * q * q + 0.305 * q ** 8 + 0.133 * sat((0.438 - y) / 0.247) ** 2 + 0.058 * smooth((y - 0.549) / 0.2))
  );
}
export function badges(canvasMap) {
  canvasMap('unit-m3-decal-t', 240, 240, (g) => {
    g.fillStyle = '#fff';
    g.fill(
      new Path2D(
        'M8 31 Q120 -6 232 31 L229 41 Q120 10 11 41Z M17 49 Q64 35 103 35 L120 57 137 35 Q190 36 223 49 L204 77 Q197 57 139 59 L120 224 101 59 Q51 58 36 77 Z',
      ),
    );
  });
  canvasMap('unit-m3-decal-word', 960, 104, (g) => {
    g.fillStyle = '#fff';
    // Separated horizontal strokes stay crisp on the slim boot lettering.
    for (const [i, ch] of [...'TESLA'].entries()) {
      g.save();
      g.translate(i * 202 + 4, 4);
      const rect = (x, y, w, h) => g.fillRect(x, y, w, h);
      if (ch === 'T') {
        rect(2, 2, 136, 15);
        rect(61, 12, 18, 80);
      }
      if (ch === 'E') {
        for (const y of [2, 40, 78]) rect(3, y, 134, 15);
      }
      if (ch === 'S') {
        for (const y of [2, 40, 78]) rect(3, y, 133, 15);
        rect(3, 2, 16, 43);
        rect(120, 44, 16, 49);
      }
      if (ch === 'L') {
        rect(11, 2, 17, 89);
        rect(11, 77, 122, 16);
      }
      if (ch === 'A') {
        rect(3, 2, 134, 15);
        rect(4, 40, 132, 15);
        for (const x of [4, 119]) rect(x, 43, 17, 50);
      }
      g.restore();
    }
  });
}

function front(b, color, performance) {
  // Place the emblem directly on the curved hood, not on a vertical grille.
  const ink = color === 0x10131a ? steel : 0x22262b;
  b.surface(10, 6, (u, v) => deck(2.207 - 0.14 * v, (0.5 - u) * 0.154, 0.009), ink, 0, 'unit-m3-decal-t');
  for (const s of sides) {
    const patch = (pts, d, c = black, m = 0) => band(b, nose, s, pts, d, c, m);
    patch(
      [
        [0, 0.187, 0.351],
        [0.296, 0.19, 0.344],
        [0.479, 0.197, 0.327],
        [0.57, 0.214, 0.268],
        [0.63, 0.228, 0.234],
      ],
      0.008,
    );
    for (let i = 0; i < 4; i++) {
      const y = 0.219 + i * 0.03,
        w = 0.571 - 0.035 * i;
      patch(
        [
          [0, y, y + 0.008],
          [0.28, y - 0.002, y + 0.006],
          [w, y - 0.01, y - 0.002],
        ],
        0.012,
        0x2a3036,
      );
    }
    if (performance) {
      patch(
        [
          [0.668, 0.215, 0.219],
          [0.75, 0.224, 0.289],
          [0.825, 0.234, 0.46],
          [0.853, 0.282, 0.453],
          [0.858, 0.391, 0.429],
        ],
        0.009,
        trim,
        paint,
      );
      patch(
        [
          [0.739, 0.237, 0.244],
          [0.819, 0.271, 0.396],
          [0.839, 0.338, 0.41],
        ],
        0.014,
      );
      patch(
        [
          [0, 0.156, 0.2],
          [0.453, 0.161, 0.204],
          [0.711, 0.166, 0.22],
          [0.864, 0.179, 0.232],
        ],
        0.01,
        trim,
        paint,
      );
      const corner = side(nose, 0.178, s, 0.012);
      b.tube(
        points(20, (t) => [wrap(nose, 0.171, 0.851 * t) + 0.029, 0.167, s * 0.851 * t]).concat([corner]),
        0.016,
        black,
      );
      b.tube(
        points(9, (t) => side(nose - 0.522 * t, 0.178, s, 0.012)),
        0.018,
        black,
      );
    } else {
      patch(
        [
          [0.691, 0.218, 0.231],
          [0.768, 0.253, 0.264],
          [0.834, 0.383, 0.408],
        ],
        0.009,
        grey,
      );
    }
    // Smoked swept-back housing, one thin blade and inset projector cells.
    const lens = (u, v, lift) => {
      const z = mix(0.385 + 0.075 * v, 0.856 - 0.048 * v, u);
      const x = mix(2.21 - 0.372 * u ** 2.1, 2.351 - 0.16 * u ** 2.9, v);
      return deck(x, s * z, lift);
    };
    b.surface(20, 5, (u, v) => lens(u, v, 0.008), black, paint, '', s < 0);
    b.surface(16, 3, (u, v) => lens(0.066 + 0.858 * u, 0.218 + 0.686 * v, 0.012), 0x1e272f, paint, '', s < 0);
    b.surface(20, 1, (u, v) => lens(0.03 + 0.931 * u, 0.136 + 0.17 * v, 0.018), ice, lit, '', s < 0);
    b.tube(
      points(9, (u) => lens(0.835 + 0.101 * u, 0.168 + 0.46 * u, 0.022)),
      0.007,
      ice,
      lit,
    );
    for (let i = 0; i < 3; i++) {
      const u = 0.302 + 0.166 * i;
      b.surface(
        3,
        2,
        (t, v) => lens(u + 0.119 * t, 0.431 + 0.298 * v, 0.019),
        i === 2 ? 0xbdd1df : 0x8299a9,
        lit,
        '',
        s < 0,
      );
      b.tube(
        points(4, (t) => lens(u + 0.121 * t, 0.762, 0.02)),
        0.006,
        grey,
        metal,
      );
    }
    b.tube(
      points(18, (t) => deck(1.014 + 1.194 * t, s * (0.655 - 0.262 * t), 0.002)),
      0.0036,
      trim,
    );
    b.tube(
      points(10, (t) => deck(2.214 + 0.034 * (1 - t * t), 0.404 * s * t, 0.003)),
      0.003,
      trim,
    );
  }
}

function rear(b, brake, tag, color, performance, tuned) {
  const ink = color === 0x10131a ? steel : trim;
  b.face(tail + 0.041, 0.823, 0, 0.576, 0.063, 'unit-m3-decal-word', ink, 0, 0, -PI / 2);
  b.box(tail + 0.009, 0.566, 0, 0.042, 0.229, 0.499, trim);
  b.face(tail - 0.014, 0.565, 0, 0.457, 0.202, tag, ice, lit, 0, -PI / 2);
  b.box(tail - 0.008, 0.694, 0, 0.021, 0.017, 0.217, black);
  b.ball(tail - 0.024, 0.696, 0, 0.014, 0.012, 0.015, grey, metal);
  for (const s of sides) {
    const patch = (rows, d, c = black, m = 0) => band(b, tail, s, rows, d, c, m);
    const pt = (q, y, d = 0.018) => [wrap(tail, y, q) - d, y, q * s];
    patch(
      [
        [0.328, 0.819, 0.867],
        [0.492, 0.756, 0.873],
        [0.622, 0.727, 0.887],
        [0.779, 0.716, 0.892],
        [0.86, 0.813, 0.881],
        [0.884, 0.854, 0.874],
      ],
      0.008,
      black,
      paint,
    );
    // Carry the narrow end of the housing around the rear quarter.
    const tip = (u, v) => {
      const y = mix(0.812 + 0.056 * u, 0.88 - 0.008 * u, v);
      if (u < 0.5) return pt(mix(0.855, abs(side(tail, y, s, 0.004)[2]), u * 2), y, 0.011);
      const [x, , z] = side(tail + 0.132 * (2 * u - 1), y, s, 0.004);
      return [x - 0.011 * (2 - 2 * u), y, z];
    };
    b.surface(12, 3, tip, black, paint, '', s < 0);
    b.surface(
      12,
      2,
      (u, v) => {
        const [x, y, z] = tip(0.91 * u, 0.38 + 0.44 * v);
        return [x - 0.004, y, z + 0.005 * s];
      },
      0x9d0b14,
      lit,
      '',
      s < 0,
    );
    patch(
      [
        [0.356, 0.834, 0.858],
        [0.671, 0.841, 0.883],
        [0.784, 0.75, 0.884],
        [0.847, 0.807, 0.872],
        [0.877, 0.851, 0.867],
      ],
      0.013,
      0x660516,
      paint,
    );
    patch(
      [
        [0.509, 0.766, 0.777],
        [0.646, 0.735, 0.773],
        [0.775, 0.731, 0.778],
        [0.818, 0.772, 0.828],
      ],
      0.015,
      0x530714,
      paint,
    );
    for (const lamp of [b, brake]) {
      const active = lamp === brake,
        d = active ? 0.028 : 0.019,
        red = active ? 0x8b0101 : 0xe9050b;
      const arc = [
        [0.358, 0.848],
        [0.552, 0.856],
        [0.707, 0.863],
        [0.778, 0.86],
        [0.805, 0.842],
        [0.791, 0.807],
        [0.764, 0.764],
        [0.74, 0.752],
        [0.646, 0.758],
        [0.549, 0.778],
      ];
      const guide = [];
      for (let i = 1; i < arc.length; i++) {
        const [z, y] = arc[i - 1],
          [q, h] = arc[i],
          count = Math.ceil(abs(q - z) / 0.045);
        for (let k = 0; k < count; k++) guide.push(pt(mix(z, q, k / count), mix(y, h, k / count), d));
      }
      guide.push(pt(0.549, 0.778, d));
      lamp.tube(guide, active ? 0.016 : 0.011, red, lit);
      lamp.tube(
        points(5, (t) => pt(0.786 + 0.077 * t, 0.858 - 0.005 * t, d)),
        active ? 0.014 : 0.01,
        red,
        lit,
      );
    }
    b.tube(
      points(7, (t) => pt(0.527 + 0.209 * t, 0.813 - 0.004 * t, 0.022)),
      0.008,
      0x968f8e,
      metal,
    );
    b.tube(
      [pt(0.3, 0.42, 0.004), pt(0.478, 0.43, 0.004), pt(0.597, 0.549, 0.004), pt(0.594, 0.729, 0.004)],
      0.003,
      grey,
    );
    b.tube(
      points(12, (t) => pt(0.32 * t, 0.417, 0.004)),
      0.003,
      grey,
    );
    patch(
      [
        [0, 0.18, 0.34],
        [0.37, 0.179, 0.336],
        [0.649, 0.184, 0.314],
        [0.79, 0.219, 0.278],
        [0.835, 0.236, 0.262],
      ],
      0.008,
      trim,
    );
    patch(
      [
        [0.626, 0.36, 0.375],
        [0.741, 0.363, 0.393],
        [0.848, 0.399, 0.418],
      ],
      0.011,
      0xa20711,
      paint,
    );
    if (performance) {
      patch(
        [
          [0.281, 0.202, 0.219],
          [0.361, 0.184, 0.282],
          [0.548, 0.197, 0.288],
          [0.788, 0.237, 0.246],
        ],
        0.015,
        black,
        paint,
      );
      for (const z of [0.257, 0.419, 0.678]) {
        const x = wrap(tail, 0.223, z);
        b.box(x + 0.036, 0.231, s * z, 0.166, 0.158, 0.018, trim, 0, '', null, 0, 0, 0.288);
      }
    }
  }
  // A small carbon lip on the Performance trunk gives way to the
  // raised wing from the tuning shop.
  if (performance || tuned) {
    const w = tuned ? 0.873 : 0.804;
    const spoiler = (t, k) => {
      const z = w * t;
      const [x, y] = deck(-2.325, z);
      return [
        x + 0.067 * t * t + 0.016 + 0.073 * cos(k),
        y + 0.009 + 0.019 * sin(k) - 0.012 * cos(k) + (tuned ? 0.176 : 0),
        z,
      ];
    };
    b.surface(36, 10, (u, v) => spoiler(2 * u - 1, 2 * PI * v), trim, paint, '', true);
    for (const s of sides) {
      if (tuned) b.box(-2.239, 1.122, s * 0.485, 0.089, 0.177, 0.032, trim, paint, '', null, 0, 0, 0.253);
      const [x, y, z] = spoiler(s, PI * 0.5);
      b.ball(x, y - 0.019, z, 0.073, 0.019, 0.013, trim, paint, -0.171);
    }
  }
  brake.box(-1.767, 1.111, 0, 0.031, 0.018, 0.464, 0x790204, lit);
}
function details(b, s, color, inside, performance) {
  const seam = (ps) => {
    const path = [];
    for (let i = 1; i < ps.length; i++) {
      const [x, y] = ps[i - 1],
        [q, h] = ps[i];
      const n = Math.ceil(Math.hypot(x - q, y - h) / 0.076);
      for (let j = 0; j < n; j++) path.push(side(mix(x, q, j / n), mix(y, h, j / n), s, 0.004));
    }
    path.push(side(...ps.at(-1), s, 0.004));
    b.tube(path, 0.003, trim);
  };
  seam([
    [0.84, 0.907],
    [0.858, 0.782],
    [0.883, 0.43],
    [0.85, 0.324],
    [0.774, 0.303],
    [0.052, 0.296],
    [-0.816, 0.316],
    [-0.89, 0.372],
    [-0.994, 0.54],
    [-1.217, 0.751],
    [-1.274, 0.905],
    [-1.276, 1.031],
  ]);
  seam([
    [-0.147, 0.954],
    [-0.132, 0.864],
    [-0.123, 0.559],
    [-0.132, 0.295],
  ]);
  // Body-mounted camera pod behind the front arch.
  const camera = side(0.983, 0.732, s, 0.012);
  b.ball(...camera, 0.072, 0.032, 0.013, black, paint, -0.19);
  b.ball(0.95, 0.735, camera[2] + 0.009 * s, 0.017, 0.015, 0.008, grey, metal);
  for (const [x, y] of [
    [-0.016, 0.846],
    [-1.06, 0.893],
  ]) {
    const grip = (t) => side(x + 0.172 * (t - 0.5), y - 0.009 * t, s, 0.007);
    b.tube(points(7, grip), 0.011, black, paint);
    b.tube([grip(0), grip(0.257)], 0.015, black, paint);
  }
  b.surface(
    18,
    3,
    (u, v) => {
      const x = mix(-1.039, 1.039, u);
      return side(x, 0.175 + v * (0.079 - 0.026 * sin(PI * u)), s, 0.014 + 0.02 * sin(PI * v));
    },
    color,
    paint,
    '',
    s < 0,
  );
  b.tube(
    points(16, (t) => side(-1.025 + 2.05 * t, 0.171, s, 0.013)),
    0.015,
    performance ? black : trim,
  );
  b.bar([0.7, 0.924, 0.836 * s], [0.602, 1.003, 0.976 * s], 0.028, black, paint);
  if (!inside) {
    b.ball(0.571, 1.022, 0.996 * s, 0.089, 0.062, 0.129, trim, paint);
    b.ball(0.581, 1.041, 0.997 * s, 0.089, 0.054, 0.126, color, paint);
    b.ball(0.51, 1.021, 0.997 * s, 0.028, 0.047, 0.108, steel, metal);
  }
}

// Glass roof, curved header and backlight are sampled from a common arc.
// Lower coordinates describe the rolled-up rear quarter and belt line.
const rails = [
  [-1.897, 1.031, 0.794],
  [-1.674, 1.107, 0.738],
  [-1.482, 1.187, 0.705],
  [-1.284, 1.258, 0.682],
  [-1.059, 1.329, 0.66],
  [-0.808, 1.387, 0.642],
  [-0.547, 1.421, 0.637],
  [-0.287, 1.432, 0.642],
  [-0.096, 1.418, 0.648],
  [0.123, 1.373, 0.668],
  [0.322, 1.301, 0.706],
  [0.535, 1.185, 0.749],
  [0.764, 1.034, 0.793],
  [0.957, 0.895, 0.839],
];
// White seats with an integrated head restraint. The bolsters get more
// pronounced on the sport seats without moving the occupant or camera.
export function teslaInterior(b, inside, performance, lift = 0) {
  const leather = 0xedece5;
  b.box(-0.231, lift + 0.313, 0, 2.72, 0.055, 1.621, black);
  if (inside) b.box(-0.231, lift + 0.37, 0, 2.72, 0.093, 1.575, trim);
  b.box(-1.394, lift + 0.779, 0, 0.181, 0.562, 1.542, leather, 0, '', null, 0, 0, 0.246);
  b.box(-1.07, lift + 0.535, 0, 0.537, 0.142, 1.514, leather);
  b.ball(-1.448, lift + 1.067, 0, 0.072, 0.08, 0.134, leather);
  for (const s of sides) {
    const z = 0.382 * s;
    b.ball(-1.432, lift + 1.083, z, 0.086, 0.123, 0.161, leather);
    b.ball(-1.348, lift + 0.816, z, 0.132, 0.254, 0.262, leather, 0, 0.248);
    b.ball(-0.022, lift + 0.527, z, 0.276, 0.102, 0.238, leather);
    const back = [
      [-0.227, 0.53, 0.192, 0.077],
      [-0.25, 0.648, 0.218, 0.085],
      [-0.283, 0.834, 0.232, 0.084],
      [-0.312, 1.021, 0.236, 0.073],
      [-0.325, 1.078, 0.177, 0.066],
      [-0.329, 1.111, 0.134, 0.061],
      [-0.338, 1.228, 0.122, 0.066],
      [-0.344, 1.262, 0.1, 0.039],
      [-0.346, 1.27, 0.034, 0.018],
      [-0.346, 1.27, 0, 0],
    ];
    b.surface(
      18,
      back.length - 1,
      (u, v, i, j) => {
        const [x, y, w, d] = back[j],
          q = PI * 2 * u;
        const sq = (t) => Math.sign(t) * abs(t) ** 0.6;
        return [x + d * sq(cos(q)), y + lift, z + w * sq(sin(q))];
      },
      leather,
      0,
      '',
      true,
    );
    if (performance) b.ball(-0.235, lift + 0.952, z, 0.024, 0.105, 0.149, leather);
    for (const k of sides) {
      b.ball(-0.185, lift + 0.8, z + 0.189 * k, performance ? 0.114 : 0.083, 0.249, 0.059, leather, 0, 0.21);
      b.ball(0.014, lift + 0.551, z + 0.186 * k, 0.255, 0.082, 0.063, leather);
      if (inside)
        b.tube(
          [
            [-0.081, lift + 0.591, z + 0.176 * k],
            [-0.112, lift + 0.811, z + 0.153 * k],
            [-0.184, lift + 0.977, z + 0.14 * k],
          ],
          0.003,
          0xb8b5b0,
        );
    }
    if (!inside) continue;
    // Wrap the dash accent lighting into the doors.
    b.box(-0.303, lift + 0.682, s * 0.81, 2.38, 0.485, 0.081, trim);
    b.box(-0.205, lift + 0.785, s * 0.768, 1.867, 0.153, 0.035, leather);
    b.bar([-0.97, lift + 0.862, s * 0.747], [0.725, lift + 0.862, s * 0.747], 0.009, steel, metal);
    b.bar([-0.97, lift + 0.878, s * 0.747], [0.725, lift + 0.878, s * 0.747], 0.005, 0x62ccff, lit);
    b.box(0.073, lift + 0.653, s * 0.708, 0.725, 0.065, 0.129, black);
    b.bar([0.173, lift + 0.659, s * 0.686], [0.473, lift + 0.798, s * 0.749], 0.034, black);
    b.bar([0.216, lift + 0.672, s * 0.665], [0.443, lift + 0.775, s * 0.718], 0.006, steel, metal);
    b.ball(0.467, lift + 0.79, s * 0.737, 0.047, 0.039, 0.024, black);
    b.box(0.383, lift + 0.65, s * 0.676, 0.12, 0.018, 0.037, trim);
    b.box(0.377, lift + 0.661, s * 0.673, 0.047, 0.009, 0.021, steel, metal);
    b.box(0.395, lift + 0.767, s * 0.726, 0.058, 0.017, 0.036, grey);
    b.bar([-0.128, lift + 0.91, s * 0.753], [-0.178, lift + 0.601, s * 0.733], 0.029, black);
    b.cylinder(0.534, lift + 0.569, 0.75 * s, 0.103, 0.021, black, 0, 1, 28, PI / 2);
  }
  if (!inside) {
    b.box(0.739, lift + 0.804, 0, 0.504, 0.166, 1.624, trim);
    b.box(0.508, lift + 0.927, 0, 0.032, 0.23, 0.395, black);
    b.shape(
      new T.TorusGeometry(0.177, 0.017, 7, 30),
      0.397,
      lift + 0.847,
      0.382,
      1,
      1,
      1,
      black,
      0,
      '',
      0,
      PI / 2,
      -0.34,
    );
  }
}

export function model3Body(b, brake, canvasMap, tag, color, inside, tuned, performance) {
  badges(canvasMap);
  shell(b, color);
  front(b, color, performance);
  rear(b, brake, tag, color, performance, tuned);
  for (const s of sides) details(b, s, color, inside, performance);
  glasshouse(b, color, inside);
  teslaInterior(b, inside, performance);
}

// Aero covers on the standard model and thin split spokes with separate
// red calipers on the Performance. The tyre contact radius is common.
export function model3Wheel(b, rear, performance) {
  const depth = performance && rear ? 0.137 : 0.114,
    rim = performance ? 0.243 : 0.226;
  const polar = (r, a, z) => [r * cos(a), r * sin(a), depth + z];
  const disc = (z, r, h, c, m = 0, n = 36) => b.cylinder(0, 0, depth + z, r, h, c, m, 1, n, PI / 2);
  const ring = (z, r, d, c, m = 0) => b.shape(new T.TorusGeometry(r, d, 6, 36), 0, 0, depth + z, 1, 1, 1, c, m);
  disc(-depth, wheelRadius, 2 * depth - 0.066, black, 0, 40);
  for (const s of sides) {
    ring(s * (depth - 0.033) - depth, wheelRadius - 0.033, 0.033, trim);
    b.surface(1, 36, (u, v) => polar(mix(rim, 0.307, u), v * 2 * PI, depth * (s - 1)), trim, 0, '', s < 0);
  }
  ring(0, rim, 0.012, black, paint);
  ring(0.009, rim + 0.001, 0.003, grey, metal);
  disc(-0.025, rim, 0.008, black);
  disc(-0.019, 0.175, 0.007, 0x6f7376, metal);
  disc(-0.011, 0.067, 0.018, grey);
  if (performance) {
    for (let j = 0; j < 5; j++) {
      const a = (2 * PI * j) / 5;
      for (const s of sides) {
        const path = [
          [0.047, 0.32, 0.018],
          [0.107, 0.183, 0.017],
          [0.177, 0.235, 0.013],
          [0.236, 0.347, 0.015],
        ];
        b.surface(
          8,
          3,
          (u, v, i, k) => {
            const [r, q, w] = path[k],
              t = 2 * PI * u;
            return polar(r, a + s * q + (w * cos(t)) / r, 0.019 + 0.012 * sin(t) - 0.006 * v);
          },
          0x252930,
          paint,
        );
        b.bar(polar(0.177, a + s * 0.235, 0.015), polar(0.232, a + s * 0.131, 0.01), 0.01, trim, paint);
      }
      b.cylinder(...polar(0.044, a, 0.03), 0.007, 0.007, steel, metal, 1, 6, PI / 2);
    }
  } else {
    for (let j = 0; j < 10; j++) {
      const a = (2 * PI * j) / 10;
      b.surface(
        6,
        4,
        (u, v) =>
          polar(0.046 + 0.181 * v, a + 0.45 * v + u * (0.6 - 0.22 * v), 0.012 + 0.023 * (1 - v) - 0.013 * u),
        0x30363c,
        paint,
        '',
        true,
      );
      b.surface(
        1,
        5,
        (u, v) => polar(0.073 + 0.15 * v, a + 0.45 * v + 0.078 * u + 0.063, 0.021 + 0.017 * (1 - v)),
        0x838993,
        metal,
        '',
        true,
      );
    }
  }
  disc(0.015, 0.059, 0.026, trim, paint);
  disc(0.032, 0.031, 0.008, black);
  for (const s of sides) b.bar([0, 0.013, depth + 0.037], [0.017 * s, 0.009, depth + 0.037], 0.002, steel);
  b.bar([0, 0.012, depth + 0.037], [0, -0.016, depth + 0.037], 0.0025, steel);
  const wheel = b.build(new T.Group());
  if (performance) {
    b.box(-0.147, 0, depth - 0.003, 0.055, 0.141, 0.019, 0xea1d1e, paint);
    b.ball(-0.165, 0, depth - 0.003, 0.027, 0.084, 0.013, 0xe11818, paint);
    b.box(-0.153, 0, depth + 0.011, 0.006, 0.048, 0.002, ice);
    b.build(wheel).name = 'caliper';
  }
  wheel.userData.radius = wheelRadius;
  return wheel;
}

// Keep the same glass arc and shoulder line when the traffic renderer
// switches to the single-material mesh. No movable parts at this range.
export function distantModel3(scene, b, color, performance, tuned) {
  return sedan.distant(scene, b, color, performance, tuned);
}

// A common construction for the two Tesla platforms. Each supplies its own
// transverse sections, roof curve, end profiles and suspension hard points.
export function teslaSkin(stations, rails, wrap, axle, wheelRadius, arch, crossover) {
  const nose = stations.at(-1)[0],
    tail = stations[0][0],
    lift = crossover?.lift ?? 0;
  const { station, side, deck, shell, band } = bodyPanels({
    stations, rails, wrap, axle, wheelRadius, arch, crossover,
  });
  function roofPoint(i, q) {
    const [x, y, w] = rails[i];
    const crown = 1 - q * q;
    return [
      x + crown * (i >= 10 ? 0.117 : i <= 2 ? -0.092 : 0),
      y + crown * (i === 13 ? -0.034 : i === 0 ? 0.016 : 0.047),
      q * w,
    ];
  }

  function glasshouse(b, color, inside) {
    // Clear windscreen for the seated view. Keep a tinted, transparent roof
    // overhead. Only the sedan has a crossmember above the B-pillars.
    const pane = (i, j, roof = false) => {
      if (inside && !roof) return;
      b.surface(18, j - i, (u, v, k, l) => roofPoint(i + l, u * 2 - 1), ice, 0, roof ? 'panorama' : 'tint');
    };
    if (!inside) pane(0, 3, !!crossover);
    pane(3, 10, true);
    pane(10, 13);
    for (const i of [0, 3, 10, 13]) {
      b.tube(
        points(22, (u) => roofPoint(i, 2 * u - 1)),
        i === 13 ? 0.022 : 0.015,
        black,
      );
    }
    if (!crossover)
      b.tube(
        points(18, (t) => roofPoint(7, 2 * t - 1)),
        0.026,
        trim,
        0,
        8,
      );
    for (const s of sides) {
      const roof = rails.map((_, i) => roofPoint(i, s));
      const base = rails.map(([x], i) => deck(x, s * min(0.834, station(x)[0] - 0.09), 0.001));
      const bottom = base.map(([x, y, z], i) => [
        x,
        y + [0, 0.004, 0.023, 0.033, 0.02, 0.013, 0.011, 0.009, 0.012, 0.018, 0.017, 0.019, 0.014, 0.005][i],
        z,
      ]);
      const frame = roof.map(([x, y, z], i) => [
        x,
        y - [0.004, 0.005, 0.008, 0.057, 0.048, 0.04, 0.032, 0.03, 0.03, 0.03, 0.027, 0.026, 0.019, 0.004][i],
        z + s * 0.021,
      ]);
      frame[2] = bottom[2] = crossover ? [-1.58, 1.219, s * 0.801] : [-1.425, 1.095, s * 0.805];
      const fill = (lo, hi, start, end, c, m = paint, key = '') => {
        b.surface(
          end - start,
          2,
          (u, v, i) => lo[i + start].map((n, k) => mix(n, hi[i + start][k], v)),
          c,
          m,
          key,
          s < 0,
        );
      };
      b.surface(
        rails.length - 1,
        1,
        (u, v, i) => {
          const x = rails[i][0];
          return deck(x, s * mix(abs(base[i][2]), station(x)[0] - 0.081, v));
        },
        color,
        paint,
        '',
        s > 0,
      );
      fill(base, bottom, 0, 13, color);
      fill(frame, roof, 0, 13, color);
      fill(bottom, frame, 0, 2, color);
      if (inside) {
        fill(roof, frame, 0, 13, trim, 0);
        fill(frame, bottom, 0, 2, trim, 0);
        const inner = bottom.map(([x, y]) => [x, y - 0.028, s * 0.775]);
        fill(bottom, inner, 1, 13, trim, 0);
        fill(
          inner,
          inner.map(([x]) => [x, 0.42, s * 0.775]),
          1,
          13,
          black,
          0,
        );
      } else if (crossover) {
        // Privacy glass ends at the rake of the B-pillar.
        const belt = bottom.slice();
        belt[7] = [-0.143, 0.971 + lift, s * 0.833];
        fill(belt, frame, 2, 7, ice, 0, 'panorama');
        fill(belt, frame, 7, 13, ice, 0, 'tint');
      } else fill(bottom, frame, 2, 13, ice, 0, 'tint');
      b.tube(roof, 0.022, inside ? trim : color, paint, 10);
      b.tube(roof.slice(10), 0.028, inside ? trim : color, paint, 9);
      b.tube(frame.slice(2), 0.014, black, paint);
      b.tube(bottom.slice(2), 0.014, black, paint);
      if (inside) b.ball(...frame[10], 0.042, 0.036, 0.041, trim);
      b.tube(
        frame.slice(10).map(([x, y, z]) => [x, y - 0.007, z - s * 0.022]),
        0.026,
        trim,
      );
      b.bar(bottom[3], frame[3], 0.014, black);
      const postTop = frame[7],
        postBase = [-0.143, 0.971 + lift, 0.833 * s];
      b.bar(postBase, postTop, 0.043, black, paint, 8);
      if (inside) b.bar(postBase, postTop, 0.05, trim);
      b.bar([0.73, 0.932 + lift, 0.833 * s], roof[12], 0.012, black);
      b.tube(
        points(9, (t) => roofPoint(13, s * (0.063 + 0.826 * t))).map(([x, y, z]) => [x - 0.037, y + 0.025, z]),
        0.009,
        black,
      );
    }
    b.box(-1.733, 0.995 + lift, 0, 0.413, 0.079, 1.542, trim);
    if (inside) {
      b.surface(
        24,
        1,
        (u, v) => {
          const p = roofPoint(9, 2 * u - 1),
            q = roofPoint(10, 2 * u - 1);
          return [mix(p[0], q[0], v), mix(p[1], q[1], v) - 0.012, mix(p[2], q[2], v)];
        },
        trim,
        0,
        '',
        true,
      );
      for (const i of [0, 13])
        b.surface(
          18,
          1,
          (u, v) => {
            const [x, y, z] = roofPoint(i, u * 2 - 1);
            return [mix(i ? 0.682 : -1.452, x, v), mix((i ? 0.88 : 1.014) + lift, y, v), z];
          },
          trim,
          0,
          '',
          i === 0,
        );
    }
  }

  function distant(scene, b, color, performance, tuned) {
    const rows = [tail, -2.19, 0, 2, 4, 7, 9, 11, 13, 1.61, 2.08, nose].map((p, i) => {
      const glass = i >= 2 && i <= 8;
      const x = glass ? rails[p][0] : p;
      const [w, h, c] = station(x);
      const top = glass ? roofPoint(p, 1) : deck(x, w - 0.081);
      return [
        [wrap(x, 0.18, w - 0.07), 0.18, w - 0.07],
        [wrap(x, h, w - 0.081), h, w - 0.081],
        top,
        glass ? roofPoint(p, 0) : [wrap(x, c, 0), c, 0],
      ];
    });
    for (const s of sides) {
      const strip = (start, end, level, c) => {
        b.surface(
          end - start,
          1,
          (u, v, i, j) => {
            const [x, y, z] = rows[start + i][level + j];
            return [x, y, z * s];
          },
          c,
          0,
          '',
          s < 0,
        );
      };
      strip(0, rows.length - 1, 0, color);
      strip(2, 8, 1, trim);
      strip(0, 2, 2, color);
      strip(2, 8, 2, trim);
      strip(8, rows.length - 1, 2, color);
      for (const x of [-axle, axle])
        b.cylinder(x, wheelRadius, (crossover ? 0.838 : 0.852) * s, wheelRadius, 0.222, black, 0, 1, 12, PI / 2);
      if (!crossover)
        for (const [x, l, h, c] of [
          [tail, 0.796, 0.865, 0xf00918],
          [nose, 0.603, 0.656, ice],
        ]) {
          b.surface(
            4,
            1,
            (u, v) => {
              const z = 0.371 + 0.449 * u,
                y = mix(l, h, v);
              return [wrap(x, y, z) + Math.sign(x) * 0.027, y, s * z];
            },
            c,
            0,
            '',
            s === Math.sign(x),
          );
        }
      if (!crossover && tuned) b.box(-2.239, 1.122, s * 0.485, 0.089, 0.177, 0.032, trim);
    }
    for (const x of [tail, nose]) {
      b.surface(
        12,
        2,
        (u, v) => {
          const y = mix(0.18, station(x)[2], v),
            z = (u * 2 - 1) * (station(x)[0] - 0.075);
          return [wrap(x, y, z), y, z];
        },
        color,
        0,
        '',
        x === nose,
      );
    }
    if (crossover) crossover.farTrim(b, tuned);
    else if (performance || tuned) b.box(-2.25, tuned ? 1.213 : 1.036, 0, 0.154, 0.041, 1.6, trim);
    const car = b.build(scene);
    car.userData.disposeGeometry = true;
    return car;
  }

  return { shell, glasshouse, deck, side, band, roofPoint, distant };
}
const sedan = teslaSkin(stations, rails, wrap, axle, wheelRadius, arch);
const { shell, glasshouse, deck, side, band, roofPoint } = sedan;
