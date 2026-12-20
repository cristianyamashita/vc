// Five-seat Model Y, refreshed fascia. Dimensions in metres about the
// axle midpoint. The rear overhang is 122 mm longer than the front.
import * as T from 'three';
import { badges, teslaInterior, teslaSkin } from './tesla.js';

const { PI, abs, cos, sin } = Math;
const sides = [-1, 1],
  axle = 1.445,
  nose = 2.334,
  tail = -2.456,
  radius = 0.358,
  arch = 0.398;
const black = 0x090b0e,
  trim = 0x20242b,
  glass = 0x111923,
  steel = 0xadb8bf,
  ice = 0xf0faff;
const paint = 2,
  metal = 3,
  lit = 1,
  lift = 0.112;
const sat = (t) => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a + (b - a) * t;
const points = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));

// x, half width at the shoulder, belt and centreline height. The hatch
// rolls out to a short lip above the recessed lighting panel.
const sections = [
  [tail, 0.923, 1.102, 1.138],
  [-2.385, 0.935, 1.128, 1.165],
  [-2.276, 0.946, 1.128, 1.173],
  [-2.109, 0.951, 1.143, 1.168],
  [-1.928, 0.955, 1.151, 1.166],
  [-1.71, 0.959, 1.154, 1.17],
  [-axle, 0.96, 1.155, 1.16],
  [-1.154, 0.956, 1.14, 1.125],
  [-0.815, 0.942, 1.115, 1.103],
  [-0.446, 0.937, 1.092, 1.082],
  [-0.143, 0.932, 1.073, 1.058],
  [0.247, 0.93, 1.051, 1.036],
  [0.653, 0.934, 1.026, 1.014],
  [0.972, 0.94, 1.002, 0.968],
  [1.195, 0.948, 0.979, 0.925],
  [axle, 0.955, 0.952, 0.887],
  [1.68, 0.957, 0.913, 0.847],
  [1.839, 0.951, 0.88, 0.816],
  [2.024, 0.943, 0.847, 0.792],
  [2.174, 0.936, 0.811, 0.765],
  [2.285, 0.92, 0.787, 0.746],
  [nose, 0.914, 0.775, 0.733],
];
// Taller rear quarters and a single panoramic panel above both rows.
const rails = [
  [-1.927, 1.151, 0.819],
  [-1.768, 1.226, 0.77],
  [-1.61, 1.304, 0.733],
  [-1.41, 1.391, 0.713],
  [-1.151, 1.462, 0.694],
  [-0.884, 1.531, 0.683],
  [-0.595, 1.567, 0.674],
  [-0.299, 1.577, 0.674],
  [-0.081, 1.563, 0.68],
  [0.134, 1.513, 0.696],
  [0.334, 1.431, 0.722],
  [0.553, 1.312, 0.753],
  [0.766, 1.149, 0.804],
  [0.972, 1.002, 0.855],
];
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 1.845) {
    const chin = 0.094 * sat((0.438 - y) / 0.267) ** 2 + 0.055 * sat((y - 0.55) / 0.215) ** 2;
    return x - sat((x - 1.845) / 0.489) * (0.135 * q * q + 0.402 * q ** 8 + chin);
  }
  const inset = 0.084 * sat((y - 0.624) / 0.225) - 0.027 * sat((y - 1.005) / 0.12);
  return (
    x +
    sat((-x - 1.847) / 0.609) * (0.108 * q * q + 0.334 * q ** 8 + inset + 0.114 * sat((0.464 - y) / 0.29) ** 2)
  );
}
const { shell, side, deck, band, glasshouse, distant } = teslaSkin(sections, rails, wrap, axle, radius, arch, {
  lift,
  farTrim,
});
const face = (x, y, z, d) => [wrap(x, y, z) + Math.sign(x) * d, y, z];

// Return the bumper mouldings around each corner. The width changes with
// height, so sample the actual edge of the side panel along the join.
function corner(b, x, s, z, low, high) {
  b.surface(
    9,
    5,
    (u, v) => {
      const y = mix(0.177, mix(low, high, u), v);
      const q = mix(z, side(x, y, 1)[2] + 0.013, u);
      return face(x, y, s * q, 0.015 - 0.012 * u);
    },
    trim,
    0,
    '',
    s === Math.sign(x),
  );
}

function front(b) {
  for (const s of sides) {
    const patch = (rows, d, c = black, m = 0) => band(b, nose, s, rows, d, c, m);
    // One central strip and two swept corner daytime running lights.
    patch(
      [
        [0, 0.675, 0.731],
        [0.485, 0.678, 0.741],
        [0.695, 0.685, 0.753],
        [0.826, 0.712, 0.761],
        [0.872, 0.738, 0.75],
      ],
      0.008,
      glass,
      paint,
    );
    patch(
      [
        [0, 0.696, 0.719],
        [0.486, 0.698, 0.724],
        [0.53, 0.699, 0.724],
      ],
      0.015,
      ice,
      lit,
    );
    patch(
      [
        [0.538, 0.698, 0.725],
        [0.676, 0.703, 0.738],
        [0.783, 0.722, 0.746],
        [0.85, 0.744, 0.752],
      ],
      0.015,
      ice,
      lit,
    );
    b.tube(
      points(12, (t) => deck(1.013 + 1.318 * t, s * (0.69 - 0.153 * t), 0.004)),
      0.0034,
      trim,
    );
    // Deep-set main projectors and the vertical air curtain below them.
    patch(
      [
        [0.493, 0.561, 0.574],
        [0.612, 0.504, 0.586],
        [0.786, 0.478, 0.583],
        [0.863, 0.495, 0.567],
        [0.894, 0.545, 0.561],
      ],
      0.009,
      black,
      paint,
    );
    patch(
      [
        [0.556, 0.554, 0.561],
        [0.643, 0.513, 0.568],
        [0.788, 0.492, 0.569],
        [0.86, 0.522, 0.559],
      ],
      0.014,
      0x283441,
      paint,
    );
    for (let j = 0; j < 2; j++) {
      const z = 0.634 + j * 0.084;
      patch(
        [
          [z - 0.009, 0.534, 0.551],
          [z, 0.52, 0.56],
          [z + 0.06, 0.515, 0.56],
          [z + 0.075, 0.534, 0.547],
        ],
        0.017,
        0x4b5664,
        metal,
      );
      patch(
        [
          [z, 0.538, 0.548],
          [z + 0.016, 0.531, 0.552],
          [z + 0.057, 0.53, 0.55],
          [z + 0.067, 0.537, 0.546],
        ],
        0.021,
        0xa0b4c6,
        lit,
      );
    }
    patch(
      [
        [0.752, 0.473, 0.506],
        [0.78, 0.402, 0.511],
        [0.824, 0.277, 0.519],
        [0.854, 0.298, 0.529],
        [0.871, 0.501, 0.528],
      ],
      0.011,
      trim,
    );
    patch(
      [
        [0.799, 0.45, 0.483],
        [0.832, 0.315, 0.474],
        [0.845, 0.382, 0.484],
      ],
      0.017,
    );
    // The painted bumper separates the light pockets from the low intake.
    patch(
      [
        [0, 0.173, 0.283],
        [0.43, 0.173, 0.267],
        [0.685, 0.18, 0.25],
        [0.83, 0.185, 0.286],
        [0.863, 0.178, 0.272],
      ],
      0.011,
      trim,
    );
    corner(b, nose, s, 0.825, 0.285, 0.268);
    patch(
      [
        [0, 0.205, 0.39],
        [0.426, 0.205, 0.382],
        [0.518, 0.216, 0.36],
        [0.631, 0.256, 0.276],
        [0.701, 0.269, 0.272],
      ],
      0.017,
    );
    for (let i = 0; i < 4; i++) {
      const y = 0.239 + 0.034 * i;
      patch(
        [
          [0, y, y + 0.009],
          [0.405, y - 0.004, y + 0.006],
          [0.575 - 0.027 * i, y - 0.009, y],
        ],
        0.021,
        0x2d3136,
      );
    }
    patch(
      [
        [0, 0.196, 0.22],
        [0.465, 0.197, 0.222],
        [0.739, 0.24, 0.257],
      ],
      0.024,
      0x66707a,
      metal,
    );
  }
  b.box(nose + 0.009, 0.439, 0, 0.018, 0.033, 0.096, black);
  b.ball(nose + 0.021, 0.439, 0, 0.009, 0.012, 0.013, 0x405a76, metal);
}

function rear(b, brake, tag, color, tuned) {
  for (const s of sides) {
    const patch = (rows, d, c = black, m = 0) => band(b, tail, s, rows, d, c, m);
    // Satin upper bridge, a downward-facing narrow lamp and the painted
    // reflector below it. Three bands give the reflected red its falloff.
    patch(
      [
        [0, 0.895, 1.048],
        [0.47, 0.895, 1.055],
        [0.671, 0.856, 1.065],
        [0.79, 0.899, 1.07],
        [0.872, 0.981, 1.062],
        [0.901, 1.022, 1.048],
      ],
      0.009,
      black,
      paint,
    );
    patch(
      [
        [0, 0.931, 1.037],
        [0.487, 0.934, 1.043],
        [0.704, 0.927, 1.052],
        [0.817, 0.978, 1.052],
        [0.885, 1.023, 1.042],
      ],
      0.014,
      0x24262c,
      paint,
    );
    for (const [i, c] of [0x610b17, 0xa40814, 0xf51b26].entries()) {
      const y = 0.894 + 0.014 * i;
      patch(
        [
          [0, y, y + 0.015],
          [0.487, y + 0.002, y + 0.017],
          [0.651, y - 0.013, y + 0.01],
          [0.756, y + 0.027, y + 0.047],
          [0.826, y + 0.076, y + 0.089],
        ],
        0.016,
        c,
        i === 2 ? lit : paint,
      );
    }
    patch(
      [
        [0.521, 0.89, 0.925],
        [0.677, 0.858, 0.965],
        [0.799, 0.913, 1.022],
        [0.885, 0.991, 1.039],
      ],
      0.015,
      0x530411,
      paint,
    );
    const tip = (u, v) => {
      const y = mix(0.975 + 0.064 * u, 1.064 - 0.016 * u, v);
      if (u < 0.5) return face(tail, y, s * mix(0.855, abs(side(tail, y, 1, 0.003)[2]), u * 2), 0.014);
      const [x, , z] = side(tail + 0.27 * (2 * u - 1), y, s, 0.005);
      return [x - 0.014 * (2 - 2 * u), y, z];
    };
    b.surface(12, 3, tip, 0x300b12, paint, '', s < 0);
    for (const lamp of [b, brake]) {
      const active = lamp === brake,
        red = active ? 0xa80201 : 0xfb1020;
      const strip = points(12, (t) =>
        face(tail, 0.91 + 0.116 * t ** 1.68, s * (0.515 + 0.344 * t), active ? 0.036 : 0.024),
      );
      strip.push(
        ...points(14, (t) => {
          const [x, y, z] = tip(t, 0.58);
          return [x - 0.008, y, z + s * 0.009];
        }),
      );
      lamp.tube(strip, active ? 0.018 : 0.012, red, lit);
    }
    // Liftgate seam, slim reverse light, lower reflectors and black valance.
    b.tube(
      points(9, (t) => face(tail, 0.873 - 0.211 * t, s * (0.669 - 0.02 * t), 0.004)),
      0.0035,
      trim,
    );
    b.tube(
      points(24, (t) => face(tail, 0.619 + 0.044 * t ** 9, s * 0.649 * t, 0.005)),
      0.0035,
      trim,
    );
    patch(
      [
        [0, 0.18, 0.565],
        [0.334, 0.18, 0.558],
        [0.53, 0.179, 0.44],
        [0.735, 0.2, 0.417],
        [0.869, 0.225, 0.445],
      ],
      0.012,
      trim,
    );
    corner(b, tail, s, 0.818, 0.437, 0.436);
    patch(
      [
        [0, 0.172, 0.272],
        [0.396, 0.177, 0.277],
        [0.748, 0.215, 0.293],
        [0.854, 0.253, 0.307],
      ],
      0.021,
      black,
    );
    patch(
      [
        [0.551, 0.427, 0.438],
        [0.714, 0.438, 0.474],
        [0.866, 0.471, 0.496],
      ],
      0.019,
      0xbb0712,
      paint,
    );
    patch(
      [
        [0.39, 0.406, 0.428],
        [0.507, 0.409, 0.426],
      ],
      0.018,
      steel,
      metal,
    );
  }
  const ink = color === 0x10131a ? ice : 0xe4e6eb;
  b.face(tail + 0.061, 0.985, 0, 0.513, 0.054, 'unit-m3-decal-word', ink, 0, 0, -PI / 2);
  b.box(tail - 0.015, 0.426, 0, 0.043, 0.225, 0.491, black);
  b.face(tail - 0.038, 0.426, 0, 0.45, 0.193, tag, ice, lit, 0, -PI / 2);
  b.box(tail - 0.018, 0.572, 0, 0.022, 0.014, 0.155, black);
  b.ball(tail - 0.029, 0.575, 0, 0.012, 0.011, 0.014, steel, metal);
  // Integrated body-colour trailing edge of the liftgate.
  b.surface(
    32,
    8,
    (u, v) => {
      const z = (2 * u - 1) * 0.797,
        k = 2 * PI * v;
      const [x, y] = deck(-2.395, z);
      return [x + 0.06 * cos(k), y + 0.004 + 0.012 * sin(k) - 0.006 * cos(k), z];
    },
    color,
    paint,
    '',
    true,
  );
  brake.box(-1.46, 1.396, 0, 0.067, 0.019, 0.49, 0x860509, lit);
  if (tuned) {
    for (const s of sides) b.box(-2.246, 1.247, s * 0.529, 0.099, 0.17, 0.035, black);
    b.box(-2.252, 1.337, 0, 0.192, 0.032, 1.639, trim, paint);
  }
}

function flank(b, s, color, inside) {
  const seam = (ps) => {
    const path = [];
    for (let i = 1; i < ps.length; i++) {
      const [x, y] = ps[i - 1],
        [q, h] = ps[i];
      const count = Math.ceil(Math.hypot(x - q, y - h) / 0.056);
      for (let j = 0; j < count; j++) path.push(side(mix(x, q, j / count), mix(y, h, j / count), s, 0.004));
    }
    path.push(side(...ps.at(-1), s, 0.004));
    b.tube(path, 0.0033, trim);
  };
  seam([
    [0.861, 1.009],
    [0.897, 0.808],
    [0.904, 0.459],
    [0.853, 0.363],
    [0.673, 0.343],
    [-0.782, 0.362],
    [-0.862, 0.409],
    [-1.016, 0.626],
    [-1.226, 0.85],
    [-1.314, 1.036],
    [-1.306, 1.15],
  ]);
  seam([
    [-0.143, 1.072],
    [-0.127, 0.924],
    [-0.111, 0.595],
    [-0.134, 0.356],
  ]);
  for (const [x, y] of [
    [-0.007, 0.926],
    [-1.114, 0.999],
  ]) {
    const grip = (t) => side(x + 0.181 * (t - 0.5), y - 0.008 * t, s, 0.008);
    b.tube(points(6, grip), 0.011, black, paint);
    b.tube([grip(0), grip(0.274)], 0.015, black, paint);
  }
  const pod = side(0.995, 0.779, s, 0.008);
  b.ball(...pod, 0.074, 0.032, 0.017, black, paint, -0.21);
  b.ball(0.961, 0.786, pod[2] + 0.012 * s, 0.017, 0.014, 0.01, 0x596877, metal);
  // Continuous textured surround joins the arches to both bumpers.
  for (const x of [-axle, axle])
    for (const k of sides) {
      b.surface(
        2,
        4,
        (u, v) => side(x + k * (arch + 0.044 * u), mix(0.179, radius, v), s, 0.012 - 0.006 * u),
        trim,
        0,
        '',
        s !== k,
      );
    }
  for (const [start, end, h0, h1] of [
    [tail, -axle - arch, 0.436, 0.308],
    [-axle + arch, axle - arch, 0.311, 0.292],
    [axle + arch, nose, 0.273, 0.268],
  ]) {
    b.surface(
      20,
      4,
      (u, v) =>
        side(
          mix(start, end, u),
          mix(0.175, mix(h0, h1, u) - 0.024 * sin(PI * u), v),
          s,
          0.012 + 0.014 * sin(v * PI),
        ),
      trim,
      0,
      '',
      s < 0,
    );
  }
  b.tube(
    points(16, (t) => side(-1.017 + 2.034 * t, 0.222 - 0.009 * t, s, 0.028)),
    0.012,
    black,
  );
  b.bar([0.676, 1.052, 0.827 * s], [0.59, 1.128, 0.966 * s], 0.026, black, paint);
  if (!inside) {
    b.ball(0.565, 1.136, 0.976 * s, 0.088, 0.069, 0.123, trim, paint);
    b.ball(0.581, 1.158, 0.979 * s, 0.089, 0.053, 0.122, color, paint);
    b.ball(0.504, 1.137, 0.979 * s, 0.027, 0.047, 0.106, steel, metal);
  }
}

export function modelYBody(b, brake, canvasMap, tag, color, inside, tuned) {
  badges(canvasMap);
  shell(b, color);
  glasshouse(b, color, inside);
  for (const s of sides) flank(b, s, color, inside);
  front(b);
  rear(b, brake, tag, color, tuned);
  teslaInterior(b, inside, false, lift);
  // Cargo cover and second-row centre console.
  b.box(-1.856, 1.094, 0, 0.618, 0.041, 1.526, trim);
  b.box(-0.383, 0.709, 0, 0.205, 0.316, 0.31, trim);
  b.box(-0.492, 0.754, 0, 0.02, 0.144, 0.256, black, paint);
  b.box(-0.504, 0.754, 0, 0.005, 0.12, 0.225, 0x253949, paint);
  if (inside) {
    for (const s of sides) b.box(-0.509, 0.667, 0.069 * s, 0.005, 0.019, 0.116, black);
  }
}

// 19-inch two-tone aerodynamic wheels with five pairs of machined blades.
export function modelYWheel(b) {
  const depth = 0.126;
  const polar = (r, a, z) => [r * cos(a), r * sin(a), depth + z];
  const disc = (z, r, h, c, m = 0, n = 40) => b.cylinder(0, 0, depth + z, r, h, c, m, 1, n, PI / 2);
  const ring = (z, r, d, c, m = 0) => b.shape(new T.TorusGeometry(r, d, 7, 40), 0, 0, depth + z, 1, 1, 1, c, m);
  disc(-depth, radius, 0.177, black);
  for (const s of sides) {
    ring(s * 0.089 - depth, radius - 0.037, 0.037, trim);
    b.surface(1, 40, (u, v) => polar(0.242 + 0.08 * u, 2 * PI * v, depth * (s - 1)), trim, 0, '', s < 0);
  }
  ring(-0.002, 0.286, 0.002, 0x34373d);
  ring(0.002, 0.244, 0.012, black, paint);
  ring(0.011, 0.246, 0.0034, steel, metal);
  disc(-0.035, 0.241, 0.015, black);
  disc(-0.025, 0.181, 0.009, 0x646971, metal);
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * PI) / 5;
    for (const s of sides) {
      const blade = (u, v, d) => {
        const r = 0.048 + 0.193 * v;
        const angle = a + s * (0.191 + 0.193 * v + (0.642 - 0.378 * v) * (u - 0.5));
        return polar(r, angle, 0.019 + 0.014 * (1 - v) + 0.005 * cos(PI * u) + d);
      };
      b.surface(5, 6, (u, v) => blade(u, v, 0), 0x151b21, paint, '', s > 0);
      b.surface(3, 6, (u, v) => blade(0.055 + u * 0.255, 0.126 + 0.867 * v, 0.005), 0xa4b0c1, metal, '', s > 0);
      b.bar(blade(0.337, 0.754, -0.006), polar(0.239, a + s * 0.104, 0.011), 0.014, black, paint);
    }
    b.cylinder(...polar(0.041, a, 0.04), 0.006, 0.005, steel, metal, 1, 6, PI / 2);
  }
  disc(0.022, 0.059, 0.035, trim, paint);
  disc(0.041, 0.029, 0.005, black);
  for (const s of sides) b.bar([0, 0.014, depth + 0.044], [0.017 * s, 0.009, depth + 0.044], 0.002, steel);
  b.bar([0, 0.011, depth + 0.044], [0, -0.017, depth + 0.044], 0.0026, steel);
  const wheel = b.build(new T.Group());
  wheel.userData.radius = radius;
  return wheel;
}

function farTrim(b, tuned) {
  for (const s of sides) {
    // Only a few facets are necessary in the distant traffic mesh.
    for (const [x, z0, z1, y0, y1, c] of [
      [nose, 0, 0.788, 0.686, 0.744, ice],
      [nose, 0.54, 0.831, 0.491, 0.563, black],
      [tail, 0, 0.787, 0.899, 1.043, trim],
      [tail, 0, 0.784, 0.89, 0.942, 0xf9171a],
    ]) {
      b.surface(
        5,
        1,
        (u, v) => face(x, mix(y0, y1, v), s * mix(z0, z1, u), c === trim ? 0.031 : 0.04),
        c,
        0,
        '',
        s === Math.sign(x),
      );
    }
    b.box(0, 0.242, 0.868 * s, 2.18, 0.135, 0.09, trim);
    if (tuned) b.box(-2.246, 1.247, s * 0.529, 0.099, 0.17, 0.035, black);
  }
  if (tuned) b.box(-2.252, 1.337, 0, 0.192, 0.032, 1.639, trim);
}
export const distantModelY = (scene, b, color, tuned) => distant(scene, b, color, false, tuned);
